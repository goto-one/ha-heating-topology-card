import { FUEL_TYPES, fuelLabels } from '../configuration/fuel.js';
import { VERSION, MAX_CIRCUITS, MAX_ROOMS, MAX_EMITTERS } from '../core/constants.js';
import { escapeHtml } from '../core/helpers.js';
import { groupStrands, strandCount, strandName } from '../topology/strands.js';
import { editorField, editorSelect, editorNumber, editorColor } from './fields.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorButton
// Date:         2026-12-23
// Return Value: string
// Comments:     Structural actions are local configuration edits only.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function editorButton(sAction, sPath, sLabel, bDisabled = false, sClass = '')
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
export function renderStrandEditor(oCircuit, iCircuit)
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
export function renderEditor(oConfig, aOpen, aEntityIds)
{
	const fnDetails = (sKey, sTitle, sBody) => `<details data-section="${escapeHtml(sKey)}" ${aOpen.includes(sKey) ? 'open' : ''}><summary>${escapeHtml(sTitle)}</summary>${sBody}</details>`;
	const fnEntity = (sLabel, sPath, sValue, sDomains = 'sensor,binary_sensor,switch,input_boolean,input_number,number,climate') => editorField(sLabel, sPath, sValue, 'entity', sDomains);
	const oFuel = fuelLabels(oConfig.fuel_type);
	const aGeneral = [editorField('Kartentitel', 'title', oConfig.title), editorField('Name des Wärmeerzeugers', 'boiler_name', oConfig.boiler_name), editorSelect('Heizungstyp', 'fuel_type', oFuel.id, FUEL_TYPES.map(([sId, sName]) => [sId, sName])), editorSelect('Darstellung', 'theme', oConfig.theme, [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']]), editorField('Animationen aktivieren', 'animations', oConfig.animations, 'checkbox'), editorField('Legende anzeigen', 'show_legend', oConfig.show_legend, 'checkbox'), editorField(`${oFuel.short}/Strom: Vergleich zum Vortag anzeigen`, 'show_energy_comparison', oConfig.show_energy_comparison, 'checkbox'), '<p class="sub-label">Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.</p>', editorField('Heating Analysis anzeigen', 'show_advisor', oConfig.show_advisor, 'checkbox'), editorField('Analyse: zusätzliche relevante Entitäten automatisch erkennen', 'advisor_discovery', oConfig.advisor_discovery, 'checkbox'), editorField('Analyse: weitere Entitäts-IDs (kommagetrennt, optional)', 'advisor_extra_entities', oConfig.advisor_extra_entities), '<p class="sub-label">Die Betriebsanalyse liest erst nach Analyse-Start historische HA-Daten. Keine Einstellvorschläge oder automatischen Sollwertänderungen.</p>', editorField('Sollwerte über Plus/Minus verändern (optional)', 'allow_controls', oConfig.allow_controls, 'checkbox'), '<p class="sub-label">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>'];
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
		['heating_enabled', 'Raumheizung freigegeben (Climate oder Ein/Aus, optional)'], ['burner', `${oFuel.burner} Ein/Aus`], ['burner_modulation', `${oFuel.modulation} (optional)`], ['pump', 'Pumpe Ein/Aus'], ['pump_modulation', 'Pumpenmodulation'],
		['flow', 'Volumenstrom'], ['supply', 'Vorlauftemperatur'], ['return', 'Rücklauftemperatur (optional)'], ['pressure', 'Anlagendruck'], ['outdoor', 'Außentemperatur'],
		['gas_today', `${oFuel.consumption} heute`], ['electricity_today', 'Stromverbrauch heute'], ['electricity_power', 'Elektrische Leistung der Anlage (W/kW, optional)'],
	].map(([sKey, sLabel]) => fnEntity(sLabel, `entities.${sKey}`, oConfig.entities[sKey]));
	const aStates = ['burner', 'pump', 'charge', 'heating_enabled'].map((sKey) =>
	{
		const sLabel = { burner: oFuel.burner, pump: 'Pumpe', charge: 'Speicherladung', heating_enabled: 'Raumheizung freigegeben' }[sKey];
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
	return `<div class="editor"><div class="editor-header"><span>Heating Topology Card</span><small>v${VERSION}</small></div><p class="intro">Beta · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id="entity-ids">${aEntityIds.map((sId) => `<option value="${escapeHtml(sId)}"></option>`).join('')}</datalist>${fnDetails('general', 'Allgemein', aGeneral.join(''))}${fnDetails('appearance', 'Hintergrund und Rahmen', aAppearance.join(''))}${fnDetails('main', 'Wärmeerzeuger, Hydraulik und Energie', aMain.join('') + fnDetails('states', 'Abweichende Zustandswerte (optional)', '<p class="sub-label">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>' + aStates.join('')))}${fnDetails('storage', 'Warmwasserbereitung', aStorage.join(''))}${fnDetails('circuits', 'Heizkreise und Räume', sCircuits + editorButton('add-circuit', 'circuits', '+ Heizkreis hinzufügen', oConfig.circuits.length >= MAX_CIRCUITS))}</div>`;
}
