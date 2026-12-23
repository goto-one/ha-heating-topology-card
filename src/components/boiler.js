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
	return { supply: { x: 374, y: 130 }, return: { x: 122, y: 312 } };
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
	// Five slender horizontal turns; a travelling highlight denotes heating
	// permission only. No relation to the measured water flow is implied.
	const sCoil = 'M96 124 V120 Q96 116 102 116 H146 A6.5 6.5 0 0 0 146 103 H103 A6.5 6.5 0 0 1 103 90 H146 A6.5 6.5 0 0 0 146 77 H103 A6.5 6.5 0 0 1 103 64 H153';
	const sHeating = `<g class="heating-coil${bHeating ? ' enabled' : ''}" transform="translate(2.5 31) scale(.98)"><path class="heating-coil-edge" d="${sCoil}"/><path class="heating-coil-tube" d="${sCoil}"/><path class="heating-coil-light" d="${sCoil}"/><path class="heating-coil-warmth" d="${sCoil}" pathLength="100"/></g>`;
	// Five layered paths share a fixed baseline; only the individual flame
	// tongues move. No geometry changes are driven by sensor updates.
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(253 82)">
		<path class="flame-outer" d="M32 2 C40 12 38 23 48 31 C52 25 51 20 50 16 C64 31 66 44 59 55 C53 65 43 68 32 68 C13 68 2 57 4 43 C5 33 12 26 17 20 C15 30 18 34 21 37 C23 22 33 15 32 2Z"/>
		<path class="flame-tongue flame-left" d="M30 66 C12 66 5 54 8 43 C10 35 16 32 18 23 C20 36 29 40 29 49 C32 44 34 40 33 33 C45 48 42 61 30 66Z"/>
		<path class="flame-tongue flame-right" d="M37 67 C25 60 28 51 35 42 C43 32 45 26 43 17 C55 29 56 39 53 46 C59 43 61 38 61 34 C67 52 57 66 37 67Z"/>
		<path class="flame-middle" d="M32 17 C39 30 34 37 44 45 C48 50 50 57 45 62 C39 69 22 69 18 59 C15 50 23 44 24 37 C28 41 29 45 29 48 C34 38 31 28 32 17Z"/>
		<path class="flame-inner" d="M32 39 C34 47 43 53 39 61 C35 69 24 67 24 59 C24 52 30 47 32 39Z"/>
	</g>`;
	return `<g class="boiler-component"><rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="${oPorts.return.y - 22}" rx="9"/><rect class="boiler-inset" x="54" y="30" width="312" height="274" rx="6"/><path class="component-divider" d="M210 82 V210"/>
		${svgText(62, 51, oConfig.boiler_name || 'Wärmeerzeuger', 'heading boiler-heading', 'start', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(62, 74, sAvailability, 'tiny state-unknown', 'start', 36)}</g>
		${infoGroup(oConfig.entities.heating_enabled, `Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}">${sHeating}${svgText(125, 181, 'Raumheizung', 'label boiler-label', 'middle')}${svgText(125, 204, oData.heatingEnabled === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown', 'middle')}</g>`)}
		${infoGroup(oConfig.entities.burner, `Brenner: ${stateLabel(oData.burner)}`, sFlame + svgText(285, 181, 'Brenner', 'label boiler-label', 'middle') + svgText(285, 204, oData.burner === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(68, 232, 'Brennermodulation', 'modulation-label muted') + svgText(350, 232, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'end'))}
		<rect class="meter-track" x="68" y="240" width="282" height="5" rx="2.5"/><rect class="meter-burner" x="68" y="240" width="${dPercent === null ? 0 : clamp(dPercent, 0, 100) * 2.82}" height="5" rx="2.5"/>
		<rect class="energy-panel" x="56" y="253" width="308" height="51" rx="5"/><path class="component-divider" d="M210 259 V298"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(125, 271, 'Gas heute', 'tiny muted', 'middle')}${svgText(125, 296, formatValue(oData.gas, 2), 'energy-reading warm-text', 'middle')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(285, 271, 'Strom heute', 'tiny muted', 'middle')}${svgText(285, 296, formatValue(oData.electricity, 2), 'energy-reading cool-text', 'middle')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
