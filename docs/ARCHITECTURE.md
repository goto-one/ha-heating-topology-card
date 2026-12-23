# Architektur

```text
src/
  core/           Konstanten, Formatierung, Escaping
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
Berechnung. Die Zustandsableitung ist separat testbar.

`tools/build.mjs` erstellt aus einer expliziten Modulliste und den beiden CSS-
Dateien die eigenständige Installationsdatei. Die generierten Dateien sind im
Repository enthalten. `npm run check` prüft bytegenau auf reproduzierbaren Build.

Unveränderte Prozessdaten erzeugen keine neue Darstellung; geänderte Daten
rendern das SVG erneut. Feingranulare DOM-Aktualisierung und Performanceprüfung
in der realen HA-Umgebung bleiben mögliche Alpha-Verbesserungen.
