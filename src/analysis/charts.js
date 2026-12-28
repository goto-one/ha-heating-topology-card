import { htText, htTemplate, htLocale, htLanguage, htWithLanguage } from '../localization/i18n.js';
import { escapeHtml, clamp } from '../core/helpers.js';
import { analysisVisualSeries } from './visual-series.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Analysis dashboard: cached SVG charts with a local, non-interpolated
// cursor. Uses the same historic series as the XLSX export. No new HA requests.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const CHART_W = 480, CHART_H = 210, CHART_L = 62, CHART_R = 463, CHART_T = 12, CHART_B = 174;
const oAnalysisChartHosts = new WeakMap();
const oAnalysisVisualCache = new WeakMap();
const oChartFormatters = new Map();
function chartFormatters(){const locale=htLocale();if(!oChartFormatters.has(locale))oChartFormatters.set(locale,{number:new Intl.NumberFormat(locale,{maximumFractionDigits:2}),date:new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}),tick:new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})});return oChartFormatters.get(locale);}
const chartFmt = (v, unit='') => Number.isFinite(v) ? chartFormatters().number.format(v)+(unit?' '+unit:'') : '—';
const chartEsc = escapeHtml;

// The closest displayed sample for sampled series; the last known state at
// the cursor timestamp for exact step plots. Equal timestamps choose the
// post-change state, not the artificial pre-change vertex.
export function analysisCursorIndex(times,time,step=false)
{
	if(!times.length||!Number.isFinite(time))return -1;
	let low=0,high=times.length;
	while(low<high){const mid=(low+high)>>>1;if(times[mid]<=time)low=mid+1;else high=mid;}
	if(step||low===times.length)return Math.max(0,low-1);
	if(low===0)return 0;
	return time-times[low-1]<=times[low]-time?low-1:low;
}

// Shared axis for series with the same physical unit. A small padding prevents
// constant traces from sitting against the frame; no fabricated data points.
export function analysisChartScale(group)
{
	let min=Infinity,max=-Infinity;
	for(const s of group.series)for(const v of s.values)if(Number.isFinite(v)){min=Math.min(min,v);max=Math.max(max,v);}
	if(!Number.isFinite(min))return null;
	const binary=group.axis==='0 / 1';
	if(binary)return {min:0,max:1,ticks:[0,1]};
	if(group.axis==='%')return {min:0,max:100,ticks:[0,25,50,75,100]};
	const pad=Math.max((max-min)*.09,group.axis==='°C'?.25:Math.abs(max)*.025,.01);
	let lo=min-pad,hi=max+pad;
	if(['l/h','W','kWh','Wh','m³'].includes(group.axis))lo=Math.max(0,lo);
	const raw=(hi-lo)/4,base=10**Math.floor(Math.log10(raw));
	const step=([1,2,2.5,5,10].find(v=>v*base>=raw)||10)*base;
	lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
	if(hi<=lo)hi=lo+step;
	const ticks=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>Number((lo+i*step).toPrecision(12)));
	return {min:lo,max:hi,ticks};
}
function chartX(group,time){return CHART_L+clamp((time-group.times[0])/(group.times.at(-1)-group.times[0]||1),0,1)*(CHART_R-CHART_L);}
function chartY(scale,value){return CHART_B-(value-scale.min)/(scale.max-scale.min)*(CHART_B-CHART_T);}
function chartColor(series){return /^[0-9A-Fa-f]{6}$/.test(series.color||'')?'#'+series.color:'#459cb8';}
function chartPath(group,series,scale)
{
	let path='',previous=false;const dots=[];
	for(let i=0;i<group.times.length;i++){
		const v=series.values[i];
		if(!Number.isFinite(v)){previous=false;continue;}
		const x=chartX(group,group.times[i]).toFixed(2),y=chartY(scale,v).toFixed(2);
		path+=`${previous?'L':'M'}${x} ${y} `;
		if(!previous&&!Number.isFinite(series.values[i+1]))dots.push(`<circle cx="${x}" cy="${y}" r="2" fill="${chartColor(series)}"/>`);
		previous=true;
	}
	return `<path d="${path}" fill="none" stroke="${chartColor(series)}" stroke-width="1.7" ${series.dash?'stroke-dasharray="5 3"':''} stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${dots.join('')}`;
}
export function renderAnalysisPlot(group,index)
{
	const scale=analysisChartScale(group);if(!scale)return '';
	const binary=group.axis==='0 / 1';
	const ticks=scale.ticks.map(v=>{const y=chartY(scale,v).toFixed(2);return `<path d="M${CHART_L} ${y}H${CHART_R}" class="analysis-grid-line"/><text x="${CHART_L-7}" y="${Number(y)+4}" text-anchor="end">${binary?(v?htText('An'):htText('Aus')):chartEsc(chartFmt(v))}</text>`;}).join('');
	const from=group.times[0],to=group.times.at(-1);
	const times=[from,(from+to)/2,to].map((t,i)=>`<text x="${chartX(group,t)}" y="${CHART_B+23}" text-anchor="${['start','middle','end'][i]}">${chartEsc(chartFormatters().tick.format(t))}</text>`).join('');
	const legend=group.series.map(s=>`<span><i style="--analysis-series:${chartColor(s)}"${s.dash?' class="dashed"':''}></i>${chartEsc(s.label)}</span>`).join('');
	const markers=group.series.map(s=>`<circle data-analysis-marker r="3.5" fill="${chartColor(s)}" stroke="var(--ht-room)" stroke-width="1.2" visibility="hidden"/>`).join('');
	return htTemplate`<article class="analysis-chart analysis-plot" data-analysis-plot="${index}"><div class="analysis-plot-title"><strong>${chartEsc(group.title)}</strong><small>${chartEsc(binary?htText('Zustand'):group.axis)}</small></div><div class="analysis-plot-legend">${legend}</div><div class="analysis-plot-frame"><svg data-analysis-plot-svg viewBox="0 0 ${CHART_W} ${CHART_H}" tabindex="0" role="img" aria-label="${chartEsc(group.title)}. Maus oder Pfeiltasten für Messwerte."><g class="analysis-plot-axis">${ticks}${times}</g>${group.series.map(s=>chartPath(group,s,scale)).join('')}<g data-analysis-cursor visibility="hidden" pointer-events="none"><line data-analysis-cursor-line y1="${CHART_T}" y2="${CHART_B}" class="analysis-cursor-line"/>${markers}</g></svg><div class="analysis-cursor-tooltip" data-analysis-tooltip hidden><strong data-analysis-tooltip-time></strong><div data-analysis-tooltip-values></div><small>${group.exact?htText('Zustand zum Zeitpunkt'):htText('Historische Stichprobe')}</small></div></div></article>`;
}
function chartCursorHide(plot){plot.querySelector('[data-analysis-cursor]')?.setAttribute('visibility','hidden');const tip=plot.querySelector('[data-analysis-tooltip]');if(tip)tip.hidden=true;}
function chartCursorShow(plot,group,time,index)
{
	return htWithLanguage(plot._analysisLanguage||'de',()=>chartCursorShowLocalized(plot,group,time,index));
}
function chartCursorShowLocalized(plot,group,time,index)
{
	const scale=plot._analysisScale;
	const i=index??analysisCursorIndex(group.times,time,group.exact);
	if(i<0||!scale)return;
	const displayedTime=group.exact?clamp(time,group.times[0],group.times.at(-1)):group.times[i];
	const x=chartX(group,displayedTime);
	const cursor=plot.querySelector('[data-analysis-cursor]'),line=plot.querySelector('[data-analysis-cursor-line]');
	cursor.setAttribute('visibility','visible');line.setAttribute('x1',x);line.setAttribute('x2',x);
	const markers=cursor.querySelectorAll('[data-analysis-marker]'),tip=plot.querySelector('[data-analysis-tooltip]');
	for(let n=0;n<markers.length;n++){
		const v=group.series[n].values[i],m=markers[n];m.setAttribute('visibility',Number.isFinite(v)?'visible':'hidden');
		if(Number.isFinite(v)){m.setAttribute('cx',x);m.setAttribute('cy',chartY(scale,v));}
	}
	tip.querySelector('[data-analysis-tooltip-time]').textContent=chartFormatters().date.format(displayedTime);
	const vals=tip.querySelector('[data-analysis-tooltip-values]');
	// Use textContent, including labels supplied by the HA card configuration.
	if(!vals.children.length)for(const s of group.series){const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('b');label.textContent=s.label;label.style.setProperty('--analysis-series',chartColor(s));row.append(label,value);vals.append(row);}
	for(let n=0;n<group.series.length;n++){const v=group.series[n].values[i];vals.children[n].lastElementChild.textContent=group.axis==='0 / 1'?(Number.isFinite(v)?(v?htText('An'):htText('Aus')):'—'):chartFmt(v,group.axis);}
	tip.classList.toggle('analysis-tooltip-right',x<(CHART_L+CHART_R)/2);
	tip.hidden=false;plot._analysisIndex=i;
}
function bindAnalysisPlot(plot,group)
{
	const svg=plot.querySelector('[data-analysis-plot-svg]');plot._analysisLanguage=htLanguage();plot._analysisScale=analysisChartScale(group);plot._analysisIndex=0;
	const update=e=>{
		const rect=svg.getBoundingClientRect();if(!rect.width)return;
		const x=(e.clientX-rect.left)*CHART_W/rect.width;
		const f=clamp((x-CHART_L)/(CHART_R-CHART_L),0,1);
		chartCursorShow(plot,group,group.times[0]+f*(group.times.at(-1)-group.times[0]));
	};
	svg.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')update(e);});
	svg.addEventListener('pointerleave',()=>chartCursorHide(plot));
	svg.addEventListener('pointerup',e=>{if(e.pointerType==='touch')update(e);});
	svg.addEventListener('focus',()=>chartCursorShow(plot,group,group.times[plot._analysisIndex]));
	svg.addEventListener('blur',()=>chartCursorHide(plot));
	svg.addEventListener('keydown',e=>{
		if(e.key==='Escape'){chartCursorHide(plot);return;}
		if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
		e.preventDefault();e.stopPropagation();
		let i=clamp(e.key==='Home'?0:e.key==='End'?group.times.length-1:plot._analysisIndex+(e.key==='ArrowRight'?1:-1),0,group.times.length-1);
		if(group.exact){
			if(e.key==='ArrowLeft')while(i>0&&group.times[i]===group.times[plot._analysisIndex])i--;
			i=analysisCursorIndex(group.times,group.times[i],true);
		}
		chartCursorShow(plot,group,group.times[i],i);
	});
}

// Keep the chart DOM stable across HA live state updates. Only a new analysis
// snapshot (or remount) rebuilds charts; a mouse move never re-renders the card.
export function mountAnalysisCharts(host,result,report,options={})
{
	const language=htLanguage();
	const previous=host&&oAnalysisChartHosts.get(host);
	if(!host||!result||!report||(previous?.report===report&&previous.language===language))return;
	let cache=oAnalysisVisualCache.get(report);if(!cache){cache=new Map();oAnalysisVisualCache.set(report,cache);}
	let visual=cache.get(language);if(!visual){visual=analysisVisualSeries(result,report,options);cache.set(language,visual);}
	const tab=host.dataset.analysisVisualHost;
	// Use aligned single-unit plots in HA; retain dual axes in Excel.
	const groups=visual.groups.filter(g=>!g.secondaryAxis);
	const categories=[['heating',htText('Heizbetrieb und Hydraulik')],['storage',htText('Warmwasser')],['energy',htText('Energie und elektrische Leistung')],['rooms',htText('Raumtemperaturen · Ist und Soll')]];
	const sectionFor=g=>g.section||'heating';
	const sections=categories.filter(([id])=>tab==='rooms'?id==='rooms':id!=='rooms').map(([id,label])=>{
		let plots=groups.map((g,i)=>sectionFor(g)===id?renderAnalysisPlot(g,i):'').join('');
		if(id==='rooms'){
			// A configured room without usable history remains visible, without fabricated curves.
			const remaining=groups.map((g,i)=>({g,i})).filter(({g})=>g.section==='rooms');
			plots=(report.rooms||[]).map((r,roomIndex)=>{
				const title=`${r.circuit} · ${r.name}`,index=remaining.findIndex(({g})=>g.roomIndex===roomIndex);
				if(index>=0){const {g,i}=remaining.splice(index,1)[0];return renderAnalysisPlot(g,i);}
				return htTemplate`<article class="analysis-chart analysis-room-empty"><strong>${chartEsc(title)}</strong><small>Keine historischen Temperaturwerte</small></article>`;
			}).join('');
		}
		return plots?`<section class="analysis-visual-section"><h4>${label}</h4><div class="analysis-charts">${plots}</div></section>`:'';
	}).join('');
	host.innerHTML=sections?htTemplate`${sections}<details class="advisor-missing analysis-detail analysis-chart-quality"><summary>Diagrammdaten</summary><small>Ortszeit · Zustandswechsel oder Stichproben (ca. ${chartEsc(chartFmt(visual.gridMinutes,'min'))}) · kurze Ereignisse zwischen Stichproben können fehlen.</small></details>`:`<p class="advisor-period">${tab==='rooms'?htText('Keine Räume konfiguriert.'):htText('Keine auswertbaren historischen Diagrammwerte.')}</p>`;
	for(const plot of host.querySelectorAll('[data-analysis-plot]'))bindAnalysisPlot(plot,groups[Number(plot.dataset.analysisPlot)]);
	oAnalysisChartHosts.set(host,{report,language});
}
