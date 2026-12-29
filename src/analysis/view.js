import { htText, htTemplate, htLocale, htSettingName, htMessage, htStatusText } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { escapeHtml } from '../core/helpers.js';
const analysisEscapeHtml = escapeHtml;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisFormatValue
// Date:         2026-12-29
// Return Value: string
// Comments:     Format finite measurements using the active locale and optional unit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisFormatValue = (vValue, sUnit = '', iDigits = 2) => Number.isFinite(vValue) ? new Intl.NumberFormat(htLocale(), { maximumFractionDigits: iDigits }).format(vValue) + (sUnit ? ' ' + sUnit : '') : '—';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisFormatDate
// Date:         2026-12-29
// Return Value: string
// Comments:     Format a report timestamp in local time or display a missing value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisFormatDate = iTime => Number.isFinite(iTime) ? new Date(iTime).toLocaleString(htLocale(), { dateStyle: 'short', timeStyle: 'short' }) : '—';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisActionButton
// Date:         2026-12-29
// Return Value: string
// Comments:     Render a button using the existing analysis action hook and escaped label.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisActionButton = (sAction, sLabel, sExtra = '') => `<button type="button" data-advisor-action="${sAction}" ${sExtra}>${analysisEscapeHtml(sLabel)}</button>`;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisMetricTile
// Date:         2026-12-29
// Return Value: string
// Comments:     Render an escaped label and measurement as an overview tile.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisMetricTile = (sName, vDisplayValue) => `<div class="advisor-metric"><small>${analysisEscapeHtml(sName)}</small><strong>${analysisEscapeHtml(vDisplayValue)}</strong></div>`;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisTable
// Date:         2026-12-29
// Return Value: string
// Comments:     Render escaped headers and cell values in a scrollable HTML table.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisTable = (aHeaders, aRows) => `<div class="advisor-table-scroll"><table><thead><tr>${aHeaders.map(vValue => `<th scope="col">${analysisEscapeHtml(vValue)}</th>`).join('')}</tr></thead><tbody>${aRows.map(oReport => `<tr>${oReport.map(vValue => `<td>${analysisEscapeHtml(vValue)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisStatRow
// Date:         2026-12-29
// Return Value: Array
// Comments:     Format extrema, mean and coverage hours for one statistics row.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisStatRow = (sName, oStats, sUnit) => [sName, analysisFormatValue(oStats.min, sUnit), analysisFormatValue(oStats.mean, sUnit), analysisFormatValue(oStats.max, sUnit), analysisFormatValue(oStats.hours, 'h')];
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisEnergyValue
// Date:         2026-12-29
// Return Value: string
// Comments:     Format the observed counter increase with its original unit.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const analysisEnergyValue = oComparison => oComparison ? analysisFormatValue(oComparison.increase, oComparison.unit, 3) : '—';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisHist
// Date:         2026-12-29
// Return Value: string
// Comments:     Render complete-cycle histogram bars relative to the largest bucket.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisHist(oStats)
{
	const dMaximum = Math.max(1, ...oStats.histogram.map(oBurner => oBurner.count));
	return `<div class="analysis-hist">${oStats.histogram.map(oBurner => `<div class="analysis-hist-row"><span>${analysisEscapeHtml(oBurner.label)} min</span><div class="analysis-track"><i style="width:${100 * oBurner.count / dMaximum}%"></i></div><span>${oBurner.count}</span></div>`).join('')}</div>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCompareView
// Date:         2026-12-29
// Return Value: string
// Comments:     Render equal-duration before/after statistics with the data-quality caveat.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisCompareView(oComparison)
{
	if (!oComparison)
	{
		return htText('<p class="advisor-period">Keine gleich langen Zeitfenster innerhalb der geladenen Historie verfügbar.</p>');
	}
	const oBefore = oComparison.before, oAfter = oComparison.after, oFuel = fuelLabels(oBefore.fuelType);
	const aRows = [[htText('Zeitraum'), analysisFormatValue(oBefore.hours, 'h'), analysisFormatValue(oAfter.hours, 'h')], [htText('Außen Ø'), analysisFormatValue(oBefore.metrics.outdoor.mean, '°C'), analysisFormatValue(oAfter.metrics.outdoor.mean, '°C')], [htText('Vorlauf Ø'), analysisFormatValue(oBefore.metrics.supply.mean, '°C'), analysisFormatValue(oAfter.metrics.supply.mean, '°C')], [htText('Volumenstrom Ø'), analysisFormatValue(oBefore.metrics.flow.mean, 'l/h'), analysisFormatValue(oAfter.metrics.flow.mean, 'l/h')], [htText('Pumpenanzeige Ø'), analysisFormatValue(oBefore.metrics.pump.mean, '%'), analysisFormatValue(oAfter.metrics.pump.mean, '%')], [oFuel.starts, analysisFormatValue(oBefore.burner.starts), analysisFormatValue(oAfter.burner.starts)], [oFuel.runtime, analysisFormatValue(oBefore.burner.runtime, 'h'), analysisFormatValue(oAfter.burner.runtime, 'h')], [htText('Vollständige Zyklen Ø'), analysisFormatValue(oBefore.burner.runs.mean, 'min'), analysisFormatValue(oAfter.burner.runs.mean, 'min')], [oFuel.coverage, analysisFormatValue(oBefore.burner.coverage, '%'), analysisFormatValue(oAfter.burner.coverage, '%')], [htTemplate`${oFuel.short} (erfasste Zunahme)`, analysisEnergyValue(oBefore.gas), analysisEnergyValue(oAfter.gas)], [htText('Strom (erfasste Zunahme)'), analysisEnergyValue(oBefore.electricity), analysisEnergyValue(oAfter.electricity)], ...oBefore.rooms.map((oReport, iIndex) => [htTemplate`${oReport.circuit} · ${oReport.name}: Ist Ø`, analysisFormatValue(oReport.actual.mean, '°C'), analysisFormatValue(oAfter.rooms[iIndex]?.actual.mean, '°C')])];
	return htTemplate`<p class="advisor-period">Vorher: ${analysisEscapeHtml(analysisFormatDate(oBefore.start))} – ${analysisEscapeHtml(analysisFormatDate(oBefore.end))}<br>Nachher: ${analysisEscapeHtml(analysisFormatDate(oAfter.start))} – ${analysisEscapeHtml(analysisFormatDate(oAfter.end))}</p>${analysisTable([htText('Kennzahl'), htText('Vorher'), htText('Nachher')], aRows)}<small>Gleich lange Zeitfenster · nicht witterungsbereinigt · Zählerlücken beachten.</small>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderAnalysisButton
// Date:         2026-12-29
// Return Value: string
// Comments:     Render the analysis toggle and indicate whether history is loading.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderAnalysisButton(bOpen, sStatus)
{
	return htTemplate`<button type="button" class="advisor-toggle" data-advisor-action="toggle" aria-expanded="${bOpen}" aria-label="Heating Analysis – Betriebsanalyse" title="Heating Analysis – Betriebsanalyse"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18M7 15l4-5 4 3 6-7"/>${sStatus === 'loading' ? '<circle cx="20" cy="4" r="2" fill="currentColor"/>' : ''}</svg></button>`;
}
export const ANALYSIS_TABS = [['overview', htMessage('Übersicht')], ['heating', htMessage('Heizung')], ['rooms', htMessage('Räume')]];
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisTab
// Date:         2026-12-29
// Return Value: string
// Comments:     Accept only known analysis tabs, falling back to the overview.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisTab(vDisplayValue)
{
	return ANALYSIS_TABS.some(([sId]) => sId === vDisplayValue) ? vDisplayValue : 'overview';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisTabPanel
// Date:         2026-12-29
// Return Value: string
// Comments:     Render a tab panel using stable IDs and hidden state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisTabPanel(sId, sActiveTab, aContent)
{
	return `<div class="analysis-tab-panel" id="analysis-panel-${sId}" data-analysis-tabpanel="${sId}" role="tabpanel" aria-labelledby="analysis-tab-${sId}"${sActiveTab === sId ? '' : ' hidden'}>${aContent.join('')}</div>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderAnalysisPanel
// Date:         2026-12-29
// Return Value: string
// Comments:     Build the analysis toolbar, loading state, report tabs and detail sections.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderAnalysisPanel(oHistory, oCurrentReport, iDays, bShowSources, oInventory, bStale, oUi)
{
	const bBusy = oHistory.status === 'loading';
	const bRestoring = oUi.cacheStatus === 'restoring';
	const oJournal = oUi.journal;
	const aSections = [], aOverview = [], aHeating = [], aRoomSections = [];
	const sActiveTab = analysisTab(oUi.tab);
	aSections.push(htTemplate`<div class="advisor-heading"><h3>Heating Analysis</h3><small>Betriebsanalyse · nur lesend</small></div><div class="advisor-toolbar"><div class="advisor-ranges" role="group" aria-label="Zeitraum für die nächste Analyse"><small class="analysis-range-label">Nächste Analyse</small>${[1, 7, 30].map(iDays2 => analysisActionButton('range', iDays2 === 1 ? '24 h' : htTemplate`${iDays2} Tage`, `data-days="${iDays2}" aria-pressed="${iDays === iDays2}" ${bBusy || bRestoring ? 'disabled' : ''}`)).join('')}</div><div class="analysis-toolbar-actions">${bBusy ? analysisActionButton('cancel', htText('Abbrechen')) : analysisActionButton('load', oCurrentReport ? htText('Neue Analyse starten') : htText('Analyse starten'), `class="advisor-primary" ${bRestoring || oUi.exportBusy ? 'disabled' : ''}`)}${oCurrentReport && !bBusy ? analysisActionButton('export-xlsx', oUi.exportBusy ? htText('Excel wird erstellt …') : htText('Excel exportieren'), oUi.exportBusy ? 'disabled' : 'class="advisor-export"') : ''}</div></div>`);
	// Keep the successful snapshot in memory, but never mix it with an active run.
	if (bBusy)
	{
		aSections.push(htTemplate`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([sId, sLabel]) => analysisActionButton('tab', htStatusText(sLabel), `id="analysis-tab-${sId}" data-analysis-tab="${sId}" role="tab" aria-selected="${sId === sActiveTab}" disabled`)).join('')}</div>`);
		aSections.push(htTemplate`<div class="analysis-loading" role="status" aria-live="polite" aria-atomic="true"><div class="analysis-loading-heading"><span class="analysis-spinner" aria-hidden="true"></span><strong>Analyse läuft …</strong></div><div class="analysis-loading-track" aria-hidden="true"><i></i></div><small>${oHistory.phase === 'processing' ? htText('Messwerte werden ausgewertet …') : htTemplate`Historie wird geladen · ${analysisEscapeHtml(oHistory.progress)} Abfragen`}</small></div>`);
		return `<div class="advisor-panel">${aSections.join('')}</div>`;
	}
	// Stable status slots avoid moving existing chart hosts on live updates.
	aSections.push(`<div class="analysis-status">${bRestoring ? htText('<p role="status">Analyse wird geladen …</p>') : ''}${oUi.cacheStatus === 'unavailable' ? htText('<p role="status">Lokaler Speicher nicht verfügbar. Vor Dashboardwechsel exportieren.</p>') : ''}${oHistory.error ? `<p role="alert">${analysisEscapeHtml(htStatusText(oHistory.error))}${oCurrentReport ? htText(' · Letzte erfolgreiche Analyse angezeigt.') : ''}</p>` : ''}${!oCurrentReport && !bBusy && !bRestoring ? htTemplate`<p class="advisor-period">${oInventory.entries.length} Datenquellen${oInventory.omitted ? htTemplate` · ${oInventory.omitted} nicht enthalten` : ''}</p>` : ''}${oUi.exportMessage ? `<p role="status">${analysisEscapeHtml(oUi.exportMessage.startsWith('Excel-Export fehlgeschlagen: ') ? htText('Excel-Export fehlgeschlagen: ') + htStatusText(oUi.exportMessage.slice('Excel-Export fehlgeschlagen: '.length)) : htStatusText(oUi.exportMessage))}</p>` : ''}</div>`);
	if (oCurrentReport)
	{
		const oReport = oCurrentReport, oBurner = oReport.burner, oFuel = fuelLabels(oReport.fuelType);
		aSections.push(`<p class="advisor-period">${analysisEscapeHtml(analysisFormatDate(oReport.start))} – ${analysisEscapeHtml(analysisFormatDate(oReport.end))}${bStale ? htText(' · gespeicherter Stand') : ''}${oUi.created ? htTemplate` · erstellt ${analysisEscapeHtml(analysisFormatDate(oUi.created))}` : ''}${oUi.cacheStatus === 'saved' ? htText(' · lokal gespeichert') : oUi.cacheStatus === 'saving' ? htText(' · wird gespeichert') : ''}</p>`);
		aSections.push(htTemplate`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([sId, sLabel]) => analysisActionButton('tab', htStatusText(sLabel), `id="analysis-tab-${sId}" data-analysis-tab="${sId}" role="tab" aria-controls="analysis-panel-${sId}" aria-selected="${sId === sActiveTab}" tabindex="${sId === sActiveTab ? 0 : -1}"`)).join('')}</div>`);
		aOverview.push(htTemplate`<section class="advisor-section"><div class="advisor-metrics">${analysisMetricTile(oFuel.starts, analysisFormatValue(oBurner.starts))}${analysisMetricTile(htText('Laufzeit gesamt'), analysisFormatValue(oBurner.runtime, 'h'))}${analysisMetricTile(htText('Pause gesamt'), analysisFormatValue(oBurner.off, 'h'))}${analysisMetricTile(htText('Ø vollständige Laufzeit'), analysisFormatValue(oBurner.runs.mean, 'min'))}${analysisMetricTile(htText('Ø vollständige Pause'), analysisFormatValue(oBurner.pauses.mean, 'min'))}${analysisMetricTile(htText('Datenabdeckung'), analysisFormatValue(oBurner.coverage, '%'))}${analysisMetricTile(htText('Ø Volumenstrom'), analysisFormatValue(oReport.metrics.flow.mean, 'l/h'))}${analysisMetricTile(htText('Ø Vorlauf'), analysisFormatValue(oReport.metrics.supply.mean, '°C'))}${analysisMetricTile(htText('Ø Außen'), analysisFormatValue(oReport.metrics.outdoor.mean, '°C'))}${analysisMetricTile(htTemplate`${oFuel.short} · Zählerzunahme`, analysisEnergyValue(oReport.gas))}${analysisMetricTile(htText('Strom · Zählerzunahme'), analysisEnergyValue(oReport.electricity))}${analysisMetricTile(htText('Ø Speicher'), analysisFormatValue(oReport.metrics.storage.mean, '°C'))}</div></section><section class="advisor-section"><div class="analysis-chart"><strong>Laufzeitverteilung · vollständige Zyklen</strong>${analysisHist(oBurner.runs)}</div><details class="advisor-missing analysis-detail"><summary>Details zum ${analysisEscapeHtml(oFuel.operation)}</summary>${analysisTable([htText('Vollständige Phasen'), htText('Anzahl'), 'Min.', htText('Median'), 'Max.'], [[htTemplate`${oFuel.burner} an`, analysisFormatValue(oBurner.runs.count), analysisFormatValue(oBurner.runs.min, 'min'), analysisFormatValue(oBurner.runs.median, 'min'), analysisFormatValue(oBurner.runs.max, 'min')], [htTemplate`${oFuel.burner} aus`, analysisFormatValue(oBurner.pauses.count), analysisFormatValue(oBurner.pauses.min, 'min'), analysisFormatValue(oBurner.pauses.median, 'min'), analysisFormatValue(oBurner.pauses.max, 'min')]])}<small>Vollständige Phasen inkl. Warmwasser. Quelle: ${analysisEscapeHtml(oBurner.source || htText('nicht zugeordnet'))}</small></details></section>`);
		aHeating.push('<div data-analysis-visual-host="heating"></div>');
		aRoomSections.push('<div data-analysis-visual-host="rooms"></div>');
		aHeating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Hydraulik, Temperaturen und Ladezustand</summary>${analysisTable([htText('Messgröße'), 'Min.', 'Ø', 'Max.', htText('Messzeit')], [analysisStatRow(htText('Volumenstrom'), oReport.metrics.flow, 'l/h'), analysisStatRow(htText('Pumpenanzeige'), oReport.metrics.pump, '%'), analysisStatRow(htText('Vorlauf'), oReport.metrics.supply, '°C'), analysisStatRow(htText('Rücklauf'), oReport.metrics.return, '°C'), analysisStatRow(htText('Spreizung'), oReport.spread, 'K'), analysisStatRow(htText('Außen'), oReport.metrics.outdoor, '°C'), analysisStatRow(htTemplate`${oFuel.modulation} (an)`, oReport.activeMod, '%'), analysisStatRow(htText('Speicher'), oReport.metrics.storage, '°C'), analysisStatRow(htText('Wasser-Wärmeleistung (berechnet)'), oReport.thermal, 'kW')])}<small>Zeitgewichtet · Pumpenanzeige: Soll/Ist nicht unterschieden · Wärmeleistung: Wasser, 1,163 Wh/l·K.</small>${analysisTable([htText('Ladezustand'), htText('Dauer'), htTemplate`${oFuel.burner} an`, htText('Ø Durchfluss'), htText('Ø Vorlauf')], [[htText('Keine Speicherladung'), ...analysisModeRow(oReport.modes.heating)], [htText('Speicherladung'), ...analysisModeRow(oReport.modes.storage)], [htText('Unbekannt'), ...analysisModeRow(oReport.modes.unknown)]])}</details></section>`);
		if (oReport.settings.length)
		{
			aHeating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Heizkreisparameter · Historie</summary>${analysisTable([htText('Parameter'), 'Min.', 'Ø', 'Max.', htText('Messzeit')], oReport.settings.map(vValue => analysisStatRow(htSettingName(vValue.name), vValue.stats, vValue.unit)))}</details></section>`);
		}
		aRoomSections.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Räumen und Heizflächen</summary>${analysisTable([htText('Raum'), htText('Ist Ø'), htText('Soll Ø'), 'Δ Ø', htText('Unter Soll'), htText('Paar-Messzeit')], oReport.rooms.map(vValue => [`${vValue.circuit} · ${vValue.name}`, analysisFormatValue(vValue.actual.mean, '°C'), analysisFormatValue(vValue.target.mean, '°C'), analysisFormatValue(vValue.delta.mean, 'K'), vValue.delta.hours ? analysisFormatValue(vValue.belowHours, 'h') : '—', analysisFormatValue(vValue.delta.hours, 'h')]))}<small>Δ Ø: gemeinsame gültige Ist-/Soll-Paare. Einzelmittel können abweichen.</small><details class="advisor-missing"><summary>Heizflächen und Quellen</summary>${analysisTable([htText('Raum / Heizfläche'), htText('Aktiv'), htText('Bekannt')], oReport.rooms.flatMap(vValue => vValue.emitters.map(oEntry => [`${vValue.name} · ${oEntry.name} (${oEntry.id || htText('nicht zugeordnet')})`, analysisFormatValue(oEntry.activeHours, 'h'), analysisFormatValue(oEntry.knownHours, 'h')])))}</details></details></section>`);
		aHeating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Energie und Zählerqualität</summary><small>Positive Tageszähleränderungen · ${analysisEscapeHtml(oFuel.short)}: ${oReport.gas ? oReport.gas.resets + ' ' + htText('Reset(s)') + (oReport.gas.gap ? htText(' · Lücken erkannt') : '') : htText('keine auswertbaren Paare')}; Strom: ${oReport.electricity ? oReport.electricity.resets + ' ' + htText('Reset(s)') + (oReport.electricity.gap ? htText(' · Lücken erkannt') : '') : htText('keine auswertbaren Paare')}.</small></details></section>`);
	}
	aOverview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Änderungsprotokoll</h4>${analysisActionButton('journal', oUi.showJournal ? htText('Schließen') : htText('Öffnen'))}</div>${oUi.showJournal ? analysisJournalView(oJournal, oUi) : ''}</section>`);
	if (oCurrentReport)
	{
		aOverview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Zeitraumvergleich</h4>${analysisActionButton('compare', oUi.compare ? htText('Schließen') : htText('Öffnen'))}</div>${oUi.compare ? htTemplate`<p>Trennzeitpunkt: ${analysisEscapeHtml(analysisFormatDate(oUi.split))}</p><div class="advisor-actions">${analysisActionButton('compare-mid', htText('Mitte des Zeitraums'))}</div>${analysisCompareView(oUi.comparison)}` : ''}</section>`);
	}
	const aSources = oCurrentReport?.sources || oInventory.entries;
	aOverview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Datenquellen (${aSources.length})</h4>${analysisActionButton('sources', bShowSources ? htText('Ausblenden') : htText('Anzeigen'))}</div>${(oCurrentReport?.omitted || oInventory.omitted) ? htTemplate`<p>${oCurrentReport?.omitted || oInventory.omitted} Quellen nicht enthalten (Limit oder Abruffehler).</p>` : ''}${bShowSources ? analysisTable([htText('Entität'), htText('Zuordnung'), htText('Messzeit'), htText('Letzter Zustand')], aSources.map(oStats => [oStats.id, oStats.roles.join(', '), analysisFormatValue(oStats.hours, 'h'), oStats.last && !oStats.last.synthetic ? `${oStats.last.state} ${oStats.last.unit || ''}` : '—'])) : ''}</section>`);
	if (oCurrentReport)
	{
		aSections.push(analysisTabPanel('overview', sActiveTab, aOverview), analysisTabPanel('heating', sActiveTab, aHeating), analysisTabPanel('rooms', sActiveTab, aRoomSections));
	}
	else
	{
		aSections.push(...aOverview);
	}
	return `<div class="advisor-panel">${aSections.join('')}</div>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisModeRow
// Date:         2026-12-29
// Return Value: Array
// Comments:     Format the duration, burner runtime, flow and supply temperature of one route.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisModeRow(oMode)
{
	return [analysisFormatValue(oMode.hours, 'h'), analysisFormatValue(oMode.burner, 'h'), analysisFormatValue(oMode.flow.mean, 'l/h'), analysisFormatValue(oMode.supply.mean, '°C')];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisJournalView
// Date:         2026-12-29
// Return Value: string
// Comments:     Render journal entry controls and escaped recorded change details.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisJournalView(oJournal, oUi)
{
	if (!oJournal?.available)
	{
		return htText('<p>Lokaler Browserspeicher nicht verfügbar oder ungültig. Bestehende Daten werden nicht überschrieben.</p>');
	}
	return htTemplate`<div class="advisor-inputs"><label>Änderungszeit (leer = jetzt)<input type="datetime-local" data-analysis-input="time"></label><label>Parameter / Ereignis<input maxlength="120" data-analysis-input="label" placeholder="z. B. Heizkurvenniveau"></label><label>Vorher<input maxlength="120" data-analysis-input="before"></label><label>Nachher<input maxlength="120" data-analysis-input="after"></label><label class="analysis-note">Notiz (optional)<input maxlength="500" data-analysis-input="note"></label></div>${analysisActionButton('journal-add', htText('Eintrag speichern'))}<p role="status">${analysisEscapeHtml(htStatusText(oUi.message || ''))}</p>${oJournal.entries.map((oEntry, iIndex) => `<div class="analysis-entry"><small>${analysisEscapeHtml(analysisFormatDate(oEntry.time))}</small><strong>${analysisEscapeHtml(oEntry.label)}</strong><span>${analysisEscapeHtml(oEntry.before)} → ${analysisEscapeHtml(oEntry.after)}</span>${oEntry.note ? `<small>${analysisEscapeHtml(oEntry.note)}</small>` : ''}<div class="advisor-actions">${analysisActionButton('compare-entry', htText('Vorher / Nachher'), `data-days="${iIndex}" ${oUi.hasReport ? '' : 'disabled'}`)}</div></div>`).join('') || htText('<small>Noch keine Änderungen dokumentiert.</small>')}`;
}
