import { formatValue } from '../core/helpers.js';
import { svgText, infoGroup, stateClass } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storageTank
// Date:         2026-12-23
// Return Value: string
// Comments:     Symbolic indirect DHW tank. No water-level estimation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function storageTank(oConfig, oData, iX)
{
	const sStatus = oData.charge === true ? 'Ladung aktiv' : oData.charge === false ? 'Keine Ladung' : 'Ladezustand unbekannt';
	return `<g class="storage-component"><rect x="${iX}" y="24" width="208" height="140" rx="17" class="component-body"/>
		${svgText(iX + 104, 46, oConfig.storage_name, 'heading', 'middle', 25)}
		${infoGroup(oData.storageTemperature.entity, 'Speichertemperatur', svgText(iX + 104, 76, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${infoGroup(oData.storageTarget.entity, 'Speicher-Sollwert', svgText(iX + 104, 94, `Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<path d="M${iX} 108 H${iX + 24} Q${iX + 37} 108 ${iX + 37} 117 V128 Q${iX + 37} 137 ${iX + 48} 137 H${iX + 156} Q${iX + 170} 137 ${iX + 170} 128 Q${iX + 170} 119 ${iX + 157} 119 H${iX + 58} Q${iX + 45} 119 ${iX + 45} 142 H${iX}" class="storage-coil ${oData.charge === true ? 'charging' : ''}"/>
		${infoGroup(oConfig.entities.charge, 'Warmwasserladung', svgText(iX + 104, 155, sStatus, `tiny ${stateClass(oData.charge)}`, 'middle', 27))}
	</g>`;
}
