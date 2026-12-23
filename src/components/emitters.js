import { escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Explicit geometry shared by emitter and external branch pipes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function emitterPorts(oPosition)
{
	return { inlet: { x: oPosition.x - 40, y: oPosition.y - 13 }, outlet: { x: oPosition.x + 40, y: oPosition.y + 13 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Radiator with top/bottom connections or continuous floor loop.
//               Color indicates modeled heat delivery, not measured branch flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function emitterSymbol(oEmitter, oPosition, bHeatingAvailable)
{
	const iX = oPosition.x;
	const iY = oPosition.y;
	const oPorts = emitterPorts(oPosition);
	const sKind = oEmitter.kind;
	const bRequested = sKind === 'request' || sKind === 'estimate';
	const sStatusClass = sKind === 'unknown' ? 'state-unknown' : bRequested ? 'state-active' : 'state-off';
	const sStatus = sKind === 'unknown' ? '—' : bRequested ? 'EIN' : 'AUS';
	const sSurfaceClass = `surface ${bRequested && bHeatingAvailable ? 'requested' : ''}`;
	let sSymbol;
	if (oEmitter.type === 'floor')
	{
		sSymbol = `<rect class="floor-body" x="${iX - 40}" y="${iY - 21}" width="80" height="42" rx="2"/><path class="floor-coil" d="M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX - 30} V${iY + 13} H${iX - 18} V${iY - 13} H${iX - 6} V${iY + 13} H${iX + 6} V${iY - 13} H${iX + 18} V${iY + 13} H${iX + 30} V${iY - 13} H${iX + 35} V${iY + 13} H${oPorts.outlet.x}"/>`;
	}
	else
	{
		const sFins = Array.from({ length: 8 }, (_, iIndex) => `<path class="radiator-fin" d="M${iX - 30 + iIndex * (60 / 7)} ${iY - 13} V${iY + 13}"/>`).join('');
		sSymbol = `<rect class="radiator-body" x="${iX - 40}" y="${iY - 20}" width="80" height="40" rx="2"/><path class="radiator-manifold" d="M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 30} M${iX - 30} ${iY + 13} H${oPorts.outlet.x}"/>${sFins}`;
	}
	return infoGroup(oEmitter.entity || oEmitter.switch_entity, `${oEmitter.name}: ${oEmitter.status} (kein Durchflussnachweis)`, `<g class="${sSurfaceClass}">${sSymbol}</g>${svgText(iX, iY + 36, oEmitter.name, 'tiny', 'middle', 22)}${svgText(iX, iY - 31, sStatus, `tiny emitter-status ${sStatusClass}`, 'middle', 20)}<title>${escapeHtml(oEmitter.name)} · ${escapeHtml(oEmitter.status)} · schematisch</title>`);
}
