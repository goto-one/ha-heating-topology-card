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
	return infoGroup(oConfig.entities.pump, 'Umwälzpumpe', sSymbol + svgText(iX, iY - 34, `Pumpe ${stateLabel(oData.pump)}`, `${oData.pump === null ? 'tiny' : 'label'} ${stateClass(oData.pump)}`, 'middle', 24)) + infoGroup(oData.pumpModulation.entity, 'Pumpenmodulation', svgText(iX, iY + 45, formatValue(oData.pumpModulation, 1, 1), 'value', 'middle'));
}
