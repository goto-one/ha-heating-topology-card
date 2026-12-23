import { clamp, formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boiler
// Date:         2026-12-23
// Return Value: string
// Comments:     Show burner state and its measured modulation independently.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boiler(oConfig, oData)
{
	const bActive = oData.burner === true;
	const dPercent = oData.burnerModulation.value;
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}"><path d="M94 61 C112 78 117 91 107 104 C96 118 72 109 73 94 C74 82 85 77 84 68 L91 81 C97 72 96 65 94 61Z"/><path class="flame-inner" d="M94 86 C104 98 99 108 91 106 C83 103 85 96 94 86Z"/></g>`;
	return `<g class="boiler-component"><rect class="component-body" x="46" y="27" width="254" height="136" rx="2"/>
		${svgText(62, 49, oConfig.boiler_name || 'Wärmeerzeuger', 'heading', 'start', 25)}
		${infoGroup(oConfig.entities.burner, 'Brenner', `<rect class="generator-symbol" x="64" y="60" width="55" height="63" rx="2"/>` + sFlame + svgText(122, 76, `Brenner ${stateLabel(oData.burner)}`, `label ${stateClass(oData.burner)}`, 'start', 24))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(122, 103, formatValue(oData.burnerModulation, 1, 1), 'large-value') + svgText(122, 115, 'Modulation', 'tiny muted'))}
		<rect class="meter-track" x="62" y="122" width="220" height="5" rx="2.5"/><rect class="meter-burner" x="62" y="122" width="${dPercent === null ? 0 : clamp(dPercent, 0, 100) * 2.2}" height="5" rx="2.5"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(62, 139, 'Gas heute', 'tiny muted')}${svgText(62, 155, formatValue(oData.gas, 2), 'energy-reading warm-text')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(177, 139, 'Strom heute', 'tiny muted')}${svgText(177, 155, formatValue(oData.electricity, 2), 'energy-reading cool-text')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
