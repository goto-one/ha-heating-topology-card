import { HT_MESSAGES, HT_FRAGMENTS } from './catalogues.js';
// Locale names are self-identifying in the editor. Technical values never
// enter the translation catalogue, and unsupported HA locales use English.
export const HT_LANGUAGES = Object.freeze([
	['de', 'Deutsch', 'de-DE'], ['en', 'English', 'en-GB'],
	['nl', 'Nederlands', 'nl-NL'], ['fr', 'Français', 'fr-FR'],
	['es', 'Español', 'es-ES'], ['it', 'Italiano', 'it-IT'],
	['pt', 'Português', 'pt-PT'], ['pl', 'Polski', 'pl-PL'],
	['cs', 'Čeština', 'cs-CZ'], ['tr', 'Türkçe', 'tr-TR'],
]);
const oHtLocales = new Map(HT_LANGUAGES.map(([sId, , sLocale]) => [sId, sLocale]));
const oHtTextCache = new Map();
let sUiLanguage = 'de';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htNormalizeLanguage
// Date:         2026-12-29
// Return Value: string
// Comments:     Preserve explicit supported choices and legacy auto behaviour.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htNormalizeLanguage(vValue)
{
	return oHtLocales.has(vValue) ? vValue : 'auto';
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htResolveLanguage
// Date:         2026-12-29
// Return Value: string
// Comments:     Resolve the HA language including regional locale variants.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htResolveLanguage(oConfig, oHass)
{
	const sSetting = htNormalizeLanguage(oConfig?.language);
	if (sSetting !== 'auto')
	{
		return sSetting;
	}
	const sHa = oHass?.locale?.language || oHass?.language;
	if (!sHa)
	{
		return 'de';
	}
	const sBase = String(sHa).toLowerCase().split(/[-_]/)[0];
	return oHtLocales.has(sBase) ? sBase : 'en';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htLanguage
// Date:         2026-12-29
// Return Value: string
// Comments:     Return the active synchronous rendering language identifier.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htLanguage()
{
	return sUiLanguage;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htLocale
// Date:         2026-12-29
// Return Value: string
// Comments:     Return the locale tag used for number and date formatting.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htLocale()
{
	return oHtLocales.get(sUiLanguage);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htWithLanguage
// Date:         2026-12-29
// Return Value: any
// Comments:     Scope synchronous rendering and export assembly to one card.
//               No global locale is retained over an await.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htWithLanguage(sLanguage, fnRender)
{
	const sPrevious = sUiLanguage;
	sUiLanguage = oHtLocales.has(sLanguage) ? sLanguage : 'de';
	try
	{
		return fnRender();
	}
	finally
	{
		sUiLanguage = sPrevious;
	}
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htText
// Date:         2026-12-29
// Return Value: string
// Comments:     Translate static UI keys. Shared messages are composed into
//               unchanged HTML/XML scaffolding and cached per locale on demand.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htText(sText)
{
	if (sUiLanguage === 'de' || !Object.hasOwn(HT_FRAGMENTS, sText))
	{
		return sText;
	}
	if (!oHtTextCache.has(sUiLanguage))
	{
		oHtTextCache.set(sUiLanguage, new Map());
	}
	const oCache = oHtTextCache.get(sUiLanguage);
	if (!oCache.has(sText))
	{
		const sValue = HT_FRAGMENTS[sText].map(vPart => typeof vPart === 'string' ? vPart :
			sUiLanguage === 'en' ? vPart.message : HT_MESSAGES[vPart.message][sUiLanguage]).join('');
		oCache.set(sText, sValue);
	}
	return oCache.get(sText);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htMessage
// Date:         2026-12-29
// Return Value: string
// Comments:     Register a literal stable message key at its source. Statuses
//               and cached report suffixes must not depend on the active UI.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htMessage(sKey)
{
	return sKey;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htStatusText
// Date:         2026-12-29
// Return Value: string
// Comments:     Render a registered status key. External technical errors are
//               returned as provided; the caller escapes them for HTML.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htStatusText(sKey)
{
	return htText(sKey);
}
// Only static template fragments are translated; interpolations are kept
// byte-for-byte, including user-entered names and escaped entity IDs.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htTemplate
// Date:         2026-12-29
// Return Value: string
// Comments:     Translate static template fragments without changing their runtime interpolations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htTemplate(aParts, ...aValues)
{
	let sText = htText(aParts[0]);
	for (let iIndex = 0; iIndex < aValues.length; iIndex++)
	{
		sText += String(aValues[iIndex]) + htText(aParts[iIndex + 1]);
	}
	return sText;
}
// Cached reports created before 0.5.0 contain German parameter suffixes.
// Translate only the fixed suffix, leaving the circuit name unmodified.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     htSettingName
// Date:         2026-12-29
// Return Value: string
// Comments:     Translate the fixed parameter suffix of a stored report name only.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function htSettingName(sName)
{
	const iIndex = sName.lastIndexOf(' · ');
	return iIndex < 0 ? sName : sName.slice(0, iIndex + 3) + htStatusText(sName.slice(iIndex + 3));
}
