# Heating Analysis · v0.4.0

[Zur Startseite](../README.md) · [Bebilderte Einrichtung](GETTING_STARTED.md) · [Konfigurationsreferenz](CONFIGURATION.md) · [Excel-Auswertung](EXCEL.md)

Seit v0.4.0 verwenden die Kennzahlen, Verbrauchsverläufe und Brennertexte den konfigurierten Heizungstyp. Die Messwerte und Sensoreinheiten bleiben unverändert. Die Abbildungen zeigen eine Gas-Konfiguration.

## Ziel

Messen, visualisieren, vergleichen, verstehen. Die Analyse arbeitet unabhängig von Herstellermodellen und bewertet keine individuellen Einstellungen. Sie ändert keine Gerätewerte. Die optionalen manuellen Plus/Minus-Tasten im bestehenden Anlagenschema sind davon unabhängig.

## Bedienung

1. Diagrammsymbol neben dem Kartentitel öffnen.
2. 24 h, 7 Tage oder 30 Tage auswählen und Analyse starten. Die vorhandenen Recorder-Daten werden über die angemeldete HA-Sitzung gelesen; keine externe Übertragung.
3. In `Übersicht` stehen die Kennzahlen, Brennerlaufzeiten, Änderungsprotokoll, Vergleich und Quellen. `Heizung` zeigt die technischen Zeitverläufe, `Räume` die konfigurierten Raum-Ist-/Soll-Diagramme. Detailtabellen lassen sich aufklappen. Der zuletzt gewählte Tab wird lokal gespeichert; der Wechsel löst keine History-Abfrage aus. Beim Öffnen wird eine vorhandene lokale Momentaufnahme ohne Recorder-Abfrage geladen. Der Zeitraum-Wähler betrifft die nächste Analyse; `Neue Analyse starten` liest neue Daten. Während der neuen Analyse sind die alten Kennzahlen und Diagramme ausgeblendet. Die Ladeanzeige zeigt die Zahl abgeschlossener Historienabfragen und die anschließende Auswertungsphase; keine geschätzte Prozentzahl. Tabs, Zeitraumwahl und Excel-Export sind währenddessen nicht verfügbar. Erst nach erfolgreichem Abschluss wird der bisherige Bericht ersetzt; bei Fehler oder Abbruch wird er wieder angezeigt.
4. Optional eigene Änderungen im Änderungsprotokoll mit Datum, Bezeichnung, vorher/nachher und Notiz erfassen. Das Protokoll speichert ausschließlich im Browser; kein Gerätebefehl. Mit Vorher/Nachher wird der Zeitpunkt als Trennpunkt verwendet. Der allgemeine Vergleich nutzt die Mitte des geladenen Zeitraums. Beide Fenster sind gleich lang und auf die verfügbare Historie beschränkt.
5. `Excel exportieren` steht nach Abschluss im gemeinsamen Kopfbereich aller drei Tabs. `Anzeige` enthält die Kennzahlenübersicht, bis zu acht native Excel-Diagramme, Detailtabellen, Quellen, Änderungsprotokoll und ggf. den gerade geöffneten Vorher/Nachher-Vergleich. `Diagramme` enthält zusätzliche native Excel-Zeitverläufe mit sichtbaren Quellen und Datenreihen: Heizbetrieb (zwei Achsen für °C und l/h), Hydraulik, Modulation, Brennerzustand, Warmwasser, Gas-/Strom-Tageszähler, elektrische Leistung sowie individuelle Raum-Ist-/Soll-Diagramme. `Daten` enthält alle geladenen Zustandszeilen mit filterbaren Spalten und fixierter Kopfzeile. Ein separater CSV-Export wird nicht mehr angeboten.

Die letzte erfolgreiche Analyse wird mit Rohdaten und Erstellungszeitpunkt in der browserlokalen IndexedDB gespeichert. Sie gilt für die aktuelle HA-Adresse, den Benutzer und die normalisierte Kartenkonfiguration. Ein Dashboardwechsel oder Browserneustart erfordert keine neue Recorder-Abfrage. Der Vergleich kann nach dem Wiederöffnen erneut gewählt werden; das Änderungsprotokoll bleibt unabhängig lokal gespeichert. Bei gesperrtem Speicher oder Speicherfehler wird ein Hinweis angezeigt; dann ist die Analyse nur für die laufende Instanz verfügbar. Kein Sync zu anderen Browsern, kein Backup auf dem HA-Server; Löschen von Website-Daten entfernt die lokale Momentaufnahme.


## Die drei Tabs

Die folgenden Analyse-Screenshots stammen aus der lokalen Demo mit simulierten HA-Daten. Die realen Anlagen- und Editorbilder stehen in der [Einrichtungsanleitung](GETTING_STARTED.md).

### Übersicht

![Übersicht mit Kennzahlen und Brennerlaufzeitverteilung](screenshots/demo-analysis.png)

Kennzahlen, Vergleichsfenster, Änderungsprotokoll und Datenquellen. Die Detailtabellen sind bei Bedarf aufklappbar.

### Heizung

[Technische Verlaufsdiagramme ansehen](screenshots/demo-analysis-heating.png)

Heizbetrieb, Vor-/Rücklauf, Außentemperatur, Durchfluss, Brenner und Pumpe, Warmwasser sowie Energie und elektrische Leistung (je nach zugeordneten Messgrößen).

### Räume

[Raumdiagramme ansehen](screenshots/demo-analysis-rooms.png)

Ein Ist-/Soll-Diagramm je konfiguriertem Raum mit verfügbaren historischen Werten. Kein Sollwert wird erfunden.

### Während einer neuen Analyse

![Ladeanzeige mit Historienfortschritt (Demo)](screenshots/demo-analysis-loading.png)

Alte Ergebnisse sind während des Abrufs ausgeblendet. Der Fortschritt basiert auf den abgeschlossenen Historienanfragen, nicht auf einer geschätzten Restdauer.

## Interaktive Diagramme (ab v0.2.1)

![Gestrichelte Zeitmarke und Tooltip (Demo)](screenshots/demo-analysis-hover.png)

- Nach der Analyse werden Verläufe direkt in HA angezeigt: Heizbetrieb/Temperaturen, Durchfluss, Modulation und Pumpenanzeige, Brennerzustand, Warmwasser, Energiezähler, zugeordnete elektrische Leistung und individuelle Raumtemperaturen mit verfügbaren Sollwerten. Nur vorhandene, gültige Daten werden dargestellt. Die Detailtabellen lassen sich bei Bedarf aufklappen.
- Mit der Maus über das Diagramm fahren: gestrichelte senkrechte Zeitmarke, Werte und Einheiten der Reihen sowie lokaler Zeitstempel erscheinen. Bei Schrittverläufen gilt der zuletzt bekannte Zustand zum gewählten Zeitpunkt; bei Stichproben der nächstgelegene dargestellte Zeitpunkt. Fehlende Werte bleiben leer. Raum- und Binärdaten nutzen nach Möglichkeit aufgezeichnete Wertwechsel; sehr große Serien werden begrenzt. Kurze Ereignisse oder Lücken zwischen Stichproben können fehlen.
- Tastatur: Diagramm fokussieren, mit Pfeiltasten zwischen Zeitpunkten wechseln, Home/End für Beginn/Ende, Escape blendet den Cursor aus. Auf Touchgeräten kann ein Zeitpunkt angetippt werden.
- Die Diagramme werden aus der gespeicherten Momentaufnahme aufgebaut und nicht bei jeder Live-Aktualisierung neu erzeugt. Keine zusätzlichen Recorder-Abfragen durch Hover oder Anzeige. Keine externe Bibliothek. Der Excel-Export bleibt unverändert.

## Excel-Auswertung

Die [bebilderte Excel-Anleitung](EXCEL.md) zeigt alle drei Arbeitsblätter anhand eines echten Exports. Technische Zeitverläufe und Raumkurven wurden aus den enthaltenen Diagrammreihen gerendert.

![Beispiel: elektrische Leistung aus dem XLSX-Export](screenshots/excel/electrical-power.png)

## Kennzahlen und Grenzen

- Zeitgewichtete Minima/Mittelwerte/Maxima aus bekannten Recorder-Zustandsintervallen; Messzeit wird ausgewiesen. Unbekannte Zustände sind nicht null oder aus. Recorder-Zeitstempel beschreiben die verfügbaren Zustandsänderungen, nicht notwendigerweise eine ununterbrochene physische Messung.
- Brennerstarts zählen beobachtete Aus→An-Wechsel, vollständige Lauf- und Pausenphasen benötigen zwei beobachtete Grenzen. Anfangs- und Endphasen sowie durch unbekannte Zustände unterbrochene Phasen bleiben aus der Verteilung ausgeschlossen. Brennerzeit enthält Warmwasser; die Ladetabelle zeigt bestätigte Ladezustände getrennt. Keine Speicherladung ist nicht gleichbedeutend mit aktivem Heizbetrieb.
- Durchfluss ist unabhängig von Pumpen- oder Rücklaufsensoren auswertbar. Pumpenanzeige bezeichnet die zugeordnete Entität; keine Annahme über Ist- oder Sollwert. Wärmeleistung nur aus gleichzeitigen gültigen Vor-/Rücklauf- und Durchflusswerten, unter Wasser-Annahme. Kein Wirkungsgrad.
- Raum-Ist/Soll gemäß expliziter Zuordnung oder Thermostat (Heizkörper bevorzugt). Lüften, Fremdwärme und bewusst geänderte Thermostatwerte bleiben Teil der Daten; keine Komfortnote.
- Verbrauch: beobachtete positive Tageszählerzunahmen; Resets und ungültige Daten werden nicht überbrückt. Die Werte können unvollständig sein. Keine Witterungsbereinigung oder behauptete Einsparung.
- Vorher/Nachher ist eine deskriptive Gegenüberstellung, kein kausaler Nachweis.
- Die Übersicht im Excel-Blatt `Anzeige` zeigt maximal 241 gleichmäßig verteilte Zustandsstichproben; kürzere Ereignisse können fehlen. Die interaktiven HA-Diagramme und das Excel-Blatt `Diagramme` verwenden für allgemeine Messreihen bis zu 4.321 Stichproben mit 5–10 Minuten Abstand bei 24 h, 7 oder 30 Tagen. Für Raum-Ist/Soll und binäre Zustände werden aufgezeichnete Wertwechsel als Stufen dargestellt, solange höchstens 6.000 relevante Zeitpunkte anfallen; andernfalls wird ebenfalls gerastert. Rohdaten und Statistiken bleiben unverändert.
- Elektrische Momentanleistung nur über die optional explizit zugeordnete Entität `entities.electricity_power` in W, kW oder mW. Ohne diese Entität wird keine Momentanleistung behauptet. Aus dem Strom-Tageszähler in Wh/kWh können zusätzlich beobachtete Stundenmittel in W berechnet werden: Differenz der Zählerstände / 1 h. Nur vollständige Stundenfenster mit konsistenten Einheiten und ohne erkannten Reset oder unbekannten Zustand; abgeleitete Werte sind keine Momentanmessung. Änderungen der Zählerstände können zeitverzögert aufgezeichnet werden.
- Die Diagrammquellen und ihre Werte sind im Blatt `Diagramme` unter den Grafiken sichtbar und in Excel bearbeitbar. Unterschiedliche Einheiten werden auf getrennten Skalen dargestellt. Die Excel-Zeitachsen sind UTC; HA zeigt Ortszeit.
- Eine Excel-Datei enthält die geladene Historie einschließlich gegebenenfalls automatisch erkannter Kontextquellen. Vor einer Weitergabe prüfen, ob enthaltene Entitätsnamen, Raumwerte oder Nutzungsprofile privat bleiben sollen.
- XLSX übernimmt den sichtbaren Analysestand als feste Werte, nicht als neu berechnete Excel-Formeln. Fehlende Zahlen bleiben leer. Zeiten werden in UTC exportiert; im Datenblatt zusätzlich als Excel-Datum und exakter ISO-Zeitstempel. Originalzustand bleibt Text, auch wenn er mit `=` beginnt; eine eigene numerische Spalte erleichtert Auswertungen. Die geladenen Zustände (inklusive der bisher exportierten Klimaattribute) und synthetischen Lückenmarker bleiben erhalten, nicht beliebige Recorder-Metadaten.
- Der Export arbeitet lokal im Browser mit dem bereits geladenen Bericht. ZIP-Kompression wird verwendet, sofern der Browser sie unterstützt; sonst wird eine gültige, aber größere unkomprimierte Datei erzeugt. Große Zeiträume benötigen entsprechend Arbeitsspeicher.
- Die Historie ist auf 300 Entitäten und 350.000 Zeilen begrenzt. Optionaler Kontext darf fehlen, fehlgeschlagene Kernabfragen zeigen einen Fehler. Keine automatische Langzeitaufzeichnung oder HA-Statistikdatenbank in dieser Version.
- Das Protokoll gilt für die aktuelle Anlagenkonfiguration und den HA-Benutzer im selben Browser. Bestätigte Altversuche aus Alpha.32 werden als manuelle Einträge angeboten; alte Storage-Daten bleiben unverändert. Kein Browser-übergreifender Sync.
- Vorhandene YAML-Felder `show_advisor`, `advisor_discovery`, `advisor_extra_entities` bleiben kompatibel.

[Übersicht (synthetische HA-Daten)](screenshots/demo-analysis.png) · [Heizung](screenshots/demo-analysis-heating.png) · [Räume](screenshots/demo-analysis-rooms.png) · [Hellmodus](screenshots/demo-analysis-light.png)
