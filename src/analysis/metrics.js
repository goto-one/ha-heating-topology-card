import { htMessage } from '../localization/i18n.js';
import { normalizeFuelType } from '../configuration/fuel.js';
import { finiteNumber } from '../core/helpers.js';
import { parseBinary, flowLitresPerHour } from '../process-data/entities.js';
import { analysisPointAt, analysisPointValid } from './history.js';
// Change-driven statistics: unknown states are never interpolated.
const HOUR = 3600000;
const MINUTE = 60000;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisNum
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read a finite numeric value from a valid historical state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisNum(oPoint)
{
	return analysisPointValid(oPoint) ? finiteNumber(oPoint.state) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisRound
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Round finite statistics while retaining missing values as null.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisRound(dValue, iDigits = 2)
{
	return Number.isFinite(dValue) ? Number(dValue.toFixed(iDigits)) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisPercent
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Accept a valid percentage only in the measured zero-to-one-hundred range.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisPercent(oPoint)
{
	const dValue = analysisNum(oPoint);
	return oPoint?.unit === '%' && dValue >= 0 && dValue <= 100 && dValue !== null ? dValue : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisFlow
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Convert the recorded flow value to litres per hour using its original unit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisFlow(oPoint)
{
	return flowLitresPerHour({ value: analysisNum(oPoint), unit: oPoint?.unit });
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisTemp
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Read a historical temperature and convert supported Fahrenheit values to Celsius.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisTemp(oPoint, sField, sFallbackUnit)
{
	if (!analysisPointValid(oPoint))
	{
		return null;
	}
	const dValue = sField ? oPoint[sField] : analysisNum(oPoint);
	const sUnit = (sField ? oPoint.tempUnit : oPoint.unit) || sFallbackUnit;
	return Number.isFinite(dValue) ? (['°C', 'C'].includes(sUnit) ? dValue : ['°F', 'F'].includes(sUnit) ? (dValue - 32) / 1.8 : null) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisBinary
// Date:         2026-12-29
// Return Value: boolean|null
// Comments:     Decode a historical binary state with the configured active and inactive values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisBinary(oPoint, oConfig, sKey)
{
	return analysisPointValid(oPoint) ? parseBinary(oPoint.state, oConfig.states?.[sKey + '_active'], oConfig.states?.[sKey + '_inactive']) : null;
}
// All changes in participating signals define intervals. Initial value is
// evaluated at the requested boundary, not the beginning of the loaded history.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisSegments
// Date:         2026-12-29
// Return Value: void
// Comments:     Visit intervals bounded by changes in participating signals within the requested window.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisSegments(oResult, aIds, iFrom, iTo, fnVisit)
{
	const aEntityIds = [...new Set(aIds.filter(Boolean))];
	const oTimes = new Set([iFrom, iTo]);
	for (const sId of aEntityIds)
	{
		for (const oPoint of oResult.history.get(sId) || [])
		{
			if (oPoint.time > iFrom && oPoint.time < iTo)
			{
				oTimes.add(oPoint.time);
			}
		}
	}
	const aTimes = [...oTimes].sort((iA, iB) => iA - iB);
	for (let iIndex = 0; iIndex < aTimes.length - 1; iIndex++)
	{
		fnVisit(sId => analysisPointAt(oResult.history.get(sId), aTimes[iIndex]), aTimes[iIndex + 1] - aTimes[iIndex], aTimes[iIndex]);
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisAccumulator
// Date:         2026-12-29
// Return Value: object
// Comments:     Create a time-weighted accumulator for finite samples and covered duration.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisAccumulator()
{
	let iDurationMs = 0;
	let dWeightedSum = 0;
	let dMinimum = Infinity;
	let dMaximum = -Infinity;
	return {
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     add
		// Date:         2026-12-29
		// Return Value: void
		// Comments:     Accumulate a finite measurement for a positive interval and update extrema.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		add(dValue, iIntervalMs)
		{
			if (Number.isFinite(dValue) && iIntervalMs > 0)
			{
				iDurationMs += iIntervalMs;
				dWeightedSum += dValue * iIntervalMs;
				dMinimum = Math.min(dMinimum, dValue);
				dMaximum = Math.max(dMaximum, dValue);
			}
		},
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		// Function:     result
		// Date:         2026-12-29
		// Return Value: object
		// Comments:     Return rounded weighted mean, extrema and valid measurement hours.
		//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
		result()
		{
			return {
				mean: analysisRound(iDurationMs ? dWeightedSum / iDurationMs : null),
				min: analysisRound(iDurationMs ? dMinimum : null),
				max: analysisRound(iDurationMs ? dMaximum : null),
				hours: analysisRound(iDurationMs / HOUR, 3),
			};
		},
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisDurationStats
// Date:         2026-12-29
// Return Value: object
// Comments:     Summarize complete phases in minutes and count them in duration buckets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisDurationStats(aDurationsMs)
{
	const aMinutes = aDurationsMs.map(iDuration => iDuration / MINUTE).sort((dA, dB) => dA - dB);
	const iCount = aMinutes.length;
	const aBuckets = [['0–10', 0, 10], ['10–30', 10, 30], ['30–60', 30, 60], ['60–90', 60, 90], ['90+', 90, Infinity]];
	return {
		count: iCount,
		mean: analysisRound(iCount ? aMinutes.reduce((dSum, dValue) => dSum + dValue, 0) / iCount : null, 1),
		min: analysisRound(aMinutes[0], 1),
		max: analysisRound(aMinutes.at(-1), 1),
		median: analysisRound(iCount ? (aMinutes[(iCount - 1) >> 1] + aMinutes[iCount >> 1]) / 2 : null, 1),
		histogram: aBuckets.map(([sLabel, dLow, dHigh]) => ({ label: sLabel, count: aMinutes.filter(dValue => dValue >= dLow && dValue < dHigh).length })),
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCounter
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Sum observed positive counter changes without bridging unknown states or resets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisCounter(oResult, sId, iFrom, iTo)
{
	const aPoints = oResult.history.get(sId) || [];
	let oPrevious = analysisPointAt(aPoints, iFrom);
	let dIncrease = 0;
	let iPairs = 0;
	let iResets = 0;
	let sUnit = '';
	let bGap = false;
	for (const oPoint of aPoints)
	{
		if (oPoint.time <= iFrom || oPoint.time > iTo)
		{
			continue;
		}
		const dCurrent = analysisNum(oPoint);
		const dPrevious = analysisNum(oPrevious);
		if (dCurrent === null || dCurrent < 0 || !oPoint.unit)
		{
			bGap = true;
			oPrevious = oPoint;
			continue;
		}
		if (sUnit && sUnit !== oPoint.unit)
		{
			return null;
		}
		sUnit = oPoint.unit;
		if (dPrevious !== null && dPrevious >= 0 && oPrevious.unit === sUnit)
		{
			if (dCurrent >= dPrevious)
			{
				dIncrease += dCurrent - dPrevious;
				iPairs++;
			}
			else
			{
				iResets++;
			}
		}
		else
		{
			bGap = true;
		}
		oPrevious = oPoint;
	}
	return iPairs || iResets ? {
		increase: analysisRound(dIncrease, 3), unit: sUnit, resets: iResets, gap: bGap, pairs: iPairs
	} : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisRoomSources
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Resolve the configured room measurement or an available climate emitter attribute.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisRoomSources(oRoom, sKind)
{
	const sId = sKind === 'actual' ? oRoom.temperature_entity : oRoom.target_entity;
	if (sId)
	{
		return { id: sId, field: sId.startsWith('climate.') ? sKind : '' };
	}
	const aClimateEmitters = oRoom.emitters.filter(oEmitter => oEmitter.entity?.startsWith('climate.'));
	const oEmitter = aClimateEmitters.find(oEmitter => oEmitter.type === 'radiator') || aClimateEmitters[0];
	return oEmitter ? { id: oEmitter.entity, field: sKind } : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisEmitter
// Date:         2026-12-29
// Return Value: object
// Comments:     Calculate known and active heating-surface time from recorded switch or HVAC states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisEmitter(oResult, oEmitter, iFrom, iTo)
{
	let iKnownMs = 0;
	let iActiveMs = 0;
	const sId = oEmitter.switch_entity || oEmitter.entity;
	analysisSegments(oResult, [sId], iFrom, iTo, (fnAt, iIntervalMs) =>
	{
		const oPoint = fnAt(sId);
		if (!analysisPointValid(oPoint))
		{
			return;
		}
		let bOn = null;
		if (oEmitter.switch_entity || !sId?.startsWith('climate.'))
		{
			bOn = parseBinary(oPoint.state, oEmitter.active_value, oEmitter.inactive_value);
		}
		else if (oPoint.state === 'off')
		{
			bOn = false;
		}
		else if (oPoint.action === 'heating')
		{
			bOn = true;
		}
		else if (['idle', 'off'].includes(oPoint.action))
		{
			bOn = false;
		}
		if (bOn !== null)
		{
			iKnownMs += iIntervalMs;
			if (bOn)
			{
				iActiveMs += iIntervalMs;
			}
		}
	});
	return { name: oEmitter.name, id: sId, activeHours: iKnownMs ? analysisRound(iActiveMs / HOUR) : null, knownHours: analysisRound(iKnownMs / HOUR) };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisRoom
// Date:         2026-12-29
// Return Value: object
// Comments:     Calculate actual, target and paired room temperature statistics and heating-surface times.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisRoom(oResult, oRoom, iFrom, iTo, sTemperatureUnit)
{
	const oActualSource = analysisRoomSources(oRoom, 'actual');
	const oTargetSource = analysisRoomSources(oRoom, 'target');
	const oActual = analysisAccumulator();
	const oTarget = analysisAccumulator();
	const oDelta = analysisAccumulator();
	let iBelowMs = 0;
	let iAboveMs = 0;
	analysisSegments(oResult, [oActualSource?.id, oTargetSource?.id], iFrom, iTo, (fnAt, iIntervalMs) =>
	{
		const dActual = analysisTemp(fnAt(oActualSource?.id), oActualSource?.field, sTemperatureUnit);
		const dTarget = analysisTemp(fnAt(oTargetSource?.id), oTargetSource?.field, sTemperatureUnit);
		oActual.add(dActual, iIntervalMs);
		oTarget.add(dTarget, iIntervalMs);
		if (Number.isFinite(dActual) && Number.isFinite(dTarget))
		{
			oDelta.add(dActual - dTarget, iIntervalMs);
			if (dActual < dTarget)
			{
				iBelowMs += iIntervalMs;
			}
			if (dActual > dTarget)
			{
				iAboveMs += iIntervalMs;
			}
		}
	});
	const aEmitters = oRoom.emitters.map(oEmitter => analysisEmitter(oResult, oEmitter, iFrom, iTo));
	return {
		name: oRoom.name,
		actual: oActual.result(),
		target: oTarget.result(),
		delta: oDelta.result(),
		actualId: oActualSource?.id || '',
		targetId: oTargetSource?.id || '',
		belowHours: analysisRound(iBelowMs / HOUR),
		aboveHours: analysisRound(iAboveMs / HOUR),
		emitters: aEmitters,
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisSourceCoverage
// Date:         2026-12-29
// Return Value: object
// Comments:     Count recorded points and valid hours for one data source.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisSourceCoverage(oResult, oSource, iFrom, iTo)
{
	const aPoints = (oResult.history.get(oSource.id) || []).filter(oPoint => oPoint.time >= iFrom && oPoint.time <= iTo && !oPoint.synthetic);
	let dHours = 0;
	analysisSegments(oResult, [oSource.id], iFrom, iTo, (fnAt, iIntervalMs) =>
	{
		if (analysisPointValid(fnAt(oSource.id)))
		{
			dHours += iIntervalMs / HOUR;
		}
	});
	return { ...oSource, points: aPoints.length, hours: analysisRound(dHours), last: analysisPointAt(oResult.history.get(oSource.id), iTo) };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCircuitSettings
// Date:         2026-12-29
// Return Value: Array
// Comments:     Calculate time-weighted historical heating circuit parameters.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisCircuitSettings(oResult, oConfig, iFrom, iTo, sUnit)
{
	return oConfig.circuits.flatMap(oCircuit => [
		[oCircuit.room_target_entity, htMessage('Raum-Soll'), '°C'],
		[oCircuit.level_entity, htMessage('Niveau'), 'K'],
		[oCircuit.slope_entity, htMessage('Neigung'), ''],
	].filter(aDefinition => aDefinition[0]).map(([sId, sLabel, sUnitLabel]) =>
	{
		const oAccumulator = analysisAccumulator();
		analysisSegments(oResult, [sId], iFrom, iTo, (fnAt, iIntervalMs) =>
		{
			const oPoint = fnAt(sId);
			oAccumulator.add(sLabel === 'Raum-Soll' ? analysisTemp(oPoint, sId.startsWith('climate.') ? 'target' : '', sUnit) : analysisNum(oPoint), iIntervalMs);
		});
		return { name: oCircuit.name + ' · ' + sLabel, unit: sUnitLabel, stats: oAccumulator.result() };
	}));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisSampleSeries
// Date:         2026-12-29
// Return Value: object
// Comments:     Sample historical state values on the existing bounded overview time grid.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisSampleSeries(oResult, oDefinitions, iFrom, iTo)
{
	const oSeries = Object.fromEntries(Object.keys(oDefinitions).map(sKey => [sKey, []]));
	const iSamples = Math.min(240, Math.max(2, Math.ceil((iTo - iFrom) / 900000)));
	for (let iIndex = 0; iIndex <= iSamples; iIndex++)
	{
		const iTime = iFrom + (iTo - iFrom) * iIndex / iSamples;
		for (const [sKey, [sId, fnRead]] of Object.entries(oDefinitions))
		{
			oSeries[sKey].push(fnRead(analysisPointAt(oResult.history.get(sId), iTime)));
		}
	}
	return oSeries;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analyzeHistory
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Aggregate one history window into the stable analysis report schema.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analyzeHistory(oResult, oConfig, oHass, iFrom = oResult.start, iTo = oResult.end)
{
	if (iFrom < oResult.start || iTo > oResult.end || iFrom >= iTo)
	{
		return null;
	}
	const oEntities = oConfig.entities;
	const sUnit = oHass?.config?.unit_system?.temperature || '°C';
	const oDefinitions = {
		outdoor: [oEntities.outdoor, oPoint => analysisTemp(oPoint, '', sUnit)],
		supply: [oEntities.supply, oPoint => analysisTemp(oPoint, '', sUnit)],
		return: [oEntities.return, oPoint => analysisTemp(oPoint, '', sUnit)],
		flow: [oEntities.flow, analysisFlow],
		pump: [oEntities.pump_modulation, analysisPercent],
		modulation: [oEntities.burner_modulation, analysisPercent],
		storage: [oEntities.storage_temperature, oPoint => analysisTemp(oPoint, '', sUnit)],
	};
	const oAccumulators = Object.fromEntries(Object.keys(oDefinitions).map(sKey => [sKey, analysisAccumulator()]));
	const oModes = Object.fromEntries(['heating', 'storage', 'unknown'].map(sKey => [sKey, {
		hours: 0, burner: 0, burnerKnown: 0, flow: analysisAccumulator(), supply: analysisAccumulator()
	}]));
	const oSpread = analysisAccumulator();
	const oThermal = analysisAccumulator();
	const oActiveModulation = analysisAccumulator();
	const aRuns = [];
	const aPauses = [];
	let iStarts = 0;
	let iKnownMs = 0;
	let iOnMs = 0;
	let bPreviousBurner = null;
	let iLastStart = null;
	const sBurnerId = oEntities.burner || oEntities.burner_modulation;
	const aAllIds = [...Object.values(oDefinitions).map(aDefinition => aDefinition[0]), sBurnerId, oEntities.charge];
	analysisSegments(oResult, aAllIds, iFrom, iTo, (fnAt, iIntervalMs, iTime) =>
	{
		const oValues = Object.fromEntries(Object.entries(oDefinitions).map(([sKey, [sId, fnRead]]) => [sKey, fnRead(fnAt(sId))]));
		for (const sKey of Object.keys(oValues))
		{
			oAccumulators[sKey].add(oValues[sKey], iIntervalMs);
		}
		const bCharge = analysisBinary(fnAt(oEntities.charge), oConfig, 'charge');
		const sMode = bCharge === true ? 'storage' : bCharge === false ? 'heating' : 'unknown';
		const oMode = oModes[sMode];
		oMode.hours += iIntervalMs;
		oMode.flow.add(oValues.flow, iIntervalMs);
		oMode.supply.add(oValues.supply, iIntervalMs);
		// "heating" denotes confirmed non-storage route, not heat demand.
		if (Number.isFinite(oValues.supply) && Number.isFinite(oValues.return))
		{
			const dDifference = oValues.supply - oValues.return;
			oSpread.add(dDifference, iIntervalMs);
			if (Number.isFinite(oValues.flow))
			{
				oThermal.add(1.163 * oValues.flow / 1000 * dDifference, iIntervalMs);
			}
		}
		const bBurner = oEntities.burner ? analysisBinary(fnAt(sBurnerId), oConfig, 'burner') : oValues.modulation === null ? null : oValues.modulation > 0;
		if (bBurner !== null)
		{
			iKnownMs += iIntervalMs;
			oMode.burnerKnown += iIntervalMs;
			if (bBurner)
			{
				iOnMs += iIntervalMs;
				oMode.burner += iIntervalMs;
				oActiveModulation.add(oValues.modulation, iIntervalMs);
			}
		}
		if (bBurner !== bPreviousBurner)
		{
			if (bPreviousBurner !== null && bBurner !== null)
			{
				if (bBurner)
				{
					iStarts++;
					if (iLastStart !== null)
					{
						aPauses.push(iTime - iLastStart);
					}
				}
				else if (iLastStart !== null)
				{
					aRuns.push(iTime - iLastStart);
				}
				iLastStart = iTime;
			}
			else
			{
				iLastStart = null;
			}
			bPreviousBurner = bBurner;
		}
	});
	const aSources = oResult.inventory.entries.map(oSource => analysisSourceCoverage(oResult, oSource, iFrom, iTo));
	const aSettings = analysisCircuitSettings(oResult, oConfig, iFrom, iTo, sUnit);
	const oSeries = analysisSampleSeries(oResult, oDefinitions, iFrom, iTo);
	return {
		fuelType: normalizeFuelType(oConfig.fuel_type),
		boilerName: oConfig.boiler_name || '', // Keep the neutral fallback language-independent in cached reports.
		start: iFrom,
		end: iTo,
		hours: (iTo - iFrom) / HOUR,
		metrics: Object.fromEntries(Object.entries(oAccumulators).map(([sKey, oAccumulator]) => [sKey, oAccumulator.result()])),
		spread: oSpread.result(),
		thermal: oThermal.result(),
		activeMod: oActiveModulation.result(),
		burner: {
			source: sBurnerId,
			starts: iKnownMs ? iStarts : null,
			runtime: iKnownMs ? analysisRound(iOnMs / HOUR) : null,
			off: iKnownMs ? analysisRound((iKnownMs - iOnMs) / HOUR) : null,
			coverage: analysisRound(100 * iKnownMs / (iTo - iFrom), 1),
			runs: analysisDurationStats(aRuns),
			pauses: analysisDurationStats(aPauses),
		},
		modes: Object.fromEntries(Object.entries(oModes).map(([sKey, oMode]) => [sKey, { hours: analysisRound(oMode.hours / HOUR), burner: oMode.burnerKnown ? analysisRound(oMode.burner / HOUR) : null, flow: oMode.flow.result(), supply: oMode.supply.result() }])),
		gas: analysisCounter(oResult, oEntities.gas_today, iFrom, iTo),
		electricity: analysisCounter(oResult, oEntities.electricity_today, iFrom, iTo),
		rooms: oConfig.circuits.flatMap(oCircuit => oCircuit.rooms.map(oRoom => ({ ...analysisRoom(oResult, oRoom, iFrom, iTo, sUnit), circuit: oCircuit.name }))),
		sources: aSources,
		omitted: oResult.inventory.omitted,
		settings: aSettings,
		series: oSeries,
	};
}
// Equal-length raw windows. No inferred causal effect or weather correction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     compareHistory
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Compare equal-length windows within the snapshot without inferring causality.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function compareHistory(oResult, oConfig, oHass, iSplit)
{
	const iDuration = Math.min(iSplit - oResult.start, oResult.end - iSplit);
	if (!Number.isFinite(iDuration) || iDuration < 60000)
	{
		return null;
	}
	return { before: analyzeHistory(oResult, oConfig, oHass, iSplit - iDuration, iSplit), after: analyzeHistory(oResult, oConfig, oHass, iSplit, iSplit + iDuration) };
}
