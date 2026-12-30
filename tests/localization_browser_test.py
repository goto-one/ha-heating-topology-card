"""Check real DOM localization and local XLSX export in a mocked HA frontend."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--screenshots',action='store_true')
args=parser.parse_args()
fixture=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {createAdvisorFixture} from './tests/advisor-fixture.mjs';console.log(JSON.stringify(createAdvisorFixture()))"],cwd=ROOT,text=True,encoding='utf-8'))
count=0

def check(ok,label):
    global count
    assert ok,label
    count+=1
    print('PASS',label,flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1000,'height':1250},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_script_tag(path=str(ROOT/'tests/mock-indexeddb.js'))
    page.set_content('''<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#101419;font:14px system-ui;color:#e0e6eb;--primary-text-color:#e0e6eb;--secondary-text-color:#a6b0bb;--secondary-background-color:#202831;--divider-color:#465360;--primary-color:#8fc5e6}ha-heating-topology-card{display:block;width:780px}ha-heating-topology-card-editor{display:block;width:650px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card><ha-heating-topology-card-editor id="editor"></ha-heating-topology-card-editor>''')
    page.evaluate("""()=>{const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}})}""")
    page.add_script_tag(path=str(ROOT/'ha-heating-topology-card.js'))
    page.evaluate('''fixture=>{
      window.fixture=fixture;window.card=document.querySelector('#card');window.editor=document.querySelector('#editor');window.calls=[];window.events=[];
      fixture.config.language='auto';fixture.config.boiler_name='Eigener Wärmeerzeuger';fixture.hass.language='en-GB';fixture.config.show_energy_comparison=false;
      fixture.config.entities.electricity_power='sensor.extra_heating_power';
      fixture.hass.callApi=async(method,path)=>{calls.push([method,path]);const u=new URL('https://example.test/'+path),start=Date.parse(decodeURIComponent(u.pathname.split('/').at(-1)));return u.searchParams.get('filter_entity_id').split(',').map(id=>fixture.hass.states[id]?[{...fixture.hass.states[id],entity_id:id,last_updated:new Date(start).toISOString()}]:[]);};
      editor.addEventListener('config-changed',e=>{events.push(e.detail.config);card.setConfig(e.detail.config);});
      card.setConfig(fixture.config);card.hass=fixture.hass;editor.setConfig(fixture.config);editor.hass=fixture.hass;
    }''',fixture)
    check('Heat generator name' in page.locator('#editor .editor').inner_text() and 'Outdoor temperature' in page.locator('#card .outdoor').inner_text(),'automatic HA English updates editor and card')
    check(page.locator('#card .boiler-heading').text_content()=='Eigener Wärmeerzeuger','custom name preserved in English')
    page.locator('#editor select[data-path=fuel_type]').select_option('oil')
    check('Oil consumption today' in page.locator('#editor .editor').inner_text() and 'Oil today' in page.locator('#card .topology').text_content(),'English oil labels')
    if args.screenshots:
        page.locator('#editor details[data-section=general]').screenshot(path=str(ROOT/'docs/screenshots/demo-editor-en.png'),animations='disabled')
    page.locator('#editor select[data-path=language]').select_option('de')
    check('Name des Wärmeerzeugers' in page.locator('#editor .editor').inner_text() and 'Außentemperatur' in page.locator('#card .outdoor').inner_text(),'manual German override')
    check(page.evaluate("events.at(-1).entities.gas_today===fixture.config.entities.gas_today&&events.at(-1).boiler_name===fixture.config.boiler_name"),'language change preserves entity bindings and names')
    page.locator('#editor select[data-path=fuel_type]').select_option('gas')
    page.locator('#card .advisor-toggle').click()
    page.locator('#card [data-advisor-action=range][data-days="1"]').click()
    page.locator('#card [data-advisor-action=load]').click()
    page.wait_for_function("card._sAnalysisCacheStatus==='saved' && !!card._oAnalysisReport",timeout=15000)
    before=page.evaluate('({calls:calls.length,end:card._oAnalysisReport.end,cache:card._sAnalysisCacheKey,rows:Array.from(card._oAnalysisHistory.result.history.values()).reduce((a,v)=>a+v.length,0)})')
    page.locator('#card [data-analysis-tab=rooms]').click()
    check('Ist' in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text(),'German room graph available')
    page.locator('#editor select[data-path=language]').select_option('en')
    check('Actual' in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text() and 'Target' in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text(),'same room graphs localized to English')
    check(page.evaluate('card._oAnalysisReport.end')==before['end'] and page.evaluate('calls.length')==before['calls'] and page.evaluate('card._sAnalysisCacheKey')==before['cache'],'language switch retains report and does not fetch history')
    check('Wohnzimmer' in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text(),'configured room name preserved')
    page.locator('#card [data-analysis-tab=heating]').click()
    heating=page.locator('#card [data-analysis-tabpanel=heating]')
    check('Hot water' in heating.inner_text() and 'Energy and electrical power' in heating.inner_text(),'English chart groups retain their sections')
    plot=heating.locator('.analysis-plot').first
    plot.locator('svg').focus()
    check(plot.locator('[data-analysis-tooltip]').is_visible() and 'Historical sample' in plot.locator('[data-analysis-tooltip]').inner_text(),'English cursor values')
    if args.screenshots:
        page.locator('#card [data-analysis-tab=overview]').click()
        page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-en.png'),animations='disabled')
    with page.expect_download(timeout=30000) as download:
        page.locator('#card [data-advisor-action=export-xlsx]').click()
    ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile(download.value.path()) as z:
        book=ET.fromstring(z.read('xl/workbook.xml'))
        check([s.get('name') for s in book.findall('s:sheets/s:sheet',ns)]==['Summary','Charts','Data'],'English Excel has correct worksheets')
        data=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        check(len(data.findall('s:sheetData/s:row',ns))==before['rows']+1,'English export preserves all raw rows')
        charts=[z.read(p).decode() for p in z.namelist() if p.startswith('xl/charts/chart')]
        check(any('Actual' in c and 'Target' in c and 'Charts' in c for c in charts),'English room chart references localized sheet')
    check(page.evaluate('calls.length')==before['calls'],'English export does not fetch history')
    page.locator('#editor select[data-path=language]').select_option('auto')
    page.evaluate("fixture.hass.language='de-DE';card.hass=fixture.hass;editor.hass=fixture.hass")
    check('Name des Wärmeerzeugers' in page.locator('#editor .editor').inner_text() and 'Übersicht' in page.locator('#card .analysis-tabs').inner_text(),'automatic locale updates after HA language change')
    messages=json.loads((ROOT/'src/localization/messages.json').read_text(encoding='utf-8'))
    for language in ['nl','fr','es','it','pt','pl','cs','tr']:
        page.locator('#editor select[data-path=language]').select_option(language)
        check(messages['Heat generator name'][language] in page.locator('#editor .editor').inner_text() and messages['Outdoor temperature'][language] in page.locator('#card .outdoor').inner_text(),f'{language}: editor and topology labels')
        page.locator('#card [data-analysis-tab=rooms]').click()
        check(messages['Actual'][language] in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text() and messages['Target'][language] in page.locator('#card [data-analysis-tabpanel=rooms]').inner_text(),f'{language}: localized room charts')
        check(page.evaluate('card._oAnalysisReport.end')==before['end'] and page.evaluate('calls.length')==before['calls'] and page.evaluate('card._sAnalysisCacheKey')==before['cache'],f'{language}: cached report unchanged')
    page.locator('#editor select[data-path=language]').select_option('auto')
    page.evaluate("fixture.hass.language='nl-NL';card.hass=fixture.hass;editor.hass=fixture.hass")
    check('Naam warmteopwekker' in page.locator('#editor .editor').inner_text() and 'Overzicht' in page.locator('#card .analysis-tabs').inner_text(),'automatic Dutch locale')
    page.locator('#card [data-analysis-tab=overview]').click()
    if args.screenshots:
        page.locator('#editor details[data-section=general]').screenshot(path=str(ROOT/'docs/screenshots/demo-editor-nl.png'),animations='disabled')
        page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots/demo-analysis-nl.png'),animations='disabled')
    with page.expect_download(timeout=30000) as download:
        page.locator('#card [data-advisor-action=export-xlsx]').click()
    with zipfile.ZipFile(download.value.path()) as z:
        book=ET.fromstring(z.read('xl/workbook.xml'))
        check([s.get('name') for s in book.findall('s:sheets/s:sheet',ns)]==['Samenvatting','Diagrammen','Gegevens'],'Dutch Excel worksheet names')
        for p in z.namelist():
            if p.endswith('.xml') or p.endswith('.rels'): ET.fromstring(z.read(p))
        data=ET.fromstring(z.read('xl/worksheets/sheet2.xml'))
        check(len(data.findall('s:sheetData/s:row',ns))==before['rows']+1,'Dutch XLSX retains raw rows and parses as XML')
    check(page.evaluate('calls.length')==before['calls'],'Dutch export does not fetch history')
    # v0.7.3: Minimal YAML must not hard-code the developer's boiler model.
    # The generated name and editor placeholder follow HA locale changes;
    # no translated fallback is written to boiler_name.
    check(page.evaluate("customElements.get('ha-heating-topology-card').getStubConfig().boiler_name")=='','card picker keeps translated neutral name unset')
    page.evaluate("""() => {
      const minimal={type:'custom:ha-heating-topology-card',language:'auto',show_advisor:false};
      card.setConfig(minimal);editor.setConfig(minimal);
    }""")
    for language, locale in [('de','de-DE'),('en','en-GB'),('nl','nl-NL'),('fr','fr-FR'),('es','es-ES'),('it','it-IT'),('pt','pt-PT'),('pl','pl-PL'),('cs','cs-CZ'),('tr','tr-TR')]:
        page.evaluate("(lang) => { fixture.hass.language=lang; card.hass=fixture.hass; editor.hass=fixture.hass; }",locale)
        default={'de':'Wärmeerzeuger','en':'Heat generator'}.get(language) or messages['Heat generator'][language]
        input_name=page.locator('#editor input[data-path=boiler_name]')
        check(page.locator('#card .boiler-heading').text_content()==default,f'{language}: YAML default boiler name translated')
        check(input_name.input_value()=='' and input_name.get_attribute('placeholder')==default,f'{language}: editor placeholder translated without storing name')
        check(page.evaluate("card._oConfig.boiler_name==='' && editor._oConfig.boiler_name===''") ,f'{language}: localized default not persisted as custom name')
    check(not errors,f'no browser errors: {errors}')
    browser.close()
print(f'{count} localization browser checks passed')
