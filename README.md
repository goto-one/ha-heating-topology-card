# Heating Topology Card

**v0.1.0-alpha.1 · Private Alpha · Deutsch · Nur lesend**

Eine Station Overview für die eigene Heizungsanlage in Home Assistant: hydraulisches
Anlagenbild im Stil eines industriellen HMI, mit echten Zuständen und Messwerten.
Dies ist eine erste Entwicklungsfassung, keine freigegebene HACS-Card.

![Dunkles Anlagenbild im simulierten Heizbetrieb](docs/screenshots/demo-dark.png)

*Alle Abbildungen in diesem Repository stammen aus dem Browser-Test mit fiktiven
Messwerten. Sie sind keine Aufnahmen einer realen Heizungsanlage.*

[Hellmodus](docs/screenshots/demo-light.png) · [Warmwasserladung](docs/screenshots/demo-storage.png) · [Editor](docs/screenshots/demo-editor.png)

## Erste Alpha

- Brenner und Pumpe mit getrennten Zuständen, Modulation und Animationen.
- Vorlauf, optionaler Rücklauf, Volumenstrom und Anlagendruck.
- Warmwasserspeicher mit optionalen Temperaturwerten und Ladezustand.
- Außentemperatur sowie Gas- und Stromverbrauch des aktuellen Tages.
- Mehrere Heizkreise, Räume und Heizflächen, über den Editor hinzufügbar.
- Heizkörperthermostate und schaltbare Fußbodenheizungen (z. B. Shelly).
- Automatische rechtwinklige SVG-Topologie, Hell-/Dunkelmodus und deaktivierbare Animationen.
- Klick auf gebundene Messwerte und Aggregate öffnet die HA-Entitätsdetails.
- Keine Serviceaufrufe, externen Datenquellen oder Zusatzintegrationen.

## Installation (ohne HACS)

1. `ha-heating-topology-card.js` aus dem Repository bzw. dem Alpha-Release in
   das HA-Verzeichnis `/config/www/` kopieren. Der Ordner wird über `/local/`
   bereitgestellt. Falls er neu angelegt wurde, HA gegebenenfalls neu starten.
2. In Home Assistant unter Einstellungen → Dashboards → Ressourcen eine
   JavaScript-Modul-Ressource eintragen:
   `/local/ha-heating-topology-card.js?v=0.1.0-alpha.1`.
   Für die Ressourcenverwaltung kann der erweiterte Benutzermodus nötig sein.
3. Dashboard neu laden. Im Karteneditor die **Heating Topology Card** auswählen.
   Alternativ eine manuelle Karte mit `type: custom:ha-heating-topology-card`
   anlegen. Dann den grafischen Editor öffnen.
4. Zuerst Wärmeerzeuger, Hydraulik, Energie und Speicherladung zuordnen.
   Anschließend die Heizkreise, Räume und Heizflächen konfigurieren.

Die mitgelieferte Startkonfiguration enthält sechs Räume. Wohnzimmer und
Bad-groß enthalten je einen Heizkörper und eine Fußbodenheizung. Für die vier
weiteren Räume sind jeweils ein Heizkörper und Platzhalternamen vorgesehen.
Alle Entitäts-IDs sind zunächst leer; nichts wird automatisch erfunden.

Die Browser-Demo `examples/demo.html` lässt sich auch ohne Home Assistant lokal
öffnen. Sie verwendet ausschließlich simulierte Zustände.

## Dokumentation

- [Grafische Konfiguration und Grenzen der Anzeige](docs/CONFIGURATION.md)
- [Beispiel-YAML](examples/anlage.yaml)
- [Architektur](docs/ARCHITECTURE.md)
- [Coding Style](docs/CODING_STYLE.md)
- [Build und Alpha-Veröffentlichung](docs/RELEASING.md)
- [Änderungshistorie](CHANGELOG.md)

## Entwicklung

Node.js 22 oder neuer. Für Build und Engine-Tests sind keine npm-Abhängigkeiten nötig.

```bash
npm run build
npm run check
npm test
```

Für die Browserprüfungen (Python 3.12+ empfohlen):

```bash
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/browser_test.py
```

Die Browserprüfungen verwenden simulierte HA-Zustände und einen vereinfachten
Entity-Picker-Adapter. Der tatsächliche Home-Assistant-Praxistest steht aus.

## Alpha-Status

Die Anlagenverschaltung ist ein schematisches Modell, kein geprüftes Hydraulik-
oder Installationsschema. Eine Speicherladung schaltet in diesem Modell den
Heizpfad auf den Speicherpfad um. Die genaue hydraulische Ausführung und die
Bedeutung der Shelly-Ausgänge müssen vor weiteren Details praktisch überprüft
werden. Der gemessene Gesamtvolumenstrom beweist keinen Teilstrom durch einzelne
Heizkörper oder Fußbodenheizungen. Ventilstellungen werden nicht geschätzt.

Private Entwicklung; keine HACS-Einreichung, keine öffentliche Freigabelizenz
festgelegt. Eine spätere Veröffentlichung und Lizenzierung sind separate Entscheidungen.
