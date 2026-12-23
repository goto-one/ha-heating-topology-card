import { formatValue } from '../core/helpers.js';
import { pumpDuration } from '../animation/flow.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pump
// Date:         2026-12-23
// Return Value: string
// Comments:     Rotation follows the pump bit, not burner status or flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function pump(oConfig, oData, iX, iY)
{
	const sSpin = oData.pump === true ? ' spinning' : '';
	const sSymbol = `<g transform="translate(${iX} ${iY})"><circle class="pump-body" r="24"/><g class="pump-rotor${sSpin}" style="--pump-duration:${pumpDuration(oData.pumpModulation).toFixed(2)}s"><path d="M0 -16 Q18 -16 7 -1 L0 0Z M16 0 Q16 18 1 7 L0 0Z M0 16 Q-18 16 -7 1 L0 0Z M-16 0 Q-16 -18 -1 -7 L0 0Z"/><circle r="4"/></g></g>`;
	return infoGroup(oConfig.entities.pump, 'Umwälzpumpe', sSymbol + svgText(iX, iY - 34, `Pumpe ${stateLabel(oData.pump)}`, `label ${stateClass(oData.pump)}`, 'middle', 24)) + infoGroup(oData.pumpModulation.entity, 'Pumpenmodulation', svgText(iX, iY + 45, formatValue(oData.pumpModulation, 0), 'value', 'middle'));
}
