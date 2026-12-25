"""Exercise the local read-only Advisor with simulated HA history in Chromium."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--screenshots', action='store_true')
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
    page.set_content('''<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#08282b;font:14px system-ui}ha-heating-topology-card{display:block;width:780px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>''')
    page.evaluate("""()=>{const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}})}""")
    page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    page.evaluate('''fixture => {
      window.fixture=fixture;window.card=document.querySelector('#card');window.root=card.shadowRoot;
      window.apiCalls=[];window.serviceCalls=[];window.failAPI=false;window.delayAPI=false;window.releaseAPI=null;
      fixture.hass.services={number:{set_value:{}}};fixture.hass.callService=(...args)=>{serviceCalls.push(args);return Promise.resolve()};
      fixture.config.allow_controls=true;
      fixture.hass.callApi=async(method,path)=>{
        apiCalls.push([method,path]);if(failAPI)throw Error('simulated recorder denial');
        if(delayAPI)await new Promise(r=>window.releaseAPI=r);
        const u=new URL('https://example.test/'+path),start=Date.parse(decodeURIComponent(u.pathname.split('/').at(-1))),end=Date.parse(u.searchParams.get('end_time'));
        return u.searchParams.get('filter_entity_id').split(',').map(id=>{
          const s=fixture.hass.states[id];if(!s)return [];
          const row=(t,v=s.state)=>({...s,entity_id:id,state:String(v),last_updated:new Date(t).toISOString()});
          if(id===fixture.config.entities.gas_today||id===fixture.config.entities.electricity_today)return [row(start,0),row(start+3600000,id===fixture.config.entities.gas_today?1.5:.2),row(start+12*3600000,id===fixture.config.entities.gas_today?4.6:1.1)];
          if(id===fixture.config.entities.burner)return [row(start,'off'),...Array.from({length:12},(_,i)=>[row(start+i*7200000+600000,'on'),row(start+i*7200000+2400000,'off')]).flat().filter(r=>Date.parse(r.last_updated)<end)];
          return [row(start)];
        });
      };
      card.setConfig({...fixture.config,show_advisor:false});card.hass=fixture.hass;
      window.oldHeight=card.getBoundingClientRect().height;window.oldSvgBox=root.querySelector('.topology').getBoundingClientRect().height;
      card.setConfig(fixture.config);card.hass=fixture.hass;
    }''', fixture)
    check(page.evaluate("apiCalls.length===0&&serviceCalls.length===0&&root.querySelector('.advisor-toggle')&& !root.querySelector('.advisor-panel')"), 'visible entry does not query history or write on render')
    check(page.evaluate("Math.abs(card.getBoundingClientRect().height-oldHeight)<1&&Math.abs(root.querySelector('.topology').getBoundingClientRect().height-oldSvgBox)<1"), 'collapsed advisor preserves original card height and SVG')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT/'docs/screenshots/demo-advisor-collapsed.png'), animations='disabled')
    page.locator('#card .advisor-toggle').click()
    check(page.locator('#card .advisor-panel').is_visible() and page.evaluate('apiCalls.length===0'), 'opening panel alone does not read history')
    check(page.locator('#card .advisor-panel').inner_text().find('nur lesend')>=0, 'read-only purpose clearly visible')
    page.locator('#card [data-advisor-action=load]').click()
    page.locator('#card .advisor-proposal').wait_for(timeout=15000)
    text=page.locator('#card .advisor-panel').inner_text()
    check('+3 K → +2 K' in text and 'Manuell' in text, 'synthetic warm rooms produce bounded visible level proposal')
    check('Brennerstarts' not in text and 'Expertenansicht' in text, 'primary view prioritizes recommendation over statistics')
    if args.screenshots:
        page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots/demo-guided-advisor.png'), animations='disabled')
    page.locator('#card [data-advisor-action=expert]').click()
    text=page.locator('#card .advisor-panel').inner_text()
    check('Brennerstarts' in text and 'Ø Volumenstrom' in text and 'Keine konkrete Drehzahl' in text, 'burner and pump diagnostics preserved in expert view without fabricated setpoint')
    check(page.evaluate("apiCalls.length>0&&apiCalls.every(([m,p])=>m==='GET'&&p.startsWith('history/period/'))&&serviceCalls.length===0"), 'only read-only HA history requests even with controls enabled')
    check(page.evaluate("apiCalls.some(([m,p])=>decodeURIComponent(p).includes('sensor.extra_heating_power'))&&!apiCalls.some(([m,p])=>decodeURIComponent(p).includes('sensor.unrelated_download_speed'))"), 'additional heating context queried, unrelated network sensor excluded')
    check(page.locator('#card .advisor-toggle').get_attribute('class').find('advisor-has-proposal')>=0, 'header icon indicates available proposal')
    check(page.evaluate("root.querySelector('.diagram-scroll').scrollWidth<=root.querySelector('.diagram-scroll').clientWidth+1"), 'expanded panel does not widen hydraulic diagram')
    if args.screenshots:
        page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots/demo-advisor.png'), animations='disabled')
    page.locator('#card [data-advisor-action=sources]').click()
    check('sensor.extra_heating_power' in page.locator('#card .advisor-panel').inner_text(), 'source inventory shows auto-discovered and historical context')
    page.locator('#card [data-advisor-action=sources]').click()
    page.evaluate('window.nCalls=apiCalls.length')
    page.locator('#card [data-advisor-action=load]').click()
    check(page.evaluate('apiCalls.length===nCalls'), 'repeat analysis uses memory cache')
    page.evaluate("fixture.hass.states['number.demo_level'].state='2';card.hass=fixture.hass")
    check(page.locator('#card .advisor-proposal').count()==0 and 'nicht mehr aktuell' in page.locator('#card .advisor-panel').inner_text(), 'changed setting invalidates proposal immediately')
    page.evaluate("fixture.hass.states['number.demo_level'].state='3';card.hass=fixture.hass;fixture.hass.themes.darkMode=false;card.hass=fixture.hass;document.body.style.background='#edf1f3'")
    check(page.locator('#card .advisor-proposal').count()==0, 'restoring old setting does not silently revalidate stale advice')
    page.locator('#card [data-advisor-action=load]').click()
    page.locator('#card .advisor-proposal').wait_for(timeout=15000)
    if args.screenshots:
        page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots/demo-advisor-light.png'), animations='disabled')
    check(page.locator('#card .advisor-panel').is_visible(), 'light theme renders same analysis')
    page.evaluate("card.style.width='360px'")
    check(page.evaluate("const e=root.querySelector('.advisor-panel');e.getBoundingClientRect().right<=card.getBoundingClientRect().right+1&&e.scrollWidth<=e.clientWidth+1"), 'narrow card keeps advisor content inside panel')
    page.evaluate("card.style.width='780px'")
    page.locator('#card [data-advisor-action=range][data-days="1"]').click()
    page.locator('#card [data-advisor-action=load]').click()
    page.locator('#card .advisor-advice').first.wait_for(timeout=15000)
    check('Datenlage unzureichend' in page.locator('#card .advisor-panel').inner_text(), 'one-day view refuses unsupported numeric curve proposal')
    page.locator('#card [data-advisor-action=range][data-days="7"]').click()
    page.evaluate('window.failAPI=true')
    page.locator('#card [data-advisor-action=load]').click()
    page.locator('#card .advisor-alert').first.wait_for(timeout=15000)
    check('nicht vollständig gelesen' in page.locator('#card .advisor-alert').first.inner_text(), 'API denial shown without partial advice')
    page.evaluate('window.failAPI=false;window.delayAPI=true;window.nCalls=apiCalls.length')
    page.locator('#card [data-advisor-action=load]').click()
    page.wait_for_function('releaseAPI!==null')
    page.locator('#card [data-advisor-action=cancel]').click()
    page.evaluate('releaseAPI();window.delayAPI=false')
    page.wait_for_timeout(200)
    check(page.evaluate('apiCalls.length===nCalls+1') and page.locator('#card .advisor-proposal').count()==0, 'cancellation ignores response and prevents additional batches')
    page.locator('#card .advisor-toggle').click()
    check(page.evaluate("!root.querySelector('.advisor-panel')&&Math.abs(card.getBoundingClientRect().height-oldHeight)<1"), 'closing restores original compact card')
    page.evaluate('card.setConfig({...fixture.config,show_advisor:false});card.hass=fixture.hass')
    check(page.locator('#card .advisor-toggle').count()==0, 'advisor can be disabled completely')
    check(page.evaluate('serviceCalls.length===0'), 'no HA service writes during all advisor interactions')
    check(not errors, f'no browser exceptions: {errors}')
    check(not requests, f'no external requests: {requests}')
    browser.close()
print(f'{count} advisor browser checks passed')
