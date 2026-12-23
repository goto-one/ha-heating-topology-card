import { escapeHtml, formatValue } from '../core/helpers.js';
import { parameterChange } from '../controls/parameters.js';
import { svgText, infoGroup } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterControl
// Date:         2026-12-23
// Return Value: string
// Comments:     Compact SVG setpoint with optional accessible step buttons.
//               The displayed value is always the last confirmed HA state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function parameterControl(iX, iY, iWidth, sLabel, sKey, oValue, bCompact = false, bInline = false)
{
	const iHeight = bCompact ? 32 : bInline ? 35 : 29;
	const iButton = bCompact ? 31 : bInline ? 39 : 34;
	const sValue = formatValue(oValue, 3);
	const sButtons = oValue?.write ? [-1, 1].map((iDirection) =>
	{
		const bAllowed = Boolean(parameterChange(oValue, iDirection));
		const iLeft = iDirection < 0 ? -iWidth / 2 : iWidth / 2 - iButton;
		const sAction = iDirection < 0 ? 'verringern' : 'erhöhen';
		return `<g class="parameter-button${bAllowed ? '' : ' disabled'}" data-parameter="${escapeHtml(sKey)}" data-direction="${iDirection}" role="button" tabindex="${bAllowed ? 0 : -1}" aria-disabled="${!bAllowed}" aria-label="${escapeHtml(sLabel)} ${sAction}"><title>${escapeHtml(sLabel)} ${sAction}</title><rect x="${iLeft}" y="${-iHeight / 2}" width="${iButton}" height="${iHeight}" rx="4"/>${svgText(iLeft + iButton / 2, 5, iDirection < 0 ? '−' : '+', 'parameter-sign', 'middle')}</g>`;
	}).join('') : '';
	const sTitle = oValue?.pending ? 'Warte auf Bestätigung von Home Assistant' : oValue?.error || sLabel;
	return `<g class="parameter-control${oValue?.pending ? ' pending' : ''}${oValue?.error ? ' parameter-error' : ''}" data-setting="${escapeHtml(sKey)}" transform="translate(${iX} ${iY})"><title>${escapeHtml(sTitle)}</title><rect class="parameter-body" x="${-iWidth / 2}" y="${-iHeight / 2}" width="${iWidth}" height="${iHeight}" rx="5"/>${bCompact || bInline ? '' : svgText(0, -iHeight / 2 - 7, sLabel, 'tiny muted', 'middle')}${infoGroup(oValue?.entity, sLabel, svgText(0, 5, `${bCompact ? 'Soll ' : ''}${sValue}${oValue?.pending ? ' …' : oValue?.error ? ' !' : ''}`, bCompact ? 'parameter-value storage-value' : 'parameter-value', 'middle', 24))}${sButtons}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     circuitParameterPanel
// Date:         2026-12-23
// Return Value: string
// Comments:     Three compact labeled rows; no controls for unbound entities.
//               First circuit sits in the header, others in their own section.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function circuitParameterPanel(oCircuit, iIndex, iX, iY, iWidth)
{
	const aParameters = [['room', 'Raum-Soll'], ['level', 'Verschiebung'], ['slope', 'Neigung']];
	const aRows = aParameters.filter(([sKey]) => oCircuit.parameters[sKey]?.entity);
	if (!aRows.length) return '';
	const iHeight = 38 + aRows.length * 42;
	const iControlWidth = 158;
	return `<g class="circuit-parameters" data-circuit="${iIndex}"><rect class="settings-panel" x="${iX}" y="${iY}" width="${iWidth}" height="${iHeight}" rx="6"/>${svgText(iX + 13, iY + 22, `${oCircuit.name} · Einstellungen`, 'heading', 'start', 35)}${aRows.map(([sKey, sLabel], iRow) => {
		const iCenterY = iY + 51 + iRow * 42;
		return `<g class="settings-row">${svgText(iX + 13, iCenterY + 5, sLabel, 'label')}${parameterControl(iX + iWidth - iControlWidth / 2 - 12, iCenterY, iControlWidth, sLabel, `${iIndex}.${sKey}`, oCircuit.parameters[sKey], false, true)}</g>`;
	}).join('')}</g>`;
}
