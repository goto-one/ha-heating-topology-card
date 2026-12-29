"""Exercise the local read-only Heating Analysis with simulated HA history in Chromium."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import zipfile
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--screenshots', action='store_true')
parser.add_argument('--mock-storage', action='store_true', help='Use a transaction-shaped test double only when browser policy blocks local origins')
args = parser.parse_args()
fixture = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {createAdvisorFixture} from './tests/advisor-fixture.mjs'; console.log(JSON.stringify(createAdvisorFixture()))"], cwd=ROOT, text=True, encoding='utf-8'))
count = 0


def check(condition, label):
    global count
    assert condition, label
    count += 1
    print('PASS', label, flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 828, 'height': 1500}, device_scale_factor=1)
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    if not args.mock_storage:
        from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
        from threading import Thread
        class LocalPage(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.send_header('Content-Type', 'text/html')
                self.end_headers()
                self.wfile.write(b'<!doctype html><meta charset="utf-8">')
            def log_message(self, *_): pass
        server=ThreadingHTTPServer(('127.0.0.1', 0), LocalPage)
        Thread(target=server.serve_forever, daemon=True).start()
        page.goto(f'http://127.0.0.1:{server.server_port}/')
    else:
        print('Storage test double enabled; native IndexedDB not verified', flush=True)
        page.add_script_tag(path=str(ROOT/'tests/mock-indexeddb.js'))
    page.set_content('''<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#08282b;font:14px system-ui}ha-heating-topology-card{display:block;width:780px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>''')
    page.evaluate("""()=>{const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}})}""")
    page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    page.evaluate('''fixture => {
      window.fixture=fixture;window.card=document.querySelector('#card');window.root=card.shadowRoot;
      window.apiCalls=[];window.serviceCalls=[];window.failAPI=false;window.delayAPI=false;window.releaseAPI=null;
      fixture.hass.services={number:{set_value:{}}};fixture.hass.callService=(...args)=>{serviceCalls.push(args);return Promise.resolve()};
      fixture.config.allow_controls=true;
      fixture.config.entities.electricity_power="sensor.extra_heating_power";
      fixture.hass.callApi=async(method,path)=>{
        apiCalls.push([method,path]);if(failAPI)throw Error('simulated recorder denial');
        if(delayAPI)await new Promise(r=>window.releaseAPI=r);
        const u=new URL('https://example.test/'+path),start=Date.parse(decodeURIComponent(u.pathname.split('/').at(-1))),end=Date.parse(u.searchParams.get('end_time'));
        return u.searchParams.get('filter_entity_id').split(',').map(id=>{
          const s=fixture.hass.states[id];if(!s)return [];
          const row=(t,v=s.state)=>({...s,entity_id:id,state:String(v),last_updated:new Date(t).toISOString()});
          if(id===fixture.config.entities.gas_today||id===fixture.config.entities.electricity_today)return [row(start,0),row(start+3600000,id===fixture.config.entities.gas_today?1.5:.2),row(start+12*3600000,id===fixture.config.entities.gas_today?4.6:1.1)];
          if(id===fixture.config.entities.burner)return [row(start,'off'),...Array.from({length:12},(_,i)=>[row(start+i*7200000+600000,'on'),row(start+i*7200000+2400000,'off')]).flat().filter(r=>Date.parse(r.last_updated)<end)];
          // Deliberately changing synthetic series for chart/cursor regression tests.
          if(id===fixture.config.entities.flow)return [row(start,620),row(start+3600000,750),row(start+7200000,'unavailable'),row(start+10800000,880),row(start+43200000,820)].filter(r=>Date.parse(r.last_updated)<end);
          if(id===fixture.config.entities.supply)return [row(start,30),...Array.from({length:12},(_,i)=>[row(start+i*7200000+600000,32),row(start+i*7200000+1800000,37),row(start+i*7200000+4200000,28)]).flat().filter(r=>Date.parse(r.last_updated)<end)];
          if(id===fixture.config.entities.burner_modulation)return [row(start,0),...Array.from({length:12},(_,i)=>[row(start+i*7200000+600000,65),row(start+i*7200000+900000,22),row(start+i*7200000+2400000,0)]).flat().filter(r=>Date.parse(r.last_updated)<end)];
          if(id===fixture.config.entities.electricity_power)return [row(start,38),row(start+3600000,55),row(start+10800000,68),row(start+43200000,43)].filter(r=>Date.parse(r.last_updated)<end);
          if(id.startsWith('climate.'))return [row(start),...[2,7,12,16,20].map((h,i)=>({...row(start+h*3600000),attributes:{...s.attributes,current_temperature:s.attributes.current_temperature+[-.6,-1,.2,.4,-.3][i],temperature:s.attributes.temperature+(i===1?-1:0)}})).filter(r=>Date.parse(r.last_updated)<end)];
          return [row(start)];
        });
      };
      card.setConfig({...fixture.config,show_advisor:false});card.hass=fixture.hass;
      window.oldHeight=card.getBoundingClientRect().height;window.oldSvgBox=root.querySelector('.topology').getBoundingClientRect().height;
      card.setConfig(fixture.config);card.hass=fixture.hass;
    }''', fixture)
    check(page.evaluate("apiCalls.length===0&&serviceCalls.length===0&&root.querySelector('.advisor-toggle')&&!root.querySelector('.advisor-panel')"), 'collapsed analysis does not query history or write')
    check(page.evaluate("Math.abs(card.getBoundingClientRect().height-oldHeight)<1&&Math.abs(root.querySelector('.topology').getBoundingClientRect().height-oldSvgBox)<1"), 'collapsed topology geometry unchanged')
    page.locator('#card .advisor-toggle').click()
    check(page.evaluate('apiCalls.length===0'), 'opening panel alone does not read history')
    page.evaluate('''()=>{delayAPI=true;window.loadingMessages=[];window.loadingObserver=new MutationObserver(()=>{const e=root.querySelector('.analysis-loading');if(e)loadingMessages.push(e.textContent)});loadingObserver.observe(root,{childList:true,subtree:true,characterData:true})}''')
    page.locator('#card [data-advisor-action=load]').click()
    page.wait_for_function('typeof releaseAPI==="function"')
    panel=page.locator('#card .advisor-panel')
    loading=panel.locator('.analysis-loading')
    check(loading.is_visible() and 'Analyse läuft' in loading.inner_text() and '0 /' in loading.inner_text(), 'first analysis shows visible pending state and real request count')
    check(loading.locator('.analysis-spinner').evaluate("e=>getComputedStyle(e).animationName==='analysis-spin'"), 'loading spinner animates')
    check(panel.locator('[data-analysis-tab]').count()==3 and panel.locator('[data-analysis-tab]:disabled').count()==3, 'all tabs remain visible and disabled while loading')
    check(panel.locator('.advisor-metric,.analysis-hist,.analysis-plot').count()==0 and panel.locator('[data-advisor-action=export-xlsx]').count()==0, 'pending analysis shows no result or export')
    page.evaluate('releaseAPI()')
    page.wait_for_function("root.querySelector('.analysis-loading')?.textContent.includes('1 /')")
    check('1 /' in loading.inner_text(), 'counter advances only after completed history request')
    if args.screenshots:
        loading.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-loading.png'), animations='disabled')
    page.evaluate('delayAPI=false;releaseAPI()')
    page.locator('#card .analysis-hist').wait_for(timeout=15000)
    check(page.evaluate("loadingMessages.some(s=>s.includes('Messwerte werden ausgewertet'))"), 'processing phase is presented before final result')
    check(loading.count()==0, 'loading state disappears after completion')
    page.evaluate('loadingObserver.disconnect()')
    check('Brennerstarts' in panel.inner_text() and 'Heating Analysis' in panel.inner_text(), 'statistics visible directly')
    check(page.evaluate("apiCalls.every(([m,p])=>m==='GET'&&p.startsWith('history/period/'))&&serviceCalls.length===0"), 'only read-only history operations even when controls enabled')
    check(page.locator('#card .advisor-proposal, #card [data-advisor-action=trial-prepare]').count()==0, 'no proposal or guided workflow')
    overview_tab=page.locator('#card [data-analysis-tab=overview]')
    heating_tab=page.locator('#card [data-analysis-tab=heating]')
    rooms_tab=page.locator('#card [data-analysis-tab=rooms]')
    overview_panel=page.locator('#card [data-analysis-tabpanel=overview]')
    heating_panel=page.locator('#card [data-analysis-tabpanel=heating]')
    rooms_panel=page.locator('#card [data-analysis-tabpanel=rooms]')
    check(page.locator('#card [role=tab]').count()==3 and overview_tab.get_attribute('aria-selected')=='true', 'exact three tabs, overview selected initially')
    check(overview_panel.is_visible() and not heating_panel.is_visible() and not rooms_panel.is_visible(), 'only active overview panel visible')
    check(page.locator('#card [data-advisor-action=export-xlsx]').is_visible() and page.locator('#card [data-advisor-action=load]').is_visible(), 'shared analysis and export controls')
    calls_tabs=page.evaluate('apiCalls.length')
    heating_tab.click()
    check(heating_panel.is_visible() and not overview_panel.is_visible() and not rooms_panel.is_visible(), 'heating tab shows only technical content')
    check(heating_panel.locator('.analysis-plot').count()>=6 and heating_panel.locator('.analysis-chart svg').count()>=6, 'technical history plots rendered')
    check(heating_panel.locator('.analysis-plot').filter(has_text='Wohnzimmer').count()==0, 'room plots excluded from heating tab')
    check(page.locator('#card .analysis-detail[open]').count()==0 and not heating_panel.locator('.analysis-detail table').first.is_visible(), 'technical tables collapsed by default')
    power=heating_panel.locator('.analysis-plot').filter(has_text='Elektrische Leistung · Sensor').first
    check(power.is_visible(), 'configured electrical power chart in HA')
    page.evaluate("window.heatingPlot=root.querySelector('[data-analysis-visual-host=heating] .analysis-plot')")
    heating_tab.press('ArrowRight')
    check(rooms_tab.get_attribute('aria-selected')=='true' and rooms_panel.is_visible() and not heating_panel.is_visible(), 'arrow keys select rooms tab')
    room=rooms_panel.locator('.analysis-plot').filter(has_text='Wohnzimmer').first
    check(room.is_visible() and 'Ist' in room.inner_text() and 'Soll' in room.inner_text(), 'room chart displays independent actual and target legends')
    check(rooms_panel.locator('.analysis-plot').count()+rooms_panel.locator('.analysis-room-empty').count()==page.evaluate('card._oAnalysisReport.rooms.length'), 'all configured rooms represented exactly once')
    check(rooms_panel.locator('.analysis-plot').filter(has_text='Elektrische Leistung').count()==0, 'technical plots excluded from rooms tab')
    check(page.locator('#card .analysis-plot').count()>=12, 'both tabs retain additional historical series')
    check(page.evaluate('apiCalls.length')==calls_tabs, 'tab navigation makes no history requests')
    heating_tab.click()
    check(page.evaluate("heatingPlot===root.querySelector('[data-analysis-visual-host=heating] .analysis-plot')"), 'tab switch preserves chart DOM')
    flow=page.locator('#card .analysis-plot').filter(has_text='Hydraulik · Volumenstrom').first
    flow_svg=flow.locator('svg')
    flow_svg.scroll_into_view_if_needed()
    box=flow_svg.bounding_box()
    # First day: nearest sample at 1h = 750 l/h; no interpolation.
    page.mouse.move(box['x']+box['width']*(62+401/168)/480,box['y']+box['height']*.4)
    tooltip=flow.locator('[data-analysis-tooltip]')
    check(tooltip.is_visible() and '750 l/h' in tooltip.inner_text(), 'hover shows exact displayed sample and unit')
    check(flow.locator('[data-analysis-cursor-line]').evaluate("e=>getComputedStyle(e).strokeDasharray!=='none'&&e.getAttribute('x1')===e.getAttribute('x2')"), 'visible dashed vertical crosshair')
    calls_hover=page.evaluate('apiCalls.length')
    page.evaluate("window.plotBefore=root.querySelector('[data-analysis-visual-host] .analysis-plot');fixture.hass.states[fixture.config.entities.outdoor].state='5.4';card.hass=fixture.hass")
    check(tooltip.is_visible() and page.evaluate("plotBefore===root.querySelector('[data-analysis-visual-host] .analysis-plot')"), 'live HA updates preserve chart DOM and hover state')
    page.mouse.move(box['x']+box['width']*(62+401*2.5/168)/480,box['y']+box['height']*.4)
    check('—' in tooltip.inner_text() and flow.locator('[data-analysis-marker]').first.get_attribute('visibility')=='hidden', 'unknown sample stays blank, no invented zero')
    page.mouse.move(2,2)
    check(not tooltip.is_visible() and flow.locator('[data-analysis-cursor]').get_attribute('visibility')=='hidden', 'pointer leave hides crosshair and tooltip')
    flow_svg.focus();flow_svg.press('Home');flow_svg.press('ArrowRight')
    check(tooltip.is_visible() and '620 l/h' in tooltip.inner_text(), 'keyboard navigation works')
    flow_svg.press('Escape')
    check(not tooltip.is_visible(), 'Escape dismisses cursor')
    check(page.evaluate('apiCalls.length')==calls_hover, 'chart interaction makes no history requests')
    detail=heating_panel.locator('.advisor-section .analysis-detail').first
    detail.locator('summary').click()
    check(detail.locator('table').first.is_visible(), 'detail table available on demand')
    page.evaluate("fixture.hass.states[fixture.config.entities.outdoor].state='5.5';card.hass=fixture.hass")
    check(detail.locator('table').first.is_visible(), 'expanded details survive live state update')
    detail.locator('summary').click()
    rooms_tab.click()
    if args.screenshots:
        room.locator('svg').scroll_into_view_if_needed()
        room.locator('svg').hover(position={'x':170,'y':70})
        room.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-hover.png'),animations='disabled')
        page.mouse.move(2,2)
    overview_tab.click()
    page.locator('#card [data-advisor-action=compare]').click()
    check('Vorher:' in panel.inner_text() and 'Nachher:' in panel.inner_text(), 'equal-window comparison shown')
    page.locator('#card [data-advisor-action=journal]').click()
    for key,value in [('label','Pumpe'),('before','70–90 %'),('after','70–100 %'),('note','Manueller Versuch')]:
        page.locator(f'#card [data-analysis-input={key}]').fill(value)
    page.locator('#card [data-advisor-action=journal-add]').click()
    check('Manueller Versuch' in panel.inner_text() and 'Eintrag gespeichert' in panel.inner_text(), 'journal saved locally')
    page.locator('#card .advisor-toggle').click();page.locator('#card .advisor-toggle').click()
    check('Manueller Versuch' in panel.inner_text(), 'journal survives panel close/open')
    page.locator('#card [data-advisor-action=sources]').click()
    check('sensor.extra_heating_power' in panel.inner_text(), 'source inventory visible')
    check(page.locator('#card [data-advisor-action=export]').count()==0, 'CSV action removed')
    calls_before = page.evaluate('apiCalls.length')
    report = page.evaluate('card._oAnalysisReport')
    with page.expect_download(timeout=30000) as download:
        page.locator('#card [data-advisor-action=export-xlsx]').click()
    check(download.value.suggested_filename.endswith('.xlsx'), 'Excel download filename')
    ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile(download.value.path()) as z:
        check(z.testzip() is None, 'XLSX ZIP CRC valid')
        wb = ET.fromstring(z.read('xl/workbook.xml'))
        check([s.get('name') for s in wb.findall('s:sheets/s:sheet',ns)] == ['Anzeige','Diagramme','Daten'], 'exact three worksheets')
        sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        rows = sheet.findall('s:sheetData/s:row',ns)
        def value(cell):
            v=cell.find('s:v',ns);t=cell.find('s:is/s:t',ns)
            return v.text if v is not None else t.text if t is not None else None
        vals = [[value(c) for c in r.findall('s:c',ns)] for r in rows]
        check(any(r and r[0]=='Brennerstarts' and len(r)>1 and r[1] is not None and float(r[1])==report['burner']['starts'] for r in vals), 'same burner results as card')
        check(any('Manueller Versuch' in r for r in vals) and any(r and r[0]=='Zeitraumvergleich · gleich lange Fenster' for r in vals), 'journal and active comparison exported')
        data = ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        expected = page.evaluate('Array.from(card._oAnalysisHistory.result.history.values()).reduce((a,v)=>a+v.length,0)')
        check(len(data.findall('s:sheetData/s:row',ns)) == expected+1, 'every loaded history row exported')
        check(data.find('s:autoFilter',ns) is not None and data.find('s:sheetViews/s:sheetView/s:pane',ns) is not None, 'filter and frozen headers')
        check(len([n for n in z.namelist() if n.startswith('xl/charts/chart')])>=5, 'native charts included')
        check(sheet.find('s:drawing',ns) is not None, 'worksheet references drawing')
        plots=ET.fromstring(z.read('xl/worksheets/sheet3.xml'))
        check(plots.find('s:drawing',ns) is not None, 'detailed diagram worksheet references drawing')
        cn={'c':'http://schemas.openxmlformats.org/drawingml/2006/chart'}
        charts=[ET.fromstring(z.read(n)) for n in z.namelist() if n.startswith('xl/charts/chart')]
        check(any(len(c.findall('.//c:scatterChart',cn))==2 for c in charts), 'combined temperature and flow chart uses separate axes')
        check(any(any(t.text=='Ist' for t in c.findall('.//c:ser/c:tx/c:v',cn)) and any(t.text=='Soll' for t in c.findall('.//c:ser/c:tx/c:v',cn)) for c in charts), 'room charts have independent actual and target series')
        check(any('Elektrische Leistung · Sensor' in ''.join(c.itertext()) for c in charts), 'mapped electrical power chart exported')
        check(not plots.findall('.//s:f',ns), 'detailed plot values contain no executable formulas')
        check(not sheet.findall('.//s:f',ns) and not data.findall('.//s:f',ns), 'snapshot has no executable formulas')
    check(page.evaluate('apiCalls.length')==calls_before, 'export requires no additional history calls')
    page.locator('#card [data-advisor-action=sources]').click()
    page.locator('#card [data-advisor-action=journal]').click()
    page.locator('#card [data-advisor-action=compare]').click()
    if args.screenshots:
        panel.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis.png'), animations='disabled')
        heating_tab.click();panel.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-heating.png'),animations='disabled')
        rooms_tab.click();panel.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-rooms.png'),animations='disabled')
        overview_tab.click()
    page.evaluate("fixture.hass.themes.darkMode=false;card.hass=fixture.hass;document.body.style.background='#edf1f3'")
    check(panel.is_visible(), 'light theme renders')
    if args.screenshots:
        panel.screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-light.png'), animations='disabled')
    rooms_tab.click()
    page.evaluate("card.style.width='360px'")
    check(page.evaluate("const e=root.querySelector('.advisor-panel');e.getBoundingClientRect().right<=card.getBoundingClientRect().right+1&&e.scrollWidth<=e.clientWidth+1"), 'narrow card does not overflow analysis panel')
    page.evaluate("card.style.width='780px'")
    page.locator('#card [data-advisor-action=range][data-days="1"]').click()
    page.evaluate('delayAPI=true;releaseAPI=null')
    page.locator('#card [data-advisor-action=load]').click()
    page.wait_for_function('typeof releaseAPI==="function"')
    check(loading.is_visible() and panel.locator('.advisor-metric,.analysis-hist,.analysis-plot,.advisor-section').count()==0, 'new analysis hides all old results across tabs')
    check(rooms_tab.get_attribute('aria-selected')=='true' and rooms_tab.is_disabled(), 'selected tab retained but disabled during new analysis')
    check(panel.locator('[data-advisor-action=export-xlsx]').count()==0 and page.evaluate('card._oAnalysisReport.end')==report['end'], 'old snapshot retained internally, stale export unavailable')
    page.locator('#card [data-advisor-action=cancel]').click()
    check(loading.count()==0 and rooms_panel.is_visible() and rooms_tab.is_enabled() and panel.locator('[data-advisor-action=export-xlsx]').is_visible(), 'cancel restores old selected tab and export')
    calls_cancel=page.evaluate('apiCalls.length')
    page.evaluate('delayAPI=false;releaseAPI()')
    page.wait_for_timeout(100)
    check(page.evaluate('apiCalls.length')==calls_cancel and page.evaluate('card._oAnalysisReport.end')==report['end'], 'cancelled response cannot overwrite old report')
    page.evaluate('failAPI=true')
    page.locator('#card [data-advisor-action=load]').click()
    panel.locator('[role=alert]').wait_for(timeout=15000)
    check(page.locator('#card .analysis-hist').count()==1 and page.evaluate('card._oAnalysisReport.end')==report['end'], 'failed refresh keeps previous report')
    check(loading.count()==0 and 'Letzte erfolgreiche Analyse angezeigt' in panel.locator('[role=alert]').inner_text() and panel.locator('[data-advisor-action=export-xlsx]').is_visible(), 'failed refresh clears loading status and labels restored snapshot')
    page.wait_for_function("card._sAnalysisCacheStatus==='saved'",timeout=15000)
    page.evaluate('''()=>{card.remove(); const next=document.createElement('ha-heating-topology-card');next.id='card';document.body.append(next);window.card=next;window.root=card.shadowRoot;card.setConfig(fixture.config);card.hass=fixture.hass;}''')
    calls_before=page.evaluate('apiCalls.length')
    page.locator('#card .advisor-toggle').click()
    page.wait_for_function("card._sAnalysisCacheStatus==='saved'&&!!card._oAnalysisReport",timeout=15000)
    check(page.evaluate('card._oAnalysisReport.end')==report['end'], 'new card instance restores saved analysis')
    check(page.evaluate('apiCalls.length')==calls_before, 'restore performs no Recorder query')
    check(rooms_tab.get_attribute('aria-selected')=='true' and rooms_panel.is_visible(), 'selected tab restored on card remount')
    with page.expect_download(timeout=30000) as download:
        page.locator('#card [data-advisor-action=export-xlsx]').click()
    with zipfile.ZipFile(download.value.path()) as z:
        data=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        check(len(data.findall('s:sheetData/s:row',ns))==expected+1, 'restored analysis exports all original rows')
    check(page.evaluate('apiCalls.length')==calls_before, 'restored export does not query history')
    page.locator('#card [data-advisor-action=range][data-days="1"]').click()
    page.evaluate('failAPI=false;delayAPI=true;releaseAPI=null')
    page.locator('#card [data-advisor-action=load]').click()
    page.wait_for_function('typeof releaseAPI==="function"')
    check(loading.is_visible() and panel.locator('.analysis-plot').count()==0, 'restored report is hidden during successful refresh')
    page.evaluate('delayAPI=false;releaseAPI()')
    page.wait_for_function("card._sAnalysisCacheStatus==='saved' && card._oAnalysisReport.end-card._oAnalysisReport.start===86400000",timeout=15000)
    check(loading.count()==0 and rooms_panel.is_visible() and page.evaluate('card._oAnalysisReport.end')!=report['end'], 'successful refresh replaces the previous report and restores selected tab')
    with page.expect_download(timeout=30000) as download:
        page.locator('#card [data-advisor-action=export-xlsx]').click()
    with zipfile.ZipFile(download.value.path()) as z:
        data=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        expected_new=page.evaluate('Array.from(card._oAnalysisHistory.result.history.values()).reduce((a,v)=>a+v.length,0)')
        check(len(data.findall('s:sheetData/s:row',ns))==expected_new+1 and expected_new<expected, 'export after refresh uses new snapshot only')
    check(page.evaluate('serviceCalls.length===0'), 'all analysis actions remain read-only')
    check(not errors, 'no browser runtime errors')
    browser.close()
    if not args.mock_storage: server.shutdown(); server.server_close()
print(f'{count} analysis browser checks passed')
