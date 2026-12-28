import { htText, htTemplate } from '../localization/i18n.js';
import { formatValue } from '../core/helpers.js';
import { pumpDuration } from '../animation/flow.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pump
// Date:         2026-12-23
// Return Value: string
// Comments:     Fixed hydraulic delivery triangle pointing in flow direction.
//               A separate rotating ring indicates pump operation without
//               rotating the functional symbol itself.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function pump(oConfig, oData, iX, iY)
{
	const sSpin = oData.pump === true ? ' spinning' : '';
	const sSymbol = `<g class="pump-symbol" transform="translate(${iX} ${iY})"><circle class="pump-body" r="24"/><path class="pump-direction${oData.pump === true ? ' running' : ''}" d="M-11 -14 L19 0 L-11 14 Z"/><g class="pump-rotor${sSpin}" style="--pump-duration:${pumpDuration(oData.pumpModulation).toFixed(2)}s"><circle class="pump-motion-ring" r="19"/></g></g>`;
	const sLabel = svgText(iX, iY - 38, htText('Pumpe'), 'label pump-label', 'middle') + svgText(iX, iY - 58, oData.pump === null ? htText('Unbekannt') : '', 'state-exception state-unknown', 'middle');
	return infoGroup(oConfig.entities.pump, htTemplate`Umwälzpumpe: ${stateLabel(oData.pump)}`, sSymbol + sLabel) + infoGroup(oData.pumpModulation.entity, htText('Pumpenmodulation'), svgText(iX, iY + 51, formatValue(oData.pumpModulation, 1, 1), 'value', 'middle'));
}
