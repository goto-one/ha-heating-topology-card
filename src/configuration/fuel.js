import { htLanguage } from '../localization/i18n.js';
// Combustion type controls presentation, never the sensor value or hydraulics.
export const FUEL_TYPES = Object.freeze([
	['gas', 'Gasheizung', 'Gas', 'Brenner'],
	['oil', 'Ölheizung', 'Öl', 'Ölbrenner'],
	['pellets', 'Pelletheizung', 'Pellets', 'Pelletbrenner'],
	['wood', 'Holzheizung', 'Holz', 'Feuerung'],
	['other', 'Sonstige Verbrennungsheizung', 'Brennstoff', 'Brenner'],
]);

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeFuelType
// Comments:     Legacy configurations are gas; unsupported values do not
//               activate a different plant model.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function normalizeFuelType(vType)
{
	return FUEL_TYPES.some(([sId]) => sId === vType) ? vType : 'gas';
}

export function fuelLabels(vType)
{
	const [id, name, short, burner] = FUEL_TYPES.find(([sId]) => sId === normalizeFuelType(vType));
	if (htLanguage() === 'en')
	{
		const [name, short, burner, consumption] = {
			gas: ['Gas heating', 'Gas', 'Burner', 'Gas consumption'],
			oil: ['Oil heating', 'Oil', 'Oil burner', 'Oil consumption'],
			pellets: ['Pellet heating', 'Pellets', 'Pellet burner', 'Pellet consumption'],
			wood: ['Wood heating', 'Wood', 'Combustion', 'Wood consumption'],
			other: ['Other combustion heating', 'Fuel', 'Burner', 'Fuel consumption'],
		}[id];
		return {id,name,short,burner,consumption,modulation:`${burner} modulation`,starts:`${burner} starts`,runtime:`${burner} runtime`,coverage:`${burner} data coverage`,operation:`${burner} operation`,source:`${burner} source`,counter:`${short} counter`,runDistribution:`Complete ${burner.toLowerCase()} runtimes`};
	}
	const consumption = id === 'pellets' ? 'Pelletverbrauch' : `${short}verbrauch`;
	const stem = id === 'wood' ? 'Feuerungs' : burner;
	return { id, name, short, consumption, burner, modulation: `${stem}modulation`,
		starts: `${stem}starts`, runtime: `${stem}laufzeit`, coverage: `${burner}-Datenabdeckung`,
		operation: id === 'wood' ? 'Feuerungsbetrieb' : `${burner}betrieb`,
		source: id === 'wood' ? 'Quelle Feuerung' : `${burner}quelle`,
		counter: id === 'pellets' ? 'Pelletzähler' : `${short}zähler`,
		runDistribution: id === 'wood' ? 'Vollständige Feuerungslaufzeiten' : `Vollständige ${burner}laufzeiten` };
}
