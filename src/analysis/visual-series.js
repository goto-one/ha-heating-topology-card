import { htText, htTemplate } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { finiteNumber } from '../core/helpers.js';
import { parseBinary, flowLitresPerHour } from '../process-data/entities.js';
import { analysisPointAt, analysisPointValid } from './history.js';
// Shared dashboard and export series. Read the stored snapshot, not live HA values. All x
// coordinates are real UTC timestamps. No interpolated or invented sensors.
const VIS_HOUR = 3600000;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualNumber
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read a finite non-synthetic historical numeric sample.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualNumber(oPoint)
{
	return analysisPointValid(oPoint) && !oPoint.synthetic ? finiteNumber(oPoint.state) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualTemp
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read valid historical temperatures in Celsius for chart data.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualTemp(oPoint, sField, sUnit)
{
	if (!analysisPointValid(oPoint) || oPoint.synthetic)
	{
		return null;
	}
	const vValue = sField ? finiteNumber(oPoint[sField]) : visualNumber(oPoint), sSourceUnit = (sField ? oPoint.tempUnit : oPoint.unit) || sUnit;
	return Number.isFinite(vValue) ? (['°C', 'C'].includes(sSourceUnit) ? vValue : ['°F', 'F'].includes(sSourceUnit) ? (vValue - 32) / 1.8 : null) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualPercent
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read valid non-synthetic percentage samples for chart data.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualPercent(oPoint)
{
	const vValue = visualNumber(oPoint);
	return oPoint?.unit === '%' && Number.isFinite(vValue) && vValue >= 0 && vValue <= 100 ? vValue : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualPower
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Normalize valid measured electrical power to watts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualPower(oPoint)
{
	const vValue = visualNumber(oPoint);
	return Number.isFinite(vValue) && vValue >= 0 ? (oPoint.unit === 'W' ? vValue : oPoint.unit === 'kW' ? vValue * 1000 : oPoint.unit === 'mW' ? vValue / 1000 : null) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualCounter
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read a nonnegative counter only if its recorded unit matches the expected unit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualCounter(oPoint, sUnit)
{
	const vValue = visualNumber(oPoint);
	return oPoint?.unit === sUnit && Number.isFinite(vValue) && vValue >= 0 ? vValue : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualBinary
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Represent a known binary state as zero or one; retain unknown states as gaps.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function visualBinary(oPoint, oConfig, sKey)
{
	if (!analysisPointValid(oPoint) || oPoint.synthetic)
	{
		return null;
	}
	const vValue = parseBinary(oPoint.state, oConfig.states?.[sKey + '_active'], oConfig.states?.[sKey + '_inactive']);
	return vValue === null ? null : Number(vValue);
}
// A complete hourly window with a valid opening/closing state, consistent
// units and no resets or unknown intervals. This is measured energy divided
// by elapsed time, not an instantaneous power sensor or interpolated power.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     visualHourlyPower
// Date:         2026-12-29
// Return Value: object
// Comments:     Derive hourly mean watts only from complete, consistent counter windows.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function visualHourlyPower(aPoints, iFrom, iTo)
{
	const aTimes = [], aValues = [];
	let iIndex = 0;
	for (let vTime = iFrom; vTime + VIS_HOUR <= iTo; vTime += VIS_HOUR)
	{
		const iEnd = vTime + VIS_HOUR, oFirst = analysisPointAt(aPoints, vTime), oLastPoint = analysisPointAt(aPoints, iEnd);
		let oPreviousPoint = oFirst, bValid = !!oFirst && ['Wh', 'kWh'].includes(oFirst.unit) && visualCounter(oFirst, oFirst.unit) !== null;
		while (iIndex < (aPoints?.length || 0) && aPoints[iIndex].time <= vTime)
		{
			iIndex++;
		}
		while (iIndex < (aPoints?.length || 0) && aPoints[iIndex].time <= iEnd)
		{
			const oPoint = aPoints[iIndex++];
			if (!oPreviousPoint || visualCounter(oPoint, oFirst?.unit) === null || visualCounter(oPreviousPoint, oFirst?.unit) === null || visualNumber(oPoint) < visualNumber(oPreviousPoint))
			{
				bValid = false;
			}
			oPreviousPoint = oPoint;
		}
		let vValue = null;
		if (bValid && visualCounter(oLastPoint, oFirst.unit) !== null)
		{
			const oDefinition = visualNumber(oLastPoint) - visualNumber(oFirst);
			if (oDefinition >= 0)
			{
				vValue = Number((oDefinition * (oFirst.unit === 'kWh' ? 1000 : 1)).toFixed(3));
			}
		}
		aTimes.push(vTime, iEnd);
		aValues.push(vValue, vValue);
	}
	return { times: aTimes, values: aValues };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisVisualSeries
// Date:         2026-12-29
// Return Value: object
// Comments:     Build bounded historical chart series shared by HA and the Excel export.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisVisualSeries(oResult, oReport, oOptions = {})
{
	const oConfig = oOptions.config || {}, sUnit = oOptions.temperatureUnit || '°C', oFuel = fuelLabels(oReport.fuelType ?? oConfig.fuel_type);
	const fnRole = sRoleKey => oConfig.entities?.[sRoleKey] || oReport.sources?.find(oSource => oSource.roles?.includes(sRoleKey))?.id || '';
	const iFrom = oResult.start, iTo = oResult.end;
	const iGridCount = Math.min(4320, Math.max(1, Math.ceil((iTo - iFrom) / 300000)));
	const aGrid = Array.from({ length: iGridCount + 1 }, (_, iSampleIndex) => iFrom + (iTo - iFrom) * iSampleIndex / iGridCount);
	const dGridMinutes = (iTo - iFrom) / iGridCount / 60000;
	const fnSource = (sId, fnValue, sLabel, sColor, bDashed = false) => ({
		id: sId, fn: fnValue, label: sLabel, color: sColor, dash: bDashed
	});
	const vTime = (sId, sLabel, sColor, sField = '', bDashed = false) => fnSource(sId, oPoint => visualTemp(oPoint, sField, sUnit), sLabel, sColor, bDashed);
	const fnNumber = (sId, sLabel, sColor, fnValue, bDashed = false) => fnSource(sId, fnValue, sLabel, sColor, bDashed);
	const aGroups = [];
	const fnBuild = (sTitle, sAxis, aDefinitions, bStep = false, sSection = 'heating') =>
	{
		aDefinitions = aDefinitions.filter(oDefinition => oDefinition.id && oResult.history.has(oDefinition.id));
		if (!aDefinitions.length)
		{
			return;
		}
		let aTimes = aGrid, aEvaluationTimes = aGrid, bExact = false;
		if (bStep)
		{
			const oEvents = new Set([iFrom, iTo]);
			for (const oDefinition of aDefinitions)
			{
				for (const oPoint of oResult.history.get(oDefinition.id) || [])
				{
					if (oPoint.time > iFrom && oPoint.time < iTo)
					{
						oEvents.add(oPoint.time);
					}
				}
			}
			// Exact change-driven plots for binary and thermostat data, bounded
			// to avoid generating enormous charts from attribute-only updates.
			const aOrderedTimes = [...oEvents].sort((iTimeA, iTimeB) => iTimeA - iTimeB).filter((vValue, iSampleIndex) => iSampleIndex === 0 || vValue === iTo || aDefinitions.some(oDefinition =>
			{
				const aSourcePoints = oResult.history.get(oDefinition.id);
				return oDefinition.fn(analysisPointAt(aSourcePoints, vValue)) !== oDefinition.fn(analysisPointAt(aSourcePoints, vValue - 0.001));
			}));
			if (aOrderedTimes.length <= 6000)
			{
				aTimes = [iFrom];
				aEvaluationTimes = [iFrom];
				for (const vValue of aOrderedTimes.slice(1))
				{
					aTimes.push(vValue, vValue);
					aEvaluationTimes.push(vValue - 0.001, vValue);
				}
				bExact = true;
			}
		}
		const aSeries = aDefinitions.map(oDefinition => ({ ...oDefinition, values: aEvaluationTimes.map(vValue => oDefinition.fn(analysisPointAt(oResult.history.get(oDefinition.id), vValue))) })).filter(oDefinition => oDefinition.values.some(Number.isFinite));
		if (aSeries.length)
		{
			aGroups.push({
				title: sTitle, axis: sAxis, times: aTimes, series: aSeries, exact: bExact, section: sSection
			});
		}
	};
	const aTemperatureDefinitions = [vTime(fnRole('supply'), htText('Vorlauf'), 'D97732'), vTime(fnRole('return'), htText('Rücklauf'), '277BB1'), vTime(fnRole('outdoor'), htText('Außen'), '64748B')];
	fnBuild(htText('Heizbetrieb · Temperaturen'), '°C', aTemperatureDefinitions);
	fnBuild(htText('Hydraulik · Volumenstrom'), 'l/h', [fnNumber(fnRole('flow'), htText('Durchfluss'), '278A9C', oPoint => flowLitresPerHour({ value: visualNumber(oPoint), unit: oPoint?.unit }))]);
	const aTemperatures = aGroups.find(oGroup => oGroup.title === htText('Heizbetrieb · Temperaturen')), oFlow = aGroups.find(oGroup => oGroup.title === htText('Hydraulik · Volumenstrom'));
	if (aTemperatures && oFlow)
	{
		aGroups.unshift({
			title: htText('Heizbetrieb · Temperaturen und Volumenstrom'), axis: '°C', secondaryAxis: 'l/h', times: aGrid, series: [...aTemperatures.series.map(vValue => ({ ...vValue, label: vValue.label + ' (°C)' })), ...oFlow.series.map(vValue => ({ ...vValue, label: vValue.label + ' (l/h)', secondary: true }))], exact: false
		});
	}
	fnBuild(htText('Modulation und Pumpenanzeige'), '%', [fnNumber(fnRole('burner_modulation'), oFuel.modulation, 'D97732', visualPercent), fnNumber(fnRole('pump_modulation'), htText('Pumpenanzeige'), '278A9C', visualPercent)]);
	const oBurner = fnRole('burner'), oModulation = fnRole('burner_modulation');
	fnBuild(htTemplate`${oFuel.burner} · Betriebszustand (0/1)`, '0 / 1', [fnNumber(oBurner || oModulation, oFuel.burner, 'D97732', oBurner ? oPoint => visualBinary(oPoint, oConfig, 'burner') : oPoint =>
	{
		const vValue = visualPercent(oPoint);
		return vValue === null ? null : Number(vValue > 0);
	})], true);
	fnBuild(htText('Warmwasser · Temperaturen'), '°C', [vTime(fnRole('storage_temperature'), htText('Speicher'), '277BB1'), vTime(fnRole('supply'), htText('Vorlauf'), 'D97732'), vTime(fnRole('storage_target'), htText('Speicher-Soll'), '64748B', fnRole('storage_target').startsWith('water_heater.') ? 'target' : '', true)], false, 'storage');
	fnBuild(htText('Warmwasser · erfasster Ladezustand (0/1)'), '0 / 1', [fnNumber(fnRole('charge'), htText('Ladezustand'), '277BB1', oPoint => visualBinary(oPoint, oConfig, 'charge'))], true, 'storage');
	const sPowerId = fnRole('electricity_power');
	fnBuild(htText('Elektrische Leistung · Sensor'), 'W', [fnNumber(sPowerId, htText('Leistung'), '278A9C', visualPower)], false, 'energy');
	const sGasId = fnRole('gas_today'), sElectricId = fnRole('electricity_today'), sGasUnit = oReport.gas?.unit, sElectricUnit = oReport.electricity?.unit;
	if (sGasUnit)
	{
		fnBuild(htTemplate`${oFuel.short} · Tageszähler`, sGasUnit, [fnNumber(sGasId, oFuel.counter, '537A5A', oPoint => visualCounter(oPoint, sGasUnit))], false, 'energy');
	}
	if (sElectricUnit)
	{
		fnBuild(htText('Strom · Tageszähler'), sElectricUnit, [fnNumber(sElectricId, htText('Stromzähler'), '537A5A', oPoint => visualCounter(oPoint, sElectricUnit))], false, 'energy');
	}
	const oAverage = visualHourlyPower(oResult.history.get(sElectricId) || [], iFrom, iTo);
	if (oAverage.values.some(Number.isFinite))
	{
		aGroups.push({
			title: htText('Elektrische Leistung · Stundenmittel aus Energiezähler'), axis: 'W', times: oAverage.times, series: [{ id: sElectricId, label: htText('Stundenmittel (berechnet)'), color: '537A5A', values: oAverage.values }], exact: true, section: 'energy'
		});
	}
	for (const [iRoomIndex, oRoom] of (oReport.rooms || []).entries())
	{
		const iPreviousCount = aGroups.length;
		const sActualId = oRoom.actualId || '', sTargetId = oRoom.targetId || '';
		fnBuild(`${oRoom.circuit} · ${oRoom.name}`, '°C', [vTime(sActualId, htText('Ist'), '278A9C', sActualId.startsWith('climate.') ? 'actual' : ''), vTime(sTargetId, htText('Soll'), 'D97732', sTargetId.startsWith('climate.') ? 'target' : '', true)], true, 'rooms');
		if (aGroups.length > iPreviousCount)
		{
			aGroups.at(-1).roomIndex = iRoomIndex;
		}
	}
	return { groups: aGroups, gridMinutes: dGridMinutes, powerId: sPowerId, hasPower: aGroups.some(oGroup => oGroup.title === htText('Elektrische Leistung · Sensor')) };
}
