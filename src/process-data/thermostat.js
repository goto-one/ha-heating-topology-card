import { htText } from '../localization/i18n.js';
import { REQUEST_DEADBAND } from '../core/constants.js';
import { finiteNumber } from '../core/helpers.js';
import { getEntity } from './entities.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readThermostat
// Date:         2026-12-23
// Return Value: object
// Comments:     A heating request is not a measured valve position or flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readThermostat(oHass, sEntity)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes ?? {};
	const dActual = finiteNumber(oAttributes.current_temperature);
	const dTarget = finiteNumber(oAttributes.temperature);
	const sMode = String(oEntity?.state ?? '').toLowerCase();
	const sAction = String(oAttributes.hvac_action ?? '').toLowerCase();
	const sUnit = String(oAttributes.temperature_unit || oHass?.config?.unit_system?.temperature || '°C');
	let sStatus = htText('Unbekannt');
	let sKind = 'unknown';
	if (sMode === 'off' || sAction === 'off' || sAction === 'idle' || sMode === 'cool')
	{
		sStatus = htText('Keine Anforderung');
		sKind = 'off';
	}
	else if (sAction === 'heating')
	{
		sStatus = htText('Heizanforderung');
		sKind = 'request';
	}
	else if (['', 'unknown', 'unavailable'].includes(sAction) && ['heat', 'auto'].includes(sMode) && dActual !== null && dTarget !== null)
	{
		const dDeadband = sUnit.includes('F') ? REQUEST_DEADBAND * 1.8 : REQUEST_DEADBAND;
		const bDemand = dTarget - dActual >= dDeadband;
		sStatus = bDemand ? htText('Bedarf (geschätzt)') : htText('Kein Bedarf (geschätzt)');
		sKind = bDemand ? 'estimate' : 'off';
	}
	return {
		actual: { value: dActual, unit: sUnit, entity: sEntity }, target: { value: dTarget, unit: sUnit, entity: sEntity }, status: sStatus, kind: sKind, entity: sEntity
	};
}
