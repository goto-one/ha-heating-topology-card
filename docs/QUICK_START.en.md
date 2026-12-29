# Getting started (English)

[Back to README](../README.md) · [Illustrated German guide](GETTING_STARTED.md)

## 1. Add the card

Follow the [installation instructions](../README.md#installation). Add the card using the dashboard card picker. A minimal YAML configuration is `type: custom:ha-heating-topology-card`.

## 2. General

Select **Language** (automatic or one of ten supported languages: Deutsch, English, Nederlands, Français, Español, Italiano, Português, Polski, Čeština, Türkçe), **Heat generator name**, **Heating type**, theme and optional display features. Language only changes built-in labels and report headings; it does not change entity IDs or custom names. Enable Heating Analysis if you want historical reports. Optional manual setpoint controls are disabled by default.

![English editor](screenshots/demo-editor-en.png)

## 3. Assign measurements

Choose your own HA entities in the visual editor. The card does not create physical sensors. Use the actual burner state (or optional modulation), pump state, pump reading, flow rate, supply/return temperature, pressure, outdoor temperature and daily energy counters where available. Electrical power is optional and uses W/kW. Leave unavailable sensors unassigned instead of substituting an unrelated sensor. In particular, a pump target reading is not an actual speed measurement.

The legacy `entities.gas_today` key is the fuel counter regardless of fuel type. Values and units are not converted. Daily counter comparisons require appropriate daily counter histories. The card reads recorded data rather than polling appliances directly.

## 4. Configure hot water, circuits and rooms

For the modelled switching hydraulic system, bind an entity that represents the actual cylinder charging phase. Select cylinder temperature and target sensors if available. Hide the cylinder if your system has none. Add heating circuits and rooms, then assign room actual/target temperature sources and optional heating surface thermostats or switching outputs. Manual radiators without electronic monitoring can be represented. Room labels and surface labels are freely editable.

Choose automatic arrangement or 1–3 manual branches per circuit. Move rooms or individual surfaces using the destination selectors, reorder with arrows, or use drag and drop. The drawing is schematic; a heat request is not a measured flow or valve position.

## 5. Analyse and export

Open Heating Analysis from the chart icon, select 24 hours, 7 days or 30 days and start a report. The overview, heating and rooms tabs use the same loaded snapshot. The saved report can be restored after dashboard navigation where browser storage permits. Start a new analysis explicitly to refresh the data. Use the Excel export for a workbook with localized Summary, Charts and Data worksheets with complete loaded state records. Compare equal-length windows, keeping weather, data gaps and actual usage in mind. The tool does not evaluate causality or recommend settings.

See the [technical configuration reference (DE)](CONFIGURATION.md), [analysis guide (DE)](ANALYSIS.md) and [Excel guide (DE)](EXCEL.md) for detailed limitations.
