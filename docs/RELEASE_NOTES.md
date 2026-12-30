# v0.7.3 – Localized Neutral Heat Generator Name

- Fix the HACS review finding: YAML configurations without `boiler_name` no longer show an incorrect "Vitodens 300" label.
- Use the existing neutral "Heat generator" translation dynamically in all ten supported languages, for both YAML and the visual editor. Switching language also updates an unchanged default label.
- Show a translated placeholder in the editor without saving it as a custom name; retain explicitly configured equipment names unchanged.
- Apply the same localized fallback to the boiler SVG tooltip and the Excel analysis overview, including previously cached reports without a custom equipment name.
- Include regression checks for all ten languages, YAML defaults, explicit custom names, editor behavior and XLSX export.
- The card is officially available in the HACS catalog; documentation has been updated accordingly.

## Validation

- Locally verified: **238 Node tests**, deterministic build, source-style, syntax and translations across all ten languages.
- **343 browser checks passed** using Chromium locally (231 card/editor, 22 energy, 14 compact layout, 76 localization).
- Two other browser suites cannot be fully validated in this container: the strict combustion layout check reports the **same font-metric overlap in the unchanged v0.7.2 baseline**, and the analysis browser suite is blocked from accessing localhost by the browser administrator policy (also reproduced on v0.7.2). All GitHub Actions test gates remain enabled for full verification.
- A live Home Assistant installation test of v0.7.3 is not claimed here.

# v0.7.2 – Straight Boiler Return Connection

- Remove the six-unit step where the blue return enters the boiler by aligning the shared return port with the lower heat exchanger pass.
- Derive the exchanger pass heights, inlet metadata and colour gradient from the same supply and return coordinates used by the external pipes.
- Preserve the existing exchanger windings, flame clearance and animation, boiler enclosure, readouts, configuration, analysis and Excel export.
- Add regression coverage for a straight, continuous inlet and matching pipe, highlight, flow-animation and gradient geometry.

## Validation status

- Local Node suite: **225 tests passed**. Existing geometry regressions now verify the straight inlet and shared drawing layers.
- Reproducible build, bundle syntax, source-style and translation coverage passed: 248 documented declarations in 44 hand-written modules; 531 source keys, 491 messages, ten languages.
- Both changed browser-test Python files and their 271 embedded JavaScript snippets passed syntax checks. This is not a browser execution result.
- Static SVG previews were rendered from the current source and inspected in both themes. They confirm the straight boiler inlet; flame geometry and its existing clearance remain unchanged.
- The complete v0.7.2 browser regression and HACS checks must run on GitHub. This workspace has no working Chromium executable; all existing validation and release gates remain enabled.
- Live Home Assistant validation of v0.7.2 remains outstanding.
