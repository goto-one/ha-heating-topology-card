# Excel-Auswertung (XLSX)

[Zur Startseite](../README.md) · [Heating Analysis](ANALYSIS.md) · [Einrichtung](GETTING_STARTED.md)

Die Excel-Datei ist ein exportierter Stand einer abgeschlossenen Betriebsanalyse. Sie wird direkt im Browser erstellt und benötigt keine zusätzliche Home-Assistant-Integration. Die Karte liest keine Änderungen aus Excel zurück und sendet keine Geräteeinstellungen.

Ab v0.4.0 enthält der Bericht den Wärmeerzeugernamen und den Heizungstyp; die Verbrauchs- und Brennerbeschriftungen passen sich an. Rohdaten, Einheiten und Zählerlogik bleiben erhalten. Die Abbildungen zeigen ältere Gas-Exporte.

## 1. Export starten

1. Im Kopf der Karte das Diagrammsymbol wählen.
2. Zeitraum festlegen (24 h, 7 Tage oder 30 Tage) und **Neue Analyse starten**.
3. Nach Abschluss **Excel exportieren** wählen. Der Export funktioniert in allen drei Analyse-Tabs und benutzt den vorhandenen Bericht; er fragt die Historie nicht erneut ab.
4. Die heruntergeladene `.xlsx`-Datei in Excel öffnen. Die dargestellte Zeitbasis ist UTC, während die Card die Ortszeit verwendet.

Der folgende Leitfaden verwendet einen tatsächlichen 24-Stunden-Export der v0.3.1 vom 28.12.2026 (127.412 Zustandszeilen, 267 Quellen). Das Exportformat ist in v0.3.3 unverändert. Die Tabellenbilder wurden aus der Arbeitsmappe gerendert; die Diagrammbilder sind aus den originalen Excel-Datenreihen nachgezeichnet, keine Screenshots der Microsoft-Excel-Programmoberfläche. Messwerte und Konfiguration sind Beispiele, keine Sollvorgaben.

## 2. Blatt „Anzeige“ – der Analysebericht

![Excel: Kennzahlenübersicht eines echten 24-Stunden-Exports](screenshots/excel/overview.png)

Die Übersicht übernimmt die bereits berechneten Kennzahlen der Karte. Dazu kommen Verlaufsübersichten, die Verteilung der vollständigen Brennerlaufzeiten, Raumabweichungen, Detailstatistiken, Heizkreisparameter, Energiezähler, Quellen und gegebenenfalls das Änderungsprotokoll sowie der aktuell ausgewählte Vergleich. Die Kennzahlen sind exportierte Werte, keine dynamisch neu berechneten Formeln.

## 3. Blatt „Diagramme“ – technische Zeitverläufe

Die Diagramme besitzen bearbeitbare Datenreihen und eine Zeitachse. Die Datenquellen stehen unter den Diagrammen im selben Blatt. Die Anzahl hängt von den tatsächlich verfügbaren Entitäten ab.

### Heizbetrieb und Hydraulik

![Vorlauf und Außentemperatur mit Volumenstrom auf zweiter Achse](screenshots/excel/heating-charts.png)

Das kombinierte Diagramm führt Temperaturen in °C und den Volumenstrom in l/h auf getrennten Achsen. Fehlt ein Rücklaufsensor, wird keine Rücklaufkurve erfunden.

![Brennermodulation und zugeordnete Pumpenanzeige](screenshots/excel/modulation.png)

Modulation und Pumpenanzeige sind getrennte Messreihen. Die Karte nimmt nicht an, dass die zugeordnete Pumpenentität eine Ist-Drehzahl darstellt. Ein zusätzliches Diagramm zeigt den erfassten Brennerzustand.

### Warmwasser

![Speicher-Isttemperatur, Vorlauf und Speicher-Soll](screenshots/excel/hot-water.png)

Die Speicher- und Vorlauftemperatur lassen sich zeitlich vergleichen. Ein eigenes Zustandsdiagramm stellt die zugeordnete Ladeentität dar. Das Diagramm ist keine Messung der einzelnen Speicherschichten oder der tatsächlich gespeicherten Wärme.

### Elektrische Leistung und Energie

![Elektrische Leistungsaufnahme in Watt](screenshots/excel/electrical-power.png)

Die Momentanleistung benötigt einen zugeordneten Leistungssensor. Strom- und Brennstoff-Tageszähler werden getrennt dargestellt. Ein zusätzliches elektrisches Stundenmittel kann aus vollständigen Zählerintervallen berechnet werden; es ist keine gemessene Momentanleistung. Unbekannte Werte und erkannte Zählerlücken werden nicht durch Nullwerte ersetzt.

### Räume

![Wohnzimmer: Ist- und Solltemperatur](screenshots/excel/room-living.png)

![Bad: Ist- und Solltemperatur](screenshots/excel/room-bath.png)

Für die konfigurierten Räume mit verfügbaren historischen Temperaturdaten werden eigene Zeitverläufe ausgegeben. Ein Sollwert wird nur dargestellt, wenn er tatsächlich verfügbar ist. Die gestrichelte Sollkurve ist der aufgezeichnete Raum-Sollwert, nicht die zentrale Normaltemperatur des Wärmeerzeugers. Lüften, Nutzungsänderungen und Fremdwärme bleiben Teil der Messhistorie.

## 4. Blatt „Daten“ – vollständige geladene Historie

![Ausschnitt aus dem Rohdatenblatt mit neutralisierter Beispiel-Entitäts-ID](screenshots/excel/raw-data.png)

Die Kopfzeile ist fixiert und die Spalten sind filterbar. Das Bild zeigt nur einen Ausschnitt; die tatsächliche exportierte Datei enthält sämtliche geladenen Zeilen. Die Beispiel-Entitäts-ID im Bild ist neutralisiert.

| Spalte | Inhalt |
| --- | --- |
| Entität | Home-Assistant-Entitäts-ID |
| Zeit (UTC) / Zeit ISO UTC | Excel-Datum und exakter ISO-Zeitstempel |
| Zustand (Original) | Aufgezeichneter Zustand als Text |
| Zustand numerisch / Einheit | Numerischer Wert, sofern vorhanden |
| Raum Ist / Raum Soll / HVAC-Aktion / Temperatureinheit | Verfügbare, für die Analyse exportierte Klimaattribute |
| Synthetische Lücke | Kennzeichnung ergänzter Lückenmarker |

Die Zustandszeilen werden nicht zu einer lückenlosen Messreihe interpoliert. Die Karte begrenzt die geladene Historie auf die dokumentierten Quellen- und Zeilenlimits. Kurze Ereignisse können in gerasterten Diagrammen fehlen; Rohdaten und Intervallstatistiken bleiben davon unabhängig.

Bei Bedarf das Blatt „Daten“ in einem Tabellenprogramm als CSV speichern. Ein separates CSV-Angebot in der Card ist nicht erforderlich.

## 5. Vorher und nachher vergleichen

Änderungen an der Anlage können im lokalen Änderungsprotokoll dokumentiert werden. Einen Vergleich im Tab „Übersicht“ öffnen, bevor Excel exportiert wird. Die Datei enthält dann auch die zugehörigen Vergleichswerte. Die Gegenüberstellung ist beschreibend; Wetter, Nutzungsverhalten, Warmwasserbereitung und andere Einflussgrößen werden nicht automatisch bereinigt.

**Datenschutz:** Die Excel-Datei kann private Entitätsnamen, Raumwerte und zeitliche Nutzungsprofile enthalten. Vor einer Weitergabe prüfen, welche Daten geteilt werden sollen. Die Dokumentation enthält ausschließlich ausgewählte Bildausschnitte; keine vollständige private Excel-Arbeitsmappe.

[Zur ausführlichen Beschreibung der Kennzahlen und Datenqualität](ANALYSIS.md#kennzahlen-und-grenzen)

Seit v0.5.0 richtet sich die Excel-Sprache nach der Kartensprache; v0.6.0 erweitert die Auswahl auf zehn Sprachen. Englisch: Summary, Charts, Data; Deutsch: Anzeige, Diagramme, Daten; Niederländisch: Samenvatting, Diagrammen, Gegevens. Entitäts-IDs, Originalzustände und numerische Daten sind unverändert.
