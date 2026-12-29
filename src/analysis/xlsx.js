import { htText, htTemplate, htWithLanguage, htLanguage } from '../localization/i18n.js';
import { XLSX_NS, XLSX_REL_NS, XLSX_PACKAGE_NS, XLSX_XML_DECLARATION, XLSX_STYLES } from './xlsx-xml.js';
import { xlsxChartEntries } from './xlsx-charts.js';
import { xlsxSummarySheet, xlsxVisualSheet, xlsxRawSheet } from './xlsx-sheets.js';
import { xlsxArchive } from './xlsx-zip.js';
// Local OOXML package assembly. No external runtime dependencies or network.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisXlsx
// Date:         2026-12-29
// Return Value: Promise<Blob>
// Comments:     Capture report language while assembling the independent workbook export.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function analysisXlsx(oResult, oReport, oOptions = {})
{
	return htWithLanguage(oOptions.language || htLanguage(), () => analysisXlsxLocalized(oResult, oReport, oOptions));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     analysisXlsxLocalized
// Date:         2026-12-29
// Return Value: Promise<Blob>
// Comments:     Validate the report window and assemble worksheet, chart and package parts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function analysisXlsxLocalized(oResult, oReport, oOptions)
{
	if (!oResult || !oReport || oReport.start !== oResult.start || oReport.end !== oResult.end)
	{
		throw Error(htText('Keine passende Analyse geladen.'));
	}
	const oSummary = xlsxSummarySheet(oReport, oResult, oOptions), oVisual = xlsxVisualSheet(oResult, oReport, oOptions);
	const aAllCharts = [...oSummary.specs, ...oVisual.specs];
	const sChartTypes = [...(oSummary.specs.length ? [1] : []), ...(oVisual.specs.length ? [3] : [])].map(iIndex => `<Override PartName="/xl/drawings/drawing${iIndex}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('') + aAllCharts.map((_, iIndex) => `<Override PartName="/xl/charts/chart${iIndex + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('');
	const sContentTypes = `${XLSX_XML_DECLARATION}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1, 2, 3].map(iIndex => `<Override PartName="/xl/worksheets/sheet${iIndex}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}${sChartTypes}</Types>`;
	const sRootRelations = `${XLSX_XML_DECLARATION}<Relationships xmlns="${XLSX_PACKAGE_NS}"><Relationship Id="rId1" Type="${XLSX_REL_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
	const sWorkbook = htTemplate`${XLSX_XML_DECLARATION}<workbook xmlns="${XLSX_NS}" xmlns:r="${XLSX_REL_NS}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Anzeige" sheetId="1" r:id="rId1"/><sheet name="Diagramme" sheetId="3" r:id="rId3"/><sheet name="Daten" sheetId="2" r:id="rId2"/></sheets></workbook>`;
	const sWorkbookRelations = `${XLSX_XML_DECLARATION}<Relationships xmlns="${XLSX_PACKAGE_NS}"><Relationship Id="rId1" Type="${XLSX_REL_NS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${XLSX_REL_NS}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${XLSX_REL_NS}/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId4" Type="${XLSX_REL_NS}/styles" Target="styles.xml"/></Relationships>`;
	return xlsxArchive([['[Content_Types].xml', [sContentTypes]], ['_rels/.rels', [sRootRelations]], ['xl/workbook.xml', [sWorkbook]], ['xl/_rels/workbook.xml.rels', [sWorkbookRelations]], ['xl/styles.xml', [XLSX_STYLES]], ['xl/worksheets/sheet1.xml', oSummary.parts], ['xl/worksheets/sheet2.xml', xlsxRawSheet(oResult)], ['xl/worksheets/sheet3.xml', oVisual.parts], ...xlsxChartEntries(oSummary.specs, oSummary.chartRow), ...xlsxChartEntries(oVisual.specs, oVisual.chartRow, 3, oSummary.specs.length)], oOptions.compress !== false);
}
