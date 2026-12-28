// A new journal namespace preserves the old Alpha 32 data without executing
// or displaying its recommendations. Confirmed old changes can be imported.
function analysisLegacyKey(config,hass)
{
	const ids=[Object.entries(config.entities||{}).filter(([k,v])=>k!=='electricity_power'&&v).map(([,v])=>v).sort(),(config.circuits||[]).map(c=>[c.level_entity,c.slope_entity,c.room_target_entity,c.rooms.map(r=>[r.temperature_entity,r.target_entity,r.emitters.map(e=>[e.entity,e.switch_entity])])])];
	return 'heating-topology-advisor:v1:'+JSON.stringify([hass?.user?.id||'local',ids]);
}
export function analysisJournalKey(config,hass){return analysisLegacyKey(config,hass).replace('heating-topology-advisor:v1:','heating-topology-analysis:v1:');}
export function analysisReadJournal(storage,config,hass)
{
	try{
		const key=analysisJournalKey(config,hass);if(!storage)throw Error();
		const raw=storage.getItem(key);
		if(raw!==null){const entries=JSON.parse(raw);if(!Array.isArray(entries)||entries.some(e=>!Number.isFinite(e.time)||typeof e.label!=='string'||typeof e.before!=='string'||typeof e.after!=='string'))throw Error();return {available:true,entries};}
		let old={};try{old=JSON.parse(storage.getItem(analysisLegacyKey(config,hass))||'{}');}catch{}
		const entries=[...(Array.isArray(old.log)?old.log:[]),...(old.active?[old.active]:[])].filter(e=>Number.isFinite(e?.confirmed)&&typeof e.label==='string').map(e=>({time:e.confirmed,label:e.label,before:`${e.from} ${e.unit||''}`.trim(),after:`${e.to} ${e.unit||''}`.trim(),note:'Aus Alpha 32 importiert (bestätigter Versuch).'})).sort((a,b)=>b.time-a.time);
		return {available:true,entries};
	}catch{return {available:false,entries:[]};}
}
export function analysisWriteJournal(storage,key,entries){try{storage.setItem(key,JSON.stringify(entries));return true;}catch{return false;}}
export function analysisNewEntry(time,label,before,after,note='')
{
	if(!Number.isFinite(time)||time>Date.now()||typeof label!=='string'||!label.trim()||typeof before!=='string'||typeof after!=='string'||!before.trim()||!after.trim())return null;
	return {time,label:label.trim().slice(0,120),before:before.trim().slice(0,120),after:after.trim().slice(0,120),note:String(note).trim().slice(0,500)};
}
