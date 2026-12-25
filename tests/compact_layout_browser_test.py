"""Verify variable room widths in the real SVG card with simulated HA states."""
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
    print('PASS', label, flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 828, 'height': 1000}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content('''<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#08282b;font:14px system-ui}ha-heating-topology-card{display:block;width:780px}</style><ha-heating-topology-card id="card"></ha-heating-topology-card>''')
    page.add_script_tag(path=str(ROOT / 'ha-heating-topology-card.js'))
    page.evaluate('''fixture => {
      window.fixture=fixture; window.card=document.querySelector('#card');
      const c=fixture.config.circuits[0]; c.strand_count=2;c.strand_names=['EG','OG / DG'];
      c.rooms.forEach((room,i)=>{room.strand=i<3?1:2;room.name=['Wohnzimmer','Bad-groß','Küche','Schlafzimmer','Training','Dachgeschoss'][i]});
      card.setConfig(fixture.config);card.hass=fixture.hass;
      window.root=card.shadowRoot;
      window.view=()=>[root.querySelector('.topology').viewBox.baseVal.width,root.querySelector('.topology').viewBox.baseVal.height];
      window.boxes=()=>[...root.querySelectorAll('.room-body')].map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,w:b.width,h:b.height,strand:e.dataset.strand,room:e.dataset.room}});
      window.noScroll=()=>{const e=root.querySelector('.diagram-scroll');return e.scrollWidth<=e.clientWidth+1};
      window.originalView=view();window.originalSecond=boxes().filter(b=>b.strand==='2');
      window.newRoom={name:'Flur',strand:1,temperature_entity:'',target_entity:'',emitters:[{type:'radiator',name:'Heizkörper',entity:'',switch_entity:''}]};
      c.rooms.push(newRoom);card.setConfig(fixture.config);card.hass=fixture.hass;
    }''', fixture)
    check(page.evaluate("view().join()===originalView.join()&&noScroll()"), 'four mixed rooms fit 780px card without resizing diagram or scrolling')
    check(page.evaluate("JSON.stringify(boxes().filter(b=>b.strand==='2'))===JSON.stringify(originalSecond)"), 'other strand unchanged')
    check(page.evaluate("const a=boxes().filter(b=>b.strand==='1');a.length===4&&a[0].w>a[2].w&&a[1].w>a[3].w&&a.slice(1).every((b,i)=>b.x>=a[i].x+a[i].w+7.99)"), 'width follows heating-surface count, no room overlap')
    check(page.evaluate("root.querySelectorAll('.radiator-body').length===7&&root.querySelectorAll('.floor-body').length===2&&root.querySelectorAll('.emitter-valve.unmonitored').length===1"), 'manual radiator and all existing surfaces remain represented')
    check(page.evaluate("root.querySelectorAll('.emitter-valve.unmonitored .valve-actuator').length===0&&root.querySelectorAll('[data-emitter-state=unmonitored]').length===1"), 'manual radiator has no invented electronic valve or state')
    check(page.evaluate("root.querySelectorAll('.compact-room-temperature').length===2"), 'narrow monitored room splits temperature readings into two lines')
    for font in ('Arial, sans-serif','DejaVu Sans, sans-serif','monospace'):
        check(page.evaluate('''async font=>{
          card.style.setProperty('--paper-font-body1_-_font-family',font);await document.fonts.ready;
          const box=e=>e.getBBox(), rects=[...root.querySelectorAll('.room-body')].map(box);
          const headings=[...root.querySelectorAll('.room-heading')];
          return headings.every(h=>{
            const b=box(h),t=h.nextElementSibling, tb=box(t),r=rects.find(r=>b.x+b.width/2>=r.x&&b.x+b.width/2<=r.x+r.width&&b.y>=r.y&&b.y<=r.y+r.height);
            return r&&b.x>=r.x&&b.x+b.width<=r.x+r.width&&tb.x>=r.x&&tb.x+tb.width<=r.x+r.width&&b.y+b.height<=tb.y+.5&&tb.y+tb.height<=r.y+73;
          });
        }''', font), f'room titles and temperatures fit their cells ({font})')
    page.evaluate("card.style.removeProperty('--paper-font-body1_-_font-family')")
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT/'docs/screenshots/demo-compact-rooms.png'), animations='disabled')
    page.evaluate("fixture.hass.themes.darkMode=false;card.hass=fixture.hass;document.body.style.background='#edf1f3'")
    check(page.evaluate("noScroll()&&view().join()===originalView.join()"), 'light mode retains the same compact geometry')
    if args.screenshots:
        page.locator('#card').screenshot(path=str(ROOT/'docs/screenshots/demo-compact-rooms-light.png'), animations='disabled')
    page.evaluate("window.oldSvg=root.querySelector('.topology');window.oldRooms=JSON.stringify(boxes());fixture.hass.states['climate.demo_room_3'].attributes.current_temperature=19.7;card.hass=fixture.hass")
    check(page.evaluate("oldSvg===root.querySelector('.topology')&&JSON.stringify(boxes())===oldRooms&&noScroll()"), 'live measurements do not reflow the compact topology')
    page.evaluate("card.style.width='450px'")
    check(page.evaluate("!noScroll()"), 'very narrow card still scrolls instead of clipping the drawing')
    page.evaluate("card.style.width='780px';fixture.config.circuits[0].rooms.forEach(r=>r.strand=1);card.setConfig(fixture.config);card.hass=fixture.hass")
    check(page.evaluate("!noScroll()&&root.querySelectorAll('.room-body').length===7&&root.querySelectorAll('.emitter-branch').length===9"), 'overfull strand expands and retains every surface')
    check(not errors, 'no browser exceptions')
    browser.close()
print(f'{count} compact layout checks passed')
