import { createDefaultConfig } from '../src/configuration/defaults.js';
export function createDemo()
{
	const oConfig = createDefaultConfig();
	const oStates = {};
	const fnEntity = (sId, vState, sUnit) => { oStates[sId] = { entity_id: sId, state: String(vState), attributes: sUnit ? { unit_of_measurement: sUnit } : {} }; return sId; };
	for (const [sKey, vValue, sUnit] of [['burner','on'],['pump','on'],['charge','off'],['burner_modulation',24,'%'],['pump_modulation',45,'%'],['flow',620,'l/h'],['supply',38.2,'°C'],['return',30.1,'°C'],['pressure',1.6,'bar'],['outdoor',4.8,'°C'],['storage_temperature',51.2,'°C'],['storage_target',50,'°C'],['gas_today',42.8,'kWh'],['electricity_today',.84,'kWh']])
	{
		oConfig.entities[sKey] = fnEntity(`${sUnit ? 'sensor' : 'binary_sensor'}.demo_${sKey}`, vValue, sUnit);
	}
	const aNames = ['Wohnzimmer', 'Bad-groß', 'Raum 3', 'Raum 4', 'Raum 5', 'Raum 6'];
	oConfig.circuits[0].rooms.forEach((oRoom, iIndex) =>
	{
		oRoom.name = aNames[iIndex];
		const sId = `climate.demo_room_${iIndex + 1}`;
		oStates[sId] = { entity_id: sId, state: 'heat', attributes: { current_temperature: [21.2,22.4,19.1,20.8,20.3,18.1][iIndex], temperature: [22,23,18,21,21,18][iIndex], ...(iIndex % 3 === 0 ? {hvac_action:'heating'} : iIndex % 3 === 2 ? {hvac_action:'idle'} : {}) } };
		oRoom.emitters[0].entity = sId;
		if (oRoom.emitters[1]) oRoom.emitters[1].entity = fnEntity(`switch.demo_floor_${iIndex + 1}`, iIndex === 0 ? 'on' : 'off');
	});
	return { config: oConfig, hass: { states: oStates, themes: { darkMode: true }, config: { unit_system: { temperature: '°C' } } } };
}
