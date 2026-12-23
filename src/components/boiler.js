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
	return { supply: { x: 334, y: 95 }, return: { x: 122, y: 234 } };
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
	const sCoil = 'M75 132 V126 Q75 120 83 120 H152 Q162 120 162 112 Q162 104 152 104 H85 Q75 104 75 96 Q75 88 85 88 H152 Q162 88 162 80 Q162 72 152 72 H75';
	const sHeating = `<g class="heating-coil${bHeating ? ' enabled' : ''}"><path class="heating-coil-edge" d="${sCoil}"/><path class="heating-coil-tube" d="${sCoil}"/><path class="heating-coil-light" d="${sCoil}"/></g>`;
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}"><path d="M259 70 C278 87 287 105 273 120 C259 134 231 125 233 107 C234 93 247 88 246 77 L254 90 C261 81 260 75 259 70Z"/><path class="flame-inner" d="M259 98 C270 112 265 122 256 120 C247 117 250 109 259 98Z"/></g>`;
	return `<g class="boiler-component"><rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="${oPorts.return.y - 22}" rx="9"/><rect class="boiler-inset" x="54" y="30" width="272" height="196" rx="6"/><path class="component-divider" d="M189 75 V173"/>
		${svgText(62, 45, oConfig.boiler_name || 'Wärmeerzeuger', 'heading', 'start', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(62, 62, sAvailability, 'tiny state-unknown', 'start', 36)}</g>
		${infoGroup(oConfig.entities.heating_enabled, 'Raumheizung: Freigabe, nicht Heizanforderung', `<g class="heating-status">${sHeating}${svgText(119, 148, 'Raumheizung', 'label', 'middle')}${svgText(119, 169, stateLabel(oData.heatingEnabled), `value ${stateClass(oData.heatingEnabled)}`, 'middle')}</g>`)}
		${infoGroup(oConfig.entities.burner, 'Brenner', sFlame + svgText(259, 148, `Brenner ${stateLabel(oData.burner)}`, `label ${stateClass(oData.burner)}`, 'middle', 24))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(259, 169, formatValue(oData.burnerModulation, 1, 1), 'large-value', 'middle'))}
		<rect class="energy-panel" x="56" y="191" width="268" height="37" rx="5"/><path class="component-divider" d="M194 194 V225"/><rect class="meter-track" x="62" y="180" width="256" height="5" rx="2.5"/><rect class="meter-burner" x="62" y="180" width="${dPercent === null ? 0 : clamp(dPercent, 0, 100) * 2.56}" height="5" rx="2.5"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(67, 205, 'Gas heute', 'tiny muted')}${svgText(67, 222, formatValue(oData.gas, 2), 'energy-reading warm-text')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(204, 205, 'Strom heute', 'tiny muted')}${svgText(204, 222, formatValue(oData.electricity, 2), 'energy-reading cool-text')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
