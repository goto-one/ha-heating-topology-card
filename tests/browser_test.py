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
    page = browser.new_page(viewport={'width': 1200, 'height': 1200}, device_scale_factor=1)
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.set_content('''<!doctype html><html lang="de"><style>body{margin:0;padding:24px;background:#101419;font:14px system-ui}ha-heating-topology-card{display:block;max-width:1080px;margin:0 auto;border-radius:12px;overflow:hidden}ha-heating-topology-card-editor{display:block;width:440px;margin:24px auto;color:#e0e6eb;--primary-text-color:#e0e6eb;--secondary-text-color:#a6b0bb;--secondary-background-color:#202831;--divider-color:#465360;--primary-color:#8fc5e6}</style><ha-heating-topology-card id="card"></ha-heating-topology-card></html>''')
    page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    page.evaluate('''fixture => { window.fixture=fixture; window.card=document.querySelector('#card'); card.setConfig(fixture.config); card.hass=fixture.hass; }''', fixture)
    check(page.evaluate("customElements.get('ha-heating-topology-card') && window.customCards.length===1"), 'card registered once')
    check(page.locator('#card .room-body').count() == 6, 'six default rooms')
    check(page.locator('#card .floor-body').count() == 2, 'two floor heating surfaces')
    check(page.locator('#card .radiator-body').count() == 6, 'six provisional radiators')
    check(page.locator('#card .subtitle').count() == 0 and page.locator('#card .legend').count() == 0, 'compact header and hidden legend')
    check(page.locator('#card .flame.burning').count() == 1, 'burner active')
    check(page.locator('#card .pump-rotor.spinning').count() == 1, 'pump active')
    check(page.evaluate("const d=card.shadowRoot.querySelector('.pump-direction'); d && d.getAnimations().length===0 && d.getAttribute('d')==='M-11 -14 L19 0 L-11 14 Z'"), 'fixed hydraulic pump direction symbol')
    check(page.locator('#card .changeover-valve[data-route=heating] .valve-port.heating.selected').count() == 1, 'heating valve position modeled')
    check(page.locator('#card .storage-coil .flow-motion').count() == 0, 'idle heat exchanger has no motion')
    check(page.locator('#card .emitter-valve').count() == 8, 'eight functional valve symbols')
    check(page.locator('#card .instrument-bubble').count() == 4, 'four instrument bubbles')
    check(page.locator('#card .flow-motion').count() >= 3, 'measured primary flow animated')
    check('620 l/h' in page.locator('#card .topology').text_content(), 'volume flow')
    check(page.locator('#card .measurement-point').count() == 4 and page.locator('#card .instrument-tap').count() == 4, 'four pipe-mounted instruments')
    check(page.locator('#card .flow-motion.schematic:not(.branch-motion)').count() == 4, 'single-circuit manifolds animated schematically')
    page.evaluate("fixture.hass.states['sensor.demo_flow'].state='0.66'; fixture.hass.states['sensor.demo_flow'].attributes.unit_of_measurement='m³/h'; card.hass=fixture.hass")
    check('0,66 m³/h' in page.locator('#card .topology').text_content(), 'fractional volume flow in original unit')
    page.evaluate("fixture.hass.states['sensor.demo_flow'].state='620'; fixture.hass.states['sensor.demo_flow'].attributes.unit_of_measurement='l/h'; card.hass=fixture.hass")
    # Test the original live-update failure on a narrow, vertically scrollable page.
    page.set_viewport_size({'width': 620, 'height': 500})
    page.evaluate('''() => {
      const root=card.shadowRoot;
      window.savedScroll=root.querySelector('.diagram-scroll');
      window.savedSvg=root.querySelector('.topology');
      window.savedPipe=root.querySelector('.flow-motion');
      savedScroll.focus({preventScroll:true});
      savedScroll.scrollLeft=110;
      window.scrollTo(0,250);
    }''')
    page.wait_for_timeout(100)
    page.evaluate('''() => {
      window.savedScrollY=window.scrollY;
      window.savedScrollX=savedScroll.scrollLeft;
      window.savedAnimation=savedPipe.getAnimations()[0];
      fixture.hass.states['sensor.demo_supply'].state='36.7';
      card.hass=fixture.hass;
    }''')
    check(page.evaluate("savedScrollY>0 && savedScrollX>0"), 'regression precondition: both scroll positions nonzero')
    check(page.evaluate("savedScroll===card.shadowRoot.querySelector('.diagram-scroll') && savedSvg===card.shadowRoot.querySelector('.topology')"), 'live update preserves diagram nodes')
    check(page.evaluate("window.scrollY===savedScrollY && savedScroll.scrollLeft===savedScrollX"), 'live update preserves vertical and horizontal scroll')
    check(page.evaluate("card.shadowRoot.activeElement===savedScroll"), 'live update preserves focus')
    check(page.evaluate("!!savedAnimation && savedPipe===card.shadowRoot.querySelector('.flow-motion') && savedPipe.getAnimations()[0]===savedAnimation"), 'unrelated live update preserves running animation')
    check('36,7 °C' in page.locator('#card .topology').text_content(), 'live supply reading updated in place')
    page.evaluate("fixture.hass.states['sensor.demo_supply'].state='38.2'; card.hass=fixture.hass; savedScroll.blur(); savedScroll.scrollLeft=0; window.scrollTo(0,0)")
    page.set_viewport_size({'width': 1200, 'height': 1200})
    check('1,6 bar' in page.locator('#card .topology').text_content(), 'system pressure')
    check(page.locator('#card .emitter-status').all_text_contents().count('EIN') == 5, 'compact heating request labels')
    check(page.locator('#card .emitter-branch[data-branch-state=modeled] .branch-motion').count() == 10, 'active branches have two schematic flow paths each')
    check(page.locator('#card .emitter-branch[data-branch-state=modeled] .pipe.supply.conducting').count() == 5 and page.locator('#card .emitter-branch[data-branch-state=modeled] .pipe.return.conducting').count() == 5, 'active branches use supply and return colors')
    check(page.locator('#card .emitter-valve.open .valve-indicator').count() == 5 and page.locator('#card .emitter-valve.closed .valve-indicator').count() == 3, 'open and closed function symbols')
    page.evaluate("fixture.hass.states['switch.demo_floor_1'].state='off'; card.hass=fixture.hass")
    check(page.locator('#card .branch-motion').count()==8 and page.locator('#card .emitter-valve.closed').count()==4, 'switch OFF stops only its own branch and closes symbol')
    page.evaluate("fixture.hass.states['switch.demo_floor_1'].state='on'; card.hass=fixture.hass")

    check('42,8 kWh' in page.locator('#card .boiler-component').text_content() and page.locator('#card footer').count()==0, 'daily energy integrated into boiler')
    page.evaluate("fixture.config.show_legend=true; card.setConfig(fixture.config)")
    check(page.locator('#card .legend').count()==1 and 'schematisch' in page.locator('#card .legend').inner_text(), 'optional explanatory legend')
    page.evaluate("fixture.config.show_legend=false; card.setConfig(fixture.config)")
    check(page.locator('#card .legend').count()==0, 'legend hides again')
    page.evaluate("fixture.config.circuits[0].rooms[0].emitters[1].entity='climate.floor_test'; fixture.hass.states['climate.floor_test']={state:'heat',attributes:{current_temperature:20,temperature:24,hvac_action:'idle'}}; card.setConfig(fixture.config); card.hass=fixture.hass")
    check(page.locator('#card .emitter-status').all_text_contents().count('EIN')==4, 'floor climate idle')
    check('Soll 22 °C' in page.locator('#card .topology').text_content(), 'radiator target still preferred')
    page.evaluate("fixture.hass.states['climate.demo_room_1'].attributes.temperature=null; card.hass=fixture.hass")
    check('Soll 24 °C' in page.locator('#card .topology').text_content(), 'floor target fallback')
    page.evaluate("fixture.hass.states['climate.demo_room_1'].attributes.temperature=22; fixture.config.circuits[0].rooms[0].emitters[1].entity='switch.demo_floor_1'; card.setConfig(fixture.config); card.hass=fixture.hass")
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-dark.png'), animations='disabled')
    page.evaluate("fixture.hass.themes.darkMode=false; card.hass=fixture.hass; document.body.style.background='#e8edf0'")
    check(page.locator('#card .shell.light').count() == 1, 'automatic light mode')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-light.png'), animations='disabled')
    page.evaluate("fixture.hass.states['binary_sensor.demo_burner'].state='off'; card.hass=fixture.hass")
    check(page.locator('#card .flame.burning').count() == 0 and page.locator('#card .flow-motion').count() > 0, 'afterrun independent of burner')
    page.evaluate("fixture.hass.states['binary_sensor.demo_charge'].state='on'; fixture.hass.states['binary_sensor.demo_burner'].state='on'; fixture.hass.states['sensor.demo_supply'].state='60.2'; fixture.hass.states['sensor.demo_return'].state='48.6'; card.hass=fixture.hass")
    check(page.locator('#card .emitter-branch .branch-motion').count() == 0, 'DHW mode stops all emitter branches')
    check(page.locator('#card path.pipe.supply[d*=" 190 V238 H28 V"]').count() == 1 and page.locator('#card path.pipe.supply.conducting[d*=" 190 V238 H28 V"]').count() == 0, 'heating branch present but inactive in DHW')
    check(page.locator('#card .flow-motion.schematic').count() == 0, 'DHW stops heating manifold motion')
    check(page.evaluate("savedScroll===card.shadowRoot.querySelector('.diagram-scroll') && savedSvg===card.shadowRoot.querySelector('.topology')"), 'DHW change preserves diagram nodes')
    check(page.locator('#card .storage-coil.charging').count() == 1, 'tank charging indicated')
    check(page.locator('#card .changeover-valve[data-route=storage] .valve-port.storage.selected').count() == 1, 'storage valve position modeled')
    check(page.locator('#card .storage-coil .flow-motion').count() == 2, 'both primary coil segments animate during measured charge')
    check(page.evaluate('''() => {
      const root=card.shadowRoot;
      const inlet=root.querySelector('.coil-inlet .pipe');
      const outlet=root.querySelector('.coil-outlet .pipe');
      const start=inlet.getPointAtLength(0), joint=inlet.getPointAtLength(inlet.getTotalLength());
      const next=outlet.getPointAtLength(0), end=outlet.getPointAtLength(outlet.getTotalLength());
      const equal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<0.1;
      const external=[...root.querySelectorAll('svg.topology > g > path.pipe.conducting')];
      return start.y>end.y && equal(joint,next)
        && external.some(p=>p.classList.contains('supply')&&equal(p.getPointAtLength(p.getTotalLength()),start))
        && external.some(p=>p.classList.contains('return')&&equal(p.getPointAtLength(0),end));
    }'''), 'continuous heat exchanger path from lower supply to upper return')
    if args.screenshots:
        page.evaluate("fixture.hass.themes.darkMode=true; card.hass=fixture.hass; document.body.style.background='#101419'")
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-storage.png'), animations='disabled')
    page.evaluate("fixture.hass.states['sensor.demo_flow'].state='0'; card.hass=fixture.hass")
    check(page.locator('#card .flow-motion').count() == 0, 'zero flow stops pipe animation')
    check(page.locator('#card .storage-coil.charging').count() == 1 and page.locator('#card .storage-coil .flow-motion').count() == 0, 'charge request without flow remains static')
    check(page.locator('#card .pump-rotor.spinning').count() == 1, 'pump bit remains independent')
    page.evaluate("fixture.hass.states['sensor.demo_flow'].state='unavailable'; fixture.hass.states['binary_sensor.demo_charge'].state='unavailable'; card.hass=fixture.hass")
    check(page.locator('#card .flow-motion').count() == 0, 'missing flow not invented')
    check('Ladezustand unbekannt' in page.locator('#card .topology').text_content(), 'unknown charge displayed')
    page.evaluate("window.moreInfo=''; card.addEventListener('hass-more-info',e=>window.moreInfo=e.detail.entityId)")
    page.locator('#card [data-entity="sensor.demo_pressure"] text').last.click()
    check(page.evaluate('window.moreInfo') == 'sensor.demo_pressure', 'more info event')
    page.evaluate("fixture.config.animations=false; fixture.config.show_storage=false; card.setConfig(fixture.config); fixture.hass.states['sensor.demo_flow'].state='620'; card.hass=fixture.hass")
    check(page.locator('#card .storage-component').count() == 0, 'storage optional')
    check(page.locator('#card .flow-motion').count() == 0, 'animation option')
    page.evaluate("fixture.config.circuits.push(structuredClone(fixture.config.circuits[0])); fixture.config.circuits[1].name='Heizkreis 2'; card.setConfig(fixture.config)")
    check(page.locator('#card .circuit-body').count() == 2, 'additional circuit rendered')
    page.evaluate("fixture.config.circuits.pop(); card.setConfig(fixture.config)")
    page.set_viewport_size({'width':390,'height':844})
    check(page.evaluate("const o=card.shadowRoot.querySelector('.diagram-scroll'); o.scrollWidth>o.clientWidth"), 'narrow screen scrollable')
    page.set_viewport_size({'width':1200,'height':1200})
    page.evaluate('''window.editor=card.constructor.getConfigElement(); document.body.append(editor); editor.setConfig(fixture.config); editor.hass=fixture.hass; editor.addEventListener('config-changed',e=>{window.latest=e.detail.config; card.setConfig(latest); editor.setConfig(latest);});''')
    check(page.locator('ha-heating-topology-card-editor .editor-header').inner_text().endswith('v0.1.0-alpha.4'), 'editor version')
    page.locator('ha-heating-topology-card-editor input[data-path="show_legend"]').check()
    check(page.evaluate('latest.show_legend') and page.locator('#card .legend').count()==1, 'editor legend toggle')
    page.locator('ha-heating-topology-card-editor input[data-path="show_legend"]').uncheck()

    page.locator('ha-heating-topology-card-editor input[data-path="entities.supply"]').fill('sensor.new_supply')
    page.locator('ha-heating-topology-card-editor input[data-path="entities.supply"]').press('Tab')
    check(page.evaluate('latest.entities.supply') == 'sensor.new_supply', 'entity assignment')
    page.locator('ha-heating-topology-card-editor details[data-section="circuits"] summary').first.click()
    page.locator('ha-heating-topology-card-editor [data-action="add-circuit"]').click()
    check(page.evaluate('latest.circuits.length') == 2, 'editor adds circuit')
    page.locator('ha-heating-topology-card-editor details[data-section="circuits.0"] summary').first.click()
    page.locator('ha-heating-topology-card-editor [data-action="add-room"][data-list="circuits.0.rooms"]').click()
    check(page.evaluate('latest.circuits[0].rooms.length') == 7, 'editor adds room')
    page.locator('ha-heating-topology-card-editor details[data-section="circuits.0.rooms.0"] summary').first.click()
    page.locator('ha-heating-topology-card-editor [data-action="add-floor"][data-list="circuits.0.rooms.0.emitters"]').click()
    check(page.evaluate('latest.circuits[0].rooms[0].emitters.length') == 3, 'editor adds surface')
    page.locator('ha-heating-topology-card-editor details[data-section="circuits.0.rooms.0.emitters.2"] summary').first.click()
    page.locator('ha-heating-topology-card-editor [data-action="remove"][data-list="circuits.0.rooms.0.emitters.2"]').click()
    check(page.evaluate('latest.circuits[0].rooms[0].emitters.length') == 2, 'editor removes surface')
    if args.screenshots:
        page.locator('ha-heating-topology-card-editor').screenshot(path=str(ROOT / 'docs/screenshots/demo-editor.png'), animations='disabled')
    page.evaluate('''customElements.define('ha-entity-picker',class extends HTMLElement{}); window.nativeEditor=card.constructor.getConfigElement(); document.body.append(nativeEditor); nativeEditor.setConfig(latest); nativeEditor.hass=fixture.hass; nativeEditor.addEventListener('config-changed',e=>window.nativeConfig=e.detail.config);''')
    check(page.evaluate("nativeEditor.shadowRoot.querySelector('[data-picker=\"entities.flow\"]').hass===fixture.hass"), 'HA picker adapter receives state')
    page.evaluate("nativeEditor.shadowRoot.querySelector('[data-picker=\"entities.flow\"]').dispatchEvent(new CustomEvent('value-changed',{detail:{value:'sensor.new_flow'}}))")
    check(page.evaluate('nativeConfig.entities.flow') == 'sensor.new_flow', 'HA picker event')
    check(page.evaluate("nativeEditor.shadowRoot.querySelector('[data-picker=\"circuits.0.rooms.0.emitters.1.entity\"]').includeDomains.includes('climate')"), 'floor picker accepts climate')
    page.evaluate("nativeEditor.shadowRoot.querySelector('[data-picker=\"circuits.0.rooms.0.emitters.1.entity\"]').dispatchEvent(new CustomEvent('value-changed',{detail:{value:'climate.test_floor'}}))")
    check(page.evaluate("nativeConfig.circuits[0].rooms[0].emitters[1].entity==='climate.test_floor'"), 'floor climate assignment preserved')

    check(not errors, f'no browser errors: {errors}')
    check(not any(url.startswith(('http:', 'https:')) for url in requests), 'no external requests')
    browser.close()
print(f'{count} browser checks passed')
