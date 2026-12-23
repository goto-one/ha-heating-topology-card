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
	return { inlet: { x: iX, y: 213 }, outlet: { x: iX + 190, y: 143 } };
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
	const sSupply = `M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 152} Q${iX + 166} 213 ${iX + 166} 199 Q${iX + 166} 185 ${iX + 152} 185 H${iX + 38}`;
	const sReturn = `M${iX + 38} 185 Q${iX + 24} 185 ${iX + 24} 171 Q${iX + 24} 157 ${iX + 38} 157 H${iX + 146} Q${iX + 160} 157 ${iX + 160} 143 H${oPorts.outlet.x}`;
	return `<g class="storage-component">
		<path class="tank-vessel" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 V229 Q${iCenter} 259 ${iX} 229 Z"/>
		<path class="tank-seam" d="M${iX} 38 Q${iCenter} 68 ${iX + 190} 38"/>
		${svgText(iCenter, 17, oConfig.storage_name, 'heading', 'middle', 25)}
		${infoGroup(oData.storageTemperature.entity, 'Speichertemperatur', svgText(iCenter, 84, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${oData.storageTarget.write ? parameterControl(iCenter, 112, 166, 'Warmwasser-Soll', 'storage', oData.storageTarget, true) : infoGroup(oData.storageTarget.entity, 'Speicher-Sollwert', svgText(iCenter, 117, `Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<g class="storage-coil ${oData.charge === true ? 'charging' : ''}" data-primary-inlet="lower" data-primary-outlet="upper">
			<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus</title>
			<g class="coil-inlet">${pipe(sSupply, 'supply', bFlow, oData.flowLph, bAnimate)}</g>
			<g class="coil-outlet">${pipe(sReturn, 'return', bFlow, oData.flowLph, bAnimate)}</g>
		</g>
		<circle class="hydraulic-port" cx="${oPorts.inlet.x}" cy="${oPorts.inlet.y}" r="5"/>
		<circle class="hydraulic-port" cx="${oPorts.outlet.x}" cy="${oPorts.outlet.y}" r="5"/>
		${infoGroup(oConfig.entities.charge, 'Warmwasserladung', svgText(iCenter, 231, sStatus, `tiny ${stateClass(oData.charge)}`, 'middle', 27))}
	</g>`;
}
