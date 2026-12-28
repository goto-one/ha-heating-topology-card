import { htText, htTemplate } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { finiteNumber } from '../core/helpers.js';
import { parseBinary, flowLitresPerHour } from '../process-data/entities.js';
import { advisorAt, advisorValid } from './history.js';

// Shared dashboard and export series. Read the stored snapshot, not live HA values. All x
// coordinates are real UTC timestamps. No interpolated or invented sensors.
const VIS_HOUR=3600000;
function visualNumber(p){return advisorValid(p)&&!p.synthetic?finiteNumber(p.state):null;}
function visualTemp(p,field,unit){
	if(!advisorValid(p)||p.synthetic)return null;
	const v=field?finiteNumber(p[field]):visualNumber(p),u=(field?p.tempUnit:p.unit)||unit;
	return Number.isFinite(v)?(['°C','C'].includes(u)?v:['°F','F'].includes(u)?(v-32)/1.8:null):null;
}
function visualPercent(p){const v=visualNumber(p);return p?.unit==='%'&&Number.isFinite(v)&&v>=0&&v<=100?v:null;}
function visualPower(p){const v=visualNumber(p);return Number.isFinite(v)&&v>=0?(p.unit==='W'?v:p.unit==='kW'?v*1000:p.unit==='mW'?v/1000:null):null;}
function visualCounter(p,unit){const v=visualNumber(p);return p?.unit===unit&&Number.isFinite(v)&&v>=0?v:null;}
function visualBinary(p,cfg,key){if(!advisorValid(p)||p.synthetic)return null;const v=parseBinary(p.state,cfg.states?.[key+'_active'],cfg.states?.[key+'_inactive']);return v===null?null:Number(v);}
// A complete hourly window with a valid opening/closing state, consistent
// units and no resets or unknown intervals. This is measured energy divided
// by elapsed time, not an instantaneous power sensor or interpolated power.
export function visualHourlyPower(points,from,to){
	const times=[],values=[];let index=0;
	for(let t=from;t+VIS_HOUR<=to;t+=VIS_HOUR){
		const end=t+VIS_HOUR,first=advisorAt(points,t),last=advisorAt(points,end);
		let prev=first,ok=!!first&&['Wh','kWh'].includes(first.unit)&&visualCounter(first,first.unit)!==null;
		while(index<(points?.length||0)&&points[index].time<=t)index++;
		while(index<(points?.length||0)&&points[index].time<=end){const p=points[index++];if(!prev||visualCounter(p,first?.unit)===null||visualCounter(prev,first?.unit)===null||visualNumber(p)<visualNumber(prev))ok=false;prev=p;}
		let v=null;if(ok&&visualCounter(last,first.unit)!==null){const d=visualNumber(last)-visualNumber(first);if(d>=0)v=Number((d*(first.unit==='kWh'?1000:1)).toFixed(3));}
		times.push(t,end);values.push(v,v);
	}
	return {times,values};
}
export function analysisVisualSeries(result,report,options={}){
	const cfg=options.config||{},unit=options.temperatureUnit||'°C',fuel=fuelLabels(report.fuelType??cfg.fuel_type);
	const role=k=>cfg.entities?.[k]||report.sources?.find(s=>s.roles?.includes(k))?.id||'';
	const from=result.start,to=result.end;
	const gridCount=Math.min(4320,Math.max(1,Math.ceil((to-from)/300000)));
	const grid=Array.from({length:gridCount+1},(_,i)=>from+(to-from)*i/gridCount);
	const gridMinutes=(to-from)/gridCount/60000;
	const source=(id,fn,label,color,dash=false)=>({id,fn,label,color,dash});
	const t=(id,label,color,field='',dash=false)=>source(id,p=>visualTemp(p,field,unit),label,color,dash);
	const number=(id,label,color,fn,dash=false)=>source(id,fn,label,color,dash);
	const groups=[];
	const build=(title,axis,defs,step=false,section='heating')=>{
		defs=defs.filter(d=>d.id&&result.history.has(d.id));if(!defs.length)return;
		let times=grid,evalTimes=grid,exact=false;
		if(step){const events=new Set([from,to]);for(const d of defs)for(const p of result.history.get(d.id)||[])if(p.time>from&&p.time<to)events.add(p.time);
			// Exact change-driven plots for binary and thermostat data, bounded
			// to avoid generating enormous charts from attribute-only updates.
			const ordered=[...events].sort((a,b)=>a-b).filter((v,i)=>i===0||v===to||defs.some(d=>{const a=result.history.get(d.id);return d.fn(advisorAt(a,v))!==d.fn(advisorAt(a,v-0.001));}));
			if(ordered.length<=6000){times=[from];evalTimes=[from];for(const v of ordered.slice(1)){times.push(v,v);evalTimes.push(v-0.001,v);}exact=true;}
		}
		const series=defs.map(d=>({...d,values:evalTimes.map(v=>d.fn(advisorAt(result.history.get(d.id),v)))})).filter(d=>d.values.some(Number.isFinite));
		if(series.length)groups.push({title,axis,times,series,exact,section});
	};
	const tempDefs=[t(role('supply'),htText('Vorlauf'),'D97732'),t(role('return'),htText('Rücklauf'),'277BB1'),t(role('outdoor'),htText('Außen'),'64748B')];
	build(htText('Heizbetrieb · Temperaturen'),'°C',tempDefs);
	build(htText('Hydraulik · Volumenstrom'),'l/h',[number(role('flow'),htText('Durchfluss'),'278A9C',p=>flowLitresPerHour({value:visualNumber(p),unit:p?.unit}))]);
	const temperatures=groups.find(g=>g.title===htText('Heizbetrieb · Temperaturen')),flow=groups.find(g=>g.title===htText('Hydraulik · Volumenstrom'));
	if(temperatures&&flow){groups.unshift({title:htText('Heizbetrieb · Temperaturen und Volumenstrom'),axis:'°C',secondaryAxis:'l/h',times:grid,series:[...temperatures.series.map(v=>({...v,label:v.label+' (°C)'})),...flow.series.map(v=>({...v,label:v.label+' (l/h)',secondary:true}))],exact:false});}

	build(htText('Modulation und Pumpenanzeige'),'%',[number(role('burner_modulation'),fuel.modulation,'D97732',visualPercent),number(role('pump_modulation'),htText('Pumpenanzeige'),'278A9C',visualPercent)]);
	const burner=role('burner'),mod=role('burner_modulation');
	build(htTemplate`${fuel.burner} · Betriebszustand (0/1)`,'0 / 1',[number(burner||mod,fuel.burner,'D97732',burner?p=>visualBinary(p,cfg,'burner'):p=>{const v=visualPercent(p);return v===null?null:Number(v>0);})],true);
	build(htText('Warmwasser · Temperaturen'),'°C',[t(role('storage_temperature'),htText('Speicher'),'277BB1'),t(role('supply'),htText('Vorlauf'),'D97732'),t(role('storage_target'),htText('Speicher-Soll'),'64748B',role('storage_target').startsWith('water_heater.')?'target':'',true)],false,'storage');
	build(htText('Warmwasser · erfasster Ladezustand (0/1)'),'0 / 1',[number(role('charge'),htText('Ladezustand'),'277BB1',p=>visualBinary(p,cfg,'charge'))],true,'storage');
	const powerId=role('electricity_power');
	build(htText('Elektrische Leistung · Sensor'),'W',[number(powerId,htText('Leistung'),'278A9C',visualPower)],false,'energy');
	const gasId=role('gas_today'),electricId=role('electricity_today'),gasUnit=report.gas?.unit,elUnit=report.electricity?.unit;
	if(gasUnit)build(htTemplate`${fuel.short} · Tageszähler`,gasUnit,[number(gasId,fuel.counter,'537A5A',p=>visualCounter(p,gasUnit))],false,'energy');
	if(elUnit)build(htText('Strom · Tageszähler'),elUnit,[number(electricId,htText('Stromzähler'),'537A5A',p=>visualCounter(p,elUnit))],false,'energy');
	const avg=visualHourlyPower(result.history.get(electricId)||[],from,to);
	if(avg.values.some(Number.isFinite))groups.push({title:htText('Elektrische Leistung · Stundenmittel aus Energiezähler'),axis:'W',times:avg.times,series:[{id:electricId,label:htText('Stundenmittel (berechnet)'),color:'537A5A',values:avg.values}],exact:true,section:'energy'});
	for(const [roomIndex,room] of (report.rooms||[]).entries()){
		const previousCount=groups.length;
		const actualId=room.actualId||'',targetId=room.targetId||'';
		build(`${room.circuit} · ${room.name}`,'°C',[t(actualId,htText('Ist'),'278A9C',actualId.startsWith('climate.')?'actual':''),t(targetId,htText('Soll'),'D97732',targetId.startsWith('climate.')?'target':'',true)],true,'rooms');
		if(groups.length>previousCount)groups.at(-1).roomIndex=roomIndex;
	}
	return {groups,gridMinutes,powerId,hasPower:groups.some(g=>g.title===htText('Elektrische Leistung · Sensor'))};
}
