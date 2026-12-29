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
