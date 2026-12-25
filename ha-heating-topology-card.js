/* Heating Topology Card v0.1.0-alpha.32 | Generated from src/ | Alpha */
(() => {
'use strict';

// --- src/core/constants.js ---
const VERSION = '0.1.0-alpha.32';
const CARD_TYPE = 'ha-heating-topology-card';
const EDITOR_TYPE = `${CARD_TYPE}-editor`;
const FLOW_THRESHOLD = 5; // l/h: suppress sensor noise around zero.
const REQUEST_DEADBAND = 0.3; // K: estimated heat demand only.
const MAX_CIRCUITS = 8;
const MAX_ROOMS = 24;
const MAX_EMITTERS = 6;

// --- src/core/helpers.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     escapeHtml
// Date:         2026-12-23
// Return Value: string
// Comments:     Encode untrusted configuration and Home Assistant text.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function escapeHtml(vValue)
{
	return String(vValue ?? '').replace(/[&<>"']/g, (sChar) =>
	({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[sChar]));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     finiteNumber
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Reject absent values instead of converting them to zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function finiteNumber(vValue)
{
	if (typeof vValue !== 'number' && typeof vValue !== 'string')
	{
		return null;
	}
	if (String(vValue).trim() === '')
	{
		return null;
	}
	const dValue = Number(vValue);
	return Number.isFinite(dValue) ? dValue : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     clamp
// Date:         2026-12-23
// Return Value: number
// Comments:     Constrain display geometry without changing measured values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function clamp(dValue, dMinimum, dMaximum)
{
	return Math.min(dMaximum, Math.max(dMinimum, dValue));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     formatValue
// Date:         2026-12-23
// Return Value: string
// Comments:     Format a measurement in German, including its original unit.
//               Optional minimum digits retain trailing zeros for modulation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function formatValue(oValue, iDigits = 1, iMinimumDigits = 0)
{
	if (!oValue || oValue.value === null)
	{
		return '—';
	}
	const sNumber = new Intl.NumberFormat('de-DE',
	{
		minimumFractionDigits: Math.min(iDigits, iMinimumDigits),
		maximumFractionDigits: iDigits,
	}).format(oValue.value);
	return `${sNumber}${oValue.unit ? ` ${oValue.unit}` : ''}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     shortLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     Limit visible SVG label length; full text stays in tooltips.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function shortLabel(sValue, iLimit = 28)
{
	const aChars = Array.from(String(sValue ?? ''));
	return aChars.length > iLimit ? `${aChars.slice(0, iLimit - 1).join('')}…` : aChars.join('');
}

// --- src/core/dom-update.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateNode
// Date:         2026-12-23
// Return Value: void
// Comments:     Reconcile generated markup without replacing unchanged nodes.
//               Preserve focus, scroll containers and running CSS animations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateNode(oCurrent, oNext)
{
	if (oCurrent.nodeType !== oNext.nodeType || oCurrent.nodeName !== oNext.nodeName || oCurrent.namespaceURI !== oNext.namespaceURI)
	{
		oCurrent.replaceWith(oNext.cloneNode(true));
		return;
	}
	if (oCurrent.nodeType !== 1)
	{
		if (oCurrent.nodeValue !== oNext.nodeValue) oCurrent.nodeValue = oNext.nodeValue;
		return;
	}
	for (const oAttribute of [...oCurrent.attributes])
	{
		// Preserve user-opened Advisor disclosures across live HA state updates.
		if (oAttribute.localName === 'open' && oCurrent.localName === 'details' && oCurrent.classList.contains('advisor-missing') && oNext.classList.contains('advisor-missing')) continue;
		if (!oNext.hasAttributeNS(oAttribute.namespaceURI, oAttribute.localName)) oCurrent.removeAttributeNS(oAttribute.namespaceURI, oAttribute.localName);
	}
	for (const oAttribute of oNext.attributes)
	{
		if (oCurrent.getAttributeNS(oAttribute.namespaceURI, oAttribute.localName) !== oAttribute.value)
		{
			oCurrent.setAttributeNS(oAttribute.namespaceURI, oAttribute.name, oAttribute.value);
		}
	}
	updateChildren(oCurrent, oNext);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateChildren
// Date:         2026-12-23
// Return Value: void
// Comments:     Update children in structural order. Live SVG component order
//               is stable; optional animation paths change only within groups.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateChildren(oCurrent, oNext)
{
	const aCurrent = [...oCurrent.childNodes];
	const aNext = [...oNext.childNodes];
	for (let iIndex = 0; iIndex < aNext.length; iIndex++)
	{
		if (aCurrent[iIndex]) updateNode(aCurrent[iIndex], aNext[iIndex]);
		else oCurrent.appendChild(aNext[iIndex].cloneNode(true));
	}
	for (let iIndex = aNext.length; iIndex < aCurrent.length; iIndex++) aCurrent[iIndex].remove();
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateMarkup
// Date:         2026-12-23
// Return Value: void
// Comments:     Parse trusted, escaped renderer output in an inert template.
//               Only insert or remove nodes where the markup actually changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateMarkup(oRoot, sMarkup)
{
	const oTemplate = document.createElement('template');
	oTemplate.innerHTML = sMarkup;
	updateChildren(oRoot, oTemplate.content);
}

// --- src/configuration/defaults.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Create a heating surface without invented entity IDs.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createEmitter(sType = 'radiator')
{
	return {
		type: sType === 'floor' ? 'floor' : 'radiator',
		strand: null, // Optional override of room manifold.
		name: sType === 'floor' ? 'Fußbodenheizung' : 'Heizkörper',
		entity: '',
		switch_entity: '', // Optional actual output for a floor thermostat.
		active_value: '',
		inactive_value: '',
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createRoom
// Date:         2026-12-23
// Return Value: object
// Comments:     A room can contain multiple independently bound surfaces.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createRoom(sName = 'Neuer Raum', bFloor = false)
{
	return {
		name: sName,
		strand: null,
		temperature_entity: '',
		target_entity: '',
		emitters: bFloor ? [createEmitter(), createEmitter('floor')] : [createEmitter()],
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createCircuit
// Date:         2026-12-23
// Return Value: object
// Comments:     Optional circuit-local measurements do not imply global flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createCircuit(sName = 'Heizkreis 1', aRooms = [createRoom()])
{
	return {
		name: sName,
		strand_count: 'auto',
		strand_names: ['', '', ''],
		pump_entity: '',
		pump_active_value: '',
		pump_inactive_value: '',
		flow_entity: '',
		supply_entity: '',
		return_entity: '',
		room_target_entity: '',
		level_entity: '',
		slope_entity: '',
		rooms: aRooms,
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createDefaultConfig
// Date:         2026-12-23
// Return Value: object
// Comments:     Initial six-room layout for the current alpha test installation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createDefaultConfig()
{
	return {
		type: `custom:${CARD_TYPE}`,
		title: 'Heizungsanlage',
		boiler_name: 'Vitodens 300',
		theme: 'auto',
		background_color: '',
		background_opacity: 0,
		circuit_background_color: '',
		circuit_background_opacity: 0,
		room_background_color: '',
		room_background_opacity: 0,
		settings_background_color: '',
		settings_background_opacity: 0,
		instrument_background_color: '',
		instrument_background_opacity: 0,
		border_color: '',
		border_opacity: 40,
		border_width: 1,
		border_radius: 14,
		show_shadow: false,
		shadow_color: '',
		shadow_opacity: 30,
		shadow_blur: 6,
		shadow_spread: 0,
		shadow_x: 0,
		shadow_y: 0,
		animations: true,
		show_legend: false,
		show_energy_comparison: true,
		show_advisor: true,
		advisor_discovery: true,
		advisor_extra_entities: '',
		allow_controls: false,
		show_storage: true,
		storage_name: 'Warmwasserspeicher',
		entities: {
			burner: '', burner_modulation: '', pump: '', pump_modulation: '',
			flow: '', supply: '', return: '', pressure: '', outdoor: '',
			charge: '', storage_temperature: '', storage_target: '',
			gas_today: '', electricity_today: '', heating_enabled: '',
		},
		states: {
			burner_active: '', burner_inactive: '', pump_active: '', pump_inactive: '',
			charge_active: '', charge_inactive: '', heating_enabled_active: '', heating_enabled_inactive: '',
		},
		circuits: [createCircuit('Heizkreis 1', [
			createRoom('Wohnzimmer', true), createRoom('Bad-groß', true),
			createRoom('Raum 3'), createRoom('Raum 4'),
			createRoom('Raum 5'), createRoom('Raum 6'),
		])],
	};
}

// --- src/configuration/appearance.js ---
// Only explicit hexadecimal colors enter inline CSS. Empty means theme default.
function appearanceColor(vValue)
{
	const sValue = typeof vValue === 'string' ? vValue.trim() : '';
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(sValue) ? sValue.toLowerCase() : '';
}

function normalizeAppearance(oConfig)
{
	const oDefaults = createDefaultConfig();
	for (const sKey of ['background_color', 'border_color', 'shadow_color', 'circuit_background_color', 'room_background_color', 'settings_background_color', 'instrument_background_color']) oConfig[sKey] = appearanceColor(oConfig[sKey]);
	const oBounds = { background_opacity: [0, 100], circuit_background_opacity: [0, 100], room_background_opacity: [0, 100], settings_background_opacity: [0, 100], instrument_background_opacity: [0, 100], border_opacity: [0, 100], border_width: [0, 8], border_radius: [0, 50], shadow_opacity: [0, 100], shadow_blur: [0, 40], shadow_spread: [-10, 20], shadow_x: [-20, 20], shadow_y: [-20, 20] };
	for (const [sKey, aRange] of Object.entries(oBounds)) oConfig[sKey] = clamp(finiteNumber(oConfig[sKey]) ?? oDefaults[sKey], ...aRange);
	oConfig.show_shadow = oConfig.show_shadow === true;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     cardAppearance
// Date:         2026-12-23
// Return Value: string
// Comments:     Style the outer card and schematic panels; keep component materials unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function cardAppearance(oConfig, bDark)
{
	const sBackground = oConfig.background_color || (bDark ? '#111315' : '#ffffff');
	const sBorder = oConfig.border_color || (bDark ? '#bcbfc3' : '#64717e');
	const sShadow = oConfig.shadow_color || '#000000';
	const fnAlpha = (sColor, dOpacity) => dOpacity === 0 ? 'transparent' : dOpacity === 100 ? sColor : `color-mix(in srgb, ${sColor} ${dOpacity}%, transparent)`;
	const sFrame = oConfig.border_width ? `${oConfig.border_width}px solid ${fnAlpha(sBorder, oConfig.border_opacity)}` : 'none';
	const sShadowStyle = oConfig.show_shadow ? `${oConfig.shadow_x}px ${oConfig.shadow_y}px ${oConfig.shadow_blur}px ${oConfig.shadow_spread}px ${fnAlpha(sShadow, oConfig.shadow_opacity)}` : 'none';
	const sPanelColor = bDark ? '#202326' : '#e9ebed';
	const sPanelStyles = ['circuit', 'room', 'settings', 'instrument'].map((sKey) => `--ht-${sKey}-fill:${fnAlpha(oConfig[`${sKey}_background_color`] || sPanelColor, oConfig[`${sKey}_background_opacity`])}`).join(';');
	return `background:${fnAlpha(sBackground, oConfig.background_opacity)} !important;border:${sFrame} !important;border-radius:${oConfig.border_radius}px !important;box-shadow:${sShadowStyle} !important;--ha-card-border-width:${oConfig.border_width}px;--ha-card-border-radius:${oConfig.border_radius}px;--ha-card-border-color:${fnAlpha(sBorder, oConfig.border_opacity)};--ha-card-box-shadow:${sShadowStyle};${sPanelStyles}`;
}

// --- src/topology/strands.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     strandCount
// Date:         2026-12-23
// Return Value: number|null
// Comments:     null preserves legacy automatic groups of three rooms.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function strandCount(vCount)
{
	return ['number', 'string'].includes(typeof vCount) && ['1', '2', '3'].includes(String(vCount)) ? Number(vCount) : null;
}

function strandNumber(vStrand, iCount = 3)
{
	if (!['1', '2', '3'].includes(String(vStrand)) || !['number', 'string'].includes(typeof vStrand)) return null;
	const iStrand = Number(vStrand);
	return Number.isInteger(iStrand) && iStrand >= 1 && iStrand <= 3 ? Math.min(iStrand, iCount) : null;
}

function strandName(oCircuit, iNumber)
{
	const sName = Array.isArray(oCircuit.strand_names) ? oCircuit.strand_names[iNumber - 1] : '';
	return (typeof sName === 'string' ? sName.trim() : '') || `Strang ${iNumber}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     groupStrands
// Date:         2026-12-23
// Return Value: array
// Comments:     Group room references and original emitter indices. A room can
//               span manifolds without duplicating entities or measurements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function groupStrands(oCircuit)
{
	const iCount = strandCount(oCircuit.strand_count);
	const aRooms = oCircuit.rooms || [];
	const aStrands = Array.from({ length: iCount ?? Math.ceil(aRooms.length / 3) }, (_, iIndex) => ({ number: iIndex + 1, name: strandName(oCircuit, iIndex + 1), rooms: [] }));
	aRooms.forEach((oRoom, iRoom) =>
	{
		const iDefault = iCount === null ? Math.floor(iRoom / 3) + 1 : Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iRoomStrand = iCount === null ? iDefault : strandNumber(oRoom.strand, iCount) ?? iDefault;
		const aGroups = new Map();
		oRoom.emitters.forEach((oEmitter, iEmitter) =>
		{
			const iStrand = iCount === null ? iRoomStrand : strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
			if (!aGroups.has(iStrand)) aGroups.set(iStrand, []);
			aGroups.get(iStrand).push(iEmitter);
		});
		if (!aGroups.size) aGroups.set(iRoomStrand, []);
		for (const [iStrand, aEmitters] of aGroups) aStrands[iStrand - 1].rooms.push({ index: iRoom, emitters: aEmitters });
	});
	return aStrands;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     moveStrandItem
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Edit only a cloned circuit. Room moves carry all surfaces;
//               emitter moves change only the selected surface's manifold.
//               Stable order uses the existing room array and insertion target.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function moveStrandItem(oCircuit, oSource, iDestination, iBefore = null)
{
	const iCount = strandCount(oCircuit?.strand_count);
	if (!oCircuit || iCount === null || !Number.isInteger(iDestination) || iDestination < 1 || iDestination > iCount) return false;
	const iRoom = oSource?.room;
	if (!Number.isInteger(iRoom) || iRoom < 0 || iRoom >= oCircuit.rooms.length) return false;
	const oRoom = oCircuit.rooms[iRoom];
	if (oSource.kind === 'emitter')
	{
		const iEmitter = oSource.emitter;
		if (!Number.isInteger(iEmitter) || iEmitter < 0 || iEmitter >= oRoom.emitters.length) return false;
		const oEmitter = oRoom.emitters[iEmitter];
		const iRoomStrand = strandNumber(oRoom.strand, iCount) ?? Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iCurrent = strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
		if (iCurrent === iDestination) return false;
		oEmitter.strand = iDestination === iRoomStrand ? null : iDestination;
		return true;
	}
	if (oSource.kind !== 'room') return false;
	if (iBefore !== null && (!Number.isInteger(iBefore) || iBefore < 0 || iBefore >= oCircuit.rooms.length)) return false;
	// Assign all formerly implicit positions before changing array order.
	oCircuit.rooms.forEach((oEntry, iIndex) => { oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1); });
	const bSplit = oRoom.emitters.some((oEmitter) => strandNumber(oEmitter.strand, iCount) !== null && strandNumber(oEmitter.strand, iCount) !== oRoom.strand);
	if (iBefore === iRoom && oRoom.strand === iDestination && !bSplit) return false;
	oRoom.strand = iDestination;
	for (const oEmitter of oRoom.emitters) oEmitter.strand = null;
	if (iBefore === iRoom) return true;
	const oBefore = iBefore === null ? null : oCircuit.rooms[iBefore];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oBefore === null ? oCircuit.rooms.length : oCircuit.rooms.indexOf(oBefore);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     reorderStrandRoom
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Move a room one position in its strand without changing any
//               emitter assignments (also safe for rooms split across strands).
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function reorderStrandRoom(oCircuit, iStrand, iRoom, iDirection)
{
	if (!oCircuit || strandCount(oCircuit.strand_count) === null || ![-1, 1].includes(iDirection)) return false;
	const aGroups = groupStrands(oCircuit).find((oStrand) => oStrand.number === iStrand)?.rooms;
	const iPosition = aGroups?.findIndex((oGroup) => oGroup.index === iRoom) ?? -1;
	if (iPosition < 0 || !aGroups[iPosition + iDirection]) return false;
	const iOther = aGroups[iPosition + iDirection].index;
	const iCount = strandCount(oCircuit.strand_count);
	oCircuit.rooms.forEach((oEntry, iIndex) => { oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1); });
	const oRoom = oCircuit.rooms[iRoom];
	const oOther = oCircuit.rooms[iOther];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oCircuit.rooms.indexOf(oOther) + (iDirection > 0 ? 1 : 0);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}

// --- src/configuration/normalize.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeConfig
// Date:         2026-12-23
// Return Value: object
// Comments:     Merge defaults without mutating incoming Lovelace configuration.
//               Preserve empty lists intentionally and reject oversized layouts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function normalizeConfig(oInput = {})
{
	const oDefaults = createDefaultConfig();
	const oConfig = {
		...oDefaults, ...oInput,
		entities: { ...oDefaults.entities, ...oInput.entities },
		states: { ...oDefaults.states, ...oInput.states },
	};
	normalizeAppearance(oConfig);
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
		throw new Error(`Maximal ${MAX_CIRCUITS} Heizkreise in dieser Alpha-Version.`);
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

// --- src/process-data/entities.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getEntity
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Read local HA state only; no service or network calls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function getEntity(oHass, sEntity)
{
	if (!sEntity || typeof sEntity !== 'string')
	{
		return null;
	}
	const oEntity = oHass?.states?.[sEntity];
	return oEntity && !['unknown', 'unavailable'].includes(String(oEntity.state).toLowerCase()) ? oEntity : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readMeasurement
// Date:         2026-12-23
// Return Value: object
// Comments:     Keep HA units; the fallback applies only to unitless entities.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readMeasurement(oHass, sEntity, sUnit = '')
{
	const oEntity = getEntity(oHass, sEntity);
	return {
		value: finiteNumber(oEntity?.state),
		unit: String(oEntity?.attributes?.unit_of_measurement ?? sUnit),
		entity: sEntity || '',
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parseBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Unknown is not OFF. Optional exact custom state mappings.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parseBinary(vState, sActive = '', sInactive = '')
{
	const sState = String(vState ?? '').trim().toLowerCase();
	if (['', 'unknown', 'unavailable'].includes(sState))
	{
		return null;
	}
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff)
	{
		return null;
	}
	if (sOn && sState === sOn) return true;
	if (sOff && sState === sOff) return false;
	if (!sOn && ['on', 'true', '1', 'ein', 'an', 'aktiv', 'in betrieb', 'running', 'active', 'heating'].includes(sState)) return true;
	if (!sOff && ['off', 'false', '0', 'aus', 'inaktiv', 'nicht in betrieb', 'außer betrieb', 'inactive', 'stopped', 'idle'].includes(sState)) return false;
	return null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Decode configured entity's current state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readBinary(oHass, sEntity, sActive = '', sInactive = '')
{
	return parseBinary(getEntity(oHass, sEntity)?.state, sActive, sInactive);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readHeatingEnabled
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Read heating permission, not the current hvac_action. Explicit
//               mappings take precedence; ambiguous auto mode stays unknown.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readHeatingEnabled(oHass, sEntity, sActive = '', sInactive = '')
{
	const oEntity = getEntity(oHass, sEntity);
	const sState = String(oEntity?.state ?? '').trim().toLowerCase();
	const bBinary = parseBinary(sState, sActive, sInactive);
	if (bBinary !== null || !String(sEntity).startsWith('climate.')) return bBinary;
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff) return null;
	// ViCare exposes auto/off as HVAC modes and the heating permission as
	// active_vicare_mode. Never use a stale attribute on an unavailable entity.
	if (!sOn && !sOff && ['auto', 'heat', 'heat_cool'].includes(sState))
	{
		const sViCareMode = String(oEntity?.attributes?.active_vicare_mode ?? '').trim().toLowerCase();
		if (sViCareMode === 'heating') return true;
		if (sViCareMode === 'standby') return false;
	}
	if (!sOn && ['heat', 'heat_cool'].includes(sState)) return true;
	if (!sOff && ['cool', 'dry', 'fan_only'].includes(sState)) return false;
	return null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowLitresPerHour
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Convert known volume-flow units; reject unsupported units.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function flowLitresPerHour(oMeasurement)
{
	if (oMeasurement?.value === null || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0)
	{
		return null;
	}
	const sUnit = String(oMeasurement.unit).toLowerCase().replace(/\s/g, '').replace(/³/g, '3').replace(/ℓ/g, 'l');
	const oFactors = { 'l/h': 1, 'l/min': 60, 'l/s': 3600, 'm3/h': 1000, 'm3/min': 60000, 'm3/s': 3600000, 'ml/s': 3.6 };
	return Object.hasOwn(oFactors, sUnit) ? oMeasurement.value * oFactors[sUnit] : null;
}

// --- src/process-data/energy-history.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Daily consumption history. HA's configured time zone determines calendar
// days; a wall-clock comparison is not a fixed 24-hour subtraction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyClock(iTime, oFormat)
{
	const oParts = Object.fromEntries(oFormat.formatToParts(iTime).filter(oPart => oPart.type !== 'literal').map(oPart => [oPart.type, Number(oPart.value)]));
	return Date.UTC(oParts.year, oParts.month - 1, oParts.day, oParts.hour, oParts.minute, oParts.second);
}

// Find exact local time, using the earlier occurrence in a repeated hour.
// A nonexistent clock time (spring transition) is deliberately unavailable.
function energyLocalTime(iWall, oFormat)
{
	const aOffsets = new Set([-36, -12, 0, 12, 36].map(iHour =>
	{
		const iProbe = iWall + iHour * 3600000;
		return energyClock(iProbe, oFormat) - iProbe;
	}));
	const aMatches = [...aOffsets].map(iOffset => iWall - iOffset).filter(iTime => energyClock(iTime, oFormat) === iWall);
	return aMatches.length ? Math.min(...aMatches) : null;
}

function energyDay(iNow, sZone)
{
	try
	{
		const oFormat = new Intl.DateTimeFormat('en-GB', { timeZone: sZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
		const iWall = energyClock(iNow, oFormat);
		const iMidnight = Math.floor(iWall / 86400000) * 86400000;
		const iToday = energyLocalTime(iMidnight, oFormat);
		const iYesterday = energyLocalTime(iMidnight - 86400000, oFormat);
		if (iToday === null || iYesterday === null) return null;
		const iCutoff = energyLocalTime(iWall - 86400000, oFormat);
		const sTime = new Date(iWall).toISOString().slice(11, 16);
		return { today: iToday, yesterday: iYesterday, cutoff: iCutoff, time: sTime };
	}
	catch (oError)
	{
		return null;
	}
}

function energyHistoryPath(aEntities, oDay)
{
	// Include a small interval before midnight so a synthetic opening state
	// from the preceding day cannot masquerade as a recorded daily value.
	const sStart = new Date(oDay.yesterday - 1000).toISOString();
	const sEnd = new Date(oDay.today).toISOString();
	return `history/period/${encodeURIComponent(sStart)}?filter_entity_id=${encodeURIComponent(aEntities.join(','))}&end_time=${encodeURIComponent(sEnd)}`;
}

function parseEnergyHistory(vHistory, aEntities, oDay)
{
	if (!Array.isArray(vHistory) || vHistory.some(vRow => !Array.isArray(vRow))) throw new Error('Ungültiger HA-Verlauf');
	const oHistory = new Map(aEntities.map(sId => [sId, []]));
	for (const aRows of vHistory)
	{
		for (const oRow of aRows)
		{
			if (!oHistory.has(oRow?.entity_id)) continue;
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime < oDay.yesterday || iTime >= oDay.today) continue;
			oHistory.get(oRow.entity_id).push({ time: iTime, value: finiteNumber(oRow.state), unit: String(oRow.attributes?.unit_of_measurement ?? '') });
		}
	}
	for (const aRows of oHistory.values()) aRows.sort((oA, oB) => oA.time - oB.time);
	return oHistory;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyDeltaDigits / roundEnergy
// Comments:     Keep small electricity differences visible; round signed
//               values symmetrically and suppress negative zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyDeltaDigits(sUnit)
{
	return String(sUnit).trim().toLowerCase() === 'kwh' ? 3 : 2;
}

function roundEnergy(dValue, iDigits)
{
	const iScale = 10 ** iDigits;
	const dRounded = Math.round(Math.abs(dValue) * iScale) / iScale;
	return dRounded === 0 ? 0 : Math.sign(dValue) * dRounded;
}

function compareEnergy(oMeasurement, oState, aHistory, oDay)
{
	if (!oDay || oDay.cutoff === null || !Array.isArray(aHistory) || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0 || !oMeasurement.unit) return null;
	const iCurrent = Date.parse(oState?.last_updated || oState?.last_changed);
	if (!Number.isFinite(iCurrent) || iCurrent < oDay.today) return null;
	const oPrevious = aHistory.findLast(oRow => oRow.time <= oDay.cutoff);
	if (!oPrevious || !Number.isFinite(oPrevious.value) || oPrevious.value < 0 || oPrevious.unit !== oMeasurement.unit) return null;
	const dDelta = oMeasurement.value - oPrevious.value;
	if (!Number.isFinite(dDelta)) return null;
	const dRounded = roundEnergy(dDelta, energyDeltaDigits(oMeasurement.unit));
	const dPercent = oPrevious.value === 0 ? null : dDelta / oPrevious.value * 100;
	return { previous: oPrevious.value, delta: dRounded, percent: Number.isFinite(dPercent) ? roundEnergy(dPercent, 1) : null, unit: oMeasurement.unit, time: oDay.time, sample: oPrevious.time };
}

function energyComparisonLabel(oComparison)
{
	if (!oComparison) return { text: 'Vortag: —', kind: 'neutral', title: 'Kein gültiger Vergleichswert zur gleichen Uhrzeit am Vortag verfügbar.' };
	const fnSigned = (dValue, iDigits) => `${dValue > 0 ? '+' : dValue < 0 ? '−' : ''}${new Intl.NumberFormat('de-DE', { maximumFractionDigits: iDigits }).format(Math.abs(dValue))}`;
	const iDigits = energyDeltaDigits(oComparison.unit);
	const sDelta = `${fnSigned(oComparison.delta, iDigits)} ${oComparison.unit}`;
	const sPercent = oComparison.percent === null ? '— %' : `${fnSigned(oComparison.percent, 1)} %`;
	return { text: `${sDelta} (${sPercent})`, kind: (oComparison.delta || oComparison.percent) > 0 ? 'more' : (oComparison.delta || oComparison.percent) < 0 ? 'less' : 'neutral', title: `Gestern bis ${oComparison.time} Uhr: ${formatValue({ value: oComparison.previous, unit: oComparison.unit }, iDigits)} · Heute minus gestern: ${sDelta} (${sPercent})${oComparison.percent === null ? ' · Prozent bei Referenzwert 0 nicht definiert' : ''}` };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight request per card, both sensors batched. Daily snapshots are
// refreshed hourly (retry failures/empty history after five minutes), while
// the comparison is evaluated locally every minute. No service writes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class EnergyHistory
{
	constructor(fnChanged, fnNow = Date.now)
	{
		this._fnChanged = fnChanged;
		this._fnNow = fnNow;
		this.clear();
	}

	clear()
	{
		this._sKey = '';
		this._oHistory = null;
		this._oRequest = null;
		this._iRetry = 0;
		this._sDayKey = '';
		this._oDay = null;
	}

	update(oConfig, oHass, bEnabled)
	{
		if (!bEnabled || !oConfig.show_energy_comparison || typeof oHass?.callApi !== 'function')
		{
			this.clear();
			return null;
		}
		const aEntities = [...new Set([oConfig.entities.gas_today, oConfig.entities.electricity_today].filter(sId => typeof sId === 'string' && sId.includes('.')))].sort();
		const sZone = oHass.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
		const iNow = this._fnNow();
		const iMinute = Math.floor(iNow / 60000) * 60000;
		const sDayKey = `${sZone}:${iMinute}`;
		if (this._sDayKey !== sDayKey)
		{
			this._oDay = energyDay(iMinute, sZone);
			this._sDayKey = sDayKey;
		}
		const oDay = this._oDay;
		if (!aEntities.length || !oDay)
		{
			this.clear();
			return null;
		}
		const sKey = JSON.stringify([sZone, oDay.yesterday, aEntities]);
		if (sKey !== this._sKey)
		{
			this.clear();
			this._sKey = sKey;
			this._sDayKey = sDayKey;
			this._oDay = oDay;
		}
		if (!this._oRequest && iNow >= this._iRetry)
		{
			const oRequest = {};
			this._oRequest = oRequest;
			// Store the token before starting the async call, including sync errors.
			Promise.resolve().then(() => this._oRequest === oRequest ? oHass.callApi('GET', energyHistoryPath(aEntities, oDay)) : null).then(vResult =>
			{
				if (this._oRequest !== oRequest) return;
				this._oHistory = parseEnergyHistory(vResult, aEntities, oDay);
				this._iRetry = this._fnNow() + ([...this._oHistory.values()].some(aRows => !aRows.length) ? 300000 : 3600000);
			}).catch(() =>
			{
				if (this._oRequest !== oRequest) return;
				this._oHistory = null;
				this._iRetry = this._fnNow() + 300000;
			}).finally(() =>
			{
				if (this._oRequest !== oRequest) return;
				this._oRequest = null;
				this._fnChanged();
			});
		}
		return { day: oDay, history: this._oHistory };
	}
}

// --- src/process-data/thermostat.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readThermostat
// Date:         2026-12-23
// Return Value: object
// Comments:     A heating request is not a measured valve position or flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readThermostat(oHass, sEntity)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes ?? {};
	const dActual = finiteNumber(oAttributes.current_temperature);
	const dTarget = finiteNumber(oAttributes.temperature);
	const sMode = String(oEntity?.state ?? '').toLowerCase();
	const sAction = String(oAttributes.hvac_action ?? '').toLowerCase();
	const sUnit = String(oAttributes.temperature_unit || oHass?.config?.unit_system?.temperature || '°C');
	let sStatus = 'Unbekannt';
	let sKind = 'unknown';
	if (sMode === 'off' || sAction === 'off' || sAction === 'idle' || sMode === 'cool')
	{
		sStatus = 'Keine Anforderung';
		sKind = 'off';
	}
	else if (sAction === 'heating')
	{
		sStatus = 'Heizanforderung';
		sKind = 'request';
	}
	else if (['', 'unknown', 'unavailable'].includes(sAction) && ['heat', 'auto'].includes(sMode) && dActual !== null && dTarget !== null)
	{
		const dDeadband = sUnit.includes('F') ? REQUEST_DEADBAND * 1.8 : REQUEST_DEADBAND;
		const bDemand = dTarget - dActual >= dDeadband;
		sStatus = bDemand ? 'Bedarf (geschätzt)' : 'Kein Bedarf (geschätzt)';
		sKind = bDemand ? 'estimate' : 'off';
	}
	return { actual: { value: dActual, unit: sUnit, entity: sEntity }, target: { value: dTarget, unit: sUnit, entity: sEntity }, status: sStatus, kind: sKind, entity: sEntity };
}

// --- src/controls/parameters.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readParameter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read a configured scalar setting. Allow only explicit HA numeric
//               services with valid, entity-provided bounds and step metadata.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readParameter(oHass, sEntity, sUnit = '', sKind = 'number', bEnabled = false)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes || {};
	const sDomain = String(sEntity || '').split('.')[0];
	const bTemperature = (sKind === 'room' && sDomain === 'climate') || (sKind === 'storage' && sDomain === 'water_heater');
	const dValue = finiteNumber(bTemperature ? oAttributes.temperature : oEntity?.state);
	const oResult = { entity: sEntity || '', value: dValue, unit: String(oAttributes.unit_of_measurement ?? sUnit), write: null };
	if (!bEnabled || !oEntity || dValue === null || typeof oHass?.callService !== 'function') return oResult;
	const bNumber = ['number', 'input_number'].includes(sDomain);
	// Never change HVAC mode or attempt to edit a dual setpoint climate entity.
	if (!bNumber && (!bTemperature || !(Number(oAttributes.supported_features) & 1) || oEntity.state === 'heat_cool')) return oResult;
	const sService = bNumber ? 'set_value' : 'set_temperature';
	if (!oHass.services?.[sDomain]?.[sService]) return oResult;
	const dMin = finiteNumber(bNumber ? oAttributes.min : oAttributes.min_temp);
	const dMax = finiteNumber(bNumber ? oAttributes.max : oAttributes.max_temp);
	const dStep = finiteNumber(bNumber ? oAttributes.step : oAttributes.target_temp_step);
	if ([dMin, dMax, dStep].some((dNumber) => dNumber === null) || dStep <= 0 || dMin >= dMax || dValue < dMin || dValue > dMax) return oResult;
	oResult.write = { domain: sDomain, service: sService, field: bNumber ? 'value' : 'temperature', min: dMin, max: dMax, step: dStep };
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterChange
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Advance one supported step relative to the minimum. Reject
//               out-of-bounds requests rather than sending invalid values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parameterChange(oParameter, iDirection)
{
	const oWrite = oParameter?.write;
	if (!oWrite || oParameter.pending || ![-1, 1].includes(iDirection) || !Number.isFinite(oParameter.value)) return null;
	const dIndex = (oParameter.value - oWrite.min) / oWrite.step;
	const iNext = iDirection > 0 ? Math.floor(dIndex + 1e-8) + 1 : Math.ceil(dIndex - 1e-8) - 1;
	const dValue = Number((oWrite.min + iNext * oWrite.step).toFixed(10));
	if (dValue < oWrite.min || dValue > oWrite.max || dValue === oParameter.value) return null;
	return { domain: oWrite.domain, service: oWrite.service, data: { entity_id: oParameter.entity, [oWrite.field]: dValue }, value: dValue };
}

// --- src/process-data/model.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read climate or legacy floor switch; an optional real output
//               takes priority over an inferred heating request.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function deriveEmitter(oEmitter, oHass)
{
	const bClimate = oEmitter.type === 'radiator' || String(oEmitter.entity).startsWith('climate.');
	const oThermostat = bClimate ? readThermostat(oHass, oEmitter.entity) : {};
	const sSwitch = oEmitter.type === 'floor' ? (oEmitter.switch_entity || (!bClimate ? oEmitter.entity : '')) : '';
	// A physical emitter is independent of its optional electronic monitoring.
	if (!(typeof oEmitter.entity === 'string' && oEmitter.entity.trim()) && !(typeof sSwitch === 'string' && sSwitch.trim()))
	{
		return { ...oEmitter, kind: 'unmonitored', status: 'Nicht überwacht' };
	}
	const bSwitch = readBinary(oHass, sSwitch, oEmitter.active_value, oEmitter.inactive_value);
	const oResult = { ...oEmitter, kind: 'unknown', status: 'Unbekannt', ...oThermostat };
	if (bSwitch !== null)
	{
		oResult.kind = bSwitch ? 'request' : 'off';
		oResult.status = bSwitch ? 'Schaltausgang EIN' : 'Schaltausgang AUS';
	}
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     selectRoomMeasurement
// Date:         2026-12-23
// Return Value: object|undefined
// Comments:     Prefer a valid radiator reading independently of array order.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function selectRoomMeasurement(aEmitters, sKey)
{
	const fnValid = (oEmitter) => Number.isFinite(oEmitter[sKey]?.value);
	return (aEmitters.find((oEmitter) => oEmitter.type === 'radiator' && fnValid(oEmitter)) || aEmitters.find(fnValid))?.[sKey];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readPlantAvailability
// Date:         2026-12-23
// Return Value: object
// Comments:     Report unavailable configured plant data, independently of
//               room thermostats. Unconfigured optional inputs are not faults.
//               HA availability is not proof of a communication diagnosis.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readPlantAvailability(oConfig, oHass)
{
	const oLabels = {
		heating_enabled: 'Raumheizung', burner: 'Brenner', burner_modulation: 'Brennermodulation',
		pump: 'Pumpe', pump_modulation: 'Pumpenmodulation', flow: 'Volumenstrom',
		supply: 'Vorlauf', return: 'Rücklauf', pressure: 'Anlagendruck',
		outdoor: 'Außentemperatur', gas_today: 'Gasverbrauch', electricity_today: 'Stromverbrauch',
	};
	if (oConfig.show_storage) Object.assign(oLabels, { charge: 'Speicherladung', storage_temperature: 'Speichertemperatur', storage_target: 'Speicher-Sollwert' });
	const aConfigured = Object.entries(oLabels).filter(([sKey]) => oConfig.entities[sKey]);
	const aMissing = aConfigured.filter(([sKey]) => !getEntity(oHass, oConfig.entities[sKey])).map(([, sLabel]) => sLabel);
	const sState = !aConfigured.length ? 'unconfigured' : !aMissing.length ? 'ok' : aMissing.length === aConfigured.length ? 'unavailable' : 'partial';
	return { state: sState, missing: aMissing };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveProcessData
// Date:         2026-12-23
// Return Value: object
// Comments:     Independent burner, pump and hydraulic states. The route is a
//               model of a changeover system, not a measured branch flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function deriveProcessData(oConfig, oHass)
{
	const oE = oConfig.entities;
	const oS = oConfig.states;
	const sTemperatureUnit = oHass?.config?.unit_system?.temperature || '°C';
	const fnMeasure = (sKey, sUnit = '') => readMeasurement(oHass, oE[sKey], sUnit);
	const fnSwitch = (sKey) => readBinary(oHass, oE[sKey], oS[`${sKey}_active`], oS[`${sKey}_inactive`]);
	const bBurner = fnSwitch('burner');
	const bPump = fnSwitch('pump');
	const bCharge = oConfig.show_storage ? fnSwitch('charge') : false;
	const oFlow = fnMeasure('flow', 'l/h');
	const dFlow = flowLitresPerHour(oFlow);
	const bFlow = dFlow === null ? null : dFlow > FLOW_THRESHOLD;
	const sRoute = bCharge === true ? 'storage' : bCharge === false ? 'heating' : 'unknown';
	let sStatus = 'Betriebszustand unbekannt';
	if (bCharge === true) sStatus = bFlow === false ? 'WW-Ladung · kein Durchfluss' : 'Warmwasserladung';
	else if (bCharge === null && bFlow === true) sStatus = 'Durchfluss · Ziel unbekannt';
	else if (bFlow === true && bCharge === false) sStatus = 'Heizkreislauf aktiv';
	else if (bFlow === false) sStatus = 'Kein gemessener Durchfluss';
	else if (bPump === true) sStatus = 'Pumpe läuft · Durchfluss unbekannt';
	else if (bPump === false && bBurner === false) sStatus = 'Aggregate aus · Durchfluss unbekannt';
	const aCircuits = oConfig.circuits.map((oCircuit) =>
	{
		const oCircuitFlow = readMeasurement(oHass, oCircuit.flow_entity, 'l/h');
		const dCircuitFlow = flowLitresPerHour(oCircuitFlow);
		return {
			name: oCircuit.name,
			strand_count: oCircuit.strand_count,
			strand_names: oCircuit.strand_names,
			parameters: {
				room: readParameter(oHass, oCircuit.room_target_entity, sTemperatureUnit, 'room', oConfig.allow_controls),
				level: readParameter(oHass, oCircuit.level_entity, 'K', 'number', oConfig.allow_controls),
				slope: readParameter(oHass, oCircuit.slope_entity, '', 'number', oConfig.allow_controls),
			},
			pump: readBinary(oHass, oCircuit.pump_entity, oCircuit.pump_active_value, oCircuit.pump_inactive_value),
			pumpEntity: oCircuit.pump_entity,
			flow: oCircuitFlow,
			flowLph: dCircuitFlow,
			supply: readMeasurement(oHass, oCircuit.supply_entity, sTemperatureUnit),
			return: readMeasurement(oHass, oCircuit.return_entity, sTemperatureUnit),
			rooms: oCircuit.rooms.map((oRoom) =>
			{
				const aEmitters = oRoom.emitters.map((oEmitter) => deriveEmitter(oEmitter, oHass));
				const oActualThermostat = selectRoomMeasurement(aEmitters, 'actual');
				const oTargetThermostat = selectRoomMeasurement(aEmitters, 'target');
				return {
					name: oRoom.name,
					strand: oRoom.strand,
					actual: oRoom.temperature_entity ? readMeasurement(oHass, oRoom.temperature_entity, sTemperatureUnit) : oActualThermostat,
					target: oRoom.target_entity ? readMeasurement(oHass, oRoom.target_entity, sTemperatureUnit) : oTargetThermostat,
					emitters: aEmitters,
				};
			}),
		};
	});
	return {
		plantAvailability: readPlantAvailability(oConfig, oHass),
		heatingEnabled: readHeatingEnabled(oHass, oE.heating_enabled, oS.heating_enabled_active, oS.heating_enabled_inactive), burner: bBurner, pump: bPump, charge: bCharge, route: sRoute, flowing: bFlow, flowLph: dFlow, status: sStatus,
		burnerModulation: fnMeasure('burner_modulation', '%'), pumpModulation: fnMeasure('pump_modulation', '%'),
		flow: oFlow, supply: fnMeasure('supply', sTemperatureUnit), return: fnMeasure('return', sTemperatureUnit),
		pressure: fnMeasure('pressure', 'bar'), outdoor: fnMeasure('outdoor', sTemperatureUnit),
		storageTemperature: fnMeasure('storage_temperature', sTemperatureUnit), storageTarget: readParameter(oHass, oE.storage_target, sTemperatureUnit, 'storage', oConfig.allow_controls),
		gas: fnMeasure('gas_today'), electricity: fnMeasure('electricity_today'), circuits: aCircuits,
	};
}

// --- src/advisor/history.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Advisor: bounded, read-only Recorder access using the logged-in
// HA session. Discover relevant live entities, without guessing their roles.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const ADVISOR_DAY = 86400000;
const ADVISOR_LIMIT = 300;
const iAdvisorRowsLimit = 350000;

function advisorDiscoveryRole(sId, oState)
{
	const oAttr = oState?.attributes || {};
	const sClass = String(oAttr.device_class || '').toLowerCase();
	const sLabel = `${sId} ${oAttr.friendly_name || ''}`.toLowerCase();
	const sDomain = sId.split('.')[0];
	if (sDomain === 'binary_sensor' && (sClass === 'window' || /fenster|window/.test(sLabel))) return 'window';
	if (sDomain === 'sensor' && (sClass === 'irradiance' || /solarstrahlung|sonneneinstrahlung|irradiance/.test(sLabel))) return 'solar';
	if (sDomain === 'sensor' && sClass === 'humidity') return 'humidity';
	if (sDomain === 'sensor' && sClass === 'temperature') return 'temperature';
	if (sDomain === 'climate') return 'climate';
	if (['sensor', 'binary_sensor', 'number', 'input_number', 'switch', 'water_heater'].includes(sDomain) && /heiz|heating|vitodens|vicare|viessmann|boiler|brenner|burner|radiator|thermostat|vorlauf|rücklauf|ruecklauf|warmwasser|hot.?water|dhw|hydraul|volumenstrom|circulation|pumpen|heizkurve|heating.?curve|gasverbrauch|gas_consumption/.test(sLabel)) return 'context';
	return '';
}

function advisorInventory(oConfig, oHass)
{
	const oStates = oHass?.states || {};
	const oEntries = new Map();
	const fnAdd = (sId, sRole, bConfigured) =>
	{
		if (typeof sId !== 'string' || !/^[a-z_]+\.[a-z0-9_]+$/.test(sId)) return;
		if (!oEntries.has(sId)) oEntries.set(sId, { id: sId, name: String(oStates[sId]?.attributes?.friendly_name || sId), roles: [], configured: bConfigured });
		const oEntry = oEntries.get(sId);
		if (!oEntry.roles.includes(sRole)) oEntry.roles.push(sRole);
	};
	for (const [sKey, sId] of Object.entries(oConfig.entities || {})) fnAdd(sId, sKey, true);
	for (const oCircuit of oConfig.circuits || [])
	{
		for (const sKey of ['pump_entity', 'flow_entity', 'supply_entity', 'return_entity', 'room_target_entity', 'level_entity', 'slope_entity']) fnAdd(oCircuit[sKey], sKey, true);
		for (const oRoom of oCircuit.rooms || [])
		{
			fnAdd(oRoom.temperature_entity, 'room_temperature', true);
			fnAdd(oRoom.target_entity, 'room_target', true);
			for (const oEmitter of oRoom.emitters || [])
			{
				fnAdd(oEmitter.entity, 'emitter', true);
				fnAdd(oEmitter.switch_entity, 'output', true);
			}
		}
	}
	for (const sId of String(oConfig.advisor_extra_entities || '').split(/[\s,;]+/)) fnAdd(sId, 'manual_context', true);
	if (oConfig.advisor_discovery !== false)
	{
		for (const [sId, oState] of Object.entries(oStates).sort(([sA], [sB]) => sA.localeCompare(sB)))
		{
			const sRole = advisorDiscoveryRole(sId, oState);
			if (sRole) fnAdd(sId, sRole, false);
		}
	}
	const aAll = [...oEntries.values()];
	// Prioritize explicitly assigned entities and context needed by the engine.
	const fnPriority = oEntry => oEntry.configured ? 0 : oEntry.roles.some(sRole => ['window','solar'].includes(sRole)) ? 1 : 2;
	aAll.sort((oA, oB) => fnPriority(oA) - fnPriority(oB));
	return { entries: aAll.slice(0, ADVISOR_LIMIT), omitted: Math.max(0, aAll.length - ADVISOR_LIMIT), criticalOmitted: aAll.slice(ADVISOR_LIMIT).filter(o => fnPriority(o) < 2).length }; 
}

function advisorHistoryPath(aIds, iStart, iEnd)
{
	// Do not request minimal_response or no_attributes: climate actual/target
	// temperatures and HVAC mode are historical attributes, not current values.
	return `history/period/${encodeURIComponent(new Date(iStart).toISOString())}?filter_entity_id=${encodeURIComponent(aIds.join(','))}&end_time=${encodeURIComponent(new Date(iEnd).toISOString())}`;
}

function advisorAppendHistory(oMap, vRows, aIds, iStart, iEnd)
{
	if (!Array.isArray(vRows) || vRows.some(vRow => !Array.isArray(vRow))) throw new Error('Ungültige History-Antwort');
	const oAllowed = new Set(aIds);
	let iCount = 0;
	// Each independently fetched window needs its own opening state. Missing
	// windows must not inherit values from older recorder chunks.
	for (const sId of aIds) oMap.get(sId).push({ time: iStart, state: 'unknown', unit: '', synthetic: true });
	for (const aRows of vRows)
	{
		for (const oRow of aRows)
		{
			if (!oAllowed.has(oRow?.entity_id)) continue;
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime >= iEnd) continue;
			const oAttrs = oRow.attributes || {};
			// Store only the analysis attributes, never arbitrary HA metadata.
			const oPoint = { time: Math.max(iTime, iStart), state: String(oRow.state ?? ''), unit: String(oAttrs.unit_of_measurement ?? ''), actual: finiteNumber(oAttrs.current_temperature), target: finiteNumber(oAttrs.temperature), action: String(oAttrs.hvac_action ?? ''), tempUnit: String(oAttrs.temperature_unit ?? ''), vicareMode: String(oAttrs.active_vicare_mode ?? '') };
			oMap.get(oRow.entity_id).push(oPoint);
			iCount++;
		}
	}
	return iCount;
}

// Return the last recorded state at or before the timestamp; unknown states
// remain unknown. Recorder histories are change-driven, not sample-driven.
function advisorAt(aPoints, iTime)
{
	let iLow = 0, iHigh = aPoints?.length || 0;
	while (iLow < iHigh)
	{
		const iMid = (iLow + iHigh) >>> 1;
		if (aPoints[iMid].time <= iTime) iLow = iMid + 1;
		else iHigh = iMid;
	}
	return iLow ? aPoints[iLow - 1] : null;
}

function advisorValid(oPoint)
{
	return !!oPoint && !['', 'unknown', 'unavailable'].includes(oPoint.state.toLowerCase());
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight analysis per card. Batches of 20 IDs and one day. Explicit
// requests only, 15-minute memory cache, cancelled on close/config change.
// Limits fail closed: never recommend settings from a truncated load.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class AdvisorHistory
{
	constructor(fnChanged, fnNow = Date.now)
	{
		this._fnChanged = fnChanged;
		this._fnNow = fnNow;
		this.clear();
	}

	clear()
	{
		this._oToken = null;
		this.result = null;
		this.status = 'idle';
		this.progress = '';
		this.error = '';
		this._sKey = '';
		this._iLoaded = 0;
	}

	cancel()
	{
		if (this.status === 'loading') this.clear();
	}

	async _fetch(oHass, sPath)
	{
		let iTimer;
		try
		{
			return await Promise.race([Promise.resolve().then(() => oHass.callApi('GET', sPath)), new Promise((_, fnReject) => { iTimer = setTimeout(() => fnReject(new Error('History timeout')), 45000); })]);
		}
		finally { clearTimeout(iTimer); }
	}

	async load(oConfig, oHass, iDays)
	{
		if (this.status === 'loading') return;
		const oInventory = advisorInventory(oConfig, oHass);
		const aIds = oInventory.entries.map(oEntry => oEntry.id);
		const sKey = JSON.stringify([iDays, oConfig, aIds]);
		const iNow = this._fnNow();
		if (this.result && this._sKey === sKey && iNow - this._iLoaded < 900000)
		{
			this._fnChanged();
			return;
		}
		this.clear();
		if (![1, 7, 30].includes(iDays) || typeof oHass?.callApi !== 'function' || !aIds.length)
		{
			this.status = 'error';
			this.error = 'Keine zugeordneten Datenquellen oder kein HA-History-Zugriff verfügbar.';
			this._fnChanged();
			return;
		}
		const oToken = {};
		this._oToken = oToken;
		this.status = 'loading';
		const iEnd = iNow;
		const iStart = iEnd - iDays * ADVISOR_DAY;
		const oMap = new Map(aIds.map(sId => [sId, []]));
		const iTotal = iDays * (Math.ceil(oInventory.entries.filter(o => o.configured || o.roles.some(s => ['window','solar'].includes(s))).length / 20) + Math.ceil(oInventory.entries.filter(o => !o.configured && !o.roles.some(s => ['window','solar'].includes(s))).length / 20));
		let iDone = 0, iRows = 0;
		this.progress = `0 / ${iTotal}`;
		this._fnChanged();
		try
		{
			// Complete all essential signals before fetching optional context. If a
			// context-only batch hits the budget or is unavailable, discard that
			// entire batch (all days); never discard essential data silently.
			const fnCore = o => o.configured || o.roles.some(s => ['window','solar'].includes(s));
			const aCore = oInventory.entries.filter(fnCore).map(o => o.id);
			const aExtra = oInventory.entries.filter(o => !fnCore(o)).map(o => o.id);
			const aBatches = [];
			for (const [aGroup,bCore] of [[aCore,true],[aExtra,false]])
				for (let i = 0; i < aGroup.length; i += 20) aBatches.push({ ids: aGroup.slice(i,i+20), core:bCore });
			const iPackages = aBatches.length * iDays;
			let bSkipContext = false;
			for (const oBatch of aBatches)
			{
				if (this._oToken !== oToken) return;
				let iBatchRows = 0;
				try
				{
					if (bSkipContext && !oBatch.core) throw new Error('Context limit');
					for (let iFrom = iStart; iFrom < iEnd; iFrom += ADVISOR_DAY)
					{
						if (this._oToken !== oToken) return;
						const iTo = Math.min(iFrom + ADVISOR_DAY, iEnd);
						const vResult = await this._fetch(oHass, advisorHistoryPath(oBatch.ids, iFrom, iTo));
						if (this._oToken !== oToken) return;
						iBatchRows += advisorAppendHistory(oMap, vResult, oBatch.ids, iFrom, iTo);
						if (iRows + iBatchRows > iAdvisorRowsLimit) throw new Error('Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.');
						this.progress = `${++iDone} / ${iPackages}`;
						this._fnChanged();
					}
					iRows += iBatchRows;
				}
				catch (oError)
				{
					if (this._oToken !== oToken) return;
					if (oBatch.core) throw oError;
					bSkipContext = true;
					for (const sId of oBatch.ids) oMap.delete(sId);
					oInventory.omitted += oBatch.ids.length;
				}
			}
			oInventory.entries = oInventory.entries.filter(o => oMap.has(o.id));
			for (const [sId, aPoints] of oMap)
			{
				aPoints.sort((oA, oB) => oA.time - oB.time);
				// The actual opening state supersedes the same-time missing marker.
				oMap.set(sId, aPoints.filter((oPoint, iIndex) => aPoints[iIndex + 1]?.time !== oPoint.time));
			}
			this.result = { start: iStart, end: iEnd, inventory: oInventory, history: oMap, rows: iRows };
			this._sKey = sKey;
			this._iLoaded = this._fnNow();
			this.status = 'ready';
		}
		catch (oError)
		{
			if (this._oToken !== oToken) return;
			this.status = 'error';
			this.error = oError?.message === 'Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.' ? oError.message : 'HA-Historie konnte nicht vollständig gelesen werden. Zugriff, Recorder und Zeitraum prüfen.';
		}
		finally
		{
			if (this._oToken === oToken)
			{
				this._oToken = null;
				this._fnChanged();
			}
		}
	}
}

// --- src/advisor/analysis.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Advisor: deterministic, conservative analysis of historical states.
// A 15-minute grid prevents frequent sensor updates from weighting the result.
// Missing data are never interpreted as zero or as inactive heating.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const iAdvisorStep = 900000;
const fnAdvisorMean = a => a.length ? a.reduce((dSum, dValue) => dSum + dValue, 0) / a.length : null;
const fnAdvisorRound = (d, i = 1) => Number.isFinite(d) ? Number(d.toFixed(i)) : null;
const fnAdvisorNum = o => advisorValid(o) ? finiteNumber(o.state) : null;
const fnAdvisorTemp = (o, sField, sDefault) =>
{
	if (!advisorValid(o)) return null;
	const d = sField ? o[sField] : finiteNumber(o.state);
	const sUnit = (sField ? o.tempUnit : o.unit) || sDefault;
	if (!Number.isFinite(d)) return null;
	const dC = ['°F', 'F'].includes(sUnit) ? (d - 32) / 1.8 : ['°C', 'C'].includes(sUnit) ? d : null;
	return dC !== null && dC >= -60 && dC <= 120 ? dC : null;
};

function advisorRoomSource(oRoom, sKind)
{
	const sExplicit = sKind === 'actual' ? oRoom.temperature_entity : oRoom.target_entity;
	if (sExplicit) return { id: sExplicit, field: sKind === 'target' && sExplicit.startsWith('climate.') ? 'target' : sKind === 'actual' && sExplicit.startsWith('climate.') ? 'actual' : '' };
	const aClimate = (oRoom.emitters || []).filter(o => o.entity?.startsWith('climate.'));
	const oClimate = aClimate.find(o => o.type === 'radiator') || aClimate[0];
	return oClimate ? { id: oClimate.entity, field: sKind } : null;
}

function advisorStable(aValues)
{
	return aValues.length > 0 && aValues.every(d => Number.isFinite(d) && Math.abs(d - aValues[0]) < 1e-6);
}

// Require a constant value throughout a historical interval, not merely
// equal endpoints (a schedule may have changed and returned in between).
function advisorConstant(oResult, sId, iFrom, iTo, fnValue, dExpected)
{
	const aPoints = oResult.history.get(sId) || [];
	const oOpening = advisorAt(aPoints, iFrom);
	if (!Number.isFinite(dExpected) || !Number.isFinite(fnValue(oOpening)) || Math.abs(fnValue(oOpening) - dExpected) > 1e-6) return false;
	let iLow = 0, iHigh = aPoints.length;
	while (iLow < iHigh)
	{
		const iMid = (iLow + iHigh) >>> 1;
		if (aPoints[iMid].time <= iFrom) iLow = iMid + 1; else iHigh = iMid;
	}
	for (let i = iLow; i < aPoints.length && aPoints[i].time <= iTo; i++)
	{
		const dValue = fnValue(aPoints[i]);
		if (!Number.isFinite(dValue) || Math.abs(dValue - dExpected) > 1e-6) return false;
	}
	return true;
}

// A candidate value is exactly one supported device step, never an arbitrary
// value. No writes, even when the existing card allows setpoint controls.
function advisorLevelCandidate(oHass, sId, dHistoric)
{
	const o = oHass?.states?.[sId];
	if (!o || !Number.isFinite(dHistoric) || Math.abs((finiteNumber(o.state) ?? Infinity) - dHistoric) > 1e-6) return null;
	const a = o.attributes || {};
	const dMin = finiteNumber(a.min), dMax = finiteNumber(a.max), dStep = finiteNumber(a.step);
	if (![dMin, dMax, dStep].every(Number.isFinite) || dStep <= 0 || dStep > 1 || dMin >= dMax || dHistoric > dMax || dHistoric < dMin) return null;
	if (!['K', '°C', ''].includes(String(a.unit_of_measurement ?? ''))) return null;
	const dNext = Number((dMin + (Math.ceil((dHistoric - dMin) / dStep - 1e-8) - 1) * dStep).toFixed(8));
	return dNext >= dMin && dNext < dHistoric ? dNext : null;
}

function advisorBinaryAt(oPoint, oConfig, sKey)
{
	if (!advisorValid(oPoint)) return null;
	const oS = oConfig.states || {};
	const b = parseBinary(oPoint.state, oS[`${sKey}_active`], oS[`${sKey}_inactive`]);
	if (b !== null || sKey !== 'heating_enabled' || oS.heating_enabled_active || oS.heating_enabled_inactive) return b;
	if (oPoint.vicareMode === 'heating' || oPoint.state === 'heat') return true;
	if (oPoint.vicareMode === 'standby' || ['off','cool'].includes(oPoint.state)) return false;
	return null;
}

function advisorBurnerMetrics(oResult, oConfig)
{
	const sBurner = oConfig.entities.burner;
	const sMod = oConfig.entities.burner_modulation;
	const aPoints = oResult.history.get(sBurner) || oResult.history.get(sMod) || [];
	let bLast = null, iStarted = null, iStarts = 0, iRun = 0, iKnown = 0, iLastTime = oResult.start;
	const aCycles = [];
	for (const oPoint of aPoints)
	{
		const iTime = Math.max(iLastTime, Math.min(oPoint.time, oResult.end));
		if (bLast !== null) iKnown += iTime - iLastTime;
		if (bLast === true) iRun += iTime - iLastTime;
		const dMod = fnAdvisorNum(oPoint);
		const bOn = sBurner ? advisorBinaryAt(oPoint, oConfig, 'burner') : dMod === null || dMod < 0 || dMod > 100 || oPoint.unit !== '%' ? null : dMod > 0;
		// Chunk sentinel and initial state at the same timestamp are boundaries,
		// not real transitions. Count only observed OFF -> ON edges.
		if (bOn === true && bLast === false) { iStarts++; iStarted = iTime; }
		if (bOn === false && bLast === true && iStarted !== null) aCycles.push(iTime - iStarted);
		if (bOn !== true) iStarted = null;
		bLast = bOn;
		iLastTime = iTime;
	}
	if (bLast !== null) iKnown += oResult.end - iLastTime;
	if (bLast === true) iRun += oResult.end - iLastTime;
	return { starts: iKnown > 0 ? iStarts : null, runtime: iKnown > 0 ? fnAdvisorRound(iRun / 3600000, 2) : null, cycleMinutes: fnAdvisorRound(aCycles.length ? fnAdvisorMean(aCycles) / 60000 : null), cycles: aCycles.length, coverage: fnAdvisorRound(iKnown / (oResult.end - oResult.start) * 100, 0), includesStorage: true };
}

function advisorCounter(oResult, sId)
{
	const aPoints = oResult.history.get(sId) || [];
	let dSum = 0, oPrevious = null, iPairs = 0, iResets = 0;
	let sUnit = '';
	for (const o of aPoints)
	{
		const d = fnAdvisorNum(o);
		if (d === null || d < 0 || !o.unit) { oPrevious = null; continue; }
		if (sUnit && sUnit !== o.unit) return null;
		sUnit = o.unit;
		if (oPrevious !== null)
		{
			if (d >= oPrevious) { dSum += d - oPrevious; iPairs++; }
			else iResets++;
		}
		oPrevious = d;
	}
	return iPairs ? { increase: fnAdvisorRound(dSum, 3), unit: sUnit, resets: iResets } : null;
}

function analyzeAdvisor(oResult, oConfig, oHass)
{
	const oE = oConfig.entities;
	const sTempUnit = oHass?.config?.unit_system?.temperature || '°C';
	const fnAt = (sId, iTime) => advisorAt(oResult.history.get(sId), iTime);
	const fnTemp = (sId, sField, iTime) => fnAdvisorTemp(fnAt(sId, iTime), sField, sTempUnit);
	const aWindows = oResult.inventory.entries.filter(o => o.roles.includes('window')).map(o => o.id);
	const aSolar = oResult.inventory.entries.filter(o => o.roles.includes('solar')).map(o => o.id);
	const aHydraulic = [], aOutdoor = [];
	const aCircuits = oConfig.circuits.map(oCircuit => ({ config: oCircuit, rooms: oCircuit.rooms.map(oRoom => ({ name: oRoom.name, actual: advisorRoomSource(oRoom, 'actual'), target: advisorRoomSource(oRoom, 'target'), deviations: [], days: new Set(), nights: 0, nightDeviations: [], emitters:oRoom.emitters, coldSlots:0, demandKnown:0, demandActive:0 })), levels: [], slopes: [], roomTargets: [], outdoor: [], slots: 0 }));
	let iSlots = 0, iHeating = 0, iStorage = 0, iUnknownRoute = 0, iWindow = 0, iSolar = 0, iUnknownWindow = 0;
	let oHour;
	try { oHour = new Intl.DateTimeFormat('en-GB', { timeZone: oHass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone, hour: 'numeric', hourCycle: 'h23' }); }
	catch { oHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: 'numeric', hourCycle: 'h23' }); }
	for (let iTime = oResult.start + iAdvisorStep; iTime <= oResult.end; iTime += iAdvisorStep)
	{
		iSlots++;
		const bCharge = advisorBinaryAt(fnAt(oE.charge, iTime), oConfig, 'charge');
		const bHeating = advisorBinaryAt(fnAt(oE.heating_enabled, iTime), oConfig, 'heating_enabled');
		const dOutside = fnTemp(oE.outdoor, '', iTime);
		if (dOutside !== null) aOutdoor.push(dOutside);
		if (bCharge === true) { iStorage++; continue; }
		if (bCharge !== false) { iUnknownRoute++; continue; }
		const oFlow = fnAt(oE.flow, iTime), oPump = fnAt(oE.pump_modulation, iTime);
		const dFlow = flowLitresPerHour({ value: fnAdvisorNum(oFlow), unit: oFlow?.unit });
		const dPump = fnAdvisorNum(oPump);
		const dSupply = fnTemp(oE.supply, '', iTime), dReturn = fnTemp(oE.return, '', iTime);
		if (dFlow !== null && dFlow > 5 && dPump !== null && dPump > 0 && dPump <= 100 && oPump.unit === '%')
		{
			const dDelta = dSupply !== null && dReturn !== null && dSupply >= dReturn ? dSupply - dReturn : null;
			aHydraulic.push({ flow: dFlow / 1000, pump: dPump, delta: dDelta, power: dDelta !== null ? 1.163 * dFlow / 1000 * dDelta : null, outside: dOutside });
		}
		// Curve guidance needs explicit heating permission and a known route.
		if (bHeating !== true || dOutside === null || dOutside > 15) continue;
		iHeating++;
		const aWindowStates = aWindows.map(sId => advisorBinaryAt(fnAt(sId, iTime), oConfig, 'window'));
		if (aWindowStates.includes(true)) { iWindow++; continue; }
		if (aWindowStates.includes(null)) iUnknownWindow++;
		const bSunny = aSolar.some(sId => { const o = fnAt(sId, iTime); return ['W/m²','W/m2'].includes(o?.unit) && fnAdvisorNum(o) > 150; });
		if (bSunny) { iSolar++; continue; }
		const bNight = Number(oHour.format(iTime)) < 6;
		for (const oC of aCircuits)
		{
			oC.slots++;
			oC.levels.push(fnAdvisorNum(fnAt(oC.config.level_entity, iTime)));
			oC.slopes.push(fnAdvisorNum(fnAt(oC.config.slope_entity, iTime)));
			const sRoomSet = oC.config.room_target_entity;
			oC.roomTargets.push(fnTemp(sRoomSet, sRoomSet?.startsWith('climate.') ? 'target' : '', iTime));
			oC.outdoor.push(dOutside);
			for (const oRoom of oC.rooms)
			{
				if (!oRoom.actual || !oRoom.target) continue;
				const oA = fnAt(oRoom.actual.id, iTime), oT = fnAt(oRoom.target.id, iTime);
				if ([oA, oT].some(o => ['off','cool','heat_cool'].includes(o?.state))) continue;
				const dA = fnAdvisorTemp(oA, oRoom.actual.field, sTempUnit), dT = fnAdvisorTemp(oT, oRoom.target.field, sTempUnit);
				// Allow target changes, but exclude the first two hours following one.
				if (dA === null || dT === null || dT < 12 || dT > 30 || !advisorConstant(oResult, oRoom.target.id, iTime - 7200000, iTime, o => fnAdvisorTemp(o, oRoom.target.field, sTempUnit), dT)) continue;
				oRoom.deviations.push(dA - dT);
				if (dA-dT<-.3)
				{
					oRoom.coldSlots++;
					const aDemand=[];
					for (const oEmitter of oRoom.emitters || [])
					{
						const sOutput=oEmitter.switch_entity || (oEmitter.entity?.startsWith('switch.') ? oEmitter.entity : '');
						if (sOutput) { const o=fnAt(sOutput,iTime); if(advisorValid(o)) aDemand.push(parseBinary(o.state,oEmitter.active_value,oEmitter.inactive_value)); }
						else if(oEmitter.entity?.startsWith('climate.')) { const o=fnAt(oEmitter.entity,iTime); if(advisorValid(o)) aDemand.push(o.action==='heating'?true:['idle','off'].includes(o.action)?false:null); }
					}
					if(aDemand.includes(true)) { oRoom.demandKnown++; oRoom.demandActive++; }
					else if(aDemand.length&&aDemand.every(v=>v===false)) oRoom.demandKnown++;
				}
				oRoom.days.add(Math.floor(iTime / ADVISOR_DAY));
				if (bNight) { oRoom.nights++; oRoom.nightDeviations.push(dA - dT); }
			}
		}
	}
	const aCurve = aCircuits.map(oC =>
	{
		const aRooms = oC.rooms.map(o => ({ name: o.name, mean: fnAdvisorRound(fnAdvisorMean(o.deviations), 2), hours: o.deviations.length / 4, days: o.days.size, nights: o.nights / 4, nightMean: fnAdvisorRound(fnAdvisorMean(o.nightDeviations), 2), warm: o.deviations.length ? o.deviations.filter(d => d >= .3).length / o.deviations.length : 0, cold: o.deviations.length ? o.deviations.filter(d => d < -.3).length / o.deviations.length : 0, coldDemandKnown:o.coldSlots?o.demandKnown/o.coldSlots:0, coldDemand:o.demandKnown?o.demandActive/o.demandKnown:0 }));
		const aEligible = aRooms.filter(o => o.hours >= 24 && o.days >= 3 && o.nights >= 6 && o.hours * 4 >= oC.slots * .65);
		const aBound = oC.rooms.filter(o => o.actual && o.target);
		const iBound = aBound.length;
		const iUniqueActual = new Set(aBound.map(o => `${o.actual.id}:${o.actual.field}`)).size;
		let sReason = 'Noch nicht genügend vergleichbare Raumdaten: mindestens zwei Referenzräume, 24 Stunden je Raum an mindestens drei Tagen, davon sechs Nachtstunden, mit stabilen Sollwerten.';
		let sKind = 'insufficient', dCurrent = null, dCandidate = null;
		if (aEligible.length >= 2 && aEligible.length === iBound && iUniqueActual === iBound && iBound >= Math.ceil(oC.rooms.length * .6) && (oResult.inventory.criticalOmitted ?? oResult.inventory.omitted) === 0 && iHeating >= iSlots * .35 && iUnknownWindow <= iHeating * .2)
		{
			if (aEligible.some(o => o.cold >= .3) && aEligible.some(o => o.warm >= .5))
			{
				sKind = 'distribution'; sReason = 'Einige Referenzräume bleiben zu kalt, andere zu warm. Zuerst Heizflächen, Ventile und hydraulische Verteilung prüfen; keine globale Kurvenänderung.';
			}
			else if (aEligible.every(o => o.mean >= .5 && o.nightMean >= .3 && o.warm >= .75 && o.cold <= .05))
			{
				sKind = 'observe'; sReason = 'Alle auswertbaren Referenzräume sind über längere Zeit wärmer als ihr Sollwert. Für einen konkreten Testschritt müssen Niveau, Neigung und Heizkreis-Raumsoll historisch stabil und der aktuelle Niveauwert mit gültigen Grenzen bekannt sein.';
				if (advisorStable(oC.levels) && advisorStable(oC.slopes) && advisorStable(oC.roomTargets) &&
					advisorConstant(oResult, oC.config.level_entity, oResult.start, oResult.end, fnAdvisorNum, oC.levels[0]) &&
					advisorConstant(oResult, oC.config.slope_entity, oResult.start, oResult.end, fnAdvisorNum, oC.slopes[0]) &&
					advisorConstant(oResult, oC.config.room_target_entity, oResult.start, oResult.end, o => fnAdvisorTemp(o, oC.config.room_target_entity?.startsWith('climate.') ? 'target' : '', sTempUnit), oC.roomTargets[0]))
				{
					dCurrent = oC.levels[0]; dCandidate = advisorLevelCandidate(oHass, oC.config.level_entity, dCurrent);
					const dCurrentSlope = finiteNumber(oHass?.states?.[oC.config.slope_entity]?.state);
					const oRoomState = oHass?.states?.[oC.config.room_target_entity];
					const dCurrentRoom = fnAdvisorTemp(oRoomState && { state: String(oRoomState.state), unit: oRoomState.attributes?.unit_of_measurement, target: finiteNumber(oRoomState.attributes?.temperature), tempUnit: oRoomState.attributes?.temperature_unit }, oC.config.room_target_entity?.startsWith('climate.') ? 'target' : '', sTempUnit);
					if (dCurrentSlope !== oC.slopes[0] || dCurrentRoom !== oC.roomTargets[0]) dCandidate = null;
					if (dCandidate !== null)
					{
						sKind = 'proposal'; sReason = 'Alle auswertbaren Referenzräume waren überwiegend mindestens 0,3 K zu warm. Testweise das Niveau um einen zulässigen Schritt senken, Neigung und Pumpe belassen. Komfort auch in nicht überwachten Räumen kontrollieren; nach 24 Stunden Einlaufzeit und mindestens 48 Stunden Beobachtung erneut bewerten. Kein Nachweis einer Einsparung.';
					}
				}
			}
			else if (aEligible.some(o => o.cold >= .3)) { sKind = 'observe'; sReason = 'Referenzräume unterschreiten regelmäßig ihre Solltemperatur. Wärmebedarf und Verteilung prüfen; noch keine sichere globale Einstelländerung.'; }
			else { sKind = 'stable'; sReason = 'Aus den Referenzräumen ergibt sich derzeit kein eindeutiger Bedarf für eine Heizkurvenänderung.'; }
		}
		// Name the missing inputs instead of treating manual radiators as cold.
		const aRoomDetails = aRooms.map((o, i) => ({ ...o, actualId: oC.rooms[i].actual?.id || '', targetId: oC.rooms[i].target?.id || '', eligible: aEligible.includes(o), missing: !oC.rooms[i].actual ? 'Isttemperatur nicht zugeordnet' : !oC.rooms[i].target ? 'Solltemperatur nicht zugeordnet' : !o.hours ? 'Keine gültige Ist-/Soll-Historie oder keine stabilen Sollwerte' : !aEligible.includes(o) ? 'Zu wenig vergleichbare Messzeit' : '' }));
		return { name: oC.config.name, entity: oC.config.level_entity, rooms: aRoomDetails, eligible: aEligible.length, total: oC.rooms.length, kind: sKind, reason: sReason, current: dCurrent, candidate: dCandidate };
	});
	const aDelta = aHydraulic.filter(o => o.delta !== null);
	const oGroups = new Map();
	for (const o of aHydraulic)
	{
		const iBin = Math.min(95, Math.floor(o.pump / 5) * 5);
		if (!oGroups.has(iBin)) oGroups.set(iBin, []);
		oGroups.get(iBin).push(o);
	}
	const aGroups = [...oGroups].sort(([iA], [iB]) => iA - iB).map(([iBin, a]) => ({ min: iBin, max: iBin + 5, hours: a.length / 4, flow: fnAdvisorRound(fnAdvisorMean(a.map(o => o.flow)), 3), outdoor: fnAdvisorRound(fnAdvisorMean(a.map(o => o.outside).filter(Number.isFinite))), delta: fnAdvisorRound(fnAdvisorMean(a.map(o => o.delta).filter(Number.isFinite))) }));
	const oHydraulic = { hours: aHydraulic.length / 4, pump: fnAdvisorRound(fnAdvisorMean(aHydraulic.map(o => o.pump))), flow: fnAdvisorRound(fnAdvisorMean(aHydraulic.map(o => o.flow)), 3), delta: fnAdvisorRound(fnAdvisorMean(aDelta.map(o => o.delta))), power: fnAdvisorRound(fnAdvisorMean(aDelta.map(o => o.power)), 2), thermalHours: aDelta.length / 4, groups: aGroups, reason: aHydraulic.length ? 'Gemessene Modulation und Durchfluss sind keine gespeicherten Pumpen-Sollwerte. Ein Vergleich manuell dokumentierter Sollwertphasen bei ähnlicher Witterung und Wärmeanforderung ist nötig. Keine konkrete Drehzahl ableitbar.' : 'Keine ausreichenden historischen Messwerte aus eindeutigem Heizbetrieb.' };
	const aSources = oResult.inventory.entries.map(o => { const a = (oResult.history.get(o.id) || []).filter(oPoint => !oPoint.synthetic); const oLast = a.at(-1); return { ...o, points: a.length, valid: a.some(advisorValid), last: advisorValid(oLast) ? `${oLast.state}${oLast.unit ? ' ' + oLast.unit : ''}` : '—' }; });
	return { start: oResult.start, end: oResult.end, slots: iSlots, heating: iHeating / 4, storage: iStorage / 4, unknown: iUnknownRoute / 4, windows: iWindow / 4, windowSources: aWindows.length, unknownWindow: iUnknownWindow / 4, solar: iSolar / 4, solarSources: aSolar.length, outdoor: fnAdvisorRound(fnAdvisorMean(aOutdoor)), burner: advisorBurnerMetrics(oResult, oConfig), hydraulic: oHydraulic, curves: aCurve, sources: aSources, omitted: oResult.inventory.omitted, criticalOmitted: oResult.inventory.criticalOmitted ?? oResult.inventory.omitted, gas: advisorCounter(oResult, oE.gas_today), electricity: advisorCounter(oResult, oE.electricity_today) };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Trial window: only aggregate comparable samples, no raw history persisted.
// Same 2 K outdoor bin, 6-hour local time bin and exact room target.
// Counter increases are contextual only; no weather-normalized savings claim.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function advisorTrialWindow(oResult,oConfig,oHass,iFrom,iTo,oSettings)
{
	if (!oResult || iFrom<oResult.start || iTo>oResult.end || iTo-iFrom<2*ADVISOR_DAY || (oResult.inventory.criticalOmitted ?? oResult.inventory.omitted)) return null;
	const sTempUnit=oHass?.config?.unit_system?.temperature || '°C';
	for (const [sId,dExpected] of Object.entries(oSettings))
		if (!advisorConstant(oResult,sId,iFrom,iTo-1,o=>sId.startsWith('climate.') ? (advisorValid(o)?o.target:null) : fnAdvisorNum(o),dExpected)) return null;
	const oE=oConfig.entities, fnAt=(s,t)=>advisorAt(oResult.history.get(s),t);
	const aWindows=oResult.inventory.entries.filter(o=>o.roles.includes('window')).map(o=>o.id);
	const aSolar=oResult.inventory.entries.filter(o=>o.roles.includes('solar')).map(o=>o.id);
	const aRooms=[]; const oSeen=new Set();
	for(const [i,oC] of oConfig.circuits.entries()) for(const oR of oC.rooms)
	{
		const a=advisorRoomSource(oR,'actual'), b=advisorRoomSource(oR,'target');
		if(!a||!b||oSeen.has(a.id+':'+a.field)) continue;
		oSeen.add(a.id+':'+a.field);
		aRooms.push({id:JSON.stringify([i,a,b]),name:oR.name,a,b,buckets:new Map(),n:0});
	}
	let oHour;
	try { oHour=new Intl.DateTimeFormat('en-GB',{timeZone:oHass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone,hour:'numeric',hourCycle:'h23'}); } catch { return null; }
	const oFlow=new Map(), aOutside=[]; let iFlow=0;
	const fnAdd=(m,k,v,bCold=false)=>{ const o=m.get(k)||{key:k,n:0,sum:0,cold:0};o.n++;o.sum+=v;if(bCold)o.cold++;m.set(k,o); };
	for(let t=iFrom+iAdvisorStep;t<iTo;t+=iAdvisorStep)
	{
		const dOutside=fnAdvisorTemp(fnAt(oE.outdoor,t),'',sTempUnit);
		if(Number.isFinite(dOutside))aOutside.push(dOutside);
		if(dOutside===null || dOutside>15 || advisorBinaryAt(fnAt(oE.charge,t),oConfig,'charge')!==false || advisorBinaryAt(fnAt(oE.heating_enabled,t),oConfig,'heating_enabled')!==true)continue;
		if(aWindows.some(s=>advisorBinaryAt(fnAt(s,t),oConfig,'window')!==false))continue;
		if(aSolar.some(s=>{const o=fnAt(s,t);return ['W/m²','W/m2'].includes(o?.unit)&&fnAdvisorNum(o)>150;}))continue;
		const sWeather=`${Math.floor(dOutside/2)}:${Math.floor(Number(oHour.format(t))/6)}`;
		const oF=fnAt(oE.flow,t),dF=flowLitresPerHour({value:fnAdvisorNum(oF),unit:oF?.unit});
		if(dF!==null&&dF>5){fnAdd(oFlow,sWeather,dF/1000);iFlow++;}
		for(const r of aRooms)
		{
			const a=fnAt(r.a.id,t),b=fnAt(r.b.id,t);
			if([a,b].some(o=>['off','cool','heat_cool'].includes(o?.state)))continue;
			const dA=fnAdvisorTemp(a,r.a.field,sTempUnit),dB=fnAdvisorTemp(b,r.b.field,sTempUnit);
			if(dA===null||dB===null||dB<12||dB>30||!advisorConstant(oResult,r.b.id,Math.max(iFrom,t-7200000),t,o=>fnAdvisorTemp(o,r.b.field,sTempUnit),dB))continue;
			if(t-iFrom<7200000)continue;
			fnAdd(r.buckets,`${sWeather}:${dB}`,dA-dB,dA-dB<-.5);r.n++;
		}
	}
	const fnCounterWindow=sId=>{
		const a=oResult.history.get(sId)||[];
		const oOpening=advisorAt(a,iFrom);
		const oMap=new Map([[sId,[...(oOpening?[{...oOpening,time:iFrom}]:[]),...a.filter(o=>o.time>iFrom&&o.time<iTo)]]]);
		const o=advisorCounter({...oResult,history:oMap},sId);
		return o?{perDay:fnAdvisorRound(o.increase*ADVISOR_DAY/(iTo-iFrom),3),unit:o.unit}:null;
	};
	const sBurner=oE.burner||oE.burner_modulation;
	const aBurner=oResult.history.get(sBurner)||[];
	const oOpening=advisorAt(aBurner,iFrom);
	const oBurnerMap=new Map([[sBurner,[...(oOpening?[{...oOpening,time:iFrom}]:[]),...aBurner.filter(o=>o.time>iFrom&&o.time<iTo)]]]);
	const oBurner=advisorBurnerMetrics({...oResult,start:iFrom,end:iTo,history:oBurnerMap},oConfig);
	const dDays=(iTo-iFrom)/ADVISOR_DAY;
	const oBurnerDay={starts:fnAdvisorRound(Number.isFinite(oBurner.starts)?oBurner.starts/dDays:null,1),runtime:fnAdvisorRound(Number.isFinite(oBurner.runtime)?oBurner.runtime/dDays:null,2),cycleMinutes:oBurner.cycleMinutes,coverage:oBurner.coverage};
	return {burner:oBurnerDay,start:iFrom,end:iTo,hours:(iTo-iFrom)/3600000,outdoor:fnAdvisorRound(fnAdvisorMean(aOutside)),rooms:aRooms.map(r=>({id:r.id,name:r.name,hours:r.n/4,buckets:[...r.buckets.values()]})),flow:[...oFlow.values()],flowHours:iFlow/4,gas:fnCounterWindow(oE.gas_today),electricity:fnCounterWindow(oE.electricity_today)};
}

// --- src/advisor/trial.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Guided optimization: one user-confirmed trial, local browser journal.
// Never writes HA states or assumes that measured pump modulation is a setpoint.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const TRIAL_SETTLE = ADVISOR_DAY;
const TRIAL_OBSERVE = 2 * ADVISOR_DAY;
const iTrialMaxAge = 30 * ADVISOR_DAY;

function advisorTrialSettings(oConfig, oHass)
{
	const oValues = {};
	for (const oC of oConfig.circuits || [])
		for (const sId of [oC.level_entity, oC.slope_entity, oC.room_target_entity].filter(Boolean))
		{
			const o = oHass?.states?.[sId];
			oValues[sId] = finiteNumber(sId.startsWith('climate.') ? o?.attributes?.temperature : o?.state);
		}
	return oValues;
}

function advisorJournalKey(oConfig, oHass)
{
	// Scope by HA user and logical installation, not display/theme changes.
	const aIds = [Object.values(oConfig.entities || {}).filter(Boolean).sort(), (oConfig.circuits || []).map(o => [o.level_entity,o.slope_entity,o.room_target_entity,o.rooms.map(r => [r.temperature_entity,r.target_entity,r.emitters.map(e => [e.entity,e.switch_entity])])])];
	return 'heating-topology-advisor:v1:' + JSON.stringify([oHass?.user?.id || 'local', aIds]);
}

function advisorReadJournal(oStorage, sKey)
{
	try
	{
		if (!oStorage) throw new Error('Storage unavailable');
		const o = JSON.parse(oStorage.getItem(sKey) || '{"active":null,"log":[]}');
		const fnBuckets=a=>Array.isArray(a)&&a.every(b=>b&&typeof b.key==='string'&&Number.isFinite(b.n)&&b.n>0&&Number.isFinite(b.sum));
		const t=o?.active;
		if (!o || !Array.isArray(o.log) || o.log.some(v=>!v||typeof v.label!=='string'||!Number.isFinite(v.ended)) || (t && (!['prepared','observing','reviewed'].includes(t.phase)||!['level','pump'].includes(t.kind)||typeof t.label!=='string'||!Number.isFinite(t.from)||!Number.isFinite(t.to)||!Number.isFinite(t.prepared)||(t.phase!=='prepared'&&!Number.isFinite(t.confirmed))||!t.settings||typeof t.settings!=='object'||!Array.isArray(t.baseline?.rooms)||!t.baseline.rooms.every(r=>r&&typeof r.id==='string'&&fnBuckets(r.buckets))||!fnBuckets(t.baseline.flow)||(t.result?.rooms&&!Array.isArray(t.result.rooms))))) throw new Error('Invalid journal');
		const p=o.pump;
		const pump=p&&Number.isFinite(p.value)&&p.value>0&&p.value<=100&&Number.isFinite(p.since)&&Number.isFinite(p.recorded)&&p.since<=p.recorded?p:null;
		return { available:true, active:o.active || null, log:o.log.slice(0,12), pump };
	}
	catch { return { available:false, active:null, log:[] }; }
}

function advisorWriteJournal(oStorage, sKey, oJournal)
{
	try { oStorage.setItem(sKey, JSON.stringify({ active:oJournal.active, log:oJournal.log.slice(0,12), pump:oJournal.pump||null })); return true; }
	catch { return false; }
}

function advisorSettingsMatch(oTrial, oConfig, oHass, bAfter)
{
	const oExpected = { ...oTrial.settings };
	if (bAfter && oTrial.kind === 'level') oExpected[oTrial.entity] = oTrial.to;
	const oCurrent = advisorTrialSettings(oConfig,oHass);
	return Object.keys(oExpected).length === Object.keys(oCurrent).length && Object.keys(oExpected).every(s => Number.isFinite(oExpected[s]) && oExpected[s] === oCurrent[s]);
}

function advisorPrepareTrial(oResult, oReport, oConfig, oHass, oChoice, iNow = Date.now())
{
	if (oChoice.stable!==true || !oResult || !oReport || oReport.end !== oResult.end || iNow - oResult.end >= 900000 || (oReport.criticalOmitted ?? oReport.omitted) || oResult.end - oResult.start < 3*ADVISOR_DAY) return null;
	const oSettings = advisorTrialSettings(oConfig,oHass);
	if (!Object.keys(oSettings).length || Object.values(oSettings).some(v => !Number.isFinite(v))) return null;
	let oTrial;
	if (oChoice.kind === 'level')
	{
		const oCurve = oReport.curves[oChoice.index], oCircuit = oConfig.circuits[oChoice.index];
		if (!oCircuit || oCurve?.kind !== 'proposal' || !Number.isFinite(oCurve.candidate) || oSettings[oCircuit.level_entity] !== oCurve.current) return null;
		oTrial = { kind:'level', label:oCircuit.name + ' · Niveau', entity:oCircuit.level_entity, from:oCurve.current, to:oCurve.candidate, unit:'K' };
	}
	else if (oChoice.kind === 'pump')
	{
		const dFrom = finiteNumber(oChoice.from), dTo = finiteNumber(oChoice.to);
		// User-chosen test only. Device-specific limits are not discoverable.
		if (!Number.isFinite(dFrom) || !Number.isFinite(dTo) || dFrom <= 0 || dTo <= 0 || dFrom > 100 || dTo > 100 || Math.abs(dTo-dFrom) > 5 || dTo === dFrom || oReport.hydraulic.hours < 24) return null;
		oTrial = { kind:'pump', label:'Heizkreispumpe · manueller Test', from:dFrom, to:dTo, unit:'%' };
	}
	else return null;
	const oBaseline = advisorTrialWindow(oResult,oConfig,oHass,oResult.end-3*ADVISOR_DAY,oResult.end,oSettings);
	if (!oBaseline || oBaseline.rooms.filter(r=>r.hours>=24).length < 2 || (oTrial.kind === 'pump' && oBaseline.flowHours < 24)) return null;
	return { ...oTrial, phase:'prepared', prepared:iNow, confirmed:null, settings:oSettings, baseline:oBaseline, result:null };
}

function advisorConfirmTrial(oTrial,oConfig,oHass,iNow=Date.now())
{
	if (oTrial?.phase !== 'prepared' || iNow < oTrial.prepared || iNow-oTrial.prepared > ADVISOR_DAY || !advisorSettingsMatch(oTrial,oConfig,oHass,true)) return null;
	return { ...oTrial, phase:'observing', confirmed:iNow };
}

function trialMatched(aOld,aNew)
{
	const oNew = new Map(aNew.map(o=>[o.key,o]));
	let n=0, dA=0, dB=0, dColdA=0, dColdB=0;
	for (const a of aOld)
	{
		const b=oNew.get(a.key);
		if (!b) continue;
		const w=Math.min(a.n,b.n);
		if (!(w>0)) continue;
		n+=w; dA+=w*a.sum/a.n; dB+=w*b.sum/b.n; dColdA+=w*(a.cold||0)/a.n; dColdB+=w*(b.cold||0)/b.n;
	}
	return n ? { hours:n/4, before:dA/n, after:dB/n, coldBefore:dColdA/n, coldAfter:dColdB/n } : { hours:0,before:null,after:null,coldBefore:null,coldAfter:null };
}

function advisorReviewTrial(oTrial,oResult,oConfig,oHass,iNow=Date.now())
{
	if (oTrial?.phase !== 'observing') return null;
	const iStart=oTrial.confirmed+TRIAL_SETTLE, iEnd=iStart+TRIAL_OBSERVE;
	if (!advisorSettingsMatch(oTrial,oConfig,oHass,true)) return { status:'invalid', reason:'Weitere Heizkurvenparameter oder der Testwert wurden verändert. Kein belastbarer Vergleich möglich.' };
	if (iNow < iEnd) return { status:'waiting', reason:'24 Stunden Einlaufzeit und mindestens 48 Stunden Messzeit abwarten.' };
	if (iNow-oTrial.confirmed > iTrialMaxAge) return { status:'invalid', reason:'Versuch älter als 30 Tage. Neuen Ausgangszustand erfassen.' };
	if (!oResult || oResult.start > iStart || oResult.end < iEnd) return { status:'waiting', reason:'Bitte eine frische 7- oder 30-Tage-Analyse mit vollständiger Beobachtungsphase starten.' };
	// Match the available post-settling interval to the baseline. Longer
	// observation can provide additional comparable weather/time groups.
	const oSettings={...oTrial.settings}; if(oTrial.kind==='level')oSettings[oTrial.entity]=oTrial.to;
	const oAfter=advisorTrialWindow(oResult,oConfig,oHass,iStart,oResult.end,oSettings);
	if (!oAfter) return { status:'invalid', reason:'Historische Einstellungen oder wesentliche Daten sind lückenhaft bzw. nicht unverändert. Versuch nicht bewertbar.' };
	const aOld=oTrial.baseline.rooms.filter(r=>r.hours>=24);
	const aRooms=aOld.map(r=>({name:r.name,...trialMatched(r.buckets,oAfter.rooms.find(t=>t.id===r.id)?.buckets || [])}));
	const oFlow=trialMatched(oTrial.baseline.flow,oAfter.flow);
	const aValid=aRooms.filter(r=>r.hours>=24);
	const oMetrics={rooms:aRooms,flow:oFlow,burnerBefore:oTrial.baseline.burner,burnerAfter:oAfter.burner,gasBefore:oTrial.baseline.gas,gasAfter:oAfter.gas, electricityBefore:oTrial.baseline.electricity,electricityAfter:oAfter.electricity, beforeOutdoor:oTrial.baseline.outdoor,afterOutdoor:oAfter.outdoor, beforeHours:oTrial.baseline.hours,afterHours:oAfter.hours};
	if (aValid.length<2 || aValid.length!==aOld.length || (oTrial.kind==='pump'&&oFlow.hours<24)) return {status:'waiting',reason:'Noch zu wenige vergleichbare Messstunden bei ähnlicher Außentemperatur, Tageszeit und gleichen Raum-Sollwerten. Länger beobachten; bei Komfortverlust zurückstellen.',...oMetrics};
	if (aValid.some(r=>(r.after<-.5 && r.after<r.before-.3) || r.coldAfter-r.coldBefore>=.2)) return {status:'revert',reason:'Mindestens ein Referenzraum ist messbar kälter und unter Soll. Vorherigen Wert manuell wiederherstellen und alle Räume prüfen.',...oMetrics};
	if (oTrial.kind==='pump' && oTrial.to>oTrial.from && !aValid.some(r=>r.before<-.3&&r.after-r.before>=.3)) return {status:'review',recommendation:'reconsider',reason:'Durch die höhere Pumpeneinstellung ist in den vergleichbaren Referenzräumen kein deutlicher Komfortgewinn erkennbar. Wenn auch die nicht überwachten Räume nicht profitieren, den vorherigen Wert wiederherstellen. Durchfluss allein ist kein Effizienznachweis.',...oMetrics};
	if (oTrial.kind==='pump' && oFlow.after<oFlow.before*.95) return {status:'review',recommendation:'inspect',reason:'Der vergleichbare Durchfluss ist gesunken. Hydraulik und Komfort prüfen; ohne Rücklauf- und Lastvergleich kein sicherer Effizienzgewinn.',...oMetrics};
	return {status:'review',recommendation:'keep-provisional',reason:'Kein deutlicher mittlerer Komfortverlust in den vergleichbaren Referenzdaten erkannt. Testwert vorläufig beibehalten, wenn alle Räume angenehm bleiben. Verbrauchswerte sind nicht witterungsbereinigt; eine Einsparung ist nicht nachgewiesen.',...oMetrics};
}

function advisorFinishTrial(oJournal,sDecision,iNow=Date.now())
{
	if (!oJournal.active || !['kept','reverted','cancelled'].includes(sDecision)) return oJournal;
	const o = oJournal.active;
	const pump=o.kind==='pump'?(sDecision==='cancelled'?null:sDecision==='kept'?{value:o.to,since:o.confirmed,recorded:iNow}:{value:o.from,since:iNow,recorded:iNow}):oJournal.pump;
	return {...oJournal,pump,active:null,log:[{kind:o.kind,label:o.label,entity:o.entity||'',from:o.from,to:o.to,unit:o.unit,prepared:o.prepared,confirmed:o.confirmed,ended:iNow,decision:sDecision,result:o.result?.status || '',reason:o.result?.reason || '',metrics:o.result||null},...oJournal.log].slice(0,12)};
}

// Avoid immediately suggesting the same previously measured comfort loss.
function advisorRejectedProposal(oJournal,oCurve,iNow=Date.now())
{
	if(!oCurve)return null;
	return oJournal?.log?.find(o=>o.kind==='level'&&o.entity===oCurve?.entity&&o.from===oCurve.current&&o.to===oCurve.candidate&&o.decision==='reverted'&&o.result==='revert'&&iNow-o.ended<30*ADVISOR_DAY) || null;
}

// --- src/advisor/plan.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Guided planner. A candidate is a reversible experiment, not a calculated
// hydraulic optimum. Use a user-recorded DEVICE setpoint, never modulation.
// Compare the most recent 72 hours after a confirmed unchanged baseline.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function advisorPumpProfile(dValue, bStable, iNow = Date.now())
{
	if (!Number.isFinite(dValue) || dValue <= 0 || dValue > 100) return null;
	return { value:dValue, since:bStable ? iNow-3*ADVISOR_DAY : iNow, recorded:iNow };
}

function advisorPumpPlan(oReport, oJournal, iNow = Date.now())
{
	const oProfile=oJournal?.pump;
	if (!oProfile) return {kind:'record',reason:'Einmal den tatsächlichen Heizkreispumpen-Sollwert am Gerät ablesen und hier speichern. Die gemessene Modulation ist kein Sollwert.'};
	if (iNow<oProfile.since+3*ADVISOR_DAY) return {kind:'wait',due:oProfile.since+3*ADVISOR_DAY,reason:'Die Pumpeneinstellung zunächst unverändert lassen. Erst nach 72 Stunden mit stabilem Ausgangszustand erneut analysieren.'};
	if (!oReport || oReport.end<oProfile.since+3*ADVISOR_DAY || iNow-oReport.end>=900000 || oReport.end-oReport.start<3*ADVISOR_DAY) return {kind:'data',reason:'Eine frische 7-Tage-Analyse starten, damit die letzten 72 Stunden ausgewertet werden können.'};
	if (oReport.criticalOmitted ?? oReport.omitted) return {kind:'data',reason:'Wesentliche Datenquellen fehlen. Keine neue Pumpeneinstellung ableitbar.'};
	if (!oReport.baselineReady) return {kind:'data',reason:'Die letzten 72 Stunden enthalten keine bestätigte, stabile Heizkurve oder zu wenige vergleichbare Referenzmessungen. Einstellungen unverändert lassen und erneut analysieren.'};
	const oRecent=oReport.recent;
	if (!oRecent || oRecent.end-oRecent.start<3*ADVISOR_DAY || oRecent.hydraulic.hours<24 || oRecent.heating<25.2 || oRecent.unknownWindow>oRecent.heating*.2) return {kind:'data',reason:'Mindestens 24 Stunden verwertbare Hydraulikdaten und ausreichend Heizbetrieb in den letzten 72 Stunden erforderlich.'};
	const aRooms=oRecent.curves.flatMap(c=>c.rooms), aRef=aRooms.filter(r=>r.eligible);
	const aBound=aRooms.filter(r=>r.actualId&&r.targetId);
	if (aRef.length<2 || aRef.length!==aBound.length || aRef.length<Math.ceil(aRooms.length*.5) || new Set(aRef.map(r=>r.actualId)).size!==aRef.length) return {kind:'data',reason:'Zu wenige unabhängige Referenzräume mit ausreichender Soll-Ist-Historie. Fehlende Zuordnungen in den Raumdaten prüfen.'};
	if (oReport.curves.some(c=>c.kind==='proposal'&&!advisorRejectedProposal(oJournal,c,iNow))) return {kind:'hold',reason:'Zuerst den begründeten Heizkurvenversuch durchführen. Nicht gleichzeitig die Pumpe ändern.'};
	const aCold=aRef.filter(r=>r.mean<=-.5&&r.cold>=.3);
	const aRequest=aCold.filter(r=>r.coldDemandKnown>=.6&&r.coldDemand>=.6);
	let iDirection=0,sReason='';
	if (aCold.length>=2 && aRequest.length===aCold.length && aRef.some(r=>r.mean>-.5) && aRef.every(r=>r.mean<.5))
	{
		iDirection=1;
		sReason=`${aCold.map(r=>r.name).join(' und ')} bleiben trotz häufig dokumentierter Heizanforderung zu kalt. Ein kleiner höherer Pumpen-Sollwert kann als kontrollierter Versuch zeigen, ob die Wärmeverteilung profitiert. Heizanforderung ist kein Nachweis einer offenen oder durchströmten Heizfläche.`;
	}
	else if (aRef.length>=Math.ceil(aRooms.length*.6) && aRef.every(r=>Math.abs(r.mean)<=.3 && r.cold<=.05 && r.nightMean>=-.3))
	{
		iDirection=-1;
		sReason='Die auswertbaren Räume erreichen ihr Soll weitgehend zuverlässig. Ein kleiner niedrigerer Pumpen-Sollwert kann auf möglichen Spielraum getestet werden, solange auch die nicht überwachten Räume warm bleiben. Eine Einsparung ist nicht nachgewiesen.';
	}
	else return {kind:'hold',reason:aCold.length?'Mindestens ein Raum bleibt zu kalt, aber die Historie belegt keine geeignete gemeinsame Pumpenänderung. Die betroffenen Heizflächen bei tatsächlicher Wärmeanforderung prüfen.':'Die Messdaten ergeben derzeit keine eindeutige Richtung für einen Pumpentest.'};
	const dFrom=oProfile.value,dTo=Number((dFrom+2*iDirection).toFixed(2));
	if (dTo<=0||dTo>100) return {kind:'hold',reason:'Kein kleiner Testschritt innerhalb des darstellbaren Prozentbereichs. Gerätegrenzen beachten.'};
	if (oJournal.log?.some(t=>t.kind==='pump'&&iNow-t.ended<30*ADVISOR_DAY&&((t.from===dFrom&&t.to===dTo)||(t.decision==='kept'&&t.to===dFrom&&t.from===dTo)))) return {kind:'hold',reason:'Ein gleicher oder unmittelbar umgekehrter Pumpenversuch wurde kürzlich dokumentiert. Nicht ohne neue Erkenntnisse wiederholen.'};
	return {kind:'proposal',from:dFrom,to:dTo,reason:sReason};
}

// --- src/advisor/view.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Advisor view: compact entry in the existing header. No additional
// height while closed, no service call or hidden apply action in this module.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const fnAdvisorFmt = (d, i = 1) => Number.isFinite(d) ? new Intl.NumberFormat('de-DE', { maximumFractionDigits: i }).format(d) : '—';
const fnAdvisorValue = (d, sUnit, i = 1) => Number.isFinite(d) ? `${fnAdvisorFmt(d, i)} ${sUnit}`.trim() : '—';
const fnAdvisorSigned = d => Number.isFinite(d) ? `${d > 0 ? '+' : ''}${fnAdvisorFmt(d, 2)} K` : '—';

function renderAdvisorButton(bOpen, sStatus, oReport, oPlan=null)
{
	const bProposal = !!oReport && oPlan?.kind!=='wait' && (oReport.curves.some(o => o.kind === 'proposal') || oPlan?.kind==='proposal');
	return `<button type="button" class="advisor-toggle${bProposal ? ' advisor-has-proposal' : ''}" data-advisor-action="toggle" aria-expanded="${bOpen}" aria-label="Heating Advisor ${bOpen ? 'schließen' : 'öffnen'}" title="Heating Advisor – ${bProposal ? 'Testvorschlag verfügbar' : sStatus === 'loading' ? 'Analyse läuft' : 'Betriebsanalyse öffnen'}"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7l-.5 1h-7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5v4l2 1-3 3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
}

function advisorMetric(sName, sValue, sContext = '')
{
	return `<div class="advisor-metric"><small>${escapeHtml(sName)}</small><strong>${escapeHtml(sValue)}</strong>${sContext ? `<small>${escapeHtml(sContext)}</small>` : ''}</div>`;
}

function advisorTable(aHead, aRows)
{
	return `<div class="advisor-table-scroll"><table><thead><tr>${aHead.map(s => `<th scope="col">${escapeHtml(s)}</th>`).join('')}</tr></thead><tbody>${aRows.map(a => `<tr>${a.map(s => `<td>${escapeHtml(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderAdvisorPanel(oHistory, oReport, iDays, bSources, oInventory, bStale = false, oGuided = null)
{
	const bLoading = oHistory.status === 'loading';
	const sRanges = [1, 7, 30].map(i => `<button type="button" data-advisor-action="range" data-days="${i}" aria-pressed="${i === iDays}" ${bLoading ? 'disabled' : ''}>${i === 1 ? '24 h' : `${i} Tage`}</button>`).join('');
	const sHead = `<div class="advisor-heading"><div><h3>Heating Advisor</h3><small>Geführte Heizungsoptimierung · nur lesend</small></div><button type="button" data-advisor-action="toggle" aria-label="Advisor schließen">×</button></div><div class="advisor-toolbar"><div class="advisor-ranges" aria-label="Analysezeitraum">${sRanges}</div><button type="button" class="advisor-primary" data-advisor-action="${bLoading ? 'cancel' : 'load'}">${bLoading ? 'Abbrechen' : 'Analyse starten'}</button></div>`;
	let sBody = `<p>${oInventory.entries.length} zugeordnete oder erkannte HA-Entitäten. Die Analyse liest Recorder-Verläufe in begrenzten Paketen erst nach dem Start. Es werden keine Einstellungen verändert.</p>${oInventory.omitted ? `<p>${oInventory.omitted} weitere Entitäten über dem Sicherheitslimit. ${oInventory.criticalOmitted ? 'Wesentliche Datenquellen fehlen.' : 'Nur zusätzlicher Kontext ist begrenzt.'}</p>` : ''}<p>30 Tage können je nach Datenmenge länger dauern. Fehlende Recorder-Daten oder ältere, bereits gelöschte Verläufe sind nicht rekonstruierbar.</p>`;
	if (bLoading) sBody = `<p role="status" class="advisor-progress">Historie wird gelesen · ${escapeHtml(oHistory.progress)} Pakete</p><p>Die laufende Heizungsvisualisierung bleibt unverändert. Abbrechen beendet weitere Abfragen.</p>`;
	if (oHistory.status === 'error') sBody = `<p role="alert" class="advisor-alert">${escapeHtml(oHistory.error)}</p>`;
	if (oReport && oHistory.status === 'ready')
	{
		const oB = oReport.burner, oH = oReport.hydraulic;
		const iValid = oReport.sources.filter(o => o.valid).length;
		const fnCounter = o => o ? fnAdvisorValue(o.increase, o.unit, 3) : '—';
		sBody = `<p class="advisor-period">${escapeHtml(new Date(oReport.start).toLocaleString('de-DE'))} – ${escapeHtml(new Date(oReport.end).toLocaleString('de-DE'))} · ${iValid}/${oReport.sources.length} Datenquellen mit gültigem Verlauf · ${oHistory.result.rows.toLocaleString('de-DE')} Historienzeilen</p>${bStale ? '<p class="advisor-alert">Analyse seit der Auswertung geändert oder älter als 15 Minuten. Neu analysieren; die angezeigten Vorschläge sind nicht mehr aktuell.</p>' : ''}${oReport.omitted ? `<p class="advisor-alert">${oReport.omitted} Entitäten nicht gelesen. ${(oReport.criticalOmitted ?? oReport.omitted) ? 'Wesentliche Daten fehlen; konkrete Einstellvorschläge gesperrt.' : 'Nur zusätzlicher Kontext betroffen; Kernsignale wurden abgefragt.'}</p>` : ''}<div class="advisor-section"><h4>Betriebsübersicht</h4><div class="advisor-metrics">${advisorMetric('Brennerstarts', fnAdvisorFmt(oB.starts, 0), 'Heizung + Warmwasser')}${advisorMetric('Brennerlaufzeit', fnAdvisorValue(oB.runtime, 'h', 2), `${fnAdvisorFmt(oB.coverage, 0)} % historisch bekannt`)}${advisorMetric('Ø kompletter Lauf', fnAdvisorValue(oB.cycleMinutes, 'min'), `${oB.cycles} vollständige Zyklen`)}${advisorMetric('Ø Außen', fnAdvisorValue(oReport.outdoor, '°C'))}${advisorMetric('Gas · erfasste Zunahme', fnCounter(oReport.gas))}${advisorMetric('Strom · erfasste Zunahme', fnCounter(oReport.electricity))}</div><small>Starts nur beobachtete AUS→EIN-Übergänge. Zählerzunahmen ohne Sprünge durch Resets oder Datenlücken; keine garantierten Gesamtverbräuche.</small></div>
		<div class="advisor-section"><h4>Pumpe · Hydraulik</h4><div class="advisor-metrics advisor-hydraulic-metrics">${advisorMetric('Ø Volumenstrom', fnAdvisorValue(oH.flow, 'm³/h', 3), `${fnAdvisorFmt(oH.hours, 2)} h Heizkreisfluss`)}${advisorMetric('Ø Modulation', fnAdvisorValue(oH.pump, '%'), 'Istwert, kein Sollwert')}${advisorMetric('Ø Spreizung', fnAdvisorValue(oH.delta, 'K'), `${fnAdvisorFmt(oH.thermalHours, 2)} h mit Rücklauf`)}${advisorMetric('Ø Wärmeleistung', fnAdvisorValue(oH.power, 'kW', 2), 'Näherung für Wasser')}</div><p>${escapeHtml(oH.reason)}</p>${oH.groups.length ? advisorTable(['Modulation','Messzeit','Ø Durchfluss','Ø Außen','Ø ΔT'], oH.groups.map(o => [`${o.min}–${o.max} %`, fnAdvisorValue(o.hours,'h',2), fnAdvisorValue(o.flow,'m³/h',3), fnAdvisorValue(o.outdoor,'°C'), fnAdvisorValue(o.delta,'K')])) + '<small>Beobachtete Betriebsgruppen, kein kausaler Vergleich von Pumpen-Sollwerten.</small>' : ''}<p class="advisor-manual">Pumpenparameter werden ausschließlich am Gerät eingestellt. Keine automatische Änderung.</p></div>
		<div class="advisor-section"><h4>Heizkurve · Referenzräume</h4><p>${fnAdvisorValue(oReport.heating,'h',2)} Heizfreigabe bei bekannter Route und Außentemperatur ≤ 15 °C. ${fnAdvisorValue(oReport.storage,'h',2)} Warmwasser, ${fnAdvisorValue(oReport.unknown,'h',2)} unbekannte Route, ${oReport.windowSources ? fnAdvisorValue(oReport.windows,'h',2) + ' offene Fenster (' + oReport.windowSources + ' Kontakte; ' + fnAdvisorValue(oReport.unknownWindow,'h',2) + ' teilweise unbekannt)' : 'Fensterstatus nicht erfasst'}; ${oReport.solarSources ? fnAdvisorValue(oReport.solar,'h',2) + ' starke gemessene Einstrahlung' : 'Sonneneinstrahlung nicht erfasst'}. Ausschluss erfolgt nur bei erkennbaren Störeinflüssen.</p>${oReport.curves.map(oC => `<div class="advisor-circuit"><div class="advisor-circuit-title"><strong>${escapeHtml(oC.name)}</strong><small>${oC.eligible}/${oC.total} belastbare Referenzräume</small></div>${oC.kind === 'proposal' && !bStale && !oGuided ? `<div class="advisor-proposal"><small>Testvorschlag · Niveau</small><strong>${escapeHtml(fnAdvisorSigned(oC.current))} → ${escapeHtml(fnAdvisorSigned(oC.candidate))}</strong><span>Manuell über vorhandene +/- Bedienung oder am Gerät; niemals automatisch.</span></div>` : `<div class="advisor-advice ${oC.kind === 'distribution' ? 'advisor-warn' : ''}">${escapeHtml(({insufficient:'Datenlage unzureichend',distribution:'Wärmeverteilung prüfen',observe:'Beobachten',stable:'Keine eindeutige Änderung empfohlen',proposal:bStale?'Vorschlag nicht mehr aktuell':'Testvorschlag im Empfehlungsbereich'})[oC.kind])}</div>`}<p>${escapeHtml(bStale && oC.kind === 'proposal' ? 'Die ursprüngliche Empfehlung ist veraltet. Bitte Analyse erneut starten.' : oC.reason)}</p>${advisorTable(['Raum','Ø Ist − Soll','Messzeit','Nacht'],oC.rooms.map(o => [o.name,fnAdvisorSigned(o.mean),fnAdvisorValue(o.hours,'h',2),fnAdvisorValue(o.nights,'h',2)]))}</div>`).join('')}<small>Regelbasierte Hinweise, keine automatische Regelung und kein Nachweis einer Einsparung. Nicht überwachte Räume, solare Gewinne, Zeitprogramme und Lüftung können die Bewertung beeinflussen.</small></div><div class="advisor-section"><button type="button" class="advisor-source-toggle" data-advisor-action="sources" aria-expanded="${bSources}">Datenquellen (${oReport.sources.length}) ${bSources ? '▴' : '▾'}</button>${bSources ? advisorTable(['Entität','Zuordnung','Historienzeilen','Letzter Wert'],oReport.sources.map(o => [o.id,o.configured ? 'Konfiguriert' : 'Erkannt',fnAdvisorFmt(o.points,0),o.last])) + '<small>Erkannte Kontextentitäten werden nicht automatisch einer Heizfläche oder einem Heizkreis zugeordnet. Ihre Historie ist sichtbar; nur eindeutig zugeordnete Signale und erkannte Fenster-/Strahlungsdaten beeinflussen die Regeln.</small>' : ''}</div>`;
	}
	if (oGuided)
	{
		const bReady = oReport && oHistory.status === 'ready';
		const sGuidance = renderAdvisorGuidance(oGuided,bReady ? oReport : null,bStale,bLoading);
		if (bReady) sBody = `<p class="advisor-period">${oReport.sources.filter(o=>o.valid).length}/${oReport.sources.length} gültige Datenquellen · ${oHistory.result.rows.toLocaleString('de-DE')} Historienzeilen${oReport.omitted?` · ${oReport.omitted} nicht gelesen (${oReport.criticalOmitted?'auch Kernsignale':'zusätzlicher Kontext'})`:''}</p>${sGuidance}<div class="advisor-section"><button type="button" class="advisor-source-toggle" data-advisor-action="expert" aria-expanded="${oGuided.expert}">Expertenansicht ${oGuided.expert ? '▴' : '▾'}</button>${oGuided.expert ? sBody : ''}</div>`;
		else sBody = sGuidance + sBody;
	}
	return `<section class="advisor-panel" aria-label="Heating Advisor">${sHead}<div class="advisor-body">${sBody}</div></section>`;
}

// Primary view: one next action, not an unexplained list of statistics.
function renderAdvisorGuidance(oGuide,oReport,bStale,bLoading)
{
	const oJournal=oGuide.journal, oT=oJournal?.active;
	const oPlan=advisorPumpPlan(oReport,oJournal);
	const oProfile=oJournal?.pump;
	const sProfile=!oT?`<div class="advisor-section"><div class="advisor-circuit-title"><strong>Heizkreispumpe · Geräte-Sollwert</strong>${oProfile?`<strong>${fnAdvisorValue(oProfile.value,'%')}</strong>`:'<small>Nicht hinterlegt</small>'}</div>${!oProfile||oGuide.pumpProfile?`<p>Am Gerät ablesen (nicht die aktuelle Pumpenmodulation). Bei einer manuellen Änderung den neuen Wert hier speichern.</p><div class="advisor-inputs"><label>Aktueller Geräte-Sollwert (%)<input type="number" min="1" max="100" step="0.1" data-trial-input="pump-profile-value" ${oProfile?`value="${oProfile.value}"`:''} placeholder="z. B. 82"></label></div><label class="advisor-confirm"><input type="checkbox" data-trial-input="pump-profile-stable"> Dieser Wert und die übrigen Einstellungen waren seit mindestens 72 Stunden unverändert. Sonst frei lassen.</label><button type="button" data-advisor-action="pump-profile-save" ${!oJournal?.available||bLoading?'disabled':''}>Geräte-Sollwert speichern</button>`:`<small>Manuell bestätigt · ${escapeHtml(new Date(oProfile.recorded).toLocaleString('de-DE'))}</small><div class="advisor-actions"><button type="button" data-advisor-action="pump-profile-edit" ${bLoading?'disabled':''}>Einstellung aktualisieren</button></div>`}</div>`:'';
	const sHoldSettings=`<div class="advisor-hold-values"><span>Heizkreispumpe: ${oProfile?fnAdvisorValue(oProfile.value,'%'):'unverändert lassen'}</span>${(oGuide.settings||[]).map(c=>`<span>${escapeHtml(c.name)}: Neigung ${fnAdvisorFmt(c.slope)} · Niveau ${fnAdvisorSigned(c.level)} · Raum-Soll ${fnAdvisorValue(c.target,'°C')}</span>`).join('')}</div>`;
	const fnValue=(d,u)=>u==='K'?fnAdvisorSigned(d):fnAdvisorValue(d,u);
	const sMessage=`<p ${oGuide.message?'role="status" class="advisor-alert"':'hidden'}>${escapeHtml(oGuide.message||'')}</p>`;
	const sStorage=oJournal?.available===false?'<p class="advisor-alert">Lokaler Browserspeicher nicht verfügbar. Empfehlungen sind lesbar, aber ein Versuch kann nicht dauerhaft dokumentiert werden.</p>':'';
	const sLog=oJournal?.log?.length?`<div class="advisor-section"><button type="button" class="advisor-source-toggle" data-advisor-action="journal" aria-expanded="${oGuide.showLog}">Optimierungstagebuch (${oJournal.log.length}) ${oGuide.showLog?'▴':'▾'}</button>${oGuide.showLog?advisorTable(['Versuch','Wert','Entscheidung','Begründung','Datum'],oJournal.log.map(o=>[o.label,`${fnValue(o.from,o.unit)} → ${fnValue(o.to,o.unit)}`,({kept:'Beibehalten',reverted:'Zurückgestellt',cancelled:'Abgebrochen'})[o.decision]||'—',o.reason||'—',new Date(o.ended).toLocaleDateString('de-DE')])):''}</div>`:'';
	const sAbort='<button type="button" data-advisor-action="trial-cancel">Versuch abbrechen (ohne Bewertung)</button>';
	let sMain='';
	if(oT)
	{
		const sTitle=`${escapeHtml(oT.label)} · ${escapeHtml(fnValue(oT.from,oT.unit))} → ${escapeHtml(fnValue(oT.to,oT.unit))}`;
		if(oT.phase==='prepared')
		{
			sMain=`<div class="advisor-guidance"><small>Schritt 2 von 3 · Ausgangszustand gespeichert</small><h4>Änderung durchführen</h4><div class="advisor-trial-value">${sTitle}</div><p>${oT.kind==='pump'?'Manuell am Gerät den bestätigten, zulässigen Heizkreispumpen-Sollwert einstellen. Nicht die gemessene Modulation und nicht die Warmwasserpumpe.':'Niveau mit der vorhandenen Bedienung oder am Gerät auf den Testwert stellen.'} Alle anderen Parameter unverändert lassen. Prüfe den tatsächlichen Wert und bestätige erst dann.</p><div class="advisor-actions"><button type="button" class="advisor-primary" data-advisor-action="trial-confirm">Änderung durchgeführt</button>${sAbort}</div></div>`;
		}
		else if(oT.phase==='observing')
		{
			const iDue=oT.confirmed+TRIAL_SETTLE+TRIAL_OBSERVE;
			const bDue=Date.now()>=iDue;
			sMain=`<div class="advisor-guidance"><small>Schritt 3 von 3 · Beobachtungsphase</small><h4>${bDue?'Ergebnis auswerten':'Neue Einstellung beobachten'}</h4><div class="advisor-trial-value">${sTitle}</div><p>Bestätigt: ${escapeHtml(new Date(oT.confirmed).toLocaleString('de-DE'))}. Früheste Auswertung: ${escapeHtml(new Date(iDue).toLocaleString('de-DE'))} (24 h Einlaufzeit + 48 h Beobachtung).</p><p>Nur diesen Parameter verändern. Bei weiteren manuellen Änderungen Versuch ohne Bewertung beenden. Bei unzureichendem Komfort oder auffälligem Betrieb den vorherigen Wert wiederherstellen. Der Advisor läuft nicht im Hintergrund.</p>${oT.result?`<p class="advisor-advice">${escapeHtml(oT.result.reason)}</p>`:''}<div class="advisor-actions"><button type="button" class="advisor-primary" data-advisor-action="trial-review" ${!bDue||bLoading?'disabled':''}>Erneut analysieren</button><button type="button" data-advisor-action="trial-revert">Vorherigen Wert wiederhergestellt</button>${sAbort}</div></div>`;
		}
		else
		{
			const o=oT.result||{};
			sMain=`<div class="advisor-guidance"><small>Schritt 3 von 3 · Ergebnis</small><h4>${o.status==='revert'?'Vorherigen Wert wiederherstellen':o.status==='invalid'?'Versuch nicht bewertbar':o.recommendation==='keep-provisional'?'Testwert vorläufig beibehalten':o.recommendation==='reconsider'?'Vorherigen Wert erwägen':'Wirkung prüfen'}</h4><div class="advisor-trial-value">${sTitle}</div><p>${escapeHtml(o.reason||'Keine belastbare Bewertung.')}</p>${o.rooms?.length?`<p><strong>${o.rooms.filter(r=>r.hours>=24).length} vergleichbare Referenzräume.</strong> Messwerte im Detail ansehen.</p><details class="advisor-missing"><summary>Vorher-Nachher-Messwerte</summary>`:''}${o.rooms?.length?advisorTable(['Referenzraum','Vorher Ist−Soll','Nachher Ist−Soll','Vergleichszeit'],o.rooms.map(r=>[r.name,fnAdvisorSigned(r.before),fnAdvisorSigned(r.after),fnAdvisorValue(r.hours,'h',2)])):''}${o.flow?.hours?`<p>Durchfluss in ähnlichen Wetter-/Tageszeitgruppen: ${fnAdvisorValue(o.flow.before,'m³/h',3)} → ${fnAdvisorValue(o.flow.after,'m³/h',3)} (${fnAdvisorValue(o.flow.hours,'h',2)} Vergleichszeit). Ventilstellungen und Wärmeanforderung können abweichen.</p>`:''}${o.burnerBefore?.coverage>=90&&o.burnerAfter?.coverage>=90?`<p>Brenner (Heizung + Warmwasser): ${fnAdvisorFmt(o.burnerBefore.starts,1)} → ${fnAdvisorFmt(o.burnerAfter.starts,1)} Starts/24 h; ${fnAdvisorValue(o.burnerBefore.cycleMinutes,'min')} → ${fnAdvisorValue(o.burnerAfter.cycleMinutes,'min')} Ø kompletter Lauf. Nicht witterungsbereinigt.</p>`:''}${o.gasBefore||o.electricityBefore?`<div class="advisor-section"><small>Erfasste Zählerzunahmen pro 24 h · nicht witterungsbereinigt · mögliche Datenlücken/Resets</small>${advisorTable(['Verbrauch','Vorher','Nachher'],[['Gas',fnAdvisorValue(o.gasBefore?.perDay,o.gasBefore?.unit,3),fnAdvisorValue(o.gasAfter?.perDay,o.gasAfter?.unit,3)],['Strom',fnAdvisorValue(o.electricityBefore?.perDay,o.electricityBefore?.unit,3),fnAdvisorValue(o.electricityAfter?.perDay,o.electricityAfter?.unit,3)]])}<small>Ø Außen vorher/nachher: ${fnAdvisorValue(o.beforeOutdoor,'°C')} / ${fnAdvisorValue(o.afterOutdoor,'°C')}. Kein Nachweis einer Einsparung.</small></div>`:''}${o.rooms?.length?'</details>':''}<div class="advisor-actions">${o.status==='review'?'<button type="button" class="advisor-primary" data-advisor-action="trial-keep">Testwert beibehalten</button>':''}<button type="button" data-advisor-action="trial-revert">Vorherigen Wert wiederhergestellt</button>${sAbort}</div></div>`;
		}
	}
	else if(oReport)
	{
		const iProposal=oReport.curves.findIndex(o=>o.kind==='proposal'&&!advisorRejectedProposal(oJournal,o));
		const oRejected=oReport.curves.map(o=>advisorRejectedProposal(oJournal,o)).find(Boolean);
		const oP=oReport.curves[iProposal];
		const aCold=oReport.curves.flatMap(c=>c.rooms.filter(r=>r.hours>=24&&Number.isFinite(r.mean)&&r.mean<-.5).map(r=>`${r.name} (${fnAdvisorSigned(r.mean)})`));
		const aMissing=oReport.curves.flatMap(c=>c.rooms.filter(r=>r.missing).map(r=>`${r.name}: ${r.missing}`));
		if(!bStale && oPlan.kind==='wait')
			sMain=`<div class="advisor-guidance"><small>Dein nächster Schritt</small><h4>Einstellungen stabilisieren</h4><p class="advisor-advice">${escapeHtml(oPlan.reason)}</p>${sHoldSettings}<p><strong>Frühestens erneut analysieren:</strong> ${escapeHtml(new Date(oPlan.due).toLocaleString('de-DE'))}. Bis dahin keine weitere Änderung.</p></div>`;
		else if(!bStale && oP)
			sMain=`<div class="advisor-guidance"><small>Schritt 1 von 3 · Empfehlung</small><h4>Heizkurvenniveau testen · ${escapeHtml(oP.name)}</h4><div class="advisor-proposal"><small>Aktuell → Testwert</small><strong>${fnAdvisorSigned(oP.current)} → ${fnAdvisorSigned(oP.candidate)}</strong><span>Manuell über vorhandene Bedienung oder am Gerät.</span></div><p>${escapeHtml(oP.reason)}</p><label class="advisor-confirm"><input type="checkbox" data-trial-input="level-stable"> Alle manuellen Einstellungen (auch Pumpen-Sollwerte) waren in den letzten 72 Stunden unverändert.</label><button type="button" class="advisor-primary" data-advisor-action="trial-prepare" data-days="${iProposal}" ${!oJournal?.available?'disabled':''}>Test vorbereiten</button></div>`;
		else if(!bStale&&oPlan.kind==='proposal')
			sMain=`<div class="advisor-guidance"><small>Schritt 1 von 3 · Empfehlung</small><h4>Heizkreispumpe testen</h4><div class="advisor-proposal"><small>Geräte-Sollwert · aktuell → Testwert</small><strong>${fnAdvisorValue(oPlan.from,'%')} → ${fnAdvisorValue(oPlan.to,'%')}</strong><span>Manuell am Gerät · kontrollierter Test, kein berechnetes Optimum.</span></div><p>${escapeHtml(oPlan.reason)}</p><p>Heizkurve und Warmwasserpumpe unverändert lassen. Strömungsgeräusche und Komfort aller Räume kontrollieren.</p><label class="advisor-confirm"><input type="checkbox" data-trial-input="pump-suggested-stable"> Der Testwert ist laut Gerät zulässig; Ausgangswert und alle übrigen Einstellungen waren seit 72 Stunden unverändert. Ich kann den ursprünglichen Wert wiederherstellen.</label><button type="button" class="advisor-primary" data-advisor-action="pump-suggested-prepare" ${!oJournal?.available?'disabled':''}>Test vorbereiten</button></div>`;
		else if(!bStale&&oRejected)
			sMain=`<div class="advisor-guidance"><small>Erkenntnis aus einem früheren Versuch</small><h4>Test nicht sofort wiederholen</h4><p>Die gleiche Änderung wurde bereits wegen eines gemessenen Komfortverlusts zurückgestellt. Erst Wärmeverteilung und Referenzräume prüfen. ${escapeHtml(oRejected.reason||'')}</p></div>`;
		else
			sMain=`<div class="advisor-guidance"><small>Dein nächster Schritt</small><h4>${bStale?'Neu analysieren':oPlan.kind==='record'?'Pumpen-Sollwert hinterlegen':aCold.length?'Gezielt Wärmeverteilung prüfen':oReport.curves.some(o=>o.kind==='insufficient')?'Datenlage verbessern':'Einstellung vorerst belassen'}</h4><p class="advisor-advice">${bStale?'Analyse nicht mehr aktuell.':aCold.length?'Heizkurve und Pumpe zunächst unverändert lassen. Die betroffenen Räume erreichen ihr Soll nicht zuverlässig.':'Keine eindeutige globale Einstelländerung empfohlen.'}</p>${!bStale?sHoldSettings:''}${!bStale&&aCold.length?`<p><strong>Diese Räume prüfen:</strong> ${escapeHtml(aCold.join(', '))}. Am jeweiligen Thermostat prüfen, ob der eingestellte Sollwert zur gewünschten Temperatur passt und während der kalten Phasen eine Heizanforderung vorliegt. Bei aktiver Anforderung prüfen, ob die Heizfläche warm wird. Nicht ohne Prüfung die gesamte Heizkurve erhöhen.</p>`:''}${!bStale&&aMissing.length?`<details class="advisor-missing"><summary>Fehlende oder unzureichende Raumdaten (${aMissing.length})</summary><ul>${aMissing.map(s=>`<li>${escapeHtml(s)}</li>`).join('')}</ul><small>Bei Heizkörpern ohne elektronisches Thermostat ist fehlende Soll-Historie erwartbar. Nur Referenzräume mit eindeutigem Ist- und Sollwert automatisch auswerten; andere Räume manuell kontrollieren.</small></details>`:''}${!bStale&&(oReport.criticalOmitted??oReport.omitted)?'<p>Wesentliche Entitäten fehlen. Kürzeren Zeitraum wählen oder nicht benötigte manuelle Quellen entfernen.</p>':''}${!bStale?`<p><strong>Nächster Schritt:</strong> ${escapeHtml(oPlan.reason)}</p>`:''}</div>`;
		if(!bStale && oPlan.kind!=='wait' && oPlan.kind!=='proposal')
			sMain+=`<div class="advisor-section"><button type="button" class="advisor-source-toggle" data-advisor-action="pump-form" aria-expanded="${oGuide.pumpForm}">Eigenen Pumpentest dokumentieren ${oGuide.pumpForm?'▴':'▾'}</button>${oGuide.pumpForm?`<p>Der Advisor kann den Geräte-Sollwert nicht lesen. Trage die aktuelle Einstellung und deinen eigenen zulässigen Testwert ein (maximal 5 Prozentpunkte). Keine errechnete Drehzahlempfehlung. Für einen Test werden stabile Heizkurvenparameter und vergleichbare Referenzraumdaten benötigt.</p><div class="advisor-inputs"><label>Geräte-Sollwert aktuell (%)<input type="number" min="1" max="100" step="0.1" data-trial-input="from" placeholder="z. B. 82"></label><label>Eigener Testwert (%)<input type="number" min="1" max="100" step="0.1" data-trial-input="to" placeholder="z. B. 80"></label></div><label class="advisor-confirm"><input type="checkbox" data-trial-input="pump-stable"> Beide Werte sind am Gerät zulässig. Der aktuelle Wert und die übrigen Einstellungen galten unverändert während der letzten 72 Stunden.</label><button type="button" class="advisor-primary" data-advisor-action="pump-prepare" ${!oJournal?.available?'disabled':''}>Pumpentest vorbereiten</button>`:''}</div>`;
	}
	else if(oPlan.kind==='wait') sMain=`<div class="advisor-guidance"><small>Dein nächster Schritt</small><h4>Einstellungen stabilisieren</h4><p class="advisor-advice">${escapeHtml(oPlan.reason)}</p>${sHoldSettings}<p><strong>Frühestens erneut analysieren:</strong> ${escapeHtml(new Date(oPlan.due).toLocaleString('de-DE'))}. Bis dahin keine weitere Änderung.</p></div>`;
	else sMain='<div class="advisor-guidance"><small>Schritt 1 von 3</small><h4>Ausgangszustand analysieren</h4><p>Starte möglichst eine 7-Tage-Analyse. Der Advisor zeigt dir anschließend den nächsten sinnvollen Schritt und begründet ihn.</p></div>';
	return `${sMessage}${sStorage}${sMain}${sProfile}${sLog}<small class="advisor-journal-note">Versuche und zusammengefasste Vergleichsdaten bleiben lokal in diesem Browser, für diese Anlage und diesen HA-Benutzer. Kein automatischer Schreibzugriff auf die Heizung.</small>`;
}

// --- src/topology/layout.js ---
// A single heating surface needs less space than a double room. Reserve
// 132 units per surface so its symbol, inlet, outlet and valve never collide.
function minimumRoomWidth(oRoom)
{
	return Math.max(200, 132 * oRoom.emitters.length + 20);
}

function minimumRowWidth(aRooms, iGap)
{
	return aRooms.reduce((iTotal, oRoom) => iTotal + minimumRoomWidth(oRoom), 0) + Math.max(0, aRooms.length - 1) * iGap;
}

// Preserve the familiar three-room geometry. Only pack rows that need
// extra space, sharing any remaining width without shrinking the symbols.
function roomWidths(aRooms, iAvailable, iGap, iLegacyWidth)
{
	const aMinimum = aRooms.map(minimumRoomWidth);
	if (aRooms.length <= 3 && aMinimum.every((iWidth) => iWidth <= iLegacyWidth)) return aMinimum.map(() => iLegacyWidth);
	const iGaps = Math.max(0, aRooms.length - 1) * iGap;
	const iMinimum = aMinimum.reduce((iTotal, iWidth) => iTotal + iWidth, 0);
	const iTarget = aRooms.length > 3 ? iAvailable - iGaps : Math.min(iAvailable - iGaps, Math.max(iMinimum, aRooms.length * iLegacyWidth));
	const iExtra = Math.max(0, iTarget - iMinimum) / Math.max(1, aRooms.length);
	return aMinimum.map((iWidth) => iWidth + iExtra);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     buildLayout
// Date:         2026-12-23
// Return Value: object
// Comments:     Arrange configured manifolds; retain automatic legacy rows.
//               All positions depend on the configuration, not entity states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function buildLayout(aCircuits)
{
	const aGroups = aCircuits.map(groupStrands);
	const aStrands = aGroups.flat();
	const iCircuitInset = 54;
	const iRoomInset = 14;
	const iRoomGap = 8;
	const iLegacyRoomWidth = 326;
	const iMargins = 2 * (iCircuitInset + iRoomInset);
	const iBaseWidth = 3 * iLegacyRoomWidth + 2 * iRoomGap + iMargins;
	// Expand only if the actual heating surfaces and room labels require it.
	const iWidth = Math.max(iBaseWidth, ...aStrands.map((oStrand) => minimumRowWidth(oStrand.rooms, iRoomGap) + iMargins));
	const iCircuitWidth = iWidth - 2 * iCircuitInset;
	// Keep both collectors outside the circuit frame and clear of the SVG edge.
	const iCollectorInset = 34;
	const iSupplyX = iCollectorInset;
	const iReturnX = iWidth - iCollectorInset;
	// Compact return instrument sits above the common return. Only the
	// clearance to the first circuit frame remains below that pipe.
	const iMainReturnY = 400;
	let iY = iMainReturnY + 22;
	const aLayout = aCircuits.map((oCircuit, iCircuit) =>
	{
		const iCircuitTop = iY;
		const aRows = [];
		const bParameters = Boolean(oCircuit.room_target_entity || oCircuit.level_entity || oCircuit.slope_entity || Object.values(oCircuit.parameters || {}).some((oValue) => oValue.entity));
		iY += bParameters && iCircuit > 0 ? 242 : 46;
		for (const oStrand of aGroups[iCircuit])
		{
			const aRooms = oStrand.rooms;
			if (!aRooms.length) continue;
			const bManual = strandCount(oCircuit.strand_count) !== null;
			if (bManual) iY += 27;
			const iRowTop = iY;
			const iSupplyY = iRowTop + 73;
			const iReturnY = iRowTop + 223;
			const aWidths = roomWidths(aRooms, iCircuitWidth - 2 * iRoomInset, iRoomGap, iLegacyRoomWidth);
			let iNextX = iCircuitInset + iRoomInset;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = iNextX;
				const iRoomWidth = aWidths[iColumn];
				iNextX += iRoomWidth + iRoomGap;
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((iEmitterIndex, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitterIndex, x: iEmitterCenter, y: iRowTop + 143, width: iEmitterWidth };
				});
				return { index: oRoom.index, x: iX, y: iRowTop, width: iRoomWidth, height: 208, emitters: aEmitters };
			});
			aRows.push({ number: oStrand.number, name: oStrand.name, labelY: bManual ? iRowTop - 9 : null, supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts });
			iY = iReturnY + 25;
		}
		if (aRows.length === 0) iY += 52;
		const oLayout = { index: iCircuit, x: iCircuitInset, width: iCircuitWidth, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows };
		iY += 18;
		return oLayout;
	});
	return { width: iWidth, height: Math.max(480, iY), mainReturnY: iMainReturnY, supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout };
}

// --- src/components/svg.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     svgText
// Date:         2026-12-23
// Return Value: string
// Comments:     Safely construct SVG text labels.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function svgText(dX, dY, sText, sClass = 'label', sAnchor = 'start', iLimit = 45)
{
	return `<text x="${dX}" y="${dY}" class="${sClass}" text-anchor="${sAnchor}">${escapeHtml(shortLabel(sText, iLimit))}</text>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     infoGroup
// Date:         2026-12-23
// Return Value: string
// Comments:     Optional HA more-info target. Never invokes a control service.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function infoGroup(sEntity, sLabel, sContent)
{
	if (!sEntity)
	{
		return `<g><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
	}
	return `<g class="info-target" tabindex="0" role="button" aria-label="${escapeHtml(sLabel)}: Entitätsdetails" data-entity="${escapeHtml(sEntity)}"><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateClass
// Date:         2026-12-23
// Return Value: string
// Comments:     Distinguish an unavailable signal from a known inactive state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stateClass(bState)
{
	return bState === true ? 'state-active' : bState === false ? 'state-off' : 'state-unknown';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     German discrete-state label.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stateLabel(bState)
{
	return bState === true ? 'EIN' : bState === false ? 'AUS' : 'Unbekannt';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     surfaceDefinitions
// Date:         2026-12-23
// Return Value: string
// Comments:     Theme-aware, local vector materials. No image or network assets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function surfaceDefinitions()
{
	return `<defs>
		<linearGradient id="ht-panel-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-surface-top)"/><stop offset="1" stop-color="var(--ht-surface-bottom)"/></linearGradient>
		<linearGradient id="ht-boiler-front" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="var(--ht-boiler-front-light)"/><stop offset=".17" stop-color="var(--ht-boiler-front-mid)"/><stop offset=".84" stop-color="var(--ht-boiler-front-mid)"/><stop offset="1" stop-color="var(--ht-boiler-front-edge)"/></linearGradient>
		<linearGradient id="ht-boiler-coil" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="var(--ht-blue)"/><stop offset=".40" stop-color="var(--ht-blue)"/><stop offset=".60" stop-color="var(--ht-red)"/><stop offset="1" stop-color="var(--ht-red)"/></linearGradient>
		<linearGradient id="ht-boiler-display" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-boiler-display-top)"/><stop offset="1" stop-color="var(--ht-boiler-display-bottom)"/></linearGradient>
		<linearGradient id="ht-metal-face" x1="0" y1="0" x2="1" y2=".16"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".12" stop-color="var(--ht-metal-light)"/><stop offset=".32" stop-color="var(--ht-metal-mid)"/><stop offset=".77" stop-color="var(--ht-metal-mid)"/><stop offset=".93" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-lid-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-room-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-room-top)"/><stop offset="1" stop-color="var(--ht-room-bottom)"/></linearGradient>
		<linearGradient id="ht-hot-fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--ht-hot-edge)"/><stop offset=".5" stop-color="var(--ht-hot-light)"/><stop offset="1" stop-color="var(--ht-hot-edge)"/></linearGradient>
		<linearGradient id="ht-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9520"/><stop offset=".42" stop-color="#f55a0c"/><stop offset="1" stop-color="#c62c06"/></linearGradient>
		<linearGradient id="ht-flame-tongue" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb325"/><stop offset=".55" stop-color="#ff790a"/><stop offset="1" stop-color="#ed4508"/></linearGradient>
		<linearGradient id="ht-flame-core" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff5bc"/><stop offset=".55" stop-color="#ffe05a"/><stop offset="1" stop-color="#ffab0c"/></linearGradient>
		<radialGradient id="ht-pump-face"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".74" stop-color="var(--ht-metal-mid)"/><stop offset=".88" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></radialGradient>
	</defs>`;
}

// --- src/components/parameter.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterControl
// Date:         2026-12-23
// Return Value: string
// Comments:     Compact SVG setpoint with optional accessible step buttons.
//               The displayed value is always the last confirmed HA state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parameterControl(iX, iY, iWidth, sLabel, sKey, oValue, bCompact = false, bInline = false)
{
	const iHeight = bCompact ? 38 : bInline ? 42 : 34;
	const iButton = bCompact ? 36 : bInline ? 42 : 36;
	const sValue = formatValue(oValue, 3);
	const sButtons = oValue?.write ? [-1, 1].map((iDirection) =>
	{
		const bAllowed = Boolean(parameterChange(oValue, iDirection));
		const iLeft = iDirection < 0 ? -iWidth / 2 : iWidth / 2 - iButton;
		const sAction = iDirection < 0 ? 'verringern' : 'erhöhen';
		return `<g class="parameter-button${bAllowed ? '' : ' disabled'}" data-parameter="${escapeHtml(sKey)}" data-direction="${iDirection}" role="button" tabindex="${bAllowed ? 0 : -1}" aria-disabled="${!bAllowed}" aria-label="${escapeHtml(sLabel)} ${sAction}"><title>${escapeHtml(sLabel)} ${sAction}</title><rect x="${iLeft}" y="${-iHeight / 2}" width="${iButton}" height="${iHeight}" rx="4"/>${svgText(iLeft + iButton / 2, 5, iDirection < 0 ? '−' : '+', 'parameter-sign', 'middle')}</g>`;
	}).join('') : '';
	const sTitle = oValue?.pending ? 'Warte auf Bestätigung von Home Assistant' : oValue?.error || sLabel;
	return `<g class="parameter-control${oValue?.pending ? ' pending' : ''}${oValue?.error ? ' parameter-error' : ''}" data-setting="${escapeHtml(sKey)}" transform="translate(${iX} ${iY})"><title>${escapeHtml(sTitle)}</title><rect class="parameter-body" x="${-iWidth / 2}" y="${-iHeight / 2}" width="${iWidth}" height="${iHeight}" rx="5"/>${bCompact || bInline ? '' : svgText(0, -iHeight / 2 - 7, sLabel, 'tiny muted', 'middle')}${infoGroup(oValue?.entity, sLabel, svgText(0, 5, `${bCompact ? 'Soll ' : ''}${sValue}${oValue?.pending ? ' …' : oValue?.error ? ' !' : ''}`, bCompact ? 'parameter-value storage-value' : 'parameter-value', 'middle', 24))}${sButtons}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     circuitParameterPanel
// Date:         2026-12-23
// Return Value: string
// Comments:     Three compact labeled rows; no controls for unbound entities.
//               First circuit sits in the header, others in their own section.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function circuitParameterPanel(oCircuit, iIndex, iX, iY, iWidth)
{
	const aParameters = [['room', 'Raum-Soll'], ['level', 'Verschiebung'], ['slope', 'Neigung']];
	const aRows = aParameters.filter(([sKey]) => oCircuit.parameters[sKey]?.entity);
	if (!aRows.length) return '';
	const iHeight = 38 + aRows.length * 50;
	const iControlWidth = 156;
	return `<g class="circuit-parameters" data-circuit="${iIndex}"><rect class="settings-panel" x="${iX}" y="${iY}" width="${iWidth}" height="${iHeight}" rx="6"/>${svgText(iX + 13, iY + 25, `${oCircuit.name} · Heizkurve`, 'settings-heading', 'start', 35)}${aRows.map(([sKey, sLabel], iRow) => {
		const iCenterY = iY + 54 + iRow * 50;
		return `<g class="settings-row"><path class="settings-rule" d="M${iX + 13} ${iCenterY + 24} H${iX + iWidth - 12}"/>${svgText(iX + 13, iCenterY + 5, sLabel, 'settings-label')}${parameterControl(iX + iWidth - iControlWidth / 2 - 12, iCenterY, iControlWidth, sLabel, `${iIndex}.${sKey}`, oCircuit.parameters[sKey], false, true)}</g>`;
	}).join('')}</g>`;
}

// --- src/animation/flow.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual speed only, not a physical velocity calculation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function flowDuration(dFlowLph)
{
	return clamp(2.7 - (Number.isFinite(dFlowLph) ? dFlowLph : 0) / 750, 0.45, 2.7);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pumpDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual rotational speed; the pump is independently switched.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pumpDuration(oModulation)
{
	return clamp(3.2 - (oModulation?.value ?? 25) * 0.026, 0.55, 3.2);
}

// --- src/components/pipe.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipe
// Date:         2026-12-23
// Return Value: string
// Comments:     Draw directional pipes. Animation requires measured flow.
//               Branch motion is schematic at fixed speed when enabled.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pipe(sPath, sType, bActive = false, dFlow = null, bAnimate = false, bBridge = false, bSchematic = false, bBranch = false)
{
	const sClass = `pipe ${sType}${bActive ? ' conducting' : ''}`;
	return `<g>${bBridge ? `<path class="pipe-bridge" d="${sPath}"/>` : ''}<path class="pipe-rim ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/><path class="${sClass}" d="${sPath}"/><path class="pipe-shine ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/>${bActive && bAnimate && (bBranch || Number.isFinite(dFlow)) ? `<path class="flow-motion${bSchematic ? ' schematic' : ''}${bBranch ? ' branch-motion' : ''}" d="${sPath}" style="--flow-duration:${bBranch ? '2.20' : flowDuration(dFlow).toFixed(2)}s"/>` : ''}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     junction
// Date:         2026-12-23
// Return Value: string
// Comments:     A filled junction explicitly indicates a hydraulic connection.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function junction(iX, iY, sType, bActive = false)
{
	return `<circle cx="${iX}" cy="${iY}" r="5" class="junction ${sType}${bActive ? ' conducting' : ''}"/>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipeCrossingMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Leave a transparent clearance on the underpassing pipe.
//               The continuous overpassing return has no junction here.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pipeCrossingMask(iX, iY, iWidth, iHeight)
{
	return `<defs><mask id="ht-heating-supply-crossing" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><rect class="pipe-crossing-cutout" x="${iX - 6.5}" y="${iY - 12}" width="13" height="24" fill="black"/></mask></defs>`;
}

// --- src/components/measurement.js ---
const FLOW_METER_RADIUS = 13;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     inlineMeterMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Interrupt all visible pipe layers behind the transparent meter.
//               The measured path, flow animation and topology stay unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function inlineMeterMask(dX, dY, iWidth, iHeight)
{
	return `<defs><mask id="ht-inline-meter-cutout" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><circle class="inline-meter-cutout" cx="${dX}" cy="${dY}" r="${FLOW_METER_RADIUS}" fill="black"/></mask></defs>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     instrumentSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Schematic hydraulic instrument marks. Temperature and pressure
//               have a measuring connection; the flow meter is inline.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function instrumentSymbol(dX, dPipeY, bBelow, sKind)
{
	const bInline = sKind === 'flow';
	const dRadius = bInline ? FLOW_METER_RADIUS : 12;
	const dCenterY = bInline ? dPipeY : dPipeY + (bBelow ? 17 : -17);
	const sLeader = bInline ? '' : `<path class="instrument-leader" d="M${dX} ${dPipeY} V${dCenterY + (bBelow ? -dRadius : dRadius)}"/><circle class="instrument-tap" cx="${dX}" cy="${dPipeY}" r="2.6"/>`;
	let sMark;
	if (sKind === 'pressure')
	{
		sMark = '<path class="instrument-mark pressure-arrow" d="M-7 7 L5.7 -5.7"/><path class="instrument-arrowhead" d="M7.5 -7.5 L0.5 -5.8 L5.8 -0.5 Z"/>';
	}
	else if (bInline)
	{
		// Upper and lower arcs bow toward the centre, as in the supplied
		// reference. The external pipe terminates at the circular outline.
		sMark = '<path class="instrument-mark flow-arc" d="M-9 -9.38 Q0 0.6 9 -9.38"/><path class="instrument-mark flow-arc" d="M-9 9.38 Q0 -0.6 9 9.38"/>';
	}
	else
	{
		sMark = '<g transform="translate(-1 0)"><path class="instrument-mark thermometer" d="M-2.5 2 V-6.5 A2.5 2.5 0 0 1 2.5 -6.5 V2 A4.2 4.2 0 1 1 -2.5 2 Z"/><path class="instrument-mark thermometer-column" d="M0 -3.5 V6"/><circle class="instrument-mercury" cx="0" cy="6" r="1.8"/><path class="instrument-mark thermometer-ticks" d="M5.2 -6 H7.3 M5.2 -2 H6.8"/></g>';
	}
	return `${sLeader}<g class="instrument-symbol" data-instrument="${sKind}" transform="translate(${dX} ${dCenterY})"><circle class="instrument-bubble" cx="0" cy="0" r="${dRadius}"/>${sMark}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     measurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Preserve entity, measured value and pipe position while using
//               the corresponding schematic measurement symbol.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function measurement(dX, dPipeY, sLabel, oValue, iDigits = 1, sColor = '', bBelow = false, sKind = 'temperature')
{
	const dLabelY = bBelow ? dPipeY + 53 : dPipeY - 72;
	const dValueY = dLabelY + (bBelow ? 34 : 32);
	return infoGroup(oValue?.entity, `${sLabel}: ${formatValue(oValue, iDigits)}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}">${instrumentSymbol(dX, dPipeY, bBelow, sKind)}${svgText(dX, dLabelY, sLabel, 'metric-label muted', 'middle', 24)}${svgText(dX, dValueY, formatValue(oValue, iDigits), `value metric-value ${sColor}`, 'middle', 20)}</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     compactReturnMeasurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Place the return thermometer, caption and reading side by side
//               above the common return, aligned to the right-hand collector.
//               Keep the actual measuring tap, entity and original sensor value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function compactReturnMeasurement(dX, dPipeY, oValue)
{
	const dBaselineY = dPipeY - 13;
	const sValue = formatValue(oValue, 1);
	return infoGroup(oValue?.entity, `Rücklauf: ${sValue}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}" data-layout="compact-return">${instrumentSymbol(dX, dPipeY, false, 'temperature')}${svgText(dX + 20, dBaselineY, 'Rücklauf', 'metric-label muted', 'start', 24)}${svgText(dX + 103, dBaselineY, sValue, 'value metric-value cool-text return-value', 'start', 20)}</g>`);
}

// --- src/components/boiler.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Shared boiler and external pipe connection coordinates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerPorts()
{
	return { supply: { x: 374, y: 130 }, return: { x: 374, y: 220 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerEnergy
// Comments:     Fit comparison into the existing 51-unit readout panel.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerEnergy(oValue, iX, sLabel, sColor, bCompare)
{
	if (!oValue.entity) return '';
	if (!bCompare) return infoGroup(oValue.entity, sLabel, `<g class="boiler-energy">${svgText(iX, 269, sLabel, 'tiny muted', 'middle')}${svgText(iX, 293, formatValue(oValue, 2), `energy-reading ${sColor}`, 'middle')}</g>`);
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
function boiler(oConfig, oData)
{
	const bActive = oData.burner === true;
	const bFlow = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const bCompare = oConfig.show_energy_comparison && Boolean(oData.gas.entity || oData.electricity.entity);
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? 'Anlagendaten fehlen' : oAvailability.state === 'partial' ? 'Anlagendaten unvollständig' : '';
	const sAvailabilityDetails = oAvailability.missing.length ? `Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// Six passes in the right half of the device, with both ends on the
	// same side. The path starts at the return port, so the travelling
	// dashes follow the water towards the pump. Colour is schematic.
	const sCoil = `M${oPorts.return.x} ${oPorts.return.y} H240 Q231 220 231 211 Q231 202 240 202 H327 Q336 202 336 193 Q336 184 327 184 H240 Q231 184 231 175 Q231 166 240 166 H327 Q336 166 336 157 Q336 148 327 148 H240 Q231 148 231 139 Q231 130 240 130 H${oPorts.supply.x}`;
	const sCoilClass = `boiler-heat-exchanger${bFlow ? ' conducting' : ''}`;
	const sHeatExchanger = `<g class="${sCoilClass}" data-flow="${bFlow ? 'measured' : oData.flowing === false ? 'stopped' : 'unknown'}" data-primary-inlet="lower-return" data-primary-outlet="upper-supply">
		<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
		<path class="boiler-coil-edge" d="${sCoil}"/><path class="boiler-coil-tube" d="${sCoil}"/><path class="boiler-coil-light" d="${sCoil}"/>
		${bFlow && bAnimate && Number.isFinite(oData.flowLph) ? `<path class="flow-motion boiler-flow-motion" d="${sCoil}" style="--flow-duration:${flowDuration(oData.flowLph).toFixed(2)}s"/>` : ''}
		<circle class="boiler-port" cx="${oPorts.return.x}" cy="${oPorts.return.y}" r="5"/><circle class="boiler-port" cx="${oPorts.supply.x}" cy="${oPorts.supply.y}" r="5"/>
	</g>`;
	// Five layered paths share a fixed baseline; only the individual flame
	// tongues move. No geometry changes are driven by sensor updates.
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(106 89)">
		<path class="flame-outer" d="M32 2 C40 12 38 23 48 31 C52 25 51 20 50 16 C64 31 66 44 59 55 C53 65 43 68 32 68 C13 68 2 57 4 43 C5 33 12 26 17 20 C15 30 18 34 21 37 C23 22 33 15 32 2Z"/>
		<path class="flame-tongue flame-left" d="M30 66 C12 66 5 54 8 43 C10 35 16 32 18 23 C20 36 29 40 29 49 C32 44 34 40 33 33 C45 48 42 61 30 66Z"/>
		<path class="flame-tongue flame-right" d="M37 67 C25 60 28 51 35 42 C43 32 45 26 43 17 C55 29 56 39 53 46 C59 43 61 38 61 34 C67 52 57 66 37 67Z"/>
		<path class="flame-middle" d="M32 17 C39 30 34 37 44 45 C48 50 50 57 45 62 C39 69 22 69 18 59 C15 50 23 44 24 37 C28 41 29 45 29 48 C34 38 31 28 32 17Z"/>
		<path class="flame-inner" d="M32 39 C34 47 43 53 39 61 C35 69 24 67 24 59 C24 52 30 47 32 39Z"/>
	</g>`;
	// A wall-mounted appliance: bevelled enclosure, recessed status display,
	// and a separate energy readout. The physical outline and ports stay fixed.
	return `<g class="boiler-component">
		<rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="290" rx="9"/>
		<rect class="boiler-front" x="53" y="29" width="314" height="276" rx="7"/>
		<path class="boiler-case-highlight" d="M59 37 Q59 34 64 34 H356"/>
		<path class="boiler-case-edge" d="M370 37 V296 Q370 308 358 308 H62"/>
		${svgText(210, 57, oConfig.boiler_name || 'Wärmeerzeuger', 'heading boiler-heading', 'middle', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(210, 75, sAvailability, 'tiny state-unknown', 'middle', 36)}</g>
		<rect class="boiler-display-rim" x="62" y="81" width="296" height="162" rx="9"/>
		<rect class="boiler-display" x="66" y="85" width="288" height="154" rx="6"/>
		<path class="boiler-display-divider" d="M210 95 V229"/>
		${infoGroup(oConfig.entities.burner, `Brenner: ${stateLabel(oData.burner)}`, sFlame + svgText(138, 181, 'Brenner', 'label boiler-label', 'middle') + svgText(138, 200, oData.burner === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${infoGroup(oData.burnerModulation.entity, 'Brennermodulation', svgText(138, 231, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle'))}
		${infoGroup(oConfig.entities.heating_enabled, `Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}"><circle class="heating-permission-dot ${stateClass(oData.heatingEnabled)}" cx="224" cy="100" r="4"/>${svgText(288, 105, 'Raumheizung', 'label boiler-label heating-permission-label', 'middle')}${svgText(288, 118, oData.heatingEnabled === null ? 'Unbekannt' : '', 'value boiler-state state-exception state-unknown heating-permission-warning', 'middle')}</g>`)}
		${sHeatExchanger}
		<rect class="energy-panel" x="62" y="${bCompare ? 246 : 251}" width="296" height="${bCompare ? 56 : 51}" rx="6"/><path class="component-divider" d="M210 ${bCompare ? 252 : 257} V296"/>
		${boilerEnergy(oData.gas, 138, 'Gas heute', 'warm-text', oConfig.show_energy_comparison)}
		${boilerEnergy(oData.electricity, 282, 'Strom heute', 'cool-text', oConfig.show_energy_comparison)}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}

// --- src/components/pump.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pump
// Date:         2026-12-23
// Return Value: string
// Comments:     Fixed hydraulic delivery triangle pointing in flow direction.
//               A separate rotating ring indicates pump operation without
//               rotating the functional symbol itself.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pump(oConfig, oData, iX, iY)
{
	const sSpin = oData.pump === true ? ' spinning' : '';
	const sSymbol = `<g class="pump-symbol" transform="translate(${iX} ${iY})"><circle class="pump-body" r="24"/><path class="pump-direction${oData.pump === true ? ' running' : ''}" d="M-11 -14 L19 0 L-11 14 Z"/><g class="pump-rotor${sSpin}" style="--pump-duration:${pumpDuration(oData.pumpModulation).toFixed(2)}s"><circle class="pump-motion-ring" r="19"/></g></g>`;
	const sLabel = svgText(iX, iY - 38, 'Pumpe', 'label pump-label', 'middle') + svgText(iX, iY - 58, oData.pump === null ? 'Unbekannt' : '', 'state-exception state-unknown', 'middle');
	return infoGroup(oConfig.entities.pump, `Umwälzpumpe: ${stateLabel(oData.pump)}`, sSymbol + sLabel) + infoGroup(oData.pumpModulation.entity, 'Pumpenmodulation', svgText(iX, iY + 51, formatValue(oData.pumpModulation, 1, 1), 'value', 'middle'));
}

// --- src/components/storage-tank.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storagePorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Primary-side connections for the owner's schematic: hot
//               supply enters low on the left; cooler return exits high right.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function storagePorts(iX)
{
	return { inlet: { x: iX, y: 272 }, outlet: { x: iX + 190, y: 176 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storageTank
// Date:         2026-12-23
// Return Value: string
// Comments:     Indirect cylinder with a continuous primary-side heat exchanger.
//               The red/blue change denotes supply/return, not a measured
//               temperature gradient. No assumed potable-water connections.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function storageTank(oConfig, oData, iX, bFlow, bAnimate)
{
	const oPorts = storagePorts(iX);
	const iCenter = iX + 95;
	const sStatus = oData.charge === true ? 'Ladung aktiv' : oData.charge === false ? 'Keine Ladung' : 'Ladezustand unbekannt';
	const sSupply = `M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 152} Q${iX + 166} 272 ${iX + 166} 260 Q${iX + 166} 248 ${iX + 152} 248 H${iX + 38} Q${iX + 24} 248 ${iX + 24} 236 Q${iX + 24} 224 ${iX + 38} 224 H${iCenter}`;
	const sReturn = `M${iCenter} 224 H${iX + 152} Q${iX + 166} 224 ${iX + 166} 212 Q${iX + 166} 200 ${iX + 152} 200 H${iX + 38} Q${iX + 24} 200 ${iX + 24} 188 Q${iX + 24} 176 ${iX + 38} 176 H${oPorts.outlet.x}`;
	return `<g class="storage-component">
		<path class="tank-vessel" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		<path class="tank-lid" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 Q${iCenter} 68 ${iX} 38 Z"/><path class="tank-seam" d="M${iX} 38 Q${iCenter} 68 ${iX + 190} 38"/><path class="tank-bottom" d="M${iX} 307 Q${iCenter} 337 ${iX + 190} 307 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		${infoGroup(oData.storageTemperature.entity, 'Speichertemperatur', svgText(iCenter, 94, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${oData.storageTarget.write ? parameterControl(iCenter, 132, 166, 'Warmwasser-Soll', 'storage', oData.storageTarget, true) : infoGroup(oData.storageTarget.entity, 'Speicher-Sollwert', svgText(iCenter, 133, `Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<g class="storage-coil ${oData.charge === true ? 'charging' : ''}" data-primary-inlet="lower" data-primary-outlet="upper">
			<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus</title>
			<g class="coil-inlet">${pipe(sSupply, 'supply', bFlow, oData.flowLph, bAnimate)}</g>
			<g class="coil-outlet">${pipe(sReturn, 'return', bFlow, oData.flowLph, bAnimate)}</g>
		</g>
		<circle class="hydraulic-port" cx="${oPorts.inlet.x}" cy="${oPorts.inlet.y}" r="5"/>
		<circle class="hydraulic-port" cx="${oPorts.outlet.x}" cy="${oPorts.outlet.y}" r="5"/>
		${oData.charge !== true && oData.charge !== false ? svgText(iCenter, 356, sStatus, `storage-status ${stateClass(oData.charge)}`, 'middle', 27) : ''}
		${infoGroup(oConfig.entities.charge, `Warmwasserladung: ${sStatus}`, svgText(iCenter, 301, oConfig.storage_name, 'storage-name', 'middle', 20))}
	</g>`;
}

// --- src/components/emitters.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Explicit geometry shared by emitter and external branch pipes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterPorts(oPosition)
{
	return { inlet: { x: oPosition.x - 48, y: oPosition.y - 15.6 }, outlet: { x: oPosition.x + 48, y: oPosition.y + 15.6 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Radiator with top/bottom connections or continuous floor loop.
//               Color indicates the local heating request, independently of plant flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterSymbol(oEmitter, oPosition)
{
	const iX = oPosition.x;
	const iY = oPosition.y;
	const oPorts = { inlet: { x: iX - 40, y: iY - 13 }, outlet: { x: iX + 40, y: iY + 13 } };
	const sKind = oEmitter.kind;
	const bRequested = sKind === 'request' || sKind === 'estimate';
	const sStatusClass = sKind === 'unknown' ? 'state-unknown' : sKind === 'unmonitored' ? 'state-unmonitored' : bRequested ? 'state-active' : 'state-off';
	const sStatus = sKind === 'unknown' ? '?' : '';
	const sSurfaceClass = `surface ${bRequested ? 'requested' : ''}`;
	let sSymbol;
	if (oEmitter.type === 'floor')
	{
		const sCoil = 'M-40 -13 H-35 Q-30 -13 -30 -8 V5 A7.5 7.5 0 0 0 -15 5 V-5 A7.5 7.5 0 0 1 0 -5 V5 A7.5 7.5 0 0 0 15 5 V-5 A7.5 7.5 0 0 1 30 -5 V9 Q30 13 34 13 H40';
		sSymbol = `<rect class="floor-body" x="${iX - 40}" y="${iY - 21}" width="80" height="42" rx="5"/><rect class="emitter-inset" x="${iX - 36}" y="${iY - 17}" width="72" height="34" rx="3"/><g transform="translate(${iX} ${iY})"><path class="floor-coil-rim" d="${sCoil}"/><path class="floor-coil" d="${sCoil}"/><path class="floor-coil-shine" d="${sCoil}"/></g>`;
	}
	else
	{
		const sFins = Array.from({ length: 8 }, (_, iIndex) => `<rect class="radiator-fin" x="${iX - 33 + iIndex * (60 / 7)}" y="${iY - 15}" width="6" height="30" rx="2"/>`).join('');
		sSymbol = `<rect class="radiator-body" x="${iX - 40}" y="${iY - 20}" width="80" height="40" rx="5"/><path class="radiator-manifold" d="M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 30} M${iX - 30} ${iY + 13} H${oPorts.outlet.x}"/>${sFins}`;
	}
	return infoGroup(sKind === 'unmonitored' ? '' : oEmitter.entity || oEmitter.switch_entity, `${oEmitter.name}: ${oEmitter.status} (kein Durchflussnachweis)`, `<g class="${sSurfaceClass}" data-emitter-state="${sKind}" transform="translate(${iX} ${iY}) scale(1.2) translate(${-iX} ${-iY})">${sSymbol}</g>${svgText(iX - (oEmitter.type === 'floor' ? 5 : 0), iY + 45, oEmitter.name, 'emitter-label', 'middle', 17)}${svgText(iX, iY - 33, sStatus, `emitter-status ${sStatusClass}`, 'middle', 20)}<title>${escapeHtml(oEmitter.name)} · ${escapeHtml(oEmitter.status)} · schematisch</title>`);
}

// --- src/components/valve.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     changeoverValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Conventional three-port functional symbol: common inlet left,
//               cylinder branch above, heating branch below. Position is a
//               model derived from the charging bit, not valve feedback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function changeoverValve(sEntity, sRoute, iX, iY)
{
	const sHeating = sRoute === 'heating' ? ' selected' : '';
	const sStorage = sRoute === 'storage' ? ' selected' : '';
	return infoGroup(sEntity, 'Dreiwege-Umschaltventil (Ladezustand)', `<g class="changeover-valve" data-route="${sRoute}">
		<g transform="translate(${iX} ${iY})">
			<path class="valve-port common${sRoute === 'unknown' ? '' : ' selected'}" d="M-15 -8 L0 0 L-15 8 Z"/>
			<path class="valve-port storage${sStorage}" d="M-8 -15 L0 0 L8 -15 Z"/>
			<path class="valve-port heating${sHeating}" d="M-8 15 L0 0 L8 15 Z"/>
		</g>
	</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Functional open/closed indication inferred from the request or
//               switch output, never a measured valve position.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterValve(oEmitter, iX, iY)
{
	if (oEmitter.kind === 'unmonitored')
	{
		return `<g class="emitter-valve unmonitored" data-valve-state="unmonitored" transform="translate(${iX} ${iY})"><title>Ventilstellung nicht überwacht</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/></g>`;
	}
	const sState = oEmitter.kind === 'unknown' ? 'unknown' : oEmitter.kind === 'off' ? 'closed' : 'open';
	const sLabel = sState === 'open' ? 'Auf (abgeleitet)' : sState === 'closed' ? 'Zu (abgeleitet)' : 'Stellung unbekannt';
	return `<g class="emitter-valve ${sState}" data-valve-state="${sState}" transform="translate(${iX} ${iY})"><title>${sLabel}; keine Stellungsrückmeldung</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/><path class="valve-actuator-stem" d="M0 0 H-9"/><rect class="valve-actuator" x="-15" y="-4" width="6" height="8"/><path class="valve-indicator" d="${sState === 'open' ? 'M0 -9 V9' : sState === 'closed' ? 'M-8 0 H8' : 'M-3 -3 L3 3 M3 -3 L-3 3'}"/></g>`;
}

// --- src/topology/render.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderTopology
// Date:         2026-12-23
// Return Value: string
// Comments:     Build a closed, schematic hydraulic loop with separate supply
//               and return. Branch animations require measured circuit flow and demand.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderTopology(oConfig, oData)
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
	const aContent = [surfaceDefinitions(), inlineMeterMask(dFlowMeterX, iCommonSupplyY, iWidth, oLayout.height), pipeCrossingMask(iBoilerReturnRiserX, iSupplyY, iWidth, oLayout.height)];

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
		if (aRows.length) aContent.push(junction(iReturnJoinX, iReturnY, 'return', bStorage || bHeating));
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
	aContent.push(measurement(iMetricFirst, iCommonSupplyY, 'Vorlauf', oData.supply, 1, 'warm-text'));
	aContent.push(measurement(dFlowMeterX, iCommonSupplyY, 'Volumenstrom', oData.flow, 3, '', false, 'flow'));
	aContent.push(measurement(iMetricFirst + dMetricGap * 2, iCommonSupplyY, 'Anlagendruck', oData.pressure, 2, '', false, 'pressure'));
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
		if (oCircuit.pumpEntity) aCircuitLabels.push(`Pumpe ${stateLabel(oCircuit.pump)}`);
		if (oCircuit.flow.entity) aCircuitLabels.push(`Durchfluss ${formatValue(oCircuit.flow, 3)}`);
		if (oCircuit.supply.entity) aCircuitLabels.push(`VL ${formatValue(oCircuit.supply)}`);
		if (oCircuit.return.entity) aCircuitLabels.push(`RL ${formatValue(oCircuit.return)}`);
		aContent.push(svgText(oCircuitLayout.x + oCircuitLayout.width - 17, oCircuitLayout.top + 29, aCircuitLabels.join('  ·  '), 'tiny muted', 'end', 90));
		if (oCircuitLayout.parameters && oCircuitLayout.index > 0)
		{
			aContent.push(circuitParameterPanel(oCircuit, oCircuitLayout.index, iWidth - 385, oCircuitLayout.top + 38, 320));
		}
		if (!oCircuitLayout.rows.length)
		{
			aContent.push(svgText(iWidth / 2, oCircuitLayout.top + (oCircuitLayout.parameters && oCircuitLayout.index > 0 ? 250 : 83), 'Noch keine Räume konfiguriert', 'label muted', 'middle'));
		}
		for (const oRow of oCircuitLayout.rows)
		{
			if (oRow.labelY !== null) aContent.push(svgText(oCircuitLayout.x + 14, oRow.labelY, oRow.name, 'tiny muted strand-label', 'start', 48));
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
				const sActual = `Ist ${formatValue(oRoom.actual)}`;
				const sTarget = `Soll ${formatValue(oRoom.target)}`;
				const sTemperature = bSplitTemperature ?
					svgText(iCenter, oRoomLayout.y + 44, sActual, 'room-temperature compact-room-temperature', 'middle', 24) +
					svgText(iCenter, oRoomLayout.y + 61, sTarget, 'room-temperature compact-room-temperature', 'middle', 24) :
					svgText(iCenter, oRoomLayout.y + 54, `${sActual}${bTarget ? `  /  ${sTarget}` : ''}`, 'room-temperature', 'middle', 42);
				aContent.push(infoGroup(oRoom.actual?.entity || (bTarget ? oRoom.target?.entity : ''), bTarget ? 'Raumtemperatur und Sollwert' : 'Raumtemperatur', sTemperature));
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
					aContent.push(`<g class="emitter-branch" data-branch-state="${bBranch ? 'modeled' : 'idle'}"><title>Schematischer Teilstrom, nicht gemessen</title>` +
						pipe(`M${iIn} ${oRow.supplyY} V${oPorts.inlet.y} H${oPorts.inlet.x}`, 'supply', bBranch, null, bAnimate, false, true, true) +
						pipe(`M${oPorts.outlet.x} ${oPorts.outlet.y} H${iOut} V${oRow.returnY}`, 'return', bBranch, null, bAnimate, false, true, true) +
						junction(iIn, oRow.supplyY, 'supply', bBranch) + junction(iOut, oRow.returnY, 'return', bBranch) +
						emitterValve(oEmitter, iIn, oRow.supplyY + 15) + '</g>');
					aContent.push(emitterSymbol(oEmitter, oEmitterLayout));
				}
			}
		}
	}
	if (!oLayout.circuits.length && !oConfig.show_storage) aContent.push(svgText(iWidth / 2, 453, 'Noch keine Heizkreise oder Heizflächen konfiguriert', 'label muted', 'middle'));
	return `<svg class="topology" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iWidth} ${oLayout.height}" role="group" aria-label="Hydraulisches Anlagenbild" style="--ht-diagram-min-width:${Math.round(iWidth * 0.65)}px">${aContent.join('')}</svg>`;
}

// --- src/styles/generated.js ---
// Generated by tools/build.mjs; edit CSS sources instead.
const CARD_CSS = ":host {\n\t--ht-bg: var(--ha-card-background, var(--card-background-color, #fff));\n\t--ht-text: var(--primary-text-color, #25313b);\n\t--ht-muted: var(--secondary-text-color, #64717e);\n\t--ht-line: #b7c0c7;\n\t--ht-panel: #e8edf0;\n\t--ht-component: #f0f3f5;\n\t--ht-room: #fafbfc;\n\t--ht-pipe-idle: #8c959f;\n\t--ht-red: #be4d36;\n\t--ht-blue: #2874ad;\n\t--ht-warm-text: #a63e2a;\n\t--ht-cool-text: #23689a;\n\t--ht-active: #24784b;\n\t--ht-unknown: #8b681f;\n\t--ht-demand: #8c5521;\n\t--ht-rotor: #586976;\n\t--ht-meter: #c1cbd2;\n\tdisplay: block;\n\tfont-family: var(--paper-font-body1_-_font-family, system-ui, sans-serif);\n\tcolor: var(--ht-text);\n}\n.shell.dark {\n\t--ht-bg: #171b20;\n\t--ht-text: #e0e6eb;\n\t--ht-muted: #a6b0bb;\n\t--ht-line: #465360;\n\t--ht-panel: #202831;\n\t--ht-component: #2a333c;\n\t--ht-room: #1b222a;\n\t--ht-pipe-idle: #68737d;\n\t--ht-red: #dd725d;\n\t--ht-blue: #629bce;\n\t--ht-warm-text: #f19b86;\n\t--ht-cool-text: #9ac9f0;\n\t--ht-active: #82cba1;\n\t--ht-unknown: #ddbc79;\n\t--ht-demand: #e9b77e;\n\t--ht-rotor: #c4cbd1;\n\t--ht-meter: #414d58;\n}\n.shell.light {\n\t--ht-bg: #fff;\n\t--ht-text: #25313b;\n\t--ht-muted: #5e6d79;\n}\nha-card { display: block; overflow: hidden; }\n.shell { background: var(--ht-bg); color: var(--ht-text); }\n.header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 20px 10px; }\n.title { margin: 0; font-size: 19px; font-weight: 650; letter-spacing: .01em; }\n.outdoor { font-size: 16px; font-weight: 600; white-space: nowrap; text-align: right; }\n.outdoor small { display: block; font-size: 11px; font-weight: 400; color: var(--ht-muted); }\n.diagram-scroll { overflow-x: auto; overflow-y: hidden; padding: 0 10px; scrollbar-width: thin; }\n.topology { display: block; width: 100%; min-width: var(--ht-diagram-min-width, 0px); height: auto; color: var(--ht-text); overflow: visible; }\n.topology text { fill: var(--ht-text); font-family: inherit; pointer-events: none; }\n.topology .heading { font-size: 15px; font-weight: 650; }\n.topology .room-heading { font-size: 14px; font-weight: 650; }\n.topology .label { font-size: 12.5px; }\n.topology .tiny { font-size: 11px; }\n.topology .value { font-size: 18px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.topology .large-value { font-size: 25px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.topology .muted, .topology .state-off { fill: var(--ht-muted); }\n.topology .warm-text { fill: var(--ht-warm-text); }\n.topology .cool-text { fill: var(--ht-cool-text); }\n.topology .state-active { fill: var(--ht-active); }\n.topology .state-unknown { fill: var(--ht-unknown); }\n.topology .request-text { fill: var(--ht-demand); }\n.component-body, .pump-body, .valve-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.6; }\n.circuit-body { fill: var(--ht-panel); fill-opacity: .18; stroke: var(--ht-line); stroke-width: 1; }\n.room-body { fill: none; stroke: var(--ht-line); stroke-width: .8; stroke-dasharray: 4 4; }\n.instrument-leader { fill: none; stroke: var(--ht-muted); stroke-width: 1.4; }\n.instrument-tap { fill: var(--ht-component); stroke: var(--ht-muted); stroke-width: 1.5; }\n.pipe, .pipe-bridge, .flow-motion { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.pipe { stroke: var(--ht-pipe-idle); stroke-width: 4; }\n.pipe-bridge { stroke: var(--ht-bg); stroke-width: 10; }\n.pipe.supply.conducting { stroke: var(--ht-red); stroke-width: 5; }\n.pipe.return.conducting { stroke: var(--ht-blue); stroke-width: 5; }\n.junction { fill: var(--ht-pipe-idle); }\n.junction.supply.conducting { fill: var(--ht-red); }\n.junction.return.conducting { fill: var(--ht-blue); }\n.flow-motion { stroke: #fff; stroke-opacity: .85; stroke-width: 2; stroke-dasharray: 4 15; animation: ht-flow var(--flow-duration, 1.8s) linear infinite; }\n.flow-motion.schematic { stroke-opacity: .55; }\n@keyframes ht-flow { to { stroke-dashoffset: -19; } }\n.pump-direction { fill: var(--ht-pipe-idle); }\n.pump-direction.running { fill: var(--ht-active); }\n.pump-motion-ring { fill: none; stroke: var(--ht-muted); stroke-width: 1.8; stroke-dasharray: 5 10 2 10; }\n.pump-rotor.spinning .pump-motion-ring { stroke: var(--ht-active); }\n.pump-rotor.spinning { animation: ht-spin var(--pump-duration, 2s) linear infinite; }\n@keyframes ht-spin { to { transform: rotate(360deg); } }\n.flame { fill: var(--ht-pipe-idle); }\n.flame-tongue { opacity: 0; }\n.flame-middle { fill: var(--ht-component); opacity: .38; }\n.flame-inner { fill: var(--ht-component); }\n.flame.burning { animation: ht-flame 1.8s ease-in-out infinite; }\n.flame.burning .flame-outer { fill: url(#ht-flame); transform-box: fill-box; transform-origin: 50% 100%; animation: ht-flame-outer 2.45s ease-in-out -.6s infinite; }\n.flame.burning .flame-tongue { opacity: .92; fill: url(#ht-flame-tongue); }\n.flame.burning .flame-left, .flame.burning .flame-right,\n.flame.burning .flame-middle, .flame.burning .flame-inner {\n\ttransform-box: fill-box; transform-origin: 50% 100%;\n}\n.flame.burning .flame-left { animation: ht-flame-left 1.55s ease-in-out -.42s infinite; }\n.flame.burning .flame-right { animation: ht-flame-right 2.05s ease-in-out -.83s infinite; }\n.flame.burning .flame-middle { fill: url(#ht-flame-tongue); animation: ht-flame-middle 1.35s ease-in-out -.27s infinite; }\n.flame.burning .flame-inner { fill: url(#ht-flame-core); animation: ht-flame-inner .95s ease-in-out -.18s infinite; }\n@keyframes ht-flame { 0%, 100% { opacity: 1; } 32% { opacity: .94; } 65% { opacity: .99; } }\n@keyframes ht-flame-outer {\n\t0%, 100% { transform: skewX(-2deg) scale(1,.96); }\n\t40% { transform: skewX(4deg) scale(.98,1.04); }\n\t72% { transform: skewX(-3deg) scale(1.02,1); }\n}\n@keyframes ht-flame-left {\n\t0%, 100% { transform: skewX(-5deg) scale(1,.92); opacity: .88; }\n\t38% { transform: skewX(8deg) scale(.91,1.12); opacity: 1; }\n\t72% { transform: skewX(-3deg) scale(1.05,.99); opacity: .82; }\n}\n@keyframes ht-flame-right {\n\t0%, 100% { transform: skewX(4deg) scale(.98,1.02); opacity: .92; }\n\t34% { transform: skewX(-9deg) scale(1.02,.86); opacity: .78; }\n\t71% { transform: skewX(7deg) scale(.93,1.12); opacity: 1; }\n}\n@keyframes ht-flame-middle {\n\t0%, 100% { transform: skewX(4deg) scale(1,.93); opacity: .94; }\n\t42% { transform: skewX(-8deg) scale(.94,1.13); opacity: 1; }\n\t75% { transform: skewX(3deg) scale(1.02,.98); opacity: .86; }\n}\n@keyframes ht-flame-inner {\n\t0%, 100% { transform: skewX(-4deg) scale(1,.96); opacity: .96; }\n\t50% { transform: skewX(7deg) scale(.93,1.16); opacity: 1; }\n}\n/* Functional hydraulic symbols (not a certified standard drawing). */\n.tank-vessel { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.8; }\n.tank-seam { fill: none; stroke: var(--ht-line); stroke-width: 1.3; }\n.hydraulic-port { fill: var(--ht-component); stroke: var(--ht-muted); stroke-width: 1.5; }\n.valve-port { fill: var(--ht-bg); stroke: var(--ht-muted); stroke-width: 1.5; stroke-linejoin: round; }\n.valve-port.selected { fill: var(--ht-red); stroke: var(--ht-warm-text); }\n.valve-actuator, .valve-actuator-stem { fill: none; stroke: var(--ht-muted); stroke-width: 1.2; }\n.emitter-valve.open .valve-actuator { fill: var(--ht-active); stroke: var(--ht-active); }\n.generator-symbol { fill: none; stroke: var(--ht-line); stroke-width: 1.5; }\n/* The inline supply is masked independently of the configurable face fill. */\n.instrument-bubble { fill: var(--ht-instrument-fill, transparent); stroke: var(--ht-text); stroke-width: 1.5; }\n.instrument-mark { fill: none; stroke: var(--ht-text); stroke-width: 1.45; stroke-linecap: round; stroke-linejoin: round; }\n.instrument-arrowhead, .instrument-mercury { fill: var(--ht-text); stroke: none; }\n.thermometer-ticks { stroke-width: 1; }\n.thermometer-column { stroke-width: 1.6; }\n.radiator-body, .floor-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.4; }\n.radiator-fin, .radiator-manifold { fill: none; stroke: var(--ht-pipe-idle); stroke-width: 2.8; stroke-linecap: round; }\n.floor-coil { stroke: var(--ht-pipe-idle); stroke-width: 3; fill: none; stroke-linejoin: round; stroke-linecap: round; }\n.surface.requested .radiator-body, .surface.requested .floor-body { stroke: var(--ht-demand); }\n.surface.requested .radiator-fin, .surface.requested .radiator-manifold { stroke: var(--ht-red); }\n.surface.requested .floor-coil { stroke: var(--ht-red); }\n.info-target, .html-info { cursor: pointer; }\n.info-target:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 3px; }\n.info-target:hover text { text-decoration: underline; }\n.html-info:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 2px; }\n.legend { padding: 8px 20px 12px; display: flex; flex-wrap: wrap; gap: 7px 16px; font-size: 11px; line-height: 1.5; color: var(--ht-muted); }\n.legend span { display: flex; align-items: center; gap: 6px; }\n.legend i { width: 14px; height: 4px; display: inline-block; border-radius: 2px; background: var(--ht-pipe-idle); }\n.legend .supply-key { background: var(--ht-red); }\n.legend .return-key { background: var(--ht-blue); }\n.legend .request-key { background: var(--ht-demand); }\n.no-animations .flow-motion, .no-animations .pump-rotor, .no-animations .flame { animation: none !important; }\n@media (prefers-reduced-motion: reduce) { .flow-motion, .pump-rotor, .flame { animation: none !important; } }\n.info-target text { pointer-events: visiblePainted; }\n\n/* Schematic valve indicator: open line, closed crossbar, unknown cross. */\n.emitter-valve .valve-port { fill: var(--ht-bg); }\n.emitter-valve.open .valve-port { stroke: var(--ht-active); }\n.emitter-valve.closed .valve-port { fill: var(--ht-pipe-idle); }\n.valve-indicator { fill: none; stroke: var(--ht-muted); stroke-width: 2; stroke-linecap: round; }\n.emitter-valve.open .valve-indicator { stroke: var(--ht-active); }\n.emitter-valve.unknown .valve-port { stroke-dasharray: 2 2; }\n.emitter-valve.unknown .valve-indicator { stroke: var(--ht-unknown); }\n.flow-motion.branch-motion { stroke-opacity: .55; }\n.topology .energy-reading { font-size: 15px; font-weight: 650; font-variant-numeric: tabular-nums; }\n\n/* Optional setpoint operator controls: independent of hydraulic animations. */\n.parameter-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1; }\n.parameter-button { cursor: pointer; }\n.parameter-button rect { fill: var(--ht-meter); stroke: var(--ht-line); stroke-width: 1; }\n.parameter-button:not(.disabled):hover rect, .parameter-button:focus-visible rect { stroke: var(--ht-cool-text); stroke-width: 2; }\n.parameter-button.disabled { cursor: default; opacity: .35; }\n.topology .parameter-sign { font-size: 16px; font-weight: 650; }\n.topology .parameter-value { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }\n.topology .parameter-value.tiny { font-size: 11px; }\n.parameter-control.pending .parameter-body { stroke: var(--ht-unknown); }\n.parameter-control.parameter-error .parameter-body { stroke: #db7961; stroke-width: 2; }\n\n/* Independent space-heating permission symbol and compact settings rows. */\n\n.settings-panel { fill: var(--ht-panel); stroke: var(--ht-line); stroke-width: 1.2; }\n.settings-row .parameter-value { font-size: 16px; }\n.topology .storage-value { font-size: 13px; }\n\n.plant-data-status text { pointer-events: visiblePainted; cursor: help; }\n\n\n/* Dimensioned HMI materials: neutral graphite and saturated process colors. */\n:host {\n\t--ht-surface-top: #f5f5f5;\n\t--ht-surface-bottom: #d7d9db;\n\t--ht-metal-edge: #777b80;\n\t--ht-metal-light: #f5f5f5;\n\t--ht-metal-mid: #c6c9cc;\n\t--ht-room-top: #fafafa;\n\t--ht-room-bottom: #e9ebed;\n\t--ht-hot-edge: #9d2409;\n\t--ht-hot-light: #e95614;\n\t--ht-pipe-shadow: #505459;\n\t--ht-highlight: #fff;\n}\n.shell.dark {\n\t--ht-bg: #111315;\n\t--ht-text: #f5f5f5;\n\t--ht-muted: #bcbfc3;\n\t--ht-line: #494e53;\n\t--ht-panel: #202326;\n\t--ht-component: #292c30;\n\t--ht-meter: #45494d;\n\t--ht-demand: #ff8b23;\n\t--ht-unknown: #ffc044;\n\t--ht-rotor: #a4a8ac;\n\t--ht-red: #e83b18;\n\t--ht-blue: #0789ed;\n\t--ht-pipe-idle: #676d73;\n\t--ht-active: #36da5b;\n\t--ht-warm-text: #ff7935;\n\t--ht-cool-text: #40a7ff;\n\t--ht-surface-top: #24272b;\n\t--ht-surface-bottom: #17191c;\n\t--ht-metal-edge: #151719;\n\t--ht-metal-light: #5d6166;\n\t--ht-metal-mid: #282b2f;\n\t--ht-room-top: #202326;\n\t--ht-room-bottom: #17191c;\n\t--ht-hot-edge: #9f260d;\n\t--ht-hot-light: #ff741f;\n\t--ht-pipe-shadow: #08090a;\n\t--ht-highlight: #eeeeee;\n}\n.shell { background: linear-gradient(150deg,var(--ht-bg),var(--ht-room-bottom)); }\n.header { align-items: center; padding-bottom: 14px; }\n.title { font-size: 23px; font-weight: 720; }\n.outdoor { font-size: 19px; padding: 6px 12px; border: 1px solid var(--ht-line); border-radius: 12px; background: var(--ht-panel); }\n.outdoor small { font-size: 13px; }\n.topology .heading { font-size: 17px; font-weight: 700; }\n.topology .room-heading { font-size: 18px; font-weight: 720; }\n.topology .label { font-size: 15px; }\n.topology .tiny { font-size: 13px; }\n.topology .value { font-size: 21px; font-weight: 700; }\n.topology .large-value { font-size: 28px; font-weight: 720; }\n.topology .energy-reading { font-size: 18px; font-weight: 700; }\n.topology .emitter-status { font-weight: 700; }\n.topology .parameter-value { font-size: 17px; }\n.topology .storage-value { font-size: 15px; }\n.topology .parameter-sign { font-size: 19px; }\n.component-body,.settings-panel { fill: url(#ht-panel-face); stroke-width: 1.6; }\n.component-divider { stroke: var(--ht-line); stroke-width: 1; }\n.energy-panel,.parameter-body { fill: var(--ht-metal-edge); stroke: var(--ht-line); stroke-width: 1; }\n.shell.light .energy-panel,.shell.light .parameter-body { fill: var(--ht-component); }\n.parameter-button rect { fill: url(#ht-panel-face); }\n.circuit-body { fill: url(#ht-panel-face); fill-opacity: .55; stroke-width: 1.4; }\n.room-body { fill: url(#ht-room-face); stroke: var(--ht-line); stroke-width: 1.1; stroke-dasharray: none; }\n.pipe-rim,.pipe-shine { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.pipe-rim { stroke: var(--ht-pipe-shadow); stroke-width: 8; }\n.pipe-rim.conducting { stroke-width: 9; }\n.pipe-rim.supply.conducting { stroke: #8c210e; }\n.pipe-rim.return.conducting { stroke: #06467e; }\n.pipe { stroke-width: 5; }\n.pipe.supply.conducting,.pipe.return.conducting { stroke-width: 6; }\n.pipe-shine { stroke: var(--ht-highlight); stroke-width: 1.6; stroke-opacity: .28; }\n.pipe-shine.conducting { stroke-opacity: .38; }\n.flow-motion { stroke-width: 2.4; stroke-opacity: .72; stroke-dasharray: 4 15; }\n.junction { stroke: var(--ht-pipe-shadow); stroke-width: 1.1; }\n.pump-body { fill: url(#ht-pump-face); stroke-width: 2; }\n.pump-direction.running { filter: drop-shadow(0 0 2px var(--ht-active)); }\n/* Alpha.24: continuous primary heat exchanger, independent permission lamp. */\n.boiler-coil-edge, .boiler-coil-tube, .boiler-coil-light { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.boiler-coil-edge { stroke: var(--ht-pipe-shadow); stroke-width: 8; }\n.boiler-coil-tube { stroke: var(--ht-pipe-idle); stroke-width: 5; }\n.boiler-coil-light { stroke: var(--ht-highlight); stroke-width: 1.2; stroke-opacity: .38; }\n.boiler-heat-exchanger.conducting .boiler-coil-tube { stroke: url(#ht-boiler-coil); stroke-width: 6; }\n.boiler-heat-exchanger.conducting .boiler-coil-light { stroke-opacity: .48; }\n.boiler-port { fill: none; stroke: var(--ht-muted); stroke-width: 1.4; }\n.heating-permission-dot { stroke: var(--ht-muted); stroke-width: 1; fill: var(--ht-pipe-idle); }\n.heating-permission-dot.state-active { fill: var(--ht-active); stroke: var(--ht-active); }\n.heating-permission-dot.state-unknown { fill: var(--ht-unknown); stroke: var(--ht-unknown); }\n.topology .boiler-label.heating-permission-label { font-size: 15px; }\n.topology .heating-permission-warning.state-exception { font-size: 11px; }\n.no-animations .boiler-flow-motion { opacity: 0; }\n@media (prefers-reduced-motion: reduce) { .boiler-flow-motion { opacity: 0; } }\n.tank-vessel { fill: url(#ht-metal-face); stroke-width: 1.8; }\n.tank-lid,.tank-bottom { fill: url(#ht-lid-face); stroke: var(--ht-line); stroke-width: 1; }\n.tank-seam { stroke: var(--ht-highlight); stroke-opacity: .5; }\n.hydraulic-port { fill: url(#ht-pump-face); stroke-width: 1.4; }\n.radiator-body,.floor-body { fill: url(#ht-metal-face); }\n.emitter-inset { fill: var(--ht-room-bottom); stroke: var(--ht-line); stroke-width: .8; }\n.radiator-fin { fill: url(#ht-metal-face); stroke: var(--ht-pipe-idle); stroke-width: .8; }\n.surface.requested .radiator-fin { fill: url(#ht-hot-fin); stroke: var(--ht-hot-edge); stroke-width: .8; }\n.surface.requested .radiator-manifold { stroke: var(--ht-red); stroke-width: 4; }\n.floor-coil { stroke-width: 4.5; }\n.surface.requested .floor-coil { stroke: var(--ht-red); }\n.topology .emitter-state-pill { fill: var(--ht-room-bottom); stroke: var(--ht-line); stroke-width: 1; }\n.topology .emitter-state-pill.state-active { stroke: var(--ht-active); }\n.topology .emitter-state-pill.state-unknown { stroke: var(--ht-unknown); }\n\n.floor-coil-rim,.floor-coil-shine { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.floor-coil-rim { stroke: var(--ht-metal-edge); stroke-width: 7; }\n.floor-coil-shine { stroke: var(--ht-highlight); stroke-width: 1.4; stroke-opacity: .38; }\n.surface.requested .floor-coil-rim { stroke: var(--ht-hot-edge); }\n.surface.requested .floor-coil-shine { stroke: #ffb04b; stroke-opacity: .65; }\n\n/* Alpha.11: compact widget and balanced generator proportions. */\n.header { flex-wrap: wrap; align-items: center; padding: 14px 20px 10px; }\n.outdoor { display: inline-flex; align-items: baseline; gap: 10px; margin-left: auto; padding: 6px 12px; border-radius: 9px; }\n.outdoor small { display: inline; font-size: 13px; }\n.outdoor-value { font-size: 18px; font-variant-numeric: tabular-nums; }\n.diagram-scroll { padding-inline: 12px; }\n.topology .boiler-heading { font-size: 18px; }\n.topology .boiler-label { font-size: 16px; }\n.topology .boiler-state { font-size: 19px; }\n.topology .boiler-modulation { font-size: 24px; }\n\n/* Alpha.12: unobtrusive outdoor reading, no surrounding widget. */\n.outdoor { border: 0; border-radius: 0; background: none; padding: 0; }\n\n/* Alpha.13: outer card material is configurable, never dim the components. */\nha-card { box-sizing: border-box; }\n.shell { background: transparent; }\n.no-animations .flame *, .no-animations .flame { animation: none !important; }\n@media (prefers-reduced-motion: reduce) { .flame *, .flame { animation: none !important; } }\n\n/* Alpha.14: open schematic surfaces, independent of physical materials. */\n.circuit-body { fill: var(--ht-circuit-fill, transparent); fill-opacity: 1; stroke-opacity: .75; }\n.room-body { fill: var(--ht-room-fill, transparent); fill-opacity: 1; stroke-opacity: .65; }\n.settings-panel { fill: var(--ht-settings-fill, transparent); fill-opacity: 1; stroke-opacity: .8; }\n\n/* Alpha.15: symbol-first hierarchy, larger readings and aligned operator controls. */\n.title { font-size: 24px; font-weight: 720; }\n.outdoor small { font-size: 14px; }\n.outdoor-value { font-size: 20px; }\n.topology .heading { font-size: 19px; font-weight: 700; }\n.topology .boiler-heading { font-size: 21px; }\n.topology .boiler-label { font-size: 18px; font-weight: 550; }\n.topology .room-heading { font-size: 21px; font-weight: 700; }\n.topology .room-temperature { font-size: 17px; font-variant-numeric: tabular-nums; }\n.topology .strand-label { font-size: 17px; font-weight: 650; }\n.topology .label { font-size: 17px; }\n.topology .tiny { font-size: 14px; }\n.topology .metric-label { font-size: 16px; }\n.topology .value { font-size: 22px; }\n.topology .metric-value { font-size: 24px; }\n.topology .large-value { font-size: 30px; }\n.topology .boiler-modulation { font-size: 27px; }\n.topology .energy-reading { font-size: 21px; }\n.topology .parameter-value { font-size: 19px; }\n.topology .settings-row .parameter-value { font-size: 19px; }\n.topology .parameter-sign { font-size: 22px; }\n.topology .storage-value { font-size: 16px; }\n.topology .storage-status { font-size: 15px; font-weight: 550; }\n.topology .emitter-label { font-size: 14px; }\n.topology .emitter-status { font-size: 20px; font-weight: 700; }\n.topology .state-exception { font-size: 15px; font-weight: 650; }\n.topology .pump-label { font-size: 16px; }\n.parameter-body { stroke-width: 1.2; }\n.parameter-button rect { fill: url(#ht-panel-face); }\n.parameter-button:not(.disabled):hover rect { stroke: var(--ht-cool-text); }\n\n\n/* Alpha.16: quiet header, inline circuit settings and touch-safe focus. */\n.header { align-items: baseline; padding-block: 15px 9px; gap: 8px 14px; }\n.title { font-size: 19px; font-weight: 500; letter-spacing: 0; line-height: 1.35; }\n.outdoor { gap: 8px; }\n.outdoor small { font-size: 13px; }\n.outdoor-value { font-size: 17px; font-weight: 550; }\n.settings-panel { stroke-opacity: .38; stroke-width: 1; }\n.topology .settings-heading { font-size: 17px; font-weight: 600; }\n.topology .settings-label { font-size: 15px; fill: var(--ht-text); }\n.settings-rule { fill: none; stroke: var(--ht-line); stroke-opacity: .4; stroke-width: 1; pointer-events: none; }\n.settings-row:last-child .settings-rule { display: none; }\n.settings-row .parameter-body, .shell.light .settings-row .parameter-body { fill: transparent; stroke: none; }\n.settings-row .parameter-button rect { fill: var(--ht-component); fill-opacity: .32; stroke: var(--ht-line); stroke-opacity: .65; }\n.topology .settings-row .parameter-value { font-size: 18px; font-weight: 600; }\n.topology .settings-row .parameter-sign { font-size: 20px; font-weight: 500; }\n.settings-row .parameter-control.pending .parameter-body { stroke: var(--ht-unknown); stroke-width: 1.5; }\n.settings-row .parameter-control.parameter-error .parameter-body { stroke: #db7961; stroke-width: 2; }\n.surface.requested .floor-coil-shine { stroke-opacity: .48; }\n/* Touch highlights are distinct from keyboard focus; keep keyboard navigation visible. */\n:host, .shell, .diagram-scroll, .topology, .info-target, .html-info, .parameter-button { -webkit-tap-highlight-color: transparent; }\n.topology .info-target text { pointer-events: auto; }\n.info-target:focus, .html-info:focus, .parameter-button:focus, .diagram-scroll:focus { outline: none; }\n.info-target:focus-visible, .html-info:focus-visible, .parameter-button:focus-visible, .diagram-scroll:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 2px; }\n:host([data-pointer-focus]) .info-target:focus,\n:host([data-pointer-focus]) .html-info:focus,\n:host([data-pointer-focus]) .parameter-button:focus,\n:host([data-pointer-focus]) .diagram-scroll:focus { outline: none; }\n@media (hover: none) {\n  .info-target:hover text { text-decoration: none; }\n  .parameter-button:not(.disabled):hover rect { stroke: var(--ht-line); stroke-width: 1; }\n}\n\n/* A manual/unmonitored valve has no electronic actuator or position indicator. */\n.emitter-valve.unmonitored .valve-port { fill: var(--ht-component); stroke: var(--ht-muted); }\n\n/* Alpha.17: allow for wider platform fonts inside the cylinder caption. */\n.topology .storage-name { font-size: 14px; font-weight: 600; }\n\n/* Alpha.19: fit the entire SVG in the HA editor's available preview width.\n   Normal cards keep their minimum diagram width and horizontal scrolling. */\n:host([data-editor-preview]) { min-width: 0; max-width: 100%; }\n:host([data-editor-preview]) .topology { min-width: 0; max-width: 100%; }\n:host([data-editor-preview]) .diagram-scroll { min-width: 0; }\n\n\n/* Alpha.23: wall-mounted enclosure and recessed appliance display. */\n:host {\n\t--ht-boiler-front-light: #fafafa;\n\t--ht-boiler-front-mid: #e2e4e6;\n\t--ht-boiler-front-edge: #b6b9bc;\n\t--ht-boiler-display-top: #f9fafa;\n\t--ht-boiler-display-bottom: #e8eaec;\n\t--ht-boiler-display-rim: #b4b8bc;\n}\n.shell.dark {\n\t--ht-boiler-front-light: #55595d;\n\t--ht-boiler-front-mid: #303337;\n\t--ht-boiler-front-edge: #1c1e20;\n\t--ht-boiler-display-top: #222629;\n\t--ht-boiler-display-bottom: #111416;\n\t--ht-boiler-display-rim: #101214;\n}\n.boiler-front { fill: url(#ht-boiler-front); stroke: var(--ht-line); stroke-width: 1.1; }\n.boiler-case-highlight, .boiler-case-edge, .boiler-display-divider { fill: none; stroke-linecap: round; pointer-events: none; }\n.boiler-case-highlight { stroke: var(--ht-highlight); stroke-width: 1.4; stroke-opacity: .35; }\n.boiler-case-edge { stroke: var(--ht-pipe-shadow); stroke-width: 1.4; stroke-opacity: .8; }\n.boiler-display-rim { fill: var(--ht-boiler-display-rim); stroke: var(--ht-line); stroke-width: 1; }\n.boiler-display { fill: url(#ht-boiler-display); stroke: var(--ht-highlight); stroke-width: .8; stroke-opacity: .16; }\n.boiler-display-divider { stroke: var(--ht-line); stroke-width: 1; stroke-opacity: .75; }\n.topology .boiler-state.state-exception { font-size: 13px; }\n.topology .boiler-modulation { font-size: 27px; font-weight: 680; }\n\n/* Alpha.25: one-line return reading above the common return collector. */\n.topology .metric-value.return-value { font-size: 22px; }\n\n/* Compact daily comparisons: no change to the appliance or hydraulic geometry. */\n.topology .energy-with-comparison .energy-caption { font-size: 12px; }\n.topology .energy-with-comparison .energy-reading { font-size: 18px; }\n.topology .energy-comparison { font-size: 13px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.shell.light .energy-more { fill: #a52a21; }\n.shell.light .energy-less { fill: #236d3c; }\n.shell.light .energy-neutral { fill: #545d65; }\n.shell.dark .energy-more { fill: #ff9a90; }\n.shell.dark .energy-less { fill: #80e6a3; }\n.shell.dark .energy-neutral { fill: #c4cbd0; }\n\n/* Alpha.29: stack room readings in narrow room cells, not the hydraulic row. */\n.topology .compact-room-temperature { font-size: 15px; }\n\n/* Alpha.30: optional read-only Advisor. Keep collapsed header and SVG compact. */\n.advisor-title-group { display:flex; align-items:center; gap:8px; min-width:0; }\n.advisor-toggle { display:inline-flex; align-items:center; justify-content:center; width:26px; height:20px; padding:0; flex:none; background:none; border:1px solid transparent; border-radius:6px; color:var(--ht-muted); cursor:pointer; }\n.advisor-toggle:hover,.advisor-toggle[aria-expanded=true] { border-color:var(--ht-line); color:var(--ht-text); }\n.advisor-toggle.advisor-has-proposal { color:#e4b752; }\n.advisor-toggle:focus-visible,.advisor-panel button:focus-visible { outline:2px solid #44a7cf; outline-offset:2px; }\n.advisor-panel { container-type:inline-size; margin:0 16px 8px; padding:14px; border:1px solid var(--ht-line); border-radius:10px; background:var(--ht-panel); color:var(--ht-text); font-size:13px; line-height:1.45; }\n.advisor-heading,.advisor-toolbar,.advisor-circuit-title { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }\n.advisor-heading h3,.advisor-section h4 { margin:0; font-size:15px; font-weight:650; }\n.advisor-panel small { color:var(--ht-muted); font-size:11px; }\n.advisor-toolbar { margin:10px 0; }\n.advisor-ranges { display:flex; flex-wrap:wrap; gap:4px; }\n.advisor-panel button { font:inherit; font-weight:600; color:inherit; border:1px solid var(--ht-line); border-radius:6px; padding:5px 9px; background:transparent; cursor:pointer; }\n.advisor-panel button[aria-pressed=true],.advisor-panel .advisor-primary { border-color:#459cb8; background:rgba(69,156,184,.14); }\n.advisor-panel button:disabled { opacity:.5; cursor:default; }\n.advisor-panel p { margin:7px 0; overflow-wrap:anywhere; }\n.advisor-section { border-top:1px solid var(--ht-line); margin-top:12px; padding-top:10px; }\n.advisor-metrics { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:8px 0; }\n.advisor-metric { display:flex; flex-direction:column; gap:2px; min-width:0; padding:7px; border:1px solid var(--ht-line); border-radius:6px; }\n.advisor-metric strong { font-size:17px; font-variant-numeric:tabular-nums; }\n.advisor-circuit { border:1px solid var(--ht-line); border-radius:7px; margin:9px 0; padding:9px; }\n.advisor-advice,.advisor-proposal { padding:7px; border-left:3px solid #459cb8; margin:7px 0; background:rgba(69,156,184,.08); }\n.advisor-proposal { border-left-color:#d6a64a; background:rgba(214,166,74,.12); display:flex; flex-direction:column; gap:2px; }\n.advisor-proposal strong { font-size:19px; }\n.advisor-alert,.advisor-warn { border-left:3px solid #d6a64a; padding-left:8px; }\n.advisor-period,.advisor-manual { color:var(--ht-muted); font-size:12px; }\n.advisor-table-scroll { overflow-x:auto; margin:6px 0; }\n.advisor-panel table { width:100%; border-collapse:collapse; text-align:left; font-size:12px; font-variant-numeric:tabular-nums; }\n.advisor-panel th,.advisor-panel td { padding:5px 6px; border-bottom:1px solid var(--ht-line); vertical-align:top; overflow-wrap:anywhere; }\n.advisor-panel th { font-weight:550; color:var(--ht-muted); }\n.advisor-panel td:not(:first-child) { white-space:nowrap; }\n.advisor-panel td:first-child { min-width:60px; }\n.advisor-panel .advisor-source-toggle { width:100%; text-align:left; }\n\n.advisor-hydraulic-metrics { grid-template-columns:repeat(4,minmax(0,1fr)); }\n@container (max-width: 560px) { .advisor-metrics,.advisor-hydraulic-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); } }\n@container (max-width: 240px) { .advisor-metrics,.advisor-hydraulic-metrics { grid-template-columns:minmax(0,1fr); } }\n\n/* Guided optimization: primary action and a separate expert disclosure. */\n.advisor-guidance { border:1px solid var(--ht-line); border-radius:8px; padding:12px; margin:9px 0; min-width:0; }\n.advisor-guidance h4 { margin:3px 0 7px; font-size:17px; font-weight:650; }\n.advisor-trial-value { font-size:17px; font-weight:650; color:var(--ht-text); overflow-wrap:anywhere; }\n.advisor-actions { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }\n.advisor-inputs { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:8px 0; }\n.advisor-inputs label { display:flex; flex-direction:column; gap:4px; min-width:0; }\n.advisor-inputs input { box-sizing:border-box; width:100%; min-width:0; background:var(--ht-panel); color:var(--ht-text); border:1px solid var(--ht-line); border-radius:6px; padding:7px; font:inherit; }\n.advisor-missing { margin-top:9px; }\n.advisor-missing summary { cursor:pointer; font-weight:600; }\n.advisor-missing ul { margin:6px 0; padding-left:22px; }\n.advisor-journal-note { display:block; margin-top:8px; }\n@container (max-width: 380px) { .advisor-inputs { grid-template-columns:minmax(0,1fr); } .advisor-actions button { width:100%; } }\n.advisor-panel td:nth-child(4) { white-space:normal; }\n.advisor-confirm { display:flex; align-items:flex-start; gap:7px; margin:9px 0; cursor:pointer; }\n.advisor-confirm input { accent-color:#459cb8; margin:3px 0 0; flex:none; }\n\n.advisor-hold-values { display:flex; flex-direction:column; gap:4px; padding:7px 0; font-size:12px; color:var(--ht-text); }\n";
const EDITOR_CSS = ":host { display: block; color: var(--primary-text-color, #25313b); font: inherit; }\n.editor { padding: 2px; }\n.editor-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0 15px; font-weight:600; }\n.editor-header small { font-size:11px; font-weight:400; color:var(--secondary-text-color, #687786); }\n.intro { font-size:12px; color:var(--secondary-text-color, #687786); line-height:1.55; margin:0 0 12px; }\ndetails { border:1px solid var(--divider-color, #b8c0c7); border-radius:7px; padding:0 10px 10px; margin:8px 0; }\nsummary { padding:12px 0 3px; cursor:pointer; font-weight:600; }\ndetails:not([open]) { padding-bottom:0; } details:not([open]) summary { padding-bottom:12px; }\n.field { display:flex; flex-direction:column; gap:5px; margin:10px 0; font-size:12px; }\n.field span { color:var(--secondary-text-color, #687786); }\ninput:not([type=checkbox]), select { font:inherit; font-size:14px; color:var(--primary-text-color, #25313b); background:var(--secondary-background-color, #edf0f3); border:1px solid var(--divider-color, #b8c0c7); border-radius:5px; min-height:38px; box-sizing:border-box; width:100%; padding:8px; }\nha-entity-picker { display:block; min-width:0; }\n.check-field { display:flex; align-items:center; gap:10px; margin:10px 0; font-size:14px; }\ninput[type=checkbox] { width:18px; height:18px; accent-color:var(--primary-color, #257daf); }\n.actions { display:flex; gap:6px; flex-wrap:wrap; margin:10px 0; }\nbutton { color:var(--primary-color, #257daf); background:transparent; border:1px solid var(--divider-color, #b8c0c7); border-radius:5px; padding:8px 11px; font:inherit; font-size:12px; cursor:pointer; }\nbutton:disabled { opacity:.45; cursor:not-allowed; }\nbutton.remove { color:var(--error-color, #c44e43); }\n.sub-label { font-size:12px; color:var(--secondary-text-color, #687786); line-height:1.5; }\n.room-editor { margin-left:5px; }\n.emitter-editor { margin-left:5px; }\n\n.strand-board { display:grid; gap:9px; margin:12px 0; }\n.strand-lane { border:1px solid var(--divider-color,#70767b); border-radius:7px; padding:8px; background:var(--secondary-background-color,#eceff1); }\n.strand-heading { font-size:12px; font-weight:650; margin-bottom:7px; }\n.strand-rooms { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr)); gap:6px; }\n.strand-room { min-width:0; border:1px solid var(--divider-color,#70767b); border-radius:5px; background:var(--card-background-color,var(--secondary-background-color,#eceff1)); color:var(--primary-text-color,#25313b); padding:5px; }\n.strand-room-head { display:flex; gap:2px; align-items:center; }\n.strand-grip { text-align:left; cursor:grab; border:0; font-weight:600; color:inherit; padding:6px 3px; flex:1; min-width:0; overflow-wrap:anywhere; }\n.strand-grip:active { cursor:grabbing; }\n.strand-order-buttons { display:flex; gap:2px; }\n.strand-order { padding:5px; min-width:24px; }\n.strand-select { font-size:11px; min-height:29px; padding:3px; margin:3px 0; }\n.strand-emitter { border-top:1px solid var(--divider-color,#70767b); margin-top:3px; padding-top:2px; }\n.strand-emitter .emitter-grip { width:100%; font-size:11px; font-weight:400; }\n.strand-end,.strand-empty { grid-column:1/-1; color:var(--secondary-text-color,#687786); font-size:11px; border:1px dashed var(--divider-color,#70767b); border-radius:5px; padding:8px; text-align:center; }\n.strand-empty { border:0; }\n.strand-drop-active { outline:2px solid var(--primary-color,#257daf); outline-offset:-2px; }\n.strand-dragging { opacity:.45; }\n\n/* Alpha.13: readable single-column strand board for narrow HA editors. */\n.strand-rooms { grid-template-columns: minmax(0, 1fr); gap: 8px; }\n.strand-heading { display:flex; align-items:flex-end; gap:8px; }\n.strand-heading label { flex:1; min-width:0; display:grid; gap:5px; }\n.strand-heading small { color:var(--secondary-text-color,#687786); white-space:nowrap; padding-bottom:10px; }\n.strand-room { padding:8px; }\n.strand-grip { min-height:38px; padding:8px; border:1px dashed var(--divider-color,#70767b); font-size:14px; background:var(--secondary-background-color,#eceff1); }\n.strand-order { min-width:36px; min-height:38px; font-size:16px; }\n.strand-select { min-height:36px; font-size:12px; padding:6px; }\n.strand-emitter { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:6px; align-items:center; }\n.strand-emitter .emitter-grip { font-size:12px; text-align:left; }\n.strand-end { min-height:32px; display:grid; place-items:center; font-size:12px; }\n.appearance-color { display:grid; grid-template-columns:48px minmax(0,1fr); gap:8px; }\n.appearance-color input[type=color] { padding:4px; cursor:pointer; }\n";

// --- src/card.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyCard
// Date:         2026-12-23
// Comments:     Standalone HA custom element, optional explicit setpoint controls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class HeatingTopologyCard extends HTMLElement
{
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sSnapshot = '';
		this._sConfig = '';
		this._oPending = new Map();
		this._oErrors = new Map();
		this._oEnergyHistory = new EnergyHistory(() => this._render());
		this._iEnergyTimer = null;
		this._oAdvisorHistory = new AdvisorHistory(() => this._render());
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._iAdvisorDays = 7;
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAdvisorSettings = '';
		this._bAdvisorInvalid = false;
		this._bAdvisorExpert = false;
		this._bAdvisorPumpForm = false;
		this._bAdvisorPumpProfile = false;
		this._bAdvisorJournalLog = false;
		this._sAdvisorJournalKey = '';
		this._oAdvisorJournal = null;
		this._sAdvisorMessage = '';
		this._fnKeyboardFocus = () => this.removeAttribute('data-pointer-focus');
		this.shadowRoot.addEventListener('pointerdown', () => this.setAttribute('data-pointer-focus', ''));
		this.shadowRoot.addEventListener('click', (oEvent) => this._activate(oEvent));
		this.shadowRoot.addEventListener('keydown', (oEvent) =>
		{
			if (!oEvent.repeat && ['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity], [data-parameter]'))
			{
				oEvent.preventDefault();
				this._activate(oEvent);
			}
		});
	}

	static getStubConfig()
	{
		return createDefaultConfig();
	}

	static getConfigElement()
	{
		return document.createElement(EDITOR_TYPE);
	}

	setConfig(oConfig)
	{
		const oNext = normalizeConfig(oConfig);
		const sConfig = JSON.stringify(oNext);
		if (sConfig === this._sConfig) return;
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._bAdvisorExpert = false;
		this._bAdvisorPumpForm = false;
		this._bAdvisorPumpProfile = false;
		this._sAdvisorJournalKey = '';
		this._oAdvisorJournal = null;
		this._sAdvisorMessage = '';
		this._oConfig = oNext;
		this._sConfig = sConfig;
		this._sSnapshot = '';
		this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		this._render();
	}

	getCardSize()
	{
		const oConfig = this._oConfig || createDefaultConfig();
		const oLayout = buildLayout(oConfig.circuits);
		return Math.max(5, Math.ceil((oLayout.height * .71 + (oConfig.show_legend ? 100 : 60)) / 50));
	}

	getGridOptions()
	{
		return { columns: 12, min_columns: 6, rows: 'auto', min_rows: 4 };
	}

	// Resolve only parameters explicitly assigned in the current configuration.
	_parameters(oData)
	{
		const oParameters = new Map([['storage', oData.storageTarget]]);
		oData.circuits.forEach((oCircuit, iIndex) =>
		{
			for (const [sKey, oValue] of Object.entries(oCircuit.parameters)) oParameters.set(`${iIndex}.${sKey}`, oValue);
		});
		if (!this._oConfig.show_storage) oParameters.delete('storage');
		return oParameters;
	}

	_applyPending(oData)
	{
		for (const oValue of this._parameters(oData).values())
		{
			const oPending = this._oPending.get(oValue.entity);
			if (oPending && Number.isFinite(oValue.value) && Math.abs(oValue.value - oPending.value) < 1e-8)
			{
				clearTimeout(oPending.timer);
				this._oPending.delete(oValue.entity);
			}
			oValue.pending = this._oPending.has(oValue.entity);
			oValue.error = this._oErrors.get(oValue.entity) || '';
		}
	}

	_activate(oEvent)
	{
		const oAdvisor = oEvent.target.closest?.('[data-advisor-action]');
		if (oAdvisor)
		{
			oEvent.stopPropagation();
			if (!oAdvisor.disabled) this._advisorAction(oAdvisor.dataset.advisorAction, Number(oAdvisor.dataset.days));
			return;
		}
		const oButton = oEvent.target.closest?.('[data-parameter]');
		if (!oButton)
		{
			this._openInfo(oEvent);
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oButton.getAttribute('aria-disabled') === 'true') return;
		this._changeParameter(oButton.dataset.parameter, Number(oButton.dataset.direction));
	}

	_advisorSettings()
	{
		return JSON.stringify(this._oConfig.circuits.map(oC => [oC.level_entity, oC.slope_entity, oC.room_target_entity].map(sId => { const o = this._oHass?.states?.[sId]; return [o?.state, o?.attributes?.temperature, o?.attributes?.min, o?.attributes?.max, o?.attributes?.step]; })));
	}

	_advisorStorage()
	{
		try { return window.localStorage; } catch { return null; }
	}

	_advisorJournal(bRefresh=false)
	{
		const sKey=advisorJournalKey(this._oConfig,this._oHass);
		if(bRefresh||sKey!==this._sAdvisorJournalKey||!this._oAdvisorJournal)
		{
			this._sAdvisorJournalKey=sKey;
			this._oAdvisorJournal=advisorReadJournal(this._advisorStorage(),sKey);
		}
		return this._oAdvisorJournal;
	}

	_saveAdvisorJournal(oJournal)
	{
		if(!advisorWriteJournal(this._advisorStorage(),this._sAdvisorJournalKey,oJournal))
		{
			this._sAdvisorMessage='Versuch konnte nicht im lokalen Browserspeicher gespeichert werden. Bitte keine Einstellung auf dieser Grundlage verändern.';
			return false;
		}
		this._oAdvisorJournal=oJournal;
		return true;
	}

	_advisorAction(sAction, iDays)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview()) return;
		if (sAction === 'toggle')
		{
			this._bAdvisorOpen = !this._bAdvisorOpen;
			if (!this._bAdvisorOpen) this._oAdvisorHistory.cancel();
			else this._advisorJournal(true);
		}
		else if (this._bAdvisorOpen)
		{
			if (sAction === 'sources') this._bAdvisorSources = !this._bAdvisorSources;
			if (sAction === 'expert') this._bAdvisorExpert = !this._bAdvisorExpert;
			if (sAction === 'pump-form') this._bAdvisorPumpForm = !this._bAdvisorPumpForm;
			if (sAction === 'journal') this._bAdvisorJournalLog = !this._bAdvisorJournalLog;
			if (sAction === 'pump-profile-edit') this._bAdvisorPumpProfile = !this._bAdvisorPumpProfile;
			if (sAction === 'pump-profile-save')
			{
				const oJ=this._advisorJournal(true);
				const dValue=Number(this.shadowRoot.querySelector('[data-trial-input="pump-profile-value"]')?.value || NaN);
				const bStable=!!this.shadowRoot.querySelector('[data-trial-input="pump-profile-stable"]')?.checked;
				const oP=advisorPumpProfile(dValue,bStable);
				if(oJ.available&&!oJ.active&&oP&&this._saveAdvisorJournal({...oJ,pump:oP}))
				{
					this._bAdvisorPumpProfile=false;
					this._sAdvisorMessage='Geräte-Sollwert gespeichert. '+(bStable?'Eine frische 7-Tage-Analyse starten.':'72 Stunden unverändert lassen, dann erneut analysieren.');
					this._oAdvisorHistory.clear();
				}
				else this._sAdvisorMessage='Gültigen Geräte-Sollwert eingeben. Während eines aktiven Versuchs kann das Profil nicht geändert werden.';
			}
			if (sAction.startsWith('trial-') || sAction==='pump-prepare'||sAction==='pump-suggested-prepare')
			{
				const oJ=this._advisorJournal(true), oT=oJ.active;
				this._sAdvisorMessage='';
				if ((sAction==='trial-prepare'||sAction==='pump-prepare'||sAction==='pump-suggested-prepare')&&!oT&&oJ.available&&this._oAdvisorHistory.status==='ready'&&!this._bAdvisorInvalid)
				{
					const bStable=!!this.shadowRoot.querySelector(sAction==='trial-prepare'?'[data-trial-input="level-stable"]':sAction==='pump-suggested-prepare'?'[data-trial-input="pump-suggested-stable"]':'[data-trial-input="pump-stable"]')?.checked;
					const oPlan=advisorPumpPlan(this._oAdvisorReport,oJ);
					const oChoice=sAction==='pump-suggested-prepare'?{kind:'pump',from:oPlan.from,to:oPlan.to,stable:bStable&&oPlan.kind==='proposal'}:sAction==='trial-prepare'?{kind:'level',index:iDays,stable:bStable}:{kind:'pump',from:this.shadowRoot.querySelector('[data-trial-input="from"]')?.value,to:this.shadowRoot.querySelector('[data-trial-input="to"]')?.value,stable:bStable};
					const bRejected=oChoice.kind==='level'&&(oPlan.kind==='wait'||advisorRejectedProposal(oJ,this._oAdvisorReport?.curves[oChoice.index]));
					const oNew=bRejected?null:advisorPrepareTrial(this._oAdvisorHistory.result,this._oAdvisorReport,this._oConfig,this._oHass,oChoice);
					if(oNew) this._saveAdvisorJournal({...oJ,active:oNew});
					else this._sAdvisorMessage='Test nicht vorbereitet. Frische 7-Tage-Analyse, Bestätigung unveränderter Einstellungen in den letzten 72 h, ausreichend Referenzdaten und zulässigen Testwert prüfen.';
				}
				else if(sAction==='trial-confirm'&&oT)
				{
					const oNew=advisorConfirmTrial(oT,this._oConfig,this._oHass);
					if(oNew) this._saveAdvisorJournal({...oJ,active:oNew,pump:oNew.kind==='pump'?{value:oNew.to,since:oNew.confirmed,recorded:oNew.confirmed}:oJ.pump});
					else this._sAdvisorMessage='Testwert wurde noch nicht bestätigt, andere Heizkurvenparameter sind verändert oder die Vorbereitung ist älter als 24 Stunden. Geräteeinstellung und HA-Wert prüfen.';
				}
				else if(sAction==='trial-review'&&oT?.phase==='observing'&&this._oAdvisorHistory.status!=='loading')
				{
					this._iAdvisorDays=Date.now()-oT.confirmed>6*86400000?30:7;
					this._oAdvisorHistory.clear();
					this._oAdvisorHistory.load(this._oConfig,this._oHass,this._iAdvisorDays);
				}
				else if (oT&&['trial-keep','trial-revert','trial-cancel'].includes(sAction))
				{
					const sDecision=({'trial-keep':'kept','trial-revert':'reverted','trial-cancel':'cancelled'})[sAction];
					if(sDecision==='kept'&&(oT.phase!=='reviewed'||oT.result?.status!=='review'||!advisorSettingsMatch(oT,this._oConfig,this._oHass,true))) this._sAdvisorMessage='Testwert oder weitere Heizkurvenparameter stimmen nicht überein.';
					else if(sDecision==='reverted'&&!advisorSettingsMatch(oT,this._oConfig,this._oHass,false)) this._sAdvisorMessage='Vorherige Einstellungen sind in Home Assistant noch nicht wiederhergestellt.';
					else if(this._saveAdvisorJournal(advisorFinishTrial(oJ,sDecision)))
					{
						this._oAdvisorHistory.clear();
						this._sAdvisorMessage=sDecision==='cancelled'?'Versuch ohne Bewertung beendet. Einstellungen am Gerät selbst prüfen; es wurde nichts verändert.':'Versuch im lokalen Tagebuch gespeichert. Neue Analyse starten.';
					}
				}
			}
			if (sAction === 'cancel') this._oAdvisorHistory.cancel();
			if (sAction === 'range' && [1, 7, 30].includes(iDays) && this._iAdvisorDays !== iDays)
			{
				this._iAdvisorDays = iDays;
				this._oAdvisorHistory.clear();
			}
			if (sAction === 'load' && this._oAdvisorHistory.status !== 'loading')
			{
				this._sAdvisorMessage='';
				// Force a new snapshot when a curve setting has changed.
				if (this._bAdvisorInvalid || this._sAdvisorSettings !== this._advisorSettings()) this._oAdvisorHistory.clear();
				this._oAdvisorHistory.load(this._oConfig, this._oHass, this._iAdvisorDays);
			}
		}
		this._render();
	}

	// Never write on render, configuration changes or a HA state update.
	// Recheck the latest state and service metadata at the time of each click.
	_changeParameter(sKey, iDirection)
	{
		if (!this._oConfig?.allow_controls || !this._oHass) return;
		const oData = deriveProcessData(this._oConfig, this._oHass);
		this._applyPending(oData);
		const oParameter = this._parameters(oData).get(sKey);
		const oChange = parameterChange(oParameter, iDirection);
		if (!oChange || this._oPending.has(oParameter.entity)) return;
		const sEntity = oParameter.entity;
		this._oErrors.delete(sEntity);
		const oPending = { value: oChange.value, timer: null };
		const fnFail = (sMessage) =>
		{
			if (this._oPending.get(sEntity) !== oPending) return;
			clearTimeout(oPending.timer);
			this._oPending.delete(sEntity);
			this._oErrors.set(sEntity, sMessage);
			this._render();
		};
		oPending.timer = setTimeout(() => fnFail('Keine Bestätigung von Home Assistant erhalten.'), 60000);
		this._oPending.set(sEntity, oPending);
		this._render();
		try
		{
			Promise.resolve(this._oHass.callService(oChange.domain, oChange.service, oChange.data))
				.catch(() => fnFail('Home Assistant hat die Änderung abgelehnt.'));
		}
		catch (oError)
		{
			fnFail('Home Assistant hat die Änderung abgelehnt.');
		}
	}

	// Detect the native HA preview through composed ancestors, including slots
	// and shadow hosts. Never change the layout of HA's surrounding dialog.
	_isEditorPreview()
	{
		let oNode = this;
		while (oNode)
		{
			if (['hui-card-preview', 'hui-dialog-edit-card'].includes(oNode.localName)) return true;
			oNode = oNode.assignedSlot || oNode.parentElement || oNode.getRootNode()?.host || null;
		}
		return false;
	}

	connectedCallback()
	{
		this.toggleAttribute('data-editor-preview', this._isEditorPreview());
		this.ownerDocument.addEventListener('keydown', this._fnKeyboardFocus, true);
		this._iEnergyTimer = setInterval(() => { if (this._oConfig?.show_energy_comparison || this._oAdvisorReport || this._bAdvisorOpen) this._render(); }, 60000);
		this._render();
	}

	disconnectedCallback()
	{
		this.ownerDocument.removeEventListener('keydown', this._fnKeyboardFocus, true);
		clearInterval(this._iEnergyTimer);
		this._iEnergyTimer = null;
		this._oEnergyHistory.clear();
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._bAdvisorOpen = false;
		this.removeAttribute('data-pointer-focus');
		for (const oPending of this._oPending.values()) clearTimeout(oPending.timer);
		this._oPending.clear();
		this._sSnapshot = '';
	}

	_openInfo(oEvent)
	{
		const sEntity = oEvent.target.closest?.('[data-entity]')?.dataset.entity;
		if (!sEntity) return;
		this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: sEntity }, bubbles: true, composed: true }));
	}

	_render()
	{
		if (!this._oConfig) return;
		const oConfig = this._oConfig;
		const oData = deriveProcessData(oConfig, this._oHass);
		const oEnergy = this._oEnergyHistory.update(oConfig, this._oHass, this.isConnected && !this._isEditorPreview());
		for (const sKey of ['gas', 'electricity'])
		{
			const oMeasurement = oData[sKey];
			oMeasurement.comparison = compareEnergy(oMeasurement, this._oHass?.states?.[oMeasurement.entity], oEnergy?.history?.get(oMeasurement.entity), oEnergy?.day);
		}
		this._applyPending(oData);
		const bDark = oConfig.theme === 'dark' || (oConfig.theme === 'auto' && this._oHass?.themes?.darkMode === true);
		const sTheme = bDark ? 'dark' : 'light';
		const oAdvisor = this._oAdvisorHistory;
		if (oAdvisor.result !== this._oAdvisorAnalyzed)
		{
			this._oAdvisorAnalyzed = oAdvisor.result;
			this._oAdvisorReport = oAdvisor.result ? analyzeAdvisor(oAdvisor.result, oConfig, this._oHass) : null;
			if(this._oAdvisorReport&&oAdvisor.result.end-oAdvisor.result.start>=3*86400000)
			{
				this._oAdvisorReport.recent=analyzeAdvisor({...oAdvisor.result,start:oAdvisor.result.end-3*86400000},oConfig,this._oHass);
				const oSettings=advisorTrialSettings(oConfig,this._oHass);
				const oBaseline=Object.keys(oSettings).length&&Object.values(oSettings).every(Number.isFinite)?advisorTrialWindow(oAdvisor.result,oConfig,this._oHass,oAdvisor.result.end-3*86400000,oAdvisor.result.end,oSettings):null;
				this._oAdvisorReport.baselineReady=!!oBaseline&&oBaseline.flowHours>=24&&oBaseline.rooms.filter(r=>r.hours>=24).length>=2;
			}
			this._sAdvisorSettings = this._advisorSettings();
			this._bAdvisorInvalid = false;
			if(oAdvisor.result && this._bAdvisorOpen)
			{
				const oJ=this._advisorJournal(true),oT=oJ.active;
				if(oT?.phase==='observing')
				{
					const oReview=advisorReviewTrial(oT,oAdvisor.result,oConfig,this._oHass);
					if(oReview) this._saveAdvisorJournal({...oJ,active:{...oT,result:oReview,phase:oReview.status==='waiting'?'observing':'reviewed'}});
				}
			}
		}
		if (this._oAdvisorReport && this._sAdvisorSettings !== this._advisorSettings()) this._bAdvisorInvalid = true;
		const bAdvisorStale = !!this._oAdvisorReport && (Date.now() - this._oAdvisorReport.end >= 900000 || this._bAdvisorInvalid);
		const bAdvisor = oConfig.show_advisor && !this._isEditorPreview();
		const oAdvisorInventory = bAdvisor && this._bAdvisorOpen && oAdvisor.status === 'idle' ? advisorInventory(oConfig, this._oHass) : { entries: [], omitted: 0 };
		const oLiveSettings=advisorTrialSettings(oConfig,this._oHass);
		const oGuided = bAdvisor&&this._bAdvisorOpen?{journal:this._advisorJournal(),expert:this._bAdvisorExpert,pumpForm:this._bAdvisorPumpForm,pumpProfile:this._bAdvisorPumpProfile,settings:oConfig.circuits.map(c=>({name:c.name,level:oLiveSettings[c.level_entity],slope:oLiveSettings[c.slope_entity],target:oLiveSettings[c.room_target_entity]})),showLog:this._bAdvisorJournalLog,message:this._sAdvisorMessage}:null;
		const bTrialDue=!!(oGuided?.journal?.active?.confirmed && Date.now()>=oGuided.journal.active.confirmed+TRIAL_SETTLE+TRIAL_OBSERVE);
		const bPumpDue=!!(oGuided?.journal?.pump && Date.now()>=oGuided.journal.pump.since+3*86400000);
		const oHeaderPlan=advisorPumpPlan(this._oAdvisorReport,this._oAdvisorJournal);
		const sSnapshot = JSON.stringify([oData, sTheme, bAdvisor, oGuided, bTrialDue, bPumpDue, oHeaderPlan.kind, this._bAdvisorOpen, this._iAdvisorDays, this._bAdvisorSources, oAdvisor.status, oAdvisor.progress, oAdvisor.error, this._oAdvisorReport?.end, bAdvisorStale, oAdvisorInventory.entries.length, oAdvisorInventory.omitted]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = `<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || 'Heizungsanlage')}</h2>${bAdvisor ? renderAdvisorButton(this._bAdvisorOpen, oAdvisor.status, bAdvisorStale || this._oAdvisorJournal?.active ? null : this._oAdvisorReport, oHeaderPlan) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAdvisor && this._bAdvisorOpen ? renderAdvisorPanel(oAdvisor, this._oAdvisorReport, this._iAdvisorDays, this._bAdvisorSources, oAdvisorInventory, bAdvisorStale, oGuided) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? '<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>' : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
	}
}

// --- src/editor/fields.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorField
// Date:         2026-12-23
// Return Value: string
// Comments:     Native entity picker when available, datalist fallback otherwise.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorField(sLabel, sPath, vValue, sKind = 'text', sDomains = '')
{
	const sKey = escapeHtml(sPath);
	const sValue = escapeHtml(vValue);
	const sSafeLabel = escapeHtml(sLabel);
	if (sKind === 'checkbox')
	{
		return `<label class="check-field"><input type="checkbox" data-path="${sKey}" ${vValue ? 'checked' : ''}/>${sSafeLabel}</label>`;
	}
	if (sKind === 'entity' && globalThis.customElements?.get('ha-entity-picker'))
	{
		return `<label class="field"><span>${sSafeLabel}</span><ha-entity-picker data-picker="${sKey}" data-domains="${escapeHtml(sDomains)}" aria-label="${sSafeLabel}"></ha-entity-picker></label>`;
	}
	return `<label class="field"><span>${sSafeLabel}</span><input type="text" data-path="${sKey}" value="${sValue}" ${sKind === 'entity' ? 'list="entity-ids" placeholder="sensor.…" autocomplete="off"' : ''}/></label>`;
}

function editorNumber(sLabel, sPath, dValue, dMin, dMax, dStep = 1)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><input type="number" data-path="${escapeHtml(sPath)}" value="${escapeHtml(dValue)}" min="${dMin}" max="${dMax}" step="${dStep}"/></label>`;
}

function editorColor(sLabel, sPath, sValue, sFallback)
{
	const sHex = sValue.length === 4 ? '#' + [...sValue.slice(1)].map(sChar => sChar + sChar).join('') : sValue || sFallback;
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><div class="appearance-color"><input type="color" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} auswählen" value="${escapeHtml(sHex)}"/><input type="text" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} Hex-Wert" value="${escapeHtml(sValue)}" placeholder="Automatisch (#RRGGBB)" maxlength="7"/></div></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorSelect
// Date:         2026-12-23
// Return Value: string
// Comments:     Render a configuration select with explicit allowed values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorSelect(sLabel, sPath, sValue, aOptions)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><select data-path="${escapeHtml(sPath)}">${aOptions.map(([sOption, sText]) => `<option value="${escapeHtml(sOption)}" ${sOption === sValue ? 'selected' : ''}>${escapeHtml(sText)}</option>`).join('')}</select></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getConfigValue
// Date:         2026-12-23
// Return Value: any
// Comments:     Resolve a path generated internally by the visual editor.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function getConfigValue(oConfig, sPath)
{
	return sPath.split('.').reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     setConfigValue
// Date:         2026-12-23
// Return Value: void
// Comments:     Update an existing config property; never construct arbitrary paths.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function setConfigValue(oConfig, sPath, vValue)
{
	const aParts = sPath.split('.');
	if (aParts.some((sKey) => ['__proto__', 'prototype', 'constructor'].includes(sKey))) return;
	const sLast = aParts.pop();
	const oParent = aParts.reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
	if (oParent && Object.hasOwn(oParent, sLast)) oParent[sLast] = vValue;
}

// --- src/editor/view.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorButton
// Date:         2026-12-23
// Return Value: string
// Comments:     Structural actions are local configuration edits only.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorButton(sAction, sPath, sLabel, bDisabled = false, sClass = '')
{
	return `<button type="button" class="${sClass}" data-action="${sAction}" data-list="${escapeHtml(sPath)}" ${bDisabled ? 'disabled' : ''}>${escapeHtml(sLabel)}</button>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderStrandEditor
// Date:         2026-12-23
// Return Value: string
// Comments:     Manifold assignment board; native drag handles and select/button
//               alternatives for keyboard and touch. Only configuration changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderStrandEditor(oCircuit, iCircuit)
{
	const iCount = strandCount(oCircuit.strand_count);
	const sPath = `circuits.${iCircuit}.strand_count`;
	const sSelect = editorSelect('Anzahl Stränge', sPath, oCircuit.strand_count, [['auto', 'Automatisch (3 Räume pro Zeile)'], ['1', '1 Strang'], ['2', '2 Stränge'], ['3', '3 Stränge']]);
	if (iCount === null) return `${sSelect}<p class="sub-label">Für eine freie Zuordnung 1–3 Stränge auswählen. Die bisherige Reihenfolge bleibt als Ausgangspunkt erhalten.</p>`;
	const fnMoveSelect = (sKind, iRoom, iEmitter, iStrand, sName) => `<select class="strand-select" data-move-kind="${sKind}" data-move-circuit="${iCircuit}" data-move-room="${iRoom}" data-move-emitter="${iEmitter}" aria-label="${escapeHtml(sName)} in Strang verschieben"><option value="" selected>${sKind === 'room' ? 'Raum verschieben …' : 'Zielstrang …'}</option>${Array.from({ length: iCount }, (_, iIndex) => `<option value="${iIndex + 1}" ${sKind === 'emitter' && iStrand === iIndex + 1 ? 'disabled' : ''}>${escapeHtml(strandName(oCircuit, iIndex + 1))}</option>`).join('')}</select>`;
	const sRows = groupStrands(oCircuit).map((oStrand) =>
	{
		const sTarget = `data-drop-circuit="${iCircuit}" data-drop-strand="${oStrand.number}"`;
		const sRooms = oStrand.rooms.map((oGroup, iPosition) =>
		{
			const oRoom = oCircuit.rooms[oGroup.index];
			const sDrag = `data-drag-circuit="${iCircuit}" data-drag-room="${oGroup.index}"`;
			const sRoomName = escapeHtml(oRoom.name || `Raum ${oGroup.index + 1}`);
			const fnOrderButton = (iDirection, bDisabled) => `<button type="button" class="strand-order" data-order-circuit="${iCircuit}" data-order-strand="${oStrand.number}" data-order-room="${oGroup.index}" data-order-direction="${iDirection}" aria-label="${sRoomName} nach ${iDirection < 0 ? 'vorne' : 'hinten'}" ${bDisabled ? 'disabled' : ''}>${iDirection < 0 ? '↑' : '↓'}</button>`;
			return `<div class="strand-room" ${sTarget} data-drop-before="${oGroup.index}"><div class="strand-room-head"><button type="button" class="strand-grip" draggable="true" data-drag-kind="room" ${sDrag} title="Ganzen Raum mit allen Heizflächen ziehen" aria-label="${sRoomName} komplett ziehen">⠿ ${sRoomName}</button><div class="strand-order-buttons">${fnOrderButton(-1, iPosition === 0)}${fnOrderButton(1, iPosition === oStrand.rooms.length - 1)}</div></div>${fnMoveSelect('room', oGroup.index, -1, oStrand.number, oRoom.name)}${oGroup.emitters.map((iEmitter) => {
				const oEmitter = oRoom.emitters[iEmitter];
				const sName = oEmitter.name || `Heizfläche ${iEmitter + 1}`;
				return `<div class="strand-emitter"><button type="button" class="strand-grip emitter-grip" draggable="true" data-drag-kind="emitter" ${sDrag} data-drag-emitter="${iEmitter}" title="Nur diese Heizfläche ziehen" aria-label="${escapeHtml(oRoom.name + ': ' + sName)} ziehen">⠿ ${escapeHtml(sName)}</button>${fnMoveSelect('emitter', oGroup.index, iEmitter, oStrand.number, oRoom.name + ': ' + sName)}</div>`;
			}).join('')}</div>`;
		}).join('');
		return `<section class="strand-lane" ${sTarget}><div class="strand-heading"><label><span>Strang ${oStrand.number} · Name</span><input type="text" data-path="circuits.${iCircuit}.strand_names.${oStrand.number - 1}" value="${escapeHtml(oCircuit.strand_names?.[oStrand.number - 1] || '')}" placeholder="Strang ${oStrand.number}" maxlength="48"/></label><small>${oStrand.rooms.length} ${oStrand.rooms.length === 1 ? 'Raumgruppe' : 'Raumgruppen'}</small></div><div class="strand-rooms">${sRooms || '<span class="strand-empty">Leer – Raum oder Heizfläche hier ablegen</span>'}<div class="strand-end" ${sTarget}>＋ Am Ende dieses Strangs ablegen</div></div></section>`;
	}).join('');
	return `${sSelect}<p class="sub-label">Einfachste Bedienung: Zielstrang im Auswahlfeld wählen. Zum Sortieren die Pfeile nutzen. Alternativ den Raum am Namensgriff oder eine einzelne Heizfläche am eigenen Griff ziehen; auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen. Beim Reduzieren der Anzahl werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Leere Stränge erscheinen nur hier.</p><div class="strand-board">${sRows}</div>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderEditor
// Date:         2026-12-23
// Return Value: string
// Comments:     Nested editor for arbitrary circuits, rooms and surfaces.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderEditor(oConfig, aOpen, aEntityIds)
{
	const fnDetails = (sKey, sTitle, sBody) => `<details data-section="${escapeHtml(sKey)}" ${aOpen.includes(sKey) ? 'open' : ''}><summary>${escapeHtml(sTitle)}</summary>${sBody}</details>`;
	const fnEntity = (sLabel, sPath, sValue, sDomains = 'sensor,binary_sensor,switch,input_boolean,input_number,number,climate') => editorField(sLabel, sPath, sValue, 'entity', sDomains);
	const aGeneral = [editorField('Kartentitel', 'title', oConfig.title), editorField('Name des Wärmeerzeugers', 'boiler_name', oConfig.boiler_name), editorSelect('Darstellung', 'theme', oConfig.theme, [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']]), editorField('Animationen aktivieren', 'animations', oConfig.animations, 'checkbox'), editorField('Legende anzeigen', 'show_legend', oConfig.show_legend, 'checkbox'), editorField('Gas/Strom: Vergleich zum Vortag anzeigen', 'show_energy_comparison', oConfig.show_energy_comparison, 'checkbox'), '<p class="sub-label">Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.</p>', editorField('Heating Advisor anzeigen', 'show_advisor', oConfig.show_advisor, 'checkbox'), editorField('Advisor: zusätzliche relevante Entitäten automatisch erkennen', 'advisor_discovery', oConfig.advisor_discovery, 'checkbox'), editorField('Advisor: weitere Entitäts-IDs (kommagetrennt, optional)', 'advisor_extra_entities', oConfig.advisor_extra_entities), '<p class="sub-label">Der Advisor liest erst nach Analyse-Start historische HA-Daten, ausschließlich lesend. Er verändert keine Sollwerte.</p>', editorField('Sollwerte über Plus/Minus verändern (optional)', 'allow_controls', oConfig.allow_controls, 'checkbox'), '<p class="sub-label">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>'];
	const aAppearance = [
		editorColor('Hintergrundfarbe', 'background_color', oConfig.background_color, '#111315'),
		editorNumber('Hintergrunddeckkraft (%)', 'background_opacity', oConfig.background_opacity, 0, 100),
		editorColor('Rahmenfarbe', 'border_color', oConfig.border_color, '#bcbfc3'),
		editorNumber('Rahmendeckkraft (%)', 'border_opacity', oConfig.border_opacity, 0, 100),
		editorNumber('Rahmenstärke (px, 0 = aus)', 'border_width', oConfig.border_width, 0, 8, .5),
		editorNumber('Eckenradius (px)', 'border_radius', oConfig.border_radius, 0, 50),
		editorField('Schatten anzeigen', 'show_shadow', oConfig.show_shadow, 'checkbox'),
		editorColor('Schattenfarbe', 'shadow_color', oConfig.shadow_color, '#000000'),
		editorNumber('Schattendeckkraft (%)', 'shadow_opacity', oConfig.shadow_opacity, 0, 100),
		editorNumber('Schattenunschärfe (px)', 'shadow_blur', oConfig.shadow_blur, 0, 40),
		editorNumber('Schattenausdehnung (px)', 'shadow_spread', oConfig.shadow_spread, -10, 20),
		editorNumber('Schatten X (px)', 'shadow_x', oConfig.shadow_x, -20, 20),
		editorNumber('Schatten Y (px)', 'shadow_y', oConfig.shadow_y, -20, 20),
		'<p class="sub-label">0 % = transparent, leere Farben = automatisch. Die Außenkarte und die folgenden Anlagenflächen lassen sich unabhängig gestalten.</p>',
		'<h4>Flächen im Anlagenschema</h4>',
		editorColor('Heizkreisfläche: Farbe', 'circuit_background_color', oConfig.circuit_background_color, '#202326'),
		editorNumber('Heizkreisfläche: Deckkraft (%)', 'circuit_background_opacity', oConfig.circuit_background_opacity, 0, 100),
		editorColor('Raumflächen: Farbe', 'room_background_color', oConfig.room_background_color, '#202326'),
		editorNumber('Raumflächen: Deckkraft (%)', 'room_background_opacity', oConfig.room_background_opacity, 0, 100),
		editorColor('Einstellpanel: Farbe', 'settings_background_color', oConfig.settings_background_color, '#202326'),
		editorNumber('Einstellpanel: Deckkraft (%)', 'settings_background_opacity', oConfig.settings_background_opacity, 0, 100),
		editorColor('Messinstrumente: Farbe', 'instrument_background_color', oConfig.instrument_background_color, '#202326'),
		editorNumber('Messinstrumente: Deckkraft (%)', 'instrument_background_opacity', oConfig.instrument_background_opacity, 0, 100),
		'<p class="sub-label">Standardmäßig transparente Flächen mit dezenten Konturen. Wärmeerzeuger, Speicher, Bedientasten und Prozesssymbole behalten ihre eigene Darstellung.</p>',
		editorButton('reset-appearance', '', 'Standard-Kartenstil wiederherstellen'),
	];
	const aMain = [
		['heating_enabled', 'Raumheizung freigegeben (Climate oder Ein/Aus, optional)'], ['burner', 'Brenner Ein/Aus'], ['burner_modulation', 'Brennermodulation'], ['pump', 'Pumpe Ein/Aus'], ['pump_modulation', 'Pumpenmodulation'],
		['flow', 'Volumenstrom'], ['supply', 'Vorlauftemperatur'], ['return', 'Rücklauftemperatur (optional)'], ['pressure', 'Anlagendruck'], ['outdoor', 'Außentemperatur'],
		['gas_today', 'Gasverbrauch heute'], ['electricity_today', 'Stromverbrauch heute'],
	].map(([sKey, sLabel]) => fnEntity(sLabel, `entities.${sKey}`, oConfig.entities[sKey]));
	const aStates = ['burner', 'pump', 'charge', 'heating_enabled'].map((sKey) =>
	{
		const sLabel = { burner: 'Brenner', pump: 'Pumpe', charge: 'Speicherladung', heating_enabled: 'Raumheizung freigegeben' }[sKey];
		return editorField(`${sLabel}: EIN-Zustand (optional)`, `states.${sKey}_active`, oConfig.states[`${sKey}_active`]) + editorField(`${sLabel}: AUS-Zustand (optional)`, `states.${sKey}_inactive`, oConfig.states[`${sKey}_inactive`]);
	});
	const aStorage = [editorField('Warmwasserspeicher darstellen', 'show_storage', oConfig.show_storage, 'checkbox'), editorField('Name des Speichers', 'storage_name', oConfig.storage_name), fnEntity('Warmwasserladung aktiv/inaktiv', 'entities.charge', oConfig.entities.charge), fnEntity('Speichertemperatur (optional)', 'entities.storage_temperature', oConfig.entities.storage_temperature), fnEntity('Speicher-Solltemperatur (optional)', 'entities.storage_target', oConfig.entities.storage_target, 'number,input_number,sensor,water_heater'), '<p class="sub-label">Das Schema nimmt eine Anlage mit Umschaltung zwischen Heizkreis und Speicherladung an. Die Ladeentität muss die tatsächliche Ladephase abbilden.</p>'];
	const sCircuits = oConfig.circuits.map((oCircuit, iCircuit) =>
	{
		const sC = `circuits.${iCircuit}`;
		const aFields = [editorField('Name', `${sC}.name`, oCircuit.name), fnEntity('Eigene Kreispumpe (optional)', `${sC}.pump_entity`, oCircuit.pump_entity), editorField('Kreispumpe: EIN-Zustand (optional)', `${sC}.pump_active_value`, oCircuit.pump_active_value), editorField('Kreispumpe: AUS-Zustand (optional)', `${sC}.pump_inactive_value`, oCircuit.pump_inactive_value), fnEntity('Volumenstrom des Kreises (optional)', `${sC}.flow_entity`, oCircuit.flow_entity), fnEntity('Vorlauf des Kreises (optional)', `${sC}.supply_entity`, oCircuit.supply_entity), fnEntity('Rücklauf des Kreises (optional)', `${sC}.return_entity`, oCircuit.return_entity), fnEntity('Raum-Solltemperatur des Heizkreises', `${sC}.room_target_entity`, oCircuit.room_target_entity, 'number,input_number,sensor,climate'), fnEntity('Heizkennlinie: Verschiebung / Niveau', `${sC}.level_entity`, oCircuit.level_entity, 'number,input_number,sensor'), fnEntity('Heizkennlinie: Neigung', `${sC}.slope_entity`, oCircuit.slope_entity, 'number,input_number,sensor')];
		const sRooms = oCircuit.rooms.map((oRoom, iRoom) =>
		{
			const sR = `${sC}.rooms.${iRoom}`;
			const aRoomFields = [editorField('Raumname', `${sR}.name`, oRoom.name), fnEntity('Raumtemperatur (optional, sonst bevorzugt Heizkörperthermostat)', `${sR}.temperature_entity`, oRoom.temperature_entity, 'sensor'), fnEntity('Raum-Sollwert (optional, sonst bevorzugt Heizkörperthermostat)', `${sR}.target_entity`, oRoom.target_entity, 'sensor,input_number,number')];
			const sEmitters = oRoom.emitters.map((oEmitter, iEmitter) =>
			{
				const sE = `${sR}.emitters.${iEmitter}`;
				const bFloor = oEmitter.type === 'floor';
				const sFields = editorSelect('Heizfläche', `${sE}.type`, oEmitter.type, [['radiator', 'Heizkörper'], ['floor', 'Fußbodenheizung']]) + editorField('Bezeichnung', `${sE}.name`, oEmitter.name) + fnEntity(bFloor ? 'Fußbodenheizung: Climate oder Schaltausgang' : 'Heizkörperthermostat', `${sE}.entity`, oEmitter.entity, bFloor ? 'climate,switch,binary_sensor,input_boolean,sensor' : 'climate') + (bFloor ? fnEntity('Zusätzlicher Schaltausgang (optional)', `${sE}.switch_entity`, oEmitter.switch_entity, 'switch,binary_sensor,input_boolean,sensor') + editorField('EIN-Zustand (optional)', `${sE}.active_value`, oEmitter.active_value) + editorField('AUS-Zustand (optional)', `${sE}.inactive_value`, oEmitter.inactive_value) : '<p class="sub-label">Ist/Soll und hvac_action; ohne Heizanforderung wird der Bedarf nur geschätzt.</p>') + editorButton('remove', sE, 'Heizfläche entfernen', false, 'remove');
				return fnDetails(sE, oEmitter.name || `Heizfläche ${iEmitter + 1}`, sFields);
			}).join('');
			return fnDetails(sR, oRoom.name || `Raum ${iRoom + 1}`, aRoomFields.join('') + sEmitters + `<div class="actions">${editorButton('add-radiator', `${sR}.emitters`, '+ Heizkörper', oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('add-floor', `${sR}.emitters`, '+ Fußbodenheizung', oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('remove', sR, 'Raum entfernen', false, 'remove')}</div>`);
		}).join('');
		return fnDetails(sC, oCircuit.name || `Heizkreis ${iCircuit + 1}`, fnDetails(`${sC}.strands`, 'Strangzuordnung und Reihenfolge', renderStrandEditor(oCircuit, iCircuit)) + aFields.join('') + sRooms + `<div class="actions">${editorButton('add-room', `${sC}.rooms`, '+ Raum hinzufügen', oCircuit.rooms.length >= MAX_ROOMS)}${editorButton('remove', sC, 'Heizkreis entfernen', false, 'remove')}</div>`);
	}).join('');
	return `<div class="editor"><div class="editor-header"><span>Heating Topology Card</span><small>v${VERSION}</small></div><p class="intro">Alpha · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id="entity-ids">${aEntityIds.map((sId) => `<option value="${escapeHtml(sId)}"></option>`).join('')}</datalist>${fnDetails('general', 'Allgemein', aGeneral.join(''))}${fnDetails('appearance', 'Hintergrund und Rahmen', aAppearance.join(''))}${fnDetails('main', 'Wärmeerzeuger, Hydraulik und Energie', aMain.join('') + fnDetails('states', 'Abweichende Zustandswerte (optional)', '<p class="sub-label">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>' + aStates.join('')))}${fnDetails('storage', 'Warmwasserbereitung', aStorage.join(''))}${fnDetails('circuits', 'Heizkreise und Räume', sCircuits + editorButton('add-circuit', 'circuits', '+ Heizkreis hinzufügen', oConfig.circuits.length >= MAX_CIRCUITS))}</div>`;
}

// --- src/editor/editor.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyEditor
// Date:         2026-12-23
// Comments:     HA visual editor with nested, repeatable configuration elements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class HeatingTopologyEditor extends HTMLElement
{
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sRenderedConfig = '';
		this._aOpen = ['general', 'main'];
		this._bInitialized = false;
		this.shadowRoot.addEventListener('change', (oEvent) => this._change(oEvent));
		this.shadowRoot.addEventListener('click', (oEvent) => this._action(oEvent));
		this._oDrag = null;
		this.shadowRoot.addEventListener('dragstart', (oEvent) => this._startDrag(oEvent));
		this.shadowRoot.addEventListener('dragover', (oEvent) => this._overDrag(oEvent));
		this.shadowRoot.addEventListener('dragleave', (oEvent) => this._leaveDrag(oEvent));
		this.shadowRoot.addEventListener('drop', (oEvent) => this._dropDrag(oEvent));
		this.shadowRoot.addEventListener('dragend', () => this._clearDrag());
	}

	setConfig(oConfig)
	{
		this._oConfig = normalizeConfig(oConfig);
		if (JSON.stringify(this._oConfig) !== this._sRenderedConfig) this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		if (!this._bInitialized && this._oConfig) this._render();
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]')) oPicker.hass = oHass;
		const oDatalist = this.shadowRoot.querySelector('datalist');
		if (oDatalist)
		{
			const aIds = Object.keys(oHass?.states ?? {}).sort();
			const sIds = aIds.join('\n');
			if (sIds !== this._sEntityIds)
			{
				this._sEntityIds = sIds;
				oDatalist.replaceChildren(...aIds.map((sId) =>
				{
					const oOption = document.createElement('option');
					oOption.value = sId;
					return oOption;
				}));
			}
		}
	}

	_rememberSections()
	{
		if (this._bInitialized) this._aOpen = [...this.shadowRoot.querySelectorAll('details[open]')].map((oDetails) => oDetails.dataset.section);
	}

	_render()
	{
		this._rememberSections();
		this._clearDrag();
		const oConfig = this._oConfig || createDefaultConfig();
		const aIds = Object.keys(this._oHass?.states ?? {}).sort();
		this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>${renderEditor(oConfig, this._aOpen, aIds)}`;
		this._sRenderedConfig = JSON.stringify(oConfig);
		this._sEntityIds = aIds.join('\n');
		this._bInitialized = true;
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]'))
		{
			const sPath = oPicker.dataset.picker;
			oPicker.hass = this._oHass;
			oPicker.value = getConfigValue(oConfig, sPath) || '';
			oPicker.allowCustomEntity = true;
			oPicker.includeDomains = oPicker.dataset.domains.split(',').filter(Boolean);
			oPicker.addEventListener('value-changed', (oEvent) =>
			{
				oEvent.stopPropagation();
				if (typeof oEvent.detail?.value !== 'string' && oEvent.detail?.value != null) return;
				this._setField(sPath, oEvent.detail?.value || '');
			});
		}
	}

	_emit(oNext, bRender = false)
	{
		this._oConfig = normalizeConfig(oNext);
		if (bRender) this._render();
		else this._sRenderedConfig = JSON.stringify(this._oConfig);
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: structuredClone(this._oConfig) }, bubbles: true, composed: true }));
	}

	_setField(sPath, vValue)
	{
		if (!this._oConfig || getConfigValue(this._oConfig, sPath) === vValue) return;
		const oNext = structuredClone(this._oConfig);
		setConfigValue(oNext, sPath, vValue);
		const bTypeChange = sPath.endsWith('.type');
		if (bTypeChange)
		{
			const oEmitter = getConfigValue(oNext, sPath.slice(0, -5));
			const oDefault = createEmitter(vValue);
			oEmitter.name = oDefault.name;
			oEmitter.entity = '';
			oEmitter.switch_entity = '';
			oEmitter.active_value = '';
			oEmitter.inactive_value = '';
		}
		this._emit(oNext, bTypeChange || sPath.endsWith('.name') || sPath.endsWith('.strand_count') || sPath.includes('.strand_names.') || /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sPath));
	}

	_change(oEvent)
	{
		const oField = oEvent.target;
		if (oField?.dataset?.moveKind)
		{
			if (oField.value) this._moveItem(Number(oField.dataset.moveCircuit), { kind: oField.dataset.moveKind, room: Number(oField.dataset.moveRoom), emitter: Number(oField.dataset.moveEmitter) }, Number(oField.value));
			oField.value = '';
			return;
		}
		const sPath = oField?.dataset?.path;
		if (!sPath) return;
		this._setField(sPath, oField.type === 'checkbox' ? oField.checked : oField.value);
	}

	// Only the visual editor changes manifold assignments. No HA service calls.
	_moveItem(iCircuit, oSource, iStrand, iBefore = null)
	{
		if (!this._oConfig) return;
		const oNext = structuredClone(this._oConfig);
		if (moveStrandItem(oNext.circuits[iCircuit], oSource, iStrand, iBefore)) this._emit(oNext, true);
	}

	_startDrag(oEvent)
	{
		const oGrip = oEvent.target.closest?.('[data-drag-kind]');
		if (!oGrip || !oEvent.dataTransfer) return;
		this._clearDrag();
		this._oDrag = { circuit: Number(oGrip.dataset.dragCircuit), kind: oGrip.dataset.dragKind, room: Number(oGrip.dataset.dragRoom), emitter: Number(oGrip.dataset.dragEmitter) };
		oEvent.dataTransfer.effectAllowed = 'move';
		oEvent.dataTransfer.setData('text/plain', 'heating-topology-layout');
		oGrip.classList.add('strand-dragging');
		oEvent.stopPropagation();
	}

	_dragTarget(oEvent)
	{
		const oTarget = oEvent.target.closest?.('[data-drop-strand]');
		return this._oDrag && oTarget && Number(oTarget.dataset.dropCircuit) === this._oDrag.circuit ? oTarget : null;
	}

	_overDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget) return;
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oEvent.dataTransfer) oEvent.dataTransfer.dropEffect = 'move';
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active')) if (oNode !== oTarget) oNode.classList.remove('strand-drop-active');
		oTarget.classList.add('strand-drop-active');
	}

	_leaveDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (oTarget && !oTarget.contains(oEvent.relatedTarget)) oTarget.classList.remove('strand-drop-active');
	}

	_clearDrag()
	{
		this._oDrag = null;
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active, .strand-dragging')) oNode.classList.remove('strand-drop-active', 'strand-dragging');
	}

	_dropDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget) return;
		oEvent.preventDefault();
		oEvent.stopPropagation();
		const oSource = this._oDrag;
		const iBefore = oTarget.dataset.dropBefore === undefined ? null : Number(oTarget.dataset.dropBefore);
		const iStrand = Number(oTarget.dataset.dropStrand);
		this._clearDrag();
		this._moveItem(oSource.circuit, oSource, iStrand, iBefore);
	}

	_action(oEvent)
	{
		const oOrder = oEvent.target.closest?.('[data-order-room]');
		if (oOrder && this._oConfig && !oOrder.disabled)
		{
			const oNext = structuredClone(this._oConfig);
			const oCircuit = oNext.circuits[Number(oOrder.dataset.orderCircuit)];
			if (reorderStrandRoom(oCircuit, Number(oOrder.dataset.orderStrand), Number(oOrder.dataset.orderRoom), Number(oOrder.dataset.orderDirection))) this._emit(oNext, true);
			return;
		}
		const oButton = oEvent.target.closest?.('[data-action]');
		if (!oButton || !this._oConfig || oButton.disabled) return;
		const sAction = oButton.dataset.action;
		const sPath = oButton.dataset.list;
		const oNext = structuredClone(this._oConfig);
		if (sAction === 'reset-appearance')
		{
			const oDefaults = createDefaultConfig();
			for (const sKey of Object.keys(oDefaults).filter(sKey => /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sKey))) oNext[sKey] = oDefaults[sKey];
		}
		else if (sAction === 'remove')
		{
			const aPath = sPath.split('.');
			const iIndex = Number(aPath.pop());
			const aList = getConfigValue(oNext, aPath.join('.'));
			if (!Array.isArray(aList) || !Number.isInteger(iIndex) || iIndex < 0 || iIndex >= aList.length) return;
			aList.splice(iIndex, 1);
		}
		else
		{
			const aList = getConfigValue(oNext, sPath);
			if (!Array.isArray(aList)) return;
			if (sAction === 'add-circuit' && aList.length < MAX_CIRCUITS) aList.push(createCircuit(`Heizkreis ${aList.length + 1}`));
			else if (sAction === 'add-room' && aList.length < MAX_ROOMS) aList.push(createRoom(`Raum ${aList.length + 1}`));
			else if (sAction === 'add-radiator' && aList.length < MAX_EMITTERS) aList.push(createEmitter());
			else if (sAction === 'add-floor' && aList.length < MAX_EMITTERS) aList.push(createEmitter('floor'));
			else return;
		}
		this._emit(oNext, true);
	}
}

// --- src/register.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     registerCard
// Date:         2026-12-23
// Return Value: void
// Comments:     Register custom elements exactly once; no external dependencies.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function registerCard()
{
	if (!customElements.get(EDITOR_TYPE)) customElements.define(EDITOR_TYPE, HeatingTopologyEditor);
	if (!customElements.get(CARD_TYPE)) customElements.define(CARD_TYPE, HeatingTopologyCard);
	window.customCards = window.customCards || [];
	if (!window.customCards.some((oCard) => oCard.type === CARD_TYPE))
	{
		window.customCards.push({ type: CARD_TYPE, name: 'Heating Topology Card', description: 'Hydraulisches Anlagenbild mit Live-Zuständen, Heizkreisen und Räumen (Alpha).', preview: true });
	}
	console.info(`%c HEATING TOPOLOGY CARD %c ${VERSION} `, 'background:#344a5c;color:white;font-weight:bold;', 'background:#59656f;color:white;');
}
registerCard();

})();
