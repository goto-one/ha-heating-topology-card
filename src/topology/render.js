import { FLOW_THRESHOLD } from '../core/constants.js';
import { formatValue } from '../core/helpers.js';
import { buildLayout } from './layout.js';
import { svgText, infoGroup, stateClass, stateLabel } from '../components/svg.js';
import { pipe, junction } from '../components/pipe.js';
import { measurement } from '../components/measurement.js';
import { boiler } from '../components/boiler.js';
import { pump } from '../components/pump.js';
import { storageTank } from '../components/storage-tank.js';
import { emitterSymbol } from '../components/emitters.js';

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
	const iReturnJoinX = iTankX - 75;
	const iValveX = 500;
	const iSupplyY = 190;
	const iReturnY = 238;
	const bHeating = oData.route === 'heating' && oData.flowing === true;
	const bStorage = oConfig.show_storage && oData.route === 'storage' && oData.flowing === true;
	const bMain = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const aRows = oLayout.circuits.flatMap((oCircuit) => oCircuit.rows);
	const iLastSupply = aRows.length ? aRows.at(-1).supplyY : iSupplyY;
	const iLastReturn = aRows.length ? aRows.at(-1).returnY : iReturnY;
	const aContent = [];

	// The return joins beneath the changeover valve. The supply crosses the
	// boiler return with a visible bridge (no junction at the crossover).
	if (aRows.length)
	{
		aContent.push(pipe(`M${iReturnX} ${iLastReturn} V${iReturnY} H122 V163`, 'return', bHeating, oData.flowLph, bAnimate));
	}
	else if (oConfig.show_storage)
	{
		aContent.push(pipe(`M${iReturnJoinX} ${iReturnY} H122 V163`, 'return', bStorage, oData.flowLph, bAnimate));
	}
	if (oConfig.show_storage)
	{
		aContent.push(pipe(`M${iTankX} 142 H${iReturnJoinX} V${iReturnY}`, 'return', bStorage, oData.flowLph, bAnimate));
		aContent.push(junction(iReturnJoinX, iReturnY, 'return', bStorage || bHeating));
		// The common return is active in either mode, even when the heating
		// trunk is inactive. Redraw only that shared portion.
		if (aRows.length && bStorage)
		{
			aContent.push(pipe(`M${iReturnJoinX} ${iReturnY} H122 V163`, 'return', true, oData.flowLph, bAnimate));
		}
		aContent.push(pipe(`M${iValveX} 95 H${iTankX - 42} V108 H${iTankX}`, 'supply', bStorage, oData.flowLph, bAnimate));
	}
	if (aRows.length)
	{
		aContent.push(pipe(`M${iValveX} 95 V${iSupplyY} H${iSupplyX} V${iLastSupply}`, 'supply', bHeating, oData.flowLph, bAnimate, true));
	}
	aContent.push(pipe(`M300 95 H${iValveX}`, 'supply', bMain, oData.flowLph, bAnimate));
	aContent.push(boiler(oConfig, oData));
	aContent.push(pump(oConfig, oData, 394, 95));
	if (oConfig.show_storage)
	{
		aContent.push(storageTank(oConfig, oData, iTankX));
		aContent.push(infoGroup(oConfig.entities.charge, 'Umschaltpfad Warmwasser / Heizkreis', `<circle class="valve-body" cx="${iValveX}" cy="95" r="13"/><path d="M${iValveX - 8} 87 L${iValveX + 8} 95 L${iValveX - 8} 103 Z M${iValveX} 95 V108" class="valve-symbol"/>${svgText(iValveX, 75, 'Umschaltung', 'tiny muted', 'middle')}`));
	}

	// Process measurement panel is close to the common supply and return.
	const iMetricStart = 160;
	const iMetricGap = (iWidth - 320) / 3;
	aContent.push(`<rect class="measurement-band" x="62" y="251" width="${iWidth - 124}" height="47" rx="4"/>`);
	const aMeasurements = [
		['Vorlauf', oData.supply, 1, 'warm-text'], ['Rücklauf', oData.return, 1, 'cool-text'],
		['Volumenstrom', oData.flow, 0, ''], ['Anlagendruck', oData.pressure, 2, ''],
	];
	aMeasurements.forEach((aValue, iIndex) => aContent.push(measurement(iMetricStart + iIndex * iMetricGap, 267, ...aValue)));

	// Each row is a supply/return manifold with parallel emitters. Multiple
	// circuits get their own branch; no separate circuit flow is invented.
	for (const oCircuitLayout of oLayout.circuits)
	{
		const oCircuit = oData.circuits[oCircuitLayout.index];
		const bCircuitMeasured = Number.isFinite(oCircuit.flowLph) && oCircuit.flowLph > FLOW_THRESHOLD;
		const bCircuitAvailable = oData.route === 'heating' && (bCircuitMeasured || (bHeating && oData.circuits.length === 1));
		const bCircuitMotion = bCircuitAvailable && bCircuitMeasured;
		aContent.push(`<rect class="circuit-body" x="44" y="${oCircuitLayout.top}" width="${iWidth - 88}" height="${oCircuitLayout.bottom - oCircuitLayout.top}" rx="9"/>`);
		aContent.push(svgText(61, oCircuitLayout.top + 23, oCircuit.name, 'heading', 'start', 40));
		const aCircuitLabels = [];
		if (oCircuit.pumpEntity) aCircuitLabels.push(`Pumpe ${stateLabel(oCircuit.pump)}`);
		if (oCircuit.flow.entity) aCircuitLabels.push(`Durchfluss ${formatValue(oCircuit.flow, 0)}`);
		if (oCircuit.supply.entity) aCircuitLabels.push(`VL ${formatValue(oCircuit.supply)}`);
		if (oCircuit.return.entity) aCircuitLabels.push(`RL ${formatValue(oCircuit.return)}`);
		aContent.push(svgText(iWidth - 60, oCircuitLayout.top + 23, aCircuitLabels.join('  ·  '), 'tiny muted', 'end', 90));
		aContent.push(svgText(61, oCircuitLayout.top + 42, bCircuitMeasured ? 'Kreis-Durchfluss gemessen' : 'Verteilung schematisch', 'tiny muted'));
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
				aContent.push(pipe(`M${iSupplyX} ${oRow.supplyY} H${iEnd}`, 'supply', bCircuitAvailable, oCircuit.flowLph, bCircuitMotion && bAnimate));
				aContent.push(pipe(`M${iStart} ${oRow.returnY} H${iReturnX}`, 'return', bCircuitAvailable, oCircuit.flowLph, bCircuitMotion && bAnimate));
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
					// The neutral branch pipes are static. Only the surface symbol
					// indicates demand, not measured hydraulic distribution.
					aContent.push(pipe(`M${iIn} ${oRow.supplyY} V${oEmitterLayout.y} H${oEmitterLayout.x - 40}`, 'supply', false));
					aContent.push(pipe(`M${oEmitterLayout.x + 40} ${oEmitterLayout.y} H${iOut} V${oRow.returnY}`, 'return', false));
					aContent.push(junction(iIn, oRow.supplyY, 'supply'), junction(iOut, oRow.returnY, 'return'));
					aContent.push(emitterSymbol(oEmitter, oEmitterLayout, bCircuitAvailable));
				}
				if (!oRoomLayout.emitters.length) aContent.push(svgText(iCenter, oRoomLayout.y + 97, 'Keine Heizfläche', 'tiny muted', 'middle'));
			}
		}
	}
	if (!aRows.length && !oConfig.show_storage) aContent.push(svgText(iWidth / 2, 306, 'Noch keine Heizkreise oder Heizflächen konfiguriert', 'label muted', 'middle'));
	return `<svg class="topology" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iWidth} ${oLayout.height}" role="group" aria-label="Hydraulisches Anlagenbild" style="min-width:${Math.round(iWidth * 0.71)}px">${aContent.join('')}</svg>`;
}
