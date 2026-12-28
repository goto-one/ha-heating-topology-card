import { fuelLabels } from '../configuration/fuel.js';
import { FLOW_THRESHOLD } from '../core/constants.js';
import { getEntity, readMeasurement, readBinary, readHeatingEnabled, flowLitresPerHour } from './entities.js';
import { readThermostat } from './thermostat.js';
import { readParameter } from '../controls/parameters.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read climate or legacy floor switch; an optional real output
//               takes priority over an inferred heating request.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function deriveEmitter(oEmitter, oHass)
{
	const bClimate = oEmitter.type === 'radiator' || String(oEmitter.entity).startsWith('climate.');
	const oThermostat = bClimate ? readThermostat(oHass, oEmitter.entity) : {};
	const sSwitch = oEmitter.type === 'floor' ? (oEmitter.switch_entity || (!bClimate ? oEmitter.entity : '')) : '';
	// A physical emitter is independent of its optional electronic monitoring.
	if (!(typeof oEmitter.entity === 'string' && oEmitter.entity.trim()) && !(typeof sSwitch === 'string' && sSwitch.trim()))
	{
		return { ...oEmitter, kind: 'unmonitored', status: 'Nicht überwacht' };
	}
	const bSwitch = readBinary(oHass, sSwitch, oEmitter.active_value, oEmitter.inactive_value);
	const oResult = { ...oEmitter, kind: 'unknown', status: 'Unbekannt', ...oThermostat };
	if (bSwitch !== null)
	{
		oResult.kind = bSwitch ? 'request' : 'off';
		oResult.status = bSwitch ? 'Schaltausgang EIN' : 'Schaltausgang AUS';
	}
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     selectRoomMeasurement
// Date:         2026-12-23
// Return Value: object|undefined
// Comments:     Prefer a valid radiator reading independently of array order.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function selectRoomMeasurement(aEmitters, sKey)
{
	const fnValid = (oEmitter) => Number.isFinite(oEmitter[sKey]?.value);
	return (aEmitters.find((oEmitter) => oEmitter.type === 'radiator' && fnValid(oEmitter)) || aEmitters.find(fnValid))?.[sKey];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readPlantAvailability
// Date:         2026-12-23
// Return Value: object
// Comments:     Report unavailable configured plant data, independently of
//               room thermostats. Unconfigured optional inputs are not faults.
//               HA availability is not proof of a communication diagnosis.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readPlantAvailability(oConfig, oHass)
{
	const oFuel = fuelLabels(oConfig.fuel_type);
	const oLabels = {
		heating_enabled: 'Raumheizung', burner: oFuel.burner, burner_modulation: oFuel.modulation,
		pump: 'Pumpe', pump_modulation: 'Pumpenmodulation', flow: 'Volumenstrom',
		supply: 'Vorlauf', return: 'Rücklauf', pressure: 'Anlagendruck',
		outdoor: 'Außentemperatur', gas_today: oFuel.consumption, electricity_today: 'Stromverbrauch',
	};
	if (oConfig.show_storage) Object.assign(oLabels, { charge: 'Speicherladung', storage_temperature: 'Speichertemperatur', storage_target: 'Speicher-Sollwert' });
	const aConfigured = Object.entries(oLabels).filter(([sKey]) => oConfig.entities[sKey]);
	const aMissing = aConfigured.filter(([sKey]) => !getEntity(oHass, oConfig.entities[sKey])).map(([, sLabel]) => sLabel);
	const sState = !aConfigured.length ? 'unconfigured' : !aMissing.length ? 'ok' : aMissing.length === aConfigured.length ? 'unavailable' : 'partial';
	return { state: sState, missing: aMissing };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveProcessData
// Date:         2026-12-23
// Return Value: object
// Comments:     Independent burner, pump and hydraulic states. The route is a
//               model of a changeover system, not a measured branch flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function deriveProcessData(oConfig, oHass)
{
	const oE = oConfig.entities;
	const oS = oConfig.states;
	const sTemperatureUnit = oHass?.config?.unit_system?.temperature || '°C';
	const fnMeasure = (sKey, sUnit = '') => readMeasurement(oHass, oE[sKey], sUnit);
	const fnSwitch = (sKey) => readBinary(oHass, oE[sKey], oS[`${sKey}_active`], oS[`${sKey}_inactive`]);
	const bBurner = fnSwitch('burner');
	const bPump = fnSwitch('pump');
	const bCharge = oConfig.show_storage ? fnSwitch('charge') : false;
	const oFlow = fnMeasure('flow', 'l/h');
	const dFlow = flowLitresPerHour(oFlow);
	const bFlow = dFlow === null ? null : dFlow > FLOW_THRESHOLD;
	const sRoute = bCharge === true ? 'storage' : bCharge === false ? 'heating' : 'unknown';
	let sStatus = 'Betriebszustand unbekannt';
	if (bCharge === true) sStatus = bFlow === false ? 'WW-Ladung · kein Durchfluss' : 'Warmwasserladung';
	else if (bCharge === null && bFlow === true) sStatus = 'Durchfluss · Ziel unbekannt';
	else if (bFlow === true && bCharge === false) sStatus = 'Heizkreislauf aktiv';
	else if (bFlow === false) sStatus = 'Kein gemessener Durchfluss';
	else if (bPump === true) sStatus = 'Pumpe läuft · Durchfluss unbekannt';
	else if (bPump === false && bBurner === false) sStatus = 'Aggregate aus · Durchfluss unbekannt';
	const aCircuits = oConfig.circuits.map((oCircuit) =>
	{
		const oCircuitFlow = readMeasurement(oHass, oCircuit.flow_entity, 'l/h');
		const dCircuitFlow = flowLitresPerHour(oCircuitFlow);
		return {
			name: oCircuit.name,
			strand_count: oCircuit.strand_count,
			strand_names: oCircuit.strand_names,
			parameters: {
				room: readParameter(oHass, oCircuit.room_target_entity, sTemperatureUnit, 'room', oConfig.allow_controls),
				level: readParameter(oHass, oCircuit.level_entity, 'K', 'number', oConfig.allow_controls),
				slope: readParameter(oHass, oCircuit.slope_entity, '', 'number', oConfig.allow_controls),
			},
			pump: readBinary(oHass, oCircuit.pump_entity, oCircuit.pump_active_value, oCircuit.pump_inactive_value),
			pumpEntity: oCircuit.pump_entity,
			flow: oCircuitFlow,
			flowLph: dCircuitFlow,
			supply: readMeasurement(oHass, oCircuit.supply_entity, sTemperatureUnit),
			return: readMeasurement(oHass, oCircuit.return_entity, sTemperatureUnit),
			rooms: oCircuit.rooms.map((oRoom) =>
			{
				const aEmitters = oRoom.emitters.map((oEmitter) => deriveEmitter(oEmitter, oHass));
				const oActualThermostat = selectRoomMeasurement(aEmitters, 'actual');
				const oTargetThermostat = selectRoomMeasurement(aEmitters, 'target');
				return {
					name: oRoom.name,
					strand: oRoom.strand,
					actual: oRoom.temperature_entity ? readMeasurement(oHass, oRoom.temperature_entity, sTemperatureUnit) : oActualThermostat,
					target: oRoom.target_entity ? readMeasurement(oHass, oRoom.target_entity, sTemperatureUnit) : oTargetThermostat,
					emitters: aEmitters,
				};
			}),
		};
	});
	return {
		plantAvailability: readPlantAvailability(oConfig, oHass),
		heatingEnabled: readHeatingEnabled(oHass, oE.heating_enabled, oS.heating_enabled_active, oS.heating_enabled_inactive), burner: bBurner, pump: bPump, charge: bCharge, route: sRoute, flowing: bFlow, flowLph: dFlow, status: sStatus,
		burnerModulation: fnMeasure('burner_modulation', '%'), pumpModulation: fnMeasure('pump_modulation', '%'),
		flow: oFlow, supply: fnMeasure('supply', sTemperatureUnit), return: fnMeasure('return', sTemperatureUnit),
		pressure: fnMeasure('pressure', 'bar'), outdoor: fnMeasure('outdoor', sTemperatureUnit),
		storageTemperature: fnMeasure('storage_temperature', sTemperatureUnit), storageTarget: readParameter(oHass, oE.storage_target, sTemperatureUnit, 'storage', oConfig.allow_controls),
		gas: fnMeasure('gas_today'), electricity: fnMeasure('electricity_today'), circuits: aCircuits,
	};
}
