"""Exercise the complete local guided trial lifecycle with a simulated HA recorder."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--screenshots',action='store_true')
args=parser.parse_args()
fixture=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {createAdvisorFixture} from './tests/advisor-fixture.mjs'; console.log(JSON.stringify(createAdvisorFixture()))"],cwd=ROOT,text=True,encoding='utf-8'))
count=0

def check(condition,label):
    global count
    assert condition,label
    count+=1
    print('PASS',label,flush=True)

HTML='''<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#08282b;font:14px system-ui}ha-heating-topology-card{display:block;width:780px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>'''
INIT='''([fixture,now,changedAt])=>{
  window.fixture=fixture;window.mockNow=now;window.changedAt=changedAt;Date.now=()=>window.mockNow;
  window.card=document.querySelector('#card');window.root=card.shadowRoot;
  window.apiCalls=[];window.serviceCalls=[];fixture.config.allow_controls=true;
  fixture.hass.user={id:'synthetic-advisor-test'};
  fixture.hass.services={number:{set_value:{}}};fixture.hass.callService=(...args)=>{serviceCalls.push(args);return Promise.resolve()};
  if(changedAt){fixture.hass.states['number.demo_level'].state='2';for(const r of fixture.config.circuits[0].rooms){const a=fixture.hass.states[r.emitters[0].entity].attributes;a.current_temperature=a.temperature+.4;}}
  fixture.hass.callApi=async(method,path)=>{
    apiCalls.push([method,path]);const u=new URL('https://example.test/'+path),start=Date.parse(decodeURIComponent(u.pathname.split('/').at(-1))),end=Date.parse(u.searchParams.get('end_time'));
    return u.searchParams.get('filter_entity_id').split(',').map(id=>{
      const s=fixture.hass.states[id];if(!s)return [];
      const row=(t,v=s.state,a=s.attributes)=>({...s,attributes:{...a},entity_id:id,state:String(v),last_updated:new Date(t).toISOString()});
      if(id===fixture.config.entities.gas_today||id===fixture.config.entities.electricity_today)return [row(start,0),row(start+3600000,id===fixture.config.entities.gas_today?1.5:.2),row(start+12*3600000,id===fixture.config.entities.gas_today?4.6:1.1)];
      if(id===fixture.config.entities.burner)return [row(start,'off'),...Array.from({length:12},(_,i)=>[row(start+i*7200000+600000,'on'),row(start+i*7200000+2400000,'off')]).flat().filter(r=>Date.parse(r.last_updated)<end)];
      if(id==='number.demo_level'&&window.changedAt){return [row(start,start<window.changedAt?'3':'2'),...(window.changedAt>start&&window.changedAt<end?[row(window.changedAt,'2')]:[])];}
      if(id.startsWith('climate.')&&window.changedAt&&typeof s.attributes.temperature==='number'){
        const attrs=d=>({...s.attributes,current_temperature:s.attributes.temperature+d});
        return [row(start,s.state,attrs(start<window.changedAt?.8:.4)),...(window.changedAt>start&&window.changedAt<end?[row(window.changedAt,s.state,attrs(.4))]:[])];
      }
      return [row(start)];
    });
  };
  card.setConfig(fixture.config);card.hass=fixture.hass;
}'''

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':828,'height':1500},device_scale_factor=1)
    errors,requests=[],[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda request:requests.append(request.url))
    def open_card(now,changed_at=None,reload=False):
        global page
        stored=[]
        if reload:
            stored=page.evaluate('Array.from(window.testStorage.entries())')
            page.close()
            page=browser.new_page(viewport={'width':828,'height':1500},device_scale_factor=1)
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('request',lambda request:requests.append(request.url))
        page.set_content(HTML)
        # The local runner blocks even localhost/file navigations. Use the same
        # storage contract with a fresh document and the previously saved bytes.
        page.evaluate("""stored=>{window.testStorage=new Map(stored);Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}})}""",stored)
        page.evaluate('now=>{window.mockNow=now;Date.now=()=>window.mockNow}',now)
        page.add_script_tag(path=str(ROOT/'ha-heating-topology-card.js'))
        page.evaluate(INIT,[fixture,now,changed_at]);page.locator('#card .advisor-toggle').click()
    def action(name):return page.locator(f'#card [data-advisor-action={name}]')
    def text():return page.locator('#card .advisor-panel').inner_text()
    def shot(name):
        if args.screenshots:page.locator('#card .advisor-panel').screenshot(path=str(ROOT/'docs/screenshots'/name),animations='disabled')
    now=1798196400000 # Synthetic December date, independent of host clock.
    open_card(now)
    action('load').click();action('trial-prepare').wait_for(timeout=20000)
    check('Heizkurvenniveau testen' in text() and '+3 K → +2 K' in text() and action('trial-prepare').is_enabled(),'numeric recommendation and enabled preparation')
    check('Brennerstarts' not in text(),'expert data collapsed initially')
    shot('demo-guided-advisor.png')
    action('trial-prepare').click();check('Test nicht vorbereitet' in text(),'baseline manual stability must be confirmed')
    page.locator('#card [data-trial-input=level-stable]').check();action('trial-prepare').click();action('trial-confirm').wait_for()
    check('Ausgangszustand gespeichert' in text() and 'Änderung durchführen' in text(),'preparation captures baseline before changing')
    shot('demo-guided-prepared.png')
    action('trial-confirm').click()
    check('Testwert wurde noch nicht bestätigt' in text(),'confirmation blocked until actual live level matches')
    page.evaluate("window.mockNow+=60000;window.changedAt=mockNow;fixture.hass.states['number.demo_level'].state='2';card.hass=fixture.hass")
    action('trial-confirm').click();action('trial-review').wait_for()
    check('Beobachtungsphase' in text() and action('trial-review').is_disabled(),'observation begins only after live confirmation')
    check('24 h Einlaufzeit + 48 h Beobachtung' in text(),'explicit observation duration')
    shot('demo-guided-observing.png')
    changed_at=now+60000
    open_card(changed_at,changed_at,reload=True)
    check('Beobachtungsphase' in text() and action('trial-review').is_disabled(),'active trial restored in fresh browser page from saved storage without querying')
    check(page.evaluate('apiCalls.length===0&&serviceCalls.length===0'),'restoring journal does not query history or write settings')
    page.evaluate('window.mockNow+=73*3600000;card._render()')
    check(action('trial-review').is_enabled(),'review action enabled only after observation')
    action('trial-review').click();page.wait_for_function("card._oAdvisorHistory.status!=='loading'",timeout=20000)
    if not action('trial-keep').count():
        print('DEBUG',text(),page.evaluate("JSON.stringify(card._oAdvisorJournal?.active?.result)"), errors,flush=True)
    action('trial-keep').wait_for(timeout=3000)
    check('Testwert vorläufig beibehalten' in text() and 'Kein deutlicher mittlerer Komfortverlust' in text() and 'Einsparung ist nicht nachgewiesen' in text(),'review shows actionable recommendation and caveat')
    page.locator('#card .advisor-missing summary').click();check('Kein Nachweis einer Einsparung' in text() and 'Vergleichszeit' in text(),'comparison details available on demand')
    page.evaluate("card._sSnapshot='';card._render()");check(page.locator('#card details.advisor-missing').get_attribute('open') is not None,'open comparison disclosure survives live rendering')
    shot('demo-guided-result.png')
    check(page.evaluate('apiCalls.every(([m,p])=>m===\'GET\'&&p.startsWith(\'history/period/\'))&&serviceCalls.length===0'),'trial review reads HA only')
    action('trial-keep').click();action('journal').wait_for();action('journal').click()
    check('Beibehalten' in text() and 'Optimierungstagebuch (1)' in text(),'explicit keep records completed decision')
    action('load').click();action('pump-form').wait_for(timeout=20000);action('pump-form').click()
    page.locator('#card [data-trial-input=from]').fill('82');page.locator('#card [data-trial-input=to]').fill('92');page.locator('#card [data-trial-input=pump-stable]').check();action('pump-prepare').click()
    check('Test nicht vorbereitet' in text(),'manual pump trial outside the bounded change is refused')
    page.locator('#card [data-trial-input=to]').fill('80');action('pump-prepare').click();action('trial-confirm').wait_for()
    check('82 % → 80 %' in text() and 'Manuell am Gerät' in text(),'manual pump test uses entered setpoints, never measured modulation')
    action('trial-confirm').click();action('trial-review').wait_for()
    check('Beobachtungsphase' in text(),'manual pump confirmation begins its own observation')
    action('trial-cancel').click();action('journal').wait_for()
    check('ohne Bewertung beendet' in text(),'cancel does not claim a rollback or change')
    # Alpha.32: a newly recorded device value waits, then supplies a bounded test.
    for r in fixture['config']['circuits'][0]['rooms']:
        a=fixture['hass']['states'][r['emitters'][0]['entity']]['attributes']
        a['current_temperature']=a['temperature'];a['hvac_action']='idle'
    next_now=changed_at+75*3600000
    open_card(next_now,reload=True)
    page.locator('#card [data-trial-input=pump-profile-value]').fill('86')
    action('pump-profile-save').click()
    check('Einstellungen stabilisieren' in text() and '86 %' in text() and 'Frühestens erneut analysieren' in text(),'new device setting gives concrete stabilization action and date')
    shot('demo-guided-stabilize.png')
    open_card(next_now+3600000,reload=True)
    check('Einstellungen stabilisieren' in text() and '86 %' in text(),'device profile and waiting phase persist after reload')
    open_card(next_now+73*3600000,reload=True)
    action('load').click();action('pump-suggested-prepare').wait_for(timeout=20000)
    check('Heizkreispumpe testen' in text() and '86 % → 84 %' in text(),'advisor calculates bounded lower trial from stable comfortable reference rooms')
    shot('demo-guided-pump-suggestion.png')
    action('pump-suggested-prepare').click();check('Test nicht vorbereitet' in text(),'suggested trial still requires explicit device-limit and stability confirmation')
    page.locator('#card [data-trial-input=pump-suggested-stable]').check();action('pump-suggested-prepare').click();action('trial-confirm').wait_for()
    check('86 % → 84 %' in text() and 'Änderung durchführen' in text(),'generated recommendation is prepared with exact confirmed values')
    action('trial-confirm').click();action('trial-review').wait_for()
    check(page.evaluate('card._oAdvisorJournal.pump.value===84'),'confirmed manual device value updates local profile')
    action('trial-cancel').click();action('pump-profile-save').wait_for()
    check(page.evaluate('card._oAdvisorJournal.pump===null'),'cancelled pump trial does not assume actual setting')
    for r in fixture['config']['circuits'][0]['rooms'][:2]:
        a=fixture['hass']['states'][r['emitters'][0]['entity']]['attributes']
        a['current_temperature']=a['temperature']-.8;a['hvac_action']='heating'
    open_card(next_now+150*3600000,reload=True)
    page.locator('#card [data-trial-input=pump-profile-value]').fill('82')
    page.locator('#card [data-trial-input=pump-profile-stable]').check();action('pump-profile-save').click()
    action('load').click();action('pump-suggested-prepare').wait_for(timeout=20000)
    check('82 % → 84 %' in text() and 'Heizanforderung' in text(),'two cold rooms with historical heating requests produce a small higher test')
    shot('demo-guided-pump-increase.png')
    check(page.evaluate("apiCalls.every(([m,p])=>m==='GET'&&p.startsWith('history/period/'))&&serviceCalls.length===0"),'new planner performs only permitted history reads')
    check(page.evaluate('serviceCalls.length===0'),'no HA service writes during guided interactions')
    check(not errors,f'no browser exceptions: {errors}')
    check(not requests,f'no external network requests: {requests}')
    browser.close()
print(f'{count} guided browser checks passed')
