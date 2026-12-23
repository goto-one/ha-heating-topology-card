import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     instrumentSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Schematic hydraulic instrument marks. Temperature and pressure
//               have a measuring connection; the flow meter is inline.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function instrumentSymbol(dX, dPipeY, bBelow, sKind)
{
	const bInline = sKind === 'flow';
	const dRadius = bInline ? 13 : 12;
	const dCenterY = bInline ? dPipeY : dPipeY + (bBelow ? 17 : -17);
	const sLeader = bInline ? '' : `<path class="instrument-leader" d="M${dX} ${dPipeY} V${dCenterY + (bBelow ? -dRadius : dRadius)}"/><circle class="instrument-tap" cx="${dX}" cy="${dPipeY}" r="2.6"/>`;
	let sMark;
	if (sKind === 'pressure')
	{
		sMark = '<path class="instrument-mark pressure-arrow" d="M-7 7 L7 -7 M0 -7 H7 V0"/>';
	}
	else if (bInline)
	{
		// Two opposed semicircles inside the circular inline meter.
		sMark = '<path class="instrument-mark flow-arc" d="M-8 -6.5 A6.5 6.5 0 0 1 -8 6.5"/><path class="instrument-mark flow-arc" d="M8 -6.5 A6.5 6.5 0 0 0 8 6.5"/>';
	}
	else
	{
		sMark = '<path class="instrument-mark thermometer" d="M-2 2 V-7 A2 2 0 0 1 2 -7 V2 A4.2 4.2 0 1 1 -2 2 Z"/><path class="instrument-mark thermometer-column" d="M0 -3 V6"/><circle class="instrument-mercury" cx="0" cy="6" r="1.8"/>';
	}
	return `${sLeader}<g class="instrument-symbol" data-instrument="${sKind}" transform="translate(${dX} ${dCenterY})"><circle class="instrument-bubble" cx="0" cy="0" r="${dRadius}"/>${sMark}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     measurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Preserve entity, measured value and pipe position while using
//               the corresponding schematic measurement symbol.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function measurement(dX, dPipeY, sLabel, oValue, iDigits = 1, sColor = '', bBelow = false, sKind = 'temperature')
{
	const dLabelY = bBelow ? dPipeY + 53 : dPipeY - 72;
	const dValueY = dLabelY + (bBelow ? 34 : 32);
	return infoGroup(oValue?.entity, `${sLabel}: ${formatValue(oValue, iDigits)}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}">${instrumentSymbol(dX, dPipeY, bBelow, sKind)}${svgText(dX, dLabelY, sLabel, 'metric-label muted', 'middle', 24)}${svgText(dX, dValueY, formatValue(oValue, iDigits), `value metric-value ${sColor}`, 'middle', 20)}</g>`);
}
