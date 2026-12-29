import { htText } from '../localization/i18n.js';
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
// Date:         2026-12-29
// Return Value: string
// Comments:     Legacy configurations are gas; unsupported values do not
//               activate a different plant model.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function normalizeFuelType(vType)
{
	return FUEL_TYPES.some(([sId]) => sId === vType) ? vType : 'gas';
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     fuelLabels
// Date:         2026-12-29
// Return Value: object
// Comments:     Translate complete labels, not grammatical fragments. The fuel
//               type and underlying HA sensor bindings remain unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function fuelLabels(vType)
{
	const sFuelType = normalizeFuelType(vType);
	switch (sFuelType)
	{
		case 'gas': return {
			id: sFuelType,
			name: htText("Gasheizung"),
			short: htText("Gas"),
			burner: htText("Brenner"),
			consumption: htText("Gasverbrauch"),
			modulation: htText("Brennermodulation"),
			starts: htText("Brennerstarts"),
			runtime: htText("Brennerlaufzeit"),
			coverage: htText("Brenner-Datenabdeckung"),
			operation: htText("Brennerbetrieb"),
			source: htText("Brennerquelle"),
			counter: htText("Gaszähler"),
			runDistribution: htText("Vollständige Brennerlaufzeiten"),
		};
		case 'oil': return {
			id: sFuelType,
			name: htText("Ölheizung"),
			short: htText("Öl"),
			burner: htText("Ölbrenner"),
			consumption: htText("Ölverbrauch"),
			modulation: htText("Ölbrennermodulation"),
			starts: htText("Ölbrennerstarts"),
			runtime: htText("Ölbrennerlaufzeit"),
			coverage: htText("Ölbrenner-Datenabdeckung"),
			operation: htText("Ölbrennerbetrieb"),
			source: htText("Ölbrennerquelle"),
			counter: htText("Ölzähler"),
			runDistribution: htText("Vollständige Ölbrennerlaufzeiten"),
		};
		case 'pellets': return {
			id: sFuelType,
			name: htText("Pelletheizung"),
			short: htText("Pellets"),
			burner: htText("Pelletbrenner"),
			consumption: htText("Pelletverbrauch"),
			modulation: htText("Pelletbrennermodulation"),
			starts: htText("Pelletbrennerstarts"),
			runtime: htText("Pelletbrennerlaufzeit"),
			coverage: htText("Pelletbrenner-Datenabdeckung"),
			operation: htText("Pelletbrennerbetrieb"),
			source: htText("Pelletbrennerquelle"),
			counter: htText("Pelletzähler"),
			runDistribution: htText("Vollständige Pelletbrennerlaufzeiten"),
		};
		case 'wood': return {
			id: sFuelType,
			name: htText("Holzheizung"),
			short: htText("Holz"),
			burner: htText("Feuerung"),
			consumption: htText("Holzverbrauch"),
			modulation: htText("Feuerungsmodulation"),
			starts: htText("Feuerungsstarts"),
			runtime: htText("Feuerungslaufzeit"),
			coverage: htText("Feuerung-Datenabdeckung"),
			operation: htText("Feuerungsbetrieb"),
			source: htText("Quelle Feuerung"),
			counter: htText("Holzzähler"),
			runDistribution: htText("Vollständige Feuerungslaufzeiten"),
		};
		case 'other': return {
			id: sFuelType,
			name: htText("Sonstige Verbrennungsheizung"),
			short: htText("Brennstoff"),
			burner: htText("Brenner"),
			consumption: htText("Brennstoffverbrauch"),
			modulation: htText("Brennermodulation"),
			starts: htText("Brennerstarts"),
			runtime: htText("Brennerlaufzeit"),
			coverage: htText("Brenner-Datenabdeckung"),
			operation: htText("Brennerbetrieb"),
			source: htText("Brennerquelle"),
			counter: htText("Brennstoffzähler"),
			runDistribution: htText("Vollständige Brennerlaufzeiten"),
		};
	}
}
