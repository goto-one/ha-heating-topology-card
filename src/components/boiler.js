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
//               The return is level with the lowest exchanger pass so the
//               external pipe enters the winding without an offset or riser.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boilerPorts()
{
	return { supply: { x: 374, y: 130 }, return: { x: 374, y: 214 } };
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerCoilPath
// Date:         2026-12-29
// Return Value: string
// Comments:     Derive every pass height from the shared connection points.
//               Both ends continue horizontally into the external pipes;
//               only the three rounded winding turns change direction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerCoilPath(oPorts)
{
	const dPitch = (oPorts.return.y - oPorts.supply.y) / 3;
	const dHalfPitch = dPitch / 2;
	const dLowerY = oPorts.return.y - dPitch;
	const dUpperY = oPorts.supply.y + dPitch;
	return `M${oPorts.return.x} ${oPorts.return.y} H236 Q222 ${oPorts.return.y} 222 ${oPorts.return.y - dHalfPitch} Q222 ${dLowerY} 236 ${dLowerY} H324 Q338 ${dLowerY} 338 ${dLowerY - dHalfPitch} Q338 ${dUpperY} 324 ${dUpperY} H236 Q222 ${dUpperY} 222 ${oPorts.supply.y + dHalfPitch} Q222 ${oPorts.supply.y} 236 ${oPorts.supply.y} H${oPorts.supply.x}`;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerReadoutText
// Date:         2026-12-29
// Return Value: string
// Comments:     Keep full localized labels and readings inside the left column.
//               Fitted text uses an explicit left edge and six-unit panel inset
//               to leave room for font-specific glyph bounds. Short text keeps
//               its natural width and centered anchor.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerReadoutText(iY, sText, sClass, iFitAfter)
{
	const bFit = Array.from(sText).length > iFitAfter;
	const sMarkup = svgText(bFit ? 80 : 138, iY, sText, sClass, bFit ? 'start' : 'middle', 36);
	return bFit ? sMarkup.replace('<text ', '<text textLength="116" lengthAdjust="spacingAndGlyphs" ') : sMarkup;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerEnergy
// Date:         2026-12-29
// Return Value: string
// Comments:     Stack fuel and electricity in independently clickable readouts.
//               Optional comparisons retain a separate line and full tooltip.
//               Extend the panel upward for accented capitals without moving
//               text baselines or reducing the gaps between the three lines.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerEnergy(oValue, iY, sLabel, sColor, bCompare)
{
	if (!oValue.entity)
	{
		return '';
	}
	const sPanel = `<rect class="energy-panel" x="74" y="${iY - 2}" width="128" height="58" rx="5"/>`;
	if (!bCompare)
	{
		return infoGroup(oValue.entity, sLabel, `<g class="boiler-energy">${sPanel}${boilerReadoutText(iY + 18, sLabel, 'energy-caption muted', 16)}${boilerReadoutText(iY + 42, formatValue(oValue, 2), `energy-reading ${sColor}`, 8)}</g>`);
	}
	const oComparison = energyComparisonLabel(oValue.comparison);
	return infoGroup(oValue.entity, `${sLabel} · ${oComparison.title}`, `<g class="boiler-energy energy-with-comparison"><title>${escapeHtml(oComparison.title)}</title>${sPanel}${boilerReadoutText(iY + 13, sLabel, 'energy-caption muted', 16)}${boilerReadoutText(iY + 34, formatValue(oValue, 2), `energy-reading ${sColor}`, 10)}${boilerReadoutText(iY + 50, oComparison.text, `energy-comparison energy-${oComparison.kind}`, 14)}</g>`);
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
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? htText('Anlagendaten fehlen') : oAvailability.state === 'partial' ? htText('Anlagendaten unvollständig') : '';
	const sAvailabilityDetails = oAvailability.missing.length ? htTemplate`Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// The winding and external return share one level without an inlet step.
	// Colours and fuel geometry remain schematic.
	const sCoil = boilerCoilPath(oPorts);
	const sCoilClass = `boiler-heat-exchanger${bFlow ? ' conducting' : ''}`;
	const sHeatExchanger = htTemplate`<g class="${sCoilClass}" data-flow="${bFlow ? 'measured' : oData.flowing === false ? 'stopped' : 'unknown'}" data-primary-inlet="lower-return" data-primary-outlet="upper-supply" data-coil-bottom="${oPorts.return.y}">
		<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
		<path class="boiler-coil-edge" d="${sCoil}"/><path class="boiler-coil-tube" d="${sCoil}"/><path class="boiler-coil-light" d="${sCoil}"/>
		${bFlow && bAnimate && Number.isFinite(oData.flowLph) ? `<path class="flow-motion boiler-flow-motion" d="${sCoil}" style="--flow-duration:${flowDuration(oData.flowLph).toFixed(2)}s"/>` : ''}
		<circle class="boiler-port" cx="${oPorts.return.x}" cy="${oPorts.return.y}" r="5"/><circle class="boiler-port" cx="${oPorts.supply.x}" cy="${oPorts.supply.y}" r="5"/>
	</g>`;
	const sCombustion = boilerCombustion(oConfig, oData);
	// A wall-mounted appliance: bevelled enclosure, recessed status display,
	// and stacked left readouts. The enclosure dimensions remain fixed.
	return htTemplate`<g class="boiler-component">
		<rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="290" rx="9"/>
		<rect class="boiler-front" x="53" y="29" width="314" height="276" rx="7"/>
		<path class="boiler-case-highlight" d="M59 37 Q59 34 64 34 H356"/>
		<path class="boiler-case-edge" d="M370 37 V296 Q370 308 358 308 H62"/>
		${svgText(210, 57, oConfig.boiler_name || htText('Wärmeerzeuger'), 'heading boiler-heading', 'middle', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(210, 75, sAvailability, 'tiny state-unknown', 'middle', 36)}</g>
		<rect class="boiler-display-rim" x="62" y="81" width="296" height="222" rx="9"/>
		<rect class="boiler-display" x="66" y="85" width="288" height="214" rx="6"/>
		<path class="boiler-display-divider" d="M210 95 V289"/>
		${infoGroup(oConfig.entities.burner, `${oFuel.burner}: ${stateLabel(oData.burner)}`, sCombustion + boilerReadoutText(111, oFuel.burner, 'label boiler-label', 11) + boilerReadoutText(167, oData.burner === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown', 15))}
		${oConfig.entities.burner_modulation ? infoGroup(oData.burnerModulation.entity, oFuel.modulation, boilerReadoutText(147, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 7)) : infoGroup(oConfig.entities.burner, oFuel.burner, boilerReadoutText(147, oData.burner === null ? '—' : stateLabel(oData.burner), 'large-value boiler-modulation', 5))}
		${infoGroup(oConfig.entities.heating_enabled, htTemplate`Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}"><circle class="heating-permission-dot ${stateClass(oData.heatingEnabled)}" cx="224" cy="100" r="4"/>${svgText(288, 105, htText('Raumheizung'), 'label boiler-label heating-permission-label', 'middle')}${svgText(288, 118, oData.heatingEnabled === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown heating-permission-warning', 'middle')}</g>`)}
		${sHeatExchanger}
		${boilerEnergy(oData.gas, 178, htTemplate`${oFuel.short} heute`, 'warm-text', oConfig.show_energy_comparison)}
		${boilerEnergy(oData.electricity, 240, htText('Strom heute'), 'cool-text', oConfig.show_energy_comparison)}
		<title>${escapeHtml(oConfig.boiler_name || htText('Wärmeerzeuger'))} · Wärmeerzeuger</title></g>`;
}
