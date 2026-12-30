import { htTemplate } from '../localization/i18n.js';
import { escapeHtml } from '../core/helpers.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorField
// Date:         2026-12-23
// Return Value: string
// Comments:     Native entity picker when available, datalist fallback otherwise.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function editorField(sLabel, sPath, vValue, sKind = 'text', sDomains = '', sPlaceholder = '')
{
	const sKey = escapeHtml(sPath);
	const sValue = escapeHtml(vValue);
	const sSafeLabel = escapeHtml(sLabel);
	if (sKind === 'checkbox')
	{
		return `<label class="check-field"><input type="checkbox" data-path="${sKey}" ${vValue ? 'checked' : ''}/>${sSafeLabel}</label>`;
	}
	if (sKind === 'entity' && globalThis.customElements?.get('ha-entity-picker'))
	{
		return `<label class="field"><span>${sSafeLabel}</span><ha-entity-picker data-picker="${sKey}" data-domains="${escapeHtml(sDomains)}" aria-label="${sSafeLabel}"></ha-entity-picker></label>`;
	}
	const sHint = sKind === 'text' && sPlaceholder ? ` placeholder="${escapeHtml(sPlaceholder)}"` : '';
	return `<label class="field"><span>${sSafeLabel}</span><input type="text" data-path="${sKey}" value="${sValue}"${sHint} ${sKind === 'entity' ? 'list="entity-ids" placeholder="sensor.…" autocomplete="off"' : ''}/></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorNumber
// Date:         2026-12-29
// Return Value: string
// Comments:     Render a numeric editor field with explicit bounds and step.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function editorNumber(sLabel, sPath, dValue, dMin, dMax, dStep = 1)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><input type="number" data-path="${escapeHtml(sPath)}" value="${escapeHtml(dValue)}" min="${dMin}" max="${dMax}" step="${dStep}"/></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorColor
// Date:         2026-12-29
// Return Value: string
// Comments:     Render an escaped colour field with its normalized preview value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function editorColor(sLabel, sPath, sValue, sFallback)
{
	const sHex = sValue.length === 4 ? '#' + [...sValue.slice(1)].map(sChar => sChar + sChar).join('') : sValue || sFallback;
	return htTemplate`<label class="field"><span>${escapeHtml(sLabel)}</span><div class="appearance-color"><input type="color" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} auswählen" value="${escapeHtml(sHex)}"/><input type="text" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} Hex-Wert" value="${escapeHtml(sValue)}" placeholder="Automatisch (#RRGGBB)" maxlength="7"/></div></label>`;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorSelect
// Date:         2026-12-23
// Return Value: string
// Comments:     Render a configuration select with explicit allowed values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function editorSelect(sLabel, sPath, sValue, aOptions)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><select data-path="${escapeHtml(sPath)}">${aOptions.map(([sOption, sText]) => `<option value="${escapeHtml(sOption)}" ${sOption === sValue ? 'selected' : ''}>${escapeHtml(sText)}</option>`).join('')}</select></label>`;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getConfigValue
// Date:         2026-12-23
// Return Value: any
// Comments:     Resolve a path generated internally by the visual editor.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function getConfigValue(oConfig, sPath)
{
	return sPath.split('.').reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     setConfigValue
// Date:         2026-12-23
// Return Value: void
// Comments:     Update an existing config property; never construct arbitrary paths.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function setConfigValue(oConfig, sPath, vValue)
{
	const aParts = sPath.split('.');
	if (aParts.some((sKey) => ['__proto__', 'prototype', 'constructor'].includes(sKey)))
	{
		return;
	}
	const sLast = aParts.pop();
	const oParent = aParts.reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
	if (oParent && Object.hasOwn(oParent, sLast))
	{
		oParent[sLast] = vValue;
	}
}
