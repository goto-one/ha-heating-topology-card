import { htText, htTemplate } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';
import { flowDuration } from '../animation/flow.js';
import { energyComparisonLabel } from '../process-data/energy-history.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Shared boiler and external pipe connection coordinates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boilerPorts()
{
	return { supply: { x: 374, y: 130 }, return: { x: 374, y: 220 } };
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerEnergy
// Date:         2026-12-29
// Return Value: string
// Comments:     Fit comparison into the existing 51-unit readout panel.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerEnergy(oValue, iX, sLabel, sColor, bCompare)
{
	if (!oValue.entity)
	{
		return '';
	}
	if (!bCompare)
	{
		return infoGroup(oValue.entity, sLabel, `<g class="boiler-energy">${svgText(iX, 269, sLabel, 'tiny muted', 'middle')}${svgText(iX, 293, formatValue(oValue, 2), `energy-reading ${sColor}`, 'middle')}</g>`);
	}
	const oComparison = energyComparisonLabel(oValue.comparison);
	const sDelta = svgText(iX, 297, oComparison.text, `energy-comparison energy-${oComparison.kind}`, 'middle', 36);
	const sFittedDelta = Array.from(oComparison.text).length > 16 ? sDelta.replace('<text ', '<text textLength="132" lengthAdjust="spacingAndGlyphs" ') : sDelta;
	return infoGroup(oValue.entity, `${sLabel} · ${oComparison.title}`, `<g class="boiler-energy energy-with-comparison"><title>${escapeHtml(oComparison.title)}</title>${svgText(iX, 260, sLabel, 'energy-caption muted', 'middle')}${svgText(iX, 280, formatValue(oValue, 2), `energy-reading ${sColor}`, 'middle')}${sFittedDelta}</g>`);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boiler
// Date:         2026-12-23
// Return Value: string
// Comments:     Continuous primary heat exchanger from lower return to upper
//               supply. Burner, heating permission and measured flow are independent.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boiler(oConfig, oData)
{
	const oFuel = fuelLabels(oConfig.fuel_type);
	const bActive = oData.burner === true;
	const bFlow = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const bCompare = oConfig.show_energy_comparison && Boolean(oData.gas.entity || oData.electricity.entity);
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? htText('Anlagendaten fehlen') : oAvailability.state === 'partial' ? htText('Anlagendaten unvollständig') : '';
	const sAvailabilityDetails = oAvailability.missing.length ? htTemplate`Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// Six passes in the right half of the device, with both ends on the
	// same side. The path starts at the return port, so the travelling
	// dashes follow the water towards the pump. Colour is schematic.
	const sCoil = `M${oPorts.return.x} ${oPorts.return.y} H240 Q231 220 231 211 Q231 202 240 202 H327 Q336 202 336 193 Q336 184 327 184 H240 Q231 184 231 175 Q231 166 240 166 H327 Q336 166 336 157 Q336 148 327 148 H240 Q231 148 231 139 Q231 130 240 130 H${oPorts.supply.x}`;
	const sCoilClass = `boiler-heat-exchanger${bFlow ? ' conducting' : ''}`;
	const sHeatExchanger = htTemplate`<g class="${sCoilClass}" data-flow="${bFlow ? 'measured' : oData.flowing === false ? 'stopped' : 'unknown'}" data-primary-inlet="lower-return" data-primary-outlet="upper-supply">
		<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
		<path class="boiler-coil-edge" d="${sCoil}"/><path class="boiler-coil-tube" d="${sCoil}"/><path class="boiler-coil-light" d="${sCoil}"/>
		${bFlow && bAnimate && Number.isFinite(oData.flowLph) ? `<path class="flow-motion boiler-flow-motion" d="${sCoil}" style="--flow-duration:${flowDuration(oData.flowLph).toFixed(2)}s"/>` : ''}
		<circle class="boiler-port" cx="${oPorts.return.x}" cy="${oPorts.return.y}" r="5"/><circle class="boiler-port" cx="${oPorts.supply.x}" cy="${oPorts.supply.y}" r="5"/>
	</g>`;
	// Five layered paths share a fixed baseline; only the individual flame
	// tongues move. No geometry changes are driven by sensor updates.
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(106 89)">
		<path class="flame-outer" d="M32 2 C40 12 38 23 48 31 C52 25 51 20 50 16 C64 31 66 44 59 55 C53 65 43 68 32 68 C13 68 2 57 4 43 C5 33 12 26 17 20 C15 30 18 34 21 37 C23 22 33 15 32 2Z"/>
		<path class="flame-tongue flame-left" d="M30 66 C12 66 5 54 8 43 C10 35 16 32 18 23 C20 36 29 40 29 49 C32 44 34 40 33 33 C45 48 42 61 30 66Z"/>
		<path class="flame-tongue flame-right" d="M37 67 C25 60 28 51 35 42 C43 32 45 26 43 17 C55 29 56 39 53 46 C59 43 61 38 61 34 C67 52 57 66 37 67Z"/>
		<path class="flame-middle" d="M32 17 C39 30 34 37 44 45 C48 50 50 57 45 62 C39 69 22 69 18 59 C15 50 23 44 24 37 C28 41 29 45 29 48 C34 38 31 28 32 17Z"/>
		<path class="flame-inner" d="M32 39 C34 47 43 53 39 61 C35 69 24 67 24 59 C24 52 30 47 32 39Z"/>
	</g>`;
	// A wall-mounted appliance: bevelled enclosure, recessed status display,
	// and a separate energy readout. The physical outline and ports stay fixed.
	return htTemplate`<g class="boiler-component">
		<rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="290" rx="9"/>
		<rect class="boiler-front" x="53" y="29" width="314" height="276" rx="7"/>
		<path class="boiler-case-highlight" d="M59 37 Q59 34 64 34 H356"/>
		<path class="boiler-case-edge" d="M370 37 V296 Q370 308 358 308 H62"/>
		${svgText(210, 57, oConfig.boiler_name || htText('Wärmeerzeuger'), 'heading boiler-heading', 'middle', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(210, 75, sAvailability, 'tiny state-unknown', 'middle', 36)}</g>
		<rect class="boiler-display-rim" x="62" y="81" width="296" height="162" rx="9"/>
		<rect class="boiler-display" x="66" y="85" width="288" height="154" rx="6"/>
		<path class="boiler-display-divider" d="M210 95 V229"/>
		${infoGroup(oConfig.entities.burner, `${oFuel.burner}: ${stateLabel(oData.burner)}`, sFlame + svgText(138, 181, oFuel.burner, 'label boiler-label', 'middle') + svgText(138, 200, oData.burner === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${oConfig.entities.burner_modulation ? infoGroup(oData.burnerModulation.entity, oFuel.modulation, svgText(138, 231, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle')) : infoGroup(oConfig.entities.burner, oFuel.burner, svgText(138, 231, oData.burner === null ? '—' : stateLabel(oData.burner), 'large-value boiler-modulation', 'middle'))}
		${infoGroup(oConfig.entities.heating_enabled, htTemplate`Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}"><circle class="heating-permission-dot ${stateClass(oData.heatingEnabled)}" cx="224" cy="100" r="4"/>${svgText(288, 105, htText('Raumheizung'), 'label boiler-label heating-permission-label', 'middle')}${svgText(288, 118, oData.heatingEnabled === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown heating-permission-warning', 'middle')}</g>`)}
		${sHeatExchanger}
		<rect class="energy-panel" x="62" y="${bCompare ? 246 : 251}" width="296" height="${bCompare ? 56 : 51}" rx="6"/><path class="component-divider" d="M210 ${bCompare ? 252 : 257} V296"/>
		${boilerEnergy(oData.gas, 138, htTemplate`${oFuel.short} heute`, 'warm-text', oConfig.show_energy_comparison)}
		${boilerEnergy(oData.electricity, 282, htText('Strom heute'), 'cool-text', oConfig.show_energy_comparison)}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
