"""Exercise fuel-specific combustion in the built card using simulated HA states."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
fixture = json.loads(subprocess.check_output(['node', 'tools/demo.mjs'], cwd=ROOT, text=True, encoding='utf-8'))
FUELS = [
    ('gas', 'combustion-gas-burner'),
    ('oil', 'combustion-oil-nozzle'),
    ('pellets', 'combustion-pellet-bed'),
    ('wood', 'combustion-log-bed'),
    ('other', 'combustion-neutral-burner'),
]
STATES = [('on', 'active', 'EIN'), ('off', 'off', 'AUS'), ('unavailable', 'unknown', 'Unbekannt')]
count = 0


def check(condition, label):
    global count
    assert condition, label
    count += 1
    print('PASS', label, flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        headless=True,
        executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),
        args=['--no-sandbox'],
    )
    page = browser.new_page(viewport={'width': 828, 'height': 1050}, device_scale_factor=1)
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.set_content('''<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:24px;background:#102127;font:14px system-ui}
      ha-heating-topology-card{display:block;width:780px}
      ha-heating-topology-card-editor{display:block;width:650px}
    </style><ha-heating-topology-card id="card"></ha-heating-topology-card>''')
    page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    page.emulate_media(reduced_motion='reduce')
    page.evaluate('''fixture => {
      window.fixture=fixture;
      window.card=document.querySelector('#card');
      fixture.config.language='de';
      fixture.config.show_energy_comparison=false;
      fixture.config.entities.heating_enabled='binary_sensor.heating_enabled';
      fixture.hass.states['binary_sensor.heating_enabled']={state:'on',attributes:{}};
      window.moreInfo=[];
      window.serviceCalls=[];
      card.addEventListener('hass-more-info',event=>moreInfo.push(event.detail.entityId));
      fixture.hass.callService=(...args)=>{serviceCalls.push(args);return Promise.resolve()};
      window.refresh=()=>{card.setConfig(fixture.config);card.hass=fixture.hass};
      window.selectCombustion=(fuel,state)=>{
        fixture.config.fuel_type=fuel;
        fixture.hass.states[fixture.config.entities.burner].state=state;
        refresh();
      };
      window.combustionGeometry=()=>{
        const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
        const local=group.getBBox(), display=root.querySelector('.boiler-display').getBBox();
        const matrix=group.transform.baseVal.getItem(0).matrix;
        const zone={left:matrix.e+local.x,top:matrix.f+local.y,right:matrix.e+local.x+local.width,bottom:matrix.f+local.y+local.height};
        const tube=root.querySelector('.boiler-coil-tube'), length=tube.getTotalLength();
        const points=Array.from({length:501},(_,index)=>tube.getPointAtLength(length*index/500));
        const coilBottom=+root.querySelector('.boiler-heat-exchanger').dataset.coilBottom;
        const rimWidth=parseFloat(getComputedStyle(root.querySelector('.boiler-coil-edge')).strokeWidth);
        const winding=points.filter(point=>point.x<343);
        const ports=[...root.querySelectorAll('.boiler-port')].map(port=>[+port.getAttribute('cx'),+port.getAttribute('cy')]);
        const badge=root.querySelector('.boiler-fuel-badge').getBoundingClientRect();
        const label=group.closest('.info-target').querySelector('.boiler-label').getBoundingClientRect();
        const screen=group.getBoundingClientRect();
        const scroll=root.querySelector('.diagram-scroll');
        return {
          localFits:local.x>=0&&local.y>=0&&local.x+local.width<=102.01&&local.y+local.height<=49.01,
          belowWinding:winding.length>100&&Math.max(...winding.map(point=>point.y))<=coilBottom+.01&&zone.top>coilBottom+rimWidth/2,
          noPipeIntersection:points.every(point=>point.y<zone.top-rimWidth/2||point.x>zone.right+rimWidth/2||point.x<zone.left-rimWidth/2||point.y>zone.bottom+rimWidth/2),
          withinDisplay:zone.left>display.x&&zone.right<display.x+display.width&&zone.top>display.y&&zone.bottom<display.y+display.height,
          separateReadings:label.right<screen.left&&badge.bottom<label.top,
          ports:JSON.stringify(ports)===JSON.stringify([[374,220],[374,130]]),
          noScroll:scroll.scrollWidth<=scroll.clientWidth+1,
          position:group.getAttribute('transform'),
          coilPath:tube.getAttribute('d'),
          viewBox:root.querySelector('.topology').getAttribute('viewBox'),
          dimensions:[card.getBoundingClientRect().width,card.getBoundingClientRect().height],
        };
      };
      refresh();
      window.originalGeometry=combustionGeometry();
      window.originalBindings=JSON.stringify(fixture.config.entities);
    }''', fixture)

    palettes = {}
    for theme in ('dark', 'light'):
        page.evaluate('''theme=>{
          fixture.hass.themes.darkMode=theme==='dark';
          document.body.style.background=theme==='dark'?'#102127':'#edf1f3';
          card.hass=fixture.hass;
        }''', theme)
        for fuel, hardware in FUELS:
            for entity_state, display_state, state_label in STATES:
                page.evaluate('([fuel,state])=>selectCombustion(fuel,state)', [fuel, entity_state])
                snapshot = page.evaluate('''([fuel,hardware,state,label])=>{
                  const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
                  const flame=group.querySelector('.flame'), target=group.closest('.info-target');
                  const visible=element=>{
                    if(!element)return false;
                    for(let node=element;node&&node!==root;node=node.parentElement){
                      const style=getComputedStyle(node);
                      if(style.display==='none'||style.visibility!=='visible'||+style.opacity===0)return false;
                    }
                    return true;
                  };
                  const flames=[...flame.querySelectorAll('path')];
                  const ember=group.querySelector('.combustion-ember');
                  const metal=group.querySelector('.combustion-metal');
                  const fill=getComputedStyle(metal).fill, gradient=fill.match(/#([^)'" ]+)/)?.[1];
                  const metalPalette=gradient?[...root.querySelectorAll('#'+gradient+' stop')].map(stop=>getComputedStyle(stop).stopColor).join('|'):fill;
                  return {
                    state:group.dataset.fuel===fuel&&group.dataset.burnerState===state&&group.classList.contains('fuel-'+fuel),
                    layers:flames.length===5&&['outer','left','right','middle','inner'].every(name=>!!flame.querySelector('.flame-'+name)),
                    flame:flame.classList.contains('burning')===(state==='active')&&visible(flame)===(state==='active'),
                    hardware:!!group.querySelector('.'+hardware)&&visible(metal),
                    embers:['pellets','wood'].includes(fuel)?!!ember&&visible(ember)===(state==='active'):!ember,
                    accessibility:target.dataset.entity===fixture.config.entities.burner&&target.getAttribute('role')==='button'&&target.getAttribute('tabindex')==='0'&&target.getAttribute('aria-label').includes(label),
                    unknown:target.querySelector('.boiler-state').textContent===(state==='unknown'?'Unbekannt':''),
                    independent:root.querySelector('.pump-rotor.spinning')!==null&&root.querySelector('.heating-status').dataset.state==='state-active'&&root.querySelector('.boiler-modulation').textContent==='24,0 %',
                    stationary:group.getAnimations({subtree:true}).length===0,
                    metalPalette,
                    geometry:combustionGeometry(),
                  };
                }''', [fuel, hardware, display_state, state_label])
                check(all(snapshot[key] for key in ('state', 'layers', 'flame', 'hardware', 'embers', 'accessibility', 'unknown', 'independent', 'stationary')),
                      f'{fuel}/{display_state}/{theme}: physical fuel, strict burner state, accessibility and reduced motion')
                geometry = snapshot['geometry']
                check(all(geometry[key] for key in ('localFits', 'belowWinding', 'noPipeIntersection', 'withinDisplay', 'separateReadings', 'ports', 'noScroll')),
                      f'{fuel}/{display_state}/{theme}: combustion fits below the winding with no pipe, text or housing overlap')
                check(page.evaluate('''geometry=>geometry.position==='translate(232 187)'&&geometry.coilPath===originalGeometry.coilPath&&geometry.viewBox===originalGeometry.viewBox&&JSON.stringify(geometry.dimensions)===JSON.stringify(originalGeometry.dimensions)''', geometry),
                      f'{fuel}/{display_state}/{theme}: fixed card dimensions and unchanged hydraulic connections')
                palettes[(fuel, theme)] = snapshot['metalPalette']

    check(all(palettes[(fuel, 'dark')] != palettes[(fuel, 'light')] for fuel, _ in FUELS),
          'physical combustion hardware adapts to both card themes')

    for fuel, _ in FUELS:
        page.evaluate('fuel=>selectCombustion(fuel,"unavailable")', fuel)
        for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
            check(page.evaluate('''async font=>{
              card.style.setProperty('--paper-font-body1_-_font-family',font);
              await document.fonts.ready;
              const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
              const box=element=>element.getBoundingClientRect();
              const target=group.closest('.info-target'), label=box(target.querySelector('.boiler-label'));
              const state=box(target.querySelector('.boiler-state')), modulation=box(root.querySelector('.boiler-modulation'));
              const display=box(root.querySelector('.boiler-display')), zone=box(group);
              return label.left>display.left&&label.right<zone.left&&label.bottom<state.top&&state.bottom<modulation.top&&modulation.bottom<display.bottom;
            }''', font), f'{fuel}: label, unknown state and modulation fit with {font}')
    page.evaluate("card.style.removeProperty('--paper-font-body1_-_font-family')")

    # Long neutral-fuel translations retain padding in the compact badge.
    for language in ('de', 'en', 'nl', 'fr', 'es', 'it', 'pt', 'pl', 'cs', 'tr'):
        for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
            check(page.evaluate('''async ([language,font])=>{
              fixture.config.language=language;
              fixture.config.fuel_type='other';
              card.style.setProperty('--paper-font-body1_-_font-family',font);
              refresh();
              await document.fonts.ready;
              const badge=card.shadowRoot.querySelector('.boiler-fuel-badge');
              const label=badge.querySelector('.boiler-fuel-label');
              const frame=badge.querySelector('rect').getBBox(), text=label.getBBox();
              return label.textContent.trim().length>0&&text.x>=frame.x+4&&text.x+text.width<=frame.x+frame.width-4&&
                text.y>=frame.y+2&&text.y+text.height<=frame.y+frame.height-2;
            }''', [language, font]), f'other/{language}: fuel badge text retains padding with {font}')
    page.evaluate("fixture.config.language='de';card.style.removeProperty('--paper-font-body1_-_font-family');refresh()")

    # Real pointer and keyboard events must reach the configured burner entity.
    for fuel, _ in FUELS:
        page.evaluate('fuel=>selectCombustion(fuel,"on")', fuel)
        before = page.evaluate('moreInfo.length')
        page.locator('#card .boiler-combustion').click()
        burner_target = page.locator('#card .info-target:has(.boiler-combustion)')
        burner_target.focus()
        burner_target.press('Enter')
        burner_target.press('Space')
        check(page.evaluate('''before=>moreInfo.length===before+3&&moreInfo.slice(-3).every(entity=>entity===fixture.config.entities.burner)&&serviceCalls.length===0''', before),
              f'{fuel}: native click, Enter and Space open burner details without service calls')

    # A real editor change must replace the fuel drawing and preserve bindings.
    page.evaluate('''()=>{
      window.editor=card.constructor.getConfigElement();
      document.body.append(editor);
      editor.setConfig(fixture.config);editor.hass=fixture.hass;
      window.configEvents=[];
      editor.addEventListener('config-changed',event=>{
        configEvents.push(event.detail.config);
        fixture.config=event.detail.config;
        refresh();
      });
    }''')
    for fuel, hardware in FUELS[1:] + FUELS[:1]:
        page.locator('ha-heating-topology-card-editor select[data-path=fuel_type]').select_option(fuel)
        check(page.evaluate('''([fuel,hardware])=>{
          const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
          return configEvents.at(-1).fuel_type===fuel&&group.dataset.fuel===fuel&&!!group.querySelector('.'+hardware)&&
            JSON.stringify(fixture.config.entities)===originalBindings&&combustionGeometry().coilPath===originalGeometry.coilPath;
        }''', [fuel, hardware]), f'{fuel}: native editor selection updates the actual fuel drawing and preserves sensors')
    page.evaluate('editor.remove()')

    # Keep one live SVG and its active animations across unrelated HA updates.
    page.emulate_media(reduced_motion='no-preference')
    for fuel, _ in FUELS:
        page.evaluate('''fuel=>{
          fixture.config.animations=true;
          selectCombustion(fuel,'on');
          const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
          window.stableCombustion={group,flame:group.querySelector('.flame'),inner:group.querySelector('.flame-inner'),svg:root.querySelector('.topology')};
          stableCombustion.animation=stableCombustion.inner.getAnimations()[0];
          stableCombustion.path=stableCombustion.inner.getAttribute('d');
          stableCombustion.position=group.getAttribute('transform');
          const supply=fixture.hass.states[fixture.config.entities.supply];
          for(let index=0;index<10;index++){
            supply.state=(Number(supply.state)+0.1).toFixed(1);
            card.hass=fixture.hass;
          }
        }''', fuel)
        check(page.evaluate('''()=>{
          const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
          const flame=group.querySelector('.flame'), paths=[...flame.querySelectorAll('path')];
          return group===stableCombustion.group&&root.querySelector('.topology')===stableCombustion.svg&&
            group.querySelector('.flame-inner')===stableCombustion.inner&&!!stableCombustion.animation&&
            stableCombustion.inner.getAnimations()[0]===stableCombustion.animation&&
            [flame,...paths].every(element=>element.getAnimations().length===1)&&
            new Set(paths.map(element=>element.getAnimations()[0].effect.getTiming().duration)).size===5;
        }'''), f'{fuel}: five independent flame layers and their animation objects survive unrelated updates')
        for entity_state, display_state in [('off', 'off'), ('unavailable', 'unknown'), ('on', 'active')]:
            page.evaluate('''state=>{
              fixture.hass.states[fixture.config.entities.burner].state=state;
              card.hass=fixture.hass;
            }''', entity_state)
            check(page.evaluate('''state=>{
              const group=card.shadowRoot.querySelector('.boiler-combustion');
              return group===stableCombustion.group&&group.querySelector('.flame')===stableCombustion.flame&&
                group.querySelector('.flame-inner')===stableCombustion.inner&&group.dataset.burnerState===state&&
                stableCombustion.inner.getAttribute('d')===stableCombustion.path&&group.getAttribute('transform')===stableCombustion.position&&
                (state==='active'||group.getAnimations({subtree:true}).length===0);
            }''', display_state), f'{fuel}/{display_state}: state transitions preserve SVG geometry and never animate inactive fuel')
        page.emulate_media(reduced_motion='reduce')
        check(page.evaluate("card.shadowRoot.querySelector('.boiler-combustion').getAnimations({subtree:true}).length===0"),
              f'{fuel}: reduced motion disables all combustion animations')
        page.emulate_media(reduced_motion='no-preference')
        page.evaluate('fixture.config.animations=false;refresh()')
        check(page.evaluate("card.shadowRoot.querySelector('.boiler-combustion').dataset.burnerState==='active'&&card.shadowRoot.querySelector('.boiler-combustion').getAnimations({subtree:true}).length===0"),
              f'{fuel}: animation setting preserves the active state while stopping motion')

    for value in (None, '', 'unsupported'):
        page.evaluate('value=>{fixture.config.fuel_type=value;refresh()}', value)
        check(page.locator('#card .boiler-combustion').get_attribute('data-fuel') == 'gas',
              f'legacy or unsupported fuel {value!r} renders the gas default')
    page.evaluate('''()=>{
      delete fixture.config.fuel_type;
      delete fixture.hass.states[fixture.config.entities.burner];
      fixture.hass.states[fixture.config.entities.burner_modulation].state='98';
      refresh();
    }''')
    check(page.evaluate('''()=>{
      const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
      return group.dataset.fuel==='gas'&&group.dataset.burnerState==='unknown'&&!group.querySelector('.flame.burning')&&
        getComputedStyle(group.querySelector('.flame')).visibility==='hidden'&&root.querySelector('.boiler-modulation').textContent==='98,0 %';
    }'''), 'missing burner entity remains unknown even with running pump, heating permission and high modulation')
    check(page.evaluate('serviceCalls.length===0'), 'combustion and fuel changes never call a Home Assistant service')
    check(not errors, f'no browser exceptions: {errors}')
    check(not any(url.startswith(('http:', 'https:')) for url in requests), 'no external requests')
    browser.close()

print(f'{count} combustion browser checks passed')
