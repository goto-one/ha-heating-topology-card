# v0.7.1 – Larger Firebox and Livelier Flames

- Remove the decorative fuel badge and stack the burner reading, daily fuel counter and daily electricity counter in the left column.
- Give the heat exchanger and fuel-specific firebox more space within the existing boiler enclosure.
- Animate the flame layers with independent timing and more varied movement while keeping the burner hardware and fuel bed stationary.
- Retain the same-time previous-day comparisons and clickable sensor readouts.
- Preserve the external pipe ports, actual modulation reading, burner-state rules, ten languages, analysis and Excel export.
- Respect the animation switch and reduced-motion preference.

## v0.7.1 layout correction (Fix1)

- Give fitted boiler readouts an explicit left anchor and a six-unit horizontal panel inset instead of relying on centered textLength layout with only four units of nominal margin.
- Preserve the full text, reading and unit while keeping all existing geometry assertions.
- Include per-text browser diagnostics with the font, comparison mode, SVG bounds and violated layout rule when a fit check fails.
- The first supplied CI log confirmed 231 general browser checks passed before the English monospace readout-fit failure. The subsequent Fix1 run passed the English, German and Dutch fuel/font combinations and reported the precise French caption bounds described below.

## v0.7.1 accented-caption correction (Fix2)

- Extend each daily readout panel upward by two SVG units while preserving every text baseline and each panel's lower edge. This provides vertical room for accented capitals without reducing the spacing between text lines.
- Correct the exact failure reported by Validate Beta #49: the French monospace caption `Électricité aujourd’hui` began at y239.511688, above the old electricity panel at y240. The new panel begins at y238, leaving 1.511688 units of top clearance for those recorded glyph bounds.
- Add a focused regression using the actual rendered caption and the glyph extents captured in that CI run. Stored metrics do not replace a fresh browser measurement.
- Run French/monospace first in the existing localization matrix. Retain all five fuels, ten languages, three fonts, both comparison modes and every strict layout assertion.
- Keep version 0.7.1 while validation is pending; Fix2 identifies the corrected source package, not an additional release tag.

## Validation status

- Local Node suite: **225 tests passed**.
- Reproducible build, bundle syntax, source-style and translation coverage checks passed: 247 documented declarations in 44 hand-written modules; 531 source keys, 491 messages, ten languages.
- Native SVG previews were rendered and inspected during the v0.7.1 layout work. Flame motion bounds were checked analytically for every fuel. Fix2 changes only the daily panel top edges and does not regenerate those still images.
- The changed combustion browser-test Python file and its 36 embedded JavaScript snippets passed syntax checks. Browser execution is not implied by those checks.
- The supplied Fix1 CI log confirms 231 general browser checks and the completed English, German and Dutch localized readout combinations passed before the French caption failure.
- The complete browser regression run for Fix2 is pending because this workspace has no working Chromium executable. All existing browser suites and layout assertions remain part of the GitHub validation and release gate.
- Live Home Assistant validation of v0.7.1 remains outstanding.
