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
    if not condition and 'page' in globals():
        # A failed fit must disclose the exact localized text, font, SVG
        # bounds and available space, rather than only the scenario label.
        report = page.evaluate('window.lastBoilerReadingsReport || null')
        if report and report.get('failures'):
            print('BOILER LAYOUT FAILURE', json.dumps(report, ensure_ascii=False, indent=2), flush=True)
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
      window.boilerReadingsFit=()=>{
        const root=card.shadowRoot;
        const box=element=>{
          const rect=element.getBBox();
          return {x:rect.x,y:rect.y,width:rect.width,height:rect.height,right:rect.x+rect.width,bottom:rect.y+rect.height};
        };
        const describe=element=>{
          const style=getComputedStyle(element), text=element.localName==='text';
          return {
            element:element.localName,classes:element.getAttribute('class'),
            text:text?element.textContent:null,bounds:box(element),
            font:{family:style.fontFamily,size:style.fontSize,weight:style.fontWeight,letterSpacing:style.letterSpacing},
            anchor:element.getAttribute('text-anchor'),textLength:element.getAttribute('textLength'),
            lengthAdjust:element.getAttribute('lengthAdjust'),
            computedTextLength:text?element.getComputedTextLength():null,
          };
        };
        const failures=[];
        const requireFit=(condition,reason,elements=[],details={})=>{
          if(!condition)failures.push({reason,...details,elements:elements.map(describe)});
        };
        const frame=box(root.querySelector('.boiler-display')), divider=box(root.querySelector('.boiler-display-divider'));
        const group=root.querySelector('.boiler-combustion').closest('.info-target');
        const labelElement=group.querySelector('.boiler-label'), modulationElement=root.querySelector('.boiler-modulation');
        const label=box(labelElement), modulation=box(modulationElement);
        const state=group.querySelector('.boiler-state'), unknown=box(state);
        const rows=[...root.querySelectorAll('.boiler-energy')], panels=rows.map(row=>box(row.querySelector('.energy-panel')));
        const inLeft=rect=>rect.x>frame.x&&rect.x+rect.width<divider.x&&rect.y>=frame.y&&rect.y+rect.height<frame.y+frame.height;
        requireFit(rows.length===2,'two independent energy readouts',[],{actualCount:rows.length});
        requireFit(!root.querySelector('.boiler-fuel-badge'),'decorative fuel badge is absent');
        requireFit(inLeft(label),'burner label stays inside the left column',[labelElement],{frame,divider});
        requireFit(inLeft(modulation),'modulation stays inside the left column',[modulationElement],{frame,divider});
        requireFit(label.y+label.height<modulation.y,'burner label stays above modulation',[labelElement,modulationElement]);
        if(state.textContent){
          requireFit(inLeft(unknown),'unknown-state label stays inside the left column',[state],{frame,divider});
          requireFit(unknown.y>modulation.y+modulation.height,'unknown-state label stays below modulation',[modulationElement,state]);
          requireFit(panels.length>0&&unknown.y+unknown.height<panels[0].y,'unknown-state label stays above the first readout',[state],{firstPanel:panels[0]});
        }
        rows.forEach((row,index)=>{
          const panelElement=row.querySelector('.energy-panel'), panel=panels[index];
          const textElements=[...row.querySelectorAll('text')], texts=textElements.map(box);
          const entity=index?fixture.config.entities.electricity_today:fixture.config.entities.gas_today;
          requireFit(inLeft(panel),'energy panel stays inside the left column',[panelElement],{row:index,frame,divider});
          requireFit(row.closest('.info-target').dataset.entity===entity,'energy readout targets its configured entity',[],{row:index,expectedEntity:entity,actualEntity:row.closest('.info-target').dataset.entity});
          requireFit(texts.length===(fixture.config.show_energy_comparison?3:2),'energy readout has the configured number of lines',textElements,{row:index,expectedLines:fixture.config.show_energy_comparison?3:2});
          texts.forEach((text,textIndex)=>{
            requireFit(text.x>=panel.x+3&&text.x+text.width<=panel.x+panel.width-3,'energy text fits horizontal panel padding',[textElements[textIndex]],{row:index,line:textIndex,panel,allowed:{left:panel.x+3,right:panel.x+panel.width-3}});
            requireFit(text.y>=panel.y&&text.y+text.height<=panel.y+panel.height,'energy text fits vertical panel bounds',[textElements[textIndex]],{row:index,line:textIndex,panel});
            if(textIndex>0)requireFit(texts[textIndex-1].y+texts[textIndex-1].height<=text.y+.5,'energy text lines do not overlap',[textElements[textIndex-1],textElements[textIndex]],{row:index,line:textIndex});
          });
        });
        requireFit(panels.length===2&&panels[0].y+panels[0].height<panels[1].y,'energy panels stay vertically separated',[],{panels});
        window.lastBoilerReadingsReport={
          language:fixture.config.language,fuel:fixture.config.fuel_type,comparison:fixture.config.show_energy_comparison,
          burnerState:fixture.hass.states[fixture.config.entities.burner]?.state,
          font:getComputedStyle(labelElement).fontFamily,frame,divider,failures,
        };
        return failures.length===0;
      };
      window.combustionGeometry=()=>{
        const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
        const local=group.getBBox(), display=root.querySelector('.boiler-display').getBBox();
        // Multiply a copy: consolidate() mutates SVGTransformList and would
        // hide a renderer regression when the live node is patched later.
        const matrix=new DOMMatrix();
        for(let index=0;index<group.transform.baseVal.numberOfItems;index++)matrix.multiplySelf(group.transform.baseVal.getItem(index).matrix);
        const corners=[[local.x,local.y],[local.x+local.width,local.y],[local.x,local.y+local.height],[local.x+local.width,local.y+local.height]]
          .map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
        const zone={left:Math.min(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),right:Math.max(...corners.map(p=>p.x)),bottom:Math.max(...corners.map(p=>p.y))};
        const tube=root.querySelector('.boiler-coil-tube'), length=tube.getTotalLength();
        const points=Array.from({length:501},(_,index)=>tube.getPointAtLength(length*index/500));
        const coilBottom=+root.querySelector('.boiler-heat-exchanger').dataset.coilBottom;
        const rimWidth=parseFloat(getComputedStyle(root.querySelector('.boiler-coil-edge')).strokeWidth);
        const winding=points.filter(point=>point.x<343);
        const ports=[...root.querySelectorAll('.boiler-port')].map(port=>[+port.getAttribute('cx'),+port.getAttribute('cy')]);
        const inlet=tube.getPointAtLength(0), outlet=tube.getPointAtLength(length);
        const returnPipe=[...root.querySelectorAll('svg.topology > g > path.pipe.return')].find(path=>{
          const end=path.getPointAtLength(path.getTotalLength());return end.x===inlet.x&&end.y===inlet.y;
        });
        const approach=returnPipe?.getPointAtLength(returnPipe.getTotalLength()-20);
        const gradient=root.querySelector('#ht-boiler-coil');
        const coilLayers=[...root.querySelectorAll('.boiler-coil-edge, .boiler-coil-tube, .boiler-coil-light, .boiler-flow-motion')];
        const straightEntry=Array.from({length:101},(_,index)=>tube.getPointAtLength(index))
          .every((point,index)=>Math.abs(point.x-(inlet.x-index))<.01&&Math.abs(point.y-inlet.y)<.01);
        const label=group.closest('.info-target').querySelector('.boiler-label').getBoundingClientRect();
        const screen=group.getBoundingClientRect();
        const readings=[root.querySelector('.boiler-modulation'),...root.querySelectorAll('.boiler-energy')].map(element=>element.getBoundingClientRect());
        const scroll=root.querySelector('.diagram-scroll');
        return {
          localFits:local.x>=0&&local.y>=0&&local.x+local.width<=102.01&&local.y+local.height<=49.01,
          belowWinding:winding.length>100&&Math.max(...winding.map(point=>point.y))<=coilBottom+.01&&zone.top>coilBottom+rimWidth/2,
          noPipeIntersection:points.every(point=>point.y<zone.top-rimWidth/2||point.x>zone.right+rimWidth/2||point.x<zone.left-rimWidth/2||point.y>zone.bottom+rimWidth/2),
          withinDisplay:zone.left>display.x&&zone.right<display.x+display.width&&zone.top>display.y&&zone.bottom<display.y+display.height,
          separateReadings:label.right<screen.left&&readings.every(reading=>reading.right<screen.left)&&!root.querySelector('.boiler-fuel-badge'),
          ports:JSON.stringify(ports)===JSON.stringify([[374,214],[374,130]]),
          straightReturn:!!approach&&approach.x>inlet.x&&approach.y===inlet.y&&straightEntry&&
            +gradient.getAttribute('y1')===inlet.y&&+gradient.getAttribute('y2')===outlet.y&&coilBottom===inlet.y&&
            coilLayers.length>=3&&coilLayers.every(path=>path.getAttribute('d')===tube.getAttribute('d')),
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
                check(all(geometry[key] for key in ('localFits', 'belowWinding', 'noPipeIntersection', 'withinDisplay', 'separateReadings', 'ports', 'straightReturn', 'noScroll')) and page.evaluate('boilerReadingsFit()'),
                      f'{fuel}/{display_state}/{theme}: combustion fits below the winding with no pipe, text or housing overlap')
                check(page.evaluate('''geometry=>geometry.position==='translate(221 231) scale(1.2 1.3)'&&geometry.coilPath===originalGeometry.coilPath&&geometry.viewBox===originalGeometry.viewBox&&JSON.stringify(geometry.dimensions)===JSON.stringify(originalGeometry.dimensions)''', geometry),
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
              const fuel=box(root.querySelector('.boiler-energy'));
              return label.left>display.left&&label.right<zone.left&&label.bottom<modulation.top&&modulation.bottom<state.top&&state.bottom<fuel.top&&fuel.bottom<display.bottom;
            }''', font), f'{fuel}: label, unknown state and modulation fit with {font}')
    page.evaluate("card.style.removeProperty('--paper-font-body1_-_font-family')")

    # Every fuel's localized burner label and both stacked daily readouts must
    # fit, including long French captions and Spanish/Italian burner names.
    # Start with the French/monospace accented caption reported by CI #49.
    for language in ('fr', 'en', 'de', 'nl', 'es', 'it', 'pt', 'pl', 'cs', 'tr'):
        for fuel, _ in FUELS:
            for font in ('monospace', 'Arial, sans-serif', 'DejaVu Sans, sans-serif'):
                check(page.evaluate('''async ([language,fuel,font])=>{
                  fixture.config.language=language;
                  fixture.config.fuel_type=fuel;
                  card.style.setProperty('--paper-font-body1_-_font-family',font);
                  for(const comparison of [false,true]){
                    fixture.config.show_energy_comparison=comparison;
                    refresh();
                    await document.fonts.ready;
                    if(!boilerReadingsFit())return false;
                  }
                  return true;
                }''', [language, fuel, font]), f'{fuel}/{language}: burner state and stacked readouts fit with {font}, with and without comparison')
    page.evaluate("fixture.config.language='de';fixture.config.show_energy_comparison=false;card.style.removeProperty('--paper-font-body1_-_font-family');refresh()")

    # Without a modulation sensor, the same large field contains a localized
    # state (for example Spanish APAGADO), which can be wider than a percentage.
    page.evaluate("window.savedModulation=fixture.config.entities.burner_modulation;fixture.config.entities.burner_modulation=''")
    for language in ('de', 'en', 'nl', 'fr', 'es', 'it', 'pt', 'pl', 'cs', 'tr'):
        for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
            check(page.evaluate('''async ([language,font])=>{
              fixture.config.language=language;
              card.style.setProperty('--paper-font-body1_-_font-family',font);
              for(const state of ['on','off','unavailable']){
                selectCombustion('gas',state);
                await document.fonts.ready;
                if(!boilerReadingsFit())return false;
              }
              return true;
            }''', [language, font]), f'{language}: large fallback burner states fit without a modulation sensor ({font})')
    page.evaluate("fixture.config.entities.burner_modulation=savedModulation;fixture.config.language='de';card.style.removeProperty('--paper-font-body1_-_font-family');refresh()")

    # Longer readings retain their real value and unit while fitting the new
    # narrow panel, whether or not a comparison row is configured.
    page.evaluate("window.savedElectricity=fixture.hass.states[fixture.config.entities.electricity_today].state;fixture.hass.states[fixture.config.entities.electricity_today].state='123.45'")
    for font in ('Arial, sans-serif', 'DejaVu Sans, sans-serif', 'monospace'):
        check(page.evaluate('''async font=>{
          card.style.setProperty('--paper-font-body1_-_font-family',font);
          for(const comparison of [false,true]){
            fixture.config.show_energy_comparison=comparison;
            refresh();
            await document.fonts.ready;
            if(!boilerReadingsFit()||card.shadowRoot.querySelector('[data-entity="sensor.demo_electricity_today"] .energy-reading').textContent!=='123,45 kWh')return false;
          }
          return true;
        }''', font), f'long electricity reading keeps its complete value and unit inside the panel ({font})')
    page.evaluate("fixture.hass.states[fixture.config.entities.electricity_today].state=savedElectricity;fixture.config.show_energy_comparison=false;card.style.removeProperty('--paper-font-body1_-_font-family');refresh()")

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
        # Inspect every authored peak, not just whichever frame a screenshot
        # happens to capture. Only fire may move; hardware stays fixed.
        check(page.evaluate('''()=>{
          const root=card.shadowRoot, group=root.querySelector('.boiler-combustion');
          const paths=[...group.querySelectorAll('.flame path')];
          const animations=paths.map(path=>path.getAnimations()[0]);
          const saved=animations.map(animation=>({time:animation.currentTime,state:animation.playState}));
          const frame=root.querySelector('.boiler-display').getBoundingClientRect();
          const tube=root.querySelector('.boiler-coil-tube'), length=tube.getTotalLength(), matrix=tube.getScreenCTM();
          const radius=parseFloat(getComputedStyle(root.querySelector('.boiler-coil-edge')).strokeWidth)/2*Math.hypot(matrix.a,matrix.b);
          const points=Array.from({length:501},(_,index)=>tube.getPointAtLength(length*index/500).matrixTransform(matrix));
          const coilBottom=new DOMPoint(0,+root.querySelector('.boiler-heat-exchanger').dataset.coilBottom).matrixTransform(matrix).y;
          const metal=group.querySelector('.combustion-metal'), metalBefore=JSON.stringify(metal.getBoundingClientRect().toJSON());
          const fits=()=>paths.every(path=>{
            const box=path.getBoundingClientRect();
            return box.left>frame.left&&box.right<frame.right&&box.bottom<frame.bottom&&box.top>coilBottom+radius&&
              points.every(point=>point.y<box.top-radius||point.x>box.right+radius||point.x<box.left-radius||point.y>box.bottom+radius);
          })&&JSON.stringify(metal.getBoundingClientRect().toJSON())===metalBefore;
          try{
            animations.forEach(animation=>animation.pause());
            for(const animation of animations){
              const timing=animation.effect.getTiming();
              for(const keyframe of animation.effect.getKeyframes()){
                animation.currentTime=timing.delay+timing.duration*(1+keyframe.computedOffset);
                if(!fits())return false;
              }
            }
            return true;
          }finally{
            animations.forEach((animation,index)=>{
              animation.currentTime=saved[index].time;
              if(saved[index].state==='running')animation.play();
            });
          }
        }'''), f'{fuel}: every flame keyframe stays below the winding and inside the housing while fuel hardware remains fixed')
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
