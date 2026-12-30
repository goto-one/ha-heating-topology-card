import { htText, htTemplate, HT_LANGUAGES } from '../localization/i18n.js';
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
	const sSelect = editorSelect(htText('Anzahl Stränge'), sPath, oCircuit.strand_count, [['auto', htText('Automatisch (3 Räume pro Zeile)')], ['1', htText('1 Strang')], ['2', htText('2 Stränge')], ['3', htText('3 Stränge')]]);
	if (iCount === null)
	{
		return htTemplate`${sSelect}<p class="sub-label">Für eine freie Zuordnung 1–3 Stränge auswählen. Die bisherige Reihenfolge bleibt als Ausgangspunkt erhalten.</p>`;
	}
	const fnMoveSelect = (sKind, iRoom, iEmitter, iStrand, sName) => htTemplate`<select class="strand-select" data-move-kind="${sKind}" data-move-circuit="${iCircuit}" data-move-room="${iRoom}" data-move-emitter="${iEmitter}" aria-label="${escapeHtml(sName)} in Strang verschieben"><option value="" selected>${sKind === 'room' ? htText('Raum verschieben …') : htText('Zielstrang …')}</option>${Array.from({ length: iCount }, (_, iIndex) => `<option value="${iIndex + 1}" ${sKind === 'emitter' && iStrand === iIndex + 1 ? 'disabled' : ''}>${escapeHtml(strandName(oCircuit, iIndex + 1))}</option>`).join('')}</select>`;
	const sRows = groupStrands(oCircuit).map((oStrand) =>
	{
		const sTarget = `data-drop-circuit="${iCircuit}" data-drop-strand="${oStrand.number}"`;
		const sRooms = oStrand.rooms.map((oGroup, iPosition) =>
		{
			const oRoom = oCircuit.rooms[oGroup.index];
			const sDrag = `data-drag-circuit="${iCircuit}" data-drag-room="${oGroup.index}"`;
			const sRoomName = escapeHtml(oRoom.name || htTemplate`Raum ${oGroup.index + 1}`);
			const fnOrderButton = (iDirection, bDisabled) => htTemplate`<button type="button" class="strand-order" data-order-circuit="${iCircuit}" data-order-strand="${oStrand.number}" data-order-room="${oGroup.index}" data-order-direction="${iDirection}" aria-label="${sRoomName} nach ${iDirection < 0 ? htText('vorne') : htText('hinten')}" ${bDisabled ? 'disabled' : ''}>${iDirection < 0 ? '↑' : '↓'}</button>`;
			return htTemplate`<div class="strand-room" ${sTarget} data-drop-before="${oGroup.index}"><div class="strand-room-head"><button type="button" class="strand-grip" draggable="true" data-drag-kind="room" ${sDrag} title="Ganzen Raum mit allen Heizflächen ziehen" aria-label="${sRoomName} komplett ziehen">⠿ ${sRoomName}</button><div class="strand-order-buttons">${fnOrderButton(-1, iPosition === 0)}${fnOrderButton(1, iPosition === oStrand.rooms.length - 1)}</div></div>${fnMoveSelect('room', oGroup.index, -1, oStrand.number, oRoom.name)}${oGroup.emitters.map((iEmitter) =>
			{
				const oEmitter = oRoom.emitters[iEmitter];
				const sName = oEmitter.name || htTemplate`Heizfläche ${iEmitter + 1}`;
				return htTemplate`<div class="strand-emitter"><button type="button" class="strand-grip emitter-grip" draggable="true" data-drag-kind="emitter" ${sDrag} data-drag-emitter="${iEmitter}" title="Nur diese Heizfläche ziehen" aria-label="${escapeHtml(oRoom.name + ': ' + sName)} ziehen">⠿ ${escapeHtml(sName)}</button>${fnMoveSelect('emitter', oGroup.index, iEmitter, oStrand.number, oRoom.name + ': ' + sName)}</div>`;
			}).join('')}</div>`;
		}).join('');
		return htTemplate`<section class="strand-lane" ${sTarget}><div class="strand-heading"><label><span>Strang ${oStrand.number} · Name</span><input type="text" data-path="circuits.${iCircuit}.strand_names.${oStrand.number - 1}" value="${escapeHtml(oCircuit.strand_names?.[oStrand.number - 1] || '')}" placeholder="Strang ${oStrand.number}" maxlength="48"/></label><small>${oStrand.rooms.length} ${oStrand.rooms.length === 1 ? htText('Raumgruppe') : htText('Raumgruppen')}</small></div><div class="strand-rooms">${sRooms || htText('<span class="strand-empty">Leer – Raum oder Heizfläche hier ablegen</span>')}<div class="strand-end" ${sTarget}>＋ Am Ende dieses Strangs ablegen</div></div></section>`;
	}).join('');
	return htTemplate`${sSelect}<p class="sub-label">Einfachste Bedienung: Zielstrang im Auswahlfeld wählen. Zum Sortieren die Pfeile nutzen. Alternativ den Raum am Namensgriff oder eine einzelne Heizfläche am eigenen Griff ziehen; auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen. Beim Reduzieren der Anzahl werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Leere Stränge erscheinen nur hier.</p><div class="strand-board">${sRows}</div>`;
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
	const aGeneral = [editorSelect(htText('Sprache'), 'language', oConfig.language, [['auto', htText('Automatisch (Home Assistant)')], ...HT_LANGUAGES.map(([sId, sName]) => [sId, sName])]), editorField(htText('Kartentitel'), 'title', oConfig.title), editorField(htText('Name des Wärmeerzeugers'), 'boiler_name', oConfig.boiler_name, 'text', '', htText('Wärmeerzeuger')), editorSelect(htText('Heizungstyp'), 'fuel_type', oFuel.id, FUEL_TYPES.map(([sId]) => [sId, fuelLabels(sId).name])), editorSelect(htText('Darstellung'), 'theme', oConfig.theme, [['auto', htText('Automatisch')], ['light', htText('Hell')], ['dark', htText('Dunkel')]]), editorField(htText('Animationen aktivieren'), 'animations', oConfig.animations, 'checkbox'), editorField(htText('Legende anzeigen'), 'show_legend', oConfig.show_legend, 'checkbox'), editorField(htTemplate`${oFuel.short}/Strom: Vergleich zum Vortag anzeigen`, 'show_energy_comparison', oConfig.show_energy_comparison, 'checkbox'), htText('<p class="sub-label">Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.</p>'), editorField(htText('Heating Analysis anzeigen'), 'show_advisor', oConfig.show_advisor, 'checkbox'), editorField(htText('Analyse: zusätzliche relevante Entitäten automatisch erkennen'), 'advisor_discovery', oConfig.advisor_discovery, 'checkbox'), editorField(htText('Analyse: weitere Entitäts-IDs (kommagetrennt, optional)'), 'advisor_extra_entities', oConfig.advisor_extra_entities), htText('<p class="sub-label">Die Betriebsanalyse liest erst nach Analyse-Start historische HA-Daten. Keine Einstellvorschläge oder automatischen Sollwertänderungen.</p>'), editorField(htText('Sollwerte über Plus/Minus verändern (optional)'), 'allow_controls', oConfig.allow_controls, 'checkbox'), htText('<p class="sub-label">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>')];
	const aAppearance = [
		editorColor(htText('Hintergrundfarbe'), 'background_color', oConfig.background_color, '#111315'),
		editorNumber(htText('Hintergrunddeckkraft (%)'), 'background_opacity', oConfig.background_opacity, 0, 100),
		editorColor(htText('Rahmenfarbe'), 'border_color', oConfig.border_color, '#bcbfc3'),
		editorNumber(htText('Rahmendeckkraft (%)'), 'border_opacity', oConfig.border_opacity, 0, 100),
		editorNumber(htText('Rahmenstärke (px, 0 = aus)'), 'border_width', oConfig.border_width, 0, 8, .5),
		editorNumber(htText('Eckenradius (px)'), 'border_radius', oConfig.border_radius, 0, 50),
		editorField(htText('Schatten anzeigen'), 'show_shadow', oConfig.show_shadow, 'checkbox'),
		editorColor(htText('Schattenfarbe'), 'shadow_color', oConfig.shadow_color, '#000000'),
		editorNumber(htText('Schattendeckkraft (%)'), 'shadow_opacity', oConfig.shadow_opacity, 0, 100),
		editorNumber(htText('Schattenunschärfe (px)'), 'shadow_blur', oConfig.shadow_blur, 0, 40),
		editorNumber(htText('Schattenausdehnung (px)'), 'shadow_spread', oConfig.shadow_spread, -10, 20),
		editorNumber(htText('Schatten X (px)'), 'shadow_x', oConfig.shadow_x, -20, 20),
		editorNumber(htText('Schatten Y (px)'), 'shadow_y', oConfig.shadow_y, -20, 20),
		htText('<p class="sub-label">0 % = transparent, leere Farben = automatisch. Die Außenkarte und die folgenden Anlagenflächen lassen sich unabhängig gestalten.</p>'),
		htText('<h4>Flächen im Anlagenschema</h4>'),
		editorColor(htText('Heizkreisfläche: Farbe'), 'circuit_background_color', oConfig.circuit_background_color, '#202326'),
		editorNumber(htText('Heizkreisfläche: Deckkraft (%)'), 'circuit_background_opacity', oConfig.circuit_background_opacity, 0, 100),
		editorColor(htText('Raumflächen: Farbe'), 'room_background_color', oConfig.room_background_color, '#202326'),
		editorNumber(htText('Raumflächen: Deckkraft (%)'), 'room_background_opacity', oConfig.room_background_opacity, 0, 100),
		editorColor(htText('Einstellpanel: Farbe'), 'settings_background_color', oConfig.settings_background_color, '#202326'),
		editorNumber(htText('Einstellpanel: Deckkraft (%)'), 'settings_background_opacity', oConfig.settings_background_opacity, 0, 100),
		editorColor(htText('Messinstrumente: Farbe'), 'instrument_background_color', oConfig.instrument_background_color, '#202326'),
		editorNumber(htText('Messinstrumente: Deckkraft (%)'), 'instrument_background_opacity', oConfig.instrument_background_opacity, 0, 100),
		htText('<p class="sub-label">Standardmäßig transparente Flächen mit dezenten Konturen. Wärmeerzeuger, Speicher, Bedientasten und Prozesssymbole behalten ihre eigene Darstellung.</p>'),
		editorButton('reset-appearance', '', htText('Standard-Kartenstil wiederherstellen')),
	];
	const aMain = [
		['heating_enabled', htText('Raumheizung freigegeben (Climate oder Ein/Aus, optional)')], ['burner', htTemplate`${oFuel.burner} Ein/Aus`], ['burner_modulation', `${oFuel.modulation} (optional)`], ['pump', htText('Pumpe Ein/Aus')], ['pump_modulation', htText('Pumpenmodulation')],
		['flow', htText('Volumenstrom')], ['supply', htText('Vorlauftemperatur')], ['return', htText('Rücklauftemperatur (optional)')], ['pressure', htText('Anlagendruck')], ['outdoor', htText('Außentemperatur')],
		['gas_today', htTemplate`${oFuel.consumption} heute`], ['electricity_today', htText('Stromverbrauch heute')], ['electricity_power', htText('Elektrische Leistung der Anlage (W/kW, optional)')],
	].map(([sKey, sLabel]) => fnEntity(sLabel, `entities.${sKey}`, oConfig.entities[sKey]));
	const aStates = ['burner', 'pump', 'charge', 'heating_enabled'].map((sKey) =>
	{
		const sLabel = { burner: oFuel.burner, pump: htText('Pumpe'), charge: htText('Speicherladung'), heating_enabled: htText('Raumheizung freigegeben') }[sKey];
		return editorField(htTemplate`${sLabel}: EIN-Zustand (optional)`, `states.${sKey}_active`, oConfig.states[`${sKey}_active`]) + editorField(htTemplate`${sLabel}: AUS-Zustand (optional)`, `states.${sKey}_inactive`, oConfig.states[`${sKey}_inactive`]);
	});
	const aStorage = [editorField(htText('Warmwasserspeicher darstellen'), 'show_storage', oConfig.show_storage, 'checkbox'), editorField(htText('Name des Speichers'), 'storage_name', oConfig.storage_name), fnEntity(htText('Warmwasserladung aktiv/inaktiv'), 'entities.charge', oConfig.entities.charge), fnEntity(htText('Speichertemperatur (optional)'), 'entities.storage_temperature', oConfig.entities.storage_temperature), fnEntity(htText('Speicher-Solltemperatur (optional)'), 'entities.storage_target', oConfig.entities.storage_target, 'number,input_number,sensor,water_heater'), htText('<p class="sub-label">Das Schema nimmt eine Anlage mit Umschaltung zwischen Heizkreis und Speicherladung an. Die Ladeentität muss die tatsächliche Ladephase abbilden.</p>')];
	const sCircuits = oConfig.circuits.map((oCircuit, iCircuit) =>
	{
		const sC = `circuits.${iCircuit}`;
		const aFields = [editorField(htText('Name'), `${sC}.name`, oCircuit.name), fnEntity(htText('Eigene Kreispumpe (optional)'), `${sC}.pump_entity`, oCircuit.pump_entity), editorField(htText('Kreispumpe: EIN-Zustand (optional)'), `${sC}.pump_active_value`, oCircuit.pump_active_value), editorField(htText('Kreispumpe: AUS-Zustand (optional)'), `${sC}.pump_inactive_value`, oCircuit.pump_inactive_value), fnEntity(htText('Volumenstrom des Kreises (optional)'), `${sC}.flow_entity`, oCircuit.flow_entity), fnEntity(htText('Vorlauf des Kreises (optional)'), `${sC}.supply_entity`, oCircuit.supply_entity), fnEntity(htText('Rücklauf des Kreises (optional)'), `${sC}.return_entity`, oCircuit.return_entity), fnEntity(htText('Raum-Solltemperatur des Heizkreises'), `${sC}.room_target_entity`, oCircuit.room_target_entity, 'number,input_number,sensor,climate'), fnEntity(htText('Heizkennlinie: Verschiebung / Niveau'), `${sC}.level_entity`, oCircuit.level_entity, 'number,input_number,sensor'), fnEntity(htText('Heizkennlinie: Neigung'), `${sC}.slope_entity`, oCircuit.slope_entity, 'number,input_number,sensor')];
		const sRooms = oCircuit.rooms.map((oRoom, iRoom) =>
		{
			const sR = `${sC}.rooms.${iRoom}`;
			const aRoomFields = [editorField(htText('Raumname'), `${sR}.name`, oRoom.name), fnEntity(htText('Raumtemperatur (optional, sonst bevorzugt Heizkörperthermostat)'), `${sR}.temperature_entity`, oRoom.temperature_entity, 'sensor'), fnEntity(htText('Raum-Sollwert (optional, sonst bevorzugt Heizkörperthermostat)'), `${sR}.target_entity`, oRoom.target_entity, 'sensor,input_number,number')];
			const sEmitters = oRoom.emitters.map((oEmitter, iEmitter) =>
			{
				const sE = `${sR}.emitters.${iEmitter}`;
				const bFloor = oEmitter.type === 'floor';
				const sFields = editorSelect(htText('Heizfläche'), `${sE}.type`, oEmitter.type, [['radiator', htText('Heizkörper')], ['floor', htText('Fußbodenheizung')]]) + editorField(htText('Bezeichnung'), `${sE}.name`, oEmitter.name) + fnEntity(bFloor ? htText('Fußbodenheizung: Climate oder Schaltausgang') : htText('Heizkörperthermostat'), `${sE}.entity`, oEmitter.entity, bFloor ? 'climate,switch,binary_sensor,input_boolean,sensor' : 'climate') + (bFloor ? fnEntity(htText('Zusätzlicher Schaltausgang (optional)'), `${sE}.switch_entity`, oEmitter.switch_entity, 'switch,binary_sensor,input_boolean,sensor') + editorField(htText('EIN-Zustand (optional)'), `${sE}.active_value`, oEmitter.active_value) + editorField(htText('AUS-Zustand (optional)'), `${sE}.inactive_value`, oEmitter.inactive_value) : htText('<p class="sub-label">Ist/Soll und hvac_action; ohne Heizanforderung wird der Bedarf nur geschätzt.</p>')) + editorButton('remove', sE, htText('Heizfläche entfernen'), false, 'remove');
				return fnDetails(sE, oEmitter.name || htTemplate`Heizfläche ${iEmitter + 1}`, sFields);
			}).join('');
			return fnDetails(sR, oRoom.name || htTemplate`Raum ${iRoom + 1}`, aRoomFields.join('') + sEmitters + `<div class="actions">${editorButton('add-radiator', `${sR}.emitters`, htText('+ Heizkörper'), oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('add-floor', `${sR}.emitters`, htText('+ Fußbodenheizung'), oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('remove', sR, htText('Raum entfernen'), false, 'remove')}</div>`);
		}).join('');
		return fnDetails(sC, oCircuit.name || htTemplate`Heizkreis ${iCircuit + 1}`, fnDetails(`${sC}.strands`, htText('Strangzuordnung und Reihenfolge'), renderStrandEditor(oCircuit, iCircuit)) + aFields.join('') + sRooms + `<div class="actions">${editorButton('add-room', `${sC}.rooms`, htText('+ Raum hinzufügen'), oCircuit.rooms.length >= MAX_ROOMS)}${editorButton('remove', sC, htText('Heizkreis entfernen'), false, 'remove')}</div>`);
	}).join('');
	return htTemplate`<div class="editor"><div class="editor-header"><span>Heating Topology Card</span><small>v${VERSION}</small></div><p class="intro">Beta · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id="entity-ids">${aEntityIds.map((sId) => `<option value="${escapeHtml(sId)}"></option>`).join('')}</datalist>${fnDetails('general', htText('Allgemein'), aGeneral.join(''))}${fnDetails('appearance', htText('Hintergrund und Rahmen'), aAppearance.join(''))}${fnDetails('main', htText('Wärmeerzeuger, Hydraulik und Energie'), aMain.join('') + fnDetails('states', htText('Abweichende Zustandswerte (optional)'), htText('<p class="sub-label">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>') + aStates.join('')))}${fnDetails('storage', htText('Warmwasserbereitung'), aStorage.join(''))}${fnDetails('circuits', htText('Heizkreise und Räume'), sCircuits + editorButton('add-circuit', 'circuits', htText('+ Heizkreis hinzufügen'), oConfig.circuits.length >= MAX_CIRCUITS))}</div>`;
}
