import { finiteNumber } from '../core/helpers.js';
import { parseBinary, flowLitresPerHour } from '../process-data/entities.js';
import { advisorAt, advisorValid } from './history.js';

// Read-only change-driven statistics. Never interpolate through unknown states.
const HOUR = 3600000;
const MINUTE = 60000;
const analysisNum = p => advisorValid(p) ? finiteNumber(p.state) : null;
const analysisRound = (v, n=2) => Number.isFinite(v) ? Number(v.toFixed(n)) : null;
const analysisPercent = p => { const v=analysisNum(p); return p?.unit==='%' && v>=0 && v<=100 && v!==null ? v:null; };
const analysisFlow = p => flowLitresPerHour({value:analysisNum(p),unit:p?.unit});
function analysisTemp(p, field, fallback)
{
	if(!advisorValid(p)) return null;
	const v=field ? p[field] : analysisNum(p);
	const u=(field?p.tempUnit:p.unit)||fallback;
	return Number.isFinite(v) ? (['°C','C'].includes(u)?v:['°F','F'].includes(u)?(v-32)/1.8:null):null;
}
function analysisBinary(p, config, key)
{
	return advisorValid(p)?parseBinary(p.state,config.states?.[key+'_active'],config.states?.[key+'_inactive']):null;
}
// All changes in participating signals define intervals. Initial value is
// evaluated at the requested boundary, not the beginning of the loaded history.
function analysisSegments(result, ids, from, to, fn)
{
	const a=[...new Set(ids.filter(Boolean))];
	const times=new Set([from,to]);
	for(const id of a) for(const p of result.history.get(id)||[]) if(p.time>from&&p.time<to) times.add(p.time);
	const t=[...times].sort((a,b)=>a-b);
	for(let i=0;i<t.length-1;i++) fn(id=>advisorAt(result.history.get(id),t[i]),t[i+1]-t[i],t[i]);
}
function analysisAccumulator()
{
	let ms=0,sum=0,min=Infinity,max=-Infinity;
	return {add(v,d){if(Number.isFinite(v)&&d>0){ms+=d;sum+=v*d;min=Math.min(min,v);max=Math.max(max,v);}}, result(){return {mean:analysisRound(ms?sum/ms:null),min:analysisRound(ms?min:null),max:analysisRound(ms?max:null),hours:analysisRound(ms/HOUR,3)};}};
}
function analysisDurationStats(a)
{
	const b=a.map(v=>v/MINUTE).sort((a,b)=>a-b);
	const n=b.length;
	return {count:n,mean:analysisRound(n?b.reduce((a,v)=>a+v,0)/n:null,1),min:analysisRound(b[0],1),max:analysisRound(b.at(-1),1),median:analysisRound(n?(b[(n-1)>>1]+b[n>>1])/2:null,1),histogram:[['0–10',0,10],['10–30',10,30],['30–60',30,60],['60–90',60,90],['90+',90,Infinity]].map(([label,lo,hi])=>({label,count:b.filter(v=>v>=lo&&v<hi).length}))};
}
function analysisCounter(result,id,from,to)
{
	const a=result.history.get(id)||[];
	let prev=advisorAt(a,from), sum=0,pairs=0,resets=0,unit='',gap=false;
	for(const p of a){if(p.time<=from||p.time>to)continue;const v=analysisNum(p),old=analysisNum(prev);if(v===null||v<0||!p.unit){gap=true;prev=p;continue;}if(unit&&unit!==p.unit)return null;unit=p.unit;if(old!==null&&old>=0&&prev.unit===unit){if(v>=old){sum+=v-old;pairs++;}else resets++;}else gap=true;prev=p;}
	return pairs||resets?{increase:analysisRound(sum,3),unit,resets,gap,pairs}:null;
}
function analysisRoomSources(room, kind)
{
	const id=kind==='actual'?room.temperature_entity:room.target_entity;
	if(id)return {id,field:id.startsWith('climate.')?kind:''};
	const a=room.emitters.filter(e=>e.entity?.startsWith('climate.'));
	const e=a.find(e=>e.type==='radiator')||a[0];
	return e?{id:e.entity,field:kind}:null;
}
function analysisRoom(result,room,from,to,tempUnit)
{
	const a=analysisRoomSources(room,'actual'),b=analysisRoomSources(room,'target');
	const actual=analysisAccumulator(),target=analysisAccumulator(),delta=analysisAccumulator();
	let below=0,above=0;
	analysisSegments(result,[a?.id,b?.id],from,to,(at,d)=>{
		const x=analysisTemp(at(a?.id),a?.field,tempUnit),y=analysisTemp(at(b?.id),b?.field,tempUnit);
		actual.add(x,d);target.add(y,d);
		if(Number.isFinite(x)&&Number.isFinite(y)){delta.add(x-y,d);if(x<y)below+=d;if(x>y)above+=d;}
	});
	const emitters=room.emitters.map(e=>{let known=0,active=0;const id=e.switch_entity||e.entity;analysisSegments(result,[id],from,to,(at,d)=>{const p=at(id);if(!advisorValid(p))return;let on=null;if(e.switch_entity||!id?.startsWith('climate.'))on=parseBinary(p.state,e.active_value,e.inactive_value);else if(p.state==='off')on=false;else if(p.action==='heating')on=true;else if(['idle','off'].includes(p.action))on=false;if(on!==null){known+=d;if(on)active+=d;}});return {name:e.name,id,activeHours:known?analysisRound(active/HOUR):null,knownHours:analysisRound(known/HOUR)};});
	return {name:room.name,actual:actual.result(),target:target.result(),delta:delta.result(),actualId:a?.id||'',targetId:b?.id||'',belowHours:analysisRound(below/HOUR),aboveHours:analysisRound(above/HOUR),emitters};
}
export function analyzeHistory(result,config,hass,from=result.start,to=result.end)
{
	if(from<result.start||to>result.end||from>=to)return null;
	const e=config.entities,unit=hass?.config?.unit_system?.temperature||'°C';
	const defs={outdoor:[e.outdoor,p=>analysisTemp(p,'',unit)],supply:[e.supply,p=>analysisTemp(p,'',unit)],return:[e.return,p=>analysisTemp(p,'',unit)],flow:[e.flow,analysisFlow],pump:[e.pump_modulation,analysisPercent],modulation:[e.burner_modulation,analysisPercent],storage:[e.storage_temperature,p=>analysisTemp(p,'',unit)]};
	const acc=Object.fromEntries(Object.keys(defs).map(k=>[k,analysisAccumulator()]));
	const modes=Object.fromEntries(['heating','storage','unknown'].map(k=>[k,{hours:0,burner:0,burnerKnown:0,flow:analysisAccumulator(),supply:analysisAccumulator()}]));
	const spread=analysisAccumulator(),thermal=analysisAccumulator(),activeMod=analysisAccumulator();
	const runs=[],pauses=[];let starts=0,known=0,onMs=0,last=null,lastStart=null;
	const burnerId=e.burner||e.burner_modulation;
	const allIds=[...Object.values(defs).map(v=>v[0]),burnerId,e.charge];
	analysisSegments(result,allIds,from,to,(at,d,t)=>{
		const v=Object.fromEntries(Object.entries(defs).map(([k,[id,fn]])=>[k,fn(at(id))]));
		for(const k of Object.keys(v))acc[k].add(v[k],d);
		const charge=analysisBinary(at(e.charge),config,'charge');
		const mode=charge===true?'storage':charge===false?'heating':'unknown';
		const m=modes[mode];m.hours+=d;m.flow.add(v.flow,d);m.supply.add(v.supply,d);
		// "heating" here denotes confirmed non-storage route, not heat demand.
		if(Number.isFinite(v.supply)&&Number.isFinite(v.return)){const dt=v.supply-v.return;spread.add(dt,d);if(Number.isFinite(v.flow))thermal.add(1.163*v.flow/1000*dt,d);}
		const b=e.burner?analysisBinary(at(burnerId),config,'burner'):v.modulation===null?null:v.modulation>0;
		if(b!==null){known+=d;m.burnerKnown+=d;if(b){onMs+=d;m.burner+=d;activeMod.add(v.modulation,d);}}
		if(b!==last){if(last!==null&&b!==null){if(b){starts++;if(lastStart!==null)pauses.push(t-lastStart);}else if(lastStart!==null)runs.push(t-lastStart);lastStart=t;}else lastStart=null;last=b;}
	});
	const sources=result.inventory.entries.map(s=>{const a=(result.history.get(s.id)||[]).filter(p=>p.time>=from&&p.time<=to&&!p.synthetic);let hours=0;analysisSegments(result,[s.id],from,to,(at,d)=>{if(advisorValid(at(s.id)))hours+=d/HOUR;});return {...s,points:a.length,hours:analysisRound(hours),last:advisorAt(result.history.get(s.id),to)};});
	const settings=config.circuits.flatMap(c=>[[c.room_target_entity,'Raum-Soll', '°C'],[c.level_entity,'Niveau','K'],[c.slope_entity,'Neigung','']].filter(v=>v[0]).map(([id,label,unitLabel])=>{
		const a=analysisAccumulator();analysisSegments(result,[id],from,to,(at,d)=>{const p=at(id);a.add(label==='Raum-Soll'?analysisTemp(p,id.startsWith('climate.')?'target':'',unit):analysisNum(p),d);});return {name:c.name+' · '+label,unit:unitLabel,stats:a.result()};
	}));
	const series=Object.fromEntries(Object.keys(defs).map(k=>[k,[]]));
	const n=Math.min(240,Math.max(2,Math.ceil((to-from)/900000)));
	for(let i=0;i<=n;i++){const t=from+(to-from)*i/n;for(const [k,[id,fn]] of Object.entries(defs))series[k].push(fn(advisorAt(result.history.get(id),t)));}
	return {start:from,end:to,hours:(to-from)/HOUR,metrics:Object.fromEntries(Object.entries(acc).map(([k,a])=>[k,a.result()])),spread:spread.result(),thermal:thermal.result(),activeMod:activeMod.result(),burner:{source:burnerId,starts:known?starts:null,runtime:known?analysisRound(onMs/HOUR):null,off:known?analysisRound((known-onMs)/HOUR):null,coverage:analysisRound(100*known/(to-from),1),runs:analysisDurationStats(runs),pauses:analysisDurationStats(pauses)},modes:Object.fromEntries(Object.entries(modes).map(([k,m])=>[k,{hours:analysisRound(m.hours/HOUR),burner:m.burnerKnown?analysisRound(m.burner/HOUR):null,flow:m.flow.result(),supply:m.supply.result()}])),gas:analysisCounter(result,e.gas_today,from,to),electricity:analysisCounter(result,e.electricity_today,from,to),rooms:config.circuits.flatMap(c=>c.rooms.map(r=>({...analysisRoom(result,r,from,to,unit),circuit:c.name}))),sources,omitted:result.inventory.omitted,settings,series};
}

// Equal-length raw windows. No inferred causal effect or weather correction.
export function compareHistory(result,config,hass,split)
{
	const duration=Math.min(split-result.start,result.end-split);
	if(!Number.isFinite(duration)||duration<60000)return null;
	return {before:analyzeHistory(result,config,hass,split-duration,split),after:analyzeHistory(result,config,hass,split,split+duration)};
}

export function analysisCsv(result)
{
	const csv=v=>{let s=String(v??'');if(typeof v==='string'&&/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
	const a=['entity_id,time_utc,state,unit,room_actual,room_target,hvac_action,temperature_unit,synthetic_unknown'];
	for(const [id,points] of result.history)for(const p of points)a.push([id,new Date(p.time).toISOString(),p.state,p.unit,p.actual,p.target,p.action,p.tempUnit,p.synthetic?1:0].map(csv).join(','));
	return a.join('\r\n')+'\r\n';
}
