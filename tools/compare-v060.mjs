import assert from 'node:assert/strict';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
// Compare this refactoring with an extracted v0.6.0 repository.
if (!process.argv[2]) throw Error('Usage: node tools/compare-v060.mjs /path/to/v0.6.0-repository');
const old=path.resolve(process.argv[2]);
const current=fileURLToPath(new URL('../',import.meta.url));
const from=async(base,p)=>import(pathToFileURL(path.join(base,p)));
async function load(base){
 const paths=['tests/advisor-fixture.mjs','src/configuration/normalize.js','src/analysis/history.js','src/analysis/metrics.js','src/analysis/cache.js','src/analysis/journal.js','src/analysis/visual-series.js','src/analysis/view.js','src/analysis/xlsx.js','src/editor/view.js','src/process-data/model.js','src/topology/render.js','src/localization/i18n.js'];
 return Object.assign({},...await Promise.all(paths.map(p=>from(base,p))));
}
const a=await load(old),b=await load(current);
const start=Date.parse('2026-12-18T10:00:00Z'),end=start+7*86400000;
const cases=[...['de','en','nl','fr','es','it','pt','pl','cs','tr'].map(lang=>['gas','m³',lang]),['oil','l','en'],['pellets','kg','en'],['wood','kg','en'],['other','MWh','en']];
function fixture(m,type,unit,lang){
 const {config:raw,hass}=m.createAdvisorFixture(); raw.fuel_type=type;raw.boiler_name='Test '+type;raw.entities.electricity_power='sensor.extra_heating_power';raw.language=lang;
 const config=m.normalizeConfig(raw),e=config.entities;hass.states[e.gas_today].attributes.unit_of_measurement=unit;
 const inventory=(m.analysisInventory||m.advisorInventory)(config,hass);const history=new Map(inventory.entries.map(o=>[o.id,[]]));
 for(const o of inventory.entries){const state=hass.states[o.id];if(state)(m.analysisAppendHistory||m.advisorAppendHistory)(history,[[{...state,entity_id:o.id,last_updated:new Date(start).toISOString()}]],[o.id],start,end);}
 for(const [id,p] of history)history.set(id,p.filter((v,i)=>p[i+1]?.time!==v.time));
 const add=(id,value,time,attrs={})=>{const points=history.get(id);if(points)points.push({...points[0],state:String(value),time,...attrs});};
 for(let i=1;i<=168;i++){
  const t=start+i*3600000;
  add(e.burner,i%2?'off':'on',t-900000);add(e.charge,i%24===4?'on':'off',t-1000000);add(e.flow,i%29===0?'unavailable':800+i%9*13,t-500000);add(e.supply,29+i%7,t-500000);add(e.return,25+i%5,t-500000);add(e.outdoor,5+i%4,t-500000);add(e.gas_today,i%24*.14,t-500000,{unit});add(e.electricity_today,i%24*.043,t-500000);add(e.electricity_power,40+i%12,t-500000);
  for(const [j,room] of config.circuits[0].rooms.entries())add(room.emitters[0].entity,'heat',t-500000,{actual:19.1+j*.2+i%4*.1,target:20+j*.1,action:i%2?'heating':'idle'});
 }
 for(const points of history.values())points.sort((x,y)=>x.time-y.time);
 return {config,hass,result:{start,end,inventory,history,rows:[...history.values()].reduce((n,p)=>n+p.length,0)}};
}
function snapshot(m,type,unit,lang){
 const {config,hass,result}=fixture(m,type,unit,lang);const report=m.analyzeHistory(result,config,hass);const split=start+3.5*86400000;const comparison=m.compareHistory(result,config,hass,split);
 const outputs=m.htWithLanguage(lang,()=>({inventory:result.inventory,report,comparison,cache:m.analysisCacheKey(config,hass),journal:m.analysisJournalKey(config,hass),data:m.deriveProcessData(config,hass),visual:JSON.parse(JSON.stringify(m.analysisVisualSeries(result,report,{config}))),topology:m.renderTopology(config,m.deriveProcessData(config,hass)),editor:m.renderEditor(config,['general'],[]).replaceAll(/0\.6\.[01]/g,'VERSION'),panels:['overview','heating','rooms'].map(tab=>m.renderAnalysisPanel({status:'ready'},report,7,true,result.inventory,false,{tab,journal:{available:true,entries:[]},compare:true,comparison,split,created:end,cacheStatus:'saved'}))}));
 return {outputs,config,result,report,comparison};
}
for(const [type,unit,lang] of cases){
 const x=snapshot(a,type,unit,lang),y=snapshot(b,type,unit,lang);
 for(const k of Object.keys(x.outputs))assert.deepStrictEqual(y.outputs[k],x.outputs[k],`${type}/${lang}: ${k}`);
 const opt={language:lang,version:'comparison',created:end,compress:false,journal:[]};
 const [oldFile,newFile]=await Promise.all([a.analysisXlsx(x.result,x.report,{...opt,config:x.config}),b.analysisXlsx(y.result,y.report,{...opt,config:y.config})]);
 assert.ok(Buffer.from(await oldFile.arrayBuffer()).equals(Buffer.from(await newFile.arrayBuffer())),`${type}/${lang}: XLSX bytes`);
 console.log(`PASS ${type}/${lang}: inventory, report, period comparison, cache, journal, process model, series, SVG, editor, panels, XLSX (${newFile.size} bytes)`);
}
console.log(`${cases.length} differential scenarios passed`);
