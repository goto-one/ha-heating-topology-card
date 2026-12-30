# Heating Topology Card

[![HACS Default](https://img.shields.io/badge/HACS-Default-blue.svg)](https://hacs.xyz/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Validation](https://github.com/goto-one/ha-heating-topology-card/actions/workflows/tests.yml/badge.svg)](https://github.com/goto-one/ha-heating-topology-card/actions/workflows/tests.yml)
[![HACS validation](https://github.com/goto-one/ha-heating-topology-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/goto-one/ha-heating-topology-card/actions/workflows/hacs.yml)

**A hydraulic schematic and visual operational analysis for combustion-based heating systems in Home Assistant.**

Connect your existing entities to a heat generator, hot water cylinder, heating circuits, radiators and underfloor heating. See what your system is doing, explore historical measurements and export a complete Excel report. No external service, additional heating integration or chart library is required.

**Measure. Visualize. Compare. Understand.** The analysis is read-only and does not recommend or automatically change heating settings.

[Deutsch](README.de.md) · [Installation](#installation) · [Configuration](#configuration) · [Heating Analysis](#heating-analysis) · [Excel export](#excel-export) · [Supported systems](#supported-systems)

| Dark theme | Light theme |
| :---: | :---: |
| ![Live heating topology in dark mode](docs/screenshots/live-v0.3.3/topology-dark.png) | ![Live heating topology in light mode](docs/screenshots/live-v0.3.3/topology-light.png) |

*Real HA screenshots (v0.3.3): one heating circuit, two branches, eight rooms and ten heating surfaces. This example is not a requirement. The card is in beta; the original installation has been tested with a gas boiler.*

## Features

- **Live schematic:** burner state and optional modulation, pump, flow rate, supply/return temperatures, system pressure, outdoor temperature, hot water cylinder, rooms and heating surfaces.
- **Combustion types:** gas, oil, pellets, wood and generic fuel. The heat generator's name is independent of the selected type. Sensor units and values are retained as provided by HA. On/off burners are supported without a modulation sensor.
- **Flexible layouts:** up to eight heating circuits, 24 rooms per circuit and six heating surfaces per room. Automatic arrangement or up to three named manual branches per circuit. Individual surfaces can be assigned separately.
- **Visual editor:** configure entities, room names, branches, themes, animations, borders and colours without editing YAML.
- **Energy:** daily fuel and electricity counters with an optional same-time previous-day comparison. Optional instantaneous electrical power sensor.
- **Heating Analysis:** 24-hour, 7-day or 30-day history, burner statistics, interactive charts, room actual/target temperatures, change journal and equal-length period comparisons. Completed reports are saved locally in the browser, subject to browser storage availability.
- **Excel export:** native editable charts, detailed metrics and complete loaded state records. Generated locally; no upload of your history is required.
- **Optional manual setpoints:** explicitly enable plus/minus controls for assigned writable entities. Off by default. Analysis itself remains read-only.
- **Languages:** Deutsch, English, Nederlands, Français, Español, Italiano, Português, Polski, Čeština, Türkçe; automatic selection from HA, or manual selection per card. Existing user-entered names and entity IDs are never translated.

## Fuel-specific combustion display

The existing `fuel_type` selects a firebox below the heat exchanger: blue nozzle flames for gas, an atomizing nozzle with a warm flame jet for oil, a burner bowl with pellets, logs for wood, or a neutral burner for `other`. The boiler keeps its existing outer dimensions. No additional configuration is needed.

In v0.7.1, the burner reading and daily fuel and electricity counters are stacked on the left. The decorative fuel badge is removed, giving the heat exchanger and firebox more space on the right. Independently animated flame layers create livelier motion while the fuel bed and burner hardware stay still. The animation switch and reduced-motion preference remain supported.

v0.7.2 aligns the blue return pipe directly with the lower heat exchanger pass, removing the small step at the boiler inlet.

![Static SVG preview from the card source code with simulated Home Assistant data: gas, oil, pellets and wood](docs/screenshots/v0.7.2/combustion-types.png)

*Static SVG preview from the v0.7.2 card source code with simulated Home Assistant data: gas, oil, pellets and wood.*

Flames and embers appear only when the configured burner state is explicitly on. Off or unknown states leave the hardware and symbolic fuel material visible without fire. Pump state, flow, heating enablement and modulation do not activate the fire. Modulation continues to show the sensor value and does not scale flame size. The firebox is **schematic**: flame colour and depicted material do not measure flame quality, temperature or fuel level.

## Installation

### HACS (recommended)

Heating Topology Card is included in the official HACS catalog ([approved submission #17501](https://github.com/hacs/default/pull/17501)). Search for **Heating Topology Card** in HACS and install it directly. The custom repository method below is an alternative only if the catalog entry is not yet visible in your installation.

1. Open HACS → three-dot menu → **Custom repositories**.
2. Add `https://github.com/goto-one/ha-heating-topology-card` and choose **Dashboard** (called Lovelace/Plugin in older HACS releases).
3. Find **Heating Topology Card**, download it, then reload your dashboard.
4. If HACS does not register the resource automatically, add it under Settings → Dashboards → Resources as a JavaScript module:

   ```text
   /hacsfiles/ha-heating-topology-card/ha-heating-topology-card.js
   ```

5. Edit a dashboard, add a card and select **Heating Topology Card**.

Install future updates through HACS and reload the dashboard.

**Migrating from manual installation:** remove the old `/local/ha-heating-topology-card.js?v=...` resource (including the unversioned variant). Keep the HACS resource, including an optional `hacstag` query parameter. **Keep only one resource registration** for this card to avoid loading two versions simultaneously.

### Manual installation

Download `ha-heating-topology-card.js` from [Releases](https://github.com/goto-one/ha-heating-topology-card/releases), copy it to `/config/www/`, then register it as a JavaScript module:

```text
/local/ha-heating-topology-card.js?v=0.7.3
```

When updating manually, replace the file and version query parameter. Advanced mode may be necessary to manage dashboard resources.

## Configuration

Start with the visual card picker or the following minimal YAML:

```yaml
type: custom:ha-heating-topology-card
language: auto
```

Under **General**, select the UI language (`auto`, `de`, `en`, `nl`, `fr`, `es`, `it`, `pt`, `pl`, `cs`, `tr`), title, heat generator name and heating type. If `boiler_name` is omitted or left blank, the card displays a neutral **translated heat generator label**, including after switching languages; custom equipment names stay unchanged. Automatic language selection matches the supported HA base language (for example `nl-NL` → `nl`), falls back to English for unsupported locales and German if no HA language is available. All data bindings are unchanged when changing languages. User-defined names remain exactly as configured. New installations can rename the example rooms.

| Step | What to configure |
| --- | --- |
| 1 | General: name, fuel type, theme, language, optional controls and analysis |
| 2 | Heat generator, hydraulics and energy: map existing sensors and binary states |
| 3 | Domestic hot water: map charging state and cylinder temperatures, or hide the cylinder |
| 4 | Heating circuits and rooms: add room temperature and setpoint sources, radiators or underfloor heating |
| 5 | Branch assignment: select manual branch count, names and order, or use automatic layout |

![English editor and heating type selection](docs/screenshots/demo-editor-en.png)

*English editor screenshot from the local demo with simulated HA data.*

![Dutch editor](docs/screenshots/demo-editor-nl.png)

*Dutch editor, v0.6.0, simulated HA data.*

Example: a freely named oil boiler can use `fuel_type: oil` and `boiler_name: "My oil boiler"`. For backwards compatibility the fuel counter entity is still stored under `entities.gas_today` for all fuel types; the displayed label changes automatically. The unit is read from the entity and is not converted.

[English quick start](docs/QUICK_START.en.md) · [Illustrated German setup guide](docs/GETTING_STARTED.md) · [Detailed configuration reference (DE)](docs/CONFIGURATION.md) · [Example YAML](examples/anlage.yaml) · [Two-branch example](examples/two-strands.yaml)

## Heating Analysis

Open the chart icon next to the card title. Select a period and start an analysis. Three tabs keep the dashboard compact:

| Overview | Heating | Rooms |
| --- | --- | --- |
| Headline metrics, burner runtime distribution, comparisons and journal | Heating, hydraulics, modulation, hot water and energy charts | Actual and target temperature charts for configured rooms |
| ![Overview](docs/screenshots/demo-analysis.png) | ![Heating](docs/screenshots/demo-analysis-heating.png) | ![Room charts](docs/screenshots/demo-analysis-rooms.png) |

*These analysis images are local demos with simulated data (German UI).*

![Heating Analysis in English](docs/screenshots/demo-analysis-en.png)

*English overview with simulated data.*

![Heating Analysis in Dutch](docs/screenshots/demo-analysis-nl.png)

*Dutch overview, v0.6.0, simulated HA data.*

The vertical dashed cursor displays a timestamp and the corresponding historical values. Mouse, keyboard and touch interactions are supported. Missing values are gaps, not zeros. The card shows progress during a new analysis; the previous successful snapshot remains available after a failed or cancelled run. Export the saved report without fetching history again. Analysis depends on HA Recorder access and retention.

[Analysis guide and measurement limitations (DE)](docs/ANALYSIS.md)

## Excel export

The report contains three worksheets in the selected UI language:

| English | German | Contents |
| --- | --- | --- |
| Summary | Anzeige | Metrics, runtime distribution, detailed statistics, journal and comparison |
| Charts | Diagramme | Native editable charts and supporting time series |
| Data | Daten | All loaded states with timestamps, units, attributes and gap markers |

![Excel overview rendered from a real export](docs/screenshots/excel/overview.png)

*Rendered excerpt of a real older export, German UI. The selected UI language is used for worksheet names and chart labels. Raw data and configured names are preserved.*

[Illustrated Excel guide (DE)](docs/EXCEL.md)

## Supported systems

The schematic currently models a water-based combustion heating system that switches between space heating and cylinder charging. This is a **schematic**, not a verified engineering drawing. Complex buffer tanks, cascades and heat pumps are not currently supported. Different fuel types do not change the underlying hydraulic model. Gas has been tested on a real installation; other combustion types have been tested with simulated data, not independently validated on real appliances.

Red and blue represent supply and return. Coil gradients are symbolic. Emitter colours and valve indicators show demand or functional state, not measured emitter temperature, actual valve position or individual branch flow. The pump reading reflects the assigned entity, whether that is target or actual modulation. Calculated water-side thermal power requires valid supply, return and flow; it does not measure combustion efficiency. Missing measurements remain unknown. The card does not provide heating advice.

## Development and documentation

- [German illustrated setup](docs/GETTING_STARTED.md) · [Configuration reference](docs/CONFIGURATION.md)
- [Analysis](docs/ANALYSIS.md) · [Excel](docs/EXCEL.md)
- [Architecture](docs/ARCHITECTURE.md) · [Coding style](docs/CODING_STYLE.md) · [Build and release](docs/RELEASING.md)
- [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Node.js 22+ is required for development. The generated JavaScript is dependency-free at runtime.

```bash
npm run build
npm run check
npm test
```

Browser checks use Playwright/Chromium; see the release guide. The HACS validation workflow runs separately in GitHub Actions. Please report issues with the card version, HA version, relevant configuration and a privacy-reviewed screenshot or error log. Avoid publicly attaching complete private exports.

## License

Released under the [MIT License](LICENSE).
