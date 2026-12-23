import test from 'node:test';
import assert from 'node:assert/strict';
import { readParameter, parameterChange } from '../src/controls/parameters.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { buildLayout } from '../src/topology/layout.js';
import { renderTopology } from '../src/topology/render.js';

// A fake HA API: no request is sent to an actual heating system.
const fnHass = (sId = 'number.slope', vState = '0.7', oAttributes = { min: .2, max: 3.5, step: .1 }) => ({
	states: { [sId]: { state: vState, attributes: oAttributes } },
	services: { number: { set_value: {} }, input_number: { set_value: {} }, climate: { set_temperature: {} }, water_heater: { set_temperature: {} } },
	callService() { throw new Error('Pure read/model test must never write'); },
});
test('read only by default and strict opt-in', () => {
	assert.equal(normalizeConfig({}).allow_controls, false);
	assert.equal(normalizeConfig({allow_controls: 'true'}).allow_controls, false);
	assert.equal(readParameter(fnHass(), 'number.slope').write, null);
});
test('number step follows entity metadata and rounding', () => {
	const oValue = readParameter(fnHass(), 'number.slope', '', 'number', true);
	assert.deepEqual(parameterChange(oValue, 1), { domain: 'number', service: 'set_value', data: { entity_id: 'number.slope', value: .8 }, value: .8 });
	assert.equal(parameterChange(oValue, -1).value, .6);
});
test('negative level and off-grid rounding in intended direction', () => {
	const oValue = readParameter(fnHass('input_number.level', '-2.2', {min:-10,max:10,step:1}), 'input_number.level', 'K', 'number', true);
	assert.equal(parameterChange(oValue, 1).value, -2);
	assert.equal(parameterChange(oValue, -1).value, -3);
});
test('limits and unavailable values never write', () => {
	for (const [sValue, iDirection] of [['0.2',-1], ['3.5',1], ['unknown',1], ['unavailable',-1], ['4',-1]]) assert.equal(parameterChange(readParameter(fnHass('number.slope',sValue), 'number.slope','','number',true),iDirection),null);
});
test('invalid metadata or no service prevents writes', () => {
	for (const oAttributes of [{min:0,max:10}, {min:0,max:10,step:0}, {min:10,max:0,step:1}, {min:null,max:10,step:1}]) assert.equal(readParameter(fnHass('number.slope','0.7',oAttributes),'number.slope','','number',true).write,null);
	const oHass = fnHass(); delete oHass.services.number; assert.equal(readParameter(oHass,'number.slope','','number',true).write,null);
});
test('read-only sensor never acquires a service', () => {
	const oValue = readParameter(fnHass('sensor.slope','0.7'),'sensor.slope','','number',true);
	assert.equal(oValue.value,.7); assert.equal(oValue.write,null);
});
test('single climate target supported, not mode or dual target', () => {
	const oAttrs = {temperature:20,min_temp:5,max_temp:30,target_temp_step:.5,supported_features:1};
	const oHass = fnHass('climate.heating','heat',oAttrs);
	const oValue = readParameter(oHass,'climate.heating','°C','room',true);
	assert.deepEqual(parameterChange(oValue,1).data,{entity_id:'climate.heating',temperature:20.5});
	oHass.states['climate.heating'].state='heat_cool'; assert.equal(readParameter(oHass,'climate.heating','°C','room',true).write,null);
	assert.equal(readParameter(oHass,'climate.heating','','number',true).write,null);
});
test('water heater target with complete metadata', () => {
	const oHass = fnHass('water_heater.dhw','eco',{temperature:48,min_temp:40,max_temp:60,target_temp_step:1,supported_features:1});
	const oValue = readParameter(oHass,'water_heater.dhw','°C','storage',true);
	assert.equal(parameterChange(oValue,-1).value,47);
	delete oHass.states['water_heater.dhw'].attributes.target_temp_step;
	assert.equal(readParameter(oHass,'water_heater.dhw','°C','storage',true).write,null);
});
test('pending requests disallow duplicate commands', () => {
	const oValue = readParameter(fnHass(),'number.slope','','number',true); oValue.pending=true;
	assert.equal(parameterChange(oValue,1),null);
});
test('configured settings enlarge only their circuit and preserve live geometry', () => {
	const oConfig=normalizeConfig({circuits:[{room_target_entity:'number.room',rooms:[]} ,{rooms:[]}]});
	const oData=deriveProcessData(oConfig,fnHass('number.room','20',{min:5,max:30,step:.5}));
	const oLayout=buildLayout(oConfig.circuits);
	assert.deepEqual(oLayout,buildLayout(oData.circuits));
	assert.equal(oLayout.circuits[0].parameters,true);
	assert.equal(oLayout.circuits[1].parameters,false);
});

test('first circuit settings do not expand room section; later circuits reserve their own panel', () => {
	const oConfig=normalizeConfig({circuits:[{room_target_entity:'number.room'}, {room_target_entity:'number.room2'}]});
	const oLayout=buildLayout(oConfig.circuits);
	assert.equal(oLayout.circuits[0].rows[0].rooms[0].y-oLayout.circuits[0].top,46);
	assert.ok(oLayout.circuits[1].rows[0].rooms[0].y-oLayout.circuits[1].top>=242);
	const sSvg=renderTopology(oConfig,deriveProcessData(oConfig,fnHass('number.room','20',{min:5,max:30,step:.5})));
	assert.equal((sSvg.match(/class="circuit-parameters"/g)||[]).length,2);
	assert.ok(sSvg.includes('data-setting="0.room"') && sSvg.includes('data-setting="1.room"'));
});
