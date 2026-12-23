import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     measurement
// Date:         2026-12-23
// Return Value: string
// Comments:     P&ID-inspired instrument bubble with a leader to the pipe.
//               T = temperature, F = flow, P = pressure; no extra flow branch.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function measurement(dX, dPipeY, sLabel, oValue, iDigits = 1, sColor = '', bBelow = false, sSymbol = 'T')
{
	const dBubbleY = dPipeY + (bBelow ? 14 : -14);
	const dLabelY = bBelow ? dPipeY + 43 : dPipeY - 72;
	const dValueY = dLabelY + 34;
	return infoGroup(oValue?.entity, `${sLabel}: ${formatValue(oValue, iDigits)}`,
		`<g class="measurement-point"><path class="instrument-leader" d="M${dX} ${dPipeY} V${dBubbleY}"/><circle class="instrument-tap" cx="${dX}" cy="${dPipeY}" r="3"/><circle class="instrument-bubble" cx="${dX}" cy="${dBubbleY}" r="9"/>${svgText(dX, dBubbleY + 3.5, sSymbol, 'instrument-letter', 'middle', 2)}${svgText(dX, dLabelY, sLabel, 'metric-label muted', 'middle', 24)}${svgText(dX, dValueY, formatValue(oValue, iDigits), `value metric-value ${sColor}`, 'middle', 20)}</g>`);
}
