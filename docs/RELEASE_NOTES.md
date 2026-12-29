# v0.7.1 – Larger Firebox and Livelier Flames

- Remove the decorative fuel badge and stack the burner reading, daily fuel counter and daily electricity counter in the left column.
- Give the heat exchanger and fuel-specific firebox more space within the existing boiler enclosure.
- Animate the flame layers with independent timing and more varied movement while keeping the burner hardware and fuel bed stationary.
- Retain the same-time previous-day comparisons and clickable sensor readouts.
- Preserve the external pipe ports, actual modulation reading, burner-state rules, ten languages, analysis and Excel export.
- Respect the animation switch and reduced-motion preference.

## Validation status

- Local Node suite: **224 tests passed**.
- Reproducible build, bundle syntax, source-style and translation coverage checks passed: 247 documented declarations in 44 hand-written modules; 531 source keys, 491 messages, ten languages.
- Native SVG previews were rendered from the component source and inspected in both themes. Flame motion bounds were checked analytically for every fuel.
- The three changed browser-test Python files and their 295 embedded JavaScript snippets passed syntax checks. Browser execution is not implied by those checks.
- Browser regression runs remain pending because this workspace has no working Chromium executable. The existing browser suites remain part of the GitHub validation and release gate.
- Live Home Assistant validation of v0.7.1 remains outstanding.
