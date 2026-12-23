# Heating Topology Card

**v0.1.0-alpha.4 · Private Alpha · Deutsch · Nur lesend**

Eine Station Overview für die eigene Heizungsanlage in Home Assistant: hydraulisches
Anlagenbild im Stil eines industriellen HMI, mit echten Zuständen und Messwerten.
Dies ist eine private Entwicklungsfassung, keine freigegebene HACS-Card.

![Dunkles Anlagenbild im simulierten Heizbetrieb](docs/screenshots/demo-dark.png)

*Alle Abbildungen in diesem Repository stammen aus dem Browser-Test mit fiktiven
Messwerten. Sie sind keine Aufnahmen einer realen Heizungsanlage.*

[Hellmodus](docs/screenshots/demo-light.png) · [Warmwasserladung](docs/screenshots/demo-storage.png) · [Editor](docs/screenshots/demo-editor.png)

## Funktionsumfang

- Brenner und Pumpe mit getrennten Zuständen, Modulation und Animationen; festes Förderrichtungsdreieck und Dreiwege-Umschaltventil.
- Vorlauf, optionaler Rücklauf, Volumenstrom und Anlagendruck als direkt an den Leitungen angeordnete Messstellen.
- Volumenstrom mit bis zu drei Nachkommastellen in der originalen Einheit.
- Live-Updates ohne Austausch des gesamten Karten-DOMs.
- Zylindrischer Warmwasserspeicher mit interner animierter Heizwasserwendel, optionalen Temperaturwerten und Ladezustand.
- Außentemperatur im Kartenkopf; Gas- und Stromverbrauch des aktuellen Tages direkt am Wärmeerzeuger.
- Mehrere Heizkreise, Räume und Heizflächen, über den Editor hinzufügbar.
- Heizkörperthermostate und Fußbodenheizungen mit Climate-Entität oder Schaltausgang; gemeinsame Raumwerte mit Vorrang des Heizkörperthermostats.
- Kompakte EIN/AUS-Anzeigen, schematisch geschaltete Ventile und animierte Heizflächenzweige bei Heizanforderung und gemessenem Kreisfluss.
- Automatische rechtwinklige SVG-Topologie, Hell-/Dunkelmodus, deaktivierbare Animationen und optionale Legende (standardmäßig aus).
- Klick auf gebundene Messwerte und Aggregate öffnet die HA-Entitätsdetails.
- Keine Serviceaufrufe, externen Datenquellen oder Zusatzintegrationen.

## Installation und Update (ohne HACS)

1. `ha-heating-topology-card.js` aus dem Repository bzw. dem Alpha-Release in
   das HA-Verzeichnis `/config/www/` kopieren. Der Ordner wird über `/local/`
   bereitgestellt. Falls er neu angelegt wurde, HA gegebenenfalls neu starten.
2. In Home Assistant unter Einstellungen → Dashboards → Ressourcen eine
   JavaScript-Modul-Ressource eintragen:
   `/local/ha-heating-topology-card.js?v=0.1.0-alpha.4`.
   Für die Ressourcenverwaltung kann der erweiterte Benutzermodus nötig sein.
3. Dashboard neu laden. Im Karteneditor die **Heating Topology Card** auswählen.
   Alternativ eine manuelle Karte mit `type: custom:ha-heating-topology-card`
   anlegen. Dann den grafischen Editor öffnen.
4. Zuerst Wärmeerzeuger, Hydraulik, Energie und Speicherladung zuordnen.
   Anschließend die Heizkreise, Räume und Heizflächen konfigurieren.

Beim Update die vorhandene JS-Datei ersetzen und die Versionsangabe der bestehenden Ressource aktualisieren. Die bereits gespeicherten Zuordnungen im Dashboard bleiben erhalten; die Card muss nicht neu angelegt werden.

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
Entity-Picker-Adapter. Alpha.3 wurde bereits in Home Assistant eingesetzt; der Scroll-Fix zeigte sich im ersten Praxistest erfolgreich. Der Praxistest der Alpha.4 steht noch aus.

## Alpha-Status

Die Anlagenverschaltung ist ein schematisches Modell, kein geprüftes Hydraulik-
oder Installationsschema. Eine Speicherladung schaltet in diesem Modell den
Heizpfad auf den Speicherpfad um. Die genaue hydraulische Ausführung und die
Bedeutung der Shelly-Ausgänge müssen vor weiteren Details praktisch überprüft
werden. Die Wendel bildet die vom Anwender beschriebene Primärseite ab: Vorlauf unten hinein, Rücklauf oben heraus. Die Symbole sind an gebräuchliche hydraulische Funktionssymbole angelehnt, aber nicht normgeprüft. Der gemessene Gesamtvolumenstrom beweist keinen Teilstrom durch einzelne
Heizkörper oder Fußbodenheizungen. EIN/AUS und die Ventilsymbole sind funktionale Anzeigen aus der Heizanforderung bzw. dem Schaltausgang. Farbliche und animierte Heizflächenzweige werden bei gemessenem Kreisfluss schematisch abgeleitet, nicht als gemessener Teilstrom oder gemessene Ventilstellung ausgegeben. Details stehen in den Symbol-Tooltips und der optionalen Legende.

Private Entwicklung; keine HACS-Einreichung, keine öffentliche Freigabelizenz
festgelegt. Eine spätere Veröffentlichung und Lizenzierung sind separate Entscheidungen.
