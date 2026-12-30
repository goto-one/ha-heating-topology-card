import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdvisorFixture } from './advisor-fixture.mjs';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { ANALYSIS_DAY_MS, ANALYSIS_SOURCE_LIMIT, analysisInventory, analysisHistoryPath, analysisAppendHistory, analysisPointAt, AnalysisHistory } from '../src/analysis/history.js';
import { analyzeHistory, compareHistory } from '../src/analysis/metrics.js';
import { analysisXlsx } from '../src/analysis/xlsx.js';
import { analysisVisualSeries, visualHourlyPower } from '../src/analysis/visual-series.js';
import { analysisCacheKey } from '../src/analysis/cache.js';
import { inflateRawSync } from 'node:zlib';
import { renderAnalysisPanel } from '../src/analysis/view.js';
import { analysisJournalKey, analysisReadJournal, analysisWriteJournal, analysisNewEntry } from '../src/analysis/journal.js';
const iEnd = Date.parse('2026-12-25T10:00:00Z');
const iStart = iEnd - 7 * ANALYSIS_DAY_MS;
function makeAdvisorData()
{
	const { config: oInput, hass } = createAdvisorFixture();
	const config = normalizeConfig(oInput);
	const inventory = analysisInventory(config, hass);
	const history = new Map(inventory.entries.map(o => [o.id, []]));
	for (const o of inventory.entries)
	{
		const oState = hass.states[o.id];
		if (oState) analysisAppendHistory(history, [[{ ...oState, entity_id: o.id, last_updated: new Date(iStart).toISOString() }]], [o.id], iStart, iEnd);
	}
	for (const [id,a] of history) history.set(id,a.filter((p,i)=>a[i+1]?.time!==p.time));
	const result = { start: iStart, end: iEnd, inventory, history, rows: inventory.entries.length };
	const point = (sId, vState, iTime = iStart, oExtra = {}) =>
	{
		const a = history.get(sId) || [];
		const oPrevious = a[0] || {};
		if (iTime === iStart) history.set(sId, [{ ...oPrevious, state: String(vState), time: iTime, ...oExtra }]);
		else { a.push({ ...oPrevious, state: String(vState), time: iTime, ...oExtra }); a.sort((oA, oB) => oA.time - oB.time); history.set(sId, a); }
	};
	return { config, hass, result, point, report: () => analyzeHistory(result, config, hass) };
}

test('advisor default visible but discovery can be disabled; normalize manual IDs', () => {
	const { config, hass } = createAdvisorFixture();
	const o = normalizeConfig({ ...config, advisor_discovery:false, show_advisor:false, advisor_extra_entities:['sensor.unrelated_download_speed','sensor.unrelated_download_speed','invalid'] });
	assert.equal(o.show_advisor,false); assert.equal(o.advisor_extra_entities,'sensor.unrelated_download_speed');
	const a = analysisInventory(o,hass).entries;
	assert.ok(a.some(o => o.id==='sensor.unrelated_download_speed' && o.configured));
	assert.ok(!a.some(o => o.id==='binary_sensor.demo_window'));
});
test('inventory discovers relevant extra entities without mapping unrelated sensors', () => {
	const { config, hass } = createAdvisorFixture();
	const a = analysisInventory(normalizeConfig(config),hass).entries;
	assert.ok(a.some(o=>o.id==='binary_sensor.demo_window'&&o.roles.includes('window')));
	assert.ok(a.some(o=>o.id==='sensor.demo_solar'&&o.roles.includes('solar')));
	assert.ok(a.some(o=>o.id==='sensor.extra_heating_power'&&!o.configured));
	assert.ok(!a.some(o=>o.id==='sensor.unrelated_download_speed'));
	assert.equal(new Set(a.map(o=>o.id)).size,a.length);
});
test('inventory limit prioritizes explicit assignments and reports omitted IDs', () => {
	const { config,hass }=createAdvisorFixture();
	for(let i=0;i<ANALYSIS_SOURCE_LIMIT+10;i++) hass.states[`sensor.temperature_${i}`]={state:'20',attributes:{device_class:'temperature'}};
	const o=analysisInventory(normalizeConfig(config),hass);
	assert.equal(o.entries.length,ANALYSIS_SOURCE_LIMIT);assert.ok(o.omitted>0);assert.ok(o.entries.some(o=>o.id===config.entities.burner&&o.configured));
});
test('history path uses bounded filtered full state payload', () => {
	const s=analysisHistoryPath(['climate.one','sensor.two'],iStart,iStart+ANALYSIS_DAY_MS);
	assert.match(s,/^history\/period\//);assert.match(s,/filter_entity_id=climate.one%2Csensor.two/);assert.match(s,/end_time=/);assert.doesNotMatch(s,/minimal_response|no_attributes/);
});
test('history parser retains historical climate attributes and rejects unrequested rows', () => {
	const o=new Map([['climate.one',[]]]);
	assert.equal(analysisAppendHistory(o,[[{entity_id:'climate.one',state:'heat',last_updated:new Date(iStart).toISOString(),attributes:{current_temperature:20,temperature:21,hvac_action:'heating'}},{entity_id:'sensor.other',state:'1',last_updated:new Date(iStart).toISOString()}]],['climate.one'],iStart,iEnd),1);
	const p=analysisPointAt(o.get('climate.one'),iStart);assert.equal(p.actual,20);assert.equal(p.target,21);assert.equal(p.action,'heating');assert.equal(o.size,1);
});
test('missing chunk and unavailable state do not inherit numeric data',()=>{
	const o=new Map([['sensor.one',[]]]);
	analysisAppendHistory(o,[[{entity_id:'sensor.one',state:'7',last_updated:new Date(iStart).toISOString()}]],['sensor.one'],iStart,iStart+ANALYSIS_DAY_MS);
	analysisAppendHistory(o,[],['sensor.one'],iStart+ANALYSIS_DAY_MS,iEnd);
	assert.equal(analysisPointAt(o.get('sensor.one'),iStart+ANALYSIS_DAY_MS).state,'unknown');
});
test('history class batches on demand, explicit reload fetches again, and only calls GET',async()=>{
	const {config,hass}=createAdvisorFixture();const oConfig=normalizeConfig(config);const aCalls=[];
	hass.callApi=async(method,path)=>{aCalls.push([method,path]);const u=new URL('https://example.test/'+path);return u.searchParams.get('filter_entity_id').split(',').map(id=>[{...hass.states[id],entity_id:id,last_updated:decodeURIComponent(u.pathname.split('/').at(-1))}]);};
	const o=new AnalysisHistory(()=>{},()=>iEnd);assert.equal(aCalls.length,0);await o.load(oConfig,hass,1);assert.equal(o.status,'ready');assert.ok(aCalls.length>=1&&aCalls.every(([m,p])=>m==='GET'&&new URL('https://example.test/'+p).searchParams.get('filter_entity_id').split(',').length<=20));
	const i=aCalls.length;await o.load(oConfig,hass,1);assert.ok(aCalls.length>i);assert.ok(o.result.history.size>0);
});
test('failed API returns error, no partial report',async()=>{
	const {config,hass}=createAdvisorFixture();hass.callApi=async()=>{throw Error('403')};const o=new AnalysisHistory(()=>{},()=>iEnd);await o.load(normalizeConfig(config),hass,1);assert.equal(o.status,'error');assert.equal(o.result,null);
});
test('cancelled analysis ignores in-flight response and stops subsequent batches',async()=>{
	const {config,hass}=createAdvisorFixture();let fnResolve;let i=0;hass.callApi=()=>{i++;return new Promise(r=>fnResolve=r)};const o=new AnalysisHistory(()=>{},()=>iEnd);const p=o.load(normalizeConfig(config),hass,7);await Promise.resolve();o.cancel();fnResolve([]);await p;assert.equal(i,1);assert.equal(o.result,null);assert.equal(o.status,'idle');
});
test('optional context failure retains complete essential history without pretending to read it',async()=>{
	const {config,hass}=createAdvisorFixture();const cfg=normalizeConfig(config);const aCalls=[];
	hass.callApi=async(method,path)=>{const u=new URL('https://example.test/'+path),ids=u.searchParams.get('filter_entity_id').split(',');aCalls.push(ids);if(ids.includes('sensor.extra_heating_power'))throw Error('optional timeout');return ids.map(id=>[{...hass.states[id],entity_id:id,last_updated:decodeURIComponent(u.pathname.split('/').at(-1))}]);};
	const o=new AnalysisHistory(()=>{},()=>iEnd);await o.load(cfg,hass,1);assert.equal(o.status,'ready');assert.ok(o.result.inventory.omitted>0);assert.equal(o.result.inventory.criticalOmitted,0);assert.ok(o.result.history.has(cfg.entities.burner));assert.ok(!o.result.history.has('sensor.extra_heating_power'));assert.ok(aCalls.at(-1).includes('sensor.extra_heating_power'));
});

test('flow works with no pump or return sensor; no fabricated thermal result',()=>{
 const o=makeAdvisorData();o.result.history.set(o.config.entities.return,[]);o.result.history.set(o.config.entities.pump_modulation,[]);const r=o.report();assert.equal(r.metrics.flow.mean,620);assert.equal(r.spread.mean,null);assert.equal(r.thermal.mean,null);assert.equal(r.metrics.pump.mean,null);
});
test('true change-duration mean and missing intervals, not average of update events',()=>{
 const o=makeAdvisorData(),id=o.config.entities.flow;o.result.end=iStart+3600000;o.point(id,.6,iStart,{unit:'m³/h'});o.point(id,.9,iStart+900000);o.point(id,'unknown',iStart+1800000);const r=o.report();assert.equal(r.metrics.flow.mean,750);assert.equal(r.metrics.flow.hours,.5);assert.equal(r.metrics.flow.min,600);assert.equal(r.metrics.flow.max,900);
});
test('observed complete burner cycles and pauses exclude boundaries and unknown gaps',()=>{
 const o=makeAdvisorData(),id=o.config.entities.burner;o.result.end=iStart+3600000;o.point(id,'off');o.point(id,'on',iStart+60000);o.point(id,'off',iStart+660000);o.point(id,'on',iStart+1200000);o.point(id,'unavailable',iStart+1800000);const r=o.report().burner;assert.equal(r.starts,2);assert.equal(r.runs.count,1);assert.equal(r.runs.mean,10);assert.equal(r.pauses.mean,9);assert.equal(r.coverage,50);
});
test('separate storage and unknown routes; no pump prerequisite',()=>{
 const o=makeAdvisorData(),id=o.config.entities.charge;o.result.end=iStart+3600000;o.point(id,'off');o.point(id,'on',iStart+900000);o.point(id,'unknown',iStart+1800000);const r=o.report();assert.equal(r.modes.heating.hours,.25);assert.equal(r.modes.storage.hours,.25);assert.equal(r.modes.unknown.hours,.5);assert.equal(r.metrics.flow.mean,620);
});
test('counter resets and gaps are not counted as consumption',()=>{
 const o=makeAdvisorData(),id=o.config.entities.gas_today;o.point(id,1);o.point(id,2,iStart+60000);o.point(id,.1,iStart+120000);o.point(id,.3,iStart+180000);o.point(id,'unknown',iStart+240000);o.point(id,5,iStart+300000);const r=o.report().gas;assert.equal(r.increase,1.2);assert.equal(r.resets,1);assert.equal(r.gap,true);
});
test('comparison uses equal windows and correct opening state at the split',()=>{
 const o=makeAdvisorData(),id=o.config.entities.flow;o.result.end=iStart+7200000;o.point(id,.6,iStart,{unit:'m³/h'});o.point(id,.9,iStart+3600000);const c=compareHistory(o.result,o.config,o.hass,iStart+3600000);assert.equal(c.before.hours,1);assert.equal(c.after.hours,1);assert.equal(c.before.metrics.flow.mean,600);assert.equal(c.after.metrics.flow.mean,900);assert.equal(compareHistory(o.result,o.config,o.hass,iStart),null);
});
test('room values and multiple emitter states remain descriptive',()=>{
 const o=makeAdvisorData(),room=o.config.circuits[0].rooms[0],id=room.emitters[0].entity;o.point(id,'heat',iStart,{actual:19,target:22,action:'heating'});const r=o.report().rooms[0];assert.equal(r.delta.mean,-3);assert.equal(r.belowHours,168);assert.equal(r.emitters[0].activeHours,168);
});
test('manual journal saves and restores user entries without a proposal or device writes',()=>{
 const o=makeAdvisorData(),map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};const key=analysisJournalKey(o.config,o.hass);const e=analysisNewEntry(iStart,'Niveau','3 K','2 K','manual');assert.ok(e);assert.equal(analysisNewEntry(iStart,'','',''),null);assert.equal(analysisWriteJournal(storage,key,[e]),true);assert.deepEqual(analysisReadJournal(storage,o.config,o.hass).entries,[e]);const oldKey=key.replace('heating-topology-analysis:v1:','heating-topology-advisor:v1:');map.delete(key);map.set(oldKey,JSON.stringify({log:[{label:'Pumpe',confirmed:iStart,from:60,to:70,unit:'%'}]}));assert.equal(analysisReadJournal(storage,o.config,o.hass).entries[0].after,'70 %');assert.ok(map.has(oldKey));
});
test('view escapes labels and shows statistics rather than proposal workflow',()=>{
 const o=makeAdvisorData();o.config.circuits[0].rooms[0].name='<img src=x onerror=alert(1)>';const r=o.report();const s=renderAnalysisPanel({status:'ready'},r,7,true,o.result.inventory,true,{journal:{available:true,entries:[]}});assert.match(s,/&lt;img/);assert.match(s,/Brennerstarts/);assert.match(s,/gespeicherter Stand/);assert.doesNotMatch(s,/<img|advisor-proposal|trial-prepare|pump-suggested/);
});

function xlsxParts(bytes){
 const b=Buffer.from(bytes),m=new Map();let i=0;
 while(b.readUInt32LE(i)===0x04034b50){const method=b.readUInt16LE(i+8),n=b.readUInt32LE(i+18),len=b.readUInt16LE(i+26),extra=b.readUInt16LE(i+28),name=b.toString('utf8',i+30,i+30+len),start=i+30+len+extra;const raw=b.subarray(start,start+n);m.set(name,(method===8?inflateRawSync(raw):raw).toString('utf8'));i=start+n;}
 return m;
}
test('Excel preserves typed measurements, unknown states and safe literal text with both ZIP methods',async()=>{
 const o=makeAdvisorData();o.result.history.set('sensor.test',[{time:iStart,state:'=1+1<&',unit:'',synthetic:true},{time:iStart+1000,state:'-2.5',unit:'°C',actual:0,target:21}]);
 for(const compress of [true,false]){
  const file=await analysisXlsx(o.result,o.report(),{version:'test',compress,journal:[{time:iStart,label:'=evil',before:'a',after:'b',note:'<test>'}]});
  const m=xlsxParts(await file.arrayBuffer());assert.match(m.get('xl/workbook.xml'),/name="Anzeige".*name="Daten"/);
  const raw=m.get('xl/worksheets/sheet2.xml'),summary=m.get('xl/worksheets/sheet1.xml');
  assert.match(raw,/=1\+1&lt;&amp;/);assert.match(raw,/<v>-2.5<\/v>/);assert.match(raw,/<v>0<\/v>/);assert.match(summary,/=evil/);assert.doesNotMatch(raw+summary,/<f[ >]/);assert.match(raw,/autoFilter/);assert.match(summary,/Brennerstarts/);assert.match(summary,/<drawing r:id="rId1"/);assert.ok(m.has('xl/charts/chart1.xml'));assert.match(m.get('xl/charts/chart1.xml'),/scatterChart/);
 }
});
test('Excel rejects mismatched report periods',()=>{
 const o=makeAdvisorData(),r=o.report();assert.throws(()=>analysisXlsx(o.result,{...r,end:r.end+1}),/passende Analyse/);
});

test('new failed or cancelled load preserves the previous complete snapshot',async()=>{
 const {config,hass}=createAdvisorFixture();const cfg=normalizeConfig(config);const old=makeAdvisorData().result;const o=new AnalysisHistory(()=>{},()=>iEnd);o.result=old;o.status='ready';hass.callApi=async()=>{throw Error('403')};await o.load(cfg,hass,1);assert.equal(o.result,old);assert.equal(o.status,'error');
 let release;hass.callApi=()=>new Promise(r=>release=r);const p=o.load(cfg,hass,1);await Promise.resolve();o.cancel();release([]);await p;assert.equal(o.result,old);assert.equal(o.status,'ready');
});

test('export traces contain true thermostat changes, binary edges, source-specific units and gaps',()=>{
 const o=makeAdvisorData();o.result.end=iStart+3600000;
 const room=o.config.circuits[0].rooms[0],id=room.emitters[0].entity,burner=o.config.entities.burner;
 o.point(id,'heat',iStart,{actual:19,target:21});o.point(id,'heat',iStart+30000,{actual:19.2,target:22});o.point(id,'unavailable',iStart+60000);o.point(id,'heat',iStart+120000,{actual:20,target:22});
 o.point(burner,'off');o.point(burner,'on',iStart+1000);o.point(burner,'off',iStart+2000);
 const power='sensor.explicit_w';o.config.entities.electricity_power=power;o.point(power,.075,iStart,{unit:'kW'});o.point(power,50,iStart+1800000,{unit:'W'});o.point(power,5,iStart+2700000,{unit:'kWh'});
 const v=analysisVisualSeries(o.result,o.report(),{config:o.config});const r=v.groups.find(g=>g.title.endsWith(' · '+room.name));
 assert.ok(r.exact);assert.ok(r.times.includes(iStart+30000));assert.ok(r.series.some(s=>s.label==='Soll'&&s.values.includes(22)));assert.ok(r.series.every(s=>s.values.includes(null)));
 const b=v.groups.find(g=>g.title.startsWith('Brenner ·'));assert.ok(b.times.includes(iStart+1000));assert.ok(b.series[0].values.includes(1));assert.ok(b.series[0].values.includes(0));
 const p=v.groups.find(g=>g.title==='Elektrische Leistung · Sensor');assert.ok(p.series[0].values.includes(75));assert.ok(p.series[0].values.includes(50));assert.ok(p.series[0].values.includes(null));
 assert.ok(v.groups.some(g=>g.secondaryAxis==='l/h'&&g.series.some(s=>s.secondary)));
});
test('hourly energy-derived watts use whole valid windows and omit resets, gaps and mixed units',()=>{
 const h=3600000,points=[{time:iStart,state:'1',unit:'kWh'},{time:iStart+h,state:'1.1',unit:'kWh'},{time:iStart+1.5*h,state:'0',unit:'kWh'},{time:iStart+2*h,state:'.2',unit:'kWh'},{time:iStart+2.5*h,state:'unknown',unit:'kWh'},{time:iStart+3*h,state:'.3',unit:'kWh'},{time:iStart+4*h,state:'.38',unit:'kWh'},{time:iStart+4.5*h,state:'400',unit:'Wh'},{time:iStart+5*h,state:'450',unit:'Wh'}];
 const r=visualHourlyPower(points,iStart,iStart+5.5*h);assert.deepEqual(r.values,[100,100,null,null,null,null,80,80,null,null]);
});
test('unmapped context power is not treated as appliance input and old cache key remains usable',()=>{
 const o=makeAdvisorData(),v=analysisVisualSeries(o.result,o.report(),{config:o.config});assert.equal(v.hasPower,false);assert.ok(!v.groups.some(g=>g.series.some(s=>s.id==='sensor.extra_heating_power')));
 const previous=structuredClone(o.config);delete previous.entities.electricity_power;delete previous.fuel_type;delete previous.language;assert.equal(analysisCacheKey(o.config,o.hass),JSON.stringify([1,o.hass?.user?.id||'local',previous]));
});
test('detailed workbook contains native dual-axis and paired room charts with visible data references',async()=>{
 const o=makeAdvisorData(),r=o.report(),m=xlsxParts(await (await analysisXlsx(o.result,r,{config:o.config})).arrayBuffer());
 assert.match(m.get('xl/workbook.xml'),/name="Anzeige".*name="Diagramme".*name="Daten"/);
 assert.match(m.get('xl/worksheets/sheet3.xml'),/Zeitverläufe/);assert.match(m.get('xl/worksheets/sheet3.xml'),/Keine gültige Momentanleistung/);
 const charts=[...m].filter(([p])=>/^xl\/charts\/chart\d+\.xml$/.test(p)).map(([,v])=>v);
 assert.ok(charts.some(c=>(c.match(/<c:scatterChart>/g)||[]).length===2&&c.includes('val="40"')));assert.ok(charts.some(c=>c.includes('<c:v>Ist</c:v>')&&c.includes('<c:v>Soll</c:v>')&&c.includes('Diagramme')));
});

test('optional power mapping does not fork the existing change journal',()=>{
 const o=makeAdvisorData();const before=analysisJournalKey(o.config,o.hass);o.config.entities.electricity_power='sensor.heating_power';assert.equal(analysisJournalKey(o.config,o.hass),before);
});

// v0.4.0: the fuel changes labels, not the underlying measurements or units.
import { fuelLabels } from '../src/configuration/fuel.js';
import { renderEditor } from '../src/editor/view.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { renderTopology } from '../src/topology/render.js';

test('legacy gas configuration and invalid types retain the configured appliance name and sensor',()=>{
 const o=makeAdvisorData(),legacy=structuredClone(o.config);delete legacy.fuel_type;
 legacy.boiler_name='Custom appliance';
 for(const v of [undefined,'unknown','heat_pump','__proto__']){
  const cfg=normalizeConfig({...legacy,fuel_type:v});assert.equal(cfg.fuel_type,'gas');assert.equal(cfg.boiler_name,legacy.boiler_name);assert.equal(cfg.entities.gas_today,legacy.entities.gas_today);
 }
 assert.equal(analysisCacheKey(legacy,o.hass),analysisCacheKey(normalizeConfig(legacy),o.hass));
 assert.notEqual(analysisCacheKey(legacy,o.hass),analysisCacheKey(normalizeConfig({...legacy,fuel_type:'oil'}),o.hass));
});
for(const [type,unit] of [['gas','kWh'],['oil','l'],['pellets','kg'],['wood','kg'],['other','MWh']]){
 test(`${type}: consistent editor, topology, analysis and workbook labels with original unit`,async()=>{
  const o=makeAdvisorData(),label=fuelLabels(type),id=o.config.entities.gas_today;
  o.config.fuel_type=type;o.config.boiler_name='Custom '+type;
  o.result.end=iStart+3600000;o.point(id,1,iStart,{unit});o.point(id,2.25,iStart+1800000,{unit});
  o.hass.states[id]={state:'2.25',attributes:{unit_of_measurement:unit}};
  const cfg=normalizeConfig(o.config),report=o.report();
  assert.equal(report.gas.increase,1.25);assert.equal(report.gas.unit,unit);assert.equal(report.fuelType,type);
  const editor=renderEditor(cfg,['general'],[]);assert.ok(editor.includes(label.consumption+' heute'));assert.ok(editor.includes('data-path="fuel_type"'));assert.ok(editor.includes('Custom '+type));
  const data=deriveProcessData(cfg,o.hass);assert.equal(data.gas.unit,unit);assert.equal(data.gas.value,2.25);
  const svg=renderTopology(cfg,data);assert.ok(svg.includes(label.short+' heute'));assert.ok(svg.includes('Custom '+type));
  const panel=renderAnalysisPanel({status:'ready'},report,1,true,o.result.inventory,false,{journal:{available:true,entries:[]}});
  assert.ok(panel.includes(label.short+' · Zählerzunahme'));assert.ok(panel.includes(label.starts));
  if(type!=='gas')assert.ok(!panel.includes('Gas · Zählerzunahme'));
  const group=analysisVisualSeries(o.result,report,{config:cfg}).groups.find(g=>g.title===label.short+' · Tageszähler');assert.ok(group);assert.equal(group.section,'energy');assert.equal(group.axis,unit);assert.ok(group.series[0].values.includes(2.25));
  const m=xlsxParts(await (await analysisXlsx(o.result,report,{config:cfg})).arrayBuffer());
  assert.ok(m.get('xl/worksheets/sheet1.xml').includes(label.short+' · Zählerzunahme'));assert.ok(m.get('xl/worksheets/sheet1.xml').includes('Custom '+type));
  assert.ok([...m].some(([p,v])=>p.startsWith('xl/charts/chart')&&v.includes(label.short+' · Tageszähler')));
  cfg.entities.burner_modulation='';const plain=renderTopology(cfg,deriveProcessData(cfg,o.hass));assert.ok(plain.includes('boiler-modulation" text-anchor="middle">EIN')||plain.includes('boiler-modulation" text-anchor="middle">AUS'));
 });
}

// v0.5.0: localization is presentation-only; the same snapshot works in both languages.
import { htWithLanguage, htResolveLanguage, htLanguage, HT_LANGUAGES, htText } from '../src/localization/i18n.js';
test('locale is scoped and cache key is unchanged by language selection',()=>{
 const o=makeAdvisorData();const key=analysisCacheKey(o.config,o.hass);
 assert.equal(htResolveLanguage({language:'auto'},{locale:{language:'en-US'}}),'en');
 assert.equal(htResolveLanguage({language:'auto'},{language:'de-DE'}),'de');
 assert.equal(htResolveLanguage({language:'auto'},{language:'fr'}),'fr');
 assert.equal(htResolveLanguage({language:'de'},{language:'en'}),'de');
 assert.equal(normalizeConfig({...o.config,language:'bad'}).language,'auto');
 assert.equal(analysisCacheKey({...o.config,language:'en'},o.hass),key);
 assert.equal(analysisCacheKey({...o.config,language:'de'},o.hass),key);
 assert.equal(htWithLanguage('en',()=>fuelLabels('oil').consumption),'Oil consumption');
 assert.equal(htLanguage(),'de');assert.equal(fuelLabels('oil').consumption,'Ölverbrauch');
 assert.throws(()=>htWithLanguage('en',()=>{throw Error('test')}));assert.equal(htLanguage(),'de');
});
test('unnamed heat generator is translated in each workbook even after a language switch', async () =>
{
 const o=makeAdvisorData();o.config.boiler_name='';
 const r=o.report();assert.equal(r.boilerName,'');
 for (const [language] of HT_LANGUAGES)
 {
  const workbook=await analysisXlsx(o.result,r,{config:o.config,language,compress:false});
  const xml=xlsxParts(await workbook.arrayBuffer()).get('xl/worksheets/sheet1.xml');
  const name=htWithLanguage(language,()=>htText('Wärmeerzeuger'));
  assert.ok(xml.includes(`<c r="D2" t="inlineStr"><is><t xml:space="preserve">${name}</t></is></c>`),`${language}: generator value not localized: ${name}`);
  assert.ok(!xml.includes('Vitodens 300'),`${language}: legacy boiler name leaked`);
 }
 assert.equal(o.config.boiler_name,'');
});

test('English plots and workbook preserve snapshot data, configured names and valid chart references',async()=>{
 const o=makeAdvisorData();o.config.circuits[0].rooms[0].name='Wohnzimmer';o.config.boiler_name='Vitodens 300';const r=o.report();
 const de=analysisVisualSeries(o.result,r,{config:o.config});
 const en=htWithLanguage('en',()=>analysisVisualSeries(o.result,r,{config:o.config}));
 assert.deepEqual(de.groups.map(g=>g.series.map(s=>s.values)),en.groups.map(g=>g.series.map(s=>s.values)));
 assert.ok(en.groups.some(g=>g.title==='Hot water · temperatures'&&g.section==='storage'));
 assert.ok(en.groups.some(g=>g.title.includes('Wohnzimmer')&&g.series.some(s=>s.label==='Actual')&&g.series.some(s=>s.label==='Target')));
 const a=await Promise.all(['en','de'].map(language=>analysisXlsx(o.result,r,{config:o.config,language,compress:false})));
 const [m,d]=await Promise.all(a.map(async b=>xlsxParts(await b.arrayBuffer())));
 assert.match(m.get('xl/workbook.xml'),/name="Summary".*name="Charts".*name="Data"/);
 assert.match(d.get('xl/workbook.xml'),/name="Anzeige".*name="Diagramme".*name="Daten"/);
 assert.match(m.get('xl/worksheets/sheet1.xml'),/Vitodens 300/);
 assert.match(m.get('xl/worksheets/sheet1.xml'),/Burner starts/);
 assert.match(m.get('xl/worksheets/sheet3.xml'),/Wohnzimmer/);
 assert.match(m.get('xl/worksheets/sheet2.xml'),/State \(original\)/);
 const raw=m.get('xl/worksheets/sheet2.xml').split('</row>').slice(1).join('</row>');
 assert.equal(raw,d.get('xl/worksheets/sheet2.xml').split('</row>').slice(1).join('</row>'));
 const charts=[...m].filter(([p])=>/^xl\/charts\/chart\d+\.xml$/.test(p)).map(([,v])=>v);
 assert.ok(charts.some(c=>c.includes('<c:v>Actual</c:v>')&&c.includes('<c:v>Target</c:v>')&&c.includes('Charts')));
 assert.ok(charts.every(c=>!c.includes('&apos;Anzeige&apos;')&&!c.includes('Diagramme')));
 assert.ok(charts.some(c=>c.includes('Summary')));
});

for (const [language, , locale] of HT_LANGUAGES)
{
 test(`Localized workbook and cached raw data: ${language}`, async()=>{
  const o=makeAdvisorData();o.config.boiler_name='Vitodens 300';const r=o.report();
  assert.equal(htResolveLanguage({language:'auto'},{language:locale}),language);
  assert.equal(analysisCacheKey({...o.config,language},o.hass),analysisCacheKey(o.config,o.hass));
  const a=await analysisXlsx(o.result,r,{config:o.config,language,compress:false});
  const b=await analysisXlsx(o.result,r,{config:o.config,language:'de',compress:false});
  const m=xlsxParts(await a.arrayBuffer()),d=xlsxParts(await b.arrayBuffer());
  const names=[...m.get('xl/workbook.xml').matchAll(/<sheet name="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(names.length,3);assert.equal(new Set(names).size,3);
  assert.deepEqual(names.slice(0,2),htWithLanguage(language,()=>[htText('Anzeige'),htText('Diagramme')]));
  assert.ok(names.every(s=>s.length<=31&&!/[\\/\[\]:*?]/.test(s)));
  assert.match(m.get('xl/worksheets/sheet1.xml'),/Vitodens 300/);
  assert.equal(m.get('xl/worksheets/sheet2.xml').split('</row>').slice(1).join('</row>'),d.get('xl/worksheets/sheet2.xml').split('</row>').slice(1).join('</row>'));
  const charts=[...m].filter(([p])=>/^xl\/charts\/chart\d+\.xml$/.test(p)).map(([,v])=>v);
  assert.ok(charts.length>0);
  for(const c of charts) for(const f of c.matchAll(/<c:f>(.*?)<\/c:f>/g)) assert.ok(names.slice(0,2).some(s=>f[1].startsWith(`'${s}'!`)),f[1]);
  assert.deepEqual(htWithLanguage(language,()=>analysisVisualSeries(o.result,r,{config:o.config})).groups.map(g=>g.series.map(s=>s.values)),analysisVisualSeries(o.result,r,{config:o.config}).groups.map(g=>g.series.map(s=>s.values)));
 });
}
