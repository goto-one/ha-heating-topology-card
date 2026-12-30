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
- Kept version 0.7.1 during validation; Fix2 identifies the corrected source package, not an additional release tag.

## Validation status

- Local Node suite: **225 tests passed**.
- Reproducible build, bundle syntax, source-style and translation coverage checks passed: 247 documented declarations in 44 hand-written modules; 531 source keys, 491 messages, ten languages.
- Native SVG previews were rendered and inspected during the v0.7.1 layout work. Flame motion bounds were checked analytically for every fuel. Fix2 changes only the daily panel top edges and does not regenerate those still images.
- The changed combustion browser-test Python file and its 36 embedded JavaScript snippets passed syntax checks. Browser execution is not implied by those checks.
- The supplied Fix1 CI log confirms 231 general browser checks and the completed English, German and Dutch localized readout combinations passed before the French caption failure.
- The user subsequently confirmed that both HACS Validation and Validate Beta passed for Fix2 on 2026-12-29. Browser tests ran in GitHub CI; this workspace still has no working Chromium executable.
- A subsequent Home Assistant screenshot showed the revised layout and a remaining step at the blue return inlet, addressed in v0.7.2.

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

- Local validation: 188 Node tests and 388 Chromium checks (231 card/editor, 20 energy, 14 layout, 78 analysis, 45 localization). Browser analysis uses simulated storage locally; native IndexedDB is blocked by the test environment. All ten Excel languages are tested for raw-data preservation and valid chart references. Live HA, GitHub CI, desktop Excel and native-speaker review remain outstanding.

# v0.5.0 – HACS Preparation and Localization

- English and German UI, automatic HA-language selection or manual override.
- Localize topology, visual editor, analysis charts, and Excel report headings.
- Preserve user-entered names, sensor bindings and stored analysis across language switches.
- Add MIT license, English README, English quick start, and dedicated HACS validation workflow.
- Preserve combustion types and existing hydraulic functionality.
- Official HACS catalogue inclusion is not yet confirmed.

# Changelog

## v0.4.0 – Configurable Combustion Types

- Add independent fuel type selection for gas, oil, pellets, wood and other combustion systems.
- Adapt live topology, editor, analysis, comparison and Excel labels. Preserve original sensor units and values.
- Keep existing appliance names, `gas_today` assignments and gas snapshot keys; add on/off display for appliances without modulation sensors.
- Document supported hydraulic model and limitations; no heat-pump support.
- Local validation: 161 Node tests and 343 Chromium checks passed; analysis uses simulated storage. Live HA for this version, native IndexedDB, desktop Excel and GitHub CI remain unverified.

## Unreleased – Documentation

- Streamline the README around installation, configuration, analysis and support boundaries.
- Add an illustrated setup guide with eleven real Home Assistant v0.3.3 screenshots.
- Add a neutral eight-room, two-strand YAML example and update the configuration and analysis references.
- Add an illustrated Excel guide with eight rendered views of a real export, including heating, hot water, power, room charts and a redacted raw-data excerpt.
- Documentation only; runtime, version and release asset remain v0.3.3.

## v0.3.3 – Clear Thermal Colour Gradients

- Replace violet/pink exchanger colours with a blue, light blue, neutral, orange and red gradient in both themes.
- Preserve existing heat exchanger geometry, flow direction, inactive styling and animation.
- No changes to analysis, history, controls or Excel export.
- Local validation: 155 JavaScript tests and 338 Chromium checks (226 topology/editor, 20 energy, 14 compact layout, 78 analysis with simulated storage). Native IndexedDB, live HA and GitHub CI remain unverified.

## v0.3.2 – Smooth Heat Exchanger Gradients

- Blend the return and supply colours continuously across the boiler heat exchanger.
- Share a single coordinate-based gradient across both storage coil segments to avoid a hard colour boundary at their joint.
- Keep inactive pipes neutral, measured flow animation, external supply/return colours and all analysis/export functions unchanged.
- Gradients are schematic, not reconstructed temperature or storage stratification measurements.
- Local validation: 155 JavaScript tests and 336 Chromium checks (224 topology/editor, 20 energy, 14 compact layout, 78 analysis with simulated storage). Native IndexedDB, live HA and GitHub CI remain unverified.

## v0.3.1 – Visible Analysis Progress

- Alte Ergebnisse werden beim Analysestart ausgeblendet; Tabs und Zeitraumwahl sind während des Abrufs gesperrt.
- Ladeanimation mit tatsächlichem Abfragefortschritt und separatem Auswertungsstatus. Keine geschätzten Prozentangaben.
- Excel-Export erst nach Abschluss; bei Fehler oder Abbruch wird die letzte erfolgreiche Analyse wieder angezeigt.
- Lokal bestanden: 155 Node-Tests und 333 Chromium-Prüfungen (221 allgemein, 20 Verbrauch, 14 Layout, 78 Analyse). Native IndexedDB, Live-HA und GitHub CI noch nicht geprüft; Analyse-Browsertest mit simulierten HA-Daten und Storage-Testdouble.

## v0.3.0 – Tabbed Heating Analysis

- Drei kompakte Analyse-Tabs: Übersicht mit zwölf Kennzahlen, Brennerlaufzeitverteilung, Vergleich und Protokoll; Heizung mit technischen Zeitverläufen; Räume mit Ist-/Soll-Verläufen der konfigurierten Räume.
- Lokale Speicherung der zuletzt gewählten Ansicht, Tastaturnavigation, bedarfsgerechter Aufbau der Diagramme und keine erneute History-Abfrage beim Tabwechsel.
- Erläuternde Einführungstexte entfernt; technische Hinweise und Detailtabellen reduziert und aufklappbar. Fehlende Messwerte werden nicht erfunden.
- Gemeinsame Zeitraumwahl, Analysestart und Excel-Export in allen Tabs. Berechnungen, Rohdaten, gespeicherte Momentaufnahme, XLSX-Aufbau, Konfiguration und Anlagenschema bleiben kompatibel.
- Lokal bestanden: 155 Node-Tests und 317 Chromium-Prüfungen (221 allgemein, 20 Verbrauch, 14 Layout, 62 Analyse). Analyseprüfungen mit synthetischen HA-Daten und Storage-Testdouble; native IndexedDB, Live-HA, Desktop-Excel und GitHub CI noch nicht praktisch geprüft.

## v0.2.1 – Interactive Analysis Dashboard

- Diagramme direkt in Home Assistant für Heizbetrieb, Hydraulik, Modulation, Brenner-/Ladezustand, Warmwasser, Energie und Raum-Ist/Soll; dieselben gespeicherten Zeitreihen wie im Excel-Export.
- Senkrechte gestrichelte Zeitmarke, farbige Messpunktmarkierungen und Tooltip mit Datum/Uhrzeit, Reihenname, Wert und Einheit; Sollkurven gestrichelt. Maus, Pfeiltasten und Antippen; keine erfundenen Messwerte.
- Kennzahlen und Verläufe zuerst, Detailtabellen standardmäßig eingeklappt. Responsive Darstellung, Hell-/Dunkelmodus; stabiler Diagramm-DOM bei HA-Live-Updates.
- Keine zusätzliche Recorder-Abfrage, keine externe Laufzeitbibliothek. Bisherige lokale Momentaufnahme, Excel-Datei, Vergleich, Protokoll und Anlagenschema unverändert.
- Lokale Validierung: 155 Node-Tests, 255 bestehende Chromium-Prüfungen und 51 Analyse-/Export-/Interaktionsprüfungen mit Storage-Testdouble bestanden. Native IndexedDB, Live-HA und GitHub CI für diese Version noch nicht praktisch geprüft.

## v0.2.0 – Erste Beta / Visual Analysis

- Erweitert den Excel-Export um `Diagramme` mit nativen, bearbeitbaren Zeitverlaufsdiagrammen für Raum-Ist/Soll, Heizbetrieb, Hydraulik, Modulation, Warmwasser, Gas- und Strom-Tageszähler sowie elektrische Leistung.
- Kombinierter Heizbetriebsverlauf mit getrennten Temperatur- und Durchflussachsen; detailreichere Stichproben und aufgezeichnete Wertwechsel als Stufen bei Raum- und Binärdaten.
- Optionale explizite Sensorzuordnung für die elektrische Leistungsaufnahme in W/kW. Beobachtete Stundenmittel aus Wh/kWh-Zählerzunahmen werden separat und ohne Überbrückung von Resets oder unbekannten Zuständen dargestellt.
- Bestehendes Excel-Dashboard, Detailtabellen, vollständiges Datenblatt, lokale Analyse-Momentaufnahme und manuelles Änderungsprotokoll bleiben erhalten. Keine zusätzliche History-Abfrage beim Export, keine Einstellvorschläge oder externen Laufzeitbibliotheken.
- Numerischer Release-Tag `v0.2.0` und regulärer HACS-Release-Workflow; bestehende Ressourcen-URL bleibt unverändert.
- 152 JavaScript-Tests, 255 bestehende Chromium-Prüfungen und 37 Analyse-/Export-Prüfungen mit Storage-Testdouble bestanden. Reale Testdaten: 25 native Diagramme, drei Arbeitsblätter und bytegenau erhaltenes Datenblatt mit 118.304 Zustandszeilen. Native IndexedDB, Live-HA, GitHub CI und Darstellung in Microsoft Excel noch nicht praktisch geprüft.

## v0.1.0-alpha.35

- Anzeige als Excel-Dashboard mit zwölf Kennzahlen und bis zu acht nativen, editierbaren Diagrammen; Detailtabellen und zwei Arbeitsblätter bleiben erhalten.
- Vollständige lokale Analyse-Momentaufnahme in IndexedDB pro Kartenkonfiguration und Benutzer. Wiederherstellung beim Öffnen nach einem Dashboardwechsel, ohne neue Recorder-Abfrage.
- Expliziter Start einer neuen Analyse; bisheriger Bericht bleibt bei fehlgeschlagenem oder abgebrochenem Abruf verfügbar. Export direkt im oberen Bereich.
- Analysezeitpunkt, gespeicherter Zeitraum und Speicherstatus sichtbar; separate CSV-Funktion entfernt. Keine neue Bewertung oder Gerätesteuerung.
- 146 Node-Tests, 255 bestehende Chromium-Prüfungen und 32 Analyse-Browserprüfungen mit Storage-Testdouble bestanden. Browserumgebung blockiert echte lokale Origins; nativer IndexedDB-Test im CI und Praxistest in HA/Excel stehen aus. Testexport: acht native Diagramme, Datenblatt mit 118.309 Zustandszeilen bytegenau identisch zum Alpha-34-Export.

## v0.1.0-alpha.34

- Lokaler XLSX-Export mit genau zwei Arbeitsblättern `Anzeige` und `Daten`.
- Übernimmt das bereits berechnete Analyseergebnis inklusive geöffnetem Vergleich und manuellem Änderungsprotokoll; Verläufe als numerische Diagrammdaten.
- Vollständige geladene History mit UTC-Zeit, Originalzustand, numerischem Zustand, Klimaattributen und Lückenmarkern; Filter und fixierte Kopfzeile.
- Keine zusätzliche Recorder-Abfrage, keine externe Bibliothek, keine Formelausführung. CSV bleibt verfügbar.
- Erläutert unterschiedliche Raum-Ist-/Soll-Messzeiten. Topologie und Konfiguration unverändert.
- 146 Node-Tests und 282 Chromium-Prüfungen bestanden; großer Testexport mit 173.882 Zustandszeilen vollständig gegen die CSV geprüft. Microsoft Excel und Live-HA/CI noch nicht praktisch geprüft.

## v0.1.0-alpha.33

- Heating Advisor durch neutrale Heating Analysis ersetzt. Automatische Einstellvorschläge, Pumpenpläne und Rückstellempfehlungen aus dem aktiven Quellcode entfernt.
- Zeitgewichtete Kennzahlen, vollständige Brennerlauf- und Pausenphasen, Laufzeitverteilung, getrennte Speicherladezustände, Raum- und Heizflächenhistorie, Heizkreisparameter und Diagramme.
- Durchfluss unabhängig von Pumpen- und Rücklaufmessung auswertbar; unbekannte Werte nicht als null interpretieren.
- Manuelles lokales Änderungsprotokoll mit Übernahme bestätigter Altversuche, gleich lange Vorher-/Nachher-Zeitfenster und CSV-Export der geladenen Historie. Keine automatische Bewertung, Witterungsbereinigung oder behauptete Einsparung.
- Anlagenschema, bestehende YAML-Konfiguration, optionale manuelle Bedienung und HACS-Updatepfad unverändert. 144 Node-Tests und 273 Chromium-Prüfungen lokal bestanden (221 allgemein, 20 Verbrauch, 14 Layout, 18 Analyse). Simulierte HA-Daten und simulierte lokale Speicherung; Live-HA und GitHub-CI noch offen.

## v0.1.0-alpha.32

- Manuell bestätigtes Heizkreispumpen-Profil mit gespeicherter Ausgangseinstellung, 72-Stunden-Stabilisierung und frühestem Analysezeitpunkt.
- Eigenständige Auswahl eines begründeten kleinen Pumpentests (±2 Prozentpunkte) bei belastbarer Raum- und Hydraulikhistorie; vorhandene Heizkurvenvorschläge haben Vorrang. Gemessene Modulation wird nicht als Sollwert interpretiert.
- Separate Auswertung der letzten 72 Stunden, historische Heizanforderung in zu kalten Referenzräumen, Bestätigung der Gerätefreigabe und unveränderter übriger Einstellungen.
- Konkrete Beibehalte- und nächste Handlungsschritte, unveränderte Beobachtungs- und Rückstellelogik, lokales Pumpenprofil wird nach bestätigter Änderung oder Rückstellung aktualisiert. Wiederholungen und direkte Umkehr kürzlich beibehaltener Versuche werden zeitweise unterdrückt.
- Kein automatischer Schreibzugriff, kein berechnetes hydraulisches Optimum oder Nachweis einer Einsparung. HACS, Anlagenbild und Expertenansicht bleiben erhalten. 166 JavaScript-Tests und 311 Chromium-Prüfungen (221 allgemein, 20 Verbrauch, 14 Layout, 25 Advisor, 31 geführte Optimierung) lokal bestanden. Simulierte HA-Daten und simulierter Browserspeicher; Live-HA/CI noch offen.

## v0.1.0-alpha.31

- Geführte Empfehlungsansicht, bisherige Analyse als aufklappbare Expertenansicht, gezielte Hinweise zu fehlenden Raumdaten.
- Vollständige Kernhistorie priorisiert, bis zu 300 relevante Entitäten, ergänzender Kontext darf bei Abfragelimit entfallen ohne eine vollständige Kernanalyse pauschal zu sperren.
- Einzelne Niveau- oder eigene Pumpentests vorbereiten, stabile Ausgangslage bestätigen, tatsächliche Änderung bestätigen, 24 h Einlaufzeit und mindestens 48 h Beobachtung, frische Vergleichsanalyse.
- Vergleich ähnlicher Wetter- und Tageszeitgruppen sowie identischer Solltemperaturen; Rückstellempfehlung bei Komfortverlust, ergänzende unbereinigte Gas-/Strom- und Brennerkennzahlen.
- Lokales, benutzer-/anlagenbezogenes Versuchstagebuch (12 Entscheidungen), erneute identische Niveau-Vorschläge nach gemessenem Komfortverlust 30 Tage aussetzen. Keine automatischen Schreibzugriffe oder behauptete Einsparungen.
- HACS, Anlagenbild, Editor, vorhandene Sollwertbedienung und Verbrauchsvergleich unverändert. 160 JavaScript-Tests und 302 Chromium-Prüfungen (221 allgemein, 20 Verbrauch, 14 Layout, 25 Advisor, 22 geführte Optimierung); geführte Browserprüfungen mit simuliertem HA und simuliertem Browserspeicher. Native Speicherung in realem HA sowie GitHub-CI noch zu bestätigen.

## v0.1.0-alpha.30

- Optionaler Heating Advisor im Kartenkopf, aufklappbare lokale Analyse ohne zusätzliche Höhe im geschlossenen Zustand.
- Relevante Entitäten über Konfiguration, automatische Erkennung und optionale manuelle Kontext-IDs erfassen; lesender Zugriff auf historische HA-Zustände in begrenzten Paketen über 24 h, 7 oder 30 Tage, Cache, Fortschritt, Abbruch und Fehlerbehandlung.
- Betriebsübersicht mit Brennerstarts, Laufzeit, vollständigen Zyklen, beobachteten Verbrauchszählerzunahmen; Hydraulik mit Modulationsgruppen, Volumenstrom und optionaler Spreizung/thermischer Leistung.
- Referenzraum-Auswertung, Ausschluss erkennbarer Störeinflüsse, Hinweise zur Wärmeverteilung und konservativer Niveau-Testvorschlag bei ausreichender Evidenz. Keine automatischen Schreiboperationen; kein erfundener Pumpensollwert.
- Quellenliste, abschaltbarer Advisor und Entitätserkennung im Editor. Bestehende Konfiguration, Sollwertbedienung, Hydraulik und HACS-Veröffentlichung bleiben erhalten.
- Langzeitstatistik und dauerhaftes Lernen noch nicht implementiert; keine Aussagen über tatsächliche Einsparungen. 148 JavaScript-Tests und 279 Chromium-Prüfungen (221 allgemein, 20 Verbrauch, 14 Layout, 24 Advisor) mit synthetischen HA-Daten bestanden; Live-HA/CI noch offen.

## v0.1.0-alpha.29

- Flexible Raumbreiten nach Anzahl der Heizflächen bei dichter belegten Strängen; vier Räume mit zwei Doppel- und zwei Einzelheizflächen passen in die bisherige SVG-Grundbreite.
- Ist- und Solltemperatur in schmalen Raumgruppen bei Bedarf zweizeilig; Raumname bei Bedarf gekürzt, vollständiger Name im Accessibility-Label. Heizkörpersymbole, Rohre, Raumhöhe und andere Dreier-Reihen behalten ihre Größe.
- Manuelle, nicht überwachte Heizkörper ohne elektronische Entität bleiben neutral dargestellt. Bestehende Strangzuordnungen, Anlagendaten, Bedienung und HACS-Updatepfad unverändert. Der Automatikmodus bleibt bei Dreiergruppen; sehr breite Stränge und schmale Dashboards bleiben scrollbar.
- 124 JavaScript-Tests, 221 allgemeine, 20 Verbrauchs- und 14 neue Layout-Browserprüfungen bestanden. GitHub CI und Live-HA-Update noch offen.

## v0.1.0-alpha.28

- Feinere Verbrauchsabweichung: Gas bis zu zwei, Strom (kWh) bis zu drei und Prozent bis zu einer Nachkommastelle.
- Symmetrische Rundung ohne negatives Null-Ergebnis; Prozent aus der ungerundeten Differenz. Kleine sichtbare Prozentabweichungen behalten ihre Farbe.
- Unveränderte Kartenhöhe, aktuelle Messwertanzeige, Hydraulik, Historienabfrage, Cache, Konfiguration und HACS-Updatepfad.
- 122 JavaScript-Tests, 221 allgemeine und 20 gezielte Chromium-Prüfungen bestanden. Zusätzlich lokaler Replay-Test mit einem privaten HA-CSV-Export (8 Vergleichsfälle); keine privaten Daten im Repository. GitHub CI und Live-HA-Update noch offen.

## v0.1.0-alpha.27

- Tagesverbrauch Gas und Strom: absolute und prozentuale Abweichung zur gleichen Uhrzeit am Vortag im bestehenden Wärmeerzeuger-Gehäuse.
- Farbcodierung für Mehr-/Minderverbrauch; Referenzwert und Uhrzeit im Tooltip. Bei fehlenden Verläufen neutrale Anzeige, bei null Referenzwert keine Prozentberechnung.
- Lesender HA-History-Zugriff über vorhandene Entitäten, gebündelter Cache, HA-Zeitzone einschließlich Sommer-/Winterzeit, grafische Option zum Abschalten.
- Unveränderte Kartenhöhe, Hydraulik, Steuerfunktionen, gespeicherte Entitäten und HACS-Veröffentlichung.
- 119 JavaScript-Tests und 16 gezielte Chromium-Prüfungen bestanden; vollständige bisherige Browserregression im lokalen Lauf wegen Zeitlimit nicht abgeschlossen. GitHub CI und Live-HA-Verbrauchsvergleich noch offen.

## v0.1.0-alpha.26

- HACS-Metadaten (`hacs.json`) mit exakt benanntem JavaScript-Asset im Repository-Hauptverzeichnis.
- Automatischer regulärer GitHub-Release für Alpha-/Beta-Tags statt GitHub-Pre-Release; Entwicklungs-Versionsnummer und vollständige CI-Prüfung bleiben erhalten.
- Anleitung für Installation, einmalige Migration und spätere Updates über ein benutzerdefiniertes HACS-Repository, ohne offiziellen Katalogeintrag.
- Keine Änderungen an Hydraulik, Prozessdaten, Animationen, Steuerfunktionen oder gespeicherter Kartenkonfiguration.
- 107 JavaScript-Tests (einschließlich drei neuer Paket- und Release-Prüfungen) sowie 221 lokale Chromium-Browserprüfungen bestanden. HACS-Liveinstallation und GitHub CI noch offen.

## v0.1.0-alpha.25

- Rücklaufmessstelle rechts oberhalb des gemeinsamen Rücklaufs, Thermometer, Beschriftung und blauer Messwert nebeneinander; Messanschluss, Entitätsdetails und unbekannte Werte bleiben erhalten.
- Heizkreisrahmen und alle Stränge um 76 SVG-Einheiten nach oben verschoben; bei 780 px Kartenbreite rund 51 px weniger Höhe. Vorlauf- und Rücklaufhauptleitungen sowie alle Bauteilanschlüsse bleiben unverändert.
- Keine Änderung an Prozessdaten, Animationslogik, Heizkurven-/Warmwasserbedienung oder Konfigurationsschema.
- 104 JavaScript-Tests und 221 lokale Chromium-Browserprüfungen bestanden; zusätzliche Tests für Messstellenabstände, Heizkreisgeometrie und fehlende Messwerte.

## v0.1.0-alpha.24

- Brenner links, durchgehender primärer Wärmetauscher rechts, mit sechs Rohrgängen zwischen unterem Rücklauf und oberem Vorlauf; zentrierter Gerätename.
- Schematischer Blau-Rot-Farbverlauf und Animation bei gemessenem Gesamtvolumenstrom; auch bei Brennerpause oder Warmwasserladung. Keine Bewegung ohne gültigen Durchfluss.
- Separate, statische Statusanzeige für die Raumheizungsfreigabe, unabhängig von Brenner, Pumpe und Durchfluss.
- Rücklaufanschluss etwas nach oben versetzt; externe Leitungen schließen direkt an die Wärmetauscheranschlüsse an. Bestehende Rohrkreuzung bleibt erhalten.
- Unveränderte Konfiguration, Prozessdatenauswertung, Sollwertbedienung und Flammenanimation.
- 103 JavaScript-Tests und 216 lokale Chromium-Browserprüfungen bestanden.

## v0.1.0-alpha.23

- Plastisches Wärmeerzeuger-Gehäuse mit eingelassener Displayfläche; zentraler Modulationswert unter dem Brenner statt separater Textzeile und Balken.
- Engere transparente Rohrkreuzung (13 statt 28 SVG-Einheiten); keine hydraulische Verbindung.
- Prozessdaten, Anschlüsse, Entitätsaktionen und Animationen bleiben unverändert.
- Erweiterte Geometrie- und Schrifttests für Display und Kreuzung.
- 101 JavaScript-Tests und 212 lokale Chromium-Browserprüfungen bestanden.

## v0.1.0-alpha.22

- Rücklaufanschluss seitlich unter dem Vorlauf am Wärmeerzeuger; Rücklaufmessstelle weiter rechts.
- Transparente Rohrkreuzung ohne hydraulischen Verbindungspunkt; durchgängige Strömungspfade in Heiz- und Speicherbetrieb.
- Gerätegeometrie, Prozesslogik, Entitäten, Sollwertbedienung und Editorvorschau unverändert.
- 100 JavaScript-Tests und 209 lokale Chromium-Browserprüfungen bestanden.

## v0.1.0-alpha.21

- Filigranere Heizwendel mit fünf Rohrgängen, ruhiger Grundfarbe und achtsekündigem wanderndem Lichtakzent statt pulsierendem Gesamtsymbol.
- Temperatur- und Druckmesssymbole mit feineren Konturen; Volumenstrommesser mit oberem und unterem nach innen gewölbten Bogen.
- Transparente oder individuell gefüllte Instrumentenkreise; die Leitung unter dem Inline-Messkreis bleibt optisch ausgespart.
- Sichtbare Umschaltventil-Beschriftung entfernt, Entitätsdetails und Tooltip beibehalten.
- Brennerflamme der Alpha.20, Prozesslogik, Entitäten und Editorvorschau unverändert.
- 98 JavaScript-Tests und 206 lokale Browserprüfungen bestanden.

## v0.1.0-alpha.20

- Temperaturmessstellen mit Thermometersymbol und Anschlussstrich; Druckmessstelle mit diagonalem Pfeil; Durchflussmessstelle direkt in der Leitung mit zwei gegenüberliegenden Halbbögen.
- Lebendigere Brennerflamme mit getrennt bewegten Flammenzungen und hellem Kern; statischer grauer Zustand bei ausgeschaltetem Brenner.
- Unveränderte Messwerte, Entitäten, hydraulische Prozesslogik und Editorvorschau.
- Zusätzliche Browserprüfungen für Symbolgeometrie, Animationsbewegung und Abstände.

## v0.1.0-alpha.19

- Vollständige SVG-Vorschau im HA-Karteneditor durch breitenabhängige Skalierung ohne Mindestbreite.
- Erkennung der HA-Vorschau über Shadow-DOM-Hosts und Slots; keine Änderung am umgebenden HA-Dialog.
- Normale Dashboard- und Mobilansicht behalten Mindestbreite und horizontales Scrollen.
- Zusätzliche Browserprüfungen für Vorschau, Größenänderungen und Wechsel zurück ins Dashboard.

## v0.1.0-alpha.18

- Speichername um 13 SVG-Einheiten nach oben verschoben; der Abstand zur Bodenrundung wird mit mehreren Schriftfamilien geprüft.
- Unbekannter Ladezustand separat unterhalb des Speichers, ohne Überlappung mit der Beschriftung.
- Speichergeometrie, Anschlüsse und Prozesslogik unverändert.

## v0.1.0-alpha.17

- CI-Fix: Speicherbeschriftung von 15 auf 14 SVG-Pixel verkleinert; Geometrie und Textabstände separat und mit mehreren Schriftfamilien geprüft. Keine Änderung der Speicherhöhe oder Anschlüsse.

- Warmwasserspeicher moderat vertikal verlängert, mit Unterkante mittig zwischen den beiden Hauptvorläufen; Gesamtgeometrie der Karte unverändert.
- Speichername im unteren Gehäusebereich statt oberhalb des Deckels.
- Großzügigere Wendel mit durchgehenden, neu ausgerichteten Primäranschlüssen.
- Keine sichtbaren Ladezustandstexte bei bekannten Zuständen; Tooltip und Entitätsdetails bleiben erhalten. Unbekannter Ladezustand bleibt sichtbar.
- Keine Änderung an Prozessdaten, Strangzuordnungen und HA-Sollwertdiensten.

## v0.1.0-alpha.16

- Ruhiger Kartenkopf mit dezenter Überschrift und Außentemperatur.
- Nach rechts verschobene, offene Heizkurveneinstellungen mit leichten Bedienelementen.
- Heizflächen ohne elektronische Entität bleiben hydraulisch angeschlossen und neutral dargestellt, ohne Fragezeichen oder Entitätsaktion. Räume ohne Sollwert zeigen nur die Ist-Temperatur. Zugeordnete, nicht verfügbare Entitäten bleiben als unbekannt erkennbar.
- Touch-Hervorhebung ohne störenden Fokusrahmen; Tastaturfokus und Entitätsdetails bleiben erhalten.
- Keine Änderung an HA-Sollwertdiensten, hydraulischer Zustandslogik oder gespeicherten Zuordnungen.

## v0.1.0-alpha.15

- Überarbeitete Proportionen und Typografie: größere Messwerte, Sollwerttasten und Heizflächen, mehr vertikaler Abstand.
- Bekannte EIN/AUS-Zustände werden ausschließlich über die Symbole dargestellt; unbekannte Zustände bleiben sichtbar. Zustandsinformationen bleiben in Tooltips und Entitätsdetails verfügbar.
- Keine Änderung an Prozessdaten, Steuerdiensten, Strangzuordnungen oder Darstellungsparametern.

## v0.1.0-alpha.14

- Transparente Raum-, Heizkreis- und Einstellflächen mit dezenten Konturen als Standard.
- Farbe und Deckkraft aller drei Flächentypen separat im Darstellungseditor konfigurierbar; Rücksetzen stellt auch diese Flächen wieder auf transparent.
- Plastische Gehäuse, Sollwerttasten und Prozesssymbole unverändert. Keine Änderung der hydraulischen Zustandslogik, Entitäten oder Strangzuordnungen.
- Zusätzliche Konfigurations- und Browserprüfungen für Flächen, Themewechsel und Rücksetzen.

## v0.1.0-alpha.13

- Frei benennbare manuelle Stränge (`strand_names`) je Heizkreis, inklusive benannter Zielauswahl und Anzeige im Anlagenbild. Namen unbenutzter Stränge bleiben bei Reduzierung der Anzahl gespeichert.
- Verständlicherer Strangeditor mit einspaltigen Raumgruppen, größeren Ziehgriffen, Ablageflächen, Auswahlfeldern und Sortierpfeilen.
- Mehrschichtige Brennerflamme mit sanft bewegten inneren Flammenzungen und unveränderter äußerer Symbolgeometrie; Animationen respektieren die Karteneinstellung sowie reduzierte Bewegung.
- Neuer Editorbereich Hintergrund und Rahmen mit Farbe, Deckkraft, Rahmenstärke, Eckenradius, optionalem Schatten und Rücksetzen auf Standard. Standard: transparenter Hintergrund, sichtbarer 1-px-Rahmen. Graphit-Komponenten bleiben unverändert.
- Zusätzliche Konfigurations-, Editor- und Animationstests. Keine Änderungen an Sollwertdiensten oder hydraulischer Zustandslogik.

## v0.1.0-alpha.12

- Optionale manuelle Strangzuordnung je Heizkreis (1–3 Stränge) mit Drag & Drop im HA-Karteneditor; bisherige automatische Dreiergruppen bleiben Standard.
- Ganze Räume inklusive aller Heizflächen verschieben und innerhalb eines Strangs sortieren; einzelne Heizflächen separat zwischen Strängen verschieben. Geteilte Räume zeigen gemeinsame Ist-/Sollwerte, jede Heizfläche erscheint genau einmal.
- Auswahlfelder und Pfeile als alternative Bedienung; leere Stränge nur im Editor sichtbar. Bei Reduzierung der Anzahl werden betroffene Heizflächen und Räume dem letzten verbleibenden Strang zugeordnet.
- Speicherung als normale Kartenkonfiguration, keine HA-Serviceaufrufe für Layoutänderungen. Bei mehr als drei Raumgruppen in einem Strang wächst das SVG und bleibt bei Bedarf horizontal scrollbar.
- Außentemperatur als einzeiliger Text ohne Rahmen; Einstellpanel etwas weiter rechts mit Abstand zu Leitung und Speicher.
- Neue Engine- und native Chromium-Drag-&-Drop-Prüfungen; bestehende Prozess- und Bedienlogik unverändert.

## v0.1.0-alpha.11

- Symmetrische Rohrabstände und niedrigere responsive SVG-Mindestbreite; die Rücklaufleitung bleibt bei typischen Kartenbreiten vollständig sichtbar.
- Einzeilige Außentemperaturanzeige mit kompakter Widget-Optik.
- Größerer Wärmeerzeuger mit kleineren, gleichmäßig ausgerichteten Symbolen, separaten Zustands- und Modulationswerten sowie zentrierten Verbrauchsanzeigen.
- Stärker sichtbarer, gleichmäßiger Heizwendelpuls ohne Größenänderung; Brenneranimation und Prozesslogik unverändert.
- Zusätzliche Browserprüfungen für Rohrabstand, Textabstände und Bedienbarkeit.

## v0.1.0-alpha.10

- Neutraler Graphit-Look mit kräftigen, gesättigten Prozessfarben; plastische Speicherform und SVG-Materialien bleiben erhalten.
- Raumraster berücksichtigt beide Zwischenräume und symmetrische Innenabstände des Heizkreisrahmens. Rahmen und Räume nutzen dieselbe berechnete Geometrie.
- Automatische Geometrieprüfungen für verschiedene Raum- und Heizflächenzahlen, mehrere Heizkreise sowie unterschiedliche Kartenbreiten.
- Keine Änderungen an Entitätsauswertung, Hydraulikzuständen, Sollwertdiensten oder Fehlerfallbehandlung.

## v0.1.0-alpha.9

- Plastische, themeabhängige SVG-Oberflächen und Rohrkonturen ohne Bilddateien.
- Größere Beschriftungen, Werte und Statusanzeigen; mehr Höhe je Raumzeile.
- Mehrgängige Wendel im Wärmeerzeuger und durchgehender Wärmetauscher im höheren Speicher.
- Heizflächen mit differenzierten Lamellen und Statusmarkierung; Zustandslogik unverändert.

## v0.1.0-alpha.8

- ViCare-Heizfreigabe aus `active_vicare_mode` bei Climate-Modus `auto` (heating/standby); explizite Zustandszuordnungen und unbekannte Zustände bleiben erhalten.
- Größerer Vitodens-Block, filigranere Heizwendel und ruhige, rein über die Deckkraft animierte Brennerflamme ohne Größenänderung.
- Pumpe und kompaktes Einstellpanel neu ausgerichtet; gemeinsamer hydraulischer Anschluss des Wärmeerzeugers nachgeführt.
- Heizflächenfarbe unabhängig vom zentralen Volumenstrom; gültige lokale Heizanforderungen, Raumwerte und Aktor-Anzeigen bleiben auch bei fehlenden Anlagendaten sichtbar.
- Dezenter Hinweis auf fehlende bzw. unvollständige konfigurierte Anlagendaten mit Detail-Tooltip. Unbekannte Zustände bleiben unbekannt; keine simulierte Wasserbewegung ohne Durchflussnachweis.
- Wiederkehr gültiger Daten stellt den normalen Zustand ohne erneute Kartenkonfiguration her. Keine Änderung an gespeicherten Zuordnungen oder Sollwertdiensten.
- Zusätzliche Engine- und Browserregressionen sowie dokumentierter simulierter Ausfallfall.

## v0.1.0-alpha.7

- Animierte Heizschlange und Flamme unabhängig voneinander im Wärmeerzeuger.
- Heizfreigabe über Climate-Modus (`heat`, `off`) sowie bestehende Ein-/Aus-Entitäten.
- Kompaktes dreizeiliges Einstellpanel im Anlagenkopf; weitere Kreise erhalten eigene Panels.
- Deutlich höherer Warmwasserspeicher mit freier Temperatur- und Sollwertanzeige sowie sauber horizontal geführtem Rücklaufanschluss.
- Bestehende Entitätskonfiguration, Sollwertdienste, Live-Updates und Heizflächenlogik unverändert.
- Aktualisierte Vorschauen in Hell und Dunkel sowie zusätzliche Layout- und Zustandsregressionen.

## v0.1.0-alpha.6

- Optionale Anzeige der Raumheizungsfreigabe im Kartenkopf, unabhängig von Brenner und Pumpe.
- Raum-Solltemperatur, Niveau und Neigung je Heizkreis; Warmwasser-Sollwert direkt im Speicher.
- Standardmäßig lesend; optional Plus/Minus für explizit konfigurierte und unterstützte HA-Entitäten mit gültigen Grenzen und Schrittweiten.
- Bestätigte Zustände statt optimistischer Aktualisierung, Sperre für doppelte Befehle, Fehler-/Timeout-Anzeige.
- Grafische Konfiguration, zusätzliche Tests und Dokumentation; Alpha.5-Topologie und Live-Updates erhalten.

## v0.1.0-alpha.5

- Speicher-Rücklauf ohne seitlichen Versatz direkt an den rechten Rücklaufsammler geführt.
- Brenner- und Pumpenmodulation mit genau einer Nachkommastelle, inklusive nachgestellter Null.
- Rechteckige Antriebe aktiver Heizflächenventile grün gefüllt; inaktive und unbekannte Antriebe weiterhin neutral.
- Live-Updates, hydraulische Zustandslogik und bestehende Konfigurationen unverändert.
- Zusätzliche Engine- und Browserregressionen für die Anschlussgeometrie, Formatierung und Antriebsanzeige.

## v0.1.0-alpha.4

- Kompakter Kartenkopf ohne Betriebsstatustext, Heizkreis ohne Verteilungshinweis.
- Optionale Legende (standardmäßig ausgeblendet).
- Tagesverbrauch von Gas und Strom direkt im Wärmeerzeuger.
- Fußbodenheizung mit Climate-Entität oder bisherigem Schaltausgang; optionaler zusätzlicher Schaltausgang.
- Gemeinsame Raumwerte mit Vorrang gültiger Heizkörperwerte, keine doppelten Temperaturanzeigen.
- EIN/AUS und schematische Ventilstellung; aktive Teilzweige rot/blau und animiert, nur bei gemessenem Heizkreisfluss.
- Erweiterte Engine- und Browserregressionen; bestehende Entitätszuordnungen und CI-Fix erhalten.

## v0.1.0-alpha.3

- Technische, an hydraulische Funktionssymbole angelehnte Darstellung.
- Pumpenkreis mit festem Förderrichtungsdreieck und separatem animiertem Ring.
- Dreiwegeventil mit modelliertem Umschaltpfad.
- Zylindrischer Warmwasserspeicher mit durchgehender primärseitiger Wendel:
  Vorlauf unten hinein, Rücklauf oben heraus, beide Segmente animiert bei Ladefluss.
- Messstellen mit T-, F- und P-Symbolen, Heizkörperanschlüsse oben/unten,
  Thermostatventil ohne erfundene Stellung und durchgehende Fußbodenheizschlange.
- Unaufdringliche gestrichelte Raumgrenzen; keine zusätzlichen Konfigurationsfelder.
- Regressionstests für die Anschlüsse, Flussrichtung und Umschaltlogik.

## v0.1.0-alpha.2

- Live-Updates aktualisieren vorhandene DOM-Elemente statt die Card neu aufzubauen.
- Scrollposition, Fokus und laufende Animationen bleiben im Browsertest erhalten.
- Volumenstrom mit bis zu drei Nachkommastellen in der originalen Sensoreinheit.
- Vorlauf, Rücklauf, Volumenstrom und Druck als Messstellen direkt an den Leitungen.
- Verteileranimation bei einem Heizkreis anhand des gemessenen Gesamtflusses;
  bei mehreren Heizkreisen nur anhand des jeweiligen gemessenen Kreisflusses.
- Keine angenommene Durchflussmessung an einzelnen Heizflächen.
- Regressionstests und aktualisierte Demo-Screenshots; CI-Runner Ubuntu 24.04 beibehalten.
- Bestehende Kartenkonfigurationen bleiben unverändert gültig.

## v0.1.0-alpha.1

- Erste eigenständige Alpha, modularer Quellcode und deutscher Editor.
- Hydraulisches Anlagenbild mit dynamischen Raumgruppen und Heizkreisen.
- Unabhängige Brenner-, Pumpen-, Durchfluss- und Warmwasserzustände.
- Automatisierte Prozess-, Topologie- und Browserprüfungen.
- Automatischer GitHub-Pre-Release, keine HACS-Einreichung.
