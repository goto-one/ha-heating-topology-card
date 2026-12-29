import { finiteNumber, clamp } from '../core/helpers.js';
import { createDefaultConfig } from './defaults.js';
// Only explicit hexadecimal colors enter inline CSS. Empty means theme default.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     appearanceColor
// Date:         2026-12-29
// Return Value: string
// Comments:     Normalize supported colour values without injecting arbitrary CSS.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function appearanceColor(vValue)
{
	const sValue = typeof vValue === 'string' ? vValue.trim() : '';
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(sValue) ? sValue.toLowerCase() : '';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeAppearance
// Date:         2026-12-29
// Return Value: object
// Comments:     Normalize card and component appearance options within their supported ranges.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function normalizeAppearance(oConfig)
{
	const oDefaults = createDefaultConfig();
	for (const sKey of ['background_color', 'border_color', 'shadow_color', 'circuit_background_color', 'room_background_color', 'settings_background_color', 'instrument_background_color'])
	{
		oConfig[sKey] = appearanceColor(oConfig[sKey]);
	}
	const oBounds = {
		background_opacity: [0, 100], circuit_background_opacity: [0, 100], room_background_opacity: [0, 100], settings_background_opacity: [0, 100], instrument_background_opacity: [0, 100], border_opacity: [0, 100], border_width: [0, 8], border_radius: [0, 50], shadow_opacity: [0, 100], shadow_blur: [0, 40], shadow_spread: [-10, 20], shadow_x: [-20, 20], shadow_y: [-20, 20]
	};
	for (const [sKey, aRange] of Object.entries(oBounds))
	{
		oConfig[sKey] = clamp(finiteNumber(oConfig[sKey]) ?? oDefaults[sKey], ...aRange);
	}
	oConfig.show_shadow = oConfig.show_shadow === true;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     cardAppearance
// Date:         2026-12-23
// Return Value: string
// Comments:     Style the outer card and schematic panels; keep component materials unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function cardAppearance(oConfig, bDark)
{
	const sBackground = oConfig.background_color || (bDark ? '#111315' : '#ffffff');
	const sBorder = oConfig.border_color || (bDark ? '#bcbfc3' : '#64717e');
	const sShadow = oConfig.shadow_color || '#000000';
	const fnAlpha = (sColor, dOpacity) => dOpacity === 0 ? 'transparent' : dOpacity === 100 ? sColor : `color-mix(in srgb, ${sColor} ${dOpacity}%, transparent)`;
	const sFrame = oConfig.border_width ? `${oConfig.border_width}px solid ${fnAlpha(sBorder, oConfig.border_opacity)}` : 'none';
	const sShadowStyle = oConfig.show_shadow ? `${oConfig.shadow_x}px ${oConfig.shadow_y}px ${oConfig.shadow_blur}px ${oConfig.shadow_spread}px ${fnAlpha(sShadow, oConfig.shadow_opacity)}` : 'none';
	const sPanelColor = bDark ? '#202326' : '#e9ebed';
	const sPanelStyles = ['circuit', 'room', 'settings', 'instrument'].map((sKey) => `--ht-${sKey}-fill:${fnAlpha(oConfig[`${sKey}_background_color`] || sPanelColor, oConfig[`${sKey}_background_opacity`])}`).join(';');
	return `background:${fnAlpha(sBackground, oConfig.background_opacity)} !important;border:${sFrame} !important;border-radius:${oConfig.border_radius}px !important;box-shadow:${sShadowStyle} !important;--ha-card-border-width:${oConfig.border_width}px;--ha-card-border-radius:${oConfig.border_radius}px;--ha-card-border-color:${fnAlpha(sBorder, oConfig.border_opacity)};--ha-card-box-shadow:${sShadowStyle};${sPanelStyles}`;
}
