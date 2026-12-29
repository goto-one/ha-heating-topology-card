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
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartFormatters
// Date:         2026-12-29
// Return Value: object
// Comments:     Cache locale-specific number, time and date formatters.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartFormatters()
{
	const sLocale = htLocale();
	if (!oChartFormatters.has(sLocale))
	{
		oChartFormatters.set(sLocale, {
			number: new Intl.NumberFormat(sLocale, { maximumFractionDigits: 2 }), date: new Intl.DateTimeFormat(sLocale, {
				day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
			}), tick: new Intl.DateTimeFormat(sLocale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
		});
	}
	return oChartFormatters.get(sLocale);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     fnChartFmt
// Date:         2026-12-29
// Return Value: string
// Comments:     Format a finite chart measurement with its unit; display missing values as a dash.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const fnChartFmt = (dValue, sUnit = '') => Number.isFinite(dValue) ? chartFormatters().number.format(dValue) + (sUnit ? ' ' + sUnit : '') : '—';
const fnChartEsc = escapeHtml;
// The closest displayed sample for sampled series; the last known state at
// the cursor timestamp for exact step plots. Equal timestamps choose the
// post-change state, not the artificial pre-change vertex.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisCursorIndex
// Date:         2026-12-29
// Return Value: number
// Comments:     Find the nearest plotted sample or the last change-driven state; prefer post-change values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisCursorIndex(aTimes, iTime, vStep = false)
{
	if (!aTimes.length || !Number.isFinite(iTime))
	{
		return -1;
	}
	let dLow = 0, dHigh = aTimes.length;
	while (dLow < dHigh)
	{
		const iMid = (dLow + dHigh) >>> 1;
		if (aTimes[iMid] <= iTime)
		{
			dLow = iMid + 1;
		}
		else
		{
			dHigh = iMid;
		}
	}
	if (vStep || dLow === aTimes.length)
	{
		return Math.max(0, dLow - 1);
	}
	if (dLow === 0)
	{
		return 0;
	}
	return iTime - aTimes[dLow - 1] <= aTimes[dLow] - iTime ? dLow - 1 : dLow;
}
// Shared axis for series with the same physical unit. A small padding prevents
// constant traces from sitting against the frame; no fabricated data points.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisChartScale
// Date:         2026-12-29
// Return Value: object|null
// Comments:     Derive a unit-appropriate axis and ticks from finite measurements only.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisChartScale(oGroup)
{
	let dMinimum = Infinity, dMaximum = -Infinity;
	for (const oSeries of oGroup.series)
	{
		for (const dValue of oSeries.values)
		{
			if (Number.isFinite(dValue))
			{
				dMinimum = Math.min(dMinimum, dValue);
				dMaximum = Math.max(dMaximum, dValue);
			}
		}
	}
	if (!Number.isFinite(dMinimum))
	{
		return null;
	}
	const bBinary = oGroup.axis === '0 / 1';
	if (bBinary)
	{
		return { min: 0, max: 1, ticks: [0, 1] };
	}
	if (oGroup.axis === '%')
	{
		return { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] };
	}
	const dPadding = Math.max((dMaximum - dMinimum) * .09, oGroup.axis === '°C' ? .25 : Math.abs(dMaximum) * .025, .01);
	let dAxisMin = dMinimum - dPadding, dAxisMax = dMaximum + dPadding;
	if (['l/h', 'W', 'kWh', 'Wh', 'm³'].includes(oGroup.axis))
	{
		dAxisMin = Math.max(0, dAxisMin);
	}
	const dRawStep = (dAxisMax - dAxisMin) / 4, dBase = 10 ** Math.floor(Math.log10(dRawStep));
	const vStep = ([1, 2, 2.5, 5, 10].find(dValue => dValue * dBase >= dRawStep) || 10) * dBase;
	dAxisMin = Math.floor(dAxisMin / vStep) * vStep;
	dAxisMax = Math.ceil(dAxisMax / vStep) * vStep;
	if (dAxisMax <= dAxisMin)
	{
		dAxisMax = dAxisMin + vStep;
	}
	const aTicks = Array.from({ length: Math.round((dAxisMax - dAxisMin) / vStep) + 1 }, (_, iIndex) => Number((dAxisMin + iIndex * vStep).toPrecision(12)));
	return { min: dAxisMin, max: dAxisMax, ticks: aTicks };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartX
// Date:         2026-12-29
// Return Value: number
// Comments:     Map the timestamp to a clamped horizontal SVG coordinate.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartX(oGroup, iTime)
{
	return CHART_L + clamp((iTime - oGroup.times[0]) / (oGroup.times.at(-1) - oGroup.times[0] || 1), 0, 1) * (CHART_R - CHART_L);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartY
// Date:         2026-12-29
// Return Value: number
// Comments:     Map a value on the selected axis to a vertical SVG coordinate.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartY(oScale, vValue)
{
	return CHART_B - (vValue - oScale.min) / (oScale.max - oScale.min) * (CHART_B - CHART_T);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartColor
// Date:         2026-12-29
// Return Value: string
// Comments:     Accept a six-digit series colour or use the neutral chart fallback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartColor(oSeries)
{
	return /^[0-9A-Fa-f]{6}$/.test(oSeries.color || '') ? '#' + oSeries.color : '#459cb8';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartPath
// Date:         2026-12-29
// Return Value: string
// Comments:     Build SVG trace segments without connecting across missing samples.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartPath(oGroup, oSeries, oScale)
{
	let sPath = '', bPrevious = false;
	const aDots = [];
	for (let iIndex = 0; iIndex < oGroup.times.length; iIndex++)
	{
		const dValue = oSeries.values[iIndex];
		if (!Number.isFinite(dValue))
		{
			bPrevious = false;
			continue;
		}
		const dX = chartX(oGroup, oGroup.times[iIndex]).toFixed(2), dY = chartY(oScale, dValue).toFixed(2);
		sPath += `${bPrevious ? 'L' : 'M'}${dX} ${dY} `;
		if (!bPrevious && !Number.isFinite(oSeries.values[iIndex + 1]))
		{
			aDots.push(`<circle cx="${dX}" cy="${dY}" r="2" fill="${chartColor(oSeries)}"/>`);
		}
		bPrevious = true;
	}
	return `<path d="${sPath}" fill="none" stroke="${chartColor(oSeries)}" stroke-width="1.7" ${oSeries.dash ? 'stroke-dasharray="5 3"' : ''} stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${aDots.join('')}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderAnalysisPlot
// Date:         2026-12-29
// Return Value: string
// Comments:     Render an accessible SVG plot with legend, axis labels and hidden cursor.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderAnalysisPlot(oGroup, iSelectedIndex)
{
	const oScale = analysisChartScale(oGroup);
	if (!oScale)
	{
		return '';
	}
	const bBinary = oGroup.axis === '0 / 1';
	const aTicks = oScale.ticks.map(dValue =>
	{
		const dY = chartY(oScale, dValue).toFixed(2);
		return `<path d="M${CHART_L} ${dY}H${CHART_R}" class="analysis-grid-line"/><text x="${CHART_L - 7}" y="${Number(dY) + 4}" text-anchor="end">${bBinary ? (dValue ? htText('An') : htText('Aus')) : fnChartEsc(fnChartFmt(dValue))}</text>`;
	}).join('');
	const iFrom = oGroup.times[0], iTo = oGroup.times.at(-1);
	const aTimes = [iFrom, (iFrom + iTo) / 2, iTo].map((iTickTime, iIndex) => `<text x="${chartX(oGroup, iTickTime)}" y="${CHART_B + 23}" text-anchor="${['start', 'middle', 'end'][iIndex]}">${fnChartEsc(chartFormatters().tick.format(iTickTime))}</text>`).join('');
	const sLegend = oGroup.series.map(oSeries => `<span><i style="--analysis-series:${chartColor(oSeries)}"${oSeries.dash ? ' class="dashed"' : ''}></i>${fnChartEsc(oSeries.label)}</span>`).join('');
	const vMarkers = oGroup.series.map(oSeries => `<circle data-analysis-marker r="3.5" fill="${chartColor(oSeries)}" stroke="var(--ht-room)" stroke-width="1.2" visibility="hidden"/>`).join('');
	return htTemplate`<article class="analysis-chart analysis-plot" data-analysis-plot="${iSelectedIndex}"><div class="analysis-plot-title"><strong>${fnChartEsc(oGroup.title)}</strong><small>${fnChartEsc(bBinary ? htText('Zustand') : oGroup.axis)}</small></div><div class="analysis-plot-legend">${sLegend}</div><div class="analysis-plot-frame"><svg data-analysis-plot-svg viewBox="0 0 ${CHART_W} ${CHART_H}" tabindex="0" role="img" aria-label="${fnChartEsc(oGroup.title)}. Maus oder Pfeiltasten für Messwerte."><g class="analysis-plot-axis">${aTicks}${aTimes}</g>${oGroup.series.map(oSeries => chartPath(oGroup, oSeries, oScale)).join('')}<g data-analysis-cursor visibility="hidden" pointer-events="none"><line data-analysis-cursor-line y1="${CHART_T}" y2="${CHART_B}" class="analysis-cursor-line"/>${vMarkers}</g></svg><div class="analysis-cursor-tooltip" data-analysis-tooltip hidden><strong data-analysis-tooltip-time></strong><div data-analysis-tooltip-values></div><small>${oGroup.exact ? htText('Zustand zum Zeitpunkt') : htText('Historische Stichprobe')}</small></div></div></article>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartCursorHide
// Date:         2026-12-29
// Return Value: void
// Comments:     Hide the crosshair and tooltip when the pointer or focus leaves the plot.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartCursorHide(oPlot)
{
	oPlot.querySelector('[data-analysis-cursor]')?.setAttribute('visibility', 'hidden');
	const oTooltip = oPlot.querySelector('[data-analysis-tooltip]');
	if (oTooltip)
	{
		oTooltip.hidden = true;
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartCursorShow
// Date:         2026-12-29
// Return Value: void
// Comments:     Render the cursor using the language captured when the plot was mounted.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartCursorShow(oPlot, oGroup, iTime, iSelectedIndex)
{
	return htWithLanguage(oPlot._analysisLanguage || 'de', () => chartCursorShowLocalized(oPlot, oGroup, iTime, iSelectedIndex));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     chartCursorShowLocalized
// Date:         2026-12-29
// Return Value: void
// Comments:     Move cursor and markers and update tooltip values without rebuilding the plot.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function chartCursorShowLocalized(oPlot, oGroup, iTime, iSelectedIndex)
{
	const oScale = oPlot._analysisScale;
	const iIndex = iSelectedIndex ?? analysisCursorIndex(oGroup.times, iTime, oGroup.exact);
	if (iIndex < 0 || !oScale)
	{
		return;
	}
	const iDisplayedTime = oGroup.exact ? clamp(iTime, oGroup.times[0], oGroup.times.at(-1)) : oGroup.times[iIndex];
	const dX = chartX(oGroup, iDisplayedTime);
	const oCursor = oPlot.querySelector('[data-analysis-cursor]'), oLine = oPlot.querySelector('[data-analysis-cursor-line]');
	oCursor.setAttribute('visibility', 'visible');
	oLine.setAttribute('x1', dX);
	oLine.setAttribute('x2', dX);
	const vMarkers = oCursor.querySelectorAll('[data-analysis-marker]'), oTooltip = oPlot.querySelector('[data-analysis-tooltip]');
	for (let iSeriesIndex = 0; iSeriesIndex < vMarkers.length; iSeriesIndex++)
	{
		const dValue = oGroup.series[iSeriesIndex].values[iIndex], oMarker = vMarkers[iSeriesIndex];
		oMarker.setAttribute('visibility', Number.isFinite(dValue) ? 'visible' : 'hidden');
		if (Number.isFinite(dValue))
		{
			oMarker.setAttribute('cx', dX);
			oMarker.setAttribute('cy', chartY(oScale, dValue));
		}
	}
	oTooltip.querySelector('[data-analysis-tooltip-time]').textContent = chartFormatters().date.format(iDisplayedTime);
	const oValues = oTooltip.querySelector('[data-analysis-tooltip-values]');
	// Use textContent, including labels supplied by the HA card configuration.
	if (!oValues.children.length)
	{
		for (const oSeries of oGroup.series)
		{
			const oRow = document.createElement('div'), oLabel = document.createElement('span'), vValue = document.createElement('b');
			oLabel.textContent = oSeries.label;
			oLabel.style.setProperty('--analysis-series', chartColor(oSeries));
			oRow.append(oLabel, vValue);
			oValues.append(oRow);
		}
	}
	for (let iSeriesIndex = 0; iSeriesIndex < oGroup.series.length; iSeriesIndex++)
	{
		const dValue = oGroup.series[iSeriesIndex].values[iIndex];
		oValues.children[iSeriesIndex].lastElementChild.textContent = oGroup.axis === '0 / 1' ? (Number.isFinite(dValue) ? (dValue ? htText('An') : htText('Aus')) : '—') : fnChartFmt(dValue, oGroup.axis);
	}
	oTooltip.classList.toggle('analysis-tooltip-right', dX < (CHART_L + CHART_R) / 2);
	oTooltip.hidden = false;
	oPlot._analysisIndex = iIndex;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     bindAnalysisPlot
// Date:         2026-12-29
// Return Value: void
// Comments:     Bind mouse, touch and keyboard cursor navigation to an individual plot.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function bindAnalysisPlot(oPlot, oGroup)
{
	const oSvg = oPlot.querySelector('[data-analysis-plot-svg]');
	oPlot._analysisLanguage = htLanguage();
	oPlot._analysisScale = analysisChartScale(oGroup);
	oPlot._analysisIndex = 0;
	const fnUpdate = oEvent =>
	{
		const oRect = oSvg.getBoundingClientRect();
		if (!oRect.width)
		{
			return;
		}
		const dX = (oEvent.clientX - oRect.left) * CHART_W / oRect.width;
		const dFraction = clamp((dX - CHART_L) / (CHART_R - CHART_L), 0, 1);
		chartCursorShow(oPlot, oGroup, oGroup.times[0] + dFraction * (oGroup.times.at(-1) - oGroup.times[0]));
	};
	oSvg.addEventListener('pointermove', oEvent =>
	{
		if (oEvent.pointerType !== 'touch')
		{
			fnUpdate(oEvent);
		}
	});
	oSvg.addEventListener('pointerleave', () => chartCursorHide(oPlot));
	oSvg.addEventListener('pointerup', oEvent =>
	{
		if (oEvent.pointerType === 'touch')
		{
			fnUpdate(oEvent);
		}
	});
	oSvg.addEventListener('focus', () => chartCursorShow(oPlot, oGroup, oGroup.times[oPlot._analysisIndex]));
	oSvg.addEventListener('blur', () => chartCursorHide(oPlot));
	oSvg.addEventListener('keydown', oEvent =>
	{
		if (oEvent.key === 'Escape')
		{
			chartCursorHide(oPlot);
			return;
		}
		if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(oEvent.key))
		{
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		let iIndex = clamp(oEvent.key === 'Home' ? 0 : oEvent.key === 'End' ? oGroup.times.length - 1 : oPlot._analysisIndex + (oEvent.key === 'ArrowRight' ? 1 : -1), 0, oGroup.times.length - 1);
		if (oGroup.exact)
		{
			if (oEvent.key === 'ArrowLeft')
			{
				while (iIndex > 0 && oGroup.times[iIndex] === oGroup.times[oPlot._analysisIndex])
				{
					iIndex--;
				}
			}
			iIndex = analysisCursorIndex(oGroup.times, oGroup.times[iIndex], true);
		}
		chartCursorShow(oPlot, oGroup, oGroup.times[iIndex], iIndex);
	});
}
// Keep the chart DOM stable across HA live state updates. Only a new analysis
// snapshot (or remount) rebuilds charts; a mouse move never re-renders the card.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     mountAnalysisCharts
// Date:         2026-12-29
// Return Value: void
// Comments:     Mount the selected report plots and retain their DOM across live state updates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function mountAnalysisCharts(oHost, oResult, oReport, oOptions = {})
{
	const sLanguage = htLanguage();
	const bPrevious = oHost && oAnalysisChartHosts.get(oHost);
	if (!oHost || !oResult || !oReport || (bPrevious?.report === oReport && bPrevious.language === sLanguage))
	{
		return;
	}
	let oCache = oAnalysisVisualCache.get(oReport);
	if (!oCache)
	{
		oCache = new Map();
		oAnalysisVisualCache.set(oReport, oCache);
	}
	let oVisual = oCache.get(sLanguage);
	if (!oVisual)
	{
		oVisual = analysisVisualSeries(oResult, oReport, oOptions);
		oCache.set(sLanguage, oVisual);
	}
	const sTab = oHost.dataset.analysisVisualHost;
	// Use aligned single-unit plots in HA; retain dual axes in Excel.
	const aGroups = oVisual.groups.filter(oChartGroup => !oChartGroup.secondaryAxis);
	const aCategories = [['heating', htText('Heizbetrieb und Hydraulik')], ['storage', htText('Warmwasser')], ['energy', htText('Energie und elektrische Leistung')], ['rooms', htText('Raumtemperaturen · Ist und Soll')]];
	const fnSectionFor = oChartGroup => oChartGroup.section || 'heating';
	const aSections = aCategories.filter(([sId]) => sTab === 'rooms' ? sId === 'rooms' : sId !== 'rooms').map(([sId, oLabel]) =>
	{
		let sPlots = aGroups.map((oChartGroup, iIndex) => fnSectionFor(oChartGroup) === sId ? renderAnalysisPlot(oChartGroup, iIndex) : '').join('');
		if (sId === 'rooms')
		{
			// A configured room without usable history remains visible, without fabricated curves.
			const aRemaining = aGroups.map((oChartGroup, iIndex) => ({ g: oChartGroup, i: iIndex })).filter(({ g: oChartGroup }) => oChartGroup.section === 'rooms');
			sPlots = (oReport.rooms || []).map((oRoom, iRoomIndex) =>
			{
				const sTitle = `${oRoom.circuit} · ${oRoom.name}`, iSelectedIndex = aRemaining.findIndex(({ g: oChartGroup }) => oChartGroup.roomIndex === iRoomIndex);
				if (iSelectedIndex >= 0)
				{
					const { g: oChartGroup, i: iIndex } = aRemaining.splice(iSelectedIndex, 1)[0];
					return renderAnalysisPlot(oChartGroup, iIndex);
				}
				return htTemplate`<article class="analysis-chart analysis-room-empty"><strong>${fnChartEsc(sTitle)}</strong><small>Keine historischen Temperaturwerte</small></article>`;
			}).join('');
		}
		return sPlots ? `<section class="analysis-visual-section"><h4>${oLabel}</h4><div class="analysis-charts">${sPlots}</div></section>` : '';
	}).join('');
	oHost.innerHTML = aSections ? htTemplate`${aSections}<details class="advisor-missing analysis-detail analysis-chart-quality"><summary>Diagrammdaten</summary><small>Ortszeit · Zustandswechsel oder Stichproben (ca. ${fnChartEsc(fnChartFmt(oVisual.gridMinutes, 'min'))}) · kurze Ereignisse zwischen Stichproben können fehlen.</small></details>` : `<p class="advisor-period">${sTab === 'rooms' ? htText('Keine Räume konfiguriert.') : htText('Keine auswertbaren historischen Diagrammwerte.')}</p>`;
	for (const oPlot of oHost.querySelectorAll('[data-analysis-plot]'))
	{
		bindAnalysisPlot(oPlot, aGroups[Number(oPlot.dataset.analysisPlot)]);
	}
	oAnalysisChartHosts.set(oHost, { report: oReport, language: sLanguage });
}
