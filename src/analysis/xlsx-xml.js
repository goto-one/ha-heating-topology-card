// XML primitives and workbook styles. All dynamic text is escaped before writing cells.
export const XLSX_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
export const XLSX_REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const XLSX_PACKAGE_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
export const XLSX_XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxEscapeXml
// Date:         2026-12-29
// Return Value: string
// Comments:     Escape XML text, Excel escape sequences and unsupported characters; limit cell length.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxEscapeXml(vValue)
{
	return String(vValue ?? '').slice(0, 32767).replace(/_x[0-9a-f]{4}_/gi, sMatch => '_x005F_' + sMatch.slice(1)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '\uFFFD').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\r', '&#13;');
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxColumnName
// Date:         2026-12-29
// Return Value: string
// Comments:     Convert a zero-based column index to an Excel column name.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxColumnName(iIndex)
{
	let sText = '';
	for (iIndex++; iIndex; iIndex = Math.floor((iIndex - 1) / 26))
	{
		sText = String.fromCharCode(65 + (iIndex - 1) % 26) + sText;
	}
	return sText;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxSerialDate
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Convert a finite UTC timestamp to an Excel serial date.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxSerialDate(iTime)
{
	return Number.isFinite(iTime) ? iTime / 86400000 + 25569 : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxIsoDate
// Date:         2026-12-29
// Return Value: string
// Comments:     Format a finite timestamp as ISO UTC for explicit raw data cells.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxIsoDate(iTime)
{
	return Number.isFinite(iTime) ? new Date(iTime).toISOString() : '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxNumericValue
// Date:         2026-12-29
// Return Value: number|null
// Comments:     Convert only finite numeric states; leave other original states as text.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxNumericValue(sText)
{
	return typeof sText === 'number' && Number.isFinite(sText) ? sText : typeof sText === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(sText) && Number.isFinite(Number(sText)) ? Number(sText) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxCell
// Date:         2026-12-29
// Return Value: string
// Comments:     Write a numeric, blank or escaped inline text cell without formulas.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxCell(vCellValue, iRow, iColumn, vStyle = 0)
{
	const sReference = xlsxColumnName(iColumn) + iRow;
	const sAttributes = `r="${sReference}"${vStyle ? ` s="${vStyle}"` : ''}`;
	if (vCellValue === null || vCellValue === undefined || vCellValue === '')
	{
		return `<c ${sAttributes}/>`;
	}
	if (typeof vCellValue === 'number' && Number.isFinite(vCellValue))
	{
		return `<c ${sAttributes}><v>${vCellValue}</v></c>`;
	}
	return `<c ${sAttributes} t="inlineStr"><is><t xml:space="preserve">${xlsxEscapeXml(vCellValue)}</t></is></c>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxRow
// Date:         2026-12-29
// Return Value: string
// Comments:     Write one worksheet row with optional per-cell style and height.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxRow(aValues, iRow, vStyle = 0, iHeight)
{
	return `<row r="${iRow}"${iHeight ? ` ht="${iHeight}" customHeight="1"` : ''}>${aValues.map((vCellValue, iIndex) => xlsxCell(vCellValue, iRow, iIndex, Array.isArray(vStyle) ? vStyle[iIndex] || 0 : vStyle)).join('')}</row>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxSheetHeader
// Date:         2026-12-29
// Return Value: string
// Comments:     Write worksheet dimensions, freeze settings, column widths and the data opening.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function xlsxSheetHeader(aWidths, iFreezeRows, sDimension)
{
	return `${XLSX_XML_DECLARATION}<worksheet xmlns="${XLSX_NS}" xmlns:r="${XLSX_REL_NS}"><dimension ref="${sDimension}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">${iFreezeRows ? `<pane ySplit="${iFreezeRows}" topLeftCell="A${iFreezeRows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${iFreezeRows + 1}" sqref="A${iFreezeRows + 1}"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${aWidths.map((dWidth, iIndex) => `<col min="${iIndex + 1}" max="${iIndex + 1}" width="${dWidth}" customWidth="1"/>`).join('')}</cols><sheetData>`;
}
export const XLSX_STYLES = [
	`${XLSX_XML_DECLARATION}<styleSheet xmlns="${XLSX_NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss.000"/></numFmts>`,
	`<fonts count="7"><font><sz val="11"/><color rgb="FF17232B"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF173C43"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF28624F"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF315962"/><name val="Calibri"/></font><font><b/><sz val="24"/><color rgb="FF146879"/><name val="Calibri"/></font></fonts>`,
	`<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173C43"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF27677A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0EEF0"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6F7"/><bgColor indexed="64"/></patternFill></fill></fills>`,
	`<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>`,
	`<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`,
	`<cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="4" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="5" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf><xf numFmtId="0" fontId="6" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf></cellXfs>`,
	`<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>`,
	`</styleSheet>`,
].join('');
