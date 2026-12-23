import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     measurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Place a measurement beside its process component.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function measurement(dX, dY, sLabel, oValue, iDigits = 1, sColor = '')
{
	return infoGroup(oValue?.entity, `${sLabel}: ${formatValue(oValue, iDigits)}`,
		`${svgText(dX, dY, sLabel, 'tiny muted', 'middle', 24)}${svgText(dX, dY + 22, formatValue(oValue, iDigits), `value ${sColor}`, 'middle', 20)}`);
}
