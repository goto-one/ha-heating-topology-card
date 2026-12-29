# Architektur

```text
src/
  core/           Konstanten, Formatierung, Escaping, DOM-Aktualisierung
  configuration/  Initialstruktur und unveränderliche Normalisierung
  process-data/   HA-Zustände, Einheiten, Thermostat- und Betriebslogik
  topology/       Automatisches Layout und Leitungsverschaltung
  components/     SVG-Komponenten, Leitungen, Messstellen und Symbole
  animation/      Darstellungsgeschwindigkeiten
  editor/         Felder, verschachtelter Editor und Konfigurationsereignisse
  styles/         Getrennte CSS-Quellen
  controls/       Sollwertmetadaten und begrenzte Serviceplanung
  card.js         HA-Karten-Lebenszyklus, Entitätsdetails und optionale Bedienung
  register.js     Custom-Element-Registrierung
```

Der Anzeigedatenfluss ist einseitig: `hass.states` → `deriveProcessData` → Layout
und SVG. Der Editor sendet ausschließlich `config-changed`. Die Card öffnet
`hass-more-info`. Optional kann eine ausdrückliche Plus-/Minus-Aktion einen
begrenzten HA-Dienst über `hass.callService` auslösen. `controls/parameters.js`
prüft die Entität und Metadaten und berechnet den nächsten zulässigen Wert;
`card.js` wartet auf die Bestätigung über `hass.states` und blockiert doppelte
Befehle. Keine eigenen HTTP- oder WebSocket-Verbindungen und keine externen Dienste; keine automatischen Schreibvorgänge. Alpha.27 nutzt zusätzlich die vorhandene HA-Clientmethode `hass.callApi` ausschließlich für lesende History-GET-Aufrufe, getrennt von der hydraulischen Prozesslogik.

Die Topologie erzeugt parallele Heizflächenzweige zwischen Vor- und Rücklauf.
Ein gezeichneter Übergang ohne Verbindungspunkt ist eine Leitungskreuzung.
Zusätzliche Räume werden in Reihen zu maximal drei Raumgruppen angeordnet.
Die Schaltlogik modelliert ein Umschaltventil zwischen Speicher und Heizkreis;
kein Mischer, keine tatsächliche Schaltgeräteverdrahtung und keine hydraulische
Berechnung. Die Zustandsableitung ist separat testbar. `storagePorts` und `emitterPorts` definieren gemeinsame Anschlusskoordinaten für Bauteile und Leitungen. Der Speicher hat eine durchgehende, in Vor- und Rücklaufabschnitt aufgeteilte Wendel. Die Zeichenrichtung des SVG-Pfads legt die Animationsrichtung fest; das Dreiwegeventil zeigt ausschließlich den modellierten Schaltpfad.

`tools/build.mjs` erstellt aus einer expliziten Modulliste und den beiden CSS-
Dateien die eigenständige Installationsdatei. Die generierten Dateien sind im
Repository enthalten. `npm run check` prüft bytegenau auf reproduzierbaren Build.

Unveränderte Prozessdaten erzeugen keine neue Darstellung. Bei Änderungen erzeugt der Renderer neues Markup in einem inerten Template. `core/dom-update.js` gleicht vorhandene Knoten und Attribute ab; unveränderte Scrollcontainer, SVG-Elemente und Animationsknoten bleiben bestehen. Damit entfallen vollständige DOM-Wechsel bei normalen Live-Updates. Scrollposition, Fokus und laufende Animationen werden im Browser-Regressionstest geprüft. Der erste Praxistest der Alpha.3 zeigte keine erneuten Scrollsprünge.


`deriveEmitter` unterstützt Climate-Entitäten und alte Schaltentitäten der
Fußbodenheizung. `selectRoomMeasurement` priorisiert Heizkörperwerte unabhängig
von der Reihenfolge der Heizflächen. Der Renderer verwendet für Heizflächen
abgeleitete Betriebszustände; `emitterValve` zeigt eine funktionale Stellung.
Bei Heizanforderung und gemessenem Heizkreisfluss werden die zugehörigen Zweige
schematisch rot/blau animiert. Die Zweiganimation verwendet eine feste
Geschwindigkeit ohne erfundenen Teilvolumenstrom. Bei Warmwasserladung bleiben
Heizflächenzweige statisch. Die hydraulische Zustandsanzeige ist rein lesend.

Alpha.7: `readHeatingEnabled` trennt Climate-Modus und aktuelle Brenner- bzw.
Pumpenaktivität. `circuitParameterPanel` rendert kompakte Zeilen und ordnet sie
im Kopfbereich (erster Kreis) bzw. im jeweiligen weiteren Kreis an. Die
Sollwert-Serviceplanung bleibt unverändert. Speicherports und interne Wendel
sind für den höheren Behälter neu positioniert.


Alpha.8: `readHeatingEnabled` berücksichtigt `active_vicare_mode` für ViCare.
`readPlantAvailability` erfasst fehlende konfigurierte Anlagenentitäten unabhängig
von lokalen Heizflächen. `emitterSymbol` visualisiert die lokale Heizanforderung
ohne Abhängigkeit von der hydraulischen Flussfreigabe; `renderTopology` animiert
Teilzweige weiterhin nur bei gemessenem Kreisfluss und passendem Zielpfad.
`boilerPorts` hält die Anschlussgeometrie des vergrößerten Wärmeerzeugers und
seiner externen Leitungen konsistent. Seit Alpha.20 animiert die Flamme zusätzlich einzelne SVG-Zungen mit festem Fußpunkt.

## Manuelle Strangzuordnung (Alpha.12)

`topology/strands.js` ist die gemeinsame Gruppierungslogik für Editor und SVG-Layout. Sie gruppiert unveränderte Raumindizes und Original-Heizflächenindizes anhand von `strand_count` und `strand`. Dadurch werden Räume bei getrennten Heizflächen nur visuell aufgeteilt; die Prozessdatenauswertung arbeitet weiterhin mit genau einem Raum und seinen originalen Entitäten. `topology/layout.js` berechnet seit Alpha.29 die Diagrammbreite aus der Summe der Mindestbreiten je Strang statt aus der maximalen Raumanzahl. Einzelflächen benötigen mindestens 200 SVG-Einheiten, mehrere Flächen je 132 Einheiten plus 20 Einheiten Rand. Bis zu drei gewöhnliche Raumgruppen behalten die bisherige Breite von jeweils 326 Einheiten. Bei dichter belegten Strängen wird die verfügbare Breite individuell verteilt; die SVG-Grundbreite von 1130 Einheiten, Raumhöhe und Symbolgrößen bleiben erhalten, solange der Platz ausreicht. Die Positionen hängen weiterhin nur von der Konfiguration ab, nicht von Messwerten oder Heizanforderung. Leere Stränge erzeugen im laufenden Anlagenbild keine Verteiler. Editor-Aktionen ändern ausschließlich eine kopierte Kartenkonfiguration und lösen `config-changed` aus. Natives Drag & Drop sowie Auswahlfelder und Pfeile teilen sich die gleichen validierten Änderungsfunktionen; Entitätsbindung und Sollwertdienste bleiben getrennt.

## Strangnamen und Außenkarten-Stil (Alpha.13)

`strand_names` hält drei optionale Namen je Heizkreis unabhängig von der aktuell ausgewählten Stranganzahl. Die gemeinsame Gruppierung übergibt die Namen an Editor und Layout. `configuration/appearance.js` normalisiert begrenzte numerische Werte und Hex-Farben und erzeugt ausschließlich den Stil des `ha-card`-Containers. Die SVG-Komponenten behalten ihre Theme-Materialien. Der transparente Shell-Hintergrund verhindert doppelte Hintergrundfüllungen. `card.css` animiert die inneren Flammenzungen unabhängig von der äußeren Flammengruppe, ohne das äußere Transformationsattribut anzutasten. Deaktivierte Animationen und die Betriebssystempräferenz für reduzierte Bewegung gelten für alle Flammenebenen.

## Responsive Editorvorschau (Alpha.19)

`card.js` erkennt beim Verbinden der Card den HA-Vorschaukontext über zusammengesetzte DOM-Vorfahren (auch Shadow-Hosts und Slots). `data-editor-preview` hebt nur in diesem Kontext die CSS-Mindestbreite des SVG auf. Das native SVG-ViewBox-Verhältnis bleibt erhalten; Änderungen der verfügbaren Vorschau-Breite benötigen weder ResizeObserver noch neues Markup. Außerhalb der Vorschau gilt weiterhin die layoutabhängige Mindestbreite. Die umgebende Home-Assistant-Oberfläche wird nicht verändert.

## Messstellen und Flamme (Alpha.20)

`components/measurement.js` zeichnet drei Messsymboltypen aus nativen SVG-Pfaden. Die gemeinsame Vorlauf-/Rücklaufgeometrie und die Prozesswerte bleiben unverändert. Der Inline-Durchflussmesser deckt die Leitung nur grafisch ab; die Animation bleibt auf dem gemeinsamen Rohrpfad. `components/boiler.js` und `card.css` halten die Flammengruppe stabil und animieren fünf einzelne Flammenpfade unabhängig. CSS-Animationen werden bei abgeschaltetem Brenner, deaktivierter Animation und reduzierter Bewegung unterdrückt.

Alpha.25: `compactReturnMeasurement` zeichnet die Rücklaufmessstelle oberhalb der gemeinsamen Rücklaufleitung; der Messpunkt bleibt an die tatsächliche Rohrkoordinate angeschlossen. `buildLayout` liefert die gemeinsame Rücklaufhöhe und beginnt den Heizkreisbereich 22 SVG-Einheiten darunter. Abstände und Anordnung der Raumgruppen und nachfolgenden Kreise bleiben unverändert.

## Tagesverbrauchsvergleich (Alpha.27)

`process-data/energy-history.js` verwaltet Tagesgrenzen in HA-Zeitzone, wählt den letzten aufgezeichneten Vortagswert zur gleichen Uhrzeit und berechnet Differenz und Prozent. Der Kartenlebenszyklus hält einen Cache mit einer gebündelten Anfrage je Instanz, verwirft veraltete asynchrone Antworten bei Konfigurationswechsel/Entfernung und beendet den lokalen Aktualisierungstimer beim Trennen. `boilerEnergy` zeichnet die zusätzliche Zeile in der vorhandenen Gehäusehöhe; die Hydraulik bleibt unverändert. `tests/energy-history.test.mjs` prüft Zeitgrenzen, DST, Fehler, Einheiten, Nullwerte und Cache; `tests/energy_browser_test.py` simuliert die HA-History-Schnittstelle und prüft Darstellung, Editor, Lebenszyklus und Farben ohne Live-HA oder externe Netzverbindungen.

Alpha.28: `energyDeltaDigits` und `roundEnergy` runden den absoluten Vergleichswert in kWh auf bis zu drei, andere Einheiten auf bis zu zwei Nachkommastellen; der Prozentwert wird aus der ungerundeten Differenz berechnet und auf eine Nachkommastelle gerundet. Rundung erfolgt symmetrisch, ohne negatives Null-Ergebnis. Eine sichtbare prozentuale Abweichung bestimmt auch dann die Farbe, wenn der absolute Anzeigewert zu null gerundet wird. Aktuelle Verbrauchswerte, Zeitgrenzen, Abfrage und Cache bleiben unverändert.


## Alpha.33 – Heating Analysis

- `src/analysis/history.js`: unveränderte begrenzte History-REST-GET-Architektur (bis zu 300 Entitäten, 20 IDs und ein Tag pro Paket, 350.000 Zeilen). Konfigurierte Quellen zuerst; optionale fehlende Quellen werden ausgewiesen. Speicher-Cache, Abbruchtoken, Zeitlimits und explizite unbekannte Anfangszustände.
- `src/analysis/metrics.js`: aus Zustandswechseln gebildete Intervalle, zeitgewichtete Mittelwerte und Datenabdeckung, vollständige Brennerlauf-/Pausenphasen, getrennte Speicherladezustände, Raum- und Heizflächenhistorie, gleich lange Vergleichsfenster, CSV mit UTC-Zeit und Kennzeichnung synthetischer Lückenmarker. Diagramme werden auf maximal 241 Stichproben begrenzt. Keine normativen Regeln, keine Sollwertvorschläge, kein Effizienznachweis.
- `src/analysis/journal.js`: manuelle Ereignisse mit Zeitstempel, Bezeichnung, Vorher/Nachher und Notiz; neue lokale Storage-Kennung pro HA-Benutzer und Anlagenkonfiguration. Bestätigte Altversuche können übernommen werden, alte Daten bleiben unverändert. Keine automatische Geräteverstellung.
- `src/analysis/view.js`: escaped HTML und lokale SVG-Diagramme, neutrale Statistiken, optionale allgemeine Fragestellungen. `card.js` bindet Benutzeraktionen ein; Anlagenschema und bestehende manuelle Plus/Minus-Bedienung bleiben unabhängig.
- `src/advisor/plan.js`, `trial.js` und die bisherige Empfehlungsanalyse sind entfernt. Die Kompatibilität der bestehenden YAML-Schalter bleibt bewusst erhalten.


## Alpha.35 – Excel-Dashboard und lokale Momentaufnahme

- `src/analysis/cache.js` hält einen vollständigen Report und die History-Map in IndexedDB (strukturierte Kopie). Schreibvorgänge für dieselbe Konfiguration werden serialisiert; eine neue Instanz wartet auf den noch laufenden Speichervorgang. Schema, Zeitraum und Konfigurationsschlüssel werden geprüft.
- `src/analysis/history.js` lässt das letzte erfolgreiche Ergebnis bei Abrufbeginn, Fehler und Abbruch bestehen. `card.js` lädt die Momentaufnahme nur bei geöffnetem Analysepanel und ersetzt sie nach erfolgreicher neuer Analyse. Speicherfehler werden angezeigt.
- `src/analysis/xlsx.js` schreibt eigenständige OOXML-ZIP-Dateien: Dashboard, Detailtabellen, native Drawing-/Chart-Parts mit Zellreferenzen und gecachten Datenpunkten. Keine Formelberechnung oder externe Abhängigkeit. Das Datenblatt bleibt unverändert. Die separate CSV-Funktion wurde entfernt.
- `tests/analysis_browser_test.py` nutzt standardmäßig eine lokale HTTP-Origin für echten IndexedDB-Zugriff. `--mock-storage` ist eine explizite Alternative für eingeschränkte Testumgebungen, prüft aber nicht die native Browser-Datenbank.

## v0.2.0 – Visual Analysis Beta

- `src/analysis/visual-series.js` derives detailed timestamped series from the already saved snapshot, using actual configured roles and room sources. Separate sampling grids and bounded change-driven step series; explicit optional electrical power and observed hourly counter deltas.
- `src/analysis/xlsx.js` generates a third visible sheet `Diagramme`, real numeric Excel time axes, multi-series and secondary-axis native charts, editable source tables, and preserves the existing `Anzeige` and `Daten` sheets.
- An unset optional power mapping keeps the Alpha.35 analysis-cache key unchanged. No new history requests are made on export.

## v0.2.1 – Interactive HA Dashboard

- `src/analysis/charts.js` consumes the existing `analysisVisualSeries` snapshot, renders single-unit SVG plots and handles cursor selection, value tooltip and keyboard/touch interactions locally. Exact step groups use the last valid state at the cursor time; sampled series show the nearest plotted sample.
- The chart host is mounted once per report/DOM host and its children are preserved by `core/dom-update.js`. Live HA updates do not rebuild chart paths or discard the cursor. No new history API calls, runtime dependencies or cache schema changes.
- `analysis/view.js` keeps headline metrics, charts and cycle distribution visible; detailed tables use preserved native disclosures. Existing workbook generation is unchanged.

## v0.3.0 – Tabbed Analysis

- `analysis/view.js` organizes the same report into Overview, Heating and Rooms panels. The common toolbar remains independent of the selected tab. Detail tables and concise data-quality notes remain available.
- `card.js` persists the selected tab separately from the analysis snapshot, scoped to the existing analysis key. Tab changes and keyboard navigation do not read Recorder history.
- `analysis/charts.js` mounts the selected chart groups on demand and retains mounted charts across tab changes and live updates. All configured rooms retain their order, including rooms without valid historical series. No XLSX format or analysis-cache schema changes.

## v0.3.1 – Analysis Progress

The active history request owns a loading phase (reading / processing). The view hides the previous report without deleting it or its persistent snapshot. Only successful completed loads replace the previous result. The request counter represents completed history reads, not an estimated percentage; optional skipped requests can leave it below the planned total. The processing phase yields briefly before synchronous sorting and analysis.

## v0.3.2 – Exchanger colour gradients

Both internal heat exchangers use fixed SVG user-space gradients along their existing vertical geometry. The storage inlet and outlet segments share one gradient so the midpoint has no discontinuity. Active/idle styling still follows the measured flow and route. The colours denote supply and return, not measured local temperatures. Since v0.3.3 the stops run blue, light blue, neutral grey, orange and red (in reverse order for the storage coil), avoiding violet and pink between cold and hot.

## Combustion type (v0.4.0)

`configuration/fuel.js` owns the bounded presentation vocabulary. The normalized `fuel_type` defaults to gas, independently of `boiler_name`. The historical `gas_today` role and `gas` report field retain their schema for compatibility and carry the selected fuel counter without conversion. Analysis reports include fuel type and name. Default gas cache keys remain identical to v0.3.3; other types isolate snapshots.

## Localization (v0.6.0)

`src/localization/` contains the shared message catalogue, static fragment map, explicit structural-fragment allowlist, generated catalogue and synchronous language scope. The German source keys and English canonical messages supply the two existing locales; the eight additional locales live in `messages.json`. `tools/build.mjs` verifies literal `htText`/`htMessage` keys and all static `htTemplate` fragments against these files using the repository-specific scanner in `tools/translation-keys.mjs`. Build and check fail for missing or unclassified keys, missing or empty language values and unused entries. No additional runtime dependency is used. The card resolves the language from configuration or HA locale on each render. Only static UI fragments are translated; runtime values and user-defined names are not. Chart caches and cursor callbacks use the render locale; analysis cache identity excludes the presentation language. Excel captures the language before asynchronous compression.

## Structural cleanup (v0.6.1)

The repository has 43 hand-written JavaScript modules and two generated
modules. Analysis history and cache retain their existing storage identities.
Internal analysis names replace obsolete advisor terminology; the established
YAML keys, data fields and HTML/CSS hooks remain compatible.

Excel generation is divided into `analysis/xlsx.js` (package assembly),
`xlsx-xml.js` (shared XML, cells and styles), `xlsx-charts.js` (chart and drawing
parts), `xlsx-sheets.js` (worksheet construction) and `xlsx-zip.js` (archive
encoding). Statistics use focused helpers for emitters, source coverage,
circuit settings and sampling. No runtime library was added.

The build verifies source style and translation coverage. See
[Coding Style](CODING_STYLE.md) for the automated gate and its limits.

## Fuel-specific combustion display (v0.7.0)

`src/components/combustion.js` renders the schematic firebox from the existing normalized `fuel_type` and burner state. `components/boiler.js` places it below a compact heat exchanger with four horizontal passes within the existing boiler dimensions. The return connection at `(374, 220)` rises along the side; the supply connection remains at `(374, 130)`. The internal exchanger passes occupy `y=130..178`.

Flames and embers render only when `oData.burner === true`. Off and unknown states retain the hardware and symbolic fuel base without fire. Pump, flow, heating enablement and modulation remain independent; modulation is displayed from its original sensor and does not scale the flame. Flame colour and fuel material are schematic, not measurements of flame quality, temperature or fuel level.

The SVG and CSS remain in the existing standalone bundle. No new required configuration, translation keys or runtime dependencies are introduced; the existing ten languages and animation preferences are retained.

## Boiler display layout and flame motion (v0.7.1)

The display now extends to `y=299` within the same enclosure. Burner state and modulation occupy the upper left column; daily fuel and electricity readings use separate panels at `(74, 176)` and `(74, 238)`, each `128 × 58` SVG units. Fix2 extends their top edges upward by two units to contain accented capitals. All text baselines and both lower edges remain unchanged, and the panels retain a four-unit gap. Their entity bindings, optional previous-day comparisons and more-info interactions are retained. The decorative fuel badge is removed.

The right column uses four exchanger passes at `y=130, 158, 186, 214`. Its gradient follows the enlarged vertical range, and the original external ports remain at `(374, 130)` and `(374, 220)`. The combustion group uses `translate(221 231) scale(1.2 1.3)`, fitting the larger flame and static burner hardware below the exchanger without enlarging the card.

Only the five flame paths animate geometrically. Their independent timings and varied keyframes create movement around a fixed base; the enclosing flame group changes opacity without a CSS transform. Hardware and depicted fuel material remain stationary. The existing animation switch, reduced-motion preference and explicit burner-state rules still apply. Animation does not encode a measured flame temperature, fuel quantity or modulation-derived heat output.

### v0.7.1 fitted readouts

Long readout strings use an explicit start anchor at x80 and a 116-unit glyph span. The visible panel extends from x74 to x202, leaving a nominal six-unit inset on each side. Short strings retain their natural width and their centered anchor at x138. The source values and full entity tooltips are preserved. Browser geometry checks retain their original bounds and report individual failed constraints.

## Straight boiler return connection (v0.7.2)

`boilerPorts()` provides the shared supply at `(374, 130)` and return at `(374, 214)`. The external return pipe and the lower exchanger pass meet horizontally at the return port. This removes the old six-unit step from `M374 220 H350 V214 H236`; the exchanger now starts directly with `M374 214 H236`.

All four exchanger pass heights are derived from the supply and return coordinates, giving the existing rows at `y=130, 158, 186, 214`. The inlet metadata uses the same return height. `surfaceDefinitions(oBoilerPorts)` receives these shared coordinates for the boiler gradient, avoiding a separate pair of fixed gradient heights and an import cycle between the SVG and boiler components.

The external return riser remains at `x=408`, and the unconnected heating-supply crossing remains at `y=356`. Only the upper horizontal return segment and its boiler port move upward by six units. The windings and combustion geometry retain their existing positions and flame clearance. Regression checks cover horizontal continuity through the inlet, matching stroke and flow-animation paths, and agreement between gradient endpoints and the ports.
