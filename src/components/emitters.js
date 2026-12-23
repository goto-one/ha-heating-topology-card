import { formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Radiator or floor loop, with requested-state indication only.
//               Neither a valve opening nor branch flow is invented.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function emitterSymbol(oEmitter, oPosition, bHeatingAvailable)
{
	const iX = oPosition.x;
	const iY = oPosition.y;
	const sKind = oEmitter.kind;
	const bRequested = sKind === 'request' || sKind === 'estimate';
	const sStatusClass = sKind === 'unknown' ? 'state-unknown' : bRequested ? 'request-text' : 'state-off';
	const sSurfaceClass = `surface ${bRequested && bHeatingAvailable ? 'requested' : ''}`;
	let sSymbol;
	if (oEmitter.type === 'floor')
	{
		sSymbol = `<rect class="floor-body" x="${iX - 40}" y="${iY - 22}" width="80" height="45" rx="4"/><path class="floor-coil" d="M${iX - 40} ${iY} H${iX - 29} V${iY - 15} H${iX + 28} V${iY + 15} H${iX - 19} V${iY - 5} H${iX + 18} V${iY + 6} H${iX + 40} V${iY}"/>`;
	}
	else
	{
		const sFins = Array.from({ length: 10 }, (_, iIndex) => `<rect class="radiator-fin" x="${iX - 36 + iIndex * 7.3}" y="${iY - 16}" width="5" height="32" rx="1.7"/>`).join('');
		sSymbol = `<rect class="radiator-body" x="${iX - 40}" y="${iY - 20}" width="80" height="40" rx="4"/>${sFins}<rect class="thermostat-head" x="${iX + 38}" y="${iY - 17}" width="10" height="12" rx="2"/>`;
	}
	const sTemperatures = oEmitter.type === 'radiator' && (oEmitter.actual?.value != null || oEmitter.target?.value != null)
		? svgText(iX, iY + 55, `${formatValue(oEmitter.actual)} / ${formatValue(oEmitter.target)}`, 'tiny muted', 'middle', 25) : '';
	return infoGroup(oEmitter.entity, `${oEmitter.name}: ${oEmitter.status}`, `<g class="${sSurfaceClass}">${sSymbol}</g>${svgText(iX, iY + 36, oEmitter.name, 'tiny', 'middle', 22)}${svgText(iX, iY - 31, oEmitter.status, `tiny ${sStatusClass}`, 'middle', 20)}${sTemperatures}<title>${escapeHtml(oEmitter.name)} · ${escapeHtml(oEmitter.status)}</title>`);
}
