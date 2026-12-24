# v0.1.0-alpha.26

- Added HACS metadata for installation through a custom repository, without submission to the official HACS catalog.
- Publish regular GitHub releases with the JavaScript asset after successful CI checks, retaining the alpha version numbering.
- Documented one-time migration from the manual dashboard resource to the HACS-managed resource.
- No changes to the card layout, hydraulic model, existing controls or stored dashboard configuration.
- Passed 107 JavaScript tests and 221 local Chromium browser checks. Live HACS installation, update detection and GitHub CI still need to be verified.

# v0.1.0-alpha.25

- Kompakte Rücklaufmessstelle rechts über der blauen Leitung: Thermometer, Text und blauer Istwert in einer Zeile.
- Heizkreisbereich 76 SVG-Einheiten weiter oben; rund 51 px Höhenersparnis bei 780 px Kartenbreite.
- Unveränderte hydraulische Hauptleitungen, Wärmetauscher, Ventil- und Strömungslogik, Sollwertbedienung und gespeicherte Konfiguration.
- Geometrie- und Regressionstests für die kompakte Messstelle: 104 JavaScript-Tests und 221 lokale Chromium-Browserprüfungen bestanden.

# v0.1.0-alpha.24

- Durchgehender Wärmetauscher rechts, sechs Rohrgänge vom unteren Rücklauf zum oberen Vorlauf. Brenner und Prozentwert links, Gerätename zentriert.
- Flussanimation aus dem gemessenen Volumenstrom, auch bei Warmwasserladung und Brennerpause. Der Farbverlauf ist schematisch und stellt keine gemessene Temperaturverteilung dar.
- Separate Raumheizungsfreigabe. Vorhandene Konfiguration und Anlagenlogik bleiben erhalten.
- Erweiterte Geometrie-, Betriebszustands- und Animationstests.

# v0.1.0-alpha.23

- Plastisches Wärmeerzeuger-Gehäuse mit eingelassener Displayfläche; zentraler Modulationswert unter dem Brenner statt separater Textzeile und Balken.
- Engere transparente Rohrkreuzung (13 statt 28 SVG-Einheiten); keine hydraulische Verbindung.
- Prozessdaten, Anschlüsse, Entitätsaktionen und Animationen bleiben unverändert.
- Erweiterte Geometrie- und Schrifttests für Display und Kreuzung.

# v0.1.0-alpha.22

- Rücklaufanschluss seitlich unter dem Vorlauf am Wärmeerzeuger; Rücklaufmessstelle weiter rechts.
- Transparente Rohrkreuzung ohne hydraulischen Verbindungspunkt; durchgängige Strömungspfade in Heiz- und Speicherbetrieb.
- Gerätegeometrie, Prozesslogik, Entitäten, Sollwertbedienung und Editorvorschau unverändert.

# v0.1.0-alpha.21

- Filigrane Heizwendel mit ruhiger, langsam wandernder Lichtkante.
- Verfeinerte Messsymbole und transparenter bzw. benutzerdefinierter Instrumentenhintergrund.
- Durchflussmesser nach Referenz; keine sichtbare Umschaltventil-Beschriftung.
- Brennerflamme, hydraulische Logik und bestehende Konfiguration unverändert.

# v0.1.0-alpha.20

- Hydraulische Messstellensymbole nach der beschriebenen Symbolik.
- Mehrschichtige, lebendige Brennerflamme mit ruhiger Basis.
- Keine Änderung an Konfiguration, Messwerten oder Steuerdiensten.

# v0.1.0-alpha.19

- Vollständige Anlagenvorschau im HA-Karteneditor, automatisch an die verfügbare Breite angepasst.
- Vergrößern des Editorfensters skaliert das Schema ohne Konfigurations- oder Sensorupdate.
- Normale Dashboard-Darstellung, Bedienung und hydraulische Logik unverändert.

# v0.1.0-alpha.18

- Speicherbeschriftung oberhalb der Bodenrundung.
- Unbekannter Ladezustand separat unterhalb des Speichers.
- Unveränderte Speichergeometrie und hydraulische Logik.
- Erweiterte Schrift- und Abstandsregressionstests.

# v0.1.0-alpha.17

Extend the hot water cylinder downward, refine the primary coil and connections, integrate the cylinder name into the lower housing, and remove redundant known charging-state labels while preserving unknown state warnings, tooltips, and entity interactions.

CI fix: ensure the storage caption fits with wider platform fonts; keep the cylinder geometry and hydraulic connections unchanged.
