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
	const consumption = id === 'pellets' ? 'Pelletverbrauch' : `${short}verbrauch`;
	const stem = id === 'wood' ? 'Feuerungs' : burner;
	return { id, name, short, consumption, burner, modulation: `${stem}modulation`,
		starts: `${stem}starts`, runtime: `${stem}laufzeit`, coverage: `${burner}-Datenabdeckung`,
		operation: id === 'wood' ? 'Feuerungsbetrieb' : `${burner}betrieb`,
		source: id === 'wood' ? 'Quelle Feuerung' : `${burner}quelle`,
		counter: id === 'pellets' ? 'Pelletzähler' : `${short}zähler`,
		runDistribution: id === 'wood' ? 'Vollständige Feuerungslaufzeiten' : `Vollständige ${burner}laufzeiten` };
}
