import { htText } from '../localization/i18n.js';
import { CARD_TYPE } from '../core/constants.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Create a heating surface without invented entity IDs.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function createEmitter(sType = 'radiator')
{
	return {
		type: sType === 'floor' ? 'floor' : 'radiator',
		strand: null, // Optional override of room manifold.
		name: sType === 'floor' ? htText('Fußbodenheizung') : htText('Heizkörper'),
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
export function createRoom(sName = htText('Neuer Raum'), bFloor = false)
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
export function createCircuit(sName = htText('Heizkreis 1'), aRooms = [createRoom()])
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
export function createDefaultConfig()
{
	return {
		type: `custom:${CARD_TYPE}`,
		title: htText('Heizungsanlage'),
		boiler_name: '', // Empty: show the localized neutral generator label at render time.
		language: 'auto', // Follow HA language unless explicitly selected.
		fuel_type: 'gas', // Presentation only; retain legacy gas_today sensor key.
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
		storage_name: htText('Warmwasserspeicher'),
		entities: {
			burner: '', burner_modulation: '', pump: '', pump_modulation: '',
			flow: '', supply: '', return: '', pressure: '', outdoor: '',
			charge: '', storage_temperature: '', storage_target: '',
			gas_today: '', electricity_today: '', heating_enabled: '', electricity_power: '',
		},
		states: {
			burner_active: '', burner_inactive: '', pump_active: '', pump_inactive: '',
			charge_active: '', charge_inactive: '', heating_enabled_active: '', heating_enabled_inactive: '',
		},
		circuits: [createCircuit(htText('Heizkreis 1'), [
			createRoom(htText('Wohnzimmer'), true), createRoom(htText('Bad-groß'), true),
			createRoom(htText('Raum 3')), createRoom(htText('Raum 4')),
			createRoom(htText('Raum 5')), createRoom(htText('Raum 6')),
		])],
	};
}
