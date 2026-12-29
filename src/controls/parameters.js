import { finiteNumber } from '../core/helpers.js';
import { getEntity } from '../process-data/entities.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readParameter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read a configured scalar setting. Allow only explicit HA numeric
//               services with valid, entity-provided bounds and step metadata.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function readParameter(oHass, sEntity, sUnit = '', sKind = 'number', bEnabled = false)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes || {};
	const sDomain = String(sEntity || '').split('.')[0];
	const bTemperature = (sKind === 'room' && sDomain === 'climate') || (sKind === 'storage' && sDomain === 'water_heater');
	const dValue = finiteNumber(bTemperature ? oAttributes.temperature : oEntity?.state);
	const oResult = { entity: sEntity || '', value: dValue, unit: String(oAttributes.unit_of_measurement ?? sUnit), write: null };
	if (!bEnabled || !oEntity || dValue === null || typeof oHass?.callService !== 'function')
	{
		return oResult;
	}
	const bNumber = ['number', 'input_number'].includes(sDomain);
	// Never change HVAC mode or attempt to edit a dual setpoint climate entity.
	if (!bNumber && (!bTemperature || !(Number(oAttributes.supported_features) & 1) || oEntity.state === 'heat_cool'))
	{
		return oResult;
	}
	const sService = bNumber ? 'set_value' : 'set_temperature';
	if (!oHass.services?.[sDomain]?.[sService])
	{
		return oResult;
	}
	const dMin = finiteNumber(bNumber ? oAttributes.min : oAttributes.min_temp);
	const dMax = finiteNumber(bNumber ? oAttributes.max : oAttributes.max_temp);
	const dStep = finiteNumber(bNumber ? oAttributes.step : oAttributes.target_temp_step);
	if ([dMin, dMax, dStep].some((dNumber) => dNumber === null) || dStep <= 0 || dMin >= dMax || dValue < dMin || dValue > dMax)
	{
		return oResult;
	}
	oResult.write = {
		domain: sDomain, service: sService, field: bNumber ? 'value' : 'temperature', min: dMin, max: dMax, step: dStep
	};
	return oResult;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterChange
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Advance one supported step relative to the minimum. Reject
//               out-of-bounds requests rather than sending invalid values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function parameterChange(oParameter, iDirection)
{
	const oWrite = oParameter?.write;
	if (!oWrite || oParameter.pending || ![-1, 1].includes(iDirection) || !Number.isFinite(oParameter.value))
	{
		return null;
	}
	const dIndex = (oParameter.value - oWrite.min) / oWrite.step;
	const iNext = iDirection > 0 ? Math.floor(dIndex + 1e-8) + 1 : Math.ceil(dIndex - 1e-8) - 1;
	const dValue = Number((oWrite.min + iNext * oWrite.step).toFixed(10));
	if (dValue < oWrite.min || dValue > oWrite.max || dValue === oParameter.value)
	{
		return null;
	}
	return { domain: oWrite.domain, service: oWrite.service, data: { entity_id: oParameter.entity, [oWrite.field]: dValue }, value: dValue };
}
