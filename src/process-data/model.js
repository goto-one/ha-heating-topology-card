import { FLOW_THRESHOLD } from '../core/constants.js';
import { readMeasurement, readBinary, flowLitresPerHour } from './entities.js';
import { readThermostat } from './thermostat.js';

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
			pump: readBinary(oHass, oCircuit.pump_entity, oCircuit.pump_active_value, oCircuit.pump_inactive_value),
			pumpEntity: oCircuit.pump_entity,
			flow: oCircuitFlow,
			flowLph: dCircuitFlow,
			supply: readMeasurement(oHass, oCircuit.supply_entity, sTemperatureUnit),
			return: readMeasurement(oHass, oCircuit.return_entity, sTemperatureUnit),
			rooms: oCircuit.rooms.map((oRoom) =>
			{
				const aEmitters = oRoom.emitters.map((oEmitter) =>
				{
					if (oEmitter.type === 'floor')
					{
						const bSwitch = readBinary(oHass, oEmitter.entity, oEmitter.active_value, oEmitter.inactive_value);
						return { ...oEmitter, kind: bSwitch === true ? 'request' : bSwitch === false ? 'off' : 'unknown', status: bSwitch === true ? 'Shelly EIN' : bSwitch === false ? 'Shelly AUS' : 'Unbekannt' };
					}
					return { ...oEmitter, ...readThermostat(oHass, oEmitter.entity) };
				});
				const oActualThermostat = aEmitters.find((oEmitter) => oEmitter.actual?.value !== null && oEmitter.actual?.value !== undefined);
				const oTargetThermostat = aEmitters.find((oEmitter) => oEmitter.target?.value !== null && oEmitter.target?.value !== undefined);
				return {
					name: oRoom.name,
					actual: oRoom.temperature_entity ? readMeasurement(oHass, oRoom.temperature_entity, sTemperatureUnit) : oActualThermostat?.actual,
					target: oRoom.target_entity ? readMeasurement(oHass, oRoom.target_entity, sTemperatureUnit) : oTargetThermostat?.target,
					emitters: aEmitters,
				};
			}),
		};
	});
	return {
		burner: bBurner, pump: bPump, charge: bCharge, route: sRoute, flowing: bFlow, flowLph: dFlow, status: sStatus,
		burnerModulation: fnMeasure('burner_modulation', '%'), pumpModulation: fnMeasure('pump_modulation', '%'),
		flow: oFlow, supply: fnMeasure('supply', sTemperatureUnit), return: fnMeasure('return', sTemperatureUnit),
		pressure: fnMeasure('pressure', 'bar'), outdoor: fnMeasure('outdoor', sTemperatureUnit),
		storageTemperature: fnMeasure('storage_temperature', sTemperatureUnit), storageTarget: fnMeasure('storage_target', sTemperatureUnit),
		gas: fnMeasure('gas_today'), electricity: fnMeasure('electricity_today'), circuits: aCircuits,
	};
}
