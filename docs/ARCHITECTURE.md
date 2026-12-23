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
  card.js         HA-Karten-Lebenszyklus und Nur-Lese-Entitätsdetails
  register.js     Custom-Element-Registrierung
```

Der Datenfluss ist einseitig: `hass.states` → `deriveProcessData` → Layout und
SVG. Der Editor sendet ausschließlich `config-changed` und die Card
`hass-more-info`. Es gibt keine REST-, WebSocket- oder Serviceaufrufe.

Die Topologie erzeugt parallele Heizflächenzweige zwischen Vor- und Rücklauf.
Ein gezeichneter Übergang ohne Verbindungspunkt ist eine Leitungskreuzung.
Zusätzliche Räume werden in Reihen zu maximal drei Raumgruppen angeordnet.
Die Schaltlogik modelliert ein Umschaltventil zwischen Speicher und Heizkreis;
kein Mischer, keine tatsächliche Schaltgeräteverdrahtung und keine hydraulische
Berechnung. Die Zustandsableitung ist separat testbar. `storagePorts` und `emitterPorts` definieren gemeinsame Anschlusskoordinaten für Bauteile und Leitungen. Der Speicher hat eine durchgehende, in Vor- und Rücklaufabschnitt aufgeteilte Wendel. Die Zeichenrichtung des SVG-Pfads legt die Animationsrichtung fest; das Dreiwegeventil zeigt ausschließlich den modellierten Schaltpfad.

`tools/build.mjs` erstellt aus einer expliziten Modulliste und den beiden CSS-
Dateien die eigenständige Installationsdatei. Die generierten Dateien sind im
Repository enthalten. `npm run check` prüft bytegenau auf reproduzierbaren Build.

Unveränderte Prozessdaten erzeugen keine neue Darstellung. Bei Änderungen erzeugt der Renderer neues Markup in einem inerten Template. `core/dom-update.js` gleicht vorhandene Knoten und Attribute ab; unveränderte Scrollcontainer, SVG-Elemente und Animationsknoten bleiben bestehen. Damit entfallen vollständige DOM-Wechsel bei normalen Live-Updates. Scrollposition, Fokus und laufende Animationen werden im Browser-Regressionstest geprüft. Der Test in der realen HA-Dashboardumgebung steht noch aus.
