# Konfigurationsreferenz · v0.7.3

[Zur Startseite](../README.md) · [Bebilderte Schritt-für-Schritt-Anleitung](GETTING_STARTED.md) · [Heating Analysis](ANALYSIS.md)

Diese Seite dokumentiert die technischen Felder und Grenzen. Für die Einrichtung anhand echter HA-Screenshots siehe die bebilderte Anleitung.

## Allgemein

Kartentitel, Name des Wärmeerzeugers, Theme, Animationen und Legende einstellen. Die Legende ist standardmäßig ausgeblendet (`show_legend: false`).
Die Option **Sollwerte über Plus/Minus verändern (optional)** ist standardmäßig aus (`allow_controls: false`).
Die SVG-Anordnung ist standardmäßig automatisch. Optional kann die Strangzuordnung je Heizkreis im Editor geändert werden. Schmale Dashboards oder sehr breite Stränge erlauben horizontales Scrollen, damit die technischen Beschriftungen lesbar bleiben.

## Wärmeerzeuger und Brennstofftyp

Unter **Allgemein** sind Name des Wärmeerzeugers (`boiler_name`) und Heizungstyp (`fuel_type`) unabhängig voneinander einstellbar. Der Name bleibt beim Typwechsel erhalten. Ohne `boiler_name` oder bei `boiler_name: ""` verwendet die Karte automatisch die neutrale, sprachabhängige Bezeichnung „Wärmeerzeuger“ (z. B. „Heat generator“ bei Englisch). Im grafischen Editor erscheint diese als Platzhalter und wird erst bei expliziter Eingabe gespeichert. Im Excel-Export wird der Standard ebenfalls in der aktuellen Sprache ausgegeben. Die fünf Typen betreffen die Darstellung, nicht die Anlagenregelung:

| YAML-Wert | Auswahl | Verbrauch / typische Einheit |
| --- | --- | --- |
| `gas` | Gasheizung (Standard für bestehende Karten) | Gasverbrauch, m³ oder kWh |
| `oil` | Ölheizung | Ölverbrauch, l |
| `pellets` | Pelletheizung | Pelletverbrauch, kg |
| `wood` | Holzheizung | Holzverbrauch, kg |
| `other` | Sonstige Verbrennungsheizung | Brennstoffverbrauch, sensorabhängig |

Die Einheit kommt ausschließlich aus der zugeordneten Entität; keine Umrechnung von Masse, Volumen oder Energie. Der bisherige YAML-Schlüssel `entities.gas_today` bleibt aus Kompatibilitätsgründen für alle Brennstofftypen bestehen und bezeichnet den aufsummierten Tagesverbrauch des ausgewählten Brennstoffs. Auch die technischen Rollen in den Rohdaten behalten ihre bisherigen Namen. Beim Umstellen des Brennstofftyps die Zuordnung des Verbrauchssensors prüfen. Ohne zugeordneten Modulationssensor wird EIN/AUS angezeigt; unbekannte Zustände bleiben unbekannt. Die Auswahl verändert keine HA-Dienste, Hydraulik, Geräteeinstellungen oder Verbrauchswerte.

```yaml
type: custom:ha-heating-topology-card
boiler_name: Buderus Öl
fuel_type: oil
entities:
  gas_today: sensor.oelverbrauch_heute # Beispiel-ID, durch eigene Entität ersetzen
  burner: binary_sensor.oelbrenner # Beispiel-ID
  burner_modulation: ''
```

Bestehende Konfigurationen ohne `fuel_type` bleiben Gas-Konfigurationen. Gespeicherte Gas-Analysen bleiben mit dem bisherigen Cache-Schlüssel kompatibel. Andere Typen erhalten getrennte Analyse-Snapshots; nach einem Typwechsel eine neue Analyse erstellen. Das vorhandene Umschaltmodell für Heizbetrieb und Warmwasser gilt unverändert. Wärmepumpen und abweichende Pufferspeicher-Hydraulik sind nicht Bestandteil dieser Version.

### Schematischer Brennraum (v0.7.0)

Der vorhandene `fuel_type` bestimmt auch den Brennraum unter dem Wärmetauscher. Seit v0.7.1 stehen Brenneranzeige, Brennstoff- und Stromtageswerte links untereinander. Der vergrößerte Wärmetauscher und Brennraum liegen rechts. Die Kesselabmessungen bleiben gleich; zusätzliche Felder oder Entitäten sind nicht erforderlich.

| `fuel_type` | Darstellung |
| --- | --- |
| `gas` | Gasbrenner mit blauen Düsenflammen |
| `oil` | Zerstäuberdüse mit warmem Flammenstrahl |
| `pellets` | Brennerschale mit Pellets |
| `wood` | Holzscheite |
| `other` | Neutrale Feuerung |

Feuer und Glut werden ausschließlich bei einem als EIN gelesenen Zustand von `entities.burner` angezeigt. Bei AUS, fehlender Zuordnung oder unbekanntem Zustand bleiben die Brennerbauteile und das symbolische Brennmaterial ohne Feuer sichtbar; unbekannt bleibt weiterhin unbekannt. Pumpenbetrieb, Durchfluss, Heizfreigabe und Modulationswert sind keine Ersatzsignale für den Brennerstatus. `entities.burner_modulation` liefert weiterhin den unveränderten Sensorwert und beeinflusst die Flammengröße nicht.

Flammenfarbe, Glut und dargestelltes Material sind schematisch. Sie belegen weder Flammenqualität noch Temperatur oder tatsächlichen Brennstofffüllstand. Die vorhandenen Animationseinstellungen gelten weiterhin; alle zehn Sprachen bleiben verfügbar.

## Heating Analysis (optional)

Im Abschnitt Allgemein stehen `Heating Analysis anzeigen`, die automatische Erkennung und optionale weitere Entitäts-IDs zur Verfügung. Beim Öffnen der Karte wird keine Analysehistorie geladen. Erst nach Klick auf das Diagrammsymbol und Analyse starten werden die History-Daten über die angemeldete HA-Sitzung gelesen.

| YAML-Feld (kompatibel mit Alpha.32) | Standard | Zweck |
| --- | --- | --- |
| `show_advisor` | `true` | Analysesymbol anzeigen, abschaltbar |
| `advisor_discovery` | `true` | Zusätzliche relevante Entitäten anhand von Namen und Geräteklassen erkennen |
| `advisor_extra_entities` | leer | Weitere Entitäts-IDs (kommagetrennter Text oder YAML-Liste) |

Die Zusatzentitäten sind Kontextquellen für Inventar und Excel-Export; die Software weist ihnen keine unbekannten Messrollen zu. Die Auswertung nutzt die expliziten Signalzuordnungen. Fehlende Sensoren sind kein Grund, vorhandene Durchfluss- oder Temperaturdaten zu verwerfen. [Heating Analysis](ANALYSIS.md) beschreibt Kennzahlen und Grenzen.

## Hintergrund und Rahmen

Im Editor den Abschnitt **Hintergrund und Rahmen** öffnen. Standardmäßig ist der Kartenhintergrund transparent (`background_opacity: 0`) und ein 1-px-Rahmen sichtbar. Die Deckkraft der Außenkarte gilt ausschließlich für deren Hintergrund. Raumflächen, Heizkreisflächen und Einstellpanels sind separat einstellbar und standardmäßig transparent; ihre Konturen bleiben sichtbar. Physische Komponenten und Prozessfarben bleiben unverändert.

| YAML-Feld | Standard | Werte |
| --- | --- | --- |
| `background_color` | leer (automatisch) | Hex-Farbe, z. B. `#111315` |
| `background_opacity` | 0 | 0–100 % |
| `circuit_background_color` | leer (automatisch) | Hex-Farbe |
| `circuit_background_opacity` | 0 | 0–100 % |
| `room_background_color` | leer (automatisch) | Hex-Farbe |
| `room_background_opacity` | 0 | 0–100 % |
| `settings_background_color` | leer (automatisch) | Hex-Farbe |
| `settings_background_opacity` | 0 | 0–100 % |
| `border_color` | leer (automatisch) | Hex-Farbe |
| `border_opacity` | 40 | 0–100 % |
| `border_width` | 1 | 0–8 px (0 = aus) |
| `border_radius` | 14 | 0–50 px |
| `show_shadow` | false | true / false |
| `shadow_color` | leer (schwarz) | Hex-Farbe |
| `shadow_opacity` | 30 | 0–100 % |
| `shadow_blur` | 6 | 0–40 px |
| `shadow_spread` | 0 | −10–20 px |
| `shadow_x`, `shadow_y` | 0 | −20–20 px |

Leere Farben übernehmen die Hell-/Dunkel-Standardwerte. Farbwähler und Hex-Feld ändern dieselbe Einstellung. **Standard-Kartenstil wiederherstellen** setzt ausschließlich diese Darstellungsparameter zurück. Die Strangzuordnung, Entitäten und Sollwerte bleiben erhalten.

## Wärmeerzeuger, Hydraulik und Energie

| Feld | Passende Entität | Verwendung |
| --- | --- | --- |
| Raumheizung freigegeben | Climate, Binary Sensor, Switch, Sensor | Separate Statusanzeige im Wärmeerzeuger, unabhängig von Brenner, Pumpe und Durchfluss |
| Brenner Ein/Aus | Binary Sensor, Switch, Sensor | Flammensymbol und Zustand |
| Brennermodulation (optional) | Sensor (%) | Prozentwert unter dem Brennersymbol, sonst EIN/AUS |
| Pumpe Ein/Aus | Binary Sensor, Switch, Sensor | Pumpensymbol und Rotation |
| Pumpenmodulation | Sensor (%) | Zugeordneter Prozentwert, visuelle Rotationsgeschwindigkeit; keine automatische Soll/Ist-Unterscheidung |
| Volumenstrom | Sensor | Messwert und Flussanimation |
| Vorlauftemperatur | Sensor | Temperatur der gemeinsamen Vorlaufleitung |
| Rücklauftemperatur | Sensor, optional | Temperatur der Rücklaufleitung |
| Anlagendruck | Sensor | Druckmesswert |
| Außentemperatur | Sensor | Kartenkopf |
| Brennstoffverbrauch heute (Bezeichnung je Typ) | Sensor | Tageswert mit Originaleinheit im Wärmeerzeuger |
| Stromverbrauch heute | Sensor | Tageswert mit Einheit im Wärmeerzeuger |
| Elektrische Leistung der Anlage (optional) | Sensor (W/kW) | Momentane Leistung für die Betriebsanalyse; nicht mit dem Tagesverbrauch verwechseln |

Die vier hydraulischen Messstellen sind an den gemeinsamen Vor- und Rücklauf angeheftet. Vor- und Rücklauftemperatur nutzen Thermometersymbole mit Anschlussstrich, der Druck einen diagonalen Pfeil im Kreis und der Volumenstrom zwei Halbbögen im Kreis direkt auf der Leitung. Die Symbole folgen der gewünschten schematischen Darstellung, nicht einer zertifizierten Normzeichnung. Der Volumenstrom zeigt bis zu drei Nachkommastellen in der originalen Einheit (z. B. 0,66 m³/h). Die Rücklaufmessstelle steht rechts oberhalb der gemeinsamen Rücklaufleitung: Thermometer, Bezeichnung und blauer Messwert in einer Zeile. Eine fehlende Rücklauftemperatur bleibt als Gedankenstrich sichtbar. Brenner- und Pumpenmodulation werden mit genau einer Nachkommastelle angezeigt.

Die Einheit kommt aus `unit_of_measurement`. Fehlt sie, wird für Temperatur
HA-Temperatureinheit (sonst °C), Volumenstrom l/h, Druck bar und Modulation %
angenommen. Für die Energieanzeige wird ohne Einheit keine Einheit erfunden.
Unterstützte Durchflusseinheiten: l/h, l/min, l/s, m³/h, m³/min, m³/s, ml/s.
Unbekannte Einheiten deaktivieren die Flussanimation. Standard-Rauschschwelle:
5 l/h; die Animationsgeschwindigkeit ist symbolisch, keine gemessene Strömungsgeschwindigkeit.

Binärzustände werden aus dem tatsächlichen HA-Zustand (z. B. `on`/`off`) gelesen.
Abweichende EIN-/AUS-Werte können im Editor eingetragen werden. Unbekannte oder
nicht verfügbare Zustände werden niemals automatisch zu AUS umgedeutet.

### Vortagsvergleich der Tagesverbräuche

Im Editor unter **Allgemein → Brennstoff/Strom: Vergleich zum Vortag anzeigen** (Brennstoffbezeichnung abhängig vom Typ) (`show_energy_comparison: true`, Standard) ist die Zusatzanzeige ein- und ausschaltbar. Es werden ausschließlich die vorhandenen `entities.gas_today` und `entities.electricity_today` verwendet. Die Sensoren müssen den aktuellen Tagesverbrauch liefern (seit lokalem Mitternacht zurückgesetzt) und im HA-Recorder aufgezeichnet werden. Kumulative Gesamtzähler sind ungeeignet.

Die Card vergleicht den heutigen aktuellen Wert mit dem letzten aufgezeichneten Zustand zur gleichen lokalen Minute des Vortags. Der Referenzwert stammt aus dem HA-Verlauf, nicht aus dem gestrigen Gesamtverbrauch. Rot kennzeichnet Mehrverbrauch, Grün Minderverbrauch und Grau Gleichstand bzw. fehlende Daten. Die Differenz wird bei Brennstoffverbrauch (m³) mit bis zu zwei, bei Strom (kWh) mit bis zu drei und der Prozentwert mit bis zu einer Nachkommastelle angezeigt. Prozent wird aus der ungerundeten Differenz berechnet. Nur wenn beide gerundeten Werte null sind, ist der Vergleich neutral. Absoluter Wert und Prozent werden angezeigt; bei einem Vortagswert von null ist die Prozentangabe nicht definiert (`— %`). Einheiten werden übernommen und müssen übereinstimmen. Der Tooltip nennt Referenzzeit und Vortagswert. Kein Hochrechnen oder Interpolieren.

Die HA-Zeitzone (Browser-Zeitzone nur als Fallback) bestimmt die Tagesgrenzen. Bei doppelten Stunden der Zeitumstellung gilt die erste, bei fehlenden lokalen Uhrzeiten wird kein Vergleich erzeugt. Ohne gültigen heutigen und gestrigen aufgezeichneten Zustand, bei nicht verfügbarem Recorder oder inkompatiblen Einheiten zeigt die betreffende Vergleichszeile `Vortag: —`. Ein alter Tageswert vor Mitternacht wird nicht als heutiger Verbrauch verwendet. Selten aktualisierte Sensoren begrenzen die Aussagekraft des Vergleichs. Der Vergleich ist nicht wetterbereinigt.

Beide Sensorverläufe werden in einer lesenden HA-Anfrage geladen und pro Karteninstanz zwischengespeichert. Der Vergleich aktualisiert sich lokal minütlich sowie bei HA-Zustandsupdates. Vollständige Historien werden stündlich, Fehler oder leere Verläufe frühestens nach fünf Minuten neu angefragt; Konfigurations- und Tageswechsel invalidieren den Cache. Im Karteneditor wird keine Historie angefordert. Keine zusätzlichen Sensoren oder externen Dienste nötig.

## Warmwasserbereitung

Den Speicher einschalten, Namen festlegen und die Entität für die tatsächliche
Speicherladung zuordnen (z. B. Einmalige Ladung). Optional Speicher-Ist- und
Solltemperatur wählen. Bei WW-Ladung wird nur der modellierte Speicherpfad
hervorgehoben. Die Leitung animiert ausschließlich bei gemessenem Durchfluss.
Ist das Ladebit unbekannt, wird kein Zielpfad angenommen. Die Wendel stellt nur die Primärseite dar: Heizwasser tritt nach der Vorgabe für diese Anlage unten ein und oben aus. Rot und Blau kennzeichnen Vor- und Rücklauf; die Wendel nutzt seit v0.3.3 einen weichen Blau-Hellblau-Neutral-Orange-Rot-Verlauf in der jeweiligen Flussrichtung. Das ist keine gemessene Temperatur entlang der Wendel und keine Rekonstruktion der Speicherschichtung. Das Trinkwasser ist hydraulisch davon getrennt; Trinkwasseranschlüsse werden nicht dargestellt. Das Dreiwegeventil zeigt den aus dem Ladebit abgeleiteten Pfad, keine gemessene Ventilstellung.

## Heizkreise und Räume

Ein Heizkreis enthält beliebig konfigurierbare Räume innerhalb der Beta-Grenzen
(8 Kreise, je 24 Räume, je 6 Heizflächen). Über `+ Heizkreis hinzufügen`,
`+ Raum hinzufügen`, `+ Heizkörper` und `+ Fußbodenheizung` werden Elemente angelegt.
Entfernen betrifft nur die Kartenkonfiguration, nicht HA-Entitäten. Die Strangzuordnung unterstützt parallele Vor-/Rücklaufverteiler, aber keine frei gezeichneten Rohre, seriellen Verschaltungen, Mischer- oder Pufferspeicherlogik.

### Strangzuordnung und Reihenfolge

Unter **Heizkreise und Räume → Heizkreis → Strangzuordnung und Reihenfolge** stehen die Modi Automatisch (bisherige Reihenfolge, je drei Räume) oder 1, 2 bzw. 3 Stränge zur Verfügung. Beim ersten Wechsel zu drei Strängen bleibt bei sechs Räumen die bisherige Aufteilung 3+3+0 erhalten. Der dritte Strang ist eine freie Ablagefläche, bis ihm Räume oder Heizflächen zugeordnet werden. In den manuellen Modi kann jeder Strang direkt im Namensfeld umbenannt werden (z. B. Erdgeschoss, Obergeschoss). Ein leeres Feld verwendet wieder Strang 1/2/3. Die Namen erscheinen auch in den Zielauswahlfeldern und bleiben bei vorübergehend reduzierter Stranganzahl gespeichert.

- Raumgriff ziehen: den kompletten Raum einschließlich aller Heizflächen in den Zielstrang verschieben. Auf einer Raumkachel ablegen fügt davor ein; am Strangende wird angehängt. Eine eventuell getrennte Heizfläche wird dabei mit dem Raum wieder zusammengeführt.
- Heizflächengriff ziehen: nur diese Heizfläche einem anderen Strang zuordnen. Der Raumkopf erscheint bei getrennten Heizflächen in beiden Strängen und zeigt dieselben aus allen Raum-Entitäten abgeleiteten Ist-/Sollwerte. Jede Heizfläche erscheint genau einmal.
- Alternativ die Auswahlfelder und Auf-/Ab-Pfeile nutzen (auch ohne Maus). Pfeile verändern die Reihenfolge der Raumgruppen und lassen die Strangzuordnungen der Heizflächen unverändert.
- Die Zuordnung gilt innerhalb des jeweiligen Heizkreises. Die Karte ändert keine physischen Ventile und ruft dabei keine HA-Dienste auf. Die Vorschau folgt der Konfiguration, dauerhaft gespeichert wird über den normalen HA-Kartendialog.
- Unbenutzte Stränge werden nicht im Anlagenbild gezeichnet. Reduzieren der Anzahl verschiebt entfallende Zuordnungen in den letzten verbleibenden Strang. In dichter belegten Strängen werden die Raumgruppen seit Alpha.29 anhand der Anzahl ihrer zugeordneten Heizflächen dimensioniert. Vier Räume mit zwei Doppel- und zwei Einzelheizflächen passen in die Standardbreite. Ist- und Solltemperaturen stehen in schmalen Raumgruppen bei Bedarf untereinander. Normale Dreier-Reihen bleiben unverändert. Nur wenn die Summe der Mindestbreiten oder eine schmale Dashboard-Spalte es erfordert, ist weiterhin horizontales Scrollen möglich. Der Automatikmodus gruppiert weiterhin je drei Räume; für vier Räume auf derselben Ebene den manuellen Strangmodus verwenden.

Optionale YAML-Felder: `strand_count: 3` (alternativ `auto`, `1`, `2`), `strand_names: [Erdgeschoss, Obergeschoss, Dachgeschoss]` am Heizkreis, `strand: 1` am Raum und `strand: 2` an einer einzelnen Heizfläche. `strand: null` an einer Heizfläche bedeutet, dass sie dem Raum folgt. Im Modus `auto` werden diese manuellen Zuordnungen nicht verwendet. Das Modell stellt parallele Stränge dar, keine gemessenen Teilvolumenströme.


Pro Kreis sind eigene Pumpe, Volumenstrom, Vorlauf und Rücklauf optional. Ohne
Kreismessung wird keine Verteilung des Gesamtvolumenstroms auf mehrere Kreise
oder Heizflächen behauptet. Bei einem einzigen Heizkreis ohne separat konfigurierte Durchflussentität wird der gemessene Gesamtvolumenstrom auch als Grundlage für die schematische Animation der Verteilerleitungen verwendet. Eine explizit konfigurierte, aber fehlende oder auf null stehende Kreismessung wird nicht durch den Gesamtfluss ersetzt. Bei mehreren Kreisen benötigen die Verteiler jeweils eigene Durchflusswerte. Die Animation gibt keine gemessenen Teilströme in einzelnen Reihen oder Heizflächen wieder.

Ein Heizkörper wird an eine `climate`-Entität gebunden. `current_temperature`,
`temperature` und – sofern vorhanden – `hvac_action` werden ausgewertet.
Ohne verfügbare Heizanforderung kann im Heizmodus die Soll-Ist-Abweichung ab
0,3 K (0,54 °F) als geschätzter Bedarf verwendet werden.

Für die Fußbodenheizung kann im Feld **Fußbodenheizung: Climate oder Schaltausgang**
ein Climate-Thermostat oder die bisherige Schaltentität hinterlegt werden. Eine
zusätzliche Schaltentität (`switch_entity`, z. B. Shelly) ist optional. Ist deren
Zustand bekannt, hat er Vorrang bei der Zustandsanzeige; bei unbekanntem Zustand
wird auf die Climate-Information zurückgegriffen. Bestehende reine
Shelly-Konfigurationen funktionieren unverändert.

Der Raumkopf zeigt nur noch einen Ist- und Sollwert. Für beide Messgrößen wird
unabhängig der erste gültige Wert eines Heizkörperthermostats bevorzugt. Fehlt
er, wird ein gültiger Wert der Fußbodenheizung verwendet. Explizit konfigurierte
Raumtemperatur- und Sollwertentitäten behalten ihren Vorrang.

| Anzeige | Bedeutung |
| --- | --- |
| EIN | Heizanforderung (gegebenenfalls geschätzt) oder aktiver Schaltausgang |
| AUS | Keine Heizanforderung oder inaktiver Schaltausgang |
| — | Zustand unbekannt |

Die rechteckigen Antriebe aktiver Heizflächen werden grün gefüllt, inaktive und unbekannte bleiben neutral. Das Ventilsymbol zeigt eine daraus abgeleitete Auf-/Zu-Funktion, **keine gemessene
Ventilstellung**. Die Heizflächen selbst bleiben bei lokaler Heizanforderung farbig, auch wenn die Anlagenkommunikation ausfällt oder die Anlage gerade keinen Durchfluss meldet. Die Symbolfarbe ist keine gemessene Heizflächentemperatur. Gelbe Fragezeichen kennzeichnen unbekannte Heizflächenzustände. Die farbigen Vor- und Rücklaufanschlüsse und ihre Animation
sind nur dann aktiv, wenn zugleich eine Heizanforderung und gemessener
Heizkreisfluss vorliegen. Bei Speicherladung, fehlendem Kreisfluss oder
unbekanntem Heizflächenzustand bleiben die Zweige grau und statisch. Die
Geschwindigkeit der Teilzweiganimation ist fest und behauptet keinen
individuellen Volumenstrom. Der Symbol-Tooltip und die optionale Legende
kennzeichnen die Ableitung.

Fehlen konfigurierte Anlagendaten (HA-Zustand `unknown`, `unavailable` oder Entität nicht vorhanden), meldet der Vitodens-Block fehlende bzw. unvollständige Anlagendaten. Nicht konfigurierte optionale Messungen lösen keinen Hinweis aus. Gültige Raumwerte und Heizanforderungen werden weiterhin dargestellt. Die Karte erkennt weder die Ursache des Datenausfalls noch eine Kommunikationsstörung bei scheinbar weiterhin gültigen HA-Zuständen. Sobald HA wieder gültige Werte liefert, aktualisiert sich die Anzeige automatisch.

![Simulierter Ausfall der Anlagendaten](screenshots/demo-outage.png)

![Editor mit simulierten Entitäten](screenshots/demo-editor.png)

## YAML

Zum Start genügt:

```yaml
type: custom:ha-heating-topology-card
```

Die [ausführliche Startkonfiguration](../examples/anlage.yaml) zeigt alle
Entitätsfelder und die Hierarchie `circuits → rooms → emitters`. Die IDs bitte
auf die eigenen HA-Entitäten setzen. Die grafische Konfiguration benötigt kein YAML.

## Sollwerte und optionale Bedienung

Die Statusanzeige der Raumheizung im Wärmeerzeuger (`entities.heating_enabled`) zeigt ausschließlich
an, ob die zugeordnete Entität die Raumheizung als freigegeben meldet. Bei einer
Climate-Entität bedeutet `heat` oder `heat_cool` Heizfreigabe, `off`, `cool`,
`dry` und `fan_only` keine Raumheizungsfreigabe. Bei ViCare wird `auto` mit dem Attribut `active_vicare_mode` ausgewertet: `heating` bedeutet EIN, `standby` AUS. `auto` ohne eindeutiges Attribut oder ausdrücklich hinterlegte Zustandszuordnung bleibt unbekannt. Eigene EIN-/AUS-Zuordnungen haben Vorrang. Die aktuelle `hvac_action` (z. B.
`idle`) ändert diese Freigabe nicht. Eigene EIN-/AUS-Zuordnungen werden weiterhin
berücksichtigt. Die Statusanzeige schaltet die Heizung nicht und beeinflusst die
Flussanimationen nicht. Die Animation kann wie bisher global ausgeschaltet werden.

Die Raum-Solltemperatur, Verschiebung und Neigung des ersten Heizkreises liegen
als kompaktes Bedienpanel zwischen Wärmeerzeuger und Speicher. Weitere Heizkreise
haben jeweils ihr eigenes Bedienpanel im Kreisbereich. Der höhere Speicher bietet
getrennte Flächen für Isttemperatur, Warmwasser-Sollwert und Wärmetauscher.

| Einstellung | Konfigurationsschlüssel | Geeignete Entitäten |
| --- | --- | --- |
| Heizkreis-Raum-Solltemperatur | `circuits[].room_target_entity` | `number`, `input_number`, `sensor`, `climate` |
| Heizkennlinienniveau | `circuits[].level_entity` | `number`, `input_number`, `sensor` |
| Heizkennlinienneigung | `circuits[].slope_entity` | `number`, `input_number`, `sensor` |
| Warmwasser-Solltemperatur | `entities.storage_target` | `number`, `input_number`, `sensor`, `water_heater` |

Die Heizkreiswerte sind von den Raumthermostat-Sollwerten unabhängig. Sie werden
nicht automatisch auf Heizkörper oder Fußbodenheizungen übertragen. Nicht
zugeordnete Kreisparameter beanspruchen keinen Platz. Bei Sensoren bleibt die
Anzeige immer lesend.

Erst wenn die Option `allow_controls: true` gesetzt ist, erscheinen Plus/Minus
bei beschreibbaren Entitäten mit gültigen Grenzen, Schrittweite und einem in HA
verfügbaren Dienst. Für `number` und `input_number` wird `set_value` verwendet;
für einen einzelnen Raum-Sollwert einer Climate-Entität bzw. Speicher-Sollwert
einer Water-Heater-Entität `set_temperature`, wenn diese Funktion und die
Temperaturgrenzen und Schrittweite explizit unterstützt werden. Bei fehlender
Schrittweite (z. B. manchen Water-Heater-Entitäten), ungültigen Werten oder
fehlenden Diensten bleibt die Einstellung lesend. Betriebsmodi und
Doppelsollwerte werden nicht verändert. HA prüft die Benutzerberechtigungen.

Ein Klick sendet genau einen Schritt an die ausdrücklich zugeordnete Entität.
Grenzen kommen aus den HA-Attributen, nicht aus angenommenen Heizungswerten.
Während auf die Rückmeldung gewartet wird, bleibt der letzte bestätigte Wert
mit Auslassungszeichen sichtbar; weitere Änderungen derselben Entität sind
vorübergehend blockiert. Bei Ablehnung oder fehlender Rückmeldung nach 60 s
wird ein Ausrufezeichen angezeigt; der Tooltip erklärt den Fehler. Es erfolgen
keine automatischen Wiederholungen und keine optimistischen Sollwertänderungen.
Die Option verändert keine HA-Berechtigungen; die normalen HA-Entitätsdetails
bleiben zugänglich.

![Simuliertes Anlagenbild mit Heizkreisparametern und Speicher-Sollwert](screenshots/demo-controls.png)

## Grenzen

Die Card betreibt keine eigene serverseitige Langzeitaufzeichnung. Die letzte erfolgreich geladene Analyse wird browserlokal gespeichert (siehe [Heating Analysis](ANALYSIS.md)). Ohne Bedienfreigabe sendet sie keine HA-Steuerbefehle. Klicks auf Messwerte öffnen die normalen HA-Entitätsdetails,
die je nach Entität eigene Bedienelemente enthalten können. Die Verschaltung ist ein vereinfachtes Schema
für eine Anlage mit Heizkreis-/Speicherumschaltung, keine elektrische oder
hydraulische Installationsanleitung. Druckwarnschwellen und freie Platzierung sind nicht implementiert.
Die Betriebsanalyse wird lokal ausgeführt. Die Einreichung in den offiziellen HACS-Katalog ist erfolgt (PR #17501); die Freigabe ist hier noch nicht bestätigt. Die Installation über ein benutzerdefiniertes HACS-Repository ist separat im README beschrieben.

### Heizflächen ohne elektronische Überwachung (Alpha.16)

Eine konfigurierte Heizfläche darf eine leere `entity` besitzen (z. B. ein Heizkörper mit manuellem Ventil). Sie bleibt in der hydraulischen Darstellung neutral sichtbar, einschließlich Vor- und Rücklauf, jedoch ohne elektrischen Antrieb, Fragezeichen, behauptete Ventilstellung oder Entitätsdialog. Eine vorhandene Raumtemperatur bleibt sichtbar; ohne Sollwertzuordnung wird kein Sollwert ergänzt. Erst eine zugeordnete, nicht verfügbare Entität gilt als unbekannter Zustand.

### Elektrische Leistung (v0.2.0)

Im Karteneditor bei den Hauptentitäten kann **Elektrische Leistung der Anlage (W/kW, optional)** (`entities.electricity_power`) zugeordnet werden. Die Recorder-Historie dieser Entität liefert einen gemessenen Leistungsverlauf im HA-Tab `Heizung` und im Excel-Blatt `Diagramme`; W, kW und mW werden in W vereinheitlicht. Nicht zugeordnete Kontextsensoren werden nicht automatisch als Leistung der Heizung interpretiert. Der Tagesverbrauch `entities.electricity_today` bleibt eine separate Größe. Nach Änderung der Zuordnung ist eine neue Analyse erforderlich.

## Sprache (v0.6.0)

`language: auto` (Standard), `de`, `en`, `nl`, `fr`, `es`, `it`, `pt`, `pl`, `cs` oder `tr`. Die automatische Auswahl verwendet die unterstützte HA-Basissprache, bei anderen Englisch, ohne HA-Sprachangabe Deutsch. Die Sprache ist nur eine Darstellungseinstellung und ändert weder Namen noch Entitätszuordnung, Messwerte, Zählerlogik oder Analyse-Cache-Identität.
