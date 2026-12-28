// Persist complete analysis snapshots, scoped to the logged-in user and card configuration.
// Maps survive IndexedDB structured cloning; never serialize history into localStorage.
export function analysisCacheKey(config,hass)
{
	// Preserve Alpha 35 cache keys when the new optional source is unset.
	const entities={...config.entities};if(!entities.electricity_power)delete entities.electricity_power;
	const normalized={...config,entities};delete normalized.language;if(!normalized.fuel_type||normalized.fuel_type==='gas')delete normalized.fuel_type;
	return JSON.stringify([1,hass?.user?.id||'local',normalized]);
}
const analysisCachePending=new Map();
function analysisCacheOpen()
{
	return new Promise((resolve,reject)=>{
		let req;try{req=indexedDB.open('heating-topology-analysis',1);}catch(e){reject(e);return;}
		req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('snapshots'))req.result.createObjectStore('snapshots');};
		req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Lokaler Speicher blockiert'));
	});
}
export async function analysisCacheRead(key)
{
	const pending=analysisCachePending.get(key);if(pending)try{await pending;}catch{/* A previous committed report may still exist. */}
	const db=await analysisCacheOpen();
	try{return await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),req=tx.objectStore('snapshots').get(key);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
async function analysisCacheWriteTransaction(key,snapshot)
{
	const db=await analysisCacheOpen();
	try{await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);const store=tx.objectStore('snapshots');const req=store.get(key);req.onsuccess=()=>{if(!req.result||req.result.result?.end<=snapshot.result.end)store.put(snapshot,key);};});}finally{db.close();}
}
export function analysisCacheWrite(key,snapshot)
{
	// Serialize writes per configuration; a remounted card waits for the save
	// already in flight rather than racing an older snapshot from IndexedDB.
	const previous=analysisCachePending.get(key);
	const pending=(previous?previous.catch(()=>{}):Promise.resolve()).then(()=>analysisCacheWriteTransaction(key,snapshot));
	analysisCachePending.set(key,pending);
	const clear=()=>{if(analysisCachePending.get(key)===pending)analysisCachePending.delete(key);};
	pending.then(clear,clear);
	return pending;
}
export function analysisCacheValid(snapshot)
{
	const r=snapshot?.result,p=snapshot?.report;
	return snapshot?.schema===1&&[1,7,30].includes(snapshot.days)&&Number.isFinite(snapshot.created)&&r?.history instanceof Map&&Array.isArray(r.inventory?.entries)&&Number.isFinite(r.start)&&r.end>r.start&&p?.start===r.start&&p?.end===r.end&&!!p.burner&&!!p.metrics&&Array.isArray(p.rooms)&&Array.isArray(p.sources)&&!!p.series;
}
