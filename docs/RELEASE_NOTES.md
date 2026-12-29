# v0.6.1 – Structural Source Cleanup

- Refactor analysis and Excel generation into focused modules.
- Use descriptive, type-oriented identifiers, English function headers, tabs and a consistent Allman declaration style.
- Replace obsolete internal advisor terminology while preserving legacy configuration, data and storage keys.
- Enforce source style in the existing build and release workflows; add 12 regression tests.
- Keep ten languages, translation coverage, hydraulic logic and runtime dependencies unchanged.
- Preserve the existing UI and stored analysis format.

Local validation: 200 Node tests, 388 Chromium checks (231 card/editor, 20 energy, 14 layout, 78 analysis, 45 localization), and 14 differential scenarios against v0.6.0. All compared statistics, rendered output (excluding the editor version) and uncompressed Excel exports with fixed parameters matched. The style gate covers 243 detected declarations in 43 hand-written modules; generated modules are excluded. Browser analysis uses simulated storage. Live HA, native IndexedDB, desktop Excel and GitHub CI remain unverified.

# v0.6.0 – Internationalization and Translation Coverage

- Add Dutch, French, Spanish, Italian, Portuguese, Polish, Czech and Turkish alongside German and English.
- Localize the topology, editor, analysis, chart labels and Excel reports; select the language automatically from HA or manually per card.
- Replace duplicated translated fragments with a shared message catalogue and generated runtime data.
- Validate literal source keys, template fragments and all language entries during build and CI; include regression tests for missing keys.
- Preserve the existing hydraulic model, calculation logic, sensor mappings, user names and saved analysis data.
- Thanks to Frenck for the translation-coverage feedback on the Heating Curve Monitor Card, which inspired the stricter checks in this project.

This remains a beta for water-based combustion heating systems. Heat pumps and unsupported hydraulic arrangements are not included. Install from HACS, or use the custom repository if the official catalogue entry is not yet available. Translation completeness is tested mechanically; native-speaker review is welcome.
