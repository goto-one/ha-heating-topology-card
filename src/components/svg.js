import { htText, htTemplate } from '../localization/i18n.js';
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
	return htTemplate`<g class="info-target" tabindex="0" role="button" aria-label="${escapeHtml(sLabel)}: Entitätsdetails" data-entity="${escapeHtml(sEntity)}"><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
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
	return bState === true ? htText('EIN') : bState === false ? htText('AUS') : htText('Unbekannt');
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     surfaceDefinitions
// Date:         2026-12-23
// Return Value: string
// Comments:     Theme-aware, local vector materials. No image or network assets.
//               The boiler gradient uses the same ports as its winding and
//               external pipes so colour endpoints follow the actual geometry.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function surfaceDefinitions(oBoilerPorts)
{
	return `<defs>
		<linearGradient id="ht-panel-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-surface-top)"/><stop offset="1" stop-color="var(--ht-surface-bottom)"/></linearGradient>
		<linearGradient id="ht-boiler-front" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="var(--ht-boiler-front-light)"/><stop offset=".17" stop-color="var(--ht-boiler-front-mid)"/><stop offset=".84" stop-color="var(--ht-boiler-front-mid)"/><stop offset="1" stop-color="var(--ht-boiler-front-edge)"/></linearGradient>
		<linearGradient id="ht-boiler-coil" gradientUnits="userSpaceOnUse" x1="0" y1="${oBoilerPorts.return.y}" x2="0" y2="${oBoilerPorts.supply.y}"><stop offset="0" stop-color="var(--ht-blue)"/><stop offset=".25" stop-color="var(--ht-thermal-cool)"/><stop offset=".5" stop-color="var(--ht-thermal-neutral)"/><stop offset=".75" stop-color="var(--ht-thermal-warm)"/><stop offset="1" stop-color="var(--ht-red)"/></linearGradient>
		<linearGradient id="ht-storage-coil" gradientUnits="userSpaceOnUse" x1="0" y1="272" x2="0" y2="176"><stop offset="0" stop-color="var(--ht-red)"/><stop offset=".25" stop-color="var(--ht-thermal-warm)"/><stop offset=".5" stop-color="var(--ht-thermal-neutral)"/><stop offset=".75" stop-color="var(--ht-thermal-cool)"/><stop offset="1" stop-color="var(--ht-blue)"/></linearGradient>
		<linearGradient id="ht-boiler-display" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-boiler-display-top)"/><stop offset="1" stop-color="var(--ht-boiler-display-bottom)"/></linearGradient>
		<linearGradient id="ht-metal-face" x1="0" y1="0" x2="1" y2=".16"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".12" stop-color="var(--ht-metal-light)"/><stop offset=".32" stop-color="var(--ht-metal-mid)"/><stop offset=".77" stop-color="var(--ht-metal-mid)"/><stop offset=".93" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-lid-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-room-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-room-top)"/><stop offset="1" stop-color="var(--ht-room-bottom)"/></linearGradient>
		<linearGradient id="ht-hot-fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--ht-hot-edge)"/><stop offset=".5" stop-color="var(--ht-hot-light)"/><stop offset="1" stop-color="var(--ht-hot-edge)"/></linearGradient>
		<linearGradient id="ht-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9520"/><stop offset=".42" stop-color="#f55a0c"/><stop offset="1" stop-color="#c62c06"/></linearGradient>
		<linearGradient id="ht-flame-tongue" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb325"/><stop offset=".55" stop-color="#ff790a"/><stop offset="1" stop-color="#ed4508"/></linearGradient>
		<linearGradient id="ht-flame-core" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff5bc"/><stop offset=".55" stop-color="#ffe05a"/><stop offset="1" stop-color="#ffab0c"/></linearGradient>
		<linearGradient id="ht-flame-gas" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0755b5"/><stop offset=".55" stop-color="#167bd4"/><stop offset="1" stop-color="#5cd7ff"/></linearGradient>
		<linearGradient id="ht-flame-gas-tongue" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0c8fe0"/><stop offset=".55" stop-color="#4ed5ff"/><stop offset="1" stop-color="#c5f9ff"/></linearGradient>
		<linearGradient id="ht-flame-gas-core" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#82edff"/><stop offset=".55" stop-color="#dcfbff"/><stop offset="1" stop-color="#f4fcff"/></linearGradient>
		<radialGradient id="ht-pump-face"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".74" stop-color="var(--ht-metal-mid)"/><stop offset=".88" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></radialGradient>
	</defs>`;
}
