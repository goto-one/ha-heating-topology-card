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
parser.add_argument('--fuel-screenshots', action='store_true')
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
    check(page.locator('#card [data-entity="sensor.demo_burner_modulation"] .large-value').text_content() == '24,0 %', 'burner fixed decimal')
    check(page.locator('#card [data-entity="sensor.demo_pump_modulation"] .value').text_content() == '45,0 %', 'pump fixed decimal')
    page.evaluate("fixture.hass.states['sensor.demo_burner_modulation'].state='21.34'; fixture.hass.states['sensor.demo_pump_modulation'].state='78.2'; card.hass=fixture.hass")
    check(page.locator('#card [data-entity="sensor.demo_burner_modulation"] .large-value').text_content() == '21,3 %' and page.locator('#card [data-entity="sensor.demo_pump_modulation"] .value').text_content() == '78,2 %', 'live modulation precision')
    page.evaluate("fixture.hass.states['sensor.demo_burner_modulation'].state='unavailable'; card.hass=fixture.hass")
    check(page.locator('#card [data-entity="sensor.demo_burner_modulation"] .large-value').text_content() == '—', 'missing modulation remains unknown')
    page.evaluate("fixture.hass.states['sensor.demo_burner_modulation'].state='24'; fixture.hass.states['sensor.demo_pump_modulation'].state='45'; card.hass=fixture.hass")
    check(page.evaluate("const d=card.shadowRoot.querySelector('.pump-direction'); d && d.getAnimations().length===0 && d.getAttribute('d')==='M-11 -14 L19 0 L-11 14 Z'"), 'fixed hydraulic pump direction symbol')
    check(page.locator('#card .changeover-valve[data-route=heating] .valve-port.heating.selected').count() == 1, 'heating valve position modeled')
    check(page.locator('#card .storage-coil .flow-motion').count() == 0, 'idle heat exchanger has no motion')
    check(page.locator('#card .storage-component text.storage-status').count() == 0 and page.locator('#card .storage-name').text_content() == fixture['config']['storage_name'], 'idle storage shows name instead of charge status')
    check(page.locator('#card .emitter-valve').count() == 8, 'eight functional valve symbols')
    check(page.locator('#card .instrument-bubble').count() == 4, 'four instrument bubbles')
    # Alpha.22: the common return enters the boiler from the right and
    # crosses the heating supply with transparent clearance, not a T.
    page.evaluate("""() => {
      window.sideReturnGeometry = () => {
        const r=card.shadowRoot, body=r.querySelector('.boiler-component .component-body').getBBox();
        const b=body.x+body.width, ret=[...r.querySelectorAll('svg.topology > g > path.pipe.return')].find(p=>{
          const e=p.getPointAtLength(p.getTotalLength()); return e.x===b && e.y>body.y && e.y<body.y+body.height;
        });
        if(!ret) return false;
        const end=ret.getPointAtLength(ret.getTotalLength()), before=ret.getPointAtLength(ret.getTotalLength()-20);
        const start=ret.getPointAtLength(0), x=end.x+34, y=356;
        const under=r.querySelector('.heating-supply-underpass'), hole=r.querySelector('.pipe-crossing-cutout');
        const metric=[...r.querySelectorAll('.measurement-point')].at(-1);
        const meterX=metric.querySelector('.instrument-symbol').transform.baseVal.getItem(0).matrix.e;
        const supply=r.querySelector('.primary-supply .pipe');
        const supplyStart=supply.getPointAtLength(0);
        const coil=r.querySelector('.boiler-coil-tube');
        // Inspect beyond the former step 24 units inside the inlet. Every
        // point must continue the external pipe's horizontal leftward tangent.
        const straightEntry=Array.from({length:101},(_,index)=>coil.getPointAtLength(index))
          .every((point,index)=>Math.abs(point.x-(end.x-index))<.01&&Math.abs(point.y-end.y)<.01);
        const underPath=under?.querySelector('.pipe');
        return body.height===290 && end.x===supplyStart.x && end.y===214 && before.x>end.x && before.y===end.y && straightEntry &&
          start.y===400 && ret.getAttribute('d')===`M${start.x} 400 H${x} V214 H${b}` &&
          under?.getAttribute('mask')==='url(#ht-heating-supply-crossing)' && underPath &&
          underPath.getAttribute('d').includes(' V356 H') &&
          +hole.getAttribute('x')===x-6.5 && +hole.getAttribute('y')===y-12 && +hole.getAttribute('width')===13 &&
          +hole.getAttribute('height')===24 && hole.getAttribute('fill')==='black' &&
          (+hole.getAttribute('width')-parseFloat(getComputedStyle(ret.previousElementSibling).strokeWidth))/2>=1.5 &&
          (+hole.getAttribute('width')-parseFloat(getComputedStyle(ret.previousElementSibling).strokeWidth))/2<=2.5 &&
          ![...r.querySelectorAll('.junction')].some(e=>+e.getAttribute('cx')===x && +e.getAttribute('cy')===y) &&
          meterX>x+200 && +metric.dataset.pipeY===400;
      };
      window.commonReturnMotion = () => {
        const r=card.shadowRoot, body=r.querySelector('.boiler-component .component-body').getBBox();
        const ret=[...r.querySelectorAll('svg.topology > g > path.pipe.return')].find(p=>{
          const e=p.getPointAtLength(p.getTotalLength());return e.x===body.x+body.width && e.y===214;
        });
        return !!ret?.parentElement.querySelector('.flow-motion[d="'+ret.getAttribute('d')+'"]');
      };
    }""")
    check(page.evaluate('sideReturnGeometry() && commonReturnMotion()'), 'side-connected return and transparent unconnected crossing in heating mode')
    check(page.locator('#card .flow-motion').count() >= 3, 'measured primary flow animated')
    check('620 l/h' in page.locator('#card .topology').text_content(), 'volume flow')
    check(page.locator('#card .measurement-point').count() == 4 and page.locator('#card .instrument-tap').count() == 3, 'four instruments with three measuring connections')
    check(page.evaluate("""() => {
      const points=[...card.shadowRoot.querySelectorAll('.measurement-point')];
      const [supply,flow,pressure,ret]=points;
      const center=p=>p.querySelector('.instrument-symbol').transform.baseVal.getItem(0).matrix;
      const pipeY=p=>Number(p.dataset.pipeY);
      const connected=(p,below)=>{
        const c=center(p),r=Number(p.querySelector('.instrument-bubble').getAttribute('r'));
        const leader=p.querySelector('.instrument-leader');
        const a=leader.getPointAtLength(0),b=leader.getPointAtLength(leader.getTotalLength());
        return Math.abs(a.x-c.e)<.001 && a.y===pipeY(p) && Math.abs(b.x-c.e)<.001 && b.y===c.f+(below?-r:r)
          && (below?c.f>pipeY(p):c.f<pipeY(p));
      };
      return supply.querySelector('.thermometer') && ret.querySelector('.thermometer')
        && connected(supply,false) && connected(ret,false) && connected(pressure,false)
        && pressure.querySelector('.pressure-arrow').getAttribute('d')==='M-7 7 L5.7 -5.7' && pressure.querySelector('.instrument-arrowhead')
        && center(flow).f===pipeY(flow) && !flow.querySelector('.instrument-leader')
        && flow.querySelectorAll('.flow-arc').length===2
        && !card.shadowRoot.querySelector('.instrument-letter');
    }"""), 'hydraulic temperature, pressure and inline flow symbols match requested geometry')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, flow=r.querySelector('[data-instrument="flow"]');
      const arcs=[...flow.querySelectorAll('.flow-arc')];
      const top=arcs[0], bottom=arcs[1], mid=e=>e.getPointAtLength(e.getTotalLength()/2);
      return top.getPointAtLength(0).y<mid(top).y && mid(top).y<0 &&
        bottom.getPointAtLength(0).y>mid(bottom).y && mid(bottom).y>0 &&
        Math.abs(mid(top).y+mid(bottom).y)<.01 &&
        Math.abs(top.getPointAtLength(0).x-top.getPointAtLength(top.getTotalLength()).x)>17;
    }"""), 'flow meter arcs bow inward from top and bottom as in reference')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, flow=r.querySelector('[data-instrument="flow"]');
      const c=flow.transform.baseVal.getItem(0).matrix;
      const hole=r.querySelector('.inline-meter-cutout');
      const group=r.querySelector('.primary-supply');
      return +hole.getAttribute('cx')===c.e && +hole.getAttribute('cy')===c.f &&
        hole.getAttribute('r')===flow.querySelector('.instrument-bubble').getAttribute('r') &&
        group.getAttribute('mask')==='url(#ht-inline-meter-cutout)' &&
        group.querySelector('.flow-motion') && group.querySelector('.pipe-rim') && group.querySelector('.pipe-shine') &&
        [...r.querySelectorAll('.instrument-bubble')].every(e=>getComputedStyle(e).fill==='rgba(0, 0, 0, 0)');
    }"""), 'transparent inline meter masks all visible pipe layers without interrupting underlying animated path')
    check(page.evaluate("const v=card.shadowRoot.querySelector('.changeover-valve'); !v.querySelector('text') && v.closest('.info-target').getAttribute('aria-label').includes('Dreiwege-Umschaltventil')"), 'changeover valve has no visible text but retains accessible entity label')
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      const points=[...r.querySelectorAll('.measurement-point')];
      const box=e=>e.getBoundingClientRect();
      return points.slice(0,3).every(p=>box(p.querySelector('.metric-value')).bottom<box(p.querySelector('.instrument-bubble')).top)
        && box(points[3].querySelector('.instrument-bubble')).right<box(points[3].querySelector('.metric-label')).left
        && box(points[3].querySelector('.metric-label')).right<box(points[3].querySelector('.metric-value')).left
        && box(points[3].querySelector('.metric-value')).bottom<box(r.querySelector('.circuit-body')).top;
    }"""), 'instrument circles and readings retain clear vertical spacing')
    for font in ('DejaVu Sans, sans-serif', 'Arial, sans-serif', 'monospace'):
        check(page.evaluate("""async font => {
          const property='--paper-font-body1_-_font-family';
          const old=card.style.getPropertyValue(property),priority=card.style.getPropertyPriority(property);
          try {
            card.style.setProperty(property,font);
            await document.fonts.ready;
            const r=card.shadowRoot, points=[...r.querySelectorAll('.measurement-point')];
            const box=e=>e.getBoundingClientRect();
            return points.slice(0,3).every(p=>box(p.querySelector('.metric-label')).bottom<box(p.querySelector('.metric-value')).top
              && box(p.querySelector('.metric-value')).bottom<box(p.querySelector('.instrument-bubble')).top)
              && box(points[3].querySelector('.instrument-bubble')).right<box(points[3].querySelector('.metric-label')).left
              && box(points[3].querySelector('.metric-label')).right<box(points[3].querySelector('.metric-value')).left
              && box(points[3].querySelector('.metric-value')).bottom<box(r.querySelector('.circuit-body')).top;
          } finally {
            if(old) card.style.setProperty(property,old,priority);
            else card.style.removeProperty(property);
          }
        }""",font), f'instrument and value spacing with {font}')
    # Alpha.25: the return instrument is attached above the same pipe, while
    # the complete circuit layout moves up as a unit (no squeezed room rows).
    check(page.evaluate("""() => {
      const r=card.shadowRoot, p=r.querySelector('[data-layout="compact-return"]');
      const y=+p.dataset.pipeY, label=p.querySelector('.metric-label'), value=p.querySelector('.metric-value');
      const x=p.querySelector('.instrument-symbol').transform.baseVal.getItem(0).matrix.e;
      const vb=r.querySelector('.topology').viewBox.baseVal;
      const circ=r.querySelector('.circuit-body'), rooms=[...r.querySelectorAll('.room-body')];
      const group=p.getBBox(), storage=r.querySelector('.storage-component').getBBox();
      return y===400 && +circ.getAttribute('y')===y+22 && x===vb.width-34-224 &&
        +label.getAttribute('y')===+value.getAttribute('y') && +value.getAttribute('y')<y &&
        group.y>storage.y+storage.height && group.x+group.width<vb.width-34 &&
        value.classList.contains('cool-text') && value.getAttribute('text-anchor')==='start' &&
        rooms.every(e=>+e.getAttribute('height')===208) &&
        +rooms[3].getAttribute('y')-+rooms[0].getAttribute('y')===248 &&
        p.closest('[data-entity]').dataset.entity==='sensor.demo_return';
    }"""), 'compact return measurement keeps correct tap, sensor, color, and room geometry')
    for value, unit, expected in [('unavailable','°C','—'), ('0','°C','0 °C'), ('-10.1','°C','-10,1 °C'), ('100.4','°F','100,4 °F')]:
        page.evaluate("""([value,unit])=>{const s=fixture.hass.states['sensor.demo_return'];s.state=value;s.attributes.unit_of_measurement=unit;card.hass=fixture.hass}""", [value,unit])
        check(page.locator('#card [data-layout="compact-return"] .metric-value').text_content()==expected and page.evaluate("""() => {
          const p=card.shadowRoot.querySelector('[data-layout="compact-return"]');
          const box=e=>e.getBoundingClientRect();
          return box(p.querySelector('.metric-label')).right<box(p.querySelector('.metric-value')).left && box(p.querySelector('.metric-value')).bottom<box(p.querySelector('.instrument-tap')).top;
        }"""), f'compact return shows {expected} without overlap')
    page.evaluate("fixture.hass.states['sensor.demo_return'].state='30.1'; fixture.hass.states['sensor.demo_return'].attributes.unit_of_measurement='°C'; card.hass=fixture.hass")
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
    check(page.locator('#card .surface.requested').count() == 5 and not any(page.locator('#card .emitter-status').all_text_contents()), 'active heating surfaces use symbols without binary text')
    check(page.locator('#card .emitter-branch[data-branch-state=modeled] .branch-motion').count() == 10, 'active branches have two schematic flow paths each')
    check(page.locator('#card .emitter-branch[data-branch-state=modeled] .pipe.supply.conducting').count() == 5 and page.locator('#card .emitter-branch[data-branch-state=modeled] .pipe.return.conducting').count() == 5, 'active branches use supply and return colors')
    check(page.locator('#card .emitter-valve.open .valve-indicator').count() == 5 and page.locator('#card .emitter-valve.closed .valve-indicator').count() == 3, 'open and closed function symbols')
    check(page.evaluate("""() => {
      const root=card.shadowRoot;
      const active=getComputedStyle(root.querySelector('.shell')).getPropertyValue('--ht-active').trim();
      const sample=document.createElement('span'); sample.style.color=active; root.append(sample);
      const color=getComputedStyle(sample).color; sample.remove();
      const open=[...root.querySelectorAll('.emitter-valve.open rect.valve-actuator')];
      const closed=[...root.querySelectorAll('.emitter-valve.closed rect.valve-actuator')];
      return open.length===5 && closed.length===3 && open.every(x=>getComputedStyle(x).fill===color) && closed.every(x=>getComputedStyle(x).fill==='none');
    }"""), 'active actuator rectangles green, closed rectangles unfilled')
    page.evaluate("fixture.hass.states['switch.demo_floor_1'].state='off'; card.hass=fixture.hass")
    check(page.locator('#card .branch-motion').count()==8 and page.locator('#card .emitter-valve.closed').count()==4, 'switch OFF stops only its own branch and closes symbol')
    check(page.evaluate("[...card.shadowRoot.querySelectorAll('.emitter-valve.closed rect.valve-actuator')].every(x=>getComputedStyle(x).fill==='none')"), 'live switch off clears actuator fill')
    page.evaluate("fixture.hass.states['switch.demo_floor_1'].state='unavailable'; card.hass=fixture.hass")
    check(page.evaluate("[...card.shadowRoot.querySelectorAll('.emitter-valve.unknown rect.valve-actuator')].length===1 && getComputedStyle(card.shadowRoot.querySelector('.emitter-valve.unknown rect.valve-actuator')).fill==='none'"), 'unknown actuator neutral')
    check(page.locator('#card .emitter-status.state-unknown').text_content()=='?', 'unknown local heating request remains visible')
    page.evaluate("fixture.hass.states['switch.demo_floor_1'].state='on'; card.hass=fixture.hass")

    check('42,8 kWh' in page.locator('#card .boiler-component').text_content() and page.locator('#card footer').count()==0, 'daily energy integrated into boiler')
    page.evaluate("fixture.config.show_legend=true; card.setConfig(fixture.config)")
    check(page.locator('#card .legend').count()==1 and 'schematisch' in page.locator('#card .legend').inner_text(), 'optional explanatory legend')
    page.evaluate("fixture.config.show_legend=false; card.setConfig(fixture.config)")
    check(page.locator('#card .legend').count()==0, 'legend hides again')
    page.evaluate("fixture.config.circuits[0].rooms[0].emitters[1].entity='climate.floor_test'; fixture.hass.states['climate.floor_test']={state:'heat',attributes:{current_temperature:20,temperature:24,hvac_action:'idle'}}; card.setConfig(fixture.config); card.hass=fixture.hass")
    check(page.locator('#card .surface.requested').count()==4, 'floor climate idle')
    check('Soll 22 °C' in page.locator('#card .topology').text_content(), 'radiator target still preferred')
    page.evaluate("fixture.hass.states['climate.demo_room_1'].attributes.temperature=null; card.hass=fixture.hass")
    check('Soll 24 °C' in page.locator('#card .topology').text_content(), 'floor target fallback')
    page.evaluate("fixture.hass.states['climate.demo_room_1'].attributes.temperature=22; fixture.config.circuits[0].rooms[0].emitters[1].entity='switch.demo_floor_1'; card.setConfig(fixture.config); card.hass=fixture.hass")
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-dark.png'), animations='disabled')
    page.evaluate("fixture.hass.themes.darkMode=false; card.hass=fixture.hass; document.body.style.background='#e8edf0'")
    check(page.locator('#card .shell.light').count() == 1, 'automatic light mode')
    check(page.evaluate("[...card.shadowRoot.querySelectorAll('.emitter-valve.open rect.valve-actuator')].every(x=>getComputedStyle(x).fill==='rgb(36, 120, 75)')"), 'active actuators green in light mode')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-light.png'), animations='disabled')
    page.evaluate("fixture.hass.states['binary_sensor.demo_burner'].state='off'; card.hass=fixture.hass")
    check(page.locator('#card .flame.burning').count() == 0 and page.locator('#card .flow-motion').count() > 0, 'afterrun independent of burner')
    page.evaluate("fixture.hass.states['binary_sensor.demo_charge'].state='on'; fixture.hass.states['binary_sensor.demo_burner'].state='on'; fixture.hass.states['sensor.demo_supply'].state='60.2'; fixture.hass.states['sensor.demo_return'].state='48.6'; card.hass=fixture.hass")
    check(page.locator('#card .emitter-branch .branch-motion').count() == 0, 'DHW mode stops all emitter branches')
    check(page.locator('#card path.pipe.supply[d*=" 310 V356 H34 V"]').count() == 1 and page.locator('#card path.pipe.supply.conducting[d*=" 310 V356 H34 V"]').count() == 0, 'heating branch present but inactive in DHW')
    check(page.locator('#card .flow-motion.schematic').count() == 0, 'DHW stops heating manifold motion')
    check(page.evaluate("sideReturnGeometry() && commonReturnMotion() && !card.shadowRoot.querySelector('.heating-supply-underpass .flow-motion')"), 'DHW uses the same side return while crossed heating supply stays inactive')
    check(page.evaluate("savedScroll===card.shadowRoot.querySelector('.diagram-scroll') && savedSvg===card.shadowRoot.querySelector('.topology')"), 'DHW change preserves diagram nodes')
    check(page.locator('#card .storage-coil.charging').count() == 1, 'tank charging indicated')
    check(page.locator('#card .storage-component text.storage-status').count() == 0 and page.locator('#card .storage-name').count() == 1, 'active charge also uses graphics instead of status text')
    check(page.locator('#card .changeover-valve[data-route=storage] .valve-port.storage.selected').count() == 1, 'storage valve position modeled')
    check(page.locator('#card .storage-coil .flow-motion').count() == 2, 'both primary coil segments animate during measured charge')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, grad=r.querySelector('#ht-storage-coil');
      const paths=[...r.querySelectorAll('.storage-coil .pipe.conducting')];
      const stops=[...grad.querySelectorAll('stop')];
      return paths.length===2 && paths.every(p=>getComputedStyle(p).stroke.includes('ht-storage-coil')) &&
        grad.getAttribute('gradientUnits')==='userSpaceOnUse' &&
        +grad.getAttribute('y1')===272 && +grad.getAttribute('y2')===176 &&
        stops.map(s=>s.getAttribute('offset')).join(',')==='0,.25,.5,.75,1' &&
        stops[0].getAttribute('stop-color')==='var(--ht-red)' && stops[4].getAttribute('stop-color')==='var(--ht-blue)';
    }"""), 'storage uses one continuous warm-to-cold gradient across both segments')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, grad=r.querySelector('#ht-boiler-coil');
      const stops=[...grad.querySelectorAll('stop')];
      return +grad.getAttribute('y1')===214 && +grad.getAttribute('y2')===130 &&
        stops.map(s=>s.getAttribute('offset')).join(',')==='0,.25,.5,.75,1' &&
        stops[0].getAttribute('stop-color')==='var(--ht-blue)' && stops[4].getAttribute('stop-color')==='var(--ht-red)' &&
        getComputedStyle(r.querySelector('.boiler-coil-tube')).stroke.includes('ht-boiler-coil');
    }"""), 'boiler uses a cold-to-warm gradient across the enlarged coil')
    page.evaluate("""() => {
      window.validThermalPalette=()=>{
        const root=card.shadowRoot;
        const read=id=>[...root.querySelectorAll(`#${id} stop`)].map(s=>getComputedStyle(s).stopColor.match(/\\d+/g).map(Number));
        const cold=read('ht-boiler-coil'), hot=read('ht-storage-coil');
        if(cold.length!==5 || JSON.stringify(cold)!==JSON.stringify(hot.reverse()))return false;
        if(!(cold[0][2]>cold[0][0] && cold[1][2]>cold[1][0] && cold[2].every(v=>v===cold[2][0]) && cold[3][0]>cold[3][1] && cold[4][0]>cold[4][1]))return false;
        // Green lies between red and blue on every segment: no purple/pink/green detour.
        for(let i=0;i<4;i++)for(let j=0;j<=100;j++){
          const [r,g,b]=cold[i].map((v,k)=>v+(cold[i+1][k]-v)*j/100);
          if(g<Math.min(r,b)-1e-6 || g>Math.max(r,b)+1e-6)return false;
        }
        return true;
      };
    }""")
    check(page.evaluate('validThermalPalette()'), 'light exchanger palette resolves blue-neutral-orange-red without violet or pink')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-storage-light.png'), animations='disabled')
    page.evaluate("fixture.hass.themes.darkMode=true; card.hass=fixture.hass")
    check(page.evaluate('validThermalPalette()'), 'dark exchanger palette resolves blue-neutral-orange-red without violet or pink')
    page.evaluate("fixture.hass.themes.darkMode=false; card.hass=fixture.hass")
    check(page.locator('#card .boiler-heat-exchanger.conducting .boiler-flow-motion').count() == 1, 'boiler exchanger also animates during storage charging')
    check(page.evaluate("""() => {
      const root=card.shadowRoot;
      const outlet=root.querySelector('.coil-outlet .pipe');
      const end=outlet.getPointAtLength(outlet.getTotalLength());
      const paths=[...root.querySelectorAll('svg.topology > g > path.pipe.return')];
      const equal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<0.1;
      const storage=paths.find(p=>equal(p.getPointAtLength(0),end));
      if(!storage) return false;
      const join=storage.getPointAtLength(storage.getTotalLength());
      const points=[...root.querySelectorAll('svg.topology > circle.junction.return')];
      return storage.getAttribute('d')===`M${end.x} ${end.y} H${join.x} V${join.y}`
        && paths.some(p=>p!==storage && equal(p.getPointAtLength(p.getTotalLength()),join) && !p.classList.contains('conducting'))
        && paths.some(p=>p!==storage && equal(p.getPointAtLength(0),join) && p.classList.contains('conducting'))
        && points.filter(p=>Math.hypot(p.cx.baseVal.value-join.x,p.cy.baseVal.value-join.y)<0.1).length===1;
    }"""), 'direct return T connected in charging mode')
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
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return [...r.querySelectorAll('.storage-coil .pipe, .boiler-coil-tube')].every(p=>!getComputedStyle(p).stroke.includes('url('));
    }"""), 'both exchanger gradients stay inactive at zero flow')
    check(page.evaluate('sideReturnGeometry() && !commonReturnMotion()'), 'side return stays connected and stationary when flow is zero')
    check(page.locator('#card .storage-coil.charging').count() == 1 and page.locator('#card .storage-coil .flow-motion').count() == 0, 'charge request without flow remains static')
    check(page.locator('#card .pump-rotor.spinning').count() == 1, 'pump bit remains independent')
    page.evaluate("fixture.hass.states['sensor.demo_flow'].state='unavailable'; fixture.hass.states['binary_sensor.demo_charge'].state='unavailable'; card.hass=fixture.hass")
    check(page.locator('#card .flow-motion').count() == 0, 'missing flow not invented')
    check(page.locator('#card .storage-component text.storage-status.state-unknown').text_content() == 'Ladezustand unbekannt', 'unknown charge remains visibly indicated')
    check(page.evaluate("""() => {
      const storage=card.shadowRoot.querySelector('.storage-component');
      const vessel=storage.querySelector('.tank-vessel').getBBox();
      const warning=storage.querySelector('.storage-status').getBBox();
      const meter=card.shadowRoot.querySelector('[data-layout=compact-return]').getBBox();
      return warning.y>vessel.y+vessel.height+3 && warning.y+warning.height<meter.y;
    }"""), 'unknown charging status has its own space below the cylinder')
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
    check(page.locator('ha-heating-topology-card-editor .editor-header').inner_text().endswith('v' + json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']), 'editor version')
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

    # Optional controls are tested with a separate simulated HA card and service API.
    page.evaluate('''() => {
      const config=structuredClone(fixture.config);
      config.show_storage=true; config.theme='dark'; config.animations=true;
      config.entities.heating_enabled='binary_sensor.demo_heating_enabled';
      config.entities.storage_target='number.demo_dhw_target';
      config.circuits=config.circuits.slice(0,1);
      config.circuits[0].rooms=config.circuits[0].rooms.slice(0,6);
      Object.assign(config.circuits[0],{room_target_entity:'number.demo_room_target',level_entity:'number.demo_level',slope_entity:'number.demo_slope'});
      const hass=structuredClone(fixture.hass);
      const states=hass.states;
      const addNumber=(id,value,min,max,step,unit)=>states[id]={state:String(value),attributes:{min,max,step,unit_of_measurement:unit}};
      states['binary_sensor.demo_heating_enabled']={state:'on',attributes:{}};
      states['binary_sensor.demo_charge'].state='off';
      states['binary_sensor.demo_burner'].state='on';
      states['binary_sensor.demo_pump'].state='on';
      states['sensor.demo_flow'].state='620';
      states['sensor.demo_supply'].state='39.5';
      states['sensor.demo_return'].state='30.1';
      states['sensor.demo_burner_modulation'].state='21.3';
      states['sensor.demo_pump_modulation'].state='78';
      states['sensor.demo_flow'].state='0.669';
      states['sensor.demo_flow'].attributes.unit_of_measurement='m³/h';
      states['sensor.demo_gas_today'].state='2';
      states['sensor.demo_gas_today'].attributes.unit_of_measurement='m³';
      states['sensor.demo_electricity_today'].state='0.52';
      states['sensor.demo_storage_temperature'].state='46.5';
      addNumber('number.demo_room_target',20,5,30,.5,'°C');
      addNumber('number.demo_level',3,-10,10,1,'K');
      addNumber('number.demo_slope',.7,.2,3.5,.1,'');
      addNumber('number.demo_dhw_target',48,40,60,1,'°C');
      window.controlCalls=[]; window.rejectControl=false;
      hass.services={number:{set_value:{}},climate:{set_temperature:{}}};
      hass.callService=(domain,service,data)=>{controlCalls.push({domain,service,data}); return rejectControl?Promise.reject(new Error('simulated rejection')):Promise.resolve();};
      window.controlConfig=config; window.controlHass=hass;
      card.setConfig(config); card.hass=hass;
      window.setControlMode=(enabled)=>{controlConfig.allow_controls=enabled; card.setConfig(controlConfig);};
    }''')
    check(page.locator('#card .heating-permission-dot.state-active').count()==1 and page.locator('#card .heating-status').get_attribute('data-state')=='state-active' and page.locator('#card .heating-status .value').text_content()=='', 'independent configured heating enable state')
    check(page.locator('#card .parameter-control').count()==3 and page.locator('#card .parameter-button').count()==0, 'configured settings read only by default')
    check(page.evaluate('controlCalls.length===0'), 'configuration and rendering never invoke services')
    page.evaluate('setControlMode(true)')
    check(page.locator('#card .parameter-button').count()==8, 'four settings expose plus and minus after opt-in')
    check(page.evaluate("""() => {
      const root=card.shadowRoot;
      const panel=root.querySelector('.circuit-parameters');
      const bounds=panel.querySelector('.settings-panel').getBBox();
      const boiler=root.querySelector('.boiler-component .component-body').getBBox();
      const tank=root.querySelector('.tank-vessel').getBBox();
      const firstCircuit=root.querySelector('.circuit-body').getBBox();
      return panel.querySelectorAll('.settings-row').length===3 && bounds.width<=320
        && bounds.x>boiler.x+boiler.width && bounds.x+bounds.width<tank.x
        && bounds.y+bounds.height<firstCircuit.y
        && [...panel.querySelectorAll('.settings-row')].every(row=>{
          const label=row.querySelector(':scope > text').getBBox();
          const control=row.querySelector('.parameter-control').getBoundingClientRect();
          const labelRect=row.querySelector(':scope > text').getBoundingClientRect();
          return label.width>0 && labelRect.right<control.left;
        });
    }"""), 'compact three-row panel between generator and tank with no label overlap')
    check(page.evaluate("""() => {
      const root=card.shadowRoot, storage=root.querySelector('.storage-component');
      const vessel=storage.querySelector('.tank-vessel').getBBox();
      const seam=storage.querySelector('.tank-seam').getBBox();
      const actual=storage.querySelector('[data-entity="sensor.demo_storage_temperature"] text').getBoundingClientRect();
      const seamRect=storage.querySelector('.tank-seam').getBoundingClientRect();
      const target=storage.querySelector('.parameter-control').getBoundingClientRect();
      const coil=storage.querySelector('.storage-coil').getBoundingClientRect();
      const outlet=storage.querySelector('.coil-outlet .pipe');
      const end=outlet.getPointAtLength(outlet.getTotalLength());
      const before=outlet.getPointAtLength(outlet.getTotalLength()-12);
      return vessel.height>200 && seam.height>0 && actual.top>seamRect.bottom+4
        && target.top>actual.bottom+5 && coil.top>target.bottom+5
        && Math.abs(end.y-before.y)<.01 && Math.abs(end.x-(vessel.x+vessel.width))<.01;
    }"""), 'taller tank separates lid, temperature, controls and coil; horizontal wall outlet')
    # Keep the geometry check separate from font-dependent caption bounds.
    check(page.evaluate("""() => {
      const root=card.shadowRoot, storage=root.querySelector('.storage-component');
      const vessel=storage.querySelector('.tank-vessel').getBBox();
      // Midpoint of common supply (310) and heating supply (356).
      const paths=[...root.querySelectorAll('.pipe.supply')];
      const common=paths.find(p=>p.getAttribute('d').includes(' V310 H'));
      const heating=paths.find(p=>p.getAttribute('d').includes(' V356 H'));
      return !!common && !!heating && Math.abs(vessel.y+vessel.height-(310+356)/2)<=2;
    }"""), 'cylinder bottom is halfway between supply lines')
    # Platform and HA theme fonts have different glyph widths. Exercise the
    # same strict margins with both the default and explicit alternate fonts.
    for font in (None, 'DejaVu Sans, sans-serif', 'Arial, sans-serif', 'monospace'):
        metrics=page.evaluate("""async font => {
          const property='--paper-font-body1_-_font-family';
          const old=card.style.getPropertyValue(property);
          const priority=card.style.getPropertyPriority(property);
          try {
            if(font) card.style.setProperty(property,font);
            const storage=card.shadowRoot.querySelector('.storage-component');
            const label=storage.querySelector('.storage-name');
            // Flush style/layout and wait for any font loading before measuring.
            label.getBBox();
            await document.fonts.ready;
            const vessel=storage.querySelector('.tank-vessel').getBBox();
            const name=label.getBBox();
            const coil=storage.querySelector('.storage-coil').getBBox();
            const rim=storage.querySelector('.tank-bottom').getBBox();
            // Upper seam of the base is a quadratic arc, 15 units deep at its midpoint.
            const seamY=x=>{const t=(x-rim.x)/rim.width; return rim.y+60*t*(1-t);};
            const rimTop=Math.min(seamY(name.x),seamY(name.x+name.width));
            return {font:getComputedStyle(label).fontFamily,
              above:name.y-(coil.y+coil.height),
              below:vessel.y+vessel.height-(name.y+name.height),
              rimClearance:rimTop-(name.y+name.height),
              left:name.x-vessel.x,
              right:vessel.x+vessel.width-(name.x+name.width)};
          } finally {
            if(old) card.style.setProperty(property,old,priority);
            else card.style.removeProperty(property);
          }
        }""",font)
        check(metrics['above']>12 and metrics['below']>3 and metrics['rimClearance']>4 and metrics['left']>5 and metrics['right']>5,
              f'storage name fits lower housing ({font or "default"}): {metrics}')
    check('Soll 48 °C' in page.locator('#card [data-setting="storage"]').text_content(), 'storage setpoint directly at tank')
    page.locator('#card [data-parameter="0.slope"][data-direction="1"] rect').click()
    check(page.evaluate("controlCalls.length===1 && controlCalls[0].domain==='number' && controlCalls[0].service==='set_value' && controlCalls[0].data.entity_id==='number.demo_slope' && controlCalls[0].data.value===0.8"), 'slope plus uses exact configured service and entity step')
    check(page.locator('#card [data-setting="0.slope"].pending').count()==1 and '0,7' in page.locator('#card [data-setting="0.slope"] .parameter-value').text_content(), 'pending value remains confirmed old state')
    page.evaluate("card.shadowRoot.querySelector('[data-parameter=\"0.slope\"][data-direction=\"1\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    check(page.evaluate('controlCalls.length===1'), 'pending prevents duplicate writes')
    page.evaluate("controlHass.states['number.demo_slope'].state='0.8'; card.hass=controlHass")
    check(page.locator('#card [data-setting="0.slope"].pending').count()==0 and '0,8' in page.locator('#card [data-setting="0.slope"] .parameter-value').text_content(), 'confirmed HA update clears pending state')
    page.evaluate("controlHass.states['number.demo_room_target'].state='30'; card.hass=controlHass")
    check(page.locator('#card [data-parameter="0.room"][data-direction="1"]').get_attribute('aria-disabled')=='true', 'upper limit disables plus')
    page.evaluate("controlHass.states['number.demo_room_target'].state='20'; card.hass=controlHass; rejectControl=true")
    page.locator('#card [data-parameter="0.level"][data-direction="-1"] rect').click()
    check(page.evaluate('controlCalls.at(-1).data.value===2'), 'level minus uses entity increment')
    page.locator('#card [data-setting="0.level"].parameter-error').wait_for()
    check('3 K' in page.locator('#card [data-setting="0.level"] .parameter-value').text_content(), 'rejected command keeps actual setting and displays error')
    page.evaluate("rejectControl=false; controlHass.states['number.demo_dhw_target'].state='unavailable'; card.hass=controlHass")
    check(page.locator('#card [data-parameter="storage"]').count()==0, 'unavailable hot water target cannot be written')
    page.evaluate("controlHass.states['number.demo_dhw_target'].state='48'; card.hass=controlHass")
    page.locator('#card [data-parameter="storage"][data-direction="-1"] rect').click()
    check(page.evaluate("controlCalls.at(-1).data.entity_id==='number.demo_dhw_target' && controlCalls.at(-1).data.value===47"), 'tank minus targets only configured DHW entity')
    page.evaluate("controlHass.states['number.demo_dhw_target'].state='47'; card.hass=controlHass")
    page.evaluate("controlHass.states['binary_sensor.demo_heating_enabled'].state='off'; card.hass=controlHass")
    check(page.locator('#card .heating-status').get_attribute('data-state')=='state-off' and page.locator('#card .heating-status .value').text_content()=='' and page.locator('#card .pump-rotor.spinning').count()==1, 'heating enable independent of running pump')
    page.evaluate("""() => {
      controlConfig.entities.heating_enabled='climate.demo_heating';
      controlHass.states['climate.demo_heating']={state:'heat',attributes:{hvac_action:'idle',temperature:20}};
      controlHass.states['binary_sensor.demo_burner'].state='off';
      card.setConfig(controlConfig); card.hass=controlHass;
    }""")
    check(page.locator('#card .heating-permission-dot.state-active').count()==1 and page.locator('#card .flame.burning').count()==0, 'climate heat mode remains enabled during burner pause')
    check(page.evaluate("card.shadowRoot.querySelector('.heating-status').getAnimations({subtree:true}).length===0"), 'heating permission lamp remains static and independent of measured flow')
    page.evaluate("controlHass.states['climate.demo_heating'].state='off'; controlHass.states['binary_sensor.demo_burner'].state='on'; card.hass=controlHass")
    check(page.locator('#card .heating-status').get_attribute('data-state')=='state-off' and page.locator('#card .heating-status .value').text_content()=='' and page.locator('#card .heating-permission-dot.state-active').count()==0 and page.locator('#card .flame.burning').count()==1, 'burner operation independent of heating permission')
    page.evaluate("controlHass.states['climate.demo_heating'].state='unavailable'; card.hass=controlHass")
    check(page.locator('#card .heating-status .value').text_content()=='Unbekannt' and page.locator('#card .heating-permission-dot.state-active').count()==0, 'unavailable climate mode is not represented as off')
    page.evaluate("controlHass.states['climate.demo_heating'].state='heat'; controlConfig.animations=false; card.setConfig(controlConfig); card.hass=controlHass")
    check(page.evaluate("card.shadowRoot.querySelector('.boiler-heat-exchanger').getAnimations({subtree:true}).length===0"), 'heating animation honors configuration')
    page.evaluate("controlConfig.animations=true; card.setConfig(controlConfig); card.hass=controlHass")
    page.emulate_media(reduced_motion='reduce')
    check(page.evaluate("card.shadowRoot.querySelector('.boiler-heat-exchanger').getAnimations({subtree:true}).length===0"), 'heating animation honors reduced motion')
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("controlConfig.entities.heating_enabled='binary_sensor.demo_heating_enabled'; card.setConfig(controlConfig); card.hass=controlHass")
    page.evaluate("setControlMode(false)")
    check(page.locator('#card .parameter-button').count()==0, 'disable controls returns to read-only immediately')
    page.evaluate('''() => {editor.setConfig(controlConfig); editor.hass=controlHass;}''')
    check(page.evaluate("!!editor.shadowRoot.querySelector('[data-path=allow_controls]')"), 'visual editor exposes explicit control opt-in')
    check(page.evaluate("!!editor.shadowRoot.querySelector('[data-picker=\"circuits.0.room_target_entity\"]')"), 'visual editor binds circuit room setpoint')
    if args.screenshots:
        page.evaluate("setControlMode(true); controlHass.states['binary_sensor.demo_heating_enabled'].state='on'; controlHass.states['number.demo_slope'].state='0.7'; controlHass.states['number.demo_dhw_target'].state='48'; card._oErrors.clear(); card.hass=controlHass; card.shadowRoot.activeElement?.blur(); document.body.style.background='#101419'")
        page.evaluate('card.shadowRoot.activeElement?.blur()')
        page.mouse.move(0,0)
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-controls.png'), animations='disabled')
        page.evaluate("controlConfig.theme='light'; card.setConfig(controlConfig); document.body.style.background='#f0f3f5'")
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-controls-light.png'), animations='disabled')

    # ViCare auto mode and plant communication failure with separate room thermostats.
    page.evaluate("""() => {
      controlConfig.entities.heating_enabled='climate.demo_vicare';
      controlConfig.theme='dark'; controlConfig.animations=true;
      controlHass.states['climate.demo_vicare']={state:'auto',attributes:{active_vicare_mode:'heating',hvac_action:'idle',temperature:20}};
      controlHass.states['binary_sensor.demo_burner'].state='off';
      card.setConfig(controlConfig); card.hass=controlHass;
    }""")
    check(page.locator('#card .heating-status').get_attribute('data-state')=='state-active' and page.locator('#card .heating-status .value').text_content()=='' and page.locator('#card .flame.burning').count()==0, 'ViCare auto heating remains enabled during burner pause')
    page.evaluate("controlHass.states['climate.demo_vicare'].attributes.active_vicare_mode='standby'; card.hass=controlHass")
    check(page.locator('#card .heating-status').get_attribute('data-state')=='state-off' and page.locator('#card .heating-status .value').text_content()=='', 'ViCare standby disables heating indication')
    page.evaluate("controlHass.states['climate.demo_vicare'].attributes.active_vicare_mode='heating'; controlHass.states['binary_sensor.demo_burner'].state='on'; card.hass=controlHass")
    check(page.evaluate("""() => {
      const flame=card.shadowRoot.querySelector('.flame.burning');
      for (const el of [flame,...flame.children]) getComputedStyle(el).animationName;
      const anim=flame.getAnimations().find(a=>a.animationName==='ht-flame');
      const frames=anim.effect.getKeyframes();
      return anim.effect.getTiming().duration===1800 && frames.every(frame=>!('transform' in frame)) && frames.every(frame=>'opacity' in frame) && flame.querySelector('.flame-middle').getAnimations().some(a=>a.animationName==='ht-flame-middle') && flame.querySelector('.flame-inner').getAnimations().some(a=>a.animationName==='ht-flame-inner');
    }"""), 'layered flame animation keeps outer geometry stable and animates inner tongues')
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      const boiler=r.querySelector('.boiler-component .component-body').getBBox();
      const pump=r.querySelector('.pump-body').getBoundingClientRect();
      const panel=r.querySelector('.settings-panel').getBoundingClientRect();
      const b=r.querySelector('.boiler-component .component-body').getBoundingClientRect();
      return boiler.width>254 && boiler.height>180 && b.right<pump.left && pump.right<panel.left
        && Number.parseFloat(getComputedStyle(r.querySelector('.boiler-coil-tube')).strokeWidth)<=6;
    }"""), 'larger generator, slender coil and separated pump and controls')
    page.evaluate("""() => {
      window.savedPlant={};
      window.outageRoomText=[...card.shadowRoot.querySelectorAll('.room-heading')].map(e=>e.nextElementSibling.textContent);
      window.outageRequested=card.shadowRoot.querySelectorAll('.surface.requested').length;
      window.outageValve=card.shadowRoot.querySelectorAll('.emitter-valve.open').length;
      window.outageSvg=card.shadowRoot.querySelector('.topology');
      const ids=[...Object.values(controlConfig.entities),...controlConfig.circuits.flatMap(c=>[c.room_target_entity,c.level_entity,c.slope_entity])];
      for(const id of ids.filter(Boolean)){
        if(controlHass.states[id]){savedPlant[id]=controlHass.states[id].state; controlHass.states[id].state='unavailable';}
      }
      card.hass=controlHass;
    }""")
    check(page.locator('#card .plant-data-status[data-plant-status=unavailable]').text_content().endswith('Anlagendaten fehlen'), 'unavailable plant data explicitly signaled')
    check(page.evaluate("outageRequested>0 && card.shadowRoot.querySelectorAll('.surface.requested').length===outageRequested && card.shadowRoot.querySelectorAll('.emitter-valve.open').length===outageValve"), 'room demand colors and green actuators survive plant outage')
    check(page.evaluate("JSON.stringify([...card.shadowRoot.querySelectorAll('.room-heading')].map(e=>e.nextElementSibling.textContent))===JSON.stringify(outageRoomText)"), 'valid room actual and target values survive outage')
    check(page.locator('#card .flow-motion').count()==0 and page.locator('#card .flame.burning').count()==0 and page.locator('#card .pump-rotor.spinning').count()==0, 'no invented flow or aggregate motion during outage')
    check(page.locator('#card .heating-status .value').text_content()=='Unbekannt' and page.locator('#card .parameter-button').count()==0, 'unavailable permission and all unavailable setpoints not treated as off or writable')
    check(page.evaluate("outageSvg===card.shadowRoot.querySelector('.topology')"), 'outage keeps existing topology DOM')
    if args.screenshots:
        page.evaluate("card.shadowRoot.activeElement?.blur(); document.body.style.background='#101419'")
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-outage.png'), animations='disabled')
    page.evaluate("for(const [id,state] of Object.entries(savedPlant)) controlHass.states[id].state=state; card.hass=controlHass")
    check(page.locator('#card .plant-data-status[data-plant-status=ok]').count()==1 and page.locator('#card .branch-motion').count()>0, 'recovery clears indication and restores modeled flow automatically')
    check(page.locator('#card .heating-status').get_attribute('data-state')=='state-active' and page.locator('#card .heating-status .value').text_content()=='', 'ViCare permission recovers automatically')
    page.evaluate("controlHass.states['sensor.demo_flow'].state='unknown'; card.hass=controlHass")
    check(page.locator('#card .plant-data-status[data-plant-status=partial]').count()==1 and page.locator('#card .flow-motion').count()==0 and page.locator('#card .surface.requested').count()>0, 'partial outage preserves local demand without inventing flow')

    # Visual contracts: material layers and readable labels must remain independent of process state.
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return [...r.querySelectorAll('.pipe')].every(p =>
        p.previousElementSibling?.classList.contains('pipe-rim') &&
        p.nextElementSibling?.classList.contains('pipe-shine') &&
        p.previousElementSibling.getAttribute('d')===p.getAttribute('d') &&
        p.nextElementSibling.getAttribute('d')===p.getAttribute('d'));
    }"""), 'visual pipe layers exactly follow hydraulic geometry')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, get=n=>getComputedStyle(n);
      return get(r.querySelector('.tank-vessel')).fill.includes('ht-metal-face') &&
        get(r.querySelector('.boiler-component .component-body')).fill.includes('ht-panel-face') &&
        get(r.querySelector('.room-body')).fill==='rgba(0, 0, 0, 0)' &&
        [...r.querySelectorAll('.emitter-status')].every(p=>p.textContent==='' || (p.textContent==='?' && p.classList.contains('state-unknown'))) &&
        parseFloat(get(r.querySelector('.room-heading')).fontSize)>=18;
    }"""), 'vector material layers and state text contrast')
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return r.querySelectorAll('.floor-coil-rim').length===r.querySelectorAll('.floor-coil').length &&
        [...r.querySelectorAll('.floor-coil')].every(p=>p.getAttribute('d').includes('A7.5 7.5'));
    }"""), 'rounded floor heating coils preserve continuous vector geometry')
    page.set_viewport_size({'width': 820, 'height': 850})
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      const rooms=[...r.querySelectorAll('.room-heading')];
      const boiler=r.querySelector('.boiler-component .component-body').getBoundingClientRect();
      const pump=r.querySelector('.pump-body').getBoundingClientRect();
      const panel=r.querySelector('.settings-panel').getBoundingClientRect();
      return rooms.every(x=>x.getBoundingClientRect().bottom<x.nextElementSibling.getBoundingClientRect().top)
        && boiler.right<pump.left && pump.right<panel.left;
    }"""), 'narrow card keeps room labels separated and upper components aligned')
    # Validate actual SVG geometry (including borders) at desktop and narrow widths.
    geometry_check = """() => {
      const r=card.shadowRoot;
      const frames=[...r.querySelectorAll('.circuit-body')].map(e=>e.getBBox());
      const rooms=[...r.querySelectorAll('.room-body')].map(e=>e.getBBox());
      return rooms.length>0 && rooms.every(b=>frames.some(f=>
        b.x-f.x>=13.9 && f.x+f.width-b.x-b.width>=13.9 &&
        b.y-f.y>=13.9 && f.y+f.height-b.y-b.height>=13.9));
    }"""
    check(page.evaluate(geometry_check), 'every room rectangle fits inside the circuit frame on narrow cards')
    page.set_viewport_size({'width': 1200, 'height': 1200})
    check(page.evaluate(geometry_check), 'every room rectangle fits inside the circuit frame on desktop')
    page.evaluate("""() => {
      window.expandedConfig=structuredClone(controlConfig);
      expandedConfig.circuits.push(structuredClone(expandedConfig.circuits[0]));
      expandedConfig.circuits[1].name='Heizkreis 2';
      const room=expandedConfig.circuits[1].rooms[0];
      room.emitters.push(structuredClone(room.emitters[0]),structuredClone(room.emitters[0]));
      card.setConfig(expandedConfig); card.hass=controlHass;
    }""")
    check(page.evaluate(geometry_check), 'additional circuit and wider rooms keep symmetric frame margins')
    page.evaluate("card.setConfig(controlConfig); card.hass=controlHass")
    check(page.evaluate("""() => {
      const s=getComputedStyle(card.shadowRoot.querySelector('.shell'));
      return s.getPropertyValue('--ht-red').trim()==='#e83b18' &&
        s.getPropertyValue('--ht-blue').trim()==='#0789ed' &&
        s.getPropertyValue('--ht-active').trim()==='#36da5b';
    }"""), 'dark theme retains saturated process colors')
    # Match the user's roughly 780px HA card, not just a wide desktop viewport.
    page.evaluate("controlHass.states['sensor.demo_flow'].state=savedPlant['sensor.demo_flow']; card.hass=controlHass")
    page.set_viewport_size({'width': 828, 'height': 950})
    check(page.evaluate("""() => {
      const r=card.shadowRoot, scroll=r.querySelector('.diagram-scroll');
      const svg=r.querySelector('.topology'), rect=svg.getBoundingClientRect();
      const frame=card.getBoundingClientRect();
      const all=[...svg.querySelectorAll('.pipe-rim')].map(e=>e.getBoundingClientRect());
      const left=Math.min(...all.map(b=>b.left)), right=Math.max(...all.map(b=>b.right));
      return scroll.scrollWidth<=scroll.clientWidth+1 && rect.right<=frame.right-11
        && left-frame.left>=30 && frame.right-right>=30
        && Math.abs(left-frame.left-(frame.right-right))<1;
    }"""), '780px card displays both collectors with symmetric clear margins and no clipping')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, widget=r.querySelector('.outdoor');
      const label=widget.querySelector('small').getBoundingClientRect();
      const value=widget.querySelector('.outdoor-value').getBoundingClientRect();
      return label.right<value.left && label.top<value.bottom && value.top<label.bottom
        && widget.getBoundingClientRect().height<44;
    }"""), 'outdoor widget label and reading share one compact line')
    check(page.evaluate("""() => {
      const b=card.shadowRoot.querySelector('.boiler-component');
      const body=b.querySelector('.component-body').getBBox();
      const label=b.querySelector('.flame').closest('.info-target').querySelector('.boiler-label');
      const permission=b.querySelector('.heating-permission-label');
      const states=[...b.querySelectorAll('.boiler-state')];
      const mod=b.querySelector('.boiler-modulation').getBoundingClientRect();
      const display=b.querySelector('.boiler-display').getBoundingClientRect();
      const center=e=>e.x+e.width/2;
      const front=b.querySelector('.boiler-front').getBoundingClientRect();
      const energy=[...b.querySelectorAll('.energy-panel')].map(e=>e.getBoundingClientRect());
      const coil=b.querySelector('.boiler-coil-tube').getBoundingClientRect();
      const coilBottom=new DOMPoint(0,+b.querySelector('.boiler-heat-exchanger').dataset.coilBottom).matrixTransform(b.querySelector('.boiler-coil-tube').getScreenCTM()).y;
      const combustion=b.querySelector('.boiler-combustion').getBoundingClientRect();
      const flame=b.querySelector('.flame').getBoundingClientRect();
      const title=b.querySelector('.boiler-heading').getBoundingClientRect();
      return body.width===328 && body.height===290 && states.length===2
        && permission.getBoundingClientRect().bottom<coil.top
        && !b.querySelector('.boiler-fuel-badge') && energy.length===2
        && energy.every(e=>e.right<coil.left && e.left>display.left && e.bottom<display.bottom)
        && energy[0].bottom<energy[1].top && Math.abs(center(energy[0])-center(energy[1]))<1
        && flame.top>coilBottom && combustion.bottom<display.bottom
        && states.every(s=>s.textContent==='') && label.getBoundingClientRect().bottom<mod.top
        && Math.abs(center(mod)-center(label.getBoundingClientRect()))<1
        && Math.abs(center(title)-center(front))<1 && title.bottom<display.top
        && mod.bottom<energy[0].top && coil.bottom<display.bottom
        && display.left>front.left && display.right<front.right
        && !b.querySelector('.meter-track,.meter-burner,.modulation-label');
    }"""), 'same boiler outline contains left stacked readouts and a larger exchanger and combustion zone')
    # Device display and the unknown-state row must fit with common runner and HA fonts.
    for font in ('DejaVu Sans, sans-serif', 'Arial, sans-serif', 'monospace'):
        check(page.evaluate("""async font => {
          const property='--paper-font-body1_-_font-family', previous=card.style.getPropertyValue(property);
          const burner=controlHass.states['binary_sensor.demo_burner'];
          const saved=burner.state;
          try {
            card.style.setProperty(property,font); burner.state='unavailable'; card.hass=controlHass;
            await document.fonts.ready;
            const b=card.shadowRoot.querySelector('.boiler-component'), box=e=>e.getBoundingClientRect();
            const frame=box(b.querySelector('.boiler-display')), mod=box(b.querySelector('.boiler-modulation'));
            const states=[...b.querySelectorAll('.boiler-state')], unknown=box(states[0]);
            const label=box(b.querySelector('.flame').closest('.info-target').querySelector('.boiler-label'));
            const energy=box(b.querySelector('.energy-panel'));
            return states[0].textContent==='Unbekannt' && mod.top>label.bottom && unknown.top>mod.bottom && unknown.bottom<energy.top
              && mod.left>frame.left && mod.right<frame.right
              && b.querySelector('.boiler-modulation').closest('.info-target')?.dataset.entity==='sensor.demo_burner_modulation'
              && getComputedStyle(b.querySelector('.boiler-display')).fill.includes('ht-boiler-display');
          } finally {
            burner.state=saved; card.hass=controlHass;
            if(previous) card.style.setProperty(property,previous); else card.style.removeProperty(property);
          }
        }""",font), f'boiler unknown state and centered modulation fit with {font}')
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return [...r.querySelectorAll('.topology text')].every(e=>!/(^|\\s)(EIN|AUS)(\\s|$)/.test(e.textContent)) &&
        r.querySelector('.heating-status').closest('.info-target').getAttribute('aria-label').includes('EIN') &&
        r.querySelector('.emitter-state-pill')===null;
    }"""), 'known binary states are symbol-only; accessibility retains text')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, box=e=>e.getBoundingClientRect();
      const panel=r.querySelector('.settings-panel'), metric=[...r.querySelectorAll('.measurement-point')].slice(0,3);
      return metric.every(m=>box(m.querySelector('.metric-label')).top>box(panel).bottom && box(m.querySelector('.metric-label')).bottom<box(m.querySelector('.metric-value')).top) &&
        [...r.querySelectorAll('.settings-row .parameter-button rect')].every(b=>box(b).width>=26 && box(b).height>=26) &&
        [...r.querySelectorAll('.room-heading')].every(n=>box(n).bottom<box(n.nextElementSibling).top);
    }"""), '780px layout: larger controls and clear typography spacing')
    check(page.evaluate("""() => {
      const r=card.shadowRoot, coil=r.querySelector('.boiler-heat-exchanger');
      const tube=coil.querySelector('.boiler-coil-tube'), motion=coil.querySelector('.boiler-flow-motion');
      const returnPipe=[...r.querySelectorAll('svg.topology > g > path.pipe.return')].find(p=>{
        const e=p.getPointAtLength(p.getTotalLength());return e.x===374 && e.y===214;
      });
      const supply=r.querySelector('.primary-supply .pipe');
      const a=tube.getPointAtLength(0), b=tube.getPointAtLength(tube.getTotalLength());
      const c=returnPipe.getPointAtLength(returnPipe.getTotalLength()), d=supply.getPointAtLength(0);
      return coil.dataset.flow==='measured' && a.x===c.x && a.y===c.y && b.x===d.x && b.y===d.y && a.y>b.y
        && motion.getAttribute('d')===tube.getAttribute('d') && motion.getAnimations().length>=1
        && getComputedStyle(tube).stroke.includes('ht-boiler-coil');
    }"""), 'continuous primary exchanger matches both external ports and animates return to supply')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-780px.png'), animations='disabled')
    page.set_viewport_size({'width': 620, 'height': 650})
    check(page.evaluate("""() => {
      const scroll=card.shadowRoot.querySelector('.diagram-scroll');
      scroll.scrollLeft=scroll.scrollWidth;
      return scroll.scrollWidth>scroll.clientWidth && scroll.scrollLeft>0;
    }"""), 'very narrow cards preserve horizontal scrolling rather than clipping inaccessible content')
    # Alpha.12: exercise the native HTML drag and drop, not only helper functions.
    page.set_viewport_size({'width': 1200, 'height': 2000})
    page.evaluate("""() => {
      editor.id='strand-editor'; editor.setConfig(controlConfig); editor.hass=controlHass;
      card.setConfig(controlConfig); card.hass=controlHass;
      const r=editor.shadowRoot;
      for (const key of ['general','main','storage']) r.querySelector(`details[data-section="${key}"]`).open=false;
      for (const key of ['circuits','circuits.0','circuits.0.strands']) r.querySelector(`details[data-section="${key}"]`).open=true;
      window.strandCallsBefore=controlCalls.length;
      window.strandEntities=controlConfig.circuits[0].rooms.flatMap(r=>r.emitters.map(e=>e.entity)).sort();
    }""")
    check(page.evaluate("""() => {
      const r=card.shadowRoot, o=getComputedStyle(r.querySelector('.outdoor'));
      const panel=r.querySelector('.settings-panel').getBBox();
      const tank=r.querySelector('.tank-vessel').getBBox();
      return o.borderTopWidth==='0px' && o.backgroundColor==='rgba(0, 0, 0, 0)' && panel.x>=494 && tank.x-(panel.x+panel.width)>=60;
    }"""), 'unframed outdoor value and settings panel with clearance on both sides')
    board = page.locator('#strand-editor .strand-board').first
    page.locator('#strand-editor select[data-path="circuits.0.strand_count"]').select_option('3')
    check(board.locator('.strand-lane').count()==3 and page.locator('#card .strand-label').count()==2, 'three configurable lanes, empty third hidden in live card')
    check(page.evaluate("latest.circuits[0].rooms.map(r=>r.strand).join(',')==='1,1,1,2,2,2'"), 'migration to explicit strands retains existing order')
    for i, name in enumerate(['Erdgeschoss','Obergeschoss','Dachgeschoss']):
        field = board.locator(f'input[data-path="circuits.0.strand_names.{i}"]')
        field.fill(name)
        field.press('Tab')
    check(page.evaluate("latest.circuits[0].strand_names.join(',')==='Erdgeschoss,Obergeschoss,Dachgeschoss'"), 'editable strand names emitted into normal HA config')
    check(page.locator('#card .strand-label').all_text_contents()==['Erdgeschoss','Obergeschoss'], 'custom names shown for used strands only')
    check(board.locator('[data-move-kind="room"]').first.locator('option[value="3"]').text_content()=='Dachgeschoss', 'move destinations use custom names')
    # Move entire first room by dragging its grip into the empty third lane.
    board.scroll_into_view_if_needed()
    board.locator('[data-drag-kind="room"][data-drag-room="0"]').drag_to(board.locator('.strand-end[data-drop-strand="3"]'))
    check(page.evaluate("latest.circuits[0].rooms.at(-1).name===controlConfig.circuits[0].rooms[0].name && latest.circuits[0].rooms.at(-1).strand===3 && latest.circuits[0].rooms.at(-1).emitters.length===2"), 'native drag moves whole room and both surfaces to third strand')
    check(page.locator('#card .strand-label').count()==3 and page.locator('#card .room-body[data-strand="3"]').count()==1, 'preview immediately renders all three used strands')
    check(page.evaluate("JSON.stringify(latest.circuits[0].rooms.flatMap(r=>r.emitters.map(e=>e.entity)).sort())===JSON.stringify(strandEntities)"), 'drag retains every entity binding')
    # Move the floor surface alone back to strand 1. Its room title is repeated, not the other surface.
    board.scroll_into_view_if_needed()
    board.locator('[data-drag-kind="emitter"][data-drag-room="5"][data-drag-emitter="1"]').drag_to(board.locator('.strand-end[data-drop-strand="1"]'))
    check(page.evaluate("latest.circuits[0].rooms.at(-1).strand===3 && latest.circuits[0].rooms.at(-1).emitters[1].strand===1 && latest.circuits[0].rooms.at(-1).emitters[0].strand===null"), 'native drag moves a single surface without moving its room or other surface')
    check(page.locator('#card .room-body[data-room="5"]').count()==2 and page.locator('#card .emitter-branch').count()==8, 'split room shown on both strands without duplicate heating surfaces')
    check(page.evaluate(geometry_check), 'split rooms and three strands fit their circuit frame')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-three-strands.png'), animations='disabled')
        board.screenshot(path=str(ROOT / 'docs/screenshots/demo-strand-editor.png'), animations='disabled')
    # Move a room in front of another within a strand using actual drag and drop.
    page.evaluate("window.firstNames=latest.circuits[0].rooms.slice(0,2).map(r=>r.name)")
    board.scroll_into_view_if_needed()
    board.locator('[data-drag-kind="room"][data-drag-room="1"]').drag_to(board.locator('.strand-room[data-drop-strand="1"][data-drop-before="0"]'))
    check(page.evaluate("latest.circuits[0].rooms[0].name===firstNames[1] && latest.circuits[0].rooms[1].name===firstNames[0]"), 'native drag reorders rooms within the same strand')
    board.locator('[data-order-room="0"][data-order-strand="1"][data-order-direction="1"]').click()
    check(page.evaluate("latest.circuits[0].rooms[0].name===firstNames[0]"), 'keyboard-accessible arrow buttons reorder rooms')
    # Select fallback moves emitter to third strand; no drag device needed.
    board.locator('[data-move-kind="emitter"][data-move-room="5"][data-move-emitter="1"]').select_option('3')
    check(page.evaluate("latest.circuits[0].rooms.at(-1).emitters[1].strand===null") and page.locator('#card .room-body[data-room="5"]').count()==1, 'selection fallback reunites the room')
    page.locator('#strand-editor select[data-path="circuits.0.strand_count"]').select_option('2')
    check(board.locator('.strand-lane').count()==2 and page.locator('#card .strand-label').count()==2 and page.locator('#card .emitter-branch').count()==8, 'reducing strand count retains all rooms and emitters')
    check(page.evaluate("latest.circuits[0].strand_names[2]==='Dachgeschoss'"), 'unused strand name survives count reduction')
    check(page.evaluate("controlCalls.length===strandCallsBefore"), 'all layout edits are configuration-only; no HA services called')
    check(page.evaluate("""() => {
      const saved=JSON.parse(JSON.stringify(latest));
      const before=card.shadowRoot.querySelector('.topology').outerHTML;
      card.setConfig(saved); editor.setConfig(saved);
      return card.shadowRoot.querySelector('.topology').outerHTML===before;
    }"""), 'saved configuration round trip preserves arrangement')
    page.locator('#strand-editor select[data-path="circuits.0.strand_count"]').select_option('1')
    check(page.locator('#card .room-body[data-strand="1"]').count()==6 and page.evaluate(geometry_check), 'single wide strand retains all rooms without overlap')
    page.set_viewport_size({'width': 828, 'height': 950})
    check(page.evaluate("""() => {const e=card.shadowRoot.querySelector('.diagram-scroll');e.scrollLeft=e.scrollWidth;return e.scrollWidth>e.clientWidth && e.scrollLeft>0;}"""), 'wide manual arrangement remains horizontally scrollable')
    page.evaluate("card.setConfig(controlConfig); card.hass=controlHass")
    # Explicitly enable controls in this fixture regardless of screenshot mode.
    page.evaluate("setControlMode(true)")
    # Alpha.13: outer card material, native editor changes, reset and motion options.
    page.evaluate("""() => {
      editor.setConfig(controlConfig); editor.hass=controlHass;
      card.setConfig(controlConfig); card.hass=controlHass;
      for (const e of editor.shadowRoot.querySelectorAll('details[open]')) e.open=false;
      editor.shadowRoot.querySelector('details[data-section="appearance"]').open=true;
    }""")
    check(page.evaluate("""() => {
      const r=card.shadowRoot, c=getComputedStyle(r.querySelector('ha-card')), shell=getComputedStyle(r.querySelector('.shell'));
      return c.backgroundColor==='rgba(0, 0, 0, 0)' && c.backgroundImage==='none' && shell.backgroundColor==='rgba(0, 0, 0, 0)' && shell.backgroundImage==='none' && c.borderTopWidth==='1px' && c.borderTopStyle==='solid';
    }"""), 'transparent outer card and visible frame by default')
    # Alpha.14: open schematic surfaces, never change actual component materials.
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return ['.circuit-body','.room-body','.settings-panel'].every(s=>[...r.querySelectorAll(s)].length>0 && [...r.querySelectorAll(s)].every(e=>getComputedStyle(e).fill==='rgba(0, 0, 0, 0)' && getComputedStyle(e).stroke!=='none' && Number(getComputedStyle(e).strokeOpacity)>0));
    }"""), 'schematic surfaces transparent with visible contours by default')
    page.evaluate("""() => {window.componentStylesBefore=['.boiler-component .component-body','.tank-vessel','.parameter-body','.parameter-button rect','.pipe.supply.conducting'].map(s=>getComputedStyle(card.shadowRoot.querySelector(s)).fill);}""")
    if args.screenshots:
        page.evaluate("""() => {
          window.openPreviewConfig=structuredClone(controlConfig);
          openPreviewConfig.theme='dark';
          openPreviewConfig.border_opacity=19; openPreviewConfig.show_shadow=true;
          openPreviewConfig.shadow_color='#000000'; openPreviewConfig.shadow_opacity=100;
          openPreviewConfig.circuits[0].strand_count='2'; openPreviewConfig.circuits[0].strand_names=['EG','OG / DG',''];
          card.setConfig(openPreviewConfig); card.hass=controlHass;
          window.previousDashboardBg=document.body.style.background;
          document.body.style.background='linear-gradient(145deg,#001b20,#074c4d)';
        }""")
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-transparent-dashboard.png'), animations='disabled')
        page.evaluate("card.setConfig(controlConfig); card.hass=controlHass; document.body.style.background=previousDashboardBg")
    appearance = page.locator('#strand-editor details[data-section="appearance"]')
    if args.screenshots:
        appearance.screenshot(path=str(ROOT / 'docs/screenshots/demo-appearance-editor.png'), animations='disabled')
    def change_field(path, value, typ='number'):
        field=appearance.locator(f'input[data-path="{path}"][type="{typ}"]')
        field.fill(str(value)); field.press('Tab')
    change_field('circuit_background_color','#ab1234','text')
    change_field('circuit_background_opacity',100)
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return getComputedStyle(r.querySelector('.circuit-body')).fill==='rgb(171, 18, 52)' && getComputedStyle(r.querySelector('.room-body')).fill==='rgba(0, 0, 0, 0)' && getComputedStyle(r.querySelector('.settings-panel')).fill==='rgba(0, 0, 0, 0)';
    }"""), 'circuit appearance independent of room and settings fills')
    change_field('room_background_color','#2468ac','text')
    change_field('room_background_opacity',35)
    change_field('settings_background_color','#abcdef','text')
    change_field('settings_background_opacity',100)
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return latest.room_background_opacity===35 && latest.room_background_color==='#2468ac' && getComputedStyle(r.querySelector('.room-body')).fill.startsWith('color(srgb') && getComputedStyle(r.querySelector('.settings-panel')).fill==='rgb(171, 205, 239)' && getComputedStyle(r.querySelector('.circuit-body')).fill==='rgb(171, 18, 52)';
    }"""), 'room and settings editor changes render independently')
    change_field('instrument_background_color','#123456','text')
    change_field('instrument_background_opacity',65)
    check(page.evaluate("""() => {
      const r=card.shadowRoot;
      return latest.instrument_background_color==='#123456' && latest.instrument_background_opacity===65 &&
        [...r.querySelectorAll('.instrument-bubble')].every(e=>getComputedStyle(e).fill.startsWith('color(srgb')) &&
        getComputedStyle(r.querySelector('.settings-panel')).fill==='rgb(171, 205, 239)';
    }"""), 'instrument fill and opacity can be configured independently')
    check(page.evaluate("""() => ['.boiler-component .component-body','.tank-vessel','.parameter-body','.parameter-button rect','.pipe.supply.conducting'].map(s=>getComputedStyle(card.shadowRoot.querySelector(s)).fill).every((v,i)=>v===componentStylesBefore[i])"""), 'surface settings do not alter physical components or controls')
    page.evaluate("""() => {window.themeTestConfig=structuredClone(latest);themeTestConfig.circuit_background_color='';themeTestConfig.theme='light';card.setConfig(themeTestConfig);}""")
    check(page.evaluate("getComputedStyle(card.shadowRoot.querySelector('.circuit-body')).fill==='rgb(233, 235, 237)' && getComputedStyle(card.shadowRoot.querySelector('.settings-panel')).fill==='rgb(171, 205, 239)'"), 'automatic surface color follows light theme, explicit color persists')
    page.evaluate("themeTestConfig.theme='dark';card.setConfig(themeTestConfig)")
    check(page.evaluate("getComputedStyle(card.shadowRoot.querySelector('.circuit-body')).fill==='rgb(32, 35, 38)'"), 'automatic surface color follows dark theme')
    page.evaluate("card.setConfig(latest)")
    change_field('background_color','#123456','text')
    change_field('background_opacity',50)
    change_field('border_color','#abcdef','text')
    change_field('border_width',3)
    change_field('border_opacity',100)
    change_field('border_radius',8)
    check(page.evaluate("latest.background_opacity===50 && latest.background_color==='#123456' && latest.border_width===3 && latest.border_radius===8"), 'appearance edits emit normalized values')
    check(page.evaluate("""() => {
      const r=card.shadowRoot,c=getComputedStyle(r.querySelector('ha-card'));
      return c.backgroundColor.startsWith('color(srgb') && c.borderTopColor==='rgb(171, 205, 239)' && c.borderTopWidth==='3px' && c.borderTopLeftRadius==='8px' && getComputedStyle(r.querySelector('.shell')).backgroundColor==='rgba(0, 0, 0, 0)' && getComputedStyle(r.querySelector('.boiler-component .component-body')).fill.includes('ht-panel-face');
    }"""), 'outer material changes without changing component materials')
    appearance.locator('input[data-path="show_shadow"]').check()
    change_field('shadow_blur',12)
    check(page.evaluate("latest.show_shadow===true && latest.shadow_blur===12 && getComputedStyle(card.shadowRoot.querySelector('ha-card')).boxShadow!=='none'"), 'optional shadow renders')
    change_field('border_width',0)
    check(page.evaluate("getComputedStyle(card.shadowRoot.querySelector('ha-card')).borderTopWidth==='0px'"), 'zero frame width hides border')
    appearance.locator('[data-action="reset-appearance"]').click()
    check(page.evaluate("latest.background_opacity===0 && latest.background_color==='' && latest.border_width===1 && latest.show_shadow===false && latest.circuits.length===controlConfig.circuits.length"), 'reset style preserves heating configuration')
    check(page.evaluate("""() => ['circuit','room','settings','instrument'].every(s=>latest[`${s}_background_color`]==='' && latest[`${s}_background_opacity`]===0) && ['.circuit-body','.room-body','.settings-panel','.instrument-bubble'].every(s=>getComputedStyle(card.shadowRoot.querySelector(s)).fill==='rgba(0, 0, 0, 0)')"""), 'appearance reset clears all schematic surface fills')
    check(page.evaluate("controlCalls.length===strandCallsBefore"), 'appearance and strand naming never call a service')
    # Screenshot capture cancels/restarts CSSAnimation objects in Chromium.
    # Use a fresh, uncaptured card to measure animation lifecycle itself.
    page.evaluate("""() => {
      window.flameCard=document.createElement('ha-heating-topology-card');
      document.body.append(flameCard);
      window.flameConfig=structuredClone(controlConfig); flameConfig.animations=true;
      controlHass.states['binary_sensor.demo_burner'].state='on';
      flameCard.setConfig(flameConfig); flameCard.hass=controlHass;
    }""")
    check(page.evaluate("""() => {
      const f=flameCard.shadowRoot.querySelector('.flame.burning');
      if (!f) return false;
      const nodes=[f,...f.querySelectorAll('path')];
      return nodes.every(e=>getComputedStyle(e).animationName!=='none' && e.getAnimations().length===1);
    }"""), 'six independent flame animations active when burner is on')
    page.evaluate("""() => {
      const f=flameCard.shadowRoot.querySelector('.flame.burning');
      window.flameMotionSample={position:f.getAttribute('transform'),
        transforms:[...f.querySelectorAll('path')].map(e=>getComputedStyle(e).transform)};
    }""")
    page.wait_for_timeout(420)
    check(page.evaluate("""() => {
      const f=flameCard.shadowRoot.querySelector('.flame.burning');
      const tongues=[...f.querySelectorAll('path')];
      const animations=tongues.map(e=>e.getAnimations()[0]);
      return new Set(animations.map(a=>a.effect.getTiming().duration)).size===tongues.length
        && tongues.filter((e,i)=>getComputedStyle(e).transform!==flameMotionSample.transforms[i]).length>=4
        && f.getAttribute('transform')===flameMotionSample.position;
    }"""), 'flame tongues move independently at different rates with a stable group position')
    page.evaluate("window.flameBefore=flameCard.shadowRoot.querySelector('.flame-inner'); window.flameAnim=flameBefore.getAnimations()[0]; controlHass.states['sensor.demo_supply'].state=(Number(controlHass.states['sensor.demo_supply'].state)+0.1).toFixed(1); flameCard.hass=controlHass")
    check(page.evaluate("!!flameAnim && flameBefore===flameCard.shadowRoot.querySelector('.flame-inner') && flameAnim===flameBefore.getAnimations()[0]"), 'flame remains smooth across unrelated sensor updates')
    page.emulate_media(reduced_motion='reduce')
    check(page.evaluate("flameCard.shadowRoot.querySelector('.flame').getAnimations({subtree:true}).length===0"), 'reduced-motion preference disables all flame layers')
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("flameConfig.animations=false; flameCard.setConfig(flameConfig)")
    check(page.evaluate("flameCard.shadowRoot.querySelector('.flame').getAnimations({subtree:true}).length===0"), 'card animation switch disables all flame layers')
    page.evaluate("flameConfig.animations=true; controlHass.states['binary_sensor.demo_burner'].state='off'; flameCard.setConfig(flameConfig); flameCard.hass=controlHass")
    check(page.evaluate("flameCard.shadowRoot.querySelector('.flame').getAnimations({subtree:true}).length===0"), 'inactive burner is static')
    page.evaluate("""() => {
      flameConfig.animations=true;
      flameConfig.entities.heating_enabled='binary_sensor.demo_heating_enabled';
      controlHass.states['binary_sensor.demo_heating_enabled'].state='on';
      controlHass.states['sensor.demo_flow'].state='620';
      flameCard.setConfig(flameConfig); flameCard.hass=controlHass;
      window.warmLight=flameCard.shadowRoot.querySelector('.boiler-flow-motion');
      window.warmStart=getComputedStyle(warmLight).strokeDashoffset;
      window.warmAnimation=warmLight.getAnimations().find(a=>a.animationName==='ht-flow');
    }""")
    page.wait_for_timeout(350)
    check(page.evaluate("!!warmAnimation && getComputedStyle(warmLight).strokeDashoffset!==warmStart"), 'primary exchanger flow advances along continuous path')
    page.evaluate("controlHass.states['sensor.demo_supply'].state='39.4'; flameCard.hass=controlHass")
    check(page.evaluate("warmLight===flameCard.shadowRoot.querySelector('.boiler-flow-motion') && warmAnimation===warmLight.getAnimations().find(a=>a.animationName==='ht-flow')"), 'primary exchanger motion survives sensor updates')
    page.evaluate("controlHass.states['binary_sensor.demo_heating_enabled'].state='off'; flameCard.hass=controlHass")
    check(page.evaluate("warmLight===flameCard.shadowRoot.querySelector('.boiler-flow-motion') && warmLight.getAnimations().includes(warmAnimation) && flameCard.shadowRoot.querySelector('.heating-status').dataset.state==='state-off'"), 'primary flow persists independently of heating permission')
    page.evaluate("controlHass.states['sensor.demo_flow'].state='0'; flameCard.hass=controlHass")
    check(page.evaluate("!flameCard.shadowRoot.querySelector('.boiler-flow-motion') && flameCard.shadowRoot.querySelector('.boiler-heat-exchanger').dataset.flow==='stopped'"), 'primary exchanger stops at zero measured flow')
    page.evaluate("controlHass.states['sensor.demo_flow'].state='unavailable'; flameCard.hass=controlHass")
    check(page.evaluate("!flameCard.shadowRoot.querySelector('.boiler-flow-motion') && flameCard.shadowRoot.querySelector('.boiler-heat-exchanger').dataset.flow==='unknown'"), 'primary exchanger does not invent flow when unavailable')
    page.evaluate("controlHass.states['sensor.demo_flow'].state='620'; flameCard.hass=controlHass")
    check(page.evaluate("!!flameCard.shadowRoot.querySelector('.boiler-flow-motion')"), 'primary exchanger resumes after flow recovery')
    page.evaluate("flameCard.remove()")
    # Alpha.16: keep a physical radiator even without an electronic actuator.
    page.evaluate("""() => {
      window.manualConfig=structuredClone(controlConfig); window.manualHass=structuredClone({states:controlHass.states,themes:controlHass.themes,config:controlHass.config});
      const room=manualConfig.circuits[0].rooms[2];
      room.name='Küche'; room.temperature_entity='sensor.kitchen'; room.target_entity=''; room.emitters[0].entity=''; room.emitters[0].switch_entity='';
      manualHass.states['sensor.kitchen']={state:'21',attributes:{unit_of_measurement:'°C'}};
      card.setConfig(manualConfig); card.hass=manualHass; window.manualEvents=[];
      card.addEventListener('hass-more-info',e=>manualEvents.push(e.detail.entityId));
    }""")
    check(page.evaluate("""() => {
      const r=card.shadowRoot, surface=r.querySelector('.surface[data-emitter-state=unmonitored]');
      const valve=r.querySelector('.emitter-valve.unmonitored');
      return !!surface?.querySelector('.radiator-body') && !surface.closest('[data-entity]') &&
        surface.parentElement.querySelector('.emitter-status').textContent==='' &&
        !!valve && !valve.querySelector('.valve-actuator,.valve-indicator') &&
        valve.closest('.emitter-branch').querySelectorAll('.pipe').length===2 &&
        !valve.closest('.emitter-branch').querySelector('.branch-motion') &&
        [...r.querySelectorAll('.room-heading')].find(t=>t.textContent==='Küche').nextElementSibling.querySelector('text').textContent==='Ist 21 °C';
    }"""), 'unmonitored radiator remains connected without fake electrical state or target')
    page.locator('#card .surface[data-emitter-state=unmonitored] .radiator-body').first.click()
    check(page.evaluate('manualEvents.length===0'), 'unmonitored radiator has no more-info action')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT / 'docs/screenshots/demo-manual-radiator.png'), animations='disabled')
    page.evaluate("manualConfig.circuits[0].rooms[2].emitters[0].entity='climate.kitchen'; manualHass.states['climate.kitchen']={state:'unavailable'}; card.setConfig(manualConfig); card.hass=manualHass")
    check(page.locator('#card [data-entity="climate.kitchen"] .emitter-status.state-unknown').text_content()=='?' and page.locator('#card .emitter-valve.unknown').count()>0, 'configured unavailable thermostat remains visibly unknown')
    # Real touch input in a Chromium mobile context, rather than a synthetic click.
    touch_page=browser.new_page(viewport={'width':390,'height':844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    touch_page.on('pageerror', lambda error: errors.append(str(error)))
    touch_page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}ha-heating-topology-card{display:block;width:100%}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>')
    touch_page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    touch_page.evaluate("""fixture => {
      window.card=document.querySelector('#card'); card.setConfig(fixture.config); card.hass=fixture.hass;
      window.tapped=[]; card.addEventListener('hass-more-info',e=>tapped.push(e.detail.entityId));
    }""", fixture)
    touch_page.locator('#card [data-entity="climate.demo_room_1"] .radiator-body').tap()
    check(touch_page.evaluate("tapped.length===1 && tapped[0]==='climate.demo_room_1'"), 'mobile tap opens the correct radiator details once')
    check(touch_page.evaluate("""() => {
      const r=card.shadowRoot, target=r.querySelector('[data-entity="climate.demo_room_1"]:has(.radiator-body)');
      return card.hasAttribute('data-pointer-focus') && [target,r.querySelector('.diagram-scroll')].every(e=>getComputedStyle(e).outlineStyle==='none' && getComputedStyle(e).webkitTapHighlightColor==='rgba(0, 0, 0, 0)');
    }"""), 'mobile tap suppresses white outline and native tap highlight')
    touch_page.keyboard.press('Tab')
    check(touch_page.evaluate("""() => {
      const active=card.shadowRoot.activeElement;
      return !card.hasAttribute('data-pointer-focus') && !!active && active.matches(':focus-visible') && getComputedStyle(active).outlineStyle==='solid';
    }"""), 'keyboard navigation restores visible focus after touch')
    touch_page.close()
    # Alpha.19: simulate the native editor preview through nested shadow roots.
    # The dialog itself owns the preview width; our card only fits that width.
    preview_page = browser.new_page(viewport={'width': 1600, 'height': 1100}, device_scale_factor=1)
    preview_page.on('pageerror', lambda error: errors.append(str(error)))
    preview_page.on('request', lambda request: requests.append(request.url))
    preview_page.set_content('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:16px;background:#101419;font:14px system-ui}hui-dialog-edit-card{display:block;width:470px}#normal{width:470px}ha-heating-topology-card{display:block}</style><hui-dialog-edit-card></hui-dialog-edit-card><div id="normal"></div>')
    preview_page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    preview_page.evaluate("""fixture => {
      window.dialog=document.querySelector('hui-dialog-edit-card');
      const dr=dialog.attachShadow({mode:'open'});
      dr.innerHTML='<hui-card-preview style="display:block;min-width:0"></hui-card-preview>';
      window.preview=dr.querySelector('hui-card-preview');
      const pr=preview.attachShadow({mode:'open'});
      pr.innerHTML='<div style="min-width:0"><slot></slot></div>';
      window.previewCard=document.createElement('ha-heating-topology-card');
      previewCard.setConfig(fixture.config); previewCard.hass=fixture.hass;
      preview.append(previewCard);
      window.previewSvg=previewCard.shadowRoot.querySelector('.topology');
      window.previewScroll=previewCard.shadowRoot.querySelector('.diagram-scroll');
      window.previewFits=()=>{
        const box=previewSvg.getBoundingClientRect(), scroll=previewScroll.getBoundingClientRect();
        const vb=previewSvg.viewBox.baseVal;
        return previewScroll.scrollWidth<=previewScroll.clientWidth+1 &&
          box.right<=scroll.right && box.left>=scroll.left && box.width>0 &&
          Math.abs(box.height/box.width-vb.height/vb.width)<.005;
      };
      window.previewSmallWidth=previewSvg.getBoundingClientRect().width;
    }""", fixture)
    check(preview_page.evaluate("previewCard.hasAttribute('data-editor-preview') && !!previewCard.assignedSlot"), 'detect HA editor preview across a slot and shadow boundary')
    check(preview_page.evaluate("previewFits() && previewSmallWidth<470 && previewCard.shadowRoot.querySelector('.storage-component') && previewCard.shadowRoot.querySelectorAll('.room-body').length===6"), '470px editor preview fits complete topology without horizontal scroll')
    preview_page.evaluate("dialog.style.width='780px'")
    check(preview_page.evaluate("previewFits() && previewSvg.getBoundingClientRect().width>previewSmallWidth+250 && previewSvg===previewCard.shadowRoot.querySelector('.topology')"), 'expanded editor preview automatically scales without replacing SVG')
    if args.screenshots:
        preview_page.locator('ha-heating-topology-card').screenshot(path=str(ROOT / 'docs/screenshots/demo-editor-preview-wide.png'), animations='disabled')
    preview_page.evaluate("dialog.style.width='470px'")
    check(preview_page.evaluate("previewFits() && Math.abs(previewSvg.getBoundingClientRect().width-previewSmallWidth)<1"), 'collapsed editor preview scales back automatically')
    if args.screenshots:
        preview_page.locator('ha-heating-topology-card').screenshot(path=str(ROOT / 'docs/screenshots/demo-editor-preview-narrow.png'), animations='disabled')
    # Moving the same card out of the editor must restore the standard narrow-card behavior.
    preview_page.evaluate("document.querySelector('#normal').append(previewCard); previewSvg=previewCard.shadowRoot.querySelector('.topology'); previewScroll=previewCard.shadowRoot.querySelector('.diagram-scroll')")
    check(preview_page.evaluate("!previewCard.hasAttribute('data-editor-preview') && previewScroll.scrollWidth>previewScroll.clientWidth+1 && previewSvg.getBoundingClientRect().width>previewSmallWidth"), 'moving card back to dashboard restores horizontal scrolling')
    preview_page.evaluate("preview.append(previewCard); previewSvg=previewCard.shadowRoot.querySelector('.topology'); previewScroll=previewCard.shadowRoot.querySelector('.diagram-scroll')")
    check(preview_page.evaluate("previewCard.hasAttribute('data-editor-preview') && previewFits()"), 'returning to editor restores fit mode')
    # Also support a preview nested directly in the edit-card dialog, without the preview wrapper.
    preview_page.evaluate("dialog.shadowRoot.append(previewCard); previewSvg=previewCard.shadowRoot.querySelector('.topology'); previewScroll=previewCard.shadowRoot.querySelector('.diagram-scroll')")
    check(preview_page.evaluate("previewCard.hasAttribute('data-editor-preview') && previewFits()"), 'recognize edit-card dialog fallback without preview wrapper')
    preview_page.close()
    # v0.4.0: the actual select event updates labels without changing bindings.
    fuel_page=browser.new_page(viewport={'width':1000,'height':1000},device_scale_factor=1)
    fuel_page.on('pageerror',lambda error: errors.append(str(error)))
    fuel_page.on('request',lambda request: requests.append(request.url))
    fuel_page.set_content('<meta charset="utf-8"><style>body{margin:0;padding:16px;background:#101419;font:14px system-ui;color:#e0e6eb;--primary-text-color:#e0e6eb;--secondary-text-color:#a6b0bb;--secondary-background-color:#202831;--divider-color:#465360;--primary-color:#8fc5e6}ha-heating-topology-card{display:block;width:780px}ha-heating-topology-card-editor{display:block;width:650px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card><ha-heating-topology-card-editor id="editor"></ha-heating-topology-card-editor>')
    fuel_page.add_script_tag(path=str(ROOT/'ha-heating-topology-card.js'))
    fuel_page.evaluate("""fixture=>{
      window.fuelFixture=fixture;window.card=document.querySelector('#card');window.editor=document.querySelector('#editor');
      fixture.config.boiler_name='Eigener Wärmeerzeuger';fixture.config.entities.burner_modulation='';
      card.setConfig(fixture.config);card.hass=fixture.hass;editor.setConfig(fixture.config);editor.hass=fixture.hass;
      window.configEvents=[];editor.addEventListener('config-changed',e=>{configEvents.push(e.detail.config);card.setConfig(e.detail.config);});
    }""",fixture)
    for kind,label,unit in [('oil','Ölverbrauch','l'),('pellets','Pelletverbrauch','kg'),('wood','Holzverbrauch','kg'),('other','Brennstoffverbrauch','kWh'),('gas','Gasverbrauch','m³')]:
        fuel_page.evaluate("unit=>{fuelFixture.hass.states[fuelFixture.config.entities.gas_today].attributes.unit_of_measurement=unit;card.hass=fuelFixture.hass;}",unit)
        fuel_page.locator('#editor select[data-path=fuel_type]').select_option(kind)
        check(fuel_page.evaluate("""([kind,label,unit])=>{const c=configEvents.at(-1),r=card.shadowRoot,er=editor.shadowRoot;
          return c.fuel_type===kind&&c.boiler_name==='Eigener Wärmeerzeuger'&&c.entities.gas_today===fuelFixture.config.entities.gas_today&&
          er.textContent.includes(label+' heute')&&r.querySelector('.boiler-heading').textContent===c.boiler_name&&
          r.querySelector('.boiler-modulation').textContent==='EIN'&&r.querySelector('[data-entity="sensor.demo_gas_today"] .energy-reading').textContent.endsWith(' '+unit);}""",[kind,label,unit]),kind+' selection updates editor and card, keeps name, binding and unit')
        if kind=='oil' and args.fuel_screenshots:
            fuel_page.locator('#card').screenshot(path=str(ROOT/'docs/screenshots/demo-fuel-oil.png'),animations='disabled')
            fuel_page.locator('#editor details[data-section=general]').screenshot(path=str(ROOT/'docs/screenshots/demo-fuel-editor.png'),animations='disabled')
    fuel_page.close()
    check(not errors, f'no browser errors: {errors}')
    check(not any(url.startswith(('http:', 'https:')) for url in requests), 'no external requests')
    browser.close()
print(f'{count} browser checks passed')
