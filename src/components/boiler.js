import { clamp, formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Shared boiler and external pipe connection coordinates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boilerPorts()
{
	return { supply: { x: 374, y: 108 }, return: { x: 122, y: 277 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boiler
// Date:         2026-12-23
// Return Value: string
// Comments:     Show heating permission and burner operation independently.
//               The heating coil indicates permission, not measured flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boiler(oConfig, oData)
{
	const bActive = oData.burner === true;
	const bHeating = oData.heatingEnabled === true;
	const dPercent = oData.burnerModulation.value;
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? 'Anlagendaten fehlen' : oAvailability.state === 'partial' ? 'Anlagendaten unvollständig' : '';
	const sAvailabilityDetails = oAvailability.missing.length ? `Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	const sCoil = 'M96 124 V119 Q96 114 103 114 H146 Q153 114 153 107 Q153 100 146 100 H103 Q96 100 96 93 Q96 86 103 86 H146 Q153 86 153 79 Q153 72 146 72 H96';
	const sHeating = `<g class="heating-coil${bHeating ? ' enabled' : ''}" transform="translate(12.5 7) scale(.9)"><path class="heating-coil-edge" d="${sCoil}"/><path class="heating-coil-tube" d="${sCoil}"/><path class="heating-coil-light" d="${sCoil}"/></g>`;
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(88 18) scale(.76)"><path d="M259 70 C278 87 287 105 273 120 C259 134 231 125 233 107 C234 93 247 88 246 77 L254 90 C261 81 260 75 259 70Z"/><path class="flame-middle" d="M258 87 C260 97 275 106 269 116 C265 126 249 129 244 117 C241 107 252 100 258 87Z"/><path class="flame-inner" d="M259 98 C270 112 265 122 256 120 C247 117 250 109 259 98Z"/></g>`;
	return `<g class="boiler-component"><rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="${oPorts.return.y - 22}" rx="9"/><rect class="boiler-inset" x="54" y="30" width="312" height="239" rx="6"/><path class="component-divider" d="M210 72 V223"/>
		${svgText(62, 45, oConfig.boiler_name || 'Wärmeerzeuger', 'heading boiler-heading', 'start', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(62, 62, sAvailability, 'tiny state-unknown', 'start', 36)}</g>
		${infoGroup(oConfig.entities.heating_enabled, 'Raumheizung: Freigabe, nicht Heizanforderung', `<g class="heating-status">${sHeating}${svgText(125, 143, 'Raumheizung', 'label boiler-label', 'middle')}${svgText(125, 172, stateLabel(oData.heatingEnabled), `value boiler-state ${stateClass(oData.heatingEnabled)}`, 'middle')}</g>`)}
		${infoGroup(oConfig.entities.burner, 'Brenner', sFlame + svgText(285, 143, 'Brenner', 'label boiler-label', 'middle') + svgText(285, 172, stateLabel(oData.burner), `value boiler-state ${stateClass(oData.burner)}`, 'middle'))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(285, 208, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle'))}
		<rect class="meter-track" x="228" y="218" width="114" height="5" rx="2.5"/><rect class="meter-burner" x="228" y="218" width="${dPercent === null ? 0 : clamp(dPercent, 0, 100) * 1.14}" height="5" rx="2.5"/>
		<rect class="energy-panel" x="56" y="230" width="308" height="39" rx="5"/><path class="component-divider" d="M210 234 V265"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(125, 245, 'Gas heute', 'tiny muted', 'middle')}${svgText(125, 264, formatValue(oData.gas, 2), 'energy-reading warm-text', 'middle')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(285, 245, 'Strom heute', 'tiny muted', 'middle')}${svgText(285, 264, formatValue(oData.electricity, 2), 'energy-reading cool-text', 'middle')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
