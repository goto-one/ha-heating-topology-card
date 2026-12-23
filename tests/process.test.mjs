import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig, createCircuit, createRoom } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { parseBinary, readMeasurement, flowLitresPerHour } from '../src/process-data/entities.js';
import { readThermostat } from '../src/process-data/thermostat.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { buildLayout } from '../src/topology/layout.js';
import { renderTopology } from '../src/topology/render.js';
import { escapeHtml, finiteNumber } from '../src/core/helpers.js';
import { flowDuration, pumpDuration } from '../src/animation/flow.js';
import { setConfigValue } from '../src/editor/fields.js';

const fnFixture = (sBurner = 'on', sPump = 'on', sCharge = 'off', sFlow = '620', sFlowUnit = 'l/h') =>
{
	const oConfig = createDefaultConfig();
	Object.assign(oConfig.entities, { burner: 'binary_sensor.burner', pump: 'binary_sensor.pump', charge: 'binary_sensor.charge', flow: 'sensor.flow' });
	const oHass = { states: { 'binary_sensor.burner': { state: sBurner }, 'binary_sensor.pump': { state: sPump }, 'binary_sensor.charge': { state: sCharge }, 'sensor.flow': { state: sFlow, attributes: { unit_of_measurement: sFlowUnit } } } };
	return { oConfig, oHass, oData: deriveProcessData(oConfig, oHass) };
};

for (const [sState, vExpected] of [['on', true], ['In Betrieb', true], ['EIN', true], ['off', false], ['Nicht in Betrieb', false], ['unavailable', null], ['unknown', null], ['garbage', null], ['', null]])
{
	test(`binary ${JSON.stringify(sState)}`, () => assert.equal(parseBinary(sState), vExpected));
}
test('custom states', () => { assert.equal(parseBinary('laden', 'laden', 'bereit'), true); assert.equal(parseBinary('bereit', 'laden', 'bereit'), false); assert.equal(parseBinary('unknown', 'unknown'), null); assert.equal(parseBinary('same', 'same', 'same'), null); });
for (const [dValue, sUnit, dExpected] of [[620, 'l/h', 620], [10, 'L/min', 600], [.62, 'm³/h', 620], [null, 'l/h', null], [1, 'W', null], [-1, 'l/h', null]])
{
	test(`flow ${dValue} ${sUnit}`, () => assert.equal(flowLitresPerHour({ value: dValue, unit: sUnit }), dExpected));
}
test('missing values not zero', () => { for (const vValue of ['', ' ', null, undefined, 'unknown', false, Infinity]) assert.equal(finiteNumber(vValue), null); assert.equal(finiteNumber('0'), 0); assert.equal(readMeasurement({}, 'sensor.x').value, null); });
test('preset six rooms eight surfaces', () => { const oConfig = createDefaultConfig(); assert.equal(oConfig.circuits[0].rooms.length, 6); assert.equal(oConfig.circuits[0].rooms.reduce((iTotal, oRoom) => iTotal + oRoom.emitters.length, 0), 8); });
test('normalization immutable and preserves empty lists', () => { const oInput = { circuits: [{ rooms: [{ emitters: [] }] }] }; const sBefore = JSON.stringify(oInput); const oOutput = normalizeConfig(oInput); assert.equal(JSON.stringify(oInput), sBefore); assert.equal(oOutput.circuits[0].rooms[0].emitters.length, 0); assert.equal(normalizeConfig({ circuits: [] }).circuits.length, 0); });
test('layout handles additional circuit and multiple emitters', () => { const oConfig = createDefaultConfig(); oConfig.circuits.push(createCircuit('Kreis 2', [createRoom('Test', true)])); const oLayout = buildLayout(oConfig.circuits); assert.equal(oLayout.circuits.length, 2); assert.equal(oLayout.circuits[0].rows.length, 2); assert.equal(oLayout.circuits[1].rows[0].rooms[0].emitters.length, 2); assert.ok(oLayout.circuits[1].top > oLayout.circuits[0].bottom); });
test('limits fail explicitly', () => assert.throws(() => normalizeConfig({ circuits: Array(9).fill({}) }), /Maximal/));
for (const [sName, aInput, sRoute, bFlow, bPump, bBurner] of [
	['heating', ['on','on','off','620'], 'heating', true, true, true],
	['pump afterrun', ['off','on','off','620'], 'heating', true, true, false],
	['storage', ['on','on','on','620'], 'storage', true, true, true],
	['charge without flow', ['on','on','on','0'], 'storage', false, true, true],
	['flow missing', ['off','on','off','unknown'], 'heating', null, true, false],
	['unknown route', ['on','on','unknown','620'], 'unknown', true, true, true],
	['standstill', ['off','off','off','0'], 'heating', false, false, false],
])
{
	test(sName, () => { const { oData } = fnFixture(...aInput); assert.equal(oData.route, sRoute); assert.equal(oData.flowing, bFlow); assert.equal(oData.pump, bPump); assert.equal(oData.burner, bBurner); });
}
test('no animation without measured flow', () => { const { oConfig, oData } = fnFixture('on','on','on','0'); assert.ok(!renderTopology(oConfig,oData).includes('class="flow-motion"')); });
test('unknown route only common supply animated', () => { const { oConfig, oData } = fnFixture('on','on','unknown','620'); assert.equal((renderTopology(oConfig,oData).match(/class="flow-motion"/g) || []).length, 1); });
test('WW mode no red heating path', () => { const { oConfig, oData } = fnFixture('on','on','on','620'); const sSvg = renderTopology(oConfig,oData); assert.ok(sSvg.includes('M500 95 V190 H28')); assert.ok(!sSvg.includes('pipe supply conducting" d="M500 95 V190 H28')); });
test('animation disabled', () => { const { oConfig, oData } = fnFixture(); oConfig.animations = false; assert.ok(!renderTopology(oConfig,oData).includes('class="flow-motion"')); });
test('heater actions and estimated demand', () => { const oHass = { states: { 'climate.test': { state: 'heat', attributes: { current_temperature: 20, temperature: 22 } } } }; assert.equal(readThermostat(oHass,'climate.test').kind,'estimate'); oHass.states['climate.test'].attributes.hvac_action='idle'; assert.equal(readThermostat(oHass,'climate.test').kind,'off'); oHass.states['climate.test'].attributes.hvac_action='heating'; assert.equal(readThermostat(oHass,'climate.test').kind,'request'); oHass.states['climate.test'].state='off'; assert.equal(readThermostat(oHass,'climate.test').kind,'off'); });
test('room thermometer override and floor switch', () => { const { oConfig, oHass }=fnFixture(); const oRoom=oConfig.circuits[0].rooms[0]; oRoom.temperature_entity='sensor.room'; oRoom.emitters[0].entity='climate.test'; oRoom.emitters[1].entity='switch.floor'; Object.assign(oHass.states, {'sensor.room':{state:'21.6',attributes:{unit_of_measurement:'°C'}},'climate.test':{state:'heat',attributes:{current_temperature:20,temperature:22}},'switch.floor':{state:'on'}}); const oData=deriveProcessData(oConfig,oHass); assert.equal(oData.circuits[0].rooms[0].actual.value,21.6); assert.equal(oData.circuits[0].rooms[0].target.value,22); assert.equal(oData.circuits[0].rooms[0].emitters[1].status,'Shelly EIN'); });
test('escaped SVG input and editor path guard', () => { const { oConfig, oHass }=fnFixture(); oConfig.boiler_name='<script>alert(1)</script>'; const sSvg=renderTopology(oConfig,deriveProcessData(oConfig,oHass)); assert.ok(!sSvg.includes('<script>')); assert.equal(escapeHtml('"<>&'), '&quot;&lt;&gt;&amp;'); setConfigValue(oConfig,'__proto__.polluted',true); assert.equal({}.polluted,undefined); });
test('animation durations bounded', () => { assert.ok(flowDuration(620)<flowDuration(100)); assert.equal(flowDuration(100000),.45); assert.ok(pumpDuration({value:80})<pumpDuration({value:10})); });
