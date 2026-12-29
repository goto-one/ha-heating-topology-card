import { htText, htTemplate, htLocale } from '../localization/i18n.js';
import { finiteNumber, formatValue } from '../core/helpers.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Daily consumption history. HA's configured time zone determines calendar
// days; a wall-clock comparison is not a fixed 24-hour subtraction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyClock
// Date:         2026-12-29
// Return Value: number
// Comments:     Map a timestamp to its wall-clock fields in the configured time zone.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyClock(iTime, oFormat)
{
	const oParts = Object.fromEntries(oFormat.formatToParts(iTime).filter(oPart => oPart.type !== 'literal').map(oPart => [oPart.type, Number(oPart.value)]));
	return Date.UTC(oParts.year, oParts.month - 1, oParts.day, oParts.hour, oParts.minute, oParts.second);
}
// Find exact local time, using the earlier occurrence in a repeated hour.
// A nonexistent clock time (spring transition) is deliberately unavailable.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyLocalTime
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Resolve a local time with daylight-saving handling and reject nonexistent times.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyLocalTime(iWall, oFormat)
{
	const aOffsets = new Set([-36, -12, 0, 12, 36].map(iHour =>
	{
		const iProbe = iWall + iHour * 3600000;
		return energyClock(iProbe, oFormat) - iProbe;
	}));
	const aMatches = [...aOffsets].map(iOffset => iWall - iOffset).filter(iTime => energyClock(iTime, oFormat) === iWall);
	return aMatches.length ? Math.min(...aMatches) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyDay
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Determine today, yesterday and the matching prior wall-clock cutoff.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function energyDay(iNow, sZone)
{
	try
	{
		const oFormat = new Intl.DateTimeFormat('en-GB', {
			timeZone: sZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
		});
		const iWall = energyClock(iNow, oFormat);
		const iMidnight = Math.floor(iWall / 86400000) * 86400000;
		const iToday = energyLocalTime(iMidnight, oFormat);
		const iYesterday = energyLocalTime(iMidnight - 86400000, oFormat);
		if (iToday === null || iYesterday === null)
		{
			return null;
		}
		const iCutoff = energyLocalTime(iWall - 86400000, oFormat);
		const sTime = new Date(iWall).toISOString().slice(11, 16);
		return { today: iToday, yesterday: iYesterday, cutoff: iCutoff, time: sTime };
	}
	catch (oError)
	{
		return null;
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyHistoryPath
// Date:         2026-12-29
// Return Value: string
// Comments:     Build the daily counter history request including the opening boundary.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function energyHistoryPath(aEntities, oDay)
{
	// Include a small interval before midnight so a synthetic opening state
	// from the preceding day cannot masquerade as a recorded daily value.
	const sStart = new Date(oDay.yesterday - 1000).toISOString();
	const sEnd = new Date(oDay.today).toISOString();
	return `history/period/${encodeURIComponent(sStart)}?filter_entity_id=${encodeURIComponent(aEntities.join(','))}&end_time=${encodeURIComponent(sEnd)}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parseEnergyHistory
// Date:         2026-12-29
// Return Value: Map
// Comments:     Extract and sort the relevant prior-day counter states from Recorder history.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function parseEnergyHistory(vHistory, aEntities, oDay)
{
	if (!Array.isArray(vHistory) || vHistory.some(vRow => !Array.isArray(vRow)))
	{
		throw new Error(htText('Ungültiger HA-Verlauf'));
	}
	const oHistory = new Map(aEntities.map(sId => [sId, []]));
	for (const aRows of vHistory)
	{
		for (const oRow of aRows)
		{
			if (!oHistory.has(oRow?.entity_id))
			{
				continue;
			}
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime < oDay.yesterday || iTime >= oDay.today)
			{
				continue;
			}
			oHistory.get(oRow.entity_id).push({ time: iTime, value: finiteNumber(oRow.state), unit: String(oRow.attributes?.unit_of_measurement ?? '') });
		}
	}
	for (const aRows of oHistory.values())
	{
		aRows.sort((oA, oB) => oA.time - oB.time);
	}
	return oHistory;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyDeltaDigits
// Date:         2026-12-29
// Return Value: number
// Comments:     Select consumption delta precision from the measured unit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyDeltaDigits(sUnit)
{
	return String(sUnit).trim().toLowerCase() === 'kwh' ? 3 : 2;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     roundEnergy
// Date:         2026-12-29
// Return Value: number
// Comments:     Round a signed energy delta symmetrically and suppress negative zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function roundEnergy(dValue, iDigits)
{
	const iScale = 10 ** iDigits;
	const dRounded = Math.round(Math.abs(dValue) * iScale) / iScale;
	return dRounded === 0 ? 0 : Math.sign(dValue) * dRounded;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     compareEnergy
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Compare the live daily counter against a valid prior-day sample at the same local time.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function compareEnergy(oMeasurement, oState, aHistory, oDay)
{
	if (!oDay || oDay.cutoff === null || !Array.isArray(aHistory) || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0 || !oMeasurement.unit)
	{
		return null;
	}
	const iCurrent = Date.parse(oState?.last_updated || oState?.last_changed);
	if (!Number.isFinite(iCurrent) || iCurrent < oDay.today)
	{
		return null;
	}
	const oPrevious = aHistory.findLast(oRow => oRow.time <= oDay.cutoff);
	if (!oPrevious || !Number.isFinite(oPrevious.value) || oPrevious.value < 0 || oPrevious.unit !== oMeasurement.unit)
	{
		return null;
	}
	const dDelta = oMeasurement.value - oPrevious.value;
	if (!Number.isFinite(dDelta))
	{
		return null;
	}
	const dRounded = roundEnergy(dDelta, energyDeltaDigits(oMeasurement.unit));
	const dPercent = oPrevious.value === 0 ? null : dDelta / oPrevious.value * 100;
	return {
		previous: oPrevious.value, delta: dRounded, percent: Number.isFinite(dPercent) ? roundEnergy(dPercent, 1) : null, unit: oMeasurement.unit, time: oDay.time, sample: oPrevious.time
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyComparisonLabel
// Date:         2026-12-29
// Return Value: object
// Comments:     Format daily comparison text, direction and explanation for display.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function energyComparisonLabel(oComparison)
{
	if (!oComparison)
	{
		return { text: htText('Vortag: —'), kind: 'neutral', title: htText('Kein gültiger Vergleichswert zur gleichen Uhrzeit am Vortag verfügbar.') };
	}
	const fnSigned = (dValue, iDigits) => `${dValue > 0 ? '+' : dValue < 0 ? '−' : ''}${new Intl.NumberFormat(htLocale(), { maximumFractionDigits: iDigits }).format(Math.abs(dValue))}`;
	const iDigits = energyDeltaDigits(oComparison.unit);
	const sDelta = `${fnSigned(oComparison.delta, iDigits)} ${oComparison.unit}`;
	const sPercent = oComparison.percent === null ? '— %' : `${fnSigned(oComparison.percent, 1)} %`;
	return { text: `${sDelta} (${sPercent})`, kind: (oComparison.delta || oComparison.percent) > 0 ? 'more' : (oComparison.delta || oComparison.percent) < 0 ? 'less' : 'neutral', title: htTemplate`Gestern bis ${oComparison.time} Uhr: ${formatValue({ value: oComparison.previous, unit: oComparison.unit }, iDigits)} · Heute minus gestern: ${sDelta} (${sPercent})${oComparison.percent === null ? htText(' · Prozent bei Referenzwert 0 nicht definiert') : ''}` };
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight request per card, both sensors batched. Daily snapshots are
// refreshed hourly (retry failures/empty history after five minutes), while
// the comparison is evaluated locally every minute. No service writes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export class EnergyHistory
{
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     constructor
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Initialize the daily counter cache with its callback and clock.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	constructor(fnChanged, fnNow = Date.now)
	{
		this._fnChanged = fnChanged;
		this._fnNow = fnNow;
		this.clear();
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     clear
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Invalidate active requests and reset cached daily history.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	clear()
	{
		this._sKey = '';
		this._oHistory = null;
		this._oRequest = null;
		this._iRetry = 0;
		this._sDayKey = '';
		this._oDay = null;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     update
	// Date:         2026-12-29
	// Return Value: object|null
	// Comments:     Maintain bounded daily counter history and return the current comparison context.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	update(oConfig, oHass, bEnabled)
	{
		if (!bEnabled || !oConfig.show_energy_comparison || typeof oHass?.callApi !== 'function')
		{
			this.clear();
			return null;
		}
		const aEntities = [...new Set([oConfig.entities.gas_today, oConfig.entities.electricity_today].filter(sId => typeof sId === 'string' && sId.includes('.')))].sort();
		const sZone = oHass.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
		const iNow = this._fnNow();
		const iMinute = Math.floor(iNow / 60000) * 60000;
		const sDayKey = `${sZone}:${iMinute}`;
		if (this._sDayKey !== sDayKey)
		{
			this._oDay = energyDay(iMinute, sZone);
			this._sDayKey = sDayKey;
		}
		const oDay = this._oDay;
		if (!aEntities.length || !oDay)
		{
			this.clear();
			return null;
		}
		const sKey = JSON.stringify([sZone, oDay.yesterday, aEntities]);
		if (sKey !== this._sKey)
		{
			this.clear();
			this._sKey = sKey;
			this._sDayKey = sDayKey;
			this._oDay = oDay;
		}
		if (!this._oRequest && iNow >= this._iRetry)
		{
			const oRequest = {};
			this._oRequest = oRequest;
			// Store the token before starting the async call, including sync errors.
			Promise.resolve().then(() => this._oRequest === oRequest ? oHass.callApi('GET', energyHistoryPath(aEntities, oDay)) : null).then(vResult =>
			{
				if (this._oRequest !== oRequest)
				{
					return;
				}
				this._oHistory = parseEnergyHistory(vResult, aEntities, oDay);
				this._iRetry = this._fnNow() + ([...this._oHistory.values()].some(aRows => !aRows.length) ? 300000 : 3600000);
			}).catch(() =>
			{
				if (this._oRequest !== oRequest)
				{
					return;
				}
				this._oHistory = null;
				this._iRetry = this._fnNow() + 300000;
			}).finally(() =>
			{
				if (this._oRequest !== oRequest)
				{
					return;
				}
				this._oRequest = null;
				this._fnChanged();
			});
		}
		return { day: oDay, history: this._oHistory };
	}
}
