import { htNormalizeLanguage } from '../localization/i18n.js';
import { normalizeFuelType } from './fuel.js';
import { MAX_CIRCUITS, MAX_ROOMS, MAX_EMITTERS } from '../core/constants.js';
import { normalizeAppearance } from './appearance.js';
import { strandCount, strandNumber } from '../topology/strands.js';
import { createDefaultConfig, createCircuit, createRoom, createEmitter } from './defaults.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeConfig
// Date:         2026-12-23
// Return Value: object
// Comments:     Merge defaults without mutating incoming Lovelace configuration.
//               Preserve empty lists intentionally and reject oversized layouts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function normalizeConfig(oInput = {})
{
	const oDefaults = createDefaultConfig();
	const oConfig = {
		...oDefaults, ...oInput,
		entities: { ...oDefaults.entities, ...oInput.entities },
		states: { ...oDefaults.states, ...oInput.states },
	};
	normalizeAppearance(oConfig);
	oConfig.language = htNormalizeLanguage(oConfig.language);
	oConfig.fuel_type = normalizeFuelType(oConfig.fuel_type);
	oConfig.show_legend = oConfig.show_legend === true;
	oConfig.show_energy_comparison = oConfig.show_energy_comparison !== false;
	oConfig.show_advisor = oConfig.show_advisor !== false;
	oConfig.advisor_discovery = oConfig.advisor_discovery !== false;
	oConfig.advisor_extra_entities = [...new Set((Array.isArray(oConfig.advisor_extra_entities) ? oConfig.advisor_extra_entities : typeof oConfig.advisor_extra_entities === 'string' ? oConfig.advisor_extra_entities.split(/[\s,;]+/) : []).filter(sId => typeof sId === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(sId)))].join(', ');
	oConfig.allow_controls = oConfig.allow_controls === true;
	oConfig.theme = ['auto', 'light', 'dark'].includes(oConfig.theme) ? oConfig.theme : 'auto';
	const aCircuits = Array.isArray(oInput.circuits) ? oInput.circuits : oDefaults.circuits;
	if (aCircuits.length > MAX_CIRCUITS)
	{
		throw new Error(`Maximal ${MAX_CIRCUITS} Heizkreise in dieser Beta-Version.`);
	}
	oConfig.circuits = aCircuits.map((oCircuit, iCircuit) =>
	{
		const oBase = createCircuit(`Heizkreis ${iCircuit + 1}`);
		const aRooms = Array.isArray(oCircuit?.rooms) ? oCircuit.rooms : oBase.rooms;
		if (aRooms.length > MAX_ROOMS)
		{
			throw new Error(`Maximal ${MAX_ROOMS} Räume je Heizkreis.`);
		}
		const iStrands = strandCount(oCircuit?.strand_count);
		return {
			...oBase, ...oCircuit,
			strand_count: iStrands === null ? 'auto' : String(iStrands),
			strand_names: Array.from({ length: 3 }, (_, iIndex) => typeof oCircuit?.strand_names?.[iIndex] === 'string' && Array.isArray(oCircuit.strand_names) ? Array.from(oCircuit.strand_names[iIndex].trim()).slice(0, 48).join('') : ''),
			rooms: aRooms.map((oRoom, iRoom) =>
			{
				const oBaseRoom = createRoom(`Raum ${iRoom + 1}`);
				const aEmitters = Array.isArray(oRoom?.emitters) ? oRoom.emitters : oBaseRoom.emitters;
				if (aEmitters.length > MAX_EMITTERS)
				{
					throw new Error(`Maximal ${MAX_EMITTERS} Heizflächen je Raum.`);
				}
				return {
					...oBaseRoom, ...oRoom,
					strand: strandNumber(oRoom?.strand, iStrands ?? 3) ?? (iStrands === null ? null : Math.min(iStrands, Math.floor(iRoom / 3) + 1)),
					emitters: aEmitters.map((oEmitter) =>
					{
						const sType = oEmitter?.type === 'floor' ? 'floor' : 'radiator';
						return { ...createEmitter(sType), ...oEmitter, type: sType, strand: strandNumber(oEmitter?.strand, iStrands ?? 3) };
					}),
				};
			}),
		};
	});
	return oConfig;
}
