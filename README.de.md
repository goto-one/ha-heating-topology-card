# Heating Topology Card

**Home Assistant · v0.7.3 (Beta) · 10 Sprachen · MIT · offizieller HACS-Katalog**

[English README](README.md) · [MIT-Lizenz](LICENSE)

Ein hydraulisches Anlagenbild und eine grafische Betriebsanalyse für wasserführende Verbrennungsheizungen. Wärmeerzeuger, Warmwasserspeicher, Heizkreise, Heizkörper und Fußbodenheizungen werden mit den vorhandenen Home-Assistant-Entitäten verbunden. Die Karte zeigt, was die Anlage macht – sie gibt keine automatischen Einstellempfehlungen.

| Dunkles Theme | Helles Theme |
| :---: | :---: |
| ![Anlagenschema im Dark Mode](docs/screenshots/live-v0.3.3/topology-dark.png) | ![Anlagenschema im Light Mode](docs/screenshots/live-v0.3.3/topology-light.png) |

*Echte Home-Assistant-Ansichten der v0.3.3: ein Heizkreis, zwei Stränge, acht Räume und zehn Heizflächen. Die Konfiguration ist ein Beispiel, keine Voraussetzung für die Nutzung.*

[Installation](#installation) · [Bebilderte Einrichtung](docs/GETTING_STARTED.md) · [Betriebsanalyse](docs/ANALYSIS.md) · [Excel-Auswertung](docs/EXCEL.md) · [Konfigurationsreferenz](docs/CONFIGURATION.md) · [Änderungen](CHANGELOG.md)

## Brennstofftypen

Der Gerätename und der Heizungstyp sind unabhängig konfigurierbar. Gas, Öl, Pellets, Holz und sonstige Verbrennungsheizungen verwenden dieselben Messstellen und das gleiche hydraulische Modell.

Der vorhandene `fuel_type` wählt automatisch einen passenden Brennraum unter dem Wärmetauscher: blaue Düsenflammen bei Gas, eine Zerstäuberdüse mit warmem Flammenstrahl bei Öl, eine Brennerschale mit Pellets, Holzscheite oder eine neutrale Feuerung bei `other`. Die äußeren Kesselabmessungen bleiben erhalten. Zusätzliche Konfiguration ist nicht nötig.

In v0.7.1 stehen Brenneranzeige sowie die Tageswerte für Brennstoff und Strom untereinander links. Das dekorative Brennstoffschild entfällt. Dadurch haben Wärmetauscher und Brennraum rechts mehr Platz. Unabhängig bewegte Flammenebenen sorgen für eine lebendigere Darstellung; Brennermaterial und Gehäuse bleiben ruhig. Der Animationsschalter und die Systemeinstellung für reduzierte Bewegung werden weiterhin berücksichtigt.

v0.7.2 führt den blauen Rücklauf auf derselben Höhe direkt in die unterste Wärmetauscherbahn. Die kleine Stufe am Geräteeingang entfällt.

![Statische SVG-Vorschau aus dem Kartenquellcode mit simulierten Home-Assistant-Daten: Gas, Öl, Pellets und Holz](docs/screenshots/v0.7.2/combustion-types.png)

*Statische SVG-Vorschau aus dem Kartenquellcode der v0.7.2 mit simulierten Home-Assistant-Daten: Gas, Öl, Pellets und Holz.*

Feuer und Glut erscheinen nur bei ausdrücklich eingeschaltetem Brenner. Bei AUS oder unbekanntem Zustand bleiben Brennerbauteile und symbolisches Brennmaterial ohne Feuer sichtbar. Pumpe, Durchfluss, Heizfreigabe und Modulation lösen die Feuerdarstellung nicht aus. Der Modulationswert stammt weiterhin unverändert vom Sensor und skaliert die Flammengröße nicht. Der Brennraum ist **schematisch**: Flammenfarbe und dargestelltes Material sind keine Messung von Flammenqualität, Temperatur oder Füllstand.

## Funktionen

- **Brennstofftyp und Gerätename:** Gas, Öl, Pellets, Holz oder sonstige Verbrennungsheizung; frei wählbarer Wärmeerzeugername. Verbrauchsbezeichnungen, Brennertexte und Diagramme passen sich an. Einheiten stammen unverändert von HA.
- **Live-Anlagenbild:** Brenner, Modulation, Pumpe, Durchfluss, Temperaturen, Druck, Speicher, Räume und Heizflächen. Optionale Animationen, Legende und anpassbare Farben/Rahmen; Hell-/Dunkelmodus.
- **Flexible Konfiguration:** bis zu acht Heizkreise, je 24 Räume und sechs Heizflächen pro Raum. Automatische Anordnung oder bis zu drei benannte manuelle Stränge je Heizkreis. Heizflächen können unabhängig vom Raum einem Strang zugeordnet werden.
- **Heizungs- und Warmwasserbetrieb:** schematische Umschaltung anhand der zugeordneten Ladeentität. Anzeige von Brennstoff- und Stromverbrauch heute mit optionalem Vergleich zur gleichen Uhrzeit am Vortag.
- **Heating Analysis:** 24 Stunden, 7 oder 30 Tage Recorder-Historie; Brennerlaufzeiten, Hydraulik, Temperaturen, Energie und Raum-Ist/Soll. Interaktive Zeitmarke und Messwertanzeige, Details aufklappbar.
- **Excel-Export:** Kennzahlen, native bearbeitbare Diagramme und vollständige geladene Zustandsdaten in einer XLSX-Datei. Letzte erfolgreiche Analyse lokal im Browser gespeichert.
- **Optionale manuelle Sollwertbedienung:** Plus/Minus für zugeordnete, beschreibbare Heizkreis- und Speicher-Sollwerte. Standardmäßig deaktiviert. Die Analyse selbst arbeitet ausschließlich lesend.

**Anlagenumfang:** Das hydraulische Modell setzt die dokumentierte Anlagenstruktur voraus. Wärmepumpen, Pufferspeicher-Hydraulik und komplexe Kaskaden werden nicht unterstützt. Gas ist mit einer realen HA-Installation erprobt; die übrigen Brennstofftypen sind lokal mit simulierten Daten geprüft.

Keine externe Diagrammbibliothek, kein externer Dienst, keine zusätzliche Heizungsintegration erforderlich. Die Daten stammen aus bereits vorhandenen HA-Entitäten; die tatsächliche Auswahl hängt von der Anlage ab.

## Installation

### Über HACS (empfohlen)

Voraussetzungen: Home Assistant mit installiertem HACS, ein erreichbares öffentliches GitHub-Repository und ein veröffentlichtes Release mit JS-Asset. Die Heating Topology Card wurde offiziell in den [HACS-Katalog (#17501)](https://github.com/hacs/default/pull/17501) aufgenommen. In HACS nach **Heating Topology Card** suchen und direkt installieren. Die folgenden Schritte für ein Custom Repository sind nur eine Alternative, falls der Katalogeintrag in der eigenen Installation noch nicht sichtbar ist.

1. HACS öffnen → Drei-Punkte-Menü → **Benutzerdefinierte Repositorys**.
2. `https://github.com/goto-one/ha-heating-topology-card` eintragen. Kategorie **Dashboard** wählen (ältere HACS-Versionen: Lovelace/Plugin).
3. **Heating Topology Card** auswählen und herunterladen.
4. Dashboard neu laden. HACS registriert die Ressource in der Regel selbst. Falls nicht, unter Einstellungen → Dashboards → Ressourcen als JavaScript-Modul hinzufügen:

   ```text
   /hacsfiles/ha-heating-topology-card/ha-heating-topology-card.js
   ```

5. Dashboard bearbeiten → Karte hinzufügen → **Heating Topology Card** auswählen.

Updates über HACS installieren und die Ansicht neu laden.

**Migration einer manuellen Installation:**

- Alte Ressourcenregistrierung `/local/ha-heating-topology-card.js?v=...` (auch ohne Versionsparameter) entfernen.
- HACS-Ressource `/hacsfiles/ha-heating-topology-card/ha-heating-topology-card.js` einschließlich eines eventuell vorhandenen `hacstag`-Parameters beibehalten.
- **Nur eine Ressourcenregistrierung** der Karte aktiv lassen. Nicht zwei Versionen gleichzeitig laden.

### Manuelle Installation

Die Datei `ha-heating-topology-card.js` aus einem [GitHub-Release](https://github.com/goto-one/ha-heating-topology-card/releases) nach `/config/www/` kopieren. In HA als JavaScript-Modul registrieren: `/local/ha-heating-topology-card.js?v=0.7.3`. Bei einem manuellen Update die Datei und den Versionsparameter ersetzen. Für die Ressourcenverwaltung kann der erweiterte Benutzermodus nötig sein.

## Einrichtung

Unter **Allgemein → Sprache** stehen Automatisch (Home Assistant) und zehn Sprachen zur Auswahl: Deutsch, English, Nederlands, Français, Español, Italiano, Português, Polski, Čeština, Türkçe. Die Sprache beeinflusst die Bedienoberfläche und die Excel-Beschriftungen; eigene Namen, Entitäten und Messwerte bleiben unverändert. Automatisch nutzt die unterstützte HA-Basissprache (z. B. `nl-NL` → `nl`), andernfalls Englisch; ohne HA-Sprachangabe Deutsch.

Wenn `boiler_name` im YAML fehlt oder leer bleibt, zeigt die Karte automatisch eine **neutrale, übersetzte Wärmeerzeuger-Bezeichnung** in der eingestellten Sprache an. Der Standard passt sich beim Sprachwechsel an; ein selbst vergebener Gerätename bleibt unverändert.

Eine manuelle Karte benötigt zum Einstieg nur:

```yaml
type: custom:ha-heating-topology-card
```

Die grafische Einrichtung funktioniert ohne YAML. Die Startkonfiguration enthält sechs Beispielräume mit leeren Entitätszuordnungen. Eigene Entitäten wählen, Namen anpassen, Räume und Heizflächen ergänzen oder entfernen.

| Schritt | Einrichtung |
| --- | --- |
| 1 | Allgemein: Titel, Theme, Analyse und optionale Bedienung |
| 2 | Wärmeerzeuger, Hydraulik und Energie: Anlagenentitäten zuordnen |
| 3 | Warmwasserbereitung: Speicher, Ladezustand, Ist- und Solltemperatur |
| 4 | Heizkreise und Räume: Kreisparameter, Raumtemperaturen und Heizflächen |
| 5 | Strangzuordnung: Anordnung, Strangnamen, Reihenfolge |

[**Vollständige bebilderte Schritt-für-Schritt-Anleitung öffnen**](docs/GETTING_STARTED.md)

[Beispiel-YAML (Startkonfiguration)](examples/anlage.yaml) · [Beispiel mit acht Räumen und zwei Strängen](examples/two-strands.yaml) · [Alle Felder und technische Details](docs/CONFIGURATION.md)

## Heating Analysis

Über das Diagrammsymbol neben dem Kartentitel öffnen. Zeitraum wählen und eine Analyse starten. Die Ansicht umfasst drei Tabs:

| Übersicht | Heizung | Räume |
| --- | --- | --- |
| Kennzahlen, Brennerlaufzeitverteilung, Vergleich und Protokoll | Technische Verläufe von Hydraulik, Brenner, Warmwasser und Energie | Eigene Ist-/Soll-Diagramme der konfigurierten Räume |
| [Vorschau](docs/screenshots/demo-analysis.png) | [Vorschau](docs/screenshots/demo-analysis-heating.png) | [Vorschau](docs/screenshots/demo-analysis-rooms.png) |

![Interaktive Messwertanzeige im Diagramm](docs/screenshots/demo-analysis-hover.png)

*Analyse-Vorschaubilder: lokale Demo mit simulierten HA-Daten; die beiden Anlagenbilder oben stammen aus einer realen Installation.*

Die gestrichelte Zeitmarke zeigt Datum, Uhrzeit und Werte beim Überfahren per Maus, per Tastatur oder Antippen. Eine neue Analyse blendet die bisherigen Ergebnisse aus und zeigt den Fortschritt. Bei Abbruch oder Fehler bleibt der letzte erfolgreiche Bericht erhalten. Nach Dashboardwechsel lässt sich eine lokal gespeicherte Analyse wieder öffnen und ohne erneute Recorder-Abfrage exportieren, sofern der Browser die Speicherung zulässt.

Der Excel-Export enthält drei Arbeitsblätter: **Anzeige** (Kennzahlen und Detailstatistik), **Diagramme** (native Zeitverlaufsdiagramme) und **Daten** (geladene Rohdaten). Kein separater CSV-Export.

[Bedienung und Datenqualität](docs/ANALYSIS.md) · [**Bebilderte Excel-Auswertung**](docs/EXCEL.md)

![Excel-Kennzahlenübersicht aus realen Messdaten](docs/screenshots/excel/overview.png)

*Gerenderter Ausschnitt aus einem echten Export der v0.3.1; die Darstellung ist ein Gasbeispiel. Seit v0.4.0 passen sich die Beschriftungen an den Brennstofftyp an.*

## Was die Karte nicht misst

Das Anlagenbild ist ein vereinfachtes Schema einer Heizungsanlage mit Umschaltung zwischen Raumheizung und Speicherladung, kein geprüfter Hydraulikplan. Rot/Blau stehen für Vor-/Rücklauf; die Wendel-Farbverläufe sind symbolisch. Heizflächenfarbe und Ventilsymbole zeigen Heizanforderung bzw. abgeleitete Schaltzustände, keine gemessenen Heizflächentemperaturen, Ventilpositionen oder Teilvolumenströme. Fehlende Messwerte bleiben unbekannt. Die Pumpenanzeige übernimmt die zugeordnete Entität, unabhängig davon, ob diese Soll- oder Istwerte liefert. Die Betriebsanalyse ist keine Wirkungsgradmessung, keine automatische Heizungsregelung und keine Heizungsberatung.

## Dokumentation und Entwicklung

| Dokument | Inhalt |
| --- | --- |
| [Einrichtung mit echten Screenshots](docs/GETTING_STARTED.md) | Installation, Entitäten, Räume, Stränge und Bedienung |
| [Konfigurationsreferenz](docs/CONFIGURATION.md) | Feldnamen, YAML, Einheiten, Optionen und Grenzen |
| [Heating Analysis](docs/ANALYSIS.md) | Historie, Diagramme, Excel, lokale Speicherung und Kennzahlen |
| [Excel-Auswertung](docs/EXCEL.md) | Drei Arbeitsblätter mit echten Messdaten, Diagrammen und Exportanleitung |
| [Architektur](docs/ARCHITECTURE.md) | Aufbau, Datenflüsse und technische Entwicklung |
| [Coding Style](docs/CODING_STYLE.md) | Konventionen für Beiträge zum Quellcode |
| [Build und Release](docs/RELEASING.md) | Reproduzierbarer Build, Tests und HACS-Veröffentlichung |
| [Changelog](CHANGELOG.md) | Vollständige Versionsentwicklung |

Entwicklungsbasis: Node.js 22 oder neuer. Build und Engine-Tests benötigen keine npm-Abhängigkeiten.

```bash
npm run build
npm run check
npm test
```

Weitere Browserprüfungen siehe [Build und Release](docs/RELEASING.md). Die Browser-Demo `examples/demo.html` verwendet simulierte Daten. Die Karte befindet sich in der Beta. Die tatsächliche Systemkompatibilität hängt von den vorhandenen Entitäten und Recorder-Daten ab. Die Karte steht unter der [MIT-Lizenz](LICENSE). Die Einreichung in den offiziellen HACS-Katalog ist erfolgt ([PR #17501](https://github.com/hacs/default/pull/17501)); die Freigabe ist hier noch nicht bestätigt. Bis zur Aufnahme ist die Installation als benutzerdefiniertes HACS-Repository möglich.
