import { htText, htTemplate, htLocale, htSettingName } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { analysisVisualSeries } from './visual-series.js';
import { xlsxColumnName, xlsxSerialDate, xlsxIsoDate, xlsxNumericValue, xlsxRow, xlsxSheetHeader } from './xlsx-xml.js';
// Report summary, chart source tables and unmodified raw Recorder states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxSummarySheet
// Date:         2026-12-29
// Return Value: object
// Comments:     Build the summary worksheet, detail tables and overview chart specifications.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxSummarySheet(oReport, oResult, oOptions)
{
	const aRows = [], aMerges = [], aSpecs = [];
	let iRowCount = 0;
	let iHistogramStart, iRoomStart, iSeriesStart;
	const fnRow = (aValues, vStyle = 0, iHeight) =>
	{
		aRows.push(xlsxRow(aValues, ++iRowCount, vStyle, iHeight));
		return iRowCount;
	};
	const fnBand = (vItem, vStyle = 2, iHeight = 24) =>
	{
		const iIndex = fnRow([vItem, '', '', '', '', '', ''], vStyle, iHeight);
		aMerges.push(`A${iIndex}:G${iIndex}`);
	};
	const fnNote = vItem => fnBand(vItem, 4, 32);
	const fnGap = () => fnRow([], 0, 8);
	const fnTable = (aHeadings, aItems) =>
	{
		const iHeaderRow = fnRow(aHeadings, 3, 28);
		for (const vValue of aItems)
		{
			fnRow(vValue, 4, vValue.some(vCell => typeof vCell === 'string' && vCell.length > 35) ? 34 : 20);
		}
		return iHeaderRow + 1;
	};
	const fnStat = (sName, vItem, sUnit) => [sName, sUnit, vItem.min, vItem.mean, vItem.max, vItem.hours];
	const oSummaryReport = oReport, oBurner = oSummaryReport.burner, oFuel = fuelLabels(oSummaryReport.fuelType ?? oOptions.config?.fuel_type);
	fnBand(htText('Heating Analysis | Betriebsanalyse'), 1, 32);
	fnRow(['Version', oOptions.version || '', htText('Wärmeerzeuger'), oOptions.config?.boiler_name || oSummaryReport.boilerName || htText('Wärmeerzeuger'), htText('Heizungstyp'), oFuel.name], 0, 28);
	fnBand(htTemplate`Zeitraum (UTC): ${xlsxIsoDate(oSummaryReport.start).slice(0, 16).replace('T', ' ')} – ${xlsxIsoDate(oSummaryReport.end).slice(0, 16).replace('T', ' ')}`, 4, 24);
	if (oOptions.created)
	{
		fnBand(htTemplate`Analyse erstellt (UTC): ${xlsxIsoDate(oOptions.created).slice(0, 16).replace('T', ' ')}`, 4, 22);
	}
	fnRow([htText('Dauer (h)'), oSummaryReport.hours, htText('Datenzeilen'), Array.from(oResult.history.values()).reduce((oBefore, vValue) => oBefore + vValue.length, 0), htText('Quellen'), oSummaryReport.sources.length], 0, 20);
	fnNote(htText('Momentaufnahme der Card · UTC · fehlende Werte bleiben leer. Keine Geräteeinstellung oder Bewertung.'));
	const fnKpis = (aItems) =>
	{
		const aLabels = [], aValues = [], aStyles = [];
		for (const [iIndex, [sLabel, vKpiValue, sKpiUnit]] of aItems.entries())
		{
			const iColumn = [0, 2, 4][iIndex], iEnd = [1, 3, 6][iIndex];
			aLabels[iColumn] = `${sLabel}${sKpiUnit ? ' (' + sKpiUnit + ')' : ''}`;
			aValues[iColumn] = vKpiValue;
			for (let iColumnIndex = iColumn; iColumnIndex <= iEnd; iColumnIndex++)
			{
				aLabels[iColumnIndex] ??= '';
				aValues[iColumnIndex] ??= '';
				aStyles[iColumnIndex] = 7;
			}
			aMerges.push(`${xlsxColumnName(iColumn)}${iRowCount + 1}:${xlsxColumnName(iEnd)}${iRowCount + 1}`, `${xlsxColumnName(iColumn)}${iRowCount + 2}:${xlsxColumnName(iEnd)}${iRowCount + 2}`);
		}
		fnRow(aLabels, 7, 23);
		fnRow(aValues, 8, 36);
		fnGap();
	};
	fnBand(htText('Übersicht'), 2, 26);
	fnKpis([[oFuel.starts, oBurner.starts, ''], [htText('Laufzeit gesamt'), oBurner.runtime, 'h'], [htText('Ø vollständige Laufzeit'), oBurner.runs.mean, 'min']]);
	fnKpis([[htText('Pause gesamt'), oBurner.off, 'h'], [htText('Ø vollständige Pause'), oBurner.pauses.mean, 'min'], [oFuel.coverage, oBurner.coverage, '%']]);
	fnKpis([[htText('Volumenstrom Ø'), oSummaryReport.metrics.flow.mean, 'l/h'], [htText('Vorlauf Ø'), oSummaryReport.metrics.supply.mean, '°C'], [htText('Außen Ø'), oSummaryReport.metrics.outdoor.mean, '°C']]);
	fnKpis([[htTemplate`${oFuel.short} · Zählerzunahme`, oSummaryReport.gas?.increase, oSummaryReport.gas?.unit], [htText('Strom · Zählerzunahme'), oSummaryReport.electricity?.increase, oSummaryReport.electricity?.unit], [htText('Speicher Ø'), oSummaryReport.metrics.storage.mean, '°C']]);
	fnNote(htText('Energie: beobachtete Zählerzunahmen; Resets und Lücken siehe Details. Zeitverläufe hier wie in der Card; mehr Details im Blatt Diagramme.'));
	const aChartDefinitions = [['flow', htText('Volumenstrom (l/h)'), '278A9C', 'B'], ['supply', htText('Vorlauf (°C)'), 'D97732', 'C'], ['modulation', `${oFuel.modulation} (%)`, 'D97732', 'D'], ['pump', htText('Pumpenanzeige (%)'), '278A9C', 'G'], ['storage', htText('Speichertemperatur (°C)'), '277BB1', 'E'], ['outdoor', htText('Außentemperatur (°C)'), '687B92', 'F']].filter(([sKey]) => oSummaryReport.series[sKey]?.some(Number.isFinite));
	const bHistogramAvailable = oBurner.runs.count > 0, bRoomsAvailable = oSummaryReport.rooms.some(vValue => Number.isFinite(vValue.delta.mean));
	const iChartCount = aChartDefinitions.length + Number(bHistogramAvailable) + Number(bRoomsAvailable);
	fnBand(htText('Diagramme · native Excel-Objekte'), 2, 26);
	const iChartRow = iRowCount + 1;
	if (!iChartCount)
	{
		fnNote(htText('Keine auswertbaren Diagrammdaten vorhanden.'));
	}
	else
	{
		for (let iIndex = 0; iIndex < Math.ceil(iChartCount / 2) * 17; iIndex++)
		{
			fnRow([], 0, 16);
		}
	}
	fnGap();
	fnBand(htText('Detailauswertung'), 1, 30);
	if (oOptions.sourceNote)
	{
		fnNote(oOptions.sourceNote);
	}
	fnBand(oFuel.operation);
	fnTable([htText('Kennzahl'), htText('Wert'), htText('Einheit')], [[oFuel.starts, oBurner.starts, ''], [htText('Laufzeit gesamt'), oBurner.runtime, 'h'], [htText('Pause gesamt'), oBurner.off, 'h'], [htText('Ø vollständige Laufzeit'), oBurner.runs.mean, 'min'], [htText('Ø vollständige Pause'), oBurner.pauses.mean, 'min'], [htText('Datenabdeckung'), oBurner.coverage, '%']]);
	fnTable([htText('Vollständige Phasen'), htText('Anzahl'), 'Min. (min)', htText('Median (min)'), 'Max. (min)'], [[htTemplate`${oFuel.burner} an`, oBurner.runs.count, oBurner.runs.min, oBurner.runs.median, oBurner.runs.max], [htTemplate`${oFuel.burner} aus`, oBurner.pauses.count, oBurner.pauses.min, oBurner.pauses.median, oBurner.pauses.max]]);
	fnNote(htText('Beobachtete Aus→An-Wechsel; Randphasen und unterbrochene Phasen zählen nicht zur Laufzeitverteilung. Einschließlich Warmwasser.'));
	fnRow([oFuel.source, oBurner.source || htText('nicht zugeordnet')]);
	iHistogramStart = fnTable([htText('Laufzeitverteilung (min)'), htText('Anzahl')], oBurner.runs.histogram.map(vValue => [vValue.label, vValue.count]));
	fnBand(htText('Hydraulik und Temperaturen'));
	fnTable([htText('Messgröße'), htText('Einheit'), 'Min.', 'Ø', 'Max.', htText('Messzeit (h)')], [fnStat(htText('Volumenstrom'), oSummaryReport.metrics.flow, 'l/h'), fnStat(htText('Pumpenanzeige'), oSummaryReport.metrics.pump, '%'), fnStat(htText('Vorlauf'), oSummaryReport.metrics.supply, '°C'), fnStat(htText('Rücklauf'), oSummaryReport.metrics.return, '°C'), fnStat(htText('Spreizung'), oSummaryReport.spread, 'K'), fnStat(htText('Außen'), oSummaryReport.metrics.outdoor, '°C'), fnStat(htTemplate`${oFuel.modulation} (an)`, oSummaryReport.activeMod, '%'), fnStat(htText('Speicher'), oSummaryReport.metrics.storage, '°C'), fnStat(htText('Wasser-Wärmeleistung (berechnet)'), oSummaryReport.thermal, 'kW')]);
	fnNote(htText('Zeitgewichtete Werte. Pumpenanzeige = zugeordnete Entität, keine automatische Soll/Ist-Unterscheidung. Wärmeleistung nur aus gültigem Vorlauf, Rücklauf und Durchfluss; kein Wirkungsgrad.'));
	fnTable([htText('Ladezustand'), htText('Dauer (h)'), htTemplate`${oFuel.burner} an (h)`, htText('Ø Durchfluss (l/h)'), htText('Ø Vorlauf (°C)')], [[htText('Keine Speicherladung'), oSummaryReport.modes.heating], [htText('Speicherladung'), oSummaryReport.modes.storage], [htText('Unbekannt'), oSummaryReport.modes.unknown]].map(([sLabel, oRouteMetrics]) => [sLabel, oRouteMetrics.hours, oRouteMetrics.burner, oRouteMetrics.flow.mean, oRouteMetrics.supply.mean]));
	fnNote(htText('Keine Speicherladung bedeutet nicht zwingend aktiven Heizbetrieb. Unbekannte Ladezustände bleiben getrennt.'));
	fnBand(htText('Heizkreisparameter · Historie'));
	fnTable([htText('Parameter'), htText('Einheit'), 'Min.', 'Ø', 'Max.', htText('Messzeit (h)')], oSummaryReport.settings.map(vValue => fnStat(htSettingName(vValue.name), vValue.stats, vValue.unit)));
	fnBand(htText('Räume und Heizflächen'));
	iRoomStart = fnTable([htText('Raum'), htText('Ist Ø (°C)'), htText('Soll Ø (°C)'), 'Δ Ø (K)', htText('Unter Soll (h)'), htText('Paar-Messzeit (h)')], oSummaryReport.rooms.map(vValue => [`${vValue.circuit} · ${vValue.name}`, vValue.actual.mean, vValue.target.mean, vValue.delta.mean, vValue.delta.hours ? vValue.belowHours : null, vValue.delta.hours]));
	fnNote(htText('Ist- und Sollmittel können unterschiedliche Messzeiten haben; Δ Ø wird nur aus gemeinsamen gültigen Paaren berechnet. Lüften, Abschaltung und Fremdwärme werden nicht herausgerechnet.'));
	fnTable([htText('Raum / Heizfläche'), htText('Aktiv (h)'), htText('Bekannt (h)'), htText('Entität')], oSummaryReport.rooms.flatMap(vValue => vValue.emitters.map(oEmitter => [`${vValue.name} · ${oEmitter.name}`, oEmitter.activeHours, oEmitter.knownHours, oEmitter.id || htText('nicht zugeordnet')])));
	fnBand(htText('Energie'));
	fnTable([htText('Tageszähler'), htText('Zählerzunahme'), htText('Einheit'), htText('Resets'), htText('Lücken'), htText('Gültige Zunahmepaare')], [[oFuel.short, oSummaryReport.gas], [htText('Strom'), oSummaryReport.electricity]].map(([sName, vValue]) => [sName, vValue?.increase, vValue?.unit, vValue?.resets, vValue ? vValue.gap ? htText('Ja') : htText('Nein') : htText('Unbekannt'), vValue?.pairs]));
	fnNote(htText('Summe beobachteter positiver Tageszähleränderungen. Reset-Differenzen werden nicht addiert, Datenlücken nicht überbrückt. Kein Nachweis von Einsparungen.'));
	fnBand(htText('Änderungsprotokoll · lokal dokumentiert'));
	fnTable([htText('Zeit (UTC)'), htText('Parameter / Ereignis'), htText('Vorher'), htText('Nachher'), htText('Notiz')], (oOptions.journal || []).map(oEmitter => [xlsxIsoDate(oEmitter.time), oEmitter.label, oEmitter.before, oEmitter.after, oEmitter.note]));
	if (oOptions.comparison)
	{
		const oBefore = oOptions.comparison.before, oAfter = oOptions.comparison.after;
		fnBand(htText('Zeitraumvergleich · gleich lange Fenster'));
		const fnCompare = (sLabel, fnValue) => [sLabel, fnValue(oBefore), fnValue(oAfter)];
		fnTable([htText('Kennzahl'), htText('Vorher'), htText('Nachher')], [fnCompare(htText('Beginn (UTC)'), vValue => xlsxIsoDate(vValue.start)), fnCompare(htText('Ende (UTC)'), vValue => xlsxIsoDate(vValue.end)), fnCompare(htText('Dauer (h)'), vValue => vValue.hours), fnCompare(htText('Außen Ø (°C)'), vValue => vValue.metrics.outdoor.mean), fnCompare(htText('Vorlauf Ø (°C)'), vValue => vValue.metrics.supply.mean), fnCompare(htText('Volumenstrom Ø (l/h)'), vValue => vValue.metrics.flow.mean), fnCompare(htText('Pumpenanzeige Ø (%)'), vValue => vValue.metrics.pump.mean), fnCompare(oFuel.starts, vValue => vValue.burner.starts), fnCompare(`${oFuel.runtime} (h)`, vValue => vValue.burner.runtime), fnCompare(htText('Vollständige Zyklen Ø (min)'), vValue => vValue.burner.runs.mean), fnCompare(`${oFuel.coverage} (%)`, vValue => vValue.burner.coverage), fnCompare(htTemplate`${oFuel.short} (erfasste Zunahme)`, vValue => vValue.gas?.increase), fnCompare(htTemplate`${oFuel.short} Einheit`, vValue => vValue.gas?.unit), fnCompare(htText('Strom (erfasste Zunahme)'), vValue => vValue.electricity?.increase), fnCompare(htText('Strom Einheit'), vValue => vValue.electricity?.unit), ...oBefore.rooms.map((vValue, iIndex) => fnCompare(htTemplate`${vValue.circuit} · ${vValue.name}: Ist Ø (°C)`, vItem => vItem.rooms[iIndex]?.actual.mean))]);
		fnNote(htText('Keine Witterungsbereinigung oder Kausalitätsbewertung. Abweichende Datenabdeckung und Zählerlücken beachten.'));
	}
	fnBand(htText('Datenquellen'));
	fnRow([htText('Nicht enthaltene Quellen'), oSummaryReport.omitted || 0]);
	fnTable([htText('Entität'), htText('Zuordnung'), htText('Messzeit (h)'), htText('Letzter Zustand'), htText('Einheit'), htText('Zustandszeilen')], oSummaryReport.sources.map(vItem => [vItem.id, vItem.roles.join(', '), vItem.hours, vItem.last && !vItem.last.synthetic ? vItem.last.state : null, vItem.last && !vItem.last.synthetic ? vItem.last.unit : null, vItem.points]));
	fnBand(htText('Verläufe · Diagrammdaten'));
	fnNote(htText('Gleiche gleichmäßig verteilte Zustandsstichproben wie in der Card. Kurze Ereignisse können fehlen. Vollständige geladene Zustandsdaten stehen im Blatt Daten.'));
	fnRow([htText('Zeit (UTC)'), htText('Volumenstrom (l/h)'), htText('Vorlauf (°C)'), `${oFuel.modulation} (%)`, htText('Speicher (°C)'), htText('Außen (°C)'), htText('Pumpenanzeige (%)')], 3, 22);
	const iCount = oSummaryReport.series.flow.length;
	iSeriesStart = iRowCount + 1;
	for (let iIndex = 0; iIndex < iCount; iIndex++)
	{
		fnRow([xlsxSerialDate(oSummaryReport.start + (oSummaryReport.end - oSummaryReport.start) * iIndex / Math.max(1, iCount - 1)), oSummaryReport.series.flow[iIndex], oSummaryReport.series.supply[iIndex], oSummaryReport.series.modulation[iIndex], oSummaryReport.series.storage[iIndex], oSummaryReport.series.outdoor[iIndex], oSummaryReport.series.pump[iIndex]], [5, 0, 0, 0, 0, 0, 0]);
	}
	const aTimes = Array.from({ length: iCount }, (_, iIndex) => xlsxSerialDate(oSummaryReport.start + (oSummaryReport.end - oSummaryReport.start) * iIndex / Math.max(1, iCount - 1)));
	for (const [sKey, sTitle, sColor, sColumn] of aChartDefinitions)
	{
		aSpecs.push({
			kind: 'line', title: sTitle, color: sColor, col: sColumn, values: oSummaryReport.series[sKey], labels: aTimes, start: iSeriesStart, end: iSeriesStart + iCount - 1
		});
	}
	if (bHistogramAvailable)
	{
		aSpecs.push({
			kind: 'column', title: htTemplate`${oFuel.runDistribution} · Anzahl`, color: 'D97732', col: 'B', labels: oBurner.runs.histogram.map(vValue => vValue.label), values: oBurner.runs.histogram.map(vValue => vValue.count), start: iHistogramStart, end: iHistogramStart + oBurner.runs.histogram.length - 1
		});
	}
	if (bRoomsAvailable)
	{
		aSpecs.push({
			kind: 'horizontal', title: htText('Raumabweichung · Ist − Soll (K)'), color: '278A9C', col: 'D', labels: oSummaryReport.rooms.map(vValue => `${vValue.circuit} · ${vValue.name}`), values: oSummaryReport.rooms.map(vValue => vValue.delta.mean), start: iRoomStart, end: iRoomStart + oSummaryReport.rooms.length - 1
		});
	}
	return { specs: aSpecs, chartRow: iChartRow, parts: [xlsxSheetHeader([45, 21, 21, 22, 22, 22, 22], 0, `A1:G${iRowCount}`), ...aRows, `</sheetData><mergeCells count="${aMerges.length}">${aMerges.map(oRouteMetrics => `<mergeCell ref="${oRouteMetrics}"/>`).join('')}</mergeCells>${aSpecs.length ? '<drawing r:id="rId1"/>' : ''}</worksheet>`] };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxVisualSheet
// Date:         2026-12-29
// Return Value: object
// Comments:     Build detailed time-series tables and native chart specifications.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxVisualSheet(oResult, oReport, oOptions)
{
	const oVisual = analysisVisualSeries(oResult, oReport, oOptions), aRows = [], aMerges = [], aSpecs = [];
	let iRowCount = 0;
	const fnRow = (aValues, vStyle = 0, iHeight) =>
	{
		aRows.push(xlsxRow(aValues, ++iRowCount, vStyle, iHeight));
		return iRowCount;
	};
	const fnBand = (sText, vStyle = 2, iHeight = 24) =>
	{
		const iIndex = fnRow([sText, '', '', '', '', '', ''], vStyle, iHeight);
		aMerges.push(`A${iIndex}:G${iIndex}`);
	};
	fnBand(htText('Heating Analysis | Zeitverläufe'), 1, 32);
	fnBand(htTemplate`Zeitraum (UTC): ${xlsxIsoDate(oResult.start).slice(0, 16).replace('T', ' ')} – ${xlsxIsoDate(oResult.end).slice(0, 16).replace('T', ' ')}`, 4, 24);
	fnBand(htText('Messwertverläufe · gleiche Zeitbasis (UTC) · getrennte Skalen nach Einheit · Ist und Soll je Raum.'), 4, 27);
	fnBand(htTemplate`Messreihen: Stichprobenabstand ${oVisual.gridMinutes.toFixed(1)} min. Zustandswechsel und Raumverläufe als Stufen, sofern Datenmenge es zulässt. Fehlende Werte bleiben leer.`, 4, 36);
	fnBand(htText('Stundenmittel (W) = Zählerzunahme in Wh / 1 h. Keine Momentanleistung; Fenster mit Reset, Datenlücke oder Einheitenwechsel bleiben leer.'), 4, 32);
	if (!oVisual.hasPower)
	{
		fnBand(htText('Keine gültige Momentanleistung (W/kW) in dieser Analyse. Optional im Karteneditor „Elektrische Leistung der Anlage“ zuordnen und neu analysieren.'), 4, 32);
	}
	if (oOptions.sourceNote)
	{
		fnBand(oOptions.sourceNote, 4, 36);
	}
	fnBand(htText('Zeitverläufe · native, bearbeitbare Excel-Diagramme'), 2, 26);
	const iChartRow = iRowCount + 1, iWideCount = oVisual.groups[0]?.secondaryAxis ? 1 : 0;
	if (!oVisual.groups.length)
	{
		fnBand(htText('Keine auswertbaren Verlaufsdaten vorhanden.'), 4, 24);
	}
	else
	{
		for (let iIndex = 0; iIndex < iWideCount * 22 + Math.ceil((oVisual.groups.length - iWideCount) / 2) * 17; iIndex++)
		{
			fnRow([], 0, 16);
		}
	}
	fnRow([], 0, 8);
	fnBand(htText('Diagrammquellen und Zeitreihen'), 1, 30);
	for (const [iGroupIndex, oGroup] of oVisual.groups.entries())
	{
		fnBand(`${oGroup.title} (${oGroup.axis}${oGroup.secondaryAxis ? ' / ' + oGroup.secondaryAxis : ''})`, 2, 24);
		fnBand(oGroup.series.map(vValue => `${vValue.label}: ${vValue.id}`).join(' · '), 4, 36);
		fnBand(oGroup.exact ? htText('Zustandswechsel / Stundenfenster als Stufen.') : htText('Gleichmäßig verteilte Zustandsstichproben; kurze Ereignisse können fehlen.'), 4, 24);
		fnRow([htText('Zeit (UTC)'), ...oGroup.series.map(vItem => `${vItem.label} (${vItem.secondary ? oGroup.secondaryAxis : oGroup.axis})`)], 3, 24);
		const iStart = iRowCount + 1, aLabels = oGroup.times.map(xlsxSerialDate);
		for (let iIndex = 0; iIndex < aLabels.length; iIndex++)
		{
			fnRow([aLabels[iIndex], ...oGroup.series.map(vItem => vItem.values[iIndex])], [5, 6, 6, 6, 6, 6, 6]);
		}
		const iColumnIndex = iGroupIndex - iWideCount;
		const oPosition = iWideCount && iGroupIndex === 0 ? { left: 0, right: 7, top: iChartRow - 1, height: 21 } : { left: iColumnIndex % 2 === 0 ? 0 : 3, right: iColumnIndex % 2 === 0 ? 3 : 7, top: iChartRow - 1 + iWideCount * 22 + Math.floor(iColumnIndex / 2) * 17, height: 16 };
		aSpecs.push({
			kind: 'line', title: `${oGroup.title} (${oGroup.axis}${oGroup.secondaryAxis ? ' / ' + oGroup.secondaryAxis : ''})`, axis: oGroup.axis, secondaryAxis: oGroup.secondaryAxis, sheet: htText('Diagramme'), start: iStart, end: iRowCount, labels: aLabels, position: oPosition, series: oGroup.series.map((vItem, iIndex) => ({ ...vItem, col: xlsxColumnName(iIndex + 1) }))
		});
		fnRow([], 0, 8);
	}
	return { specs: aSpecs, chartRow: iChartRow, parts: [xlsxSheetHeader([37, 24, 24, 24, 24, 24, 24], 0, `A1:G${iRowCount}`), ...aRows, `</sheetData><mergeCells count="${aMerges.length}">${aMerges.map(oRouteMetrics => `<mergeCell ref="${oRouteMetrics}"/>`).join('')}</mergeCells>${aSpecs.length ? '<drawing r:id="rId1"/>' : ''}</worksheet>`] };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxRawSheet
// Date:         2026-12-29
// Return Value: Array
// Comments:     Export original Recorder rows and explicit synthetic gap markers in bounded chunks.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxRawSheet(oResult)
{
	const iCount = Array.from(oResult.history.values()).reduce((oBefore, vValue) => oBefore + vValue.length, 0);
	if (iCount >= 1048576)
	{
		throw Error(htText('Excel-Zeilenlimit überschritten.'));
	}
	const aParts = [xlsxSheetHeader([64, 26, 30, 22, 18, 14, 18, 18, 19, 18, 20], 1, `A1:K${iCount + 1}`), xlsxRow([htText('Entität'), htText('Zeit (UTC)'), htText('Zeit ISO UTC'), htText('Zustand (Original)'), htText('Zustand numerisch'), htText('Einheit'), htText('Raum Ist'), htText('Raum Soll'), htText('HVAC-Aktion'), htText('Temperatureinheit'), htText('Synthetische Lücke')], 1, 3, 26)];
	let iRowNumber = 1, aChunk = [];
	for (const [sId, aPoints] of oResult.history)
	{
		for (const oPoint of aPoints)
		{
			aChunk.push(xlsxRow([sId, xlsxSerialDate(oPoint.time), xlsxIsoDate(oPoint.time), String(oPoint.state ?? ''), xlsxNumericValue(oPoint.state), oPoint.unit, xlsxNumericValue(oPoint.actual), xlsxNumericValue(oPoint.target), oPoint.action, oPoint.tempUnit, oPoint.synthetic ? 1 : 0], ++iRowNumber, [6, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6]));
			if (aChunk.length === 1024)
			{
				aParts.push(aChunk.join(''));
				aChunk = [];
			}
		}
	}
	aParts.push(aChunk.join(''), `</sheetData><autoFilter ref="A1:K${iRowNumber}"/></worksheet>`);
	return aParts;
}
