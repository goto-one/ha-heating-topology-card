import { htText, htTemplate } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { formatValue, escapeHtml } from '../core/helpers.js';
import { svgText, infoGroup, stateClass, stateLabel } from './svg.js';
import { boilerCombustion } from './combustion.js';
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
	const bFlow = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const bCompare = oConfig.show_energy_comparison && Boolean(oData.gas.entity || oData.electricity.entity);
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? htText('Anlagendaten fehlen') : oAvailability.state === 'partial' ? htText('Anlagendaten unvollständig') : '';
	const sAvailabilityDetails = oAvailability.missing.length ? htTemplate`Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// Four compact passes leave room for the fuel-specific combustion chamber.
	// The right-hand return riser preserves both external ports and a single
	// continuous water path. Colours and fuel geometry remain schematic.
	const sCoil = `M${oPorts.return.x} ${oPorts.return.y} H351 V178 H239 Q231 178 231 170 Q231 162 239 162 H328 Q336 162 336 154 Q336 146 328 146 H239 Q231 146 231 138 Q231 130 239 130 H${oPorts.supply.x}`;
	const sCoilClass = `boiler-heat-exchanger${bFlow ? ' conducting' : ''}`;
	const sHeatExchanger = htTemplate`<g class="${sCoilClass}" data-flow="${bFlow ? 'measured' : oData.flowing === false ? 'stopped' : 'unknown'}" data-primary-inlet="lower-return" data-primary-outlet="upper-supply" data-coil-bottom="178">
		<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
		<path class="boiler-coil-edge" d="${sCoil}"/><path class="boiler-coil-tube" d="${sCoil}"/><path class="boiler-coil-light" d="${sCoil}"/>
		${bFlow && bAnimate && Number.isFinite(oData.flowLph) ? `<path class="flow-motion boiler-flow-motion" d="${sCoil}" style="--flow-duration:${flowDuration(oData.flowLph).toFixed(2)}s"/>` : ''}
		<circle class="boiler-port" cx="${oPorts.return.x}" cy="${oPorts.return.y}" r="5"/><circle class="boiler-port" cx="${oPorts.supply.x}" cy="${oPorts.supply.y}" r="5"/>
	</g>`;
	const sFuelText = svgText(138, 129, oFuel.short, 'label boiler-fuel-label', 'middle', 18);
	const sFittedFuelText = Array.from(oFuel.short).length > 8 ? sFuelText.replace('<text ', '<text textLength="92" lengthAdjust="spacingAndGlyphs" ') : sFuelText;
	const sFuelBadge = `<g class="boiler-fuel-badge"><rect x="84" y="105" width="108" height="36" rx="6"/>${sFittedFuelText}</g>`;
	const sCombustion = boilerCombustion(oConfig, oData);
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
		${infoGroup(oConfig.entities.burner, `${oFuel.burner}: ${stateLabel(oData.burner)}`, sFuelBadge + sCombustion + svgText(138, 181, oFuel.burner, 'label boiler-label', 'middle') + svgText(138, 200, oData.burner === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${oConfig.entities.burner_modulation ? infoGroup(oData.burnerModulation.entity, oFuel.modulation, svgText(138, 231, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle')) : infoGroup(oConfig.entities.burner, oFuel.burner, svgText(138, 231, oData.burner === null ? '—' : stateLabel(oData.burner), 'large-value boiler-modulation', 'middle'))}
		${infoGroup(oConfig.entities.heating_enabled, htTemplate`Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}"><circle class="heating-permission-dot ${stateClass(oData.heatingEnabled)}" cx="224" cy="100" r="4"/>${svgText(288, 105, htText('Raumheizung'), 'label boiler-label heating-permission-label', 'middle')}${svgText(288, 118, oData.heatingEnabled === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown heating-permission-warning', 'middle')}</g>`)}
		${sHeatExchanger}
		<rect class="energy-panel" x="62" y="${bCompare ? 246 : 251}" width="296" height="${bCompare ? 56 : 51}" rx="6"/><path class="component-divider" d="M210 ${bCompare ? 252 : 257} V296"/>
		${boilerEnergy(oData.gas, 138, htTemplate`${oFuel.short} heute`, 'warm-text', oConfig.show_energy_comparison)}
		${boilerEnergy(oData.electricity, 282, htText('Strom heute'), 'cool-text', oConfig.show_energy_comparison)}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}
