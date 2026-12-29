# v0.7.0 – Fuel-Specific Combustion Display

- Place the combustion zone below the primary heat exchanger inside the existing boiler enclosure.
- Show blue gas flames above a burner rail, an oil-nozzle flame, pellets in a burner bowl, logs for wood firing, and a neutral generic burner.
- Select the illustration from the existing `fuel_type` setting. No new required entities or configuration migration.
- Activate fire and ember effects only when the burner entity explicitly reports an active state. Pump afterrun, heating permission and modulation remain independent.
- Preserve the original modulation reading, outside pipe ports, hydraulic model, analysis and Excel export.
- Retain the five layered flame animations, animation switch and reduced-motion support. Fuel quantity and flame colour are schematic, not measurements.
- Keep all ten languages and add focused combustion regression checks to the existing CI workflow.

## Validation status

- Local Node suite: **222 tests passed**, including 22 new combustion checks.
- Source-style and translation coverage checks passed: 246 documented declarations in 44 hand-written modules; 531 source keys, 491 messages, ten languages.
- Native SVG previews were rendered from the component source and inspected in both themes.
- Python and embedded JavaScript syntax for the changed browser tests was checked.
- **Browser regression runs are still pending.** This workspace has no working Chromium executable, and the official browser download is blocked. The new browser suite is included in `Validate Beta` and the release gate; it has not been bypassed.
- Live Home Assistant validation of v0.7.0 has not yet been performed. Push the prepared source, wait for the full GitHub validation, and create the release tag only after it succeeds.
