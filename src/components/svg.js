import { escapeHtml, shortLabel } from '../core/helpers.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     svgText
// Date:         2026-12-23
// Return Value: string
// Comments:     Safely construct SVG text labels.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function svgText(dX, dY, sText, sClass = 'label', sAnchor = 'start', iLimit = 45)
{
	return `<text x="${dX}" y="${dY}" class="${sClass}" text-anchor="${sAnchor}">${escapeHtml(shortLabel(sText, iLimit))}</text>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     infoGroup
// Date:         2026-12-23
// Return Value: string
// Comments:     Optional HA more-info target. Never invokes a control service.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function infoGroup(sEntity, sLabel, sContent)
{
	if (!sEntity)
	{
		return `<g><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
	}
	return `<g class="info-target" tabindex="0" role="button" aria-label="${escapeHtml(sLabel)}: Entitätsdetails" data-entity="${escapeHtml(sEntity)}"><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateClass
// Date:         2026-12-23
// Return Value: string
// Comments:     Distinguish an unavailable signal from a known inactive state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function stateClass(bState)
{
	return bState === true ? 'state-active' : bState === false ? 'state-off' : 'state-unknown';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     German discrete-state label.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function stateLabel(bState)
{
	return bState === true ? 'EIN' : bState === false ? 'AUS' : 'Unbekannt';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     surfaceDefinitions
// Date:         2026-12-23
// Return Value: string
// Comments:     Theme-aware, local vector materials. No image or network assets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function surfaceDefinitions()
{
	return `<defs>
		<linearGradient id="ht-panel-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-surface-top)"/><stop offset="1" stop-color="var(--ht-surface-bottom)"/></linearGradient>
		<linearGradient id="ht-metal-face" x1="0" y1="0" x2="1" y2=".16"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".12" stop-color="var(--ht-metal-light)"/><stop offset=".32" stop-color="var(--ht-metal-mid)"/><stop offset=".77" stop-color="var(--ht-metal-mid)"/><stop offset=".93" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-lid-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-room-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-room-top)"/><stop offset="1" stop-color="var(--ht-room-bottom)"/></linearGradient>
		<linearGradient id="ht-hot-fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--ht-hot-edge)"/><stop offset=".5" stop-color="var(--ht-hot-light)"/><stop offset="1" stop-color="var(--ht-hot-edge)"/></linearGradient>
		<linearGradient id="ht-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f8b74e"/><stop offset=".6" stop-color="#e98332"/><stop offset="1" stop-color="#e45e32"/></linearGradient>
		<radialGradient id="ht-pump-face"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".74" stop-color="var(--ht-metal-mid)"/><stop offset=".88" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></radialGradient>
	</defs>`;
}
