import { htText, htTemplate } from '../localization/i18n.js';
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
	return { inlet: { x: iX, y: 272 }, outlet: { x: iX + 190, y: 176 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storageTank
// Date:         2026-12-23
// Return Value: string
// Comments:     Indirect cylinder with a continuous primary-side heat exchanger.
//               The continuous red/blue gradient denotes supply/return, not a
//               measured temperature distribution. No assumed potable-water connections.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function storageTank(oConfig, oData, iX, bFlow, bAnimate)
{
	const oPorts = storagePorts(iX);
	const iCenter = iX + 95;
	const sStatus = oData.charge === true ? htText('Ladung aktiv') : oData.charge === false ? htText('Keine Ladung') : htText('Ladezustand unbekannt');
	const sSupply = `M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 152} Q${iX + 166} 272 ${iX + 166} 260 Q${iX + 166} 248 ${iX + 152} 248 H${iX + 38} Q${iX + 24} 248 ${iX + 24} 236 Q${iX + 24} 224 ${iX + 38} 224 H${iCenter}`;
	const sReturn = `M${iCenter} 224 H${iX + 152} Q${iX + 166} 224 ${iX + 166} 212 Q${iX + 166} 200 ${iX + 152} 200 H${iX + 38} Q${iX + 24} 200 ${iX + 24} 188 Q${iX + 24} 176 ${iX + 38} 176 H${oPorts.outlet.x}`;
	return htTemplate`<g class="storage-component">
		<path class="tank-vessel" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		<path class="tank-lid" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 Q${iCenter} 68 ${iX} 38 Z"/><path class="tank-seam" d="M${iX} 38 Q${iCenter} 68 ${iX + 190} 38"/><path class="tank-bottom" d="M${iX} 307 Q${iCenter} 337 ${iX + 190} 307 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		${infoGroup(oData.storageTemperature.entity, htText('Speichertemperatur'), svgText(iCenter, 94, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${oData.storageTarget.write ? parameterControl(iCenter, 132, 166, htText('Warmwasser-Soll'), 'storage', oData.storageTarget, true) : infoGroup(oData.storageTarget.entity, htText('Speicher-Sollwert'), svgText(iCenter, 133, htTemplate`Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<g class="storage-coil ${oData.charge === true ? 'charging' : ''}" data-primary-inlet="lower" data-primary-outlet="upper">
			<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
			<g class="coil-inlet">${pipe(sSupply, 'supply', bFlow, oData.flowLph, bAnimate)}</g>
			<g class="coil-outlet">${pipe(sReturn, 'return', bFlow, oData.flowLph, bAnimate)}</g>
		</g>
		<circle class="hydraulic-port" cx="${oPorts.inlet.x}" cy="${oPorts.inlet.y}" r="5"/>
		<circle class="hydraulic-port" cx="${oPorts.outlet.x}" cy="${oPorts.outlet.y}" r="5"/>
		${oData.charge !== true && oData.charge !== false ? svgText(iCenter, 356, sStatus, `storage-status ${stateClass(oData.charge)}`, 'middle', 27) : ''}
		${infoGroup(oConfig.entities.charge, htTemplate`Warmwasserladung: ${sStatus}`, svgText(iCenter, 301, oConfig.storage_name, 'storage-name', 'middle', 20))}
	</g>`;
}
