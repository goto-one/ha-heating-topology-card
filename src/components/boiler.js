import { formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Shared boiler and external pipe connection coordinates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boilerPorts()
{
	return { supply: { x: 374, y: 130 }, return: { x: 374, y: 236 } };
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
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? 'Anlagendaten fehlen' : oAvailability.state === 'partial' ? 'Anlagendaten unvollständig' : '';
	const sAvailabilityDetails = oAvailability.missing.length ? `Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// Five slender horizontal turns; a travelling highlight denotes heating
	// permission only. No relation to the measured water flow is implied.
	const sCoil = 'M96 124 V120 Q96 116 102 116 H146 A6.5 6.5 0 0 0 146 103 H103 A6.5 6.5 0 0 1 103 90 H146 A6.5 6.5 0 0 0 146 77 H103 A6.5 6.5 0 0 1 103 64 H153';
	const sHeating = `<g class="heating-coil${bHeating ? ' enabled' : ''}" transform="translate(15.5 31) scale(.98)"><path class="heating-coil-edge" d="${sCoil}"/><path class="heating-coil-tube" d="${sCoil}"/><path class="heating-coil-light" d="${sCoil}"/><path class="heating-coil-warmth" d="${sCoil}" pathLength="100"/></g>`;
	// Five layered paths share a fixed baseline; only the individual flame
	// tongues move. No geometry changes are driven by sensor updates.
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(250 89)">
		<path class="flame-outer" d="M32 2 C40 12 38 23 48 31 C52 25 51 20 50 16 C64 31 66 44 59 55 C53 65 43 68 32 68 C13 68 2 57 4 43 C5 33 12 26 17 20 C15 30 18 34 21 37 C23 22 33 15 32 2Z"/>
		<path class="flame-tongue flame-left" d="M30 66 C12 66 5 54 8 43 C10 35 16 32 18 23 C20 36 29 40 29 49 C32 44 34 40 33 33 C45 48 42 61 30 66Z"/>
		<path class="flame-tongue flame-right" d="M37 67 C25 60 28 51 35 42 C43 32 45 26 43 17 C55 29 56 39 53 46 C59 43 61 38 61 34 C67 52 57 66 37 67Z"/>
		<path class="flame-middle" d="M32 17 C39 30 34 37 44 45 C48 50 50 57 45 62 C39 69 22 69 18 59 C15 50 23 44 24 37 C28 41 29 45 29 48 C34 38 31 28 32 17Z"/>
		<path class="flame-inner" d="M32 39 C34 47 43 53 39 61 C35 69 24 67 24 59 C24 52 30 47 32 39Z"/>
	</g>`;
	// A wall-mounted appliance: bevelled enclosure, recessed status display,
	// and a separate energy readout. The physical outline and ports stay fixed.
	return `<g class="boiler-component">
		<rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="290" rx="9"/>
		<rect class="boiler-front" x="53" y="29" width="314" height="276" rx="7"/>
		<path class="boiler-case-highlight" d="M59 37 Q59 34 64 34 H356"/>
		<path class="boiler-case-edge" d="M370 37 V296 Q370 308 358 308 H62"/>
		${svgText(62, 51, oConfig.boiler_name || 'Wärmeerzeuger', 'heading boiler-heading', 'start', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(62, 74, sAvailability, 'tiny state-unknown', 'start', 36)}</g>
		<rect class="boiler-display-rim" x="62" y="81" width="296" height="162" rx="9"/>
		<rect class="boiler-display" x="66" y="85" width="288" height="154" rx="6"/>
		<path class="boiler-display-divider" d="M210 95 V229"/>
		${infoGroup(oConfig.entities.heating_enabled, `Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}">${sHeating}${svgText(138, 181, 'Raumheizung', 'label boiler-label', 'middle')}${svgText(138, 200, oData.heatingEnabled === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown', 'middle')}</g>`)}
		${infoGroup(oConfig.entities.burner, `Brenner: ${stateLabel(oData.burner)}`, sFlame + svgText(282, 181, 'Brenner', 'label boiler-label', 'middle') + svgText(282, 200, oData.burner === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(282, 231, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle'))}
		<rect class="energy-panel" x="62" y="251" width="296" height="51" rx="6"/><path class="component-divider" d="M210 257 V296"/>
		${oData.gas.entity ? infoGroup(oData.gas.entity, 'Gasverbrauch heute', `<g class="boiler-energy">${svgText(138, 269, 'Gas heute', 'tiny muted', 'middle')}${svgText(138, 293, formatValue(oData.gas, 2), 'energy-reading warm-text', 'middle')}</g>`) : ''}
		${oData.electricity.entity ? infoGroup(oData.electricity.entity, 'Stromverbrauch heute', `<g class="boiler-energy">${svgText(282, 269, 'Strom heute', 'tiny muted', 'middle')}${svgText(282, 293, formatValue(oData.electricity, 2), 'energy-reading cool-text', 'middle')}</g>`) : ''}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
