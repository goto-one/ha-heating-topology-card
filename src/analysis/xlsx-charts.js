import { htText, htTemplate, htLocale } from '../localization/i18n.js';
import { XLSX_XML_DECLARATION, XLSX_REL_NS, XLSX_PACKAGE_NS, xlsxEscapeXml } from './xlsx-xml.js';
// Native Excel drawing and chart parts; series refer to real worksheet cells.
const XLSX_CHART_NS = 'http://schemas.openxmlformats.org/drawingml/2006/chart';
const XLSX_DRAWING_NS = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const XLSX_ART_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartTitle
// Date:         2026-12-29
// Return Value: string
// Comments:     Write escaped chart title text using the current report locale.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartTitle(sTitle)
{
	return `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1250" b="1"/></a:pPr><a:r><a:rPr lang="${htLocale()}"/><a:t>${xlsxEscapeXml(sTitle)}</a:t></a:r></a:p></c:rich></c:tx><c:layout/><c:overlay val="0"/></c:title>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartReference
// Date:         2026-12-29
// Return Value: string
// Comments:     Create an absolute reference to a range on the localized worksheet.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartReference(sColumn, iStart, iEnd, sSheet = htText('Anzeige'))
{
	return `'${sSheet}'!$${sColumn}$${iStart}:$${sColumn}$${iEnd}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartNumericCache
// Date:         2026-12-29
// Return Value: string
// Comments:     Write numeric chart cache values while omitting missing points.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartNumericCache(sReference, aValues, sFormat = 'General')
{
	return `<c:numRef><c:f>${xlsxEscapeXml(sReference)}</c:f><c:numCache><c:formatCode>${xlsxEscapeXml(sFormat)}</c:formatCode><c:ptCount val="${aValues.length}"/>${aValues.map((vValue, iIndex) => Number.isFinite(vValue) ? `<c:pt idx="${iIndex}"><c:v>${vValue}</c:v></c:pt>` : '').join('')}</c:numCache></c:numRef>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartStringCache
// Date:         2026-12-29
// Return Value: string
// Comments:     Write escaped category labels and their worksheet reference.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartStringCache(sReference, aValues)
{
	return `<c:strRef><c:f>${xlsxEscapeXml(sReference)}</c:f><c:strCache><c:ptCount val="${aValues.length}"/>${aValues.map((vValue, iIndex) => `<c:pt idx="${iIndex}"><c:v>${xlsxEscapeXml(vValue)}</c:v></c:pt>`).join('')}</c:strCache></c:strRef>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartAxis
// Date:         2026-12-29
// Return Value: string
// Comments:     Build a native Excel category or value axis with its scale and crossing rules.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartAxis(iAxisId, iCrossAxis, sPosition, sFormat, bGrid, sBounds = '', bCategory = false, bReverse = false, oExtra = {})
{
	const sTag = bCategory ? 'catAx' : 'valAx';
	return `<c:${sTag}><c:axId val="${iAxisId}"/><c:scaling><c:orientation val="${bReverse ? 'maxMin' : 'minMax'}"/>${sBounds}</c:scaling><c:delete val="${oExtra.hidden ? 1 : 0}"/><c:axPos val="${sPosition}"/>${bGrid ? '<c:majorGridlines/>' : ''}${oExtra.title ? xlsxChartTitle(oExtra.title) : ''}${sFormat ? `<c:numFmt formatCode="${sFormat}" sourceLinked="0"/>` : ''}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="${bCategory && bReverse ? 'low' : 'nextTo'}"/><c:crossAx val="${iCrossAxis}"/><c:crosses val="${oExtra.crosses || 'autoZero'}"/>${bCategory ? '<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>' : '<c:crossBetween val="between"/>'}</c:${sTag}>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartXml
// Date:         2026-12-29
// Return Value: string
// Comments:     Build native scatter or bar chart XML, including optional secondary axes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxChartXml(oSpec)
{
	const { title: sTitle, color: sColor, values: aValues, labels: aLabels, start: iStart, end: iEnd, col: sColumn, kind: sKind, sheet: sSheet = htText('Anzeige') } = oSpec;
	const fnSeries = (sName, iIndex) => `<c:idx val="${iIndex}"/><c:order val="${iIndex}"/><c:tx><c:v>${xlsxEscapeXml(sName)}</c:v></c:tx>`;
	const bIsLine = sKind === 'line', bHorizontal = sKind === 'horizontal';
	let sPlot, sAxes, sLegend = '';
	if (bIsLine)
	{
		const aTraces = oSpec.series || [{ label: sTitle, color: sColor, col: sColumn, values: aValues }];
		const fnScatter = (aSubset, iXAxis, iYAxis) => `<c:scatterChart><c:scatterStyle val="line"/><c:varyColors val="0"/>${aSubset.map(vValue => `<c:ser>${fnSeries(vValue.label, aTraces.indexOf(vValue))}<c:spPr><a:ln w="22000"><a:solidFill><a:srgbClr val="${vValue.color}"/></a:solidFill>${vValue.dash ? '<a:prstDash val="dash"/>' : ''}</a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker><c:xVal>${xlsxChartNumericCache(xlsxChartReference('A', iStart, iEnd, sSheet), aLabels, 'yyyy-mm-dd hh:mm')}</c:xVal><c:yVal>${xlsxChartNumericCache(xlsxChartReference(vValue.col, iStart, iEnd, sSheet), vValue.values)}</c:yVal><c:smooth val="0"/></c:ser>`).join('')}<c:axId val="${iXAxis}"/><c:axId val="${iYAxis}"/></c:scatterChart>`;
		const aPrimary = aTraces.filter(vValue => !vValue.secondary), aSecondary = aTraces.filter(vValue => vValue.secondary);
		sPlot = fnScatter(aPrimary, 10, 20) + (aSecondary.length ? fnScatter(aSecondary, 30, 40) : '');
		const dLow = aLabels[0], dHigh = aLabels.at(-1), sTimeFormat = dHigh - dLow <= 1 ? 'hh:mm' : 'dd.mm', sBounds = `<c:max val="${dHigh}"/><c:min val="${dLow}"/>`;
		sAxes = xlsxChartAxis(10, 20, 'b', sTimeFormat, false, sBounds, false, false, { crosses: 'min' }) + xlsxChartAxis(20, 10, 'l', oSpec.axis === '0 / 1' ? '0' : '0.##', true, oSpec.axis === '0 / 1' ? '<c:max val="1"/><c:min val="0"/>' : '', false, false, { crosses: 'min', title: aSecondary.length ? oSpec.axis : '' });
		if (aSecondary.length)
		{
			sAxes += xlsxChartAxis(30, 40, 'b', sTimeFormat, false, sBounds, false, false, { hidden: true, crosses: 'min' }) + xlsxChartAxis(40, 30, 'r', '0', false, '', false, false, { crosses: 'max', title: oSpec.secondaryAxis });
		}
		if (aTraces.length > 1)
		{
			sLegend = '<c:legend><c:legendPos val="b"/><c:layout/><c:overlay val="0"/></c:legend>';
		}
	}
	else
	{
		sPlot = `<c:barChart><c:barDir val="${bHorizontal ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser>${fnSeries(sTitle, 0)}<c:spPr><a:solidFill><a:srgbClr val="${sColor}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:invertIfNegative val="0"/><c:cat>${xlsxChartStringCache(xlsxChartReference('A', iStart, iEnd, sSheet), aLabels)}</c:cat><c:val>${xlsxChartNumericCache(xlsxChartReference(sColumn, iStart, iEnd, sSheet), aValues)}</c:val></c:ser><c:gapWidth val="55"/><c:axId val="10"/><c:axId val="20"/></c:barChart>`;
		sAxes = xlsxChartAxis(10, 20, bHorizontal ? 'l' : 'b', '', false, '', true, bHorizontal) + xlsxChartAxis(20, 10, bHorizontal ? 'b' : 'l', bHorizontal ? '0.0' : '0', true, bHorizontal ? '' : '<c:min val="0"/>');
	}
	return `${XLSX_XML_DECLARATION}<c:chartSpace xmlns:c="${XLSX_CHART_NS}" xmlns:a="${XLSX_ART_NS}" xmlns:r="${XLSX_REL_NS}"><c:lang val="${htLocale()}"/><c:chart>${xlsxChartTitle(sTitle)}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${sPlot}${sAxes}</c:plotArea>${sLegend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="D8E4E7"/></a:solidFill></a:ln></c:spPr></c:chartSpace>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxChartEntries
// Date:         2026-12-29
// Return Value: Array
// Comments:     Create drawing anchors, relationship parts and chart XML for a worksheet.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxChartEntries(aSpecs, iFirstRow, sSheet = 1, iOffset = 0)
{
	if (!aSpecs.length)
	{
		return [];
	}
	const sAnchors = aSpecs.map((oChartSpec, iIndex) =>
	{
		const bLeft = iIndex % 2 === 0, iFrom = iFirstRow - 1 + Math.floor(iIndex / 2) * 17;
		const oPosition = oChartSpec.position || { left: bLeft ? 0 : 3, right: bLeft ? 3 : 7, top: iFrom, height: 16 };
		return htTemplate`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${oPosition.left}</xdr:col><xdr:colOff>38000</xdr:colOff><xdr:row>${oPosition.top}</xdr:row><xdr:rowOff>38000</xdr:rowOff></xdr:from><xdr:to><xdr:col>${oPosition.right}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${oPosition.top + oPosition.height}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame><xdr:nvGraphicFramePr><xdr:cNvPr id="${iIndex + 1}" name="Diagramm ${iIndex + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${XLSX_CHART_NS}"><c:chart xmlns:c="${XLSX_CHART_NS}" xmlns:r="${XLSX_REL_NS}" r:id="rId${iIndex + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
	}).join('');
	const sDrawing = `${XLSX_XML_DECLARATION}<xdr:wsDr xmlns:xdr="${XLSX_DRAWING_NS}" xmlns:a="${XLSX_ART_NS}">${sAnchors}</xdr:wsDr>`;
	return [[`xl/worksheets/_rels/sheet${sSheet}.xml.rels`, [`${XLSX_XML_DECLARATION}<Relationships xmlns="${XLSX_PACKAGE_NS}"><Relationship Id="rId1" Type="${XLSX_REL_NS}/drawing" Target="../drawings/drawing${sSheet}.xml"/></Relationships>`]], [`xl/drawings/drawing${sSheet}.xml`, [sDrawing]], [`xl/drawings/_rels/drawing${sSheet}.xml.rels`, [`${XLSX_XML_DECLARATION}<Relationships xmlns="${XLSX_PACKAGE_NS}">${aSpecs.map((oChartSpec, iIndex) => `<Relationship Id="rId${iIndex + 1}" Type="${XLSX_REL_NS}/chart" Target="../charts/chart${iOffset + iIndex + 1}.xml"/>`).join('')}</Relationships>`]], ...aSpecs.map((oChartSpec, iIndex) => [`xl/charts/chart${iOffset + iIndex + 1}.xml`, [xlsxChartXml(oChartSpec)]])];
}
