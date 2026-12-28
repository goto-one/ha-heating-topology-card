import { fuelLabels } from '../configuration/fuel.js';
import { escapeHtml } from '../core/helpers.js';

const aEsc=escapeHtml;
const aFmt=(v,u='',digits=2)=>Number.isFinite(v)?new Intl.NumberFormat('de-DE',{maximumFractionDigits:digits}).format(v)+(u?' '+u:''):'—';
const aDate=t=>Number.isFinite(t)?new Date(t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}):'—';
const aButton=(action,label,extra='')=>`<button type="button" data-advisor-action="${action}" ${extra}>${aEsc(label)}</button>`;
const aMetric=(name,value)=>`<div class="advisor-metric"><small>${aEsc(name)}</small><strong>${aEsc(value)}</strong></div>`;
const aTable=(headers,rows)=>`<div class="advisor-table-scroll"><table><thead><tr>${headers.map(v=>`<th scope="col">${aEsc(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${aEsc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const aStat=(name,s,u)=>[name,aFmt(s.min,u),aFmt(s.mean,u),aFmt(s.max,u),aFmt(s.hours,'h')];
const aEnergy=c=>c?aFmt(c.increase,c.unit,3):'—';
function analysisHist(s)
{
	const max=Math.max(1,...s.histogram.map(b=>b.count));
	return `<div class="analysis-hist">${s.histogram.map(b=>`<div class="analysis-hist-row"><span>${aEsc(b.label)} min</span><div class="analysis-track"><i style="width:${100*b.count/max}%"></i></div><span>${b.count}</span></div>`).join('')}</div>`;
}
function analysisCompareView(c)
{
	if(!c)return '<p class="advisor-period">Keine gleich langen Zeitfenster innerhalb der geladenen Historie verfügbar.</p>';
	const a=c.before,b=c.after,fuel=fuelLabels(a.fuelType);
	const rows=[['Zeitraum',aFmt(a.hours,'h'),aFmt(b.hours,'h')],['Außen Ø',aFmt(a.metrics.outdoor.mean,'°C'),aFmt(b.metrics.outdoor.mean,'°C')],['Vorlauf Ø',aFmt(a.metrics.supply.mean,'°C'),aFmt(b.metrics.supply.mean,'°C')],['Volumenstrom Ø',aFmt(a.metrics.flow.mean,'l/h'),aFmt(b.metrics.flow.mean,'l/h')],['Pumpenanzeige Ø',aFmt(a.metrics.pump.mean,'%'),aFmt(b.metrics.pump.mean,'%')],[fuel.starts,aFmt(a.burner.starts),aFmt(b.burner.starts)],[fuel.runtime,aFmt(a.burner.runtime,'h'),aFmt(b.burner.runtime,'h')],['Vollständige Zyklen Ø',aFmt(a.burner.runs.mean,'min'),aFmt(b.burner.runs.mean,'min')],[fuel.coverage,aFmt(a.burner.coverage,'%'),aFmt(b.burner.coverage,'%')],[`${fuel.short} (erfasste Zunahme)`,aEnergy(a.gas),aEnergy(b.gas)],['Strom (erfasste Zunahme)',aEnergy(a.electricity),aEnergy(b.electricity)],...a.rooms.map((r,i)=>[`${r.circuit} · ${r.name}: Ist Ø`,aFmt(r.actual.mean,'°C'),aFmt(b.rooms[i]?.actual.mean,'°C')])];
	return `<p class="advisor-period">Vorher: ${aEsc(aDate(a.start))} – ${aEsc(aDate(a.end))}<br>Nachher: ${aEsc(aDate(b.start))} – ${aEsc(aDate(b.end))}</p>${aTable(['Kennzahl','Vorher','Nachher'],rows)}<small>Gleich lange Zeitfenster · nicht witterungsbereinigt · Zählerlücken beachten.</small>`;
}
export function renderAnalysisButton(open,status)
{
	return `<button type="button" class="advisor-toggle" data-advisor-action="toggle" aria-expanded="${open}" aria-label="Heating Analysis – Betriebsanalyse" title="Heating Analysis – Betriebsanalyse"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18M7 15l4-5 4 3 6-7"/>${status==='loading'?'<circle cx="20" cy="4" r="2" fill="currentColor"/>':''}</svg></button>`;
}
export const ANALYSIS_TABS = [['overview','Übersicht'],['heating','Heizung'],['rooms','Räume']];
export function analysisTab(value){return ANALYSIS_TABS.some(([id])=>id===value)?value:'overview';}
function analysisTabPanel(id,active,content)
{
	return `<div class="analysis-tab-panel" id="analysis-panel-${id}" data-analysis-tabpanel="${id}" role="tabpanel" aria-labelledby="analysis-tab-${id}"${active===id?'':' hidden'}>${content.join('')}</div>`;
}
export function renderAnalysisPanel(history,report,days,showSources,inventory,stale,ui)
{
	const busy=history.status==='loading';
	const restoring=ui.cacheStatus==='restoring';
	const journal=ui.journal;
	const sections=[],overview=[],heating=[],roomSections=[];
	const active=analysisTab(ui.tab);
	sections.push(`<div class="advisor-heading"><h3>Heating Analysis</h3><small>Betriebsanalyse · nur lesend</small></div><div class="advisor-toolbar"><div class="advisor-ranges" role="group" aria-label="Zeitraum für die nächste Analyse"><small class="analysis-range-label">Nächste Analyse</small>${[1,7,30].map(d=>aButton('range',d===1?'24 h':`${d} Tage`,`data-days="${d}" aria-pressed="${days===d}" ${busy||restoring?'disabled':''}`)).join('')}</div><div class="analysis-toolbar-actions">${busy?aButton('cancel','Abbrechen'):aButton('load',report?'Neue Analyse starten':'Analyse starten',`class="advisor-primary" ${restoring||ui.exportBusy?'disabled':''}`)}${report&&!busy?aButton('export-xlsx',ui.exportBusy?'Excel wird erstellt …':'Excel exportieren',ui.exportBusy?'disabled':'class="advisor-export"'):''}</div></div>`);
	// Keep the successful snapshot in memory, but never mix it with an active run.
	if(busy){
		sections.push(`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([id,label])=>aButton('tab',label,`id="analysis-tab-${id}" data-analysis-tab="${id}" role="tab" aria-selected="${id===active}" disabled`)).join('')}</div>`);
		sections.push(`<div class="analysis-loading" role="status" aria-live="polite" aria-atomic="true"><div class="analysis-loading-heading"><span class="analysis-spinner" aria-hidden="true"></span><strong>Analyse läuft …</strong></div><div class="analysis-loading-track" aria-hidden="true"><i></i></div><small>${history.phase==='processing'?'Messwerte werden ausgewertet …':`Historie wird geladen · ${aEsc(history.progress)} Abfragen`}</small></div>`);
		return `<div class="advisor-panel">${sections.join('')}</div>`;
	}
	// Stable status slots avoid moving existing chart hosts on live updates.
	sections.push(`<div class="analysis-status">${restoring?'<p role="status">Analyse wird geladen …</p>':''}${ui.cacheStatus==='unavailable'?'<p role="status">Lokaler Speicher nicht verfügbar. Vor Dashboardwechsel exportieren.</p>':''}${history.error?`<p role="alert">${aEsc(history.error)}${report?' · Letzte erfolgreiche Analyse angezeigt.':''}</p>`:''}${!report&&!busy&&!restoring?`<p class="advisor-period">${inventory.entries.length} Datenquellen${inventory.omitted?` · ${inventory.omitted} nicht enthalten`:''}</p>`:''}${ui.exportMessage?`<p role="status">${aEsc(ui.exportMessage)}</p>`:''}</div>`);
	if(report){
		const r=report,b=r.burner,fuel=fuelLabels(r.fuelType);
		sections.push(`<p class="advisor-period">${aEsc(aDate(r.start))} – ${aEsc(aDate(r.end))}${stale?' · gespeicherter Stand':''}${ui.created?` · erstellt ${aEsc(aDate(ui.created))}`:''}${ui.cacheStatus==='saved'?' · lokal gespeichert':ui.cacheStatus==='saving'?' · wird gespeichert':''}</p>`);
		sections.push(`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([id,label])=>aButton('tab',label,`id="analysis-tab-${id}" data-analysis-tab="${id}" role="tab" aria-controls="analysis-panel-${id}" aria-selected="${id===active}" tabindex="${id===active?0:-1}"`)).join('')}</div>`);
		overview.push(`<section class="advisor-section"><div class="advisor-metrics">${aMetric(fuel.starts,aFmt(b.starts))}${aMetric('Laufzeit gesamt',aFmt(b.runtime,'h'))}${aMetric('Pause gesamt',aFmt(b.off,'h'))}${aMetric('Ø vollständige Laufzeit',aFmt(b.runs.mean,'min'))}${aMetric('Ø vollständige Pause',aFmt(b.pauses.mean,'min'))}${aMetric('Datenabdeckung',aFmt(b.coverage,'%'))}${aMetric('Ø Volumenstrom',aFmt(r.metrics.flow.mean,'l/h'))}${aMetric('Ø Vorlauf',aFmt(r.metrics.supply.mean,'°C'))}${aMetric('Ø Außen',aFmt(r.metrics.outdoor.mean,'°C'))}${aMetric(`${fuel.short} · Zählerzunahme`,aEnergy(r.gas))}${aMetric('Strom · Zählerzunahme',aEnergy(r.electricity))}${aMetric('Ø Speicher',aFmt(r.metrics.storage.mean,'°C'))}</div></section><section class="advisor-section"><div class="analysis-chart"><strong>Laufzeitverteilung · vollständige Zyklen</strong>${analysisHist(b.runs)}</div><details class="advisor-missing analysis-detail"><summary>Details zum ${aEsc(fuel.operation)}</summary>${aTable(['Vollständige Phasen','Anzahl','Min.','Median','Max.'],[[`${fuel.burner} an`,aFmt(b.runs.count),aFmt(b.runs.min,'min'),aFmt(b.runs.median,'min'),aFmt(b.runs.max,'min')],[`${fuel.burner} aus`,aFmt(b.pauses.count),aFmt(b.pauses.min,'min'),aFmt(b.pauses.median,'min'),aFmt(b.pauses.max,'min')]])}<small>Vollständige Phasen inkl. Warmwasser. Quelle: ${aEsc(b.source||'nicht zugeordnet')}</small></details></section>`);
		heating.push('<div data-analysis-visual-host="heating"></div>');
		roomSections.push('<div data-analysis-visual-host="rooms"></div>');
		heating.push(`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Hydraulik, Temperaturen und Ladezustand</summary>${aTable(['Messgröße','Min.','Ø','Max.','Messzeit'],[aStat('Volumenstrom',r.metrics.flow,'l/h'),aStat('Pumpenanzeige',r.metrics.pump,'%'),aStat('Vorlauf',r.metrics.supply,'°C'),aStat('Rücklauf',r.metrics.return,'°C'),aStat('Spreizung',r.spread,'K'),aStat('Außen',r.metrics.outdoor,'°C'),aStat(`${fuel.modulation} (an)`,r.activeMod,'%'),aStat('Speicher',r.metrics.storage,'°C'),aStat('Wasser-Wärmeleistung (berechnet)',r.thermal,'kW')])}<small>Zeitgewichtet · Pumpenanzeige: Soll/Ist nicht unterschieden · Wärmeleistung: Wasser, 1,163 Wh/l·K.</small>${aTable(['Ladezustand','Dauer',`${fuel.burner} an`,'Ø Durchfluss','Ø Vorlauf'],[['Keine Speicherladung',...analysisModeRow(r.modes.heating)],['Speicherladung',...analysisModeRow(r.modes.storage)],['Unbekannt',...analysisModeRow(r.modes.unknown)]])}</details></section>`);
		if(r.settings.length)heating.push(`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Heizkreisparameter · Historie</summary>${aTable(['Parameter','Min.','Ø','Max.','Messzeit'],r.settings.map(v=>aStat(v.name,v.stats,v.unit)))}</details></section>`);
		roomSections.push(`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Räumen und Heizflächen</summary>${aTable(['Raum','Ist Ø','Soll Ø','Δ Ø','Unter Soll','Paar-Messzeit'],r.rooms.map(v=>[`${v.circuit} · ${v.name}`,aFmt(v.actual.mean,'°C'),aFmt(v.target.mean,'°C'),aFmt(v.delta.mean,'K'),v.delta.hours?aFmt(v.belowHours,'h'):'—',aFmt(v.delta.hours,'h')]))}<small>Δ Ø: gemeinsame gültige Ist-/Soll-Paare. Einzelmittel können abweichen.</small><details class="advisor-missing"><summary>Heizflächen und Quellen</summary>${aTable(['Raum / Heizfläche','Aktiv','Bekannt'],r.rooms.flatMap(v=>v.emitters.map(e=>[`${v.name} · ${e.name} (${e.id||'nicht zugeordnet'})`,aFmt(e.activeHours,'h'),aFmt(e.knownHours,'h')])))}</details></details></section>`);
		heating.push(`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Energie und Zählerqualität</summary><small>Positive Tageszähleränderungen · ${aEsc(fuel.short)}: ${r.gas?r.gas.resets+' Reset(s)'+(r.gas.gap?' · Lücken erkannt':''):'keine auswertbaren Paare'}; Strom: ${r.electricity?r.electricity.resets+' Reset(s)'+(r.electricity.gap?' · Lücken erkannt':''):'keine auswertbaren Paare'}.</small></details></section>`);
	}
	overview.push(`<section class="advisor-section"><div class="advisor-heading"><h4>Änderungsprotokoll</h4>${aButton('journal',ui.showJournal?'Schließen':'Öffnen')}</div>${ui.showJournal?analysisJournalView(journal,ui):''}</section>`);
	if(report)overview.push(`<section class="advisor-section"><div class="advisor-heading"><h4>Zeitraumvergleich</h4>${aButton('compare',ui.compare?'Schließen':'Öffnen')}</div>${ui.compare?`<p>Trennzeitpunkt: ${aEsc(aDate(ui.split))}</p><div class="advisor-actions">${aButton('compare-mid','Mitte des Zeitraums')}</div>${analysisCompareView(ui.comparison)}`:''}</section>`);
	const sources=report?.sources||inventory.entries;
	overview.push(`<section class="advisor-section"><div class="advisor-heading"><h4>Datenquellen (${sources.length})</h4>${aButton('sources',showSources?'Ausblenden':'Anzeigen')}</div>${(report?.omitted||inventory.omitted)?`<p>${report?.omitted||inventory.omitted} Quellen nicht enthalten (Limit oder Abruffehler).</p>`:''}${showSources?aTable(['Entität','Zuordnung','Messzeit','Letzter Zustand'],sources.map(s=>[s.id,s.roles.join(', '),aFmt(s.hours,'h'),s.last&&!s.last.synthetic?`${s.last.state} ${s.last.unit||''}`:'—'])):''}</section>`);
	if(report){
		sections.push(analysisTabPanel('overview',active,overview),analysisTabPanel('heating',active,heating),analysisTabPanel('rooms',active,roomSections));
	}else sections.push(...overview);
	return `<div class="advisor-panel">${sections.join('')}</div>`;
}
function analysisModeRow(m){return [aFmt(m.hours,'h'),aFmt(m.burner,'h'),aFmt(m.flow.mean,'l/h'),aFmt(m.supply.mean,'°C')];}
function analysisJournalView(journal,ui)
{
	if(!journal?.available)return '<p>Lokaler Browserspeicher nicht verfügbar oder ungültig. Bestehende Daten werden nicht überschrieben.</p>';
	return `<div class="advisor-inputs"><label>Änderungszeit (leer = jetzt)<input type="datetime-local" data-analysis-input="time"></label><label>Parameter / Ereignis<input maxlength="120" data-analysis-input="label" placeholder="z. B. Heizkurvenniveau"></label><label>Vorher<input maxlength="120" data-analysis-input="before"></label><label>Nachher<input maxlength="120" data-analysis-input="after"></label><label class="analysis-note">Notiz (optional)<input maxlength="500" data-analysis-input="note"></label></div>${aButton('journal-add','Eintrag speichern')}<p role="status">${aEsc(ui.message||'')}</p>${journal.entries.map((e,i)=>`<div class="analysis-entry"><small>${aEsc(aDate(e.time))}</small><strong>${aEsc(e.label)}</strong><span>${aEsc(e.before)} → ${aEsc(e.after)}</span>${e.note?`<small>${aEsc(e.note)}</small>`:''}<div class="advisor-actions">${aButton('compare-entry','Vorher / Nachher',`data-days="${i}" ${ui.hasReport?'':'disabled'}`)}</div></div>`).join('')||'<small>Noch keine Änderungen dokumentiert.</small>'}`;
}
