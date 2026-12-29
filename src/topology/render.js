import { htText, htTemplate } from '../localization/i18n.js';
import { FLOW_THRESHOLD } from '../core/constants.js';
import { escapeHtml, formatValue } from '../core/helpers.js';
import { buildLayout } from './layout.js';
import { svgText, infoGroup, stateClass, stateLabel, surfaceDefinitions } from '../components/svg.js';
import { pipe, junction, pipeCrossingMask } from '../components/pipe.js';
import { measurement, compactReturnMeasurement, inlineMeterMask } from '../components/measurement.js';
import { boiler, boilerPorts } from '../components/boiler.js';
import { pump } from '../components/pump.js';
import { storageTank, storagePorts } from '../components/storage-tank.js';
import { emitterSymbol, emitterPorts } from '../components/emitters.js';
import { changeoverValve, emitterValve } from '../components/valve.js';
import { circuitParameterPanel } from '../components/parameter.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderTopology
// Date:         2026-12-23
// Return Value: string
// Comments:     Build a closed, schematic hydraulic loop with separate supply
//               and return. Branch animations require measured circuit flow and demand.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderTopology(oConfig, oData)
{
	const oLayout = buildLayout(oData.circuits);
	const iWidth = oLayout.width;
	const iSupplyX = oLayout.supplyX;
	const iReturnX = oLayout.returnX;
	const iTankX = iWidth - 246;
	const oTankPorts = storagePorts(iTankX);
	const oBoilerPorts = boilerPorts();
	// Join the storage return directly at the right-hand return collector.
	// The vertical heating return and horizontal common return meet at this T.
	const iReturnJoinX = iReturnX;
	const iValveX = iTankX - 54;
	const iCommonSupplyY = 310;
	const iSupplyY = 356;
	const iReturnY = oLayout.mainReturnY;
	// Both boiler ports are on the right. The return riser sits below the
	// pump and crosses the heating supply without a hydraulic connection.
	const iBoilerReturnRiserX = oBoilerPorts.return.x + 34;
	const iReturnMetricX = iReturnX - 224;
	const bHeating = oData.route === 'heating' && oData.flowing === true;
	const bStorage = oConfig.show_storage && oData.route === 'storage' && oData.flowing === true;
	const bMain = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const aRows = oLayout.circuits.flatMap((oCircuit) => oCircuit.rows).filter((oRow) => oRow.rooms.some((oRoom) => oRoom.emitters.length > 0));
	const iLastSupply = aRows.length ? aRows.at(-1).supplyY : iSupplyY;
	const iLastReturn = aRows.length ? aRows.at(-1).returnY : iReturnY;
	const iMetricFirst = 510;
	const dMetricGap = (iValveX - 55 - iMetricFirst) / 2;
	const dFlowMeterX = iMetricFirst + dMetricGap;
	const aContent = [surfaceDefinitions(oBoilerPorts), inlineMeterMask(dFlowMeterX, iCommonSupplyY, iWidth, oLayout.height), pipeCrossingMask(iBoilerReturnRiserX, iSupplyY, iWidth, oLayout.height)];
	// Shared supply and return are drawn once, regardless of operating mode.
	// The heating supply crosses the boiler return with a visible bridge.
	if (aRows.length)
	{
		aContent.push(pipe(`M${iReturnX} ${iLastReturn} V${iReturnY}`, 'return', bHeating, oData.flowLph, bAnimate));
	}
	aContent.push(pipe(`M${iReturnJoinX} ${iReturnY} H${iBoilerReturnRiserX} V${oBoilerPorts.return.y} H${oBoilerPorts.return.x}`, 'return', bHeating || bStorage, oData.flowLph, bAnimate));
	if (oConfig.show_storage)
	{
		aContent.push(pipe(`M${oTankPorts.outlet.x} ${oTankPorts.outlet.y} H${iReturnJoinX} V${iReturnY}`, 'return', bStorage, oData.flowLph, bAnimate));
		// Without heating branches this is simply an elbow, not a T.
		if (aRows.length)
		{
			aContent.push(junction(iReturnJoinX, iReturnY, 'return', bStorage || bHeating));
		}
		aContent.push(pipe(`M${iValveX} ${iCommonSupplyY} V${oTankPorts.inlet.y} H${oTankPorts.inlet.x}`, 'supply', bStorage, oData.flowLph, bAnimate));
	}
	if (aRows.length)
	{
		aContent.push(`<g class="heating-supply-underpass" mask="url(#ht-heating-supply-crossing)">${pipe(`M${iValveX} ${iCommonSupplyY} V${iSupplyY} H${iSupplyX} V${iLastSupply}`, 'supply', bHeating, oData.flowLph, bAnimate)}</g>`);
	}
	aContent.push(`<g class="primary-supply" mask="url(#ht-inline-meter-cutout)">${pipe(`M${oBoilerPorts.supply.x} ${oBoilerPorts.supply.y} H461 V${iCommonSupplyY} H${iValveX}`, 'supply', bMain, oData.flowLph, bAnimate)}</g>`);
	aContent.push(boiler(oConfig, oData));
	aContent.push(pump(oConfig, oData, 420, oBoilerPorts.supply.y));
	if (oLayout.circuits[0]?.parameters)
	{
		const iPanelX = 518;
		const iPanelWidth = Math.min(302, iValveX - iPanelX - 22);
		aContent.push(circuitParameterPanel(oData.circuits[0], 0, iPanelX, 25, iPanelWidth));
	}
	if (oConfig.show_storage)
	{
		aContent.push(storageTank(oConfig, oData, iTankX, bStorage, bAnimate));
		aContent.push(changeoverValve(oConfig.entities.charge, oData.route, iValveX, iCommonSupplyY));
	}
	// The instruments are attached to the common lines upstream of the route
	// change. They remain valid in heating and DHW mode; no values are invented.
	aContent.push(measurement(iMetricFirst, iCommonSupplyY, htText('Vorlauf'), oData.supply, 1, 'warm-text'));
	aContent.push(measurement(dFlowMeterX, iCommonSupplyY, htText('Volumenstrom'), oData.flow, 3, '', false, 'flow'));
	aContent.push(measurement(iMetricFirst + dMetricGap * 2, iCommonSupplyY, htText('Anlagendruck'), oData.pressure, 2, '', false, 'pressure'));
	aContent.push(compactReturnMeasurement(iReturnMetricX, iReturnY, oData.return));
	// Each row is a supply/return manifold with parallel emitters. Multiple
	// circuits get their own branch; no separate circuit flow is invented.
	for (const oCircuitLayout of oLayout.circuits)
	{
		const oCircuit = oData.circuits[oCircuitLayout.index];
		const bCircuitMeasured = Number.isFinite(oCircuit.flowLph) && oCircuit.flowLph > FLOW_THRESHOLD;
		const bUseMainFlow = !oCircuit.flow.entity && bHeating && oData.circuits.length === 1;
		const bCircuitAvailable = oData.route === 'heating' && (bCircuitMeasured || bUseMainFlow);
		const dManifoldFlow = bCircuitMeasured ? oCircuit.flowLph : bUseMainFlow ? oData.flowLph : null;
		const bCircuitMotion = bCircuitAvailable && Number.isFinite(dManifoldFlow) && dManifoldFlow > FLOW_THRESHOLD;
		aContent.push(`<rect class="circuit-body" x="${oCircuitLayout.x}" y="${oCircuitLayout.top}" width="${oCircuitLayout.width}" height="${oCircuitLayout.bottom - oCircuitLayout.top}" rx="9"/>`);
		aContent.push(svgText(oCircuitLayout.x + 17, oCircuitLayout.top + 29, oCircuit.name, 'heading', 'start', 40));
		const aCircuitLabels = [];
		if (oCircuit.pumpEntity)
		{
			aCircuitLabels.push(htTemplate`Pumpe ${stateLabel(oCircuit.pump)}`);
		}
		if (oCircuit.flow.entity)
		{
			aCircuitLabels.push(htTemplate`Durchfluss ${formatValue(oCircuit.flow, 3)}`);
		}
		if (oCircuit.supply.entity)
		{
			aCircuitLabels.push(`VL ${formatValue(oCircuit.supply)}`);
		}
		if (oCircuit.return.entity)
		{
			aCircuitLabels.push(`RL ${formatValue(oCircuit.return)}`);
		}
		aContent.push(svgText(oCircuitLayout.x + oCircuitLayout.width - 17, oCircuitLayout.top + 29, aCircuitLabels.join('  ·  '), 'tiny muted', 'end', 90));
		if (oCircuitLayout.parameters && oCircuitLayout.index > 0)
		{
			aContent.push(circuitParameterPanel(oCircuit, oCircuitLayout.index, iWidth - 385, oCircuitLayout.top + 38, 320));
		}
		if (!oCircuitLayout.rows.length)
		{
			aContent.push(svgText(iWidth / 2, oCircuitLayout.top + (oCircuitLayout.parameters && oCircuitLayout.index > 0 ? 250 : 83), htText('Noch keine Räume konfiguriert'), 'label muted', 'middle'));
		}
		for (const oRow of oCircuitLayout.rows)
		{
			if (oRow.labelY !== null)
			{
				aContent.push(svgText(oCircuitLayout.x + 14, oRow.labelY, oRow.name, 'tiny muted strand-label', 'start', 48));
			}
			for (const oRoomLayout of oRow.rooms)
			{
				aContent.push(`<rect class="room-body" data-strand="${oRow.number}" data-room="${oRoomLayout.index}" data-circuit="${oCircuitLayout.index}" x="${oRoomLayout.x}" y="${oRoomLayout.y}" width="${oRoomLayout.width}" height="${oRoomLayout.height}" rx="5"/>`);
			}
			const aEmitters = oRow.rooms.flatMap((oRoom) => oRoom.emitters);
			if (aEmitters.length)
			{
				const iEnd = Math.max(...aEmitters.map((oEmitter) => oEmitter.x - 60));
				const iStart = Math.min(...aEmitters.map((oEmitter) => oEmitter.x + 60));
				aContent.push(pipe(`M${iSupplyX} ${oRow.supplyY} H${iEnd}`, 'supply', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(pipe(`M${iStart} ${oRow.returnY} H${iReturnX}`, 'return', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(junction(iSupplyX, oRow.supplyY, 'supply', bCircuitAvailable), junction(iReturnX, oRow.returnY, 'return', bCircuitAvailable));
			}
			for (const oRoomLayout of oRow.rooms)
			{
				const oRoom = oCircuit.rooms[oRoomLayout.index];
				const iCenter = oRoomLayout.x + oRoomLayout.width / 2;
				const bCompact = oRoomLayout.width < 270;
				const bTarget = oRoomLayout.emitters.length > 0 && Boolean(oRoom.target?.entity);
				const bSplitTemperature = bCompact && bTarget;
				const iNameLimit = Math.min(40, Math.floor((oRoomLayout.width - 18) / 13));
				const sHeading = svgText(iCenter, oRoomLayout.y + (bSplitTemperature ? 24 : 28), oRoom.name, 'room-heading', 'middle', iNameLimit);
				aContent.push(sHeading.replace('<text ', `<text aria-label="${escapeHtml(oRoom.name)}" `));
				const sActual = htTemplate`Ist ${formatValue(oRoom.actual)}`;
				const sTarget = htTemplate`Soll ${formatValue(oRoom.target)}`;
				const sTemperature = bSplitTemperature ?
					svgText(iCenter, oRoomLayout.y + 44, sActual, 'room-temperature compact-room-temperature', 'middle', 24) +
					svgText(iCenter, oRoomLayout.y + 61, sTarget, 'room-temperature compact-room-temperature', 'middle', 24) :
					svgText(iCenter, oRoomLayout.y + 54, `${sActual}${bTarget ? `  /  ${sTarget}` : ''}`, 'room-temperature', 'middle', 42);
				aContent.push(infoGroup(oRoom.actual?.entity || (bTarget ? oRoom.target?.entity : ''), bTarget ? htText('Raumtemperatur und Sollwert') : htText('Raumtemperatur'), sTemperature));
				for (const oEmitterLayout of oRoomLayout.emitters)
				{
					const oEmitter = oRoom.emitters[oEmitterLayout.index];
					const iIn = oEmitterLayout.x - 60;
					const iOut = oEmitterLayout.x + 60;
					const oPorts = emitterPorts(oEmitterLayout);
					// Model branch delivery only when a request and measured circuit flow
					// coincide. No individual volume flow or valve feedback is claimed.
					const bRequested = ['request', 'estimate'].includes(oEmitter.kind);
					const bBranch = bRequested && bCircuitMotion;
					aContent.push(htTemplate`<g class="emitter-branch" data-branch-state="${bBranch ? 'modeled' : 'idle'}"><title>Schematischer Teilstrom, nicht gemessen</title>` +
						pipe(`M${iIn} ${oRow.supplyY} V${oPorts.inlet.y} H${oPorts.inlet.x}`, 'supply', bBranch, null, bAnimate, false, true, true) +
						pipe(`M${oPorts.outlet.x} ${oPorts.outlet.y} H${iOut} V${oRow.returnY}`, 'return', bBranch, null, bAnimate, false, true, true) +
						junction(iIn, oRow.supplyY, 'supply', bBranch) + junction(iOut, oRow.returnY, 'return', bBranch) +
						emitterValve(oEmitter, iIn, oRow.supplyY + 15) + '</g>');
					aContent.push(emitterSymbol(oEmitter, oEmitterLayout));
				}
			}
		}
	}
	if (!oLayout.circuits.length && !oConfig.show_storage)
	{
		aContent.push(svgText(iWidth / 2, 453, htText('Noch keine Heizkreise oder Heizflächen konfiguriert'), 'label muted', 'middle'));
	}
	return htTemplate`<svg class="topology" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iWidth} ${oLayout.height}" role="group" aria-label="Hydraulisches Anlagenbild" style="--ht-diagram-min-width:${Math.round(iWidth * 0.65)}px">${aContent.join('')}</svg>`;
}
