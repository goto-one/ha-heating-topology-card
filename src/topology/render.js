import { FLOW_THRESHOLD } from '../core/constants.js';
import { formatValue } from '../core/helpers.js';
import { buildLayout } from './layout.js';
import { svgText, infoGroup, stateClass, stateLabel } from '../components/svg.js';
import { pipe, junction } from '../components/pipe.js';
import { measurement } from '../components/measurement.js';
import { boiler } from '../components/boiler.js';
import { pump } from '../components/pump.js';
import { storageTank, storagePorts } from '../components/storage-tank.js';
import { emitterSymbol, emitterPorts } from '../components/emitters.js';
import { changeoverValve } from '../components/valve.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderTopology
// Date:         2026-12-23
// Return Value: string
// Comments:     Build a closed, schematic hydraulic loop with separate supply
//               and return. Only measured main or circuit flow is animated.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderTopology(oConfig, oData)
{
	const oLayout = buildLayout(oData.circuits);
	const iWidth = oLayout.width;
	const iSupplyX = oLayout.supplyX;
	const iReturnX = oLayout.returnX;
	const iTankX = iWidth - 246;
	const oTankPorts = storagePorts(iTankX);
	const iTankReturnX = oTankPorts.outlet.x + 14;
	const iReturnJoinX = iTankX - 22;
	const iValveX = iTankX - 54;
	const iCommonSupplyY = 190;
	const iSupplyY = 238;
	const iReturnY = 280;
	const bHeating = oData.route === 'heating' && oData.flowing === true;
	const bStorage = oConfig.show_storage && oData.route === 'storage' && oData.flowing === true;
	const bMain = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const aRows = oLayout.circuits.flatMap((oCircuit) => oCircuit.rows);
	const iLastSupply = aRows.length ? aRows.at(-1).supplyY : iSupplyY;
	const iLastReturn = aRows.length ? aRows.at(-1).returnY : iReturnY;
	const aContent = [];

	// Shared supply and return are drawn once, regardless of operating mode.
	// The heating supply crosses the boiler return with a visible bridge.
	if (aRows.length)
	{
		aContent.push(pipe(`M${iReturnX} ${iLastReturn} V${iReturnY} H${iReturnJoinX}`, 'return', bHeating, oData.flowLph, bAnimate));
	}
	aContent.push(pipe(`M${iReturnJoinX} ${iReturnY} H122 V163`, 'return', bHeating || bStorage, oData.flowLph, bAnimate));
	if (oConfig.show_storage)
	{
		aContent.push(pipe(`M${oTankPorts.outlet.x} ${oTankPorts.outlet.y} H${iTankReturnX} V255 H${iReturnJoinX} V${iReturnY}`, 'return', bStorage, oData.flowLph, bAnimate));
		aContent.push(junction(iReturnJoinX, iReturnY, 'return', bStorage || bHeating));
		aContent.push(pipe(`M${iValveX} ${iCommonSupplyY} V${oTankPorts.inlet.y} H${oTankPorts.inlet.x}`, 'supply', bStorage, oData.flowLph, bAnimate));
	}
	if (aRows.length)
	{
		aContent.push(pipe(`M${iValveX} ${iCommonSupplyY} V${iSupplyY} H${iSupplyX} V${iLastSupply}`, 'supply', bHeating, oData.flowLph, bAnimate, true));
	}
	aContent.push(pipe(`M300 95 H450 V${iCommonSupplyY} H${iValveX}`, 'supply', bMain, oData.flowLph, bAnimate));
	aContent.push(boiler(oConfig, oData));
	aContent.push(pump(oConfig, oData, 394, 95));
	if (oConfig.show_storage)
	{
		aContent.push(storageTank(oConfig, oData, iTankX, bStorage, bAnimate));
		aContent.push(changeoverValve(oConfig.entities.charge, oData.route, iValveX, iCommonSupplyY));
	}

	// The instruments are attached to the common lines upstream of the route
	// change. They remain valid in heating and DHW mode; no values are invented.
	const iMetricFirst = 485;
	const dMetricGap = (iValveX - 55 - iMetricFirst) / 2;
	aContent.push(measurement(iMetricFirst, iCommonSupplyY, 'Vorlauf', oData.supply, 1, 'warm-text'));
	aContent.push(measurement(iMetricFirst + dMetricGap, iCommonSupplyY, 'Volumenstrom', oData.flow, 3, '', false, 'F'));
	aContent.push(measurement(iMetricFirst + dMetricGap * 2, iCommonSupplyY, 'Anlagendruck', oData.pressure, 2, '', false, 'P'));
	aContent.push(measurement(Math.round(iWidth * .42), iReturnY, 'Rücklauf', oData.return, 1, 'cool-text', true));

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
		aContent.push(`<rect class="circuit-body" x="44" y="${oCircuitLayout.top}" width="${iWidth - 88}" height="${oCircuitLayout.bottom - oCircuitLayout.top}" rx="9"/>`);
		aContent.push(svgText(61, oCircuitLayout.top + 23, oCircuit.name, 'heading', 'start', 40));
		const aCircuitLabels = [];
		if (oCircuit.pumpEntity) aCircuitLabels.push(`Pumpe ${stateLabel(oCircuit.pump)}`);
		if (oCircuit.flow.entity) aCircuitLabels.push(`Durchfluss ${formatValue(oCircuit.flow, 3)}`);
		if (oCircuit.supply.entity) aCircuitLabels.push(`VL ${formatValue(oCircuit.supply)}`);
		if (oCircuit.return.entity) aCircuitLabels.push(`RL ${formatValue(oCircuit.return)}`);
		aContent.push(svgText(iWidth - 60, oCircuitLayout.top + 23, aCircuitLabels.join('  ·  '), 'tiny muted', 'end', 90));
		aContent.push(svgText(61, oCircuitLayout.top + 42, bCircuitMeasured ? 'Kreisfluss gemessen · Verteilung schematisch' : bUseMainFlow ? 'Gesamtfluss gemessen · Verteilung schematisch' : 'Verteilung schematisch', 'tiny muted'));
		if (!oCircuitLayout.rows.length)
		{
			aContent.push(svgText(iWidth / 2, oCircuitLayout.top + 83, 'Noch keine Räume konfiguriert', 'label muted', 'middle'));
		}
		for (const oRow of oCircuitLayout.rows)
		{
			for (const oRoomLayout of oRow.rooms)
			{
				aContent.push(`<rect class="room-body" x="${oRoomLayout.x}" y="${oRoomLayout.y}" width="${oRoomLayout.width}" height="${oRoomLayout.height}" rx="5"/>`);
			}
			const aEmitters = oRow.rooms.flatMap((oRoom) => oRoom.emitters);
			if (aEmitters.length)
			{
				const iEnd = Math.max(...aEmitters.map((oEmitter) => oEmitter.x - 51));
				const iStart = Math.min(...aEmitters.map((oEmitter) => oEmitter.x + 51));
				aContent.push(pipe(`M${iSupplyX} ${oRow.supplyY} H${iEnd}`, 'supply', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(pipe(`M${iStart} ${oRow.returnY} H${iReturnX}`, 'return', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(junction(iSupplyX, oRow.supplyY, 'supply', bCircuitAvailable), junction(iReturnX, oRow.returnY, 'return', bCircuitAvailable));
			}
			for (const oRoomLayout of oRow.rooms)
			{
				const oRoom = oCircuit.rooms[oRoomLayout.index];
				const iCenter = oRoomLayout.x + oRoomLayout.width / 2;
				aContent.push(svgText(iCenter, oRoomLayout.y + 21, oRoom.name, 'room-heading', 'middle', 40));
				aContent.push(infoGroup(oRoom.actual?.entity || oRoom.target?.entity, 'Raumtemperatur und Sollwert', svgText(iCenter, oRoomLayout.y + 42, `Ist ${formatValue(oRoom.actual)}  /  Soll ${formatValue(oRoom.target)}`, 'label', 'middle', 42)));
				for (const oEmitterLayout of oRoomLayout.emitters)
				{
					const oEmitter = oRoom.emitters[oEmitterLayout.index];
					const iIn = oEmitterLayout.x - 51;
					const iOut = oEmitterLayout.x + 51;
					const oPorts = emitterPorts(oEmitterLayout);
					// The neutral branch pipes are static. Only the surface symbol
					// indicates demand, not measured hydraulic distribution.
					aContent.push(pipe(`M${iIn} ${oRow.supplyY} V${oPorts.inlet.y} H${oPorts.inlet.x}`, 'supply', false));
					aContent.push(pipe(`M${oPorts.outlet.x} ${oPorts.outlet.y} H${iOut} V${oRow.returnY}`, 'return', false));
					aContent.push(junction(iIn, oRow.supplyY, 'supply'), junction(iOut, oRow.returnY, 'return'));
					if (oEmitter.type === 'radiator')
					{
						const iValveY = oRow.supplyY + 15;
						aContent.push(`<g class="radiator-valve" transform="translate(${iIn} ${iValveY})"><title>Thermostatventil · Stellung nicht gemessen</title><path class="valve-port" d="M-6 -8 H6 L0 0 Z M-6 8 H6 L0 0 Z"/><path class="valve-actuator" d="M0 0 H-9 V-4 H-15 V4 H-9 V0"/></g>`);
					}
					aContent.push(emitterSymbol(oEmitter, oEmitterLayout, bCircuitAvailable));
				}
				if (!oRoomLayout.emitters.length) aContent.push(svgText(iCenter, oRoomLayout.y + 97, 'Keine Heizfläche', 'tiny muted', 'middle'));
			}
		}
	}
	if (!aRows.length && !oConfig.show_storage) aContent.push(svgText(iWidth / 2, 340, 'Noch keine Heizkreise oder Heizflächen konfiguriert', 'label muted', 'middle'));
	return `<svg class="topology" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iWidth} ${oLayout.height}" role="group" aria-label="Hydraulisches Anlagenbild" style="min-width:${Math.round(iWidth * 0.71)}px">${aContent.join('')}</svg>`;
}
