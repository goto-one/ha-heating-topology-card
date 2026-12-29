# Einrichtung der Heating Topology Card

**Version 0.6.1 · Bebilderte Anleitung (ältere Screenshots zeigen die bisherige Oberfläche)**

Die echten Screenshots zeigen v0.3.3 mit Gasheizung. Seit v0.4.0 steht zusätzlich der Heizungstyp zur Auswahl.

[Zur Startseite](../README.md) · [Konfigurationsreferenz](CONFIGURATION.md) · [Heating Analysis](ANALYSIS.md)

Die Screenshots dieses Leitfadens zeigen eine reale Home-Assistant-Installation mit einer Vitodens 300, einem Warmwasserspeicher, einem Heizkreis und acht Räumen. Namen, Messwerte, Einstellungen und Anordnung sind Beispiele aus dieser Anlage. Sie müssen nicht übernommen werden. Die Karte benötigt keine bestimmte Heizungsmarke, sondern passende HA-Entitäten.

## 1. Karte installieren und hinzufügen

Die Installation über ein benutzerdefiniertes HACS-Repository ist im [README](../README.md#installation) beschrieben. Nach Installation und Neuladen des Dashboards die **Heating Topology Card** hinzufügen und den grafischen Karteneditor öffnen. Der Versionsstand steht oben rechts im Editor. Alternativ eine manuelle Karte mit `type: custom:ha-heating-topology-card` erstellen.

Die Standardkonfiguration enthält sechs Beispielräume; alle Entitätsfelder sind leer. Eine bestehende Karte muss nach einem HACS-Update nicht neu konfiguriert werden.

## 2. Allgemeine Einstellungen

![Editor: Allgemein, Version 0.3.3](screenshots/live-v0.3.3/editor-general.png)

![Heizungstyp im Editor der v0.4.0 (lokale Demo)](screenshots/demo-fuel-editor.png)

| Einstellung | Bedeutung |
| --- | --- |
| Kartentitel / Name des Wärmeerzeugers | Eigene Beschriftung der Karte und des Wärmeerzeugers |
| Heizungstyp | Gas, Öl, Pellets, Holz oder sonstige Verbrennungsheizung; Name und Sensoren separat einstellbar |
| Darstellung | Automatisch, Hell oder Dunkel |
| Animationen aktivieren | Bewegte Flussanzeige und animierte Symbole |
| Legende anzeigen | Erläuterung der Funktionssymbole |
| Brennstoff/Strom: Vergleich zum Vortag anzeigen | Verbrauch bis zur gleichen lokalen Uhrzeit des Vortags, sofern die Recorder-Daten passen |
| Heating Analysis anzeigen | Diagrammsymbol und lesende Betriebsanalyse aktivieren |
| Analyse: zusätzliche relevante Entitäten automatisch erkennen | Kontextsensoren anhand ihrer Namen und Geräteklassen in die Analyse aufnehmen |
| Analyse: weitere Entitäts-IDs | Zusätzliche Kontextquellen als kommagetrennte IDs |
| Sollwerte über Plus/Minus verändern (optional) | Bewusste Freigabe manueller Sollwertänderungen; standardmäßig aus |

Die automatische Erkennung ergänzt Kontextdaten, sie ersetzt nicht die expliziten Signalzuordnungen. Für Änderungen an der Anlage sind die optionalen Plus-/Minus-Tasten und deren HA-Berechtigungen getrennt von der Analyse zu betrachten. Das im Screenshot sichtbare Wort „Alpha“ ist ein verbliebener Editor-Text der v0.3.3; in v0.4.0 ist der Editor-Text auf Beta korrigiert.

### Darstellung anpassen

Unter **Hintergrund und Rahmen** sind Kartenfläche, Rahmen, Schatten und die Flächen für Heizkreis, Räume, Einstellpanel und Messinstrumente unabhängig konfigurierbar. Deckkraft 0 % macht die jeweilige Fläche transparent. Mit **Standard-Kartenstil wiederherstellen** wird nur die Darstellung zurückgesetzt, nicht die Entitätszuordnung. Details: [Darstellungsoptionen](CONFIGURATION.md#hintergrund-und-rahmen).

![Darstellungsbeispiel im Editor (Demo mit simulierten Daten)](screenshots/demo-appearance-editor.png)

## 3. Wärmeerzeuger, Hydraulik und Energie zuordnen

Den Abschnitt **Wärmeerzeuger, Hydraulik und Energie** aufklappen. Die Entitäten werden aus den verfügbaren HA-Entitäten gewählt. Die Bezeichnung im Auswahlfeld ist deren Anzeigename, nicht zwingend die Entitäts-ID. Die richtige Auswahl richtet sich nach der eigenen Anlage.

![Editor: Brenner, Pumpe, Volumenstrom und Temperaturen](screenshots/live-v0.3.3/editor-plant.png)

| Feld | Geeignete Datenquelle | Anzeige |
| --- | --- | --- |
| Raumheizung freigegeben | Climate- oder Ein/Aus-Entität | Heizfreigabe unabhängig von Brenner und Pumpe |
| Brenner Ein/Aus | Tatsächlicher Brennerzustand | Flammensymbol |
| Brennermodulation (optional) | Sensor in % | Modulation am Wärmeerzeuger, sonst EIN/AUS |
| Pumpe Ein/Aus | Zustand der internen bzw. gemeinsamen Pumpe | Pumpensymbol |
| Pumpenmodulation | Prozentwert, z. B. Soll-Modulation | Zugeordneter Wert, keine automatische Soll/Ist-Unterscheidung |
| Volumenstrom | Durchflusssensor, z. B. m³/h oder l/h | Gesamtfluss und Grundlage der Flussanimation |
| Vorlauftemperatur | Temperaturfühler des Anlagenvorlaufs | Rote Messstelle |
| Rücklauftemperatur (optional) | Temperaturfühler des Rücklaufs | Blaue Messstelle; ohne Sensor bleibt der Wert leer/„—“ |

Im abgebildeten Beispiel ist die Rücklauftemperatur nicht verfügbar. Das verhindert weder die Topologieanzeige noch die Durchflussanalyse; eine Wasser-Wärmeleistung lässt sich ohne Rücklauf aber nicht berechnen.

![Editor: Druck, Außentemperatur, Energiezähler und Leistung](screenshots/live-v0.3.3/editor-energy.png)

| Feld | Einheit / Inhalt |
| --- | --- |
| Anlagendruck | Druckwert, typischerweise bar (kein Pumpendifferenzdruck) |
| Außentemperatur | Außentemperatur in °C |
| Brennstoffverbrauch heute | Aufsummierter Tagesverbrauch, z. B. m³, l, kg oder kWh; Einheit vom Sensor |
| Stromverbrauch heute | Aufsummierter Tagesverbrauch, z. B. kWh |
| Elektrische Leistung der Anlage (optional) | Momentane Leistung in W/kW, z. B. eines zugeordneten Shelly-Leistungssensors |

Tagesverbrauchszähler und momentane Leistung sind unterschiedliche Messgrößen. Für den Vortagsvergleich muss der Tageszähler seit lokalem Mitternacht zählen und im Recorder vorhanden sein. Ein kumulativer Gesamtzähler ist hierfür ungeeignet. Das optionale Feld **Abweichende Zustandswerte** verwenden, wenn die Anlage andere eindeutige EIN-/AUS-Werte als die Standardwerte meldet.

## 4. Warmwasserbereitung konfigurieren

![Editor: Warmwasserspeicher und Ladeentität](screenshots/live-v0.3.3/editor-storage.png)

**Warmwasserspeicher darstellen** aktivieren und Namen vergeben. Die Ladeentität muss die tatsächliche Ladephase abbilden. In dieser Installation wird die Entität „Einmalige Ladung“ dafür verwendet; bei anderen Anlagen ist gegebenenfalls ein anderer Sensor erforderlich. Ein bloßer Ladebefehl oder Zeitplan ist kein Nachweis einer laufenden Speicherladung.

Speicher-Isttemperatur und Speicher-Solltemperatur separat zuordnen. Der Sollwert bleibt ohne Bedienfreigabe lesend. Bei aktiver Ladeentität wird der Speicherpfad hervorgehoben, die Animation setzt einen gültigen gemessenen Durchfluss voraus. Die Karte modelliert die Heizwasserseite des Speichers, nicht Trinkwasseranschlüsse oder gemessene Temperaturschichten. Bei unbekanntem Ladezustand wird kein aktiver Zielpfad angenommen.

## 5. Heizkreise anlegen

![Editor: Heizkreis und optionale eigene Messstellen](screenshots/live-v0.3.3/editor-circuit.png)

Unter **Heizkreise und Räume** den vorhandenen Heizkreis öffnen oder **+ Heizkreis hinzufügen** wählen. Namen vergeben. Eigene Kreispumpe, Kreisvolumenstrom und Kreis-Vor-/Rücklauf sind optionale Messstellen. Hat die Anlage nur einen Heizkreis und keinen separat zugeordneten Kreis-Durchflusssensor, verwendet die Karte den Gesamtvolumenstrom zur schematischen Animation. Bei mehreren Kreisen wird der Gesamtfluss nicht auf die Kreise aufgeteilt; dafür sind eigene Messwerte erforderlich.

![Editor: Normaltemperatur, Niveau und Neigung](screenshots/live-v0.3.3/editor-circuit-parameters.png)

Für die Darstellung der Heizkennlinienparameter folgende Entitäten zuordnen:

| Feld | Bedeutung |
| --- | --- |
| Raum-Solltemperatur des Heizkreises | Zentraler Normal-/Raum-Sollwert des Wärmeerzeugers |
| Heizkennlinie: Verschiebung / Niveau | Parallelverschiebung in K |
| Heizkennlinie: Neigung | Neigungsparameter der Heizkennlinie |

Diese Parameter sind unabhängig von den individuellen Raumthermostat-Sollwerten. Die Werte werden nicht automatisch auf Heizflächen übertragen. Manuelle Plus-/Minus-Schritte sind nur bei aktivierter Bedienfreigabe, geeigneten beschreibbaren Entitäten, gültigen Grenzen und Schrittweiten sowie verfügbaren HA-Diensten möglich.

## 6. Räume und Heizflächen konfigurieren

![Editor: konfigurierbare Raumliste](screenshots/live-v0.3.3/editor-rooms.png)

Mit **+ Raum hinzufügen** weitere Räume anlegen; den jeweiligen Raumkopf aufklappen, um Raumname, optionale Ist-/Sollwertquellen und Heizflächen zu bearbeiten. Je Raum sind bis zu sechs Heizflächen möglich.

- **Heizkörper:** Climate-Entität auswählen. Ist/Soll und `hvac_action` werden ausgewertet; bei fehlender Heizanforderung kann der Bedarf anhand der Soll-Ist-Abweichung geschätzt werden.
- **Fußbodenheizung:** Climate-Entität oder Schaltausgang auswählen. Ein zusätzliches Schaltsignal kann den tatsächlichen Ausgangszustand liefern und hat bei bekanntem Zustand Vorrang.
- **Manuelle Heizflächen:** Ohne elektronische Entität die Heizfläche mit leerer Zuordnung belassen. Sie wird neutral dargestellt. Ein separater Raumtemperatursensor kann trotzdem verwendet werden.
- **Raumtemperatur und Raum-Sollwert:** Explizit zugeordnete Raumwerte haben Vorrang. Andernfalls verwendet die Karte je Messgröße bevorzugt einen gültigen Heizkörperthermostatwert, danach einen FBH-Wert. Ein fehlender Sollwert wird nicht ergänzt.

Raum oder Heizfläche entfernen ändert nur die Kartenkonfiguration, keine HA-Geräte oder Entitäten. Die Karte unterstützt bis zu acht Heizkreise mit je 24 Räumen.

## 7. Strangzuordnung und Reihenfolge

Unter **Heizkreise und Räume → Heizkreis → Strangzuordnung und Reihenfolge** die automatische Anordnung oder 1, 2 bzw. 3 manuelle Stränge wählen. Ein Strang ist eine grafische Gruppe paralleler Heizflächen innerhalb eines Heizkreises – kein zusätzlicher hydraulischer Heizkreis.

![Editor: erster Strang mit Räumen im Erdgeschoss](screenshots/live-v0.3.3/editor-strand-eg.png)

![Editor: zweiter Strang mit Räumen in Ober- und Dachgeschoss](screenshots/live-v0.3.3/editor-strand-og.png)

1. Anzahl der Stränge auswählen und die Stränge benennen (z. B. **EG**, **OG / DG**).
2. Mit **Raum verschieben …** einen vollständigen Raum einem anderen Strang zuordnen. Alternativ den Namensgriff des Raumes ziehen.
3. Mit **Zielstrang …** oder dem Griff einer einzelnen Heizfläche nur diese Heizfläche verschieben. Getrennte Heizflächen erscheinen unter demselben Raumkopf in ihren jeweiligen Strängen.
4. Die Auf-/Ab-Pfeile ändern die Reihenfolge innerhalb eines Strangs. Per Drag & Drop auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen.
5. Karte über den normalen HA-Kartendialog speichern.

Leere Stränge erscheinen nur im Editor. Wird die Anzahl reduziert, werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Die Karte passt die Breite je Raum an die Zahl der zugeordneten Heizflächen an. Bei sehr schmalen Dashboards kann horizontales Scrollen nötig sein.

Das abgebildete Beispiel enthält im EG Wohnzimmer und Bad mit jeweils zwei Heizflächen sowie Küche und Keller; im OG/DG je einen Heizkörper in Schlafzimmer, Training, Dachgeschoss und Bad OG. Die neutrale [YAML-Beispielkonfiguration](../examples/two-strands.yaml) bildet diese Aufteilung ohne persönliche Entitäts-IDs nach.

## 8. Das fertige Anlagenbild

| Dunkel | Hell |
| :---: | :---: |
| ![Anlagenschema dunkel](screenshots/live-v0.3.3/topology-dark.png) | ![Anlagenschema hell](screenshots/live-v0.3.3/topology-light.png) |

Die Flamme kennzeichnet den Brennerzustand, die Pumpe den zugeordneten Pumpenzustand. Rot und Blau unterscheiden Vorlauf und Rücklauf. Die Wärmetauscher zeigen einen symbolischen, weichen Farbverlauf ohne violette oder rosa Zwischenfarben. Farbige Heizflächen kennzeichnen die lokale Heizanforderung bzw. den Schaltausgang; sie sind keine Temperaturmessung. Animierte Heizflächenzweige setzen zusätzlich gemessenen Kreisfluss und den passenden aktiven Pfad voraus. Der Gesamtvolumenstrom ist kein Beweis eines einzelnen Teilstroms. Details lassen sich über die normalen HA-Entitätsdialoge öffnen, soweit die Symbole an Entitäten gebunden sind.

## 9. Betriebsanalyse öffnen

Im Kartenkopf das Diagrammsymbol auswählen. Einen Zeitraum von 24 Stunden, 7 oder 30 Tagen wählen und die Analyse starten. Die Ladeanzeige meldet den tatsächlichen Abfragefortschritt. Nach Abschluss stehen die Tabs **Übersicht**, **Heizung** und **Räume** zur Verfügung. Beim Überfahren eines Diagramms erscheinen eine gestrichelte Zeitmarke und die Messwerte. Über **Excel exportieren** lassen sich alle geladenen Daten und Kennzahlen lokal als Arbeitsmappe mit drei Blättern exportieren.

[Weiter zur ausführlichen Anleitung für Heating Analysis](ANALYSIS.md)

## 10. Wenn Daten fehlen

| Beobachtung | Prüfen |
| --- | --- |
| Karte erscheint nicht in der Auswahl | Installierte JS-Datei, Ressourcenregistrierung, Browser neu laden |
| Ein Messwert zeigt „—“ | Richtige Entität, gültiger HA-Zustand und Einheit; optionale fehlende Sensoren müssen nicht ersetzt werden |
| Keine Flussanimation | Animationsoption, gültige Durchflusseinheit, gemessener Durchfluss und passender Ladepfad |
| Keine Plus-/Minus-Tasten | Bedienfreigabe, beschreibbare Entität, Grenzen, Schrittweite und HA-Dienst |
| Keine Historie oder unvollständige Auswertung | Recorder-Aufzeichnung, ausgewählter Zeitraum und Datenquellen in der Analyse |
| Alte Analyse fehlt nach Wechsel | Browserlokale Speicherung, gleicher Benutzer und gleiche Kartenkonfiguration; Browserdaten dürfen nicht gelöscht sein |

Die Karte ist keine Installationsanleitung oder hydraulische Berechnung. Physische Änderungen an der Anlage sind nicht Teil dieses Leitfadens.
