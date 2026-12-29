// Persist complete analysis snapshots, scoped to the logged-in user and card configuration.
// Maps survive IndexedDB structured cloning; never serialize history into localStorage.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheKey
// Date:         2026-12-29
// Return Value: string
// Comments:     Build the user/configuration snapshot identity without presentation language.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisCacheKey(oConfig, oHass)
{
	// Preserve Alpha 35 cache keys when the new optional source is unset.
	const oEntities = { ...oConfig.entities };
	if (!oEntities.electricity_power)
	{
		delete oEntities.electricity_power;
	}
	const oNormalized = { ...oConfig, entities: oEntities };
	delete oNormalized.language;
	if (!oNormalized.fuel_type || oNormalized.fuel_type === 'gas')
	{
		delete oNormalized.fuel_type;
	}
	return JSON.stringify([1, oHass?.user?.id || 'local', oNormalized]);
}
const oAnalysisCachePending = new Map();
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheOpen
// Date:         2026-12-29
// Return Value: Promise<IDBDatabase>
// Comments:     Open the versioned snapshot store, creating it only on upgrade.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisCacheOpen()
{
	return new Promise((fnResolve, fnReject) =>
	{
		let oRequest;
		try
		{
			oRequest = indexedDB.open('heating-topology-analysis', 1);
		}
		catch (oError)
		{
			fnReject(oError);
			return;
		}
		oRequest.onupgradeneeded = () =>
		{
			if (!oRequest.result.objectStoreNames.contains('snapshots'))
			{
				oRequest.result.createObjectStore('snapshots');
			}
		};
		oRequest.onsuccess = () => fnResolve(oRequest.result);
		oRequest.onerror = () => fnReject(oRequest.error);
		oRequest.onblocked = () => fnReject(Error('Lokaler Speicher blockiert'));
	});
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheRead
// Date:         2026-12-29
// Return Value: Promise<object
// Comments:     null>|Wait for pending writes and read the last committed analysis snapshot.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export async function analysisCacheRead(sKey)
{
	const oPending = oAnalysisCachePending.get(sKey);
	if (oPending)
	{
		try
		{
			await oPending;
		}
		catch
		{ /* A previous committed report may still exist. */
		}
	}
	const oDatabase = await analysisCacheOpen();
	try
	{
		return await new Promise((fnResolve, fnReject) =>
		{
			const oTransaction = oDatabase.transaction('snapshots', 'readonly'), oRequest = oTransaction.objectStore('snapshots').get(sKey);
			oRequest.onsuccess = () => fnResolve(oRequest.result || null);
			oRequest.onerror = () => fnReject(oRequest.error);
			oTransaction.onabort = () => fnReject(oTransaction.error);
		});
	}
	finally
	{
		oDatabase.close();
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheWriteTransaction
// Date:         2026-12-29
// Return Value: Promise<void>
// Comments:     Commit a snapshot only if it is not older than the stored report.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
async function analysisCacheWriteTransaction(sKey, oSnapshot)
{
	const oDatabase = await analysisCacheOpen();
	try
	{
		await new Promise((fnResolve, fnReject) =>
		{
			const oTransaction = oDatabase.transaction('snapshots', 'readwrite');
			oTransaction.oncomplete = fnResolve;
			oTransaction.onerror = () => fnReject(oTransaction.error);
			oTransaction.onabort = () => fnReject(oTransaction.error);
			const oStore = oTransaction.objectStore('snapshots');
			const oRequest = oStore.get(sKey);
			oRequest.onsuccess = () =>
			{
				if (!oRequest.result || oRequest.result.result?.end <= oSnapshot.result.end)
				{
					oStore.put(oSnapshot, sKey);
				}
			};
		});
	}
	finally
	{
		oDatabase.close();
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheWrite
// Date:         2026-12-29
// Return Value: Promise<void>
// Comments:     Serialize writes per snapshot key and clear completed pending entries.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisCacheWrite(sKey, oSnapshot)
{
	// Serialize writes per configuration; a remounted card waits for the save
	// already in flight rather than racing an older snapshot from IndexedDB.
	const oPrevious = oAnalysisCachePending.get(sKey);
	const oPending = (oPrevious ? oPrevious.catch(() =>
	{
	}) : Promise.resolve()).then(() => analysisCacheWriteTransaction(sKey, oSnapshot));
	oAnalysisCachePending.set(sKey, oPending);
	const fnClear = () =>
	{
		if (oAnalysisCachePending.get(sKey) === oPending)
		{
			oAnalysisCachePending.delete(sKey);
		}
	};
	oPending.then(fnClear, fnClear);
	return oPending;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCacheValid
// Date:         2026-12-29
// Return Value: boolean
// Comments:     Validate schema, timestamps, history map and required report fields before restore.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisCacheValid(oSnapshot)
{
	const oResult = oSnapshot?.result, oReport = oSnapshot?.report;
	return oSnapshot?.schema === 1 && [1, 7, 30].includes(oSnapshot.days) && Number.isFinite(oSnapshot.created) && oResult?.history instanceof Map && Array.isArray(oResult.inventory?.entries) && Number.isFinite(oResult.start) && oResult.end > oResult.start && oReport?.start === oResult.start && oReport?.end === oResult.end && !!oReport.burner && !!oReport.metrics && Array.isArray(oReport.rooms) && Array.isArray(oReport.sources) && !!oReport.series;
}
