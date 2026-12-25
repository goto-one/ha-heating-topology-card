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


## Alpha.30 – Heating Advisor

- `src/advisor/history.js`: relevante Entitäten aus Konfiguration, HA-State-Metadaten und optional manuell zugeordneten Kontext-IDs entdecken. History-REST-GET über `hass.callApi`, maximal 20 Entitäten und ein Tag pro Paket, bis zu 120 Entitäten/350.000 Historienzeilen pro Lauf. Separate 15-Minuten-Cache-Lebensdauer, Abbruchtoken, Zeitlimit pro Paket; keine direkte SQL-Abfrage oder externe Kommunikation. Historische Klimaattribute werden beibehalten, fehlende Zeitfenster explizit als unbekannt behandelt.
- `src/advisor/analysis.js`: deterministische Analyse unabhängig von DOM und Netzwerk. 15-Minuten-Zeitgitter für zeitgewichtete Näherungen; exakte beobachtete Brennerzustandswechsel; konservative Empfehlungsregeln, Vergleich historisch stabiler Einstellwerte mit Live-Werten. Kein Aufruf von `callService`, keine Schreibfunktion. Nur bei eindeutiger Zuordnung und vollständiger Evidenz begrenzter Niveau-Testschritt; Pumpenmodulation ist ausdrücklich kein Sollwert.
- `src/advisor/view.js`: HTML-Ansicht im vorhandenen Shadow DOM, escaped Daten und Statusanzeigen, Tabellen für Datenquellen und gemessene Betriebsgruppen. `card.js` verwaltet ausschließlich UI-Zustand, explizite Benutzeraktionen und veraltete Analyseergebnisse. Der bestehende SVG-DOM bleibt durch einen separaten Container unverändert. Editor-Preview startet keine Advisor-Abfrage.
- Tests: reine Node-Tests für Entdeckung, Historienverarbeitung, Regelgrenzen und Fehlerfälle; Chromium-Test mit simuliertem HA-Zustand, History-Schnittstelle, Cache, Abbruch, fehlenden Daten und Nachweis, dass keine Service-Schreiboperation ausgelöst wird.
- Kein dauerhafter Hintergrundprozess, keine persistente Lerndatenbank oder Langzeitstatistik-Abfrage in dieser Alpha. Dafür wäre später eine separate HA-Integration sinnvoll.


## Alpha.31 – Guided Heating Optimization

- `src/advisor/trial.js`: separater Zustandsautomat (prepared/observing/reviewed), kleine explizit bestätigte Einzelparameter-Tests, lokale Storage-Schnittstelle mit Benutzer-/Anlagenkennung, Ergebnisjournal und Sperre wiederholter abgelehnter Vorschläge. Kein Zugriff auf HA-Schreibdienste.
- `advisorTrialWindow` in `analysis.js`: aggregiert gleichartige Wetter-/Tageszeit-/Sollwertgruppen, prüft historische Stabilität der zugeordneten Heizkurvenwerte, vergleicht Raumkomfort; Rohkennzahlen ergänzend. Keine vollständigen Recorder-Verläufe in localStorage.
- `history.js`: maximal 300 Entitäten, zuerst wesentliche Quellen vollständig lesen; ergänzenden Kontext bei Limit/Fehler explizit auslassen. Das Zeilenlimit bleibt 350.000.
- `view.js` und `card.js`: kompakter Handlungsablauf mit Expertenansicht, manueller Bestätigung und ausschließlich expliziten Datenabfragen. Der Karten-SVG bleibt unverändert. Testjournal bleibt in demselben Browser erhalten; native HA-Speicherung ist im Live-System zu prüfen.
