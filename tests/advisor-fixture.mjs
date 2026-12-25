import { createDemo } from './demo-fixture.mjs';

// Synthetic independent reference rooms, explicit heat permission, known
// route and stable curve. Never contains data from a real HA installation.
export function createAdvisorFixture()
{
	const oFixture = createDemo();
	const { config, hass } = oFixture;
	const oCircuit = config.circuits[0];
	config.show_energy_comparison = false;
	hass.config.time_zone = 'Europe/Berlin';
	config.entities.heating_enabled = 'binary_sensor.demo_heating_enabled';
	hass.states[config.entities.heating_enabled] = { state: 'on', attributes: {} };
	for (const [sKey, sId, dValue, dMin, dMax, dStep, sUnit] of [
		['level_entity','number.demo_level',3,-10,10,1,'K'],
		['slope_entity','number.demo_slope',.7,.2,3.5,.1,''],
		['room_target_entity','number.demo_room_target',20,5,30,.5,'°C'],
	])
	{
		oCircuit[sKey] = sId;
		hass.states[sId] = { state: String(dValue), attributes: { min: dMin, max: dMax, step: dStep, unit_of_measurement: sUnit } };
	}
	for (const oRoom of oCircuit.rooms)
	{
		const o = hass.states[oRoom.emitters[0].entity];
		o.attributes.current_temperature = o.attributes.temperature + .8;
		o.attributes.hvac_action = 'idle';
	}
	Object.assign(hass.states, {
		'binary_sensor.demo_window': { state: 'off', attributes: { device_class:'window', friendly_name:'Fenster' } },
		'sensor.demo_solar': { state: '20', attributes: { device_class:'irradiance', unit_of_measurement:'W/m²' } },
		'sensor.extra_heating_power': { state: '70', attributes: { unit_of_measurement:'W' } },
		'sensor.unrelated_download_speed': { state:'100', attributes:{unit_of_measurement:'Mbit/s'} },
	});
	return oFixture;
}
