import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup, stateClass } from './svg.js';
import { pipe } from './pipe.js';
import { parameterControl } from './parameter.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storagePorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Primary-side connections for the owner's schematic: hot
//               supply enters low on the left; cooler return exits high right.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function storagePorts(iX)
{
	return { inlet: { x: iX, y: 241 }, outlet: { x: iX + 190, y: 143 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storageTank
// Date:         2026-12-23
// Return Value: string
// Comments:     Indirect cylinder with a continuous primary-side heat exchanger.
//               The red/blue change denotes supply/return, not a measured
//               temperature gradient. No assumed potable-water connections.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function storageTank(oConfig, oData, iX, bFlow, bAnimate)
{
	const oPorts = storagePorts(iX);
	const iCenter = iX + 95;
	const sStatus = oData.charge === true ? 'Ladung aktiv' : oData.charge === false ? 'Keine Ladung' : 'Ladezustand unbekannt';
	const sSupply = `M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 152} Q${iX + 166} 241 ${iX + 166} 229 Q${iX + 166} 217 ${iX + 152} 217 H${iX + 38} Q${iX + 24} 217 ${iX + 24} 205 Q${iX + 24} 193 ${iX + 38} 193 H${iCenter}`;
	const sReturn = `M${iCenter} 193 H${iX + 152} Q${iX + 166} 193 ${iX + 166} 181 Q${iX + 166} 169 ${iX + 152} 169 H${iX + 38} Q${iX + 24} 169 ${iX + 24} 156 Q${iX + 24} 143 ${iX + 38} 143 H${oPorts.outlet.x}`;
	return `<g class="storage-component">
		<path class="tank-vessel" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 V259 Q${iCenter} 289 ${iX} 259 Z"/>
		<path class="tank-lid" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 Q${iCenter} 68 ${iX} 38 Z"/><path class="tank-seam" d="M${iX} 38 Q${iCenter} 68 ${iX + 190} 38"/><path class="tank-bottom" d="M${iX} 250 Q${iCenter} 280 ${iX + 190} 250 V259 Q${iCenter} 289 ${iX} 259 Z"/>
		${svgText(iCenter, 17, oConfig.storage_name, 'heading', 'middle', 25)}
		${infoGroup(oData.storageTemperature.entity, 'Speichertemperatur', svgText(iCenter, 89, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${oData.storageTarget.write ? parameterControl(iCenter, 120, 166, 'Warmwasser-Soll', 'storage', oData.storageTarget, true) : infoGroup(oData.storageTarget.entity, 'Speicher-Sollwert', svgText(iCenter, 121, `Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<g class="storage-coil ${oData.charge === true ? 'charging' : ''}" data-primary-inlet="lower" data-primary-outlet="upper">
			<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus</title>
			<g class="coil-inlet">${pipe(sSupply, 'supply', bFlow, oData.flowLph, bAnimate)}</g>
			<g class="coil-outlet">${pipe(sReturn, 'return', bFlow, oData.flowLph, bAnimate)}</g>
		</g>
		<circle class="hydraulic-port" cx="${oPorts.inlet.x}" cy="${oPorts.inlet.y}" r="5"/>
		<circle class="hydraulic-port" cx="${oPorts.outlet.x}" cy="${oPorts.outlet.y}" r="5"/>
		${infoGroup(oConfig.entities.charge, 'Warmwasserladung', svgText(iCenter, 263, sStatus, `tiny ${stateClass(oData.charge)}`, 'middle', 27))}
	</g>`;
}
