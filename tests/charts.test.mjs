import test from 'node:test';
import assert from 'node:assert/strict';
import { analysisCursorIndex, analysisChartScale, renderAnalysisPlot } from '../src/analysis/charts.js';
const time=Date.parse('2026-12-28T07:00:00Z');

test('cursor selects closest displayed timestamp; exact steps select post-change value',()=>{
	assert.equal(analysisCursorIndex([0,5,10],7),1);
	assert.equal(analysisCursorIndex([0,5,10],9),2);
	assert.equal(analysisCursorIndex([0,5,5,10],5,true),2);
	assert.equal(analysisCursorIndex([0,5,5,10],8,true),2);
	assert.equal(analysisCursorIndex([],10),-1);
});
test('chart scales contain data and support constant and missing series',()=>{
	const scale=analysisChartScale({axis:'°C',series:[{values:[19,null,19]}]});
	assert.ok(scale.min<19&&scale.max>19);
	assert.deepEqual(analysisChartScale({axis:'%',series:[{values:[50,80]}]}),{min:0,max:100,ticks:[0,25,50,75,100]});
	assert.deepEqual(analysisChartScale({axis:'0 / 1',series:[{values:[0,1]}]}),{min:0,max:1,ticks:[0,1]});
	assert.equal(analysisChartScale({axis:'W',series:[{values:[null,undefined]}]}),null);
});
test('plot escapes configured labels, preserves missing intervals and dashed target',()=>{
	const html=renderAnalysisPlot({title:'<img src=x>',axis:'°C',times:[time,time+1000,time+2000],series:[{label:'<script>',color:'278A9C',values:[20,null,21]},{label:'Soll',color:'D97732',dash:true,values:[21,21,21]}]},0);
	assert.match(html,/&lt;img/);assert.match(html,/&lt;script/);assert.doesNotMatch(html,/<img|<script/);
	assert.match(html,/stroke-dasharray="5 3"/);
	assert.match(html,/d="M62\.00 [0-9.]+ M463\.00 [0-9.]+ "/);
	assert.match(html,/data-analysis-cursor-line/);assert.match(html,/data-analysis-tooltip hidden/);
});
