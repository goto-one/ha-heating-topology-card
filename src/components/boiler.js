import { clamp, formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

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
	const sHeating = `<g class="heating-coil${bHeating ? ' enabled' : ''}"><path d="M91 64 V108 M139 64 V108 M82 70 H139 Q151 70 151 80 Q151 90 139 90 H91 Q79 90 79 100 Q79 110 91 110 H148"/></g>`;
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}"><path d="M225 58 C243 75 248 88 238 101 C227 115 203 106 204 91 C205 79 216 74 215 65 L222 78 C228 69 227 62 225 58Z"/><path class="flame-inner" d="M225 83 C235 95 230 105 222 103 C214 100 216 93 225 83Z"/></g>`;
	return `<g class="boiler-component"><rect class="component-body" x="46" y="27" width="254" height="180" rx="3"/>
		${svgText(62, 49, oConfig.boiler_name || 'Wärmeerzeuger', 'heading', 'start', 25)}
		${infoGroup(oConfig.entities.heating_enabled, 'Raumheizung: Freigabe, nicht Heizanforderung', `<g class="heating-status">${sHeating}${svgText(115, 128, 'Raumheizung', 'label', 'middle')}${svgText(115, 147, stateLabel(oData.heatingEnabled), `value ${stateClass(oData.heatingEnabled)}`, 'middle')}</g>`)}
		${infoGroup(oConfig.entities.burner, 'Brenner', sFlame + svgText(225, 128, `Brenner ${stateLabel(oData.burner)}`, `label ${stateClass(oData.burner)}`, 'middle', 24))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(225, 149, formatValue(oData.burnerModulation, 1, 1), 'large-value', 'middle'))}
		<rect class="meter-track" x="62" y="156" width="220" height="5" rx="2.5"/><rect class="meter-burner" x="62" y="156" width="${dPercent === null ? 0 : clamp(dPercent, 0, 100) * 2.2}" height="5" rx="2.5"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(62, 177, 'Gas heute', 'tiny muted')}${svgText(62, 196, formatValue(oData.gas, 2), 'energy-reading warm-text')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(177, 177, 'Strom heute', 'tiny muted')}${svgText(177, 196, formatValue(oData.electricity, 2), 'energy-reading cool-text')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
