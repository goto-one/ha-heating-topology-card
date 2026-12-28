# Heating Topology Card

**v0.3.3 · Beta · Deutsch · Optionale Sollwertbedienung**

v0.3.3: **Eindeutige Temperaturfarben.** Wärmeerzeuger und Speicher zeigen im durchströmten Zustand einen weichen Verlauf von Blau über Hellblau und einen neutralen Übergang zu Orange und Rot (Speicher umgekehrt). Kein Violett oder Rosa. Keine gemessene Temperaturverteilung; externe Leitungen, ruhende Wärmetauscher, Anschlüsse und Animationen bleiben unverändert.

v0.3.1: **Sichtbarer Analysestatus.** Beim erneuten Start werden alte Ergebnisse ausgeblendet. Ladeanimation, Anzahl gelesener Historienabfragen und Auswertungsstatus bleiben bis zum Abschluss sichtbar. Abbruch oder Fehler stellt den letzten erfolgreichen Bericht wieder her; Excel ist während des Abrufs nicht verfügbar. [Ladeansicht (simuliert)](docs/screenshots/demo-analysis-loading.png).

v0.3.0: **Kompakte Betriebsanalyse mit drei Tabs.** Übersicht mit Kennzahlen, Laufzeitverteilung und optionalen Details; Heizung mit Betriebs-, Hydraulik-, Warmwasser- und Energiediagrammen; Räume mit Ist-/Soll-Verläufen aller konfigurierten Räume. Die zuletzt gewählte Ansicht bleibt lokal gespeichert. Analyse und Excel-Export sind in jedem Tab erreichbar. Lange Einführungstexte entfallen, Datenqualität und technische Details bleiben aufklappbar. Keine neue History-Abfrage beim Tabwechsel; bestehende Analyse-Momentaufnahme und XLSX-Struktur bleiben erhalten.

[Übersicht](docs/screenshots/demo-analysis.png) · [Heizung](docs/screenshots/demo-analysis-heating.png) · [Räume](docs/screenshots/demo-analysis-rooms.png) · [Hellmodus](docs/screenshots/demo-analysis-light.png)

v0.2.1: **Interaktive HA-Betriebsanalyse.** Die gespeicherten Zeitreihen stehen direkt in Home Assistant als responsive SVG-Diagramme im Vordergrund: Heizbetrieb, Durchfluss, Brenner-/Pumpenanzeige, Warmwasser, elektrische Leistung, Energiezähler und Raum-Ist/Soll. Eine gestrichelte senkrechte Zeitmarke und ein Tooltip zeigen Zeit und Messwerte beim Überfahren per Maus; Pfeiltasten und Antippen werden ebenfalls unterstützt. Detailtabellen sind aufklappbar. Keine zusätzliche History-Abfrage oder externe Diagrammbibliothek. Bestehende Analyse-Momentaufnahme, Excel-Export und Topologie bleiben erhalten. [Interaktiver Raumverlauf (simuliert)](docs/screenshots/demo-analysis-hover.png).

v0.2.0: **Visuelle Betriebsanalyse – erste Beta.** Der Excel-Export enthält jetzt `Anzeige`, `Diagramme` und `Daten`. Native Excel-Diagramme zeigen den Heizbetrieb mit getrennten Temperatur- und Durchflussachsen, Brenner- und Ladezustände, Speicher-Ist/Soll, Raum-Ist/Soll, Tageszähler und elektrische Leistung. Eine optionale Entität `entities.electricity_power` (W/kW) wird im Editor zugeordnet; zusätzlich werden beobachtete Stundenmittel aus einem vorhandenen Wh/kWh-Zähler berechnet, ohne Resets oder unbekannte Zustände zu überbrücken. Zeitverläufe stammen aus dem gespeicherten Bericht; bei vorhandenen Sensoren sind keine zusätzlichen Recorder-Abfragen zum Export nötig. Alle Detailstatistiken, vollständige geladene Rohdaten, lokale Speicherung und das lesende Analysekonzept bleiben erhalten.

Alpha.35: **Excel-Dashboard und gespeicherte Analyse.** `Anzeige` startet mit zwölf Kennzahlen und bis zu acht editierbaren Excel-Diagrammen (nur bei vorhandenen Daten). `Daten` bleibt vollständig und unverändert. Die letzte erfolgreich abgeschlossene Analyse inklusive geladener History wird lokal in IndexedDB gespeichert und beim Öffnen der Betriebsanalyse nach einem Dashboardwechsel wiederhergestellt. `Neue Analyse starten` ersetzt sie erst bei Erfolg; ein Abbruch oder Fehler lässt den bisherigen Stand erhalten. Der Excel-Export steht direkt oben bereit, ohne neue History-Abfrage. Kein separater CSV-Export mehr, keine zusätzlichen Laufzeitbibliotheken. Speicherung pro Browser, HA-URL, Benutzer und Kartenkonfiguration; Browserdaten können gelöscht oder vom Browser verworfen werden.

Alpha.34: **Excel-Export mit zwei Arbeitsblättern.** Unter Datenquellen erzeugt `Excel (.xlsx)` eine lokale Arbeitsmappe mit `Anzeige` (dieselben berechneten Kennzahlen, Verläufe als Diagrammdaten, Protokoll und ggf. geöffneter Vergleich) und `Daten` (alle geladenen Zustandszeilen, UTC-Zeit, Originalzustand, numerische Werte, Klimaattribute und Lückenmarker). Filter und fixierte Kopfzeile erleichtern die Weiterverarbeitung. Der Export ist eine Momentaufnahme, keine zweite Berechnungslogik; native Excel-Diagrammobjekte sind noch nicht enthalten. CSV bleibt verfügbar. Keine zusätzliche History-Abfrage oder externe Bibliothek.

Alpha.33: **Heating Analysis – ein Mess- und Analysewerkzeug, kein Heizungsberater.** Die bisherigen automatischen Einstellvorschläge, Pumpenpläne und Rückstellempfehlungen entfallen. Über das Diagrammsymbol neben dem Titel historische HA-Daten für 24 Stunden, 7 oder 30 Tage lesen: Brennerlaufzeiten und Pausen, zeitgewichtete Temperaturen, Durchfluss, Raumabweichungen, Verbrauchszähler und Speicherladung. Eigene Änderungen lokal dokumentieren und gleich lange Zeitfenster vergleichen; CSV-Export der geladenen Historie. Unverbindliche Untersuchungsfragen ohne Zielwerte. Fehlende Messwerte bleiben unbekannt. Das Anlagenschema, bestehende YAML-Felder, optionale manuelle Bedienung und HACS-Updatepfad bleiben erhalten.

[Anleitung und Grenzen](docs/ANALYSIS.md) · [Analyse (simuliert)](docs/screenshots/demo-analysis.png) · [Hellmodus](docs/screenshots/demo-analysis-light.png)

Alpha.29: Flexible Raumbreiten bei dichter belegten Strängen. Räume mit nur einer Heizfläche werden schmaler als Räume mit mehreren Heizflächen; vier Räume mit zwei Doppel- und zwei Einzelheizflächen passen in die bisherige Breite. Ist- und Solltemperatur werden bei Bedarf zweizeilig angeordnet. Bestehende Dreier-Reihen behalten ihre Geometrie. Nur bei tatsächlich zu breiten Strängen oder sehr schmalen Dashboards bleibt horizontales Scrollen nötig.

Alpha.28: Feinere Darstellung des Verbrauchsvergleichs zur gleichen lokalen Uhrzeit am Vortag (Gas bis zu zwei, Strom bis zu drei, Prozent bis zu einer Nachkommastelle). Nur die HA-Historie der bereits konfigurierten Tagesverbrauchssensoren wird gelesen. Keine zusätzliche Kartenhöhe; optional im Editor abschaltbar. HACS-Updatepfad bleibt unverändert.

Alpha.27: Gas- und Stromverbrauch mit absoluter und prozentualer Abweichung zur gleichen lokalen Uhrzeit des Vortags. Historienvergleich im vorhandenen Gehäuse, optional im Editor abschaltbar.

Alpha.26: Installation und Updates über ein benutzerdefiniertes HACS-Repository; HACS-Metadaten und reguläres GitHub-Release mit automatisch angehängter JavaScript-Datei. Keine Einreichung in den offiziellen HACS-Katalog. Kartenlayout, Bedienung und Konfiguration bleiben unverändert.

Alpha.25: Kompakte Rücklaufmessstelle rechts oberhalb der blauen Sammelleitung, mit Thermometer, Bezeichnung und blauem Istwert in einer Zeile. Der Heizkreisbereich beginnt 76 SVG-Einheiten weiter oben (rund 51 px bei 780 px Kartenbreite). Rohrkreuzung, Wärmeerzeuger, Speicher, Messwerte, Animationen und Bedienung bleiben unverändert.

Alpha.24: Brenner links, durchgehender primärer Wärmetauscher rechts mit sechs Rohrgängen, direkt an den unteren Rücklauf und oberen Vorlauf angeschlossen. Durchflussanimation ausschließlich bei gemessenem Volumenstrom, auch bei Brennerpause oder Warmwasserladung. Farbverlauf schematisch, keine gemessene Temperaturverteilung. Separate Statusanzeige für die Raumheizungsfreigabe. Zentrierter Gerätename.

Alpha.23: Plastisches Wandgerätegehäuse mit eingelassener Displayfläche, zentraler Modulationswert unter der Flamme ohne Text und Balken; engere transparente Rohrkreuzung mit schmalem Freiraum neben dem Rücklauf. Hydraulik, Anschlusskoordinaten, Entitätsdetails und Animationen bleiben unverändert.

Alpha.22: Vor- und Rücklauf seitlich am Wärmeerzeuger, transparente Rohrkreuzung ohne Verbindung.

Alpha.21: Filigrane Heizwendel mit fünf Rohrgängen und einem langsamen wandernden Lichtakzent (8 Sekunden je Umlauf) statt Pulsieren der ganzen Wendel. Verfeinerte Temperatur- und Drucksymbole, Durchflussmesser mit oberen und unteren Bögen nach der Referenz. Instrumentenflächen standardmäßig transparent, separat einstellbare Farbe und Deckkraft. Umschaltventil ohne sichtbare Beschriftung. Die Brennerflamme der Alpha.20 bleibt unverändert.

Alpha.20: Hydraulische Messsymbole mit Thermometer, Druckpfeil und Inline-Durchflussmesser; mehrschichtige Flamme mit bewegten Zungen.

Alpha.19: In der HA-Kartenvorschau passt sich das gesamte Anlagenschema automatisch an die verfügbare Breite an, auch beim Vergrößern des Editors. Im normalen Dashboard bleibt die bisherige Mindestbreite mit horizontalem Scrollen auf schmalen Geräten erhalten. Die Größe des Vorschaufensters bestimmt weiterhin Home Assistant.

Alpha.18: Die Speicherbeschriftung liegt oberhalb der Bodenrundung. Bei unbekanntem Ladezustand erscheint ein separater Hinweis unter dem Speicher. Geometrie, Wendel und Anschlüsse bleiben unverändert.

Alpha.17: Der Warmwasserspeicher ist moderat verlängert; die Unterkante liegt mittig zwischen den beiden Hauptvorläufen. Der Speichername steht unten im Gehäuse; bekannte Ladezustände sind nur über die Hydraulik, Tooltips und Entitätsdetails erkennbar. Unbekannte Ladezustände bleiben sichtbar.

Alpha.16: Ruhiger Kartenkopf, nach rechts verschobene und leichter integrierte Heizkurvenparameter. Heizflächen ohne elektronische Entität bleiben als neutrale, angeschlossene Heizflächen sichtbar. Ohne Entität gibt es weder Fragezeichen noch Entitätsaktion. Räume ohne Sollwert zeigen nur die Ist-Temperatur; konfigurierte, nicht verfügbare Entitäten bleiben als unbekannt erkennbar. Touch-Highlights werden unterdrückt, Tastaturfokus bleibt sichtbar.

Eine Station Overview für die eigene Heizungsanlage in Home Assistant: hydraulisches
Anlagenbild im Stil eines industriellen HMI, mit echten Zuständen und Messwerten.
Dies ist eine Entwicklungsfassung für den eigenen Gebrauch. Sie kann als benutzerdefiniertes HACS-Repository installiert werden, ist aber nicht im offiziellen HACS-Katalog gelistet.

![Dunkles Anlagenbild mit optionaler Sollwertbedienung](docs/screenshots/demo-controls.png)

*Alle Abbildungen in diesem Repository stammen aus dem Browser-Test mit fiktiven
Messwerten. Sie sind keine Aufnahmen einer realen Heizungsanlage.*

[Vier Räume in einem Strang](docs/screenshots/demo-compact-rooms.png) · [Vier Räume im Hellmodus](docs/screenshots/demo-compact-rooms-light.png) · [Verbrauchsvergleich (Beispieldaten)](docs/screenshots/demo-energy-comparison.png) · [Verbrauchsvergleich im Hellmodus](docs/screenshots/demo-energy-comparison-light.png) · [Hellmodus mit Einstellungen](docs/screenshots/demo-controls-light.png) · [Warmwasserladung](docs/screenshots/demo-storage.png) · [Warmwasserladung im Hellmodus](docs/screenshots/demo-storage-light.png) · [Editor](docs/screenshots/demo-editor.png) · [Drei Stränge](docs/screenshots/demo-three-strands.png) · [Strangzuordnung](docs/screenshots/demo-strand-editor.png) · [Hintergrund und Rahmen](docs/screenshots/demo-appearance-editor.png) · [Transparente Anlagenflächen auf Dashboard-Hintergrund](docs/screenshots/demo-transparent-dashboard.png) · [Simulierter Ausfall der Anlagendaten](docs/screenshots/demo-outage.png)

## Funktionsumfang

- Brenner und Pumpe mit getrennten Zuständen, Modulation (eine Nachkommastelle) und Animationen; festes Förderrichtungsdreieck und Dreiwege-Umschaltventil.
- Vorlauf, optionaler Rücklauf, Volumenstrom und Anlagendruck als direkt an den Leitungen angeordnete Messstellen (Thermometer mit Anschlussstrich, diagonaler Druckpfeil und Inline-Durchflussmesser mit zwei nach innen gewölbten Bögen oben und unten).
- Volumenstrom mit bis zu drei Nachkommastellen in der originalen Einheit.
- Live-Updates ohne Austausch des gesamten Karten-DOMs.
- Zylindrischer Warmwasserspeicher mit interner animierter Heizwasserwendel, optionalen Temperaturwerten und Ladezustand. Der obere Rücklauf mündet direkt rechts in den gemeinsamen Rücklaufsammler.
- Außentemperatur im Kartenkopf; Gas- und Stromverbrauch des aktuellen Tages direkt am Wärmeerzeuger, optional mit farbcodiertem Vergleich zur gleichen Uhrzeit am Vortag.
- Mehrere Heizkreise, Räume und Heizflächen, über den Editor hinzufügbar.
- Pro Heizkreis optional ein, zwei oder drei frei zugeordnete Stränge. Im Editor ganze Räume oder einzelne Heizflächen per Drag & Drop verschieben; Auswahlfelder und Pfeile als Alternative. Stränge können im manuellen Modus individuell benannt werden. Leere Stränge bleiben im normalen Schema unsichtbar.
- Heizkörperthermostate und Fußbodenheizungen mit Climate-Entität oder Schaltausgang; gemeinsame Raumwerte mit Vorrang des Heizkörperthermostats.
- Farbige bzw. graue Zustandssymbole, schematisch geschaltete Ventile mit grünen aktiven Antrieben und animierte Heizflächenzweige bei Heizanforderung und gemessenem Kreisfluss.
- Automatische rechtwinklige SVG-Topologie, Hell-/Dunkelmodus, deaktivierbare Animationen und optionale Legende (standardmäßig aus).
- Heizflächenfarbe und lokale Heizanforderung bleiben unabhängig von Anlagendaten sichtbar; Leitungsanimationen benötigen weiterhin gültigen Durchfluss. Hinweis im Wärmeerzeuger bei fehlenden konfigurierten Anlagendaten.
- Klick auf gebundene Messwerte und Aggregate öffnet die HA-Entitätsdetails.
- Durchgehender schematischer primärer Wärmetauscher mit sechs Rohrgängen vom unteren Rücklauf zum oberen Vorlauf; Flussanimation nur bei gemessenem Volumenstrom, unabhängig von Heizfreigabe und Brennerzustand. Mehrschichtige Flamme mit bewegten Flammenzungen. Separate Raumheizungsfreigabe aus Climate-Modus oder Binärzustand (bei ViCare auch `auto` mit `active_vicare_mode`), unabhängig von Brenner und Pumpe.
- Kompaktes dreizeiliges Bedienpanel für den ersten Heizkreis zwischen Wärmeerzeuger und Speicher (Raum-Soll, Niveau, Neigung); weitere Kreise mit eigenen Panels. Warmwasser-Soll direkt im höheren Speicher, getrennt von Istwert und Wendel. Bedienung standardmäßig gesperrt; bei ausdrücklicher Freigabe und vollständigen Entitätsgrenzen werden einzelne HA-Sollwertdienste aufgerufen.
- Plastische SVG-Materialien mit themeabhängigen Farbverläufen, Rohr-Lichtkanten, abgerundeten Wendelverläufen und größeren Beschriftungen; keine zusätzlichen Bildressourcen.
- Anpassbare Hintergrundfarbe/-deckkraft, Rahmenfarbe/-deckkraft, Rahmenstärke, Eckenradius und optionaler Schatten. Standard: transparenter Kartenhintergrund, sichtbarer Rahmen. Raumflächen, Heizkreisflächen, Einstellpanels und Messinstrumente sind zusätzlich unabhängig in Farbe und Deckkraft konfigurierbar (Standard: transparent). Für Messinstrumente: `instrument_background_color` und `instrument_background_opacity` (0–100 %). Die Inline-Leitung ist unter dem Messkreis ausgespart, auch bei transparentem Hintergrund. Physische Komponenten behalten ihre eigenen SVG-Oberflächen.
- Keine externen Datenquellen oder Zusatzintegrationen.

## Installation und Update über HACS (benutzerdefiniertes Repository)

Voraussetzung ist ein installiertes HACS und ein öffentlich erreichbares GitHub-Repository mit einem veröffentlichten Release und der zugehörigen JS-Datei als Release-Asset. Ein GitHub-Repository mit Sichtbarkeit `Private` wird vom regulären HACS-Workflow nicht unterstützt. Eine Listung im offiziellen HACS-Katalog ist nicht erforderlich und wird nicht beantragt. Vor einer etwaigen Umstellung der GitHub-Sichtbarkeit müssen die Repository-Inhalte und die bisherige Git-Historie auf private Daten geprüft werden.

1. In Home Assistant HACS öffnen und über das Drei-Punkte-Menü **Benutzerdefinierte Repositorys** auswählen.
2. `https://github.com/goto-one/ha-heating-topology-card` eintragen. Als Kategorie **Dashboard** wählen (in älteren HACS-Versionen **Lovelace/Plugin**).
3. **Heating Topology Card** in HACS auswählen und die veröffentlichte Version herunterladen.
4. Bei einer Migration von der manuellen Installation die alte Ressourcen-URL `/local/ha-heating-topology-card.js?v=...` aus Einstellungen → Dashboards → Ressourcen entfernen. HACS legt die Ressource in der Regel selbst an; die vorhandene HACS-Ressource einschließlich eines eventuellen `hacstag`-Parameters beibehalten. Falls sie nicht automatisch erstellt wird, einmalig als JavaScript-Modul hinzufügen:

   ```text
   /hacsfiles/ha-heating-topology-card/ha-heating-topology-card.js
   ```

5. Das Dashboard neu laden, bei Bedarf einmalig den Browser-Cache aktualisieren. Nur eine Ressourcenregistrierung für diese Card behalten. Die vorhandenen Karten und ihre Konfiguration bleiben unverändert; die alte Datei unter `/config/www/` kann nach erfolgreicher Migration entfernt werden.

Für spätere Versionen erzeugt der Tag-Workflow automatisch ein reguläres GitHub-Release samt JS-Asset. Auch die Beta-Version v0.2.0 wird nicht als GitHub-Pre-Release markiert, damit es über den normalen HACS-Updatekanal bereitgestellt werden kann. Wenn HACS die neue Version anbietet, das Update installieren und das Dashboard neu laden. Die Ressourcen-URL wird nicht mehr von Hand versioniert. Die Versionsliste und Aktualisierung sind nach der ersten Installation in der eigenen HA-/HACS-Umgebung zu prüfen.

## Alternative: manuelle Installation ohne HACS

1. `ha-heating-topology-card.js` aus dem Repository bzw. dem Release in
   das HA-Verzeichnis `/config/www/` kopieren. Der Ordner wird über `/local/`
   bereitgestellt. Falls er neu angelegt wurde, HA gegebenenfalls neu starten.
2. In Home Assistant unter Einstellungen → Dashboards → Ressourcen eine
   JavaScript-Modul-Ressource eintragen:
   `/local/ha-heating-topology-card.js?v=0.3.3`.
   Für die Ressourcenverwaltung kann der erweiterte Benutzermodus nötig sein.
3. Dashboard neu laden. Im Karteneditor die **Heating Topology Card** auswählen.
   Alternativ eine manuelle Karte mit `type: custom:ha-heating-topology-card`
   anlegen. Dann den grafischen Editor öffnen.
4. Zuerst Wärmeerzeuger, Hydraulik, Energie und Speicherladung zuordnen.
   Anschließend die Heizkreise, Räume und Heizflächen konfigurieren.
5. Optional die Heizfreigabe und vier Sollwert-Entitäten zuordnen. Erst nach
   Kontrolle der Zuordnungen die Option **Sollwerte über Plus/Minus verändern
   (optional)** aktivieren. Die Anzeige bleibt ohne Freigabe rein lesend.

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
- [Build und Veröffentlichung](docs/RELEASING.md)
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
Entity-Picker-Adapter. Die Alpha.17-Geometrieprüfung prüft die Speicherhöhe getrennt von den Schriftabständen und berücksichtigt mehrere Plattform- und Theme-Schriften. Alpha.4 wurde bereits in Home Assistant eingesetzt; der Scroll-Fix zeigte sich in der Praxis erfolgreich. Die Alpha.6 wurde in Home Assistant angezeigt. Die Alpha.7 wurde in Home Assistant angezeigt. Die Warmwasserumschaltung wurde mit Alpha.8 in Home Assistant praktisch bestätigt. Alpha.11 wurde im realen Dashboard angezeigt. Das Umsortieren der Stränge in Alpha.12 wurde vom Anwender im realen Dashboard bestätigt. Die Alpha.13 bis Alpha.16 wurden im realen Dashboard angezeigt. Alpha.16 wurde lokal mit 97 JavaScript-Tests und 178 Chromium-Browserprüfungen einschließlich einer mobilen Touch-Ansicht und Tastaturfokus getestet. Die praktische Prüfung von Alpha.16 auf dem Smartphone und der Sollwertdienste am realen HA-System steht noch aus.

## Entwicklungsstatus (Beta; bisherige Alpha-Historie)

Die Anlagenverschaltung ist ein schematisches Modell, kein geprüftes Hydraulik-
oder Installationsschema. Eine Speicherladung schaltet in diesem Modell den
Heizpfad auf den Speicherpfad um. Die genaue hydraulische Ausführung und die
Bedeutung der Shelly-Ausgänge müssen vor weiteren Details praktisch überprüft
werden. Die Wendel bildet die vom Anwender beschriebene Primärseite ab: Vorlauf unten hinein, Rücklauf oben heraus. Die Symbole sind an gebräuchliche hydraulische Funktionssymbole angelehnt, aber nicht normgeprüft. Der gemessene Gesamtvolumenstrom beweist keinen Teilstrom durch einzelne
Heizkörper oder Fußbodenheizungen. Heizflächenfarbe und die Ventilsymbole sind funktionale Anzeigen aus der Heizanforderung bzw. dem Schaltausgang. Die Farbe einer Heizfläche kennzeichnet die lokale Heizanforderung, nicht ihre tatsächliche Temperatur. Farbliche und animierte Anschlussleitungen werden bei gemessenem Kreisfluss schematisch abgeleitet, nicht als gemessener Teilstrom oder gemessene Ventilstellung ausgegeben. Der Hinweis auf fehlende Anlagendaten bezieht sich auf HA-Entitäten, die nicht verfügbar sind; eine konkrete Kommunikationsursache oder veraltete, aber weiterhin gültig gemeldete Zustände kann die Card nicht erkennen. Details stehen in den Symbol-Tooltips und der optionalen Legende.

Entwicklung für den eigenen Gebrauch; keine offizielle HACS-Einreichung und keine öffentliche Freigabelizenz festgelegt. Die Sichtbarkeit des GitHub-Repositorys und eine etwaige Lizenzierung sind separate Entscheidungen des Repository-Inhabers.

Alpha.22: Vor- und Rücklaufanschluss seitlich am Wärmeerzeuger. Die Kreuzung der Rücklaufsteigleitung mit dem Heizkreisvorlauf ist durch eine transparente Aussparung ohne Verbindung dargestellt. Die Rücklaufmessstelle ist weiter rechts angeordnet.

Alpha.22 lokal geprüft: 100 JavaScript-Tests, 209 Chromium-Browserprüfungen (mit und ohne Screenshot-Erstellung), reproduzierbarer Build; der reale HA-Test und die GitHub-Validierung stehen aus.
