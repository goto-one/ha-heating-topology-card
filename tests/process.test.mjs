import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig, createCircuit, createRoom } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { parseBinary, readMeasurement, readHeatingEnabled, flowLitresPerHour } from '../src/process-data/entities.js';
import { readThermostat } from '../src/process-data/thermostat.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { buildLayout } from '../src/topology/layout.js';
import { renderTopology } from '../src/topology/render.js';
import { boilerPorts } from '../src/components/boiler.js';
import { storagePorts } from '../src/components/storage-tank.js';
import { emitterPorts } from '../src/components/emitters.js';
import { escapeHtml, finiteNumber, formatValue } from '../src/core/helpers.js';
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
test('WW mode no red heating path', () => { const { oConfig, oData } = fnFixture('on','on','on','620'); const sSvg = renderTopology(oConfig,oData); assert.match(sSvg, /class="pipe supply" d="M\d+ 310 V356 H34 V\d+"/); assert.doesNotMatch(sSvg, /class="pipe supply conducting" d="M\d+ 310 V356 H34 V\d+"/); assert.doesNotMatch(sSvg, /class="flow-motion schematic"/); });
test('animation disabled', () => { const { oConfig, oData } = fnFixture(); oConfig.animations = false; assert.ok(!renderTopology(oConfig,oData).includes('class="flow-motion"')); });
test('heater actions and estimated demand', () => { const oHass = { states: { 'climate.test': { state: 'heat', attributes: { current_temperature: 20, temperature: 22 } } } }; assert.equal(readThermostat(oHass,'climate.test').kind,'estimate'); oHass.states['climate.test'].attributes.hvac_action='idle'; assert.equal(readThermostat(oHass,'climate.test').kind,'off'); oHass.states['climate.test'].attributes.hvac_action='heating'; assert.equal(readThermostat(oHass,'climate.test').kind,'request'); oHass.states['climate.test'].state='off'; assert.equal(readThermostat(oHass,'climate.test').kind,'off'); });
test('room thermometer override and floor switch', () => { const { oConfig, oHass }=fnFixture(); const oRoom=oConfig.circuits[0].rooms[0]; oRoom.temperature_entity='sensor.room'; oRoom.emitters[0].entity='climate.test'; oRoom.emitters[1].entity='switch.floor'; Object.assign(oHass.states, {'sensor.room':{state:'21.6',attributes:{unit_of_measurement:'°C'}},'climate.test':{state:'heat',attributes:{current_temperature:20,temperature:22}},'switch.floor':{state:'on'}}); const oData=deriveProcessData(oConfig,oHass); assert.equal(oData.circuits[0].rooms[0].actual.value,21.6); assert.equal(oData.circuits[0].rooms[0].target.value,22); assert.equal(oData.circuits[0].rooms[0].emitters[1].status,'Schaltausgang EIN'); });
test('escaped SVG input and editor path guard', () => { const { oConfig, oHass }=fnFixture(); oConfig.boiler_name='<script>alert(1)</script>'; const sSvg=renderTopology(oConfig,deriveProcessData(oConfig,oHass)); assert.ok(!sSvg.includes('<script>')); assert.equal(escapeHtml('"<>&'), '&quot;&lt;&gt;&amp;'); setConfigValue(oConfig,'__proto__.polluted',true); assert.equal({}.polluted,undefined); });
test('animation durations bounded', () => { assert.ok(flowDuration(620)<flowDuration(100)); assert.equal(flowDuration(100000),.45); assert.ok(pumpDuration({value:80})<pumpDuration({value:10})); });

// Regression tests for the first real installation: fractional SI units and
// schematic manifold flow, without claiming measured individual branch flow.
test('fractional cubic metres per hour stay visible', () =>
{
	const { oConfig, oData } = fnFixture('off', 'on', 'off', '0.66', 'm³/h');
	assert.equal(oData.flowLph, 660);
	assert.equal(formatValue(oData.flow, 3), '0,66 m³/h');
	assert.ok(renderTopology(oConfig, oData).includes('0,66 m³/h'));
});
test('four instruments attached to common pipes', () =>
{
	const { oConfig, oData } = fnFixture();
	const sSvg = renderTopology(oConfig, oData);
	assert.equal((sSvg.match(/class="measurement-point"/g) || []).length, 4);
	assert.equal((sSvg.match(/class="instrument-tap"/g) || []).length, 3);
	assert.equal((sSvg.match(/data-instrument="temperature"/g) || []).length, 2);
	assert.equal((sSvg.match(/data-instrument="pressure"/g) || []).length, 1);
	assert.equal((sSvg.match(/data-instrument="flow"/g) || []).length, 1);
	assert.equal((sSvg.match(/class="instrument-mark flow-arc"/g) || []).length, 2);
	assert.doesNotMatch(sSvg, /instrument-letter/);
	assert.doesNotMatch(sSvg, /measurement-band/);
});
test('single circuit manifold uses measured aggregate flow symbolically', () =>
{
	const { oConfig, oData } = fnFixture('off', 'on', 'off', '0.66', 'm³/h');
	const sSvg = renderTopology(oConfig, oData);
	assert.equal((sSvg.match(/class="flow-motion schematic"/g) || []).length, 4);
	assert.ok(!sSvg.includes('Gesamtfluss gemessen · Verteilung schematisch'));
});
test('missing or zero explicit circuit flow does not fall back to aggregate', () =>
{
	const { oConfig, oHass } = fnFixture();
	oConfig.circuits[0].flow_entity = 'sensor.circuit_flow';
	for (const sValue of ['unavailable', '0'])
	{
		oHass.states['sensor.circuit_flow'] = { state: sValue, attributes: { unit_of_measurement: 'l/h' } };
		assert.doesNotMatch(renderTopology(oConfig, deriveProcessData(oConfig, oHass)), /class="flow-motion schematic"/);
	}
});
test('multiple circuits require separate flow evidence', () =>
{
	const { oConfig, oHass } = fnFixture();
	oConfig.circuits.push(createCircuit('Kreis 2', [createRoom('Test')]));
	assert.doesNotMatch(renderTopology(oConfig, deriveProcessData(oConfig, oHass)), /class="flow-motion schematic"/);
	oConfig.circuits[1].flow_entity = 'sensor.circuit_flow';
	oHass.states['sensor.circuit_flow'] = { state: '200', attributes: { unit_of_measurement: 'l/h' } };
	assert.equal((renderTopology(oConfig, deriveProcessData(oConfig, oHass)).match(/class="flow-motion schematic"/g) || []).length, 2);
});

// Regression tests for the owner-defined primary-side coil direction.
test('storage primary supply enters lower than the return outlet', () =>
{
	const { oConfig, oData } = fnFixture('on', 'on', 'on', '620');
	const iTankX = buildLayout(oData.circuits).width - 246;
	const oPorts = storagePorts(iTankX);
	assert.ok(oPorts.inlet.y > oPorts.outlet.y);
	const sSvg = renderTopology(oConfig, oData);
	assert.ok(sSvg.includes(`V${oPorts.inlet.y} H${oPorts.inlet.x}`));
	assert.ok(sSvg.includes(`M${oPorts.outlet.x} ${oPorts.outlet.y} H`));
	assert.match(sSvg, /data-primary-inlet="lower" data-primary-outlet="upper"/);
});
test('storage coil animates both primary legs only with measured flow', () =>
{
	for (const [sCharge, sFlow, bActive] of [['on','620',true],['on','0',false],['off','620',false],['unknown','620',false]])
	{
		const { oConfig, oData } = fnFixture('on','on',sCharge,sFlow);
		const sSvg = renderTopology(oConfig,oData);
		assert.equal(/class="coil-inlet"><g><path class="pipe-rim supply conducting"[^>]*><path class="pipe supply conducting"/.test(sSvg), bActive);
		assert.equal(/class="coil-outlet"><g><path class="pipe-rim return conducting"[^>]*><path class="pipe return conducting"/.test(sSvg), bActive);
	}
});
test('three-way symbol selects exactly the modeled target path', () =>
{
	for (const [sCharge, sRoute] of [['on','storage'], ['off','heating'], ['unknown','unknown']])
	{
		const { oConfig, oData } = fnFixture('on','on',sCharge,'620');
		const sSvg = renderTopology(oConfig,oData);
		assert.ok(sSvg.includes(`class="changeover-valve" data-route="${sRoute}"`));
		assert.equal(sSvg.includes('class="valve-port storage selected"'), sRoute === 'storage');
		assert.equal(sSvg.includes('class="valve-port heating selected"'), sRoute === 'heating');
	}
});
test('radiator and floor branches connect to their defined ports', () =>
{
	const { oConfig, oData } = fnFixture();
	const oRow = buildLayout(oData.circuits).circuits[0].rows[0];
	const sSvg = renderTopology(oConfig,oData);
	for (const oRoom of oRow.rooms)
	{
		for (const oEmitter of oRoom.emitters)
		{
			const oPorts = emitterPorts(oEmitter);
			assert.ok(sSvg.includes(`V${oPorts.inlet.y} H${oPorts.inlet.x}`));
			assert.ok(sSvg.includes(`M${oPorts.outlet.x} ${oPorts.outlet.y} H${oEmitter.x + 60}`));
		}
	}
	assert.equal((sSvg.match(/class="emitter-valve /g) || []).length, 8);
});

// Alpha.4: radiator-first room values, independent heater status and schematic flow.
function configureRoomFixture(oConfig, oHass)
{
	const oRoom = oConfig.circuits[0].rooms[0];
	oRoom.emitters[0].entity = 'climate.radiator';
	oRoom.emitters[1].entity = 'climate.floor';
	Object.assign(oHass.states, {
		'climate.radiator': { state: 'heat', attributes: { current_temperature: 20.5, temperature: 21.5, hvac_action: 'heating' } },
		'climate.floor': { state: 'heat', attributes: { current_temperature: 20.1, temperature: 23, hvac_action: 'idle' } },
		'switch.floor': { state: 'on' },
	});
	return oRoom;
}
test('radiator has priority regardless of emitter order', () =>
{
	const { oConfig, oHass } = fnFixture();
	configureRoomFixture(oConfig, oHass).emitters.reverse();
	const oRoom = deriveProcessData(oConfig, oHass).circuits[0].rooms[0];
	assert.equal(oRoom.actual.value, 20.5);
	assert.equal(oRoom.target.value, 21.5);
	assert.equal(oRoom.emitters[0].kind, 'off');
	assert.equal(oRoom.emitters[1].kind, 'request');
});
test('missing radiator values fall back to floor independently', () =>
{
	const { oConfig, oHass } = fnFixture();
	configureRoomFixture(oConfig, oHass);
	delete oHass.states['climate.radiator'].attributes.temperature;
	let oRoom = deriveProcessData(oConfig, oHass).circuits[0].rooms[0];
	assert.equal(oRoom.actual.value, 20.5);
	assert.equal(oRoom.target.value, 23);
	oHass.states['climate.radiator'].state = 'unavailable';
	oRoom = deriveProcessData(oConfig, oHass).circuits[0].rooms[0];
	assert.equal(oRoom.actual.value, 20.1);
	assert.equal(oRoom.target.value, 23);
});
test('floor climate and optional switch retain temperatures but use switch status', () =>
{
	const { oConfig, oHass } = fnFixture();
	const oConfigRoom = configureRoomFixture(oConfig, oHass);
	oConfigRoom.emitters[1].switch_entity = 'switch.floor';
	let oFloor = deriveProcessData(oConfig, oHass).circuits[0].rooms[0].emitters[1];
	assert.equal(oFloor.kind, 'request');
	assert.equal(oFloor.target.value, 23);
	oHass.states['switch.floor'].state = 'off';
	assert.equal(deriveProcessData(oConfig, oHass).circuits[0].rooms[0].emitters[1].kind, 'off');
	oHass.states['switch.floor'].state = 'unavailable';
	assert.equal(deriveProcessData(oConfig, oHass).circuits[0].rooms[0].emitters[1].kind, 'off');
});
test('branch motion requires request plus measured heating flow', () =>
{
	for (const [sCharge, sFlow, iExpected] of [['off','620',2],['on','620',0],['off','0',0],['off','unknown',0],['unknown','620',0]])
	{
		const { oConfig, oHass } = fnFixture('off','on',sCharge,sFlow);
		configureRoomFixture(oConfig,oHass);
		oConfig.circuits[0].rooms[2].emitters[0].entity = 'climate.unavailable';
		const sSvg=renderTopology(oConfig,deriveProcessData(oConfig,oHass));
		assert.equal((sSvg.match(/class="flow-motion schematic branch-motion"/g)||[]).length, iExpected);
		assert.match(sSvg,/data-valve-state="open"/);
		assert.match(sSvg,/data-valve-state="closed"/);
		assert.match(sSvg,/data-valve-state="unknown"/);
		assert.match(sSvg,/data-valve-state="unmonitored"/);
		oConfig.animations=false;
		assert.doesNotMatch(renderTopology(oConfig,deriveProcessData(oConfig,oHass)),/class="flow-motion/);
	}
});
test('legend default disabled and explicit option preserved', () =>
{
	assert.equal(normalizeConfig({}).show_legend, false);
	assert.equal(normalizeConfig({show_legend:true}).show_legend,true);
});

// Alpha.5: fixed modulation precision and direct storage return collector.
test('modulation format retains one decimal without changing other readings', () =>
{
	assert.equal(formatValue({value: 21, unit: '%'}, 1, 1), '21,0 %');
	assert.equal(formatValue({value: 21.34, unit: '%'}, 1, 1), '21,3 %');
	assert.equal(formatValue({value: 0, unit: '%'}, 1, 1), '0,0 %');
	assert.equal(formatValue({value: null, unit: '%'}, 1, 1), '—');
	assert.equal(formatValue({value: 21, unit: '%'}, 1), '21 %');
});
test('both modulation readings use exactly one decimal', () =>
{
	const { oConfig, oHass } = fnFixture();
	Object.assign(oConfig.entities, { burner_modulation: 'sensor.burner_pct', pump_modulation: 'sensor.pump_pct' });
	Object.assign(oHass.states, {
		'sensor.burner_pct': { state: '21.34', attributes: { unit_of_measurement: '%' } },
		'sensor.pump_pct': { state: '78', attributes: { unit_of_measurement: '%' } },
	});
	const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
	assert.ok(sSvg.includes('21,3 %'));
	assert.ok(sSvg.includes('78,0 %'));
});
test('storage return and heating return meet at a single direct T junction', () =>
{
	for (const sCharge of ['on', 'off'])
	{
		const { oConfig, oData } = fnFixture('on', 'on', sCharge, '620');
		const oLayout = buildLayout(oData.circuits);
		const oOutlet = storagePorts(oLayout.width - 246).outlet;
		const iX = oLayout.returnX;
		const iLastReturn = oLayout.circuits.at(-1).rows.at(-1).returnY;
		const sSvg = renderTopology(oConfig, oData);
		const sStorageClass = sCharge === 'on' ? ' conducting' : '';
		const sHeatingClass = sCharge === 'off' ? ' conducting' : '';
		assert.ok(sSvg.includes(`class="pipe return${sStorageClass}" d="M${oOutlet.x} ${oOutlet.y} H${iX} V400"`));
		assert.ok(sSvg.includes(`class="pipe return${sHeatingClass}" d="M${iX} ${iLastReturn} V400"`));
		const oPorts = boilerPorts();
		assert.ok(sSvg.includes(`class="pipe return conducting" d="M${iX} 400 H${oPorts.return.x + 34} V${oPorts.return.y} H${oPorts.return.x}"`));
		assert.equal((sSvg.match(new RegExp(`cx="${iX}" cy="400" r="5" class="junction return conducting"`, 'g')) || []).length, 1);
	}
});
test('storage-only and heating-only configurations do not display a false T junction', () =>
{
	const { oConfig, oHass } = fnFixture('on', 'on', 'on', '620');
	oConfig.circuits = [];
	let oData = deriveProcessData(oConfig, oHass);
	let iX = buildLayout(oData.circuits).returnX;
	assert.doesNotMatch(renderTopology(oConfig, oData), new RegExp(`cx="${iX}" cy="400" r="5" class="junction`));
	const oHeating = fnFixture();
	oHeating.oConfig.show_storage = false;
	oData = deriveProcessData(oHeating.oConfig, oHeating.oHass);
	iX = buildLayout(oData.circuits).returnX;
	assert.doesNotMatch(renderTopology(oHeating.oConfig, oData), new RegExp(`cx="${iX}" cy="400" r="5" class="junction`));
});

// Alpha.7: climate mode describes permission, not the current heat demand.
test('climate heating permission is independent of hvac_action', () =>
{
	const { oConfig, oHass } = fnFixture('off', 'on');
	oConfig.entities.heating_enabled = 'climate.heating';
	for (const sAction of ['heating', 'idle', 'off', undefined])
	{
		oHass.states['climate.heating'] = { state: 'heat', attributes: { hvac_action: sAction, temperature: 20 } };
		const oData = deriveProcessData(oConfig, oHass);
		assert.equal(oData.heatingEnabled, true);
		assert.equal(oData.burner, false);
		assert.equal(oData.pump, true);
		assert.match(renderTopology(oConfig, oData), /class="heating-status" data-state="state-active"/);
		assert.doesNotMatch(renderTopology(oConfig, oData), /class="flame burning"/);
	}
});
test('climate heating mode, off, unavailable and ambiguous auto', () =>
{
	const sId = 'climate.heating';
	const oHass = { states: { [sId]: { state: 'heat' } } };
	for (const [sState, vExpected] of [['heat',true],['heat_cool',true],['off',false],['cool',false],['dry',false],['fan_only',false],['auto',null],['unknown',null],['unavailable',null]])
	{
		oHass.states[sId].state = sState;
		assert.equal(readHeatingEnabled(oHass, sId), vExpected);
	}
	assert.equal(readHeatingEnabled(oHass, 'climate.absent'), null);
});
test('heating permission preserves explicit mappings and legacy binary states', () =>
{
	const oHass = { states: { 'climate.heating': { state: 'auto' }, 'binary_sensor.enabled': { state: 'on' } } };
	assert.equal(readHeatingEnabled(oHass, 'climate.heating', 'auto', 'off'), true);
	assert.equal(readHeatingEnabled(oHass, 'climate.heating', 'heat', 'auto'), false);
	assert.equal(readHeatingEnabled(oHass, 'climate.heating', 'auto', 'auto'), null);
	assert.equal(readHeatingEnabled(oHass, 'binary_sensor.enabled'), true);
	oHass.states['binary_sensor.enabled'].state = 'off';
	assert.equal(readHeatingEnabled(oHass, 'binary_sensor.enabled'), false);
	assert.equal(parseBinary('heat'), null);
});

// Alpha.8: ViCare auto/off, independent room data and separate flow evidence.
test('ViCare auto mode uses heating permission, not hvac_action', () =>
{
	const sId = 'climate.vicare';
	const oHass = { states: { [sId]: { state: 'auto', attributes: { active_vicare_mode: 'heating', hvac_action: 'idle' } } } };
	assert.equal(readHeatingEnabled(oHass, sId), true);
	oHass.states[sId].attributes.hvac_action = 'heating';
	assert.equal(readHeatingEnabled(oHass, sId), true);
	oHass.states[sId].attributes.active_vicare_mode = 'standby';
	assert.equal(readHeatingEnabled(oHass, sId), false);
	oHass.states[sId].attributes.active_vicare_mode = 'heating';
	assert.equal(readHeatingEnabled(oHass, sId, 'heat', 'auto'), false);
	oHass.states[sId].state = 'off';
	assert.equal(readHeatingEnabled(oHass, sId), false);
	for (const sState of ['unknown', 'unavailable'])
	{
		oHass.states[sId].state = sState;
		assert.equal(readHeatingEnabled(oHass, sId), null);
	}
	oHass.states[sId].state = 'auto';
	delete oHass.states[sId].attributes.active_vicare_mode;
	assert.equal(readHeatingEnabled(oHass, sId), null);
});
test('plant outage does not erase available room data or local heat demand', () =>
{
	const { oConfig, oHass } = fnFixture();
	configureRoomFixture(oConfig, oHass);
	for (const sEntity of Object.values(oConfig.entities).filter(Boolean)) oHass.states[sEntity].state = 'unavailable';
	const oData = deriveProcessData(oConfig, oHass);
	assert.equal(oData.plantAvailability.state, 'unavailable');
	assert.equal(oData.flowing, null);
	assert.equal(oData.burner, null);
	assert.equal(oData.pump, null);
	assert.equal(oData.circuits[0].rooms[0].actual.value, 20.5);
	assert.equal(oData.circuits[0].rooms[0].target.value, 21.5);
	assert.equal(oData.circuits[0].rooms[0].emitters[0].kind, 'request');
	const sSvg = renderTopology(oConfig, oData);
	assert.match(sSvg, /Anlagendaten fehlen/);
	assert.equal((sSvg.match(/class="surface requested"/g) || []).length, 1);
	assert.doesNotMatch(sSvg, /class="flow-motion/);
	assert.doesNotMatch(sSvg, /class="flame burning"/);
	assert.doesNotMatch(sSvg, /class="pump-rotor spinning"/);
});
test('surface colors remain independent of main flow including DHW and standstill', () =>
{
	for (const [sCharge, sFlow] of [['on', '620'], ['off', '0'], ['unknown', 'unknown']])
	{
		const { oConfig, oHass } = fnFixture('off', 'off', sCharge, sFlow);
		configureRoomFixture(oConfig, oHass);
		const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
		assert.equal((sSvg.match(/class="surface requested"/g) || []).length, 1);
		assert.doesNotMatch(sSvg, /class="flow-motion schematic branch-motion"/);
	}
});
test('availability only checks assigned plant entities and recovers on fresh values', () =>
{
	const { oConfig, oHass } = fnFixture();
	assert.equal(deriveProcessData(oConfig, oHass).plantAvailability.state, 'ok');
	delete oHass.states['sensor.flow'];
	assert.deepEqual(deriveProcessData(oConfig, oHass).plantAvailability, { state: 'partial', missing: ['Volumenstrom'] });
	oConfig.show_storage = false;
	oHass.states['binary_sensor.charge'].state = 'unavailable';
	assert.deepEqual(deriveProcessData(oConfig, oHass).plantAvailability.missing, ['Volumenstrom']);
	oHass.states['sensor.flow'] = { state: '0' };
	assert.equal(deriveProcessData(oConfig, oHass).plantAvailability.state, 'ok');
	assert.equal(deriveProcessData(createDefaultConfig(), {}).plantAvailability.state, 'unconfigured');
});

// Verify the complete room rectangles, not just their heading positions.
for (const iEmitterCount of [0, 1, 2, 4, 8])
{
	test(`room grid stays inside circuit frames with ${iEmitterCount} emitters per room`, () =>
	{
		for (const iRoomCount of [0, 1, 2, 3, 4, 6, 8, 12])
		{
			const aCircuits = Array.from({length: 2}, () => ({rooms: Array.from({length: iRoomCount}, () => ({emitters: Array.from({length: iEmitterCount}, () => ({}))}))}));
			const oLayout = buildLayout(aCircuits);
			for (const oCircuit of oLayout.circuits)
			{
				for (const oRow of oCircuit.rows)
				{
					assert.equal(oRow.rooms[0].x - oCircuit.x, 14);
					for (const [iIndex, oRoom] of oRow.rooms.entries())
					{
						assert.ok(oRoom.x >= oCircuit.x + 14);
						assert.ok(oRoom.x + oRoom.width <= oCircuit.x + oCircuit.width - 14 + 1e-8);
						assert.ok(oRoom.y >= oCircuit.top + 14);
						assert.ok(oRoom.y + oRoom.height <= oCircuit.bottom - 14);
						if (iIndex) assert.equal(oRoom.x - (oRow.rooms[iIndex-1].x + oRow.rooms[iIndex-1].width), 8);
					}
					if (oRow.rooms.length === 3)
					{
						const oLast = oRow.rooms.at(-1);
						assert.ok(Math.abs(oCircuit.x + oCircuit.width - oLast.x - oLast.width - 14) < 1e-8);
					}
				}
			}
		}
	});
}

test('manual radiator remains physically visible without unknown warning, actuator or false branch flow', () =>
{
	const { oConfig, oHass } = fnFixture();
	const oRoom = oConfig.circuits[0].rooms[2];
	oRoom.name = 'Küche';
	oRoom.temperature_entity = 'sensor.kitchen';
	oRoom.emitters[0].entity = '';
	oHass.states['sensor.kitchen'] = { state: '21', attributes: { unit_of_measurement: '°C' } };
	const oData = deriveProcessData(oConfig, oHass);
	assert.equal(oData.circuits[0].rooms[2].emitters[0].kind, 'unmonitored');
	assert.equal(buildLayout(oData.circuits).circuits[0].rows[0].rooms[2].emitters.length, 1);
	const sSvg = renderTopology(oConfig, oData);
	assert.match(sSvg, /data-entity="sensor.kitchen"[^>]*>[^]*?Ist 21 °C<\/text>/);
	assert.equal((sSvg.match(/class="emitter-branch"/g) || []).length, 8);
	assert.equal((sSvg.match(/data-emitter-state="unmonitored"/g) || []).length, 8);
	assert.equal((sSvg.match(/data-valve-state="unmonitored"/g) || []).length, 8);
	assert.doesNotMatch(sSvg, /emitter-status state-unknown|valve-actuator|class="emitter-branch" data-branch-state="modeled"/);
});
test('missing electronic thermostat stays unknown; a floor switch without climate stays monitored', () =>
{
	const { oConfig, oHass } = fnFixture();
	const aEmitters = oConfig.circuits[0].rooms[0].emitters;
	aEmitters[0].entity = 'climate.disconnected';
	aEmitters[1].entity = ''; aEmitters[1].switch_entity = 'switch.floor';
	oHass.states['climate.disconnected'] = { state: 'unavailable' };
	oHass.states['switch.floor'] = { state: 'on' };
	const oData = deriveProcessData(oConfig, oHass);
	assert.equal(oData.circuits[0].rooms[0].emitters[0].kind, 'unknown');
	assert.equal(oData.circuits[0].rooms[0].emitters[1].kind, 'request');
	const sSvg = renderTopology(oConfig, oData);
	assert.match(sSvg, /data-entity="climate.disconnected"/);
	assert.match(sSvg, /data-emitter-state="unknown"/);
	assert.match(sSvg, /data-entity="switch.floor"/);
});

// Alpha.22: side-connected boiler return and unconnected pipe crossing.
test('side return is continuous and crosses the supply without a junction', () =>
{
	const oPorts = boilerPorts();
	const iRiserX = oPorts.return.x + 34;
	assert.equal(oPorts.return.x, oPorts.supply.x);
	assert.ok(oPorts.return.y > oPorts.supply.y && oPorts.return.y < 312);
	for (const [sCharge, sFlow] of [['off', '620'], ['on', '620'], ['off', '0'], ['on', 'unknown'], ['unknown', '620']])
	{
		const { oConfig, oData } = fnFixture('on', 'on', sCharge, sFlow);
		const oLayout = buildLayout(oData.circuits);
		const sPath = `M${oLayout.returnX} 400 H${iRiserX} V${oPorts.return.y} H${oPorts.return.x}`;
		const bActive = oData.flowing === true && ['heating', 'storage'].includes(oData.route);
		const sSvg = renderTopology(oConfig, oData);
		assert.ok(sSvg.includes(`class="pipe return${bActive ? ' conducting' : ''}" d="${sPath}"`));
		assert.equal(sSvg.includes(`class="flow-motion" d="${sPath}"`), bActive);
		assert.ok(sSvg.includes(`class="pipe-crossing-cutout" x="${iRiserX - 6.5}" y="344" width="13" height="24"`));
		assert.ok(sSvg.includes('class="heating-supply-underpass" mask="url(#ht-heating-supply-crossing)"'));
		assert.doesNotMatch(sSvg, new RegExp(`cx="${iRiserX}" cy="356"[^>]*class="junction`));
		assert.ok(sSvg.includes(`data-instrument="temperature" transform="translate(${oLayout.returnX - 224} 383)"`));
	}
});
test('side return also remains valid with storage hidden or heating branches absent', () =>
{
	const { oConfig, oHass } = fnFixture();
	const oPorts = boilerPorts();
	for (const bStorageOnly of [false, true])
	{
		oConfig.show_storage = bStorageOnly;
		if (bStorageOnly)
		{
			oConfig.circuits = [];
			oHass.states['binary_sensor.charge'].state = 'on';
		}
		const oData = deriveProcessData(oConfig, oHass);
		const oLayout = buildLayout(oData.circuits);
		const sSvg = renderTopology(oConfig, oData);
		assert.ok(sSvg.includes(`class="pipe return conducting" d="M${oLayout.returnX} 400 H${oPorts.return.x + 34} V${oPorts.return.y} H${oPorts.return.x}"`));
		assert.equal(sSvg.includes('class="heating-supply-underpass"'), !bStorageOnly);
	}
});


// Alpha.23: one centered reading, no redundant meter or visible modulation label.
test('wall appliance display retains the independently bound burner modulation', () =>
{
	const { oConfig, oHass } = fnFixture();
	oConfig.entities.burner_modulation = 'sensor.modulation';
	oHass.states['sensor.modulation'] = { state: '21.4', attributes: { unit_of_measurement: '%' } };
	for (const sState of ['on', 'off', 'unavailable'])
	{
		oHass.states['binary_sensor.burner'].state = sState;
		const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
		assert.ok(sSvg.includes('class="boiler-display"'));
		assert.match(sSvg, /data-entity="sensor.modulation"[^>]*><title>Brennermodulation<\/title><text x="138" y="147" class="large-value boiler-modulation" text-anchor="middle">21,4 %<\/text>/);
		assert.doesNotMatch(sSvg, /class="(?:meter-track|meter-burner|modulation-label)/);
		assert.equal(sSvg.includes('class="flame burning"'), sState === 'on');
	}
});

// Alpha.24: measured primary flow, permission and burner are separate signals.
test('primary heat exchanger joins the return without a step and connects both ports in flow order', () =>
{
	const { oConfig, oHass } = fnFixture();
	const oPorts = boilerPorts();
	assert.deepEqual(oPorts, { supply: { x: 374, y: 130 }, return: { x: 374, y: 214 } });
	oConfig.entities.heating_enabled = 'climate.heating';
	for (const sCharge of ['off', 'on', 'unknown'])
	{
		for (const sMode of ['heat', 'off', 'unavailable'])
		{
			oHass.states['binary_sensor.charge'].state = sCharge;
			oHass.states['climate.heating'] = { state: sMode };
			oHass.states['binary_sensor.burner'].state = 'off';
			const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
			const sPath = sSvg.match(/class="boiler-coil-tube" d="([^"]+)"/)[1];
			// One horizontal entry must reach the first rounded winding bend.
			// A matching endpoint alone allowed the former H350 V214 step.
			const aEntry = sPath.match(/^M([\d.]+) ([\d.]+) H([\d.]+) Q([\d.]+) ([\d.]+) /);
			assert.ok(aEntry, 'the inlet has no extra segment before its first rounded bend');
			assert.equal(Number(aEntry[1]), oPorts.return.x);
			assert.equal(Number(aEntry[2]), oPorts.return.y);
			assert.equal(Number(aEntry[5]), oPorts.return.y, 'the bend starts with the same horizontal tangent');
			assert.ok(Number(aEntry[4]) < Number(aEntry[3]) && Number(aEntry[3]) < oPorts.return.x);
			const aExternalReturns = [...sSvg.matchAll(/class="pipe return(?: conducting)?" d="([^"]+)"/g)];
			assert.ok(aExternalReturns.some(oMatch => oMatch[1].endsWith(`H${oPorts.return.x + 34} V${oPorts.return.y} H${oPorts.return.x}`)), 'the external return approaches that same port horizontally from the right');
			assert.ok(sPath.endsWith(`H${oPorts.supply.x}`));
			assert.match(sSvg, /class="boiler-heat-exchanger conducting" data-flow="measured"/);
			assert.ok(sSvg.includes(`data-coil-bottom="${oPorts.return.y}"`));
			const aGradient = sSvg.match(/<linearGradient id="ht-boiler-coil" gradientUnits="userSpaceOnUse" x1="0" y1="([^"]+)" x2="0" y2="([^"]+)"/);
			assert.ok(aGradient);
			assert.equal(Number(aGradient[1]), oPorts.return.y);
			assert.equal(Number(aGradient[2]), oPorts.supply.y);
			for (const sClass of ['boiler-coil-edge', 'boiler-coil-tube', 'boiler-coil-light', 'flow-motion boiler-flow-motion'])
			{
				assert.ok(sSvg.includes(`class="${sClass}" d="${sPath}"`), `${sClass} follows the same uninterrupted water path`);
			}
			assert.ok(sSvg.includes(`class="heating-status" data-state="${sMode === 'heat' ? 'state-active' : sMode === 'off' ? 'state-off' : 'state-unknown'}"`));
			assert.doesNotMatch(sSvg, /class="flame burning"/);
		}
	}
});
test('primary heat exchanger is static at zero or unavailable flow, including a heating request', () =>
{
	const { oConfig, oHass } = fnFixture();
	oConfig.entities.heating_enabled = 'climate.heating';
	oHass.states['climate.heating'] = { state: 'heat' };
	for (const [sFlow, sExpected] of [['0','stopped'],['unavailable','unknown']])
	{
		oHass.states['sensor.flow'].state = sFlow;
		const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
		assert.ok(sSvg.includes(`class="boiler-heat-exchanger" data-flow="${sExpected}"`));
		assert.doesNotMatch(sSvg, /boiler-flow-motion/);
		assert.match(sSvg, /class="heating-status" data-state="state-active"/);
	}
	oHass.states['sensor.flow'].state = '620'; oConfig.animations = false;
	const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
	assert.match(sSvg, /class="boiler-heat-exchanger conducting"/);
	assert.doesNotMatch(sSvg, /boiler-flow-motion/);
});


test('compact return layout retains common pipe height and moves circuits up by 76 units', () =>
{
	const { oConfig, oData } = fnFixture();
	const oLayout = buildLayout(oData.circuits);
	assert.equal(oLayout.mainReturnY, 400);
	assert.equal(oLayout.circuits[0].top, 422);
	assert.equal(oLayout.circuits[0].rows[1].rooms[0].y - oLayout.circuits[0].rows[0].rooms[0].y, 248);
	assert.equal(oLayout.height, 1058 - 76); // original default: 498 + 46 + 2 * 248 + 18
	const sSvg = renderTopology(oConfig, oData);
	assert.match(sSvg, /data-pipe-y="400" data-layout="compact-return"/);
	assert.match(sSvg, /class="value metric-value cool-text return-value" text-anchor="start">—<\/text>/);
	assert.ok(sSvg.includes(`cx="${oLayout.returnX - 224}" cy="400" r="2.6"`));
});
