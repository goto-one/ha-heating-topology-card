import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdvisorFixture } from './advisor-fixture.mjs';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { ADVISOR_DAY, ADVISOR_LIMIT, advisorInventory, advisorHistoryPath, advisorAppendHistory, advisorAt, AdvisorHistory } from '../src/advisor/history.js';
import { analyzeAdvisor } from '../src/advisor/analysis.js';
import { renderAdvisorPanel } from '../src/advisor/view.js';

const iEnd = Date.parse('2026-12-25T10:00:00Z');
const iStart = iEnd - 7 * ADVISOR_DAY;
function makeAdvisorData()
{
	const { config: oInput, hass } = createAdvisorFixture();
	const config = normalizeConfig(oInput);
	const inventory = advisorInventory(config, hass);
	const history = new Map(inventory.entries.map(o => [o.id, []]));
	for (const o of inventory.entries)
	{
		const oState = hass.states[o.id];
		if (oState) advisorAppendHistory(history, [[{ ...oState, entity_id: o.id, last_updated: new Date(iStart).toISOString() }]], [o.id], iStart, iEnd);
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
	return { config, hass, result, point, report: () => analyzeAdvisor(result, config, hass) };
}

test('advisor default visible but discovery can be disabled; normalize manual IDs', () => {
	const { config, hass } = createAdvisorFixture();
	const o = normalizeConfig({ ...config, advisor_discovery:false, show_advisor:false, advisor_extra_entities:['sensor.unrelated_download_speed','sensor.unrelated_download_speed','invalid'] });
	assert.equal(o.show_advisor,false); assert.equal(o.advisor_extra_entities,'sensor.unrelated_download_speed');
	const a = advisorInventory(o,hass).entries;
	assert.ok(a.some(o => o.id==='sensor.unrelated_download_speed' && o.configured));
	assert.ok(!a.some(o => o.id==='binary_sensor.demo_window'));
});
test('inventory discovers relevant extra entities without mapping unrelated sensors', () => {
	const { config, hass } = createAdvisorFixture();
	const a = advisorInventory(normalizeConfig(config),hass).entries;
	assert.ok(a.some(o=>o.id==='binary_sensor.demo_window'&&o.roles.includes('window')));
	assert.ok(a.some(o=>o.id==='sensor.demo_solar'&&o.roles.includes('solar')));
	assert.ok(a.some(o=>o.id==='sensor.extra_heating_power'&&!o.configured));
	assert.ok(!a.some(o=>o.id==='sensor.unrelated_download_speed'));
	assert.equal(new Set(a.map(o=>o.id)).size,a.length);
});
test('inventory limit prioritizes explicit assignments and reports omitted IDs', () => {
	const { config,hass }=createAdvisorFixture();
	for(let i=0;i<ADVISOR_LIMIT+10;i++) hass.states[`sensor.temperature_${i}`]={state:'20',attributes:{device_class:'temperature'}};
	const o=advisorInventory(normalizeConfig(config),hass);
	assert.equal(o.entries.length,ADVISOR_LIMIT);assert.ok(o.omitted>0);assert.ok(o.entries.some(o=>o.id===config.entities.burner&&o.configured));
});
test('history path uses bounded filtered full state payload', () => {
	const s=advisorHistoryPath(['climate.one','sensor.two'],iStart,iStart+ADVISOR_DAY);
	assert.match(s,/^history\/period\//);assert.match(s,/filter_entity_id=climate.one%2Csensor.two/);assert.match(s,/end_time=/);assert.doesNotMatch(s,/minimal_response|no_attributes/);
});
test('history parser retains historical climate attributes and rejects unrequested rows', () => {
	const o=new Map([['climate.one',[]]]);
	assert.equal(advisorAppendHistory(o,[[{entity_id:'climate.one',state:'heat',last_updated:new Date(iStart).toISOString(),attributes:{current_temperature:20,temperature:21,hvac_action:'heating'}},{entity_id:'sensor.other',state:'1',last_updated:new Date(iStart).toISOString()}]],['climate.one'],iStart,iEnd),1);
	const p=advisorAt(o.get('climate.one'),iStart);assert.equal(p.actual,20);assert.equal(p.target,21);assert.equal(p.action,'heating');assert.equal(o.size,1);
});
test('missing chunk and unavailable state do not inherit numeric data',()=>{
	const o=new Map([['sensor.one',[]]]);
	advisorAppendHistory(o,[[{entity_id:'sensor.one',state:'7',last_updated:new Date(iStart).toISOString()}]],['sensor.one'],iStart,iStart+ADVISOR_DAY);
	advisorAppendHistory(o,[],['sensor.one'],iStart+ADVISOR_DAY,iEnd);
	assert.equal(advisorAt(o.get('sensor.one'),iStart+ADVISOR_DAY).state,'unknown');
});
test('stable broadly warm independent reference rooms permit one bounded level test step',()=>{
	const o=makeAdvisorData();const r=o.report();
	assert.equal(r.curves[0].kind,'proposal');assert.equal(r.curves[0].current,3);assert.equal(r.curves[0].candidate,2);assert.equal(r.curves[0].eligible,6);
	assert.equal(r.hydraulic.flow,.62);assert.equal(r.hydraulic.pump,45);assert.equal(r.hydraulic.delta,8.1);assert.equal(r.hydraulic.power,5.84);
	assert.match(r.hydraulic.reason,/Keine konkrete Drehzahl/);
});
test('missing actual return still shows hydraulics without invented thermal power',()=>{
	const o=makeAdvisorData();o.result.history.set(o.config.entities.return,[]);const r=o.report();assert.equal(r.hydraulic.flow,.62);assert.equal(r.hydraulic.delta,null);assert.equal(r.hydraulic.power,null);
});
test('storage operation excluded from pump and curve analysis',()=>{
	const o=makeAdvisorData();o.point(o.config.entities.charge,'on');const r=o.report();assert.equal(r.storage,168);assert.equal(r.hydraulic.hours,0);assert.equal(r.curves[0].kind,'insufficient');
});
test('unknown charge does not masquerade as room heating',()=>{
	const o=makeAdvisorData();o.result.history.set(o.config.entities.charge,[]);const r=o.report();assert.equal(r.unknown,168);assert.equal(r.hydraulic.flow,null);assert.equal(r.curves[0].kind,'insufficient');
});
test('open window or strong irradiance excludes affected time slots',()=>{
	const o=makeAdvisorData();o.point('binary_sensor.demo_window','on');let r=o.report();assert.equal(r.windows,168);assert.equal(r.curves[0].kind,'insufficient');
	o.point('binary_sensor.demo_window','off');o.point('sensor.demo_solar',300,iStart,{unit:'W/m²'});r=o.report();assert.equal(r.solar,168);assert.equal(r.curves[0].kind,'insufficient');
});
test('unknown heating permission or missing outdoor temperature prevents proposal',()=>{
	const o=makeAdvisorData();o.result.history.set(o.config.entities.heating_enabled,[]);assert.equal(o.report().curves[0].kind,'insufficient');
});
test('mixed room deviations suggest distribution check rather than global curve adjustment',()=>{
	const o=makeAdvisorData();const sId=o.config.circuits[0].rooms[0].emitters[0].entity;
	o.point(sId,'heat',iStart,{actual:19,target:22});assert.equal(o.report().curves[0].kind,'distribution');assert.equal(o.report().curves[0].candidate,null);
});
test('current curve parameter change or unsupported bounds blocks numerical advice',()=>{
	const o=makeAdvisorData();o.hass.states['number.demo_level'].state='2';assert.notEqual(o.report().curves[0].kind,'proposal');
	o.hass.states['number.demo_level'].state='3';o.hass.states['number.demo_level'].attributes.step=2;assert.notEqual(o.report().curves[0].kind,'proposal');
});
test('historical level change even if reverted blocks a proposal',()=>{
	const o=makeAdvisorData();o.point('number.demo_level',2,iStart+ADVISOR_DAY);o.point('number.demo_level',3,iStart+ADVISOR_DAY+60000);assert.notEqual(o.report().curves[0].kind,'proposal');
});
test('24 hour history insufficient for recommendation',()=>{
	const o=makeAdvisorData();o.result.start=iEnd-ADVISOR_DAY;assert.equal(o.report().curves[0].kind,'insufficient');
});
test('duplicated actual sensors do not count as independent rooms',()=>{
	const o=makeAdvisorData();o.config.circuits[0].rooms[1].emitters[0].entity=o.config.circuits[0].rooms[0].emitters[0].entity;assert.equal(o.report().curves[0].kind,'insufficient');
});
test('truncated entity inventory blocks exact advice',()=>{
	const o=makeAdvisorData();o.result.inventory.omitted=1;assert.equal(o.report().curves[0].kind,'insufficient');
});
test('burner metrics count observed transitions and only complete cycles',()=>{
	const o=makeAdvisorData();const sId=o.config.entities.burner;o.point(sId,'off');o.point(sId,'on',iStart+60000);o.point(sId,'off',iStart+660000);o.point(sId,'on',iStart+1200000);o.point(sId,'unavailable',iStart+1800000);const r=o.report().burner;assert.equal(r.starts,2);assert.equal(r.cycles,1);assert.equal(r.cycleMinutes,10);assert.ok(r.coverage<100);
});
test('counter ignores reset drops and unknown intervals',()=>{
	const o=makeAdvisorData();const s=o.config.entities.gas_today;o.point(s,1);o.point(s,2,iStart+60000);o.point(s,.1,iStart+120000);o.point(s,.3,iStart+180000);o.point(s,'unknown',iStart+240000);o.point(s,5,iStart+300000);const r=o.report().gas;assert.equal(r.increase,1.2);assert.equal(r.resets,1);
});
test('history class batches on demand, caches results, and only calls GET',async()=>{
	const {config,hass}=createAdvisorFixture();const oConfig=normalizeConfig(config);const aCalls=[];
	hass.callApi=async(method,path)=>{aCalls.push([method,path]);const u=new URL('https://example.test/'+path);return u.searchParams.get('filter_entity_id').split(',').map(id=>[{...hass.states[id],entity_id:id,last_updated:decodeURIComponent(u.pathname.split('/').at(-1))}]);};
	const o=new AdvisorHistory(()=>{},()=>iEnd);assert.equal(aCalls.length,0);await o.load(oConfig,hass,1);assert.equal(o.status,'ready');assert.ok(aCalls.length>=1&&aCalls.every(([m,p])=>m==='GET'&&new URL('https://example.test/'+p).searchParams.get('filter_entity_id').split(',').length<=20));
	const i=aCalls.length;await o.load(oConfig,hass,1);assert.equal(aCalls.length,i);assert.ok(o.result.history.size>0);
});
test('failed API returns error, no partial recommendations',async()=>{
	const {config,hass}=createAdvisorFixture();hass.callApi=async()=>{throw Error('403')};const o=new AdvisorHistory(()=>{},()=>iEnd);await o.load(normalizeConfig(config),hass,1);assert.equal(o.status,'error');assert.equal(o.result,null);
});
test('cancelled analysis ignores in-flight response and stops subsequent batches',async()=>{
	const {config,hass}=createAdvisorFixture();let fnResolve;let i=0;hass.callApi=()=>{i++;return new Promise(r=>fnResolve=r)};const o=new AdvisorHistory(()=>{},()=>iEnd);const p=o.load(normalizeConfig(config),hass,7);await Promise.resolve();o.cancel();fnResolve([]);await p;assert.equal(i,1);assert.equal(o.result,null);assert.equal(o.status,'idle');
});
test('view escapes untrusted historical labels and stale proposals do not display a candidate',()=>{
	const o=makeAdvisorData();o.config.circuits[0].rooms[0].name='<img src=x onerror=alert(1)>';const r=o.report();const s=renderAdvisorPanel({status:'ready',result:o.result},r,7,true,o.result.inventory,true);assert.match(s,/&lt;img/);assert.doesNotMatch(s,/<img|class="advisor-proposal"/);assert.match(s,/nicht mehr aktuell/);
});
