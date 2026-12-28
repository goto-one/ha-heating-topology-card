import { EN_TEXT } from './en.js';

// Locale is scoped to one synchronous render/export assembly. No locale is
// retained across an await, so multiple cards can use different languages.
let sUiLanguage = 'de';
export function htNormalizeLanguage(vValue)
{
	return ['de', 'en', 'auto'].includes(vValue) ? vValue : 'auto';
}
export function htResolveLanguage(oConfig, oHass)
{
	const sSetting = htNormalizeLanguage(oConfig?.language);
	if (sSetting !== 'auto') return sSetting;
	const sHa = oHass?.locale?.language || oHass?.language;
	return !sHa || /^de(?:[-_]|$)/i.test(sHa) ? 'de' : 'en';
}
export function htLanguage() { return sUiLanguage; }
export function htLocale() { return sUiLanguage === 'de' ? 'de-DE' : 'en-GB'; }
export function htWithLanguage(sLanguage, fnRender)
{
	const sPrevious = sUiLanguage;
	sUiLanguage = sLanguage === 'en' ? 'en' : 'de';
	try { return fnRender(); }
	finally { sUiLanguage = sPrevious; }
}
export function htText(sText)
{
	return sUiLanguage === 'en' && Object.hasOwn(EN_TEXT, sText) ? EN_TEXT[sText] : sText;
}
// Only static template fragments are translated; interpolations are kept
// byte-for-byte, including user-entered names and escaped entity IDs.
export function htTemplate(aParts, ...aValues)
{
	let sText = htText(aParts[0]);
	for (let i = 0; i < aValues.length; i++) sText += String(aValues[i]) + htText(aParts[i + 1]);
	return sText;
}
// Cached reports created before 0.5.0 contain German parameter suffixes.
// Translate only the fixed suffix, leaving the circuit name unmodified.
export function htSettingName(sName)
{
	const i = sName.lastIndexOf(' · ');
	return i < 0 ? sName : sName.slice(0, i + 3) + htText(sName.slice(i + 3));
}
