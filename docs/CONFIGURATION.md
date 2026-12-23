# Grafische Konfiguration

## Allgemein

Kartentitel, Name des Wärmeerzeugers, Theme, Animationen und Legende einstellen. Die Legende ist standardmäßig ausgeblendet (`show_legend: false`).
Die SVG-Anordnung ist automatisch. Schmale Dashboards erlauben horizontales
Scrollen, damit die technischen Beschriftungen lesbar bleiben.

## Wärmeerzeuger, Hydraulik und Energie

| Feld | Passende Entität | Verwendung |
| --- | --- | --- |
| Brenner Ein/Aus | Binary Sensor, Switch, Sensor | Flammensymbol und Zustand |
| Brennermodulation | Sensor (%) | Messwert und Balken |
| Pumpe Ein/Aus | Binary Sensor, Switch, Sensor | Pumpensymbol und Rotation |
| Pumpenmodulation | Sensor (%) | Messwert, visuelle Rotationsgeschwindigkeit |
| Volumenstrom | Sensor | Messwert und Flussanimation |
| Vorlauftemperatur | Sensor | Temperatur der gemeinsamen Vorlaufleitung |
| Rücklauftemperatur | Sensor, optional | Temperatur der Rücklaufleitung |
| Anlagendruck | Sensor | Druckmesswert |
| Außentemperatur | Sensor | Kartenkopf |
| Gasverbrauch heute | Sensor | Tageswert mit Einheit im Wärmeerzeuger |
| Stromverbrauch heute | Sensor | Tageswert mit Einheit im Wärmeerzeuger |

Die vier hydraulischen Messstellen sind an den gemeinsamen Vor- und Rücklauf angeheftet. Der Volumenstrom zeigt bis zu drei Nachkommastellen in der originalen Einheit (z. B. 0,66 m³/h). Eine fehlende Rücklauftemperatur bleibt als Gedankenstrich sichtbar.

Die Einheit kommt aus `unit_of_measurement`. Fehlt sie, wird für Temperatur
HA-Temperatureinheit (sonst °C), Volumenstrom l/h, Druck bar und Modulation %
angenommen. Für die Energieanzeige wird ohne Einheit keine Einheit erfunden.
Unterstützte Durchflusseinheiten: l/h, l/min, l/s, m³/h, m³/min, m³/s, ml/s.
Unbekannte Einheiten deaktivieren die Flussanimation. Standard-Rauschschwelle:
5 l/h; die Animationsgeschwindigkeit ist symbolisch, keine gemessene Strömungsgeschwindigkeit.

Binärzustände werden aus dem tatsächlichen HA-Zustand (z. B. `on`/`off`) gelesen.
Abweichende EIN-/AUS-Werte können im Editor eingetragen werden. Unbekannte oder
nicht verfügbare Zustände werden niemals automatisch zu AUS umgedeutet.

## Warmwasserbereitung

Den Speicher einschalten, Namen festlegen und die Entität für die tatsächliche
Speicherladung zuordnen (z. B. Einmalige Ladung). Optional Speicher-Ist- und
Solltemperatur wählen. Bei WW-Ladung wird nur der modellierte Speicherpfad
hervorgehoben. Die Leitung animiert ausschließlich bei gemessenem Durchfluss.
Ist das Ladebit unbekannt, wird kein Zielpfad angenommen. Die Wendel stellt nur die Primärseite dar: Heizwasser tritt nach der Vorgabe für diese Anlage unten ein und oben aus. Rot und Blau kennzeichnen Vor- und Rücklauf, nicht die gemessene Temperatur entlang der Wendel. Das Trinkwasser ist hydraulisch davon getrennt; Trinkwasseranschlüsse werden nicht dargestellt. Das Dreiwegeventil zeigt den aus dem Ladebit abgeleiteten Pfad, keine gemessene Ventilstellung.

## Heizkreise und Räume

Ein Heizkreis enthält beliebig konfigurierbare Räume innerhalb der Alpha-Grenzen
(8 Kreise, je 24 Räume, je 6 Heizflächen). Über `+ Heizkreis hinzufügen`,
`+ Raum hinzufügen`, `+ Heizkörper` und `+ Fußbodenheizung` werden Elemente angelegt.
Entfernen betrifft nur die Kartenkonfiguration, nicht HA-Entitäten. Es gibt noch
keine freie Platzierung und keine Mischer- oder Pufferspeicherlogik.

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
Zustand bekannt, hat er Vorrang bei der EIN/AUS-Anzeige; bei unbekanntem Zustand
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

Das Ventilsymbol zeigt eine daraus abgeleitete Auf-/Zu-Funktion, **keine gemessene
Ventilstellung**. Die farbigen Vor- und Rücklaufanschlüsse und ihre Animation
sind nur dann aktiv, wenn zugleich eine Heizanforderung und gemessener
Heizkreisfluss vorliegen. Bei Speicherladung, fehlendem Kreisfluss oder
unbekanntem Heizflächenzustand bleiben die Zweige grau und statisch. Die
Geschwindigkeit der Teilzweiganimation ist fest und behauptet keinen
individuellen Volumenstrom. Der Symbol-Tooltip und die optionale Legende
kennzeichnen die Ableitung.

![Editor mit simulierten Entitäten](screenshots/demo-editor.png)

## YAML

Zum Start genügt:

```yaml
type: custom:ha-heating-topology-card
```

Die [ausführliche Startkonfiguration](../examples/anlage.yaml) zeigt alle
Entitätsfelder und die Hierarchie `circuits → rooms → emitters`. Die IDs bitte
auf die eigenen HA-Entitäten setzen. Die grafische Konfiguration benötigt kein YAML.

## Grenzen

Die Card sendet keine HA-Steuerbefehle und speichert keine Historie. Ein Klick
öffnet nur das normale HA-Entitätsdialogfenster, das je nach Entität eigene
Bedienelemente enthalten kann. Die Verschaltung ist ein vereinfachtes Schema
für eine Anlage mit Heizkreis-/Speicherumschaltung, keine elektrische oder
hydraulische Installationsanleitung. Druckwarnschwellen, freie Platzierung,
Verlaufsanalysen und eine mögliche HACS-Aufnahme sind nicht Teil dieser Alpha.
