// A new journal namespace preserves the old Alpha 32 data without executing
// or displaying its recommendations. Confirmed old changes can be imported.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisLegacyKey
// Date:         2026-12-29
// Return Value: string
// Comments:     Recreate the original advisor journal identity for compatible migration.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisLegacyKey(oConfig, oHass)
{
	const aIds = [Object.entries(oConfig.entities || {}).filter(([sKey, vValue]) => sKey !== 'electricity_power' && vValue).map(([, vValue]) => vValue).sort(), (oConfig.circuits || []).map(oCircuit => [oCircuit.level_entity, oCircuit.slope_entity, oCircuit.room_target_entity, oCircuit.rooms.map(oRoom => [oRoom.temperature_entity, oRoom.target_entity, oRoom.emitters.map(oEntry => [oEntry.entity, oEntry.switch_entity])])])];
	return 'heating-topology-advisor:v1:' + JSON.stringify([oHass?.user?.id || 'local', aIds]);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisJournalKey
// Date:         2026-12-29
// Return Value: string
// Comments:     Derive the analysis journal key from the legacy configuration identity.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisJournalKey(oConfig, oHass)
{
	return analysisLegacyKey(oConfig, oHass).replace('heating-topology-advisor:v1:', 'heating-topology-analysis:v1:');
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisReadJournal
// Date:         2026-12-29
// Return Value: object
// Comments:     Read validated local journal entries or import previously confirmed changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisReadJournal(oStorage, oConfig, oHass)
{
	try
	{
		const sJournalKey = analysisJournalKey(oConfig, oHass);
		if (!oStorage)
		{
			throw Error();
		}
		const sRaw = oStorage.getItem(sJournalKey);
		if (sRaw !== null)
		{
			const aEntries = JSON.parse(sRaw);
			if (!Array.isArray(aEntries) || aEntries.some(oEntry => !Number.isFinite(oEntry.time) || typeof oEntry.label !== 'string' || typeof oEntry.before !== 'string' || typeof oEntry.after !== 'string'))
			{
				throw Error();
			}
			return { available: true, entries: aEntries };
		}
		let oLegacy = {};
		try
		{
			oLegacy = JSON.parse(oStorage.getItem(analysisLegacyKey(oConfig, oHass)) || '{}');
		}
		catch
		{
		}
		const aEntries = [...(Array.isArray(oLegacy.log) ? oLegacy.log : []), ...(oLegacy.active ? [oLegacy.active] : [])].filter(oEntry => Number.isFinite(oEntry?.confirmed) && typeof oEntry.label === 'string').map(oEntry => ({
			time: oEntry.confirmed, label: oEntry.label, before: `${oEntry.from} ${oEntry.unit || ''}`.trim(), after: `${oEntry.to} ${oEntry.unit || ''}`.trim(), note: 'Aus Alpha 32 importiert (bestätigter Versuch).'
		})).sort((oEntryA, oEntryB) => oEntryB.time - oEntryA.time);
		return { available: true, entries: aEntries };
	}
	catch
	{
		return { available: false, entries: [] };
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisWriteJournal
// Date:         2026-12-29
// Return Value: boolean
// Comments:     Persist user-entered journal entries and report whether storage succeeded.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisWriteJournal(oStorage, sJournalKey, aEntries)
{
	try
	{
		oStorage.setItem(sJournalKey, JSON.stringify(aEntries));
		return true;
	}
	catch
	{
		return false;
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisNewEntry
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Validate timestamps and required text before constructing a bounded journal entry.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisNewEntry(iTime, sLabel, sBefore, sAfter, sNote = '')
{
	if (!Number.isFinite(iTime) || iTime > Date.now() || typeof sLabel !== 'string' || !sLabel.trim() || typeof sBefore !== 'string' || typeof sAfter !== 'string' || !sBefore.trim() || !sAfter.trim())
	{
		return null;
	}
	return {
		time: iTime, label: sLabel.trim().slice(0, 120), before: sBefore.trim().slice(0, 120), after: sAfter.trim().slice(0, 120), note: String(sNote).trim().slice(0, 500)
	};
}
