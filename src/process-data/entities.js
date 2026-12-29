import { finiteNumber } from '../core/helpers.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getEntity
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Read local HA state only; no service or network calls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function getEntity(oHass, sEntity)
{
	if (!sEntity || typeof sEntity !== 'string')
	{
		return null;
	}
	const oEntity = oHass?.states?.[sEntity];
	return oEntity && !['unknown', 'unavailable'].includes(String(oEntity.state).toLowerCase()) ? oEntity : null;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readMeasurement
// Date:         2026-12-23
// Return Value: object
// Comments:     Keep HA units; the fallback applies only to unitless entities.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readMeasurement(oHass, sEntity, sUnit = '')
{
	const oEntity = getEntity(oHass, sEntity);
	return {
		value: finiteNumber(oEntity?.state),
		unit: String(oEntity?.attributes?.unit_of_measurement ?? sUnit),
		entity: sEntity || '',
	};
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parseBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Unknown is not OFF. Optional exact custom state mappings.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function parseBinary(vState, sActive = '', sInactive = '')
{
	const sState = String(vState ?? '').trim().toLowerCase();
	if (['', 'unknown', 'unavailable'].includes(sState))
	{
		return null;
	}
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff)
	{
		return null;
	}
	if (sOn && sState === sOn)
	{
		return true;
	}
	if (sOff && sState === sOff)
	{
		return false;
	}
	if (!sOn && ['on', 'true', '1', 'ein', 'an', 'aktiv', 'in betrieb', 'running', 'active', 'heating'].includes(sState))
	{
		return true;
	}
	if (!sOff && ['off', 'false', '0', 'aus', 'inaktiv', 'nicht in betrieb', 'außer betrieb', 'inactive', 'stopped', 'idle'].includes(sState))
	{
		return false;
	}
	return null;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Decode configured entity's current state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readBinary(oHass, sEntity, sActive = '', sInactive = '')
{
	return parseBinary(getEntity(oHass, sEntity)?.state, sActive, sInactive);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readHeatingEnabled
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Read heating permission, not the current hvac_action. Explicit
//               mappings take precedence; ambiguous auto mode stays unknown.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readHeatingEnabled(oHass, sEntity, sActive = '', sInactive = '')
{
	const oEntity = getEntity(oHass, sEntity);
	const sState = String(oEntity?.state ?? '').trim().toLowerCase();
	const bBinary = parseBinary(sState, sActive, sInactive);
	if (bBinary !== null || !String(sEntity).startsWith('climate.'))
	{
		return bBinary;
	}
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff)
	{
		return null;
	}
	// ViCare exposes auto/off as HVAC modes and the heating permission as
	// active_vicare_mode. Never use a stale attribute on an unavailable entity.
	if (!sOn && !sOff && ['auto', 'heat', 'heat_cool'].includes(sState))
	{
		const sViCareMode = String(oEntity?.attributes?.active_vicare_mode ?? '').trim().toLowerCase();
		if (sViCareMode === 'heating')
		{
			return true;
		}
		if (sViCareMode === 'standby')
		{
			return false;
		}
	}
	if (!sOn && ['heat', 'heat_cool'].includes(sState))
	{
		return true;
	}
	if (!sOff && ['cool', 'dry', 'fan_only'].includes(sState))
	{
		return false;
	}
	return null;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowLitresPerHour
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Convert known volume-flow units; reject unsupported units.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function flowLitresPerHour(oMeasurement)
{
	if (oMeasurement?.value === null || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0)
	{
		return null;
	}
	const sUnit = String(oMeasurement.unit).toLowerCase().replace(/\s/g, '').replace(/³/g, '3').replace(/ℓ/g, 'l');
	const oFactors = {
		'l/h': 1, 'l/min': 60, 'l/s': 3600, 'm3/h': 1000, 'm3/min': 60000, 'm3/s': 3600000, 'ml/s': 3.6
	};
	return Object.hasOwn(oFactors, sUnit) ? oMeasurement.value * oFactors[sUnit] : null;
}
