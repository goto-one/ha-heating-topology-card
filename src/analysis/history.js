import { htMessage } from '../localization/i18n.js';
import { finiteNumber } from '../core/helpers.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Analysis: bounded, read-only Recorder access using the logged-in
// HA session. Discover relevant live entities, without guessing their roles.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export const ANALYSIS_DAY_MS = 86400000;
export const ANALYSIS_SOURCE_LIMIT = 300;
const ANALYSIS_ROW_LIMIT = 350000;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisDiscoveryRole
// Date:         2026-12-29
// Return Value: string
// Comments:     Classify relevant context entities by domain and metadata without assigning measured roles.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisDiscoveryRole(sId, oState)
{
	const oAttr = oState?.attributes || {};
	const sClass = String(oAttr.device_class || '').toLowerCase();
	const sLabel = `${sId} ${oAttr.friendly_name || ''}`.toLowerCase();
	const sDomain = sId.split('.')[0];
	if (sDomain === 'binary_sensor' && (sClass === 'window' || /fenster|window/.test(sLabel)))
	{
		return 'window';
	}
	if (sDomain === 'sensor' && (sClass === 'irradiance' || /solarstrahlung|sonneneinstrahlung|irradiance/.test(sLabel)))
	{
		return 'solar';
	}
	if (sDomain === 'sensor' && sClass === 'humidity')
	{
		return 'humidity';
	}
	if (sDomain === 'sensor' && sClass === 'temperature')
	{
		return 'temperature';
	}
	if (sDomain === 'climate')
	{
		return 'climate';
	}
	if (['sensor', 'binary_sensor', 'number', 'input_number', 'switch', 'water_heater'].includes(sDomain) && /heiz|heating|vitodens|vicare|viessmann|boiler|brenner|burner|radiator|thermostat|vorlauf|rücklauf|ruecklauf|warmwasser|hot.?water|dhw|hydraul|volumenstrom|circulation|pumpen|heizkurve|heating.?curve|gasverbrauch|gas_consumption|ölverbrauch|oelverbrauch|oil_consumption|pelletverbrauch|pellet_consumption|holzverbrauch|wood_consumption|brennstoffverbrauch|fuel_consumption/.test(sLabel))
	{
		return 'context';
	}
	return '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisInventory
// Date:         2026-12-29
// Return Value: object
// Comments:     Collect configured sources first and prioritize optional context within the source limit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisInventory(oConfig, oHass)
{
	const oStates = oHass?.states || {};
	const oEntries = new Map();
	const fnAdd = (sId, sRole, bConfigured) =>
	{
		if (typeof sId !== 'string' || !/^[a-z_]+\.[a-z0-9_]+$/.test(sId))
		{
			return;
		}
		if (!oEntries.has(sId))
		{
			oEntries.set(sId, { id: sId, name: String(oStates[sId]?.attributes?.friendly_name || sId), roles: [], configured: bConfigured });
		}
		const oEntry = oEntries.get(sId);
		if (!oEntry.roles.includes(sRole))
		{
			oEntry.roles.push(sRole);
		}
	};
	for (const [sKey, sId] of Object.entries(oConfig.entities || {}))
	{
		fnAdd(sId, sKey, true);
	}
	for (const oCircuit of oConfig.circuits || [])
	{
		for (const sKey of ['pump_entity', 'flow_entity', 'supply_entity', 'return_entity', 'room_target_entity', 'level_entity', 'slope_entity'])
		{
			fnAdd(oCircuit[sKey], sKey, true);
		}
		for (const oRoom of oCircuit.rooms || [])
		{
			fnAdd(oRoom.temperature_entity, 'room_temperature', true);
			fnAdd(oRoom.target_entity, 'room_target', true);
			for (const oEmitter of oRoom.emitters || [])
			{
				fnAdd(oEmitter.entity, 'emitter', true);
				fnAdd(oEmitter.switch_entity, 'output', true);
			}
		}
	}
	for (const sId of String(oConfig.advisor_extra_entities || '').split(/[\s,;]+/))
	{
		fnAdd(sId, 'manual_context', true);
	}
	if (oConfig.advisor_discovery !== false)
	{
		for (const [sId, oState] of Object.entries(oStates).sort(([sA], [sB]) => sA.localeCompare(sB)))
		{
			const sRole = analysisDiscoveryRole(sId, oState);
			if (sRole)
			{
				fnAdd(sId, sRole, false);
			}
		}
	}
	const aAll = [...oEntries.values()];
	// Prioritize explicitly assigned entities and context needed by the engine.
	const fnPriority = oEntry => oEntry.configured ? 0 : oEntry.roles.some(sRole => ['window', 'solar'].includes(sRole)) ? 1 : 2;
	aAll.sort((oA, oB) => fnPriority(oA) - fnPriority(oB));
	return { entries: aAll.slice(0, ANALYSIS_SOURCE_LIMIT), omitted: Math.max(0, aAll.length - ANALYSIS_SOURCE_LIMIT), criticalOmitted: aAll.slice(ANALYSIS_SOURCE_LIMIT).filter(oSource => fnPriority(oSource) < 2).length };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisHistoryPath
// Date:         2026-12-29
// Return Value: string
// Comments:     Build a bounded read-only Recorder history URL retaining climate attributes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisHistoryPath(aIds, iStart, iEnd)
{
	// Do not request minimal_response or no_attributes: climate actual/target
	// temperatures and HVAC mode are historical attributes, not current values.
	return `history/period/${encodeURIComponent(new Date(iStart).toISOString())}?filter_entity_id=${encodeURIComponent(aIds.join(','))}&end_time=${encodeURIComponent(new Date(iEnd).toISOString())}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisAppendHistory
// Date:         2026-12-29
// Return Value: number
// Comments:     Append permitted history points and explicit missing markers for each independent window.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisAppendHistory(oMap, vRows, aIds, iStart, iEnd)
{
	if (!Array.isArray(vRows) || vRows.some(vRow => !Array.isArray(vRow)))
	{
		throw new Error(htMessage('Ungültige History-Antwort'));
	}
	const oAllowed = new Set(aIds);
	let iCount = 0;
	// Each independently fetched window needs its own opening state. Missing
	// windows must not inherit values from older recorder chunks.
	for (const sId of aIds)
	{
		oMap.get(sId).push({ time: iStart, state: 'unknown', unit: '', synthetic: true });
	}
	for (const aRows of vRows)
	{
		for (const oRow of aRows)
		{
			if (!oAllowed.has(oRow?.entity_id))
			{
				continue;
			}
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime >= iEnd)
			{
				continue;
			}
			const oAttrs = oRow.attributes || {};
			// Store only the analysis attributes, never arbitrary HA metadata.
			const oPoint = {
				time: Math.max(iTime, iStart), state: String(oRow.state ?? ''), unit: String(oAttrs.unit_of_measurement ?? ''), actual: finiteNumber(oAttrs.current_temperature), target: finiteNumber(oAttrs.temperature), action: String(oAttrs.hvac_action ?? ''), tempUnit: String(oAttrs.temperature_unit ?? ''), vicareMode: String(oAttrs.active_vicare_mode ?? '')
			};
			oMap.get(oRow.entity_id).push(oPoint);
			iCount++;
		}
	}
	return iCount;
}
// Return the last recorded state at or before the timestamp; unknown states
// remain unknown. Recorder histories are change-driven, not sample-driven.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisPointAt
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Find the last recorded state at or before a timestamp by binary search.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisPointAt(aPoints, iTime)
{
	let iLow = 0, iHigh = aPoints?.length || 0;
	while (iLow < iHigh)
	{
		const iMid = (iLow + iHigh) >>> 1;
		if (aPoints[iMid].time <= iTime)
		{
			iLow = iMid + 1;
		}
		else
		{
			iHigh = iMid;
		}
	}
	return iLow ? aPoints[iLow - 1] : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisPointValid
// Date:         2026-12-29
// Return Value: boolean
// Comments:     Reject empty, unknown and unavailable recorded states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisPointValid(oPoint)
{
	return !!oPoint && !['', 'unknown', 'unavailable'].includes(oPoint.state.toLowerCase());
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight analysis per card. Batches of 20 IDs and one day. Explicit
// requests only, Preserve the previous complete report until a new request succeeds.
// Limits fail closed: never silently analyze a truncated core load.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export class AnalysisHistory
{
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     constructor
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Initialize the history loader with its change callback and clock.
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
	// Comments:     Invalidate active requests and reset history and progress state.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	clear()
	{
		this._oToken = null;
		this.result = null;
		this.status = 'idle';
		this.progress = '';
		this.phase = '';
		this.error = '';
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     cancel
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Cancel the active request while retaining the last successful snapshot.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	cancel()
	{
		if (this.status === 'loading')
		{
			this._oToken = null;
			this.status = this.result ? 'ready' : 'idle';
			this.progress = '';
			this.phase = '';
			this.error = '';
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _fetch
	// Date:         2026-12-29
	// Return Value: Promise<any>
	// Comments:     Read the HA history endpoint with a bounded timeout.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	async _fetch(oHass, sPath)
	{
		let iTimer;
		try
		{
			return await Promise.race([Promise.resolve().then(() => oHass.callApi('GET', sPath)), new Promise((_, fnReject) =>
			{
				iTimer = setTimeout(() => fnReject(new Error('History timeout')), 45000);
			})]);
		}
		finally
		{
			clearTimeout(iTimer);
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     load
	// Date:         2026-12-29
	// Return Value: Promise<void>
	// Comments:     Read configured and optional context in bounded batches; commit only a complete result.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	async load(oConfig, oHass, iDays)
	{
		if (this.status === 'loading')
		{
			return;
		}
		const oInventory = analysisInventory(oConfig, oHass);
		const aIds = oInventory.entries.map(oEntry => oEntry.id);
		const iNow = this._fnNow();
		this.error = '';
		this.progress = '';
		this.phase = '';
		if (![1, 7, 30].includes(iDays) || typeof oHass?.callApi !== 'function' || !aIds.length)
		{
			this.status = 'error';
			this.error = htMessage('Keine zugeordneten Datenquellen oder kein HA-History-Zugriff verfügbar.');
			this._fnChanged();
			return;
		}
		const oToken = {};
		this._oToken = oToken;
		this.status = 'loading';
		this.phase = 'reading';
		const iEnd = iNow;
		const iStart = iEnd - iDays * ANALYSIS_DAY_MS;
		const oMap = new Map(aIds.map(sId => [sId, []]));
		const iTotal = iDays * (Math.ceil(oInventory.entries.filter(oSource => oSource.configured || oSource.roles.some(sSourceRole => ['window', 'solar'].includes(sSourceRole))).length / 20) + Math.ceil(oInventory.entries.filter(oSource => !oSource.configured && !oSource.roles.some(sSourceRole => ['window', 'solar'].includes(sSourceRole))).length / 20));
		let iDone = 0, iRows = 0;
		this.progress = `0 / ${iTotal}`;
		this._fnChanged();
		try
		{
			// Complete all essential signals before fetching optional context. If a
			// context-only batch hits the budget or is unavailable, discard that
			// entire batch (all days); never discard essential data silently.
			const fnCore = oSource => oSource.configured || oSource.roles.some(sSourceRole => ['window', 'solar'].includes(sSourceRole));
			const aCore = oInventory.entries.filter(fnCore).map(oSource => oSource.id);
			const aExtra = oInventory.entries.filter(oSource => !fnCore(oSource)).map(oSource => oSource.id);
			const aBatches = [];
			for (const [aGroup, bCore] of [[aCore, true], [aExtra, false]])
			{
				for (let iBatchStart = 0; iBatchStart < aGroup.length; iBatchStart += 20)
				{
					aBatches.push({ ids: aGroup.slice(iBatchStart, iBatchStart + 20), core: bCore });
				}
			}
			const iPackages = aBatches.length * iDays;
			let bSkipContext = false;
			for (const oBatch of aBatches)
			{
				if (this._oToken !== oToken)
				{
					return;
				}
				let iBatchRows = 0;
				try
				{
					if (bSkipContext && !oBatch.core)
					{
						throw new Error('Context limit');
					}
					for (let iFrom = iStart; iFrom < iEnd; iFrom += ANALYSIS_DAY_MS)
					{
						if (this._oToken !== oToken)
						{
							return;
						}
						const iTo = Math.min(iFrom + ANALYSIS_DAY_MS, iEnd);
						const vResult = await this._fetch(oHass, analysisHistoryPath(oBatch.ids, iFrom, iTo));
						if (this._oToken !== oToken)
						{
							return;
						}
						iBatchRows += analysisAppendHistory(oMap, vResult, oBatch.ids, iFrom, iTo);
						if (iRows + iBatchRows > ANALYSIS_ROW_LIMIT)
						{
							throw new Error(htMessage('Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.'));
						}
						this.progress = `${++iDone} / ${iPackages}`;
						this._fnChanged();
					}
					iRows += iBatchRows;
				}
				catch (oError)
				{
					if (this._oToken !== oToken)
					{
						return;
					}
					if (oBatch.core)
					{
						throw oError;
					}
					bSkipContext = true;
					for (const sId of oBatch.ids)
					{
						oMap.delete(sId);
					}
					oInventory.omitted += oBatch.ids.length;
				}
			}
			// Paint the processing status before sorting and synchronous metric calculation.
			this.phase = 'processing';
			this._fnChanged();
			await new Promise(fnResolve => setTimeout(fnResolve, 40));
			if (this._oToken !== oToken)
			{
				return;
			}
			oInventory.entries = oInventory.entries.filter(oSource => oMap.has(oSource.id));
			for (const [sId, aPoints] of oMap)
			{
				aPoints.sort((oA, oB) => oA.time - oB.time);
				// The actual opening state supersedes the same-time missing marker.
				oMap.set(sId, aPoints.filter((oPoint, iIndex) => aPoints[iIndex + 1]?.time !== oPoint.time));
			}
			this.result = {
				start: iStart, end: iEnd, inventory: oInventory, history: oMap, rows: iRows
			};
			this.status = 'ready';
		}
		catch (oError)
		{
			if (this._oToken !== oToken)
			{
				return;
			}
			this.status = 'error';
			this.error = oError?.message === htMessage('Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.') ? oError.message : htMessage('HA-Historie konnte nicht vollständig gelesen werden. Zugriff, Recorder und Zeitraum prüfen.');
		}
		finally
		{
			if (this._oToken === oToken)
			{
				this._oToken = null;
				this.phase = '';
				this.progress = '';
				this._fnChanged();
			}
		}
	}
}
