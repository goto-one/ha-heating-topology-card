import { htLocale } from '../localization/i18n.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     escapeHtml
// Date:         2026-12-23
// Return Value: string
// Comments:     Encode untrusted configuration and Home Assistant text.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function escapeHtml(vValue)
{
	return String(vValue ?? '').replace(/[&<>"']/g, (sChar) => ({
		'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
	}[sChar]));
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     finiteNumber
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Reject absent values instead of converting them to zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function finiteNumber(vValue)
{
	if (typeof vValue !== 'number' && typeof vValue !== 'string')
	{
		return null;
	}
	if (String(vValue).trim() === '')
	{
		return null;
	}
	const dValue = Number(vValue);
	return Number.isFinite(dValue) ? dValue : null;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     clamp
// Date:         2026-12-23
// Return Value: number
// Comments:     Constrain display geometry without changing measured values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function clamp(dValue, dMinimum, dMaximum)
{
	return Math.min(dMaximum, Math.max(dMinimum, dValue));
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     formatValue
// Date:         2026-12-23
// Return Value: string
// Comments:     Format a measurement in the active locale, including its original unit.
//               Optional minimum digits retain trailing zeros for modulation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function formatValue(oValue, iDigits = 1, iMinimumDigits = 0)
{
	if (!oValue || oValue.value === null)
	{
		return '—';
	}
	const sNumber = new Intl.NumberFormat(htLocale(), {
		minimumFractionDigits: Math.min(iDigits, iMinimumDigits),
		maximumFractionDigits: iDigits,
	}).format(oValue.value);
	return `${sNumber}${oValue.unit ? ` ${oValue.unit}` : ''}`;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     shortLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     Limit visible SVG label length; full text stays in tooltips.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function shortLabel(sValue, iLimit = 28)
{
	const aChars = Array.from(String(sValue ?? ''));
	return aChars.length > iLimit ? `${aChars.slice(0, iLimit - 1).join('')}…` : aChars.join('');
}
