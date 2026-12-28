# v0.4.0 – Configurable Combustion Types

- Independent appliance name and fuel type.
- Dynamic topology, editor, analysis and workbook labels with sensor-native units.
- Backward-compatible gas configuration and saved reports.
- Optional burner modulation; display discrete status when unmapped.
- Heating systems with the existing supported hydraulic model only; no heat pumps.
- Local validation: 161 Node tests and 343 Chromium checks passed; analysis uses simulated storage. Live HA for this version, native IndexedDB, desktop Excel and GitHub CI remain unverified.

# v0.3.3 – Clear Thermal Colour Gradients

- Use blue to orange/red through a neutral midpoint; no violet or pink.
- Match both light and dark modes, preserve flow gating and existing hydraulic geometry.
- No changes to analysis, cached reports, controls or Excel export.
- Local validation: 155 JavaScript tests and 338 Chromium checks (226 topology/editor, 20 energy, 14 compact layout, 78 analysis with simulated storage). Native IndexedDB, live HA and GitHub CI remain unverified.

# v0.3.2 – Smooth Heat Exchanger Gradients

- Continuous, theme-aware cold-to-warm colour transition in the boiler heat exchanger.
- Continuous warm-to-cold colour transition in the storage heat exchanger.
- Preserve hydraulic geometry, actual flow gating, controls, analysis tabs, cached data and Excel export.
- Colour gradients are schematic; no inferred temperatures or storage layers.
- Local validation: 155 JavaScript tests and 336 Chromium checks passed; analysis tests used a storage test double because local origin navigation is blocked. Native IndexedDB, live HA and GitHub CI remain unverified.

# v0.3.1 – Visible Analysis Progress

- Hide previous analysis results immediately while a new report is running.
- Show a compact animated loading state with actual completed history requests and a processing phase.
- Disable stale exports and tab/range changes during analysis; restore the last successful report after cancellation or failure.
- Preserve cached snapshots, Excel export, topology and configuration compatibility.
- Local checks: 155 Node tests and 333 Chromium checks (78 analysis checks using a storage test double). Native IndexedDB, live HA and GitHub CI remain unverified.

# v0.3.0 – Tabbed Heating Analysis

- Organize Heating Analysis into three focused tabs: Overview, Heating and Rooms.
- Show twelve headline metrics, burner cycle distribution, technical heating charts and configured room actual/target charts without long introductory text.
- Keep detailed statistics and data-quality information available on demand.
- Remember the selected tab locally, support keyboard navigation and preserve the existing analysis snapshot without additional Recorder requests.
- Keep the analysis controls and Excel export accessible from every tab. Existing workbook structure, configuration, topology and HACS workflow are unchanged.
- Local checks: 155 Node tests and 317 Chromium checks, including 62 analysis checks with a storage test double. Native IndexedDB, live Home Assistant, desktop Excel and GitHub CI remain unverified for this version.

# v0.2.1 – Interactive Analysis Dashboard

- Present the stored historical series directly in Home Assistant, organized into heating/hydraulics, hot water, energy and individual room actual/target charts.
- Add dashed vertical crosshair, series markers and a timestamped value tooltip; support mouse, keyboard and touch interaction.
- Prioritize charts and concise headline metrics; retain detailed statistics in collapsible sections.
- Preserve chart interaction during live HA updates. Use the existing analysis snapshot, without additional Recorder requests or external chart libraries.
- Retain Excel export, local analysis storage, manual change journal, topology and existing YAML compatibility.
- Local checks: 155 Node tests and 306 Chromium checks (51 analysis checks with a storage test double). Native IndexedDB, live Home Assistant and GitHub CI remain to be verified for this release.

# v0.2.0 – Visual Analysis Beta

- First beta release with a dedicated native Excel chart worksheet, detailed chronological room actual/target charts, and combined heating temperature/flow chart with separate axes.
- Include burner and hot-water state timelines, modulation, storage temperatures, gas/electricity counters and optional mapped electrical input power.
- Add clearly labeled observed hourly power averages from valid energy counter intervals, without bridging resets or missing states.
- Preserve the existing analysis dashboard, detailed statistics, full historical data, local saved analysis and journal; no extra Recorder requests during export or automatic device changes.
- Support numeric release tags for the existing HACS custom repository workflow. The resource path and optional manual topology controls are unchanged.
- Local validation: 152 Node tests and 292 Chromium checks (37 analysis checks with a storage test double). Real-data example: 25 native charts and 118,304 unchanged data rows. Native IndexedDB, desktop Excel, live Home Assistant and GitHub CI remain to be verified.

# v0.1.0-alpha.35

- Redesign the Excel summary as a dashboard with twelve headline metrics and up to eight native editable charts.
- Retain all detailed statistics and the complete two-sheet XLSX history export.
- Persist the last successful analysis and its full history locally in IndexedDB, scoped to the card configuration and HA user.
- Restore saved results after card remount without querying Recorder. Start a new analysis explicitly; preserve the previous report on cancellation or failure.
- Show the original analysis period, creation time and storage status. Move Excel export to the report header and remove the separate CSV export.
- Retain all existing topology, YAML compatibility and manual controls; no automated recommendations or external runtime dependencies.
- Local checks: 146 Node tests, 255 existing Chromium checks, and 32 analysis checks with a storage test double. Native IndexedDB, desktop Excel and live HA verification remain pending. A real-data test export contains eight charts and a byte-identical data worksheet with 118,309 history rows.

# v0.1.0-alpha.34

- Add a native local XLSX workbook export with exactly two worksheets: Anzeige (analysis snapshot) and Daten (loaded history).
- Reuse the displayed analysis report, include chart sample values, source inventory, local change journal and active before/after comparison.
- Preserve original state text, typed numeric values, UTC timestamps, climate attributes and synthetic gap markers; add filters and a frozen header.
- Keep CSV export and the existing topology, YAML configuration, explicit manual controls and HACS release process.
- No additional history calls, network libraries, executable spreadsheet formulas or automated recommendations. Native Excel chart objects are not included yet.
- Clarify different actual/target room measurement intervals.
- Passed 146 Node tests and 282 Chromium checks; large export verified against 173,882 CSV history rows. Desktop Excel, live HA and GitHub CI remain unverified.

# v0.1.0-alpha.33

- Replace the Heating Advisor with a neutral, read-only Heating Analysis workspace.
- Remove automatic parameter suggestions, guided optimization and revert recommendations.
- Add time-weighted operating metrics, complete burner cycles and pauses, hydraulic and room statistics, heating circuit parameter history and local charts.
- Add a manual change journal, equal-duration before/after comparisons and history CSV export.
- Preserve the existing topology, YAML configuration, explicit manual controls and HACS release process.
- Passed 144 Node tests and 273 Chromium checks with synthetic HA data; live HA and GitHub CI remain unverified. See `docs/ANALYSIS.md`.

# v0.1.0-alpha.32

- Add a persistent, manually confirmed heating circuit pump setpoint profile and stabilization deadline.
- Suggest a bounded two-percentage-point pump trial when recent comfort and heat-demand history supports it, prioritizing valid heating curve recommendations.
- Require fresh, stable baseline history and explicit device-limit confirmation. Never infer a device setpoint from live modulation.
- Avoid recently repeated/reversed pump trials; update the profile after explicit confirmation or restoration.
- Keep the existing observation and review workflow, expert analysis, read-only Advisor and HACS release process.
- No hydraulic optimum, automatic device writes, or demonstrated energy savings. See `docs/ADVISOR.md`. Passed 166 JavaScript tests and 311 Chromium browser checks using synthetic HA data. Live HA and GitHub CI remain to be verified.

# v0.1.0-alpha.31

- Introduce guided heating optimization with actionable recommendations and a separate expert view.
- Prioritize essential history, expand discovery to 300 entities and gracefully omit optional context under resource limits.
- Add single-parameter heating curve and user-defined manual pump trials, explicit stable-baseline and change confirmation.
- Add 24-hour settling and at least 48-hour observation, matched room comfort comparison by outdoor temperature, time of day and room targets.
- Show comparable hydraulic observations and contextual unadjusted consumption/burner metrics; recommend restoring previous settings on observed comfort loss.
- Store local trial journal and decisions per installation and HA user; temporarily suppress repeated rejected level trials.
- Preserve read-only Advisor behavior, existing control functionality, topology layout and HACS release process.
- No automatic adjustment, guaranteed savings or server-side learning. Passed 160 JavaScript tests and 302 Chromium checks with synthetic HA data and simulated browser storage. Live HA and GitHub CI verification remain required. See `docs/ADVISOR.md`.

# v0.1.0-alpha.30

- Added the optional local, read-only Heating Advisor with a compact header entry.
- Discover configured and additional heating-related entities; support manually supplied context IDs.
- Read Home Assistant Recorder history on demand in bounded, cancellable 24-hour batches with memory caching.
- Analyze burner starts, runtime, complete cycles, observed consumption increases, pump modulation, flow and optional thermal power.
- Compare historic room actual/target temperatures and give conservative, explained heating curve level test recommendations when evidence supports them.
- Exclude known hot-water operation and observable disturbances from curve recommendations; never assume measured pump modulation is a pump setting.
- Preserve the existing topology layout, controls, configuration and HACS update workflow. No automatic changes, external services or persistent learning.
- Passed 148 JavaScript tests and 279 Chromium checks (221 general, 20 energy, 14 layout, 24 Advisor). Live HA verification and GitHub CI remain required. See `docs/ADVISOR.md` for limits.

# v0.1.0-alpha.29

- Allocate room widths according to the number of heating surfaces in densely populated manifolds.
- Fit four rooms with two dual-surface and two single-surface rooms into the original diagram width.
- Stack actual and target temperatures in compact rooms; retain heating surface sizes, row heights and normal three-room layouts.
- Keep manual radiators without electronic thermostats visible and unmonitored; preserve all stored configuration, manifold assignments, controls and energy history.
- Retain horizontal scrolling only where the actual geometry or narrow dashboard requires it, and keep the HACS custom repository workflow unchanged.
- Passed 124 JavaScript tests and 255 Chromium checks (221 general, 20 energy, 14 compact layout). GitHub CI and live HA verification remain required.

# v0.1.0-alpha.28

- Increase gas and electricity comparison precision to two and three decimal places respectively.
- Display percentage differences with up to one decimal place, calculated from the unrounded difference.
- Avoid negative zero and preserve direction when only the rounded percentage remains nonzero.
- Preserve the existing card height, layout, history cache, configuration and HACS update workflow.
- Passed 122 JavaScript tests, 221 general and 20 dedicated Chromium checks. GitHub CI and live HA verification remain required.

# v0.1.0-alpha.27

- Compare gas and electricity consumption against yesterday at the same local time.
- Show absolute and percentage differences, with color-coded indicators and reference details in tooltips.
- Read existing HA daily consumption sensor history with batched caching and timezone-aware calendar boundaries.
- Handle missing history, unavailable values, incompatible units and zero references without inventing data.
- Add an optional comparison toggle to the visual editor without increasing card height.
- Preserve hydraulic topology, controls, existing configuration and HACS custom repository updates.
- Passed 119 JavaScript tests and 16 dedicated Chromium checks. The local full regression run timed out before completion; GitHub CI and live HA verification remain required.

# v0.1.0-alpha.26

- Added HACS metadata for installation through a custom repository, without submission to the official HACS catalog.
- Publish regular GitHub releases with the JavaScript asset after successful CI checks, retaining the alpha version numbering.
- Documented one-time migration from the manual dashboard resource to the HACS-managed resource.
- No changes to the card layout, hydraulic model, existing controls or stored dashboard configuration.
- Passed 107 JavaScript tests and 221 local Chromium browser checks. Live HACS installation, update detection and GitHub CI still need to be verified.

# v0.1.0-alpha.25

- Kompakte Rücklaufmessstelle rechts über der blauen Leitung: Thermometer, Text und blauer Istwert in einer Zeile.
- Heizkreisbereich 76 SVG-Einheiten weiter oben; rund 51 px Höhenersparnis bei 780 px Kartenbreite.
- Unveränderte hydraulische Hauptleitungen, Wärmetauscher, Ventil- und Strömungslogik, Sollwertbedienung und gespeicherte Konfiguration.
- Geometrie- und Regressionstests für die kompakte Messstelle: 104 JavaScript-Tests und 221 lokale Chromium-Browserprüfungen bestanden.

# v0.1.0-alpha.24

- Durchgehender Wärmetauscher rechts, sechs Rohrgänge vom unteren Rücklauf zum oberen Vorlauf. Brenner und Prozentwert links, Gerätename zentriert.
- Flussanimation aus dem gemessenen Volumenstrom, auch bei Warmwasserladung und Brennerpause. Der Farbverlauf ist schematisch und stellt keine gemessene Temperaturverteilung dar.
- Separate Raumheizungsfreigabe. Vorhandene Konfiguration und Anlagenlogik bleiben erhalten.
- Erweiterte Geometrie-, Betriebszustands- und Animationstests.

# v0.1.0-alpha.23

- Plastisches Wärmeerzeuger-Gehäuse mit eingelassener Displayfläche; zentraler Modulationswert unter dem Brenner statt separater Textzeile und Balken.
- Engere transparente Rohrkreuzung (13 statt 28 SVG-Einheiten); keine hydraulische Verbindung.
- Prozessdaten, Anschlüsse, Entitätsaktionen und Animationen bleiben unverändert.
- Erweiterte Geometrie- und Schrifttests für Display und Kreuzung.

# v0.1.0-alpha.22

- Rücklaufanschluss seitlich unter dem Vorlauf am Wärmeerzeuger; Rücklaufmessstelle weiter rechts.
- Transparente Rohrkreuzung ohne hydraulischen Verbindungspunkt; durchgängige Strömungspfade in Heiz- und Speicherbetrieb.
- Gerätegeometrie, Prozesslogik, Entitäten, Sollwertbedienung und Editorvorschau unverändert.

# v0.1.0-alpha.21

- Filigrane Heizwendel mit ruhiger, langsam wandernder Lichtkante.
- Verfeinerte Messsymbole und transparenter bzw. benutzerdefinierter Instrumentenhintergrund.
- Durchflussmesser nach Referenz; keine sichtbare Umschaltventil-Beschriftung.
- Brennerflamme, hydraulische Logik und bestehende Konfiguration unverändert.

# v0.1.0-alpha.20

- Hydraulische Messstellensymbole nach der beschriebenen Symbolik.
- Mehrschichtige, lebendige Brennerflamme mit ruhiger Basis.
- Keine Änderung an Konfiguration, Messwerten oder Steuerdiensten.

# v0.1.0-alpha.19

- Vollständige Anlagenvorschau im HA-Karteneditor, automatisch an die verfügbare Breite angepasst.
- Vergrößern des Editorfensters skaliert das Schema ohne Konfigurations- oder Sensorupdate.
- Normale Dashboard-Darstellung, Bedienung und hydraulische Logik unverändert.

# v0.1.0-alpha.18

- Speicherbeschriftung oberhalb der Bodenrundung.
- Unbekannter Ladezustand separat unterhalb des Speichers.
- Unveränderte Speichergeometrie und hydraulische Logik.
- Erweiterte Schrift- und Abstandsregressionstests.

# v0.1.0-alpha.17

Extend the hot water cylinder downward, refine the primary coil and connections, integrate the cylinder name into the lower housing, and remove redundant known charging-state labels while preserving unknown state warnings, tooltips, and entity interactions.

CI fix: ensure the storage caption fits with wider platform fonts; keep the cylinder geometry and hydraulic connections unchanged.
