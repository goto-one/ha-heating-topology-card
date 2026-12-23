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
