import { htTemplate } from '../localization/i18n.js';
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
	return { inlet: { x: oPosition.x - 48, y: oPosition.y - 15.6 }, outlet: { x: oPosition.x + 48, y: oPosition.y + 15.6 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Radiator with top/bottom connections or continuous floor loop.
//               Color indicates the local heating request, independently of plant flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function emitterSymbol(oEmitter, oPosition)
{
	const iX = oPosition.x;
	const iY = oPosition.y;
	const oPorts = { inlet: { x: iX - 40, y: iY - 13 }, outlet: { x: iX + 40, y: iY + 13 } };
	const sKind = oEmitter.kind;
	const bRequested = sKind === 'request' || sKind === 'estimate';
	const sStatusClass = sKind === 'unknown' ? 'state-unknown' : sKind === 'unmonitored' ? 'state-unmonitored' : bRequested ? 'state-active' : 'state-off';
	const sStatus = sKind === 'unknown' ? '?' : '';
	const sSurfaceClass = `surface ${bRequested ? 'requested' : ''}`;
	let sSymbol;
	if (oEmitter.type === 'floor')
	{
		const sCoil = 'M-40 -13 H-35 Q-30 -13 -30 -8 V5 A7.5 7.5 0 0 0 -15 5 V-5 A7.5 7.5 0 0 1 0 -5 V5 A7.5 7.5 0 0 0 15 5 V-5 A7.5 7.5 0 0 1 30 -5 V9 Q30 13 34 13 H40';
		sSymbol = `<rect class="floor-body" x="${iX - 40}" y="${iY - 21}" width="80" height="42" rx="5"/><rect class="emitter-inset" x="${iX - 36}" y="${iY - 17}" width="72" height="34" rx="3"/><g transform="translate(${iX} ${iY})"><path class="floor-coil-rim" d="${sCoil}"/><path class="floor-coil" d="${sCoil}"/><path class="floor-coil-shine" d="${sCoil}"/></g>`;
	}
	else
	{
		const sFins = Array.from({ length: 8 }, (_, iIndex) => `<rect class="radiator-fin" x="${iX - 33 + iIndex * (60 / 7)}" y="${iY - 15}" width="6" height="30" rx="2"/>`).join('');
		sSymbol = `<rect class="radiator-body" x="${iX - 40}" y="${iY - 20}" width="80" height="40" rx="5"/><path class="radiator-manifold" d="M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 30} M${iX - 30} ${iY + 13} H${oPorts.outlet.x}"/>${sFins}`;
	}
	return infoGroup(sKind === 'unmonitored' ? '' : oEmitter.entity || oEmitter.switch_entity, htTemplate`${oEmitter.name}: ${oEmitter.status} (kein Durchflussnachweis)`, htTemplate`<g class="${sSurfaceClass}" data-emitter-state="${sKind}" transform="translate(${iX} ${iY}) scale(1.2) translate(${-iX} ${-iY})">${sSymbol}</g>${svgText(iX - (oEmitter.type === 'floor' ? 5 : 0), iY + 45, oEmitter.name, 'emitter-label', 'middle', 17)}${svgText(iX, iY - 33, sStatus, `emitter-status ${sStatusClass}`, 'middle', 20)}<title>${escapeHtml(oEmitter.name)} · ${escapeHtml(oEmitter.status)} · schematisch</title>`);
}
