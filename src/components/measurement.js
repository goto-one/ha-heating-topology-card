import { htText, htTemplate } from '../localization/i18n.js';
import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

const FLOW_METER_RADIUS = 13;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     inlineMeterMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Interrupt all visible pipe layers behind the transparent meter.
//               The measured path, flow animation and topology stay unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function inlineMeterMask(dX, dY, iWidth, iHeight)
{
	return `<defs><mask id="ht-inline-meter-cutout" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><circle class="inline-meter-cutout" cx="${dX}" cy="${dY}" r="${FLOW_METER_RADIUS}" fill="black"/></mask></defs>`;
}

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
	const dRadius = bInline ? FLOW_METER_RADIUS : 12;
	const dCenterY = bInline ? dPipeY : dPipeY + (bBelow ? 17 : -17);
	const sLeader = bInline ? '' : `<path class="instrument-leader" d="M${dX} ${dPipeY} V${dCenterY + (bBelow ? -dRadius : dRadius)}"/><circle class="instrument-tap" cx="${dX}" cy="${dPipeY}" r="2.6"/>`;
	let sMark;
	if (sKind === 'pressure')
	{
		sMark = '<path class="instrument-mark pressure-arrow" d="M-7 7 L5.7 -5.7"/><path class="instrument-arrowhead" d="M7.5 -7.5 L0.5 -5.8 L5.8 -0.5 Z"/>';
	}
	else if (bInline)
	{
		// Upper and lower arcs bow toward the centre, as in the supplied
		// reference. The external pipe terminates at the circular outline.
		sMark = '<path class="instrument-mark flow-arc" d="M-9 -9.38 Q0 0.6 9 -9.38"/><path class="instrument-mark flow-arc" d="M-9 9.38 Q0 -0.6 9 9.38"/>';
	}
	else
	{
		sMark = '<g transform="translate(-1 0)"><path class="instrument-mark thermometer" d="M-2.5 2 V-6.5 A2.5 2.5 0 0 1 2.5 -6.5 V2 A4.2 4.2 0 1 1 -2.5 2 Z"/><path class="instrument-mark thermometer-column" d="M0 -3.5 V6"/><circle class="instrument-mercury" cx="0" cy="6" r="1.8"/><path class="instrument-mark thermometer-ticks" d="M5.2 -6 H7.3 M5.2 -2 H6.8"/></g>';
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

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     compactReturnMeasurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Place the return thermometer, caption and reading side by side
//               above the common return, aligned to the right-hand collector.
//               Keep the actual measuring tap, entity and original sensor value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function compactReturnMeasurement(dX, dPipeY, oValue)
{
	const dBaselineY = dPipeY - 13;
	const sValue = formatValue(oValue, 1);
	return infoGroup(oValue?.entity, htTemplate`Rücklauf: ${sValue}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}" data-layout="compact-return">${instrumentSymbol(dX, dPipeY, false, 'temperature')}${svgText(dX + 20, dBaselineY, htText('Rücklauf'), 'metric-label muted', 'start', 24)}${svgText(dX + 103, dBaselineY, sValue, 'value metric-value cool-text return-value', 'start', 20)}</g>`);
}
