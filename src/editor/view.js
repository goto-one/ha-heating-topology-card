import { VERSION, MAX_CIRCUITS, MAX_ROOMS, MAX_EMITTERS } from '../core/constants.js';
import { escapeHtml } from '../core/helpers.js';
import { editorField, editorSelect } from './fields.js';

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
// Function:     renderEditor
// Date:         2026-12-23
// Return Value: string
// Comments:     Nested editor for arbitrary circuits, rooms and surfaces.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function renderEditor(oConfig, aOpen, aEntityIds)
{
	const fnDetails = (sKey, sTitle, sBody) => `<details data-section="${escapeHtml(sKey)}" ${aOpen.includes(sKey) ? 'open' : ''}><summary>${escapeHtml(sTitle)}</summary>${sBody}</details>`;
	const fnEntity = (sLabel, sPath, sValue, sDomains = 'sensor,binary_sensor,switch,input_boolean,input_number,number,climate') => editorField(sLabel, sPath, sValue, 'entity', sDomains);
	const aGeneral = [editorField('Kartentitel', 'title', oConfig.title), editorField('Name des Wärmeerzeugers', 'boiler_name', oConfig.boiler_name), editorSelect('Darstellung', 'theme', oConfig.theme, [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']]), editorField('Animationen aktivieren', 'animations', oConfig.animations, 'checkbox'), editorField('Legende anzeigen', 'show_legend', oConfig.show_legend, 'checkbox'), editorField('Sollwerte über Plus/Minus verändern (optional)', 'allow_controls', oConfig.allow_controls, 'checkbox'), '<p class="sub-label">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>'];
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
		return fnDetails(sC, oCircuit.name || `Heizkreis ${iCircuit + 1}`, aFields.join('') + sRooms + `<div class="actions">${editorButton('add-room', `${sC}.rooms`, '+ Raum hinzufügen', oCircuit.rooms.length >= MAX_ROOMS)}${editorButton('remove', sC, 'Heizkreis entfernen', false, 'remove')}</div>`);
	}).join('');
	return `<div class="editor"><div class="editor-header"><span>Heating Topology Card</span><small>v${VERSION}</small></div><p class="intro">Alpha · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id="entity-ids">${aEntityIds.map((sId) => `<option value="${escapeHtml(sId)}"></option>`).join('')}</datalist>${fnDetails('general', 'Allgemein', aGeneral.join(''))}${fnDetails('main', 'Wärmeerzeuger, Hydraulik und Energie', aMain.join('') + fnDetails('states', 'Abweichende Zustandswerte (optional)', '<p class="sub-label">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>' + aStates.join('')))}${fnDetails('storage', 'Warmwasserbereitung', aStorage.join(''))}${fnDetails('circuits', 'Heizkreise und Räume', sCircuits + editorButton('add-circuit', 'circuits', '+ Heizkreis hinzufügen', oConfig.circuits.length >= MAX_CIRCUITS))}</div>`;
}
