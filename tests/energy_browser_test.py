"""Local UI checks using simulated HA states, not a live Home Assistant instance."""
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
fixture = json.loads(subprocess.check_output(['node', 'tools/demo.mjs'], cwd=ROOT, text=True, encoding='utf-8'))
count = 0


def check(condition, label):
    global count
    assert condition, label
    count += 1
    print('PASS', label)


with sync_playwright() as playwright:
    executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    browser = playwright.chromium.launch(headless=True, executable_path=executable, args=['--no-sandbox'])
    errors = []
    requests = []
    # Real component lifecycle, simulated HA History API only.
    energy_page = browser.new_page(viewport={'width': 828, 'height': 1000}, device_scale_factor=1)
    energy_page.on('pageerror', lambda error: errors.append(str(error)))
    energy_page.on('request', lambda request: requests.append(request.url))
    energy_page.set_content('<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#08282b;font:14px system-ui}ha-heating-topology-card{display:block;width:780px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>')
    energy_page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    energy_page.evaluate("""fixture => {
      window.card=document.querySelector('#card'); window.energyFixture=fixture;
      window.energyCalls=[]; window.energyMode='valid';
      window.energyMoreInfo=[];
      card.addEventListener('hass-more-info',event=>energyMoreInfo.push(event.detail.entityId));
      card._oEnergyHistory._fnNow=()=>Date.parse('2026-12-24T11:37:00+01:00');
      fixture.hass.config.time_zone='Europe/Berlin';
      const gas=fixture.config.entities.gas_today, electricity=fixture.config.entities.electricity_today;
      const stamp='2026-12-24T11:36:00+01:00';
      Object.assign(fixture.hass.states[gas],{state:'4.2',last_updated:stamp,attributes:{unit_of_measurement:'m³'}});
      Object.assign(fixture.hass.states[electricity],{state:'0.85',last_updated:stamp,attributes:{unit_of_measurement:'kWh'}});
      fixture.hass.callApi=(method,path)=>{
        energyCalls.push({method,path});
        if(energyMode==='error')return Promise.reject(new Error('Recorder unavailable'));
        if(energyMode==='empty')return Promise.resolve([]);
        const row=(id,state,time,unit)=>({entity_id:id,state:String(state),last_updated:time,attributes:{unit_of_measurement:unit}});
        return Promise.resolve([
          [row(gas,0,'2026-12-23T00:00:00+01:00','m³'),row(gas,energyMode==='zero'?0:3.5,'2026-12-23T11:30:00+01:00','m³'),row(gas,9,'2026-12-23T22:00:00+01:00','m³')],
          [row(electricity,1,'2026-12-23T11:35:00+01:00','kWh'),row(electricity,4,'2026-12-23T22:00:00+01:00','kWh')]
        ]);
      };
      window.energyRefresh=()=>{card.setConfig(fixture.config);card.hass=fixture.hass;};
      window.energyComparison=()=>Array.from(card.shadowRoot.querySelectorAll('.energy-comparison')).map(el=>el.textContent);
      energyRefresh();
    }""", fixture)
    energy_page.wait_for_function("energyComparison().join('|')==='+0,7 m³ (+20 %)|−0,15 kWh (−15 %)'")
    check(energy_page.evaluate("energyCalls.length===1 && energyCalls[0].method==='GET' && decodeURIComponent(energyCalls[0].path).includes('sensor.demo_electricity_today,sensor.demo_gas_today')"), 'energy history batches both sensors in one read-only request')
    check(energy_page.evaluate("card.shadowRoot.querySelector('.energy-more').textContent==='+0,7 m³ (+20 %)' && card.shadowRoot.querySelector('.energy-less').textContent==='−0,15 kWh (−15 %)'") , 'more and less consumption relative to yesterday at same time')
    check(energy_page.evaluate("card.shadowRoot.querySelector('.energy-with-comparison title').textContent.includes('Gestern bis 11:37 Uhr: 3,5 m³')"), 'energy tooltip discloses reference value and time')
    check(energy_page.evaluate("getComputedStyle(card.shadowRoot.querySelector('.energy-more')).fill==='rgb(255, 154, 144)' && getComputedStyle(card.shadowRoot.querySelector('.energy-less')).fill==='rgb(128, 230, 163)'"), 'dark theme color distinction')
    energy_page.evaluate("window.energyHeight=card.getBoundingClientRect().height; window.energySvg=card.shadowRoot.querySelector('.topology'); for(let i=0;i<20;i++)card.hass=energyFixture.hass")
    check(energy_page.evaluate("energyCalls.length===1 && energySvg===card.shadowRoot.querySelector('.topology')"), 'HA state updates reuse history and preserve SVG')
    for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
        check(energy_page.evaluate("""async font => {
          card.style.setProperty('--paper-font-body1_-_font-family',font); await document.fonts.ready;
          const box=e=>e.getBBox(), root=card.shadowRoot, divider=box(root.querySelector('.boiler-display-divider'));
          const groups=Array.from(root.querySelectorAll('.energy-with-comparison')), panels=groups.map(group=>box(group.querySelector('.energy-panel')));
          return groups.length===2&&panels[0].y+panels[0].height<panels[1].y&&groups.every((group,i)=>{
            const a=Array.from(group.querySelectorAll('text')).map(box), panel=panels[i];
            return panel.x+panel.width<divider.x&&a.length===3&&a.every(b=>b.x>=panel.x+3&&b.x+b.width<=panel.x+panel.width-3&&b.y>=panel.y&&b.y+b.height<=panel.y+panel.height)&&a[0].y+a[0].height<=a[1].y+.5&&a[1].y+a[1].height<=a[2].y+.5;
          });
        }""",font), f'energy text fits the two left-hand panels without overlaps ({font})')
    energy_page.evaluate("card.style.removeProperty('--paper-font-body1_-_font-family')")
    for index, key in enumerate(('gas_today', 'electricity_today')):
        target = energy_page.locator('#card .info-target:has(.boiler-energy)').nth(index)
        target.locator('.energy-reading').click()
        target.focus()
        target.press('Enter')
        target.press('Space')
        check(energy_page.evaluate('''([index,key])=>energyMoreInfo.length===(index+1)*3&&energyMoreInfo.slice(-3).every(entity=>entity===energyFixture.config.entities[key])''', [index, key]),
              f'{key}: relocated reading opens its own entity by click, Enter and Space')
    if args.screenshots:
        energy_page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-energy-comparison.png'), animations='disabled')
    energy_page.evaluate("energyFixture.hass.themes.darkMode=false; card.hass=energyFixture.hass;document.body.style.background='#edf1f3'")
    check(energy_page.evaluate("getComputedStyle(card.shadowRoot.querySelector('.energy-more')).fill==='rgb(165, 42, 33)' && getComputedStyle(card.shadowRoot.querySelector('.energy-less')).fill==='rgb(35, 109, 60)'"), 'light theme color distinction')
    if args.screenshots:
        energy_page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-energy-comparison-light.png'), animations='disabled')
    # Small changes must be visible without increasing the SVG dimensions.
    energy_page.evaluate("energyFixture.hass.states[energyFixture.config.entities.gas_today].state='3.51';energyFixture.hass.states[energyFixture.config.entities.electricity_today].state='0.998';card.hass=energyFixture.hass")
    check(energy_page.evaluate("energyComparison().join('|')==='+0,01 m³ (+0,3 %)|−0,002 kWh (−0,2 %)' && energyCalls.length===1 && card.getBoundingClientRect().height===energyHeight"), 'fine-grained differences use cached data and preserve height')
    for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
        check(energy_page.evaluate("""async font => {
          card.style.setProperty('--paper-font-body1_-_font-family',font); await document.fonts.ready;
          return Array.from(card.shadowRoot.querySelectorAll('.energy-comparison')).every(el=>{
            const b=el.getBBox(),panel=el.closest('.boiler-energy').querySelector('.energy-panel').getBBox();
            return b.x>=panel.x+3&&b.x+b.width<=panel.x+panel.width-3&&b.y>=panel.y&&b.y+b.height<=panel.y+panel.height;
          });
        }""",font), f'precise energy labels fit panel ({font})')
    energy_page.evaluate("card.style.removeProperty('--paper-font-body1_-_font-family'); energyFixture.hass.states[energyFixture.config.entities.gas_today].state='4.2';energyFixture.hass.states[energyFixture.config.entities.electricity_today].state='0.85';card.hass=energyFixture.hass")
    energy_page.evaluate("window.energyEditor=card.constructor.getConfigElement();document.body.append(energyEditor);energyEditor.setConfig(energyFixture.config);energyEditor.hass=energyFixture.hass;energyEditor.addEventListener('config-changed',e=>{energyFixture.config=e.detail.config;energyRefresh();energyEditor.setConfig(e.detail.config)})")
    energy_page.locator('ha-heating-topology-card-editor details[data-section="general"] summary').click() if not energy_page.locator('ha-heating-topology-card-editor details[data-section="general"]').evaluate('(el)=>el.open') else None
    energy_page.locator('ha-heating-topology-card-editor [data-path="show_energy_comparison"]').uncheck()
    check(energy_page.evaluate("energyFixture.config.show_energy_comparison===false && energyComparison().length===0 && card.getBoundingClientRect().height===energyHeight"), 'editor disables comparison without height change')
    energy_page.evaluate("card.hass=energyFixture.hass")
    check(energy_page.evaluate('energyCalls.length===1'), 'disabled comparison performs no request')
    energy_page.evaluate("energyMode='zero'")
    energy_page.locator('ha-heating-topology-card-editor [data-path="show_energy_comparison"]').check()
    energy_page.wait_for_function("energyComparison()[0]==='+4,2 m³ (— %)'")
    check(energy_page.evaluate("energyCalls.length===2 && energyComparison()[0]==='+4,2 m³ (— %)'") , 'zero reference shows absolute delta and undefined percent')
    energy_page.evaluate("energyFixture.hass.states[energyFixture.config.entities.gas_today].state='unavailable';card.hass=energyFixture.hass")
    check(energy_page.evaluate("energyComparison()[0]==='Vortag: —' && energyComparison()[1]==='−0,15 kWh (−15 %)'") , 'unavailable current sensor suppresses only its own comparison')
    energy_page.evaluate("energyFixture.config.show_energy_comparison=false;energyRefresh();energyMode='error';energyFixture.config.show_energy_comparison=true;energyRefresh()")
    energy_page.wait_for_function('energyCalls.length===3 && !card._oEnergyHistory._oRequest')
    check(energy_page.evaluate("energyComparison().every(x=>x==='Vortag: —')"), 'failed history remains neutral, not zero')
    energy_page.close()
    check(not errors, f'no browser errors: {errors}')
    check(not any(url.startswith(('http:', 'https:')) for url in requests), 'no external requests')
    browser.close()
print(f'{count} energy browser checks passed')
