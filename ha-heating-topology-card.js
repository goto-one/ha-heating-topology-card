/* Heating Topology Card v0.5.0 | Generated from src/ | Beta */
(() => {
'use strict';

// --- src/core/constants.js ---
const VERSION = '0.5.0';
const CARD_TYPE = 'ha-heating-topology-card';
const EDITOR_TYPE = `${CARD_TYPE}-editor`;
const FLOW_THRESHOLD = 5; // l/h: suppress sensor noise around zero.
const REQUEST_DEADBAND = 0.3; // K: estimated heat demand only.
const MAX_CIRCUITS = 8;
const MAX_ROOMS = 24;
const MAX_EMITTERS = 6;

// --- src/localization/en.js ---
// English UI catalogue. Keys are original German static UI strings.
// User values, entity IDs and measurements must never be passed through this catalogue.
const EN_TEXT = Object.freeze({
	"Sprache": "Language",
	"Automatisch (Home Assistant)": "Automatic (Home Assistant)",
	"Anzahl Stränge": "Number of branches",
	"Automatisch (3 Räume pro Zeile)": "Automatic (3 rooms per row)",
	"1 Strang": "1 branch",
	"2 Stränge": "2 branches",
	"3 Stränge": "3 branches",
	"<p class=\"sub-label\">Für eine freie Zuordnung 1–3 Stränge auswählen. Die bisherige Reihenfolge bleibt als Ausgangspunkt erhalten.</p>": "<p class=\"sub-label\">Select 1–3 branches for manual assignment. The existing order is retained as a starting point.</p>",
	" in Strang verschieben\"><option value=\"\" selected>": " move to branch\"><option value=\"\" selected>",
	"Raum verschieben …": "Move room …",
	"Zielstrang …": "Target branch …",
	"Raum ": "Room ",
	" nach ": " to the ",
	"vorne": "front",
	"hinten": "back",
	" title=\"Ganzen Raum mit allen Heizflächen ziehen\" aria-label=\"": " title=\"Drag the entire room with all heating surfaces\" aria-label=\"",
	" komplett ziehen\">⠿ ": " drag entire room\">⠿ ",
	"Heizfläche ": "Heating surface ",
	"\" title=\"Nur diese Heizfläche ziehen\" aria-label=\"": "\" title=\"Drag this heating surface only\" aria-label=\"",
	" ziehen\">⠿ ": " drag\">⠿ ",
	"><div class=\"strand-heading\"><label><span>Strang ": "><div class=\"strand-heading\"><label><span>Branch ",
	"\" placeholder=\"Strang ": "\" placeholder=\"Branch ",
	">＋ Am Ende dieses Strangs ablegen</div></div></section>": ">＋ Drop at the end of this branch</div></div></section>",
	"Raumgruppe": "Room group",
	"Raumgruppen": "Room groups",
	"<span class=\"strand-empty\">Leer – Raum oder Heizfläche hier ablegen</span>": "<span class=\"strand-empty\">Empty – drop a room or heating surface here</span>",
	"<p class=\"sub-label\">Einfachste Bedienung: Zielstrang im Auswahlfeld wählen. Zum Sortieren die Pfeile nutzen. Alternativ den Raum am Namensgriff oder eine einzelne Heizfläche am eigenen Griff ziehen; auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen. Beim Reduzieren der Anzahl werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Leere Stränge erscheinen nur hier.</p><div class=\"strand-board\">": "<p class=\"sub-label\">Select a destination branch, or use the arrows to reorder. Drag a room or individual heating surface onto a room to insert it before that room, or onto the branch end to append. Reducing the branch count moves displaced items into the last remaining branch. Empty branches appear only here.</p><div class=\"strand-board\">",
	"Kartentitel": "Card title",
	"Name des Wärmeerzeugers": "Heat generator name",
	"Heizungstyp": "Heating type",
	"Darstellung": "Theme",
	"Automatisch": "Automatic",
	"Hell": "Light",
	"Dunkel": "Dark",
	"Animationen aktivieren": "Enable animations",
	"Legende anzeigen": "Show legend",
	"/Strom: Vergleich zum Vortag anzeigen": "/electricity: show previous-day comparison",
	"<p class=\"sub-label\">Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.</p>": "<p class=\"sub-label\">Comparison at the same time of day in the HA time zone, if recorder history is available for the daily consumption sensors.</p>",
	"Heating Analysis anzeigen": "Show Heating Analysis",
	"Analyse: zusätzliche relevante Entitäten automatisch erkennen": "Analysis: automatically discover additional relevant entities",
	"Analyse: weitere Entitäts-IDs (kommagetrennt, optional)": "Analysis: extra entity IDs (comma-separated, optional)",
	"<p class=\"sub-label\">Die Betriebsanalyse liest erst nach Analyse-Start historische HA-Daten. Keine Einstellvorschläge oder automatischen Sollwertänderungen.</p>": "<p class=\"sub-label\">History is read only after starting an analysis. No setting recommendations or automatic setpoint changes.</p>",
	"Sollwerte über Plus/Minus verändern (optional)": "Adjust setpoints using plus/minus (optional)",
	"<p class=\"sub-label\">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>": "<p class=\"sub-label\">Read-only by default. When enabled, only assigned setpoint entities are changed via HA services if valid limits and steps are available.</p>",
	"Hintergrundfarbe": "Background colour",
	"Hintergrunddeckkraft (%)": "Background opacity (%)",
	"Rahmenfarbe": "Border colour",
	"Rahmendeckkraft (%)": "Border opacity (%)",
	"Rahmenstärke (px, 0 = aus)": "Border width (px, 0 = off)",
	"Eckenradius (px)": "Corner radius (px)",
	"Schatten anzeigen": "Show shadow",
	"Schattenfarbe": "Shadow colour",
	"Schattendeckkraft (%)": "Shadow opacity (%)",
	"Schattenunschärfe (px)": "Shadow blur (px)",
	"Schattenausdehnung (px)": "Shadow spread (px)",
	"Schatten X (px)": "Shadow X (px)",
	"Schatten Y (px)": "Shadow Y (px)",
	"<p class=\"sub-label\">0 % = transparent, leere Farben = automatisch. Die Außenkarte und die folgenden Anlagenflächen lassen sich unabhängig gestalten.</p>": "<p class=\"sub-label\">0% = transparent, empty colours = automatic. The card and schematic surfaces can be styled independently.</p>",
	"<h4>Flächen im Anlagenschema</h4>": "<h4>Schematic surfaces</h4>",
	"Heizkreisfläche: Farbe": "Heating circuit: colour",
	"Heizkreisfläche: Deckkraft (%)": "Heating circuit: opacity (%)",
	"Raumflächen: Farbe": "Room surfaces: colour",
	"Raumflächen: Deckkraft (%)": "Room surfaces: opacity (%)",
	"Einstellpanel: Farbe": "Settings panel: colour",
	"Einstellpanel: Deckkraft (%)": "Settings panel: opacity (%)",
	"Messinstrumente: Farbe": "Instrument faces: colour",
	"Messinstrumente: Deckkraft (%)": "Instrument faces: opacity (%)",
	"<p class=\"sub-label\">Standardmäßig transparente Flächen mit dezenten Konturen. Wärmeerzeuger, Speicher, Bedientasten und Prozesssymbole behalten ihre eigene Darstellung.</p>": "<p class=\"sub-label\">Transparent surfaces with subtle outlines by default. The heat generator, storage tank, controls and process symbols retain their own styling.</p>",
	"Standard-Kartenstil wiederherstellen": "Restore default card style",
	"Raumheizung freigegeben (Climate oder Ein/Aus, optional)": "Space heating enabled (climate or on/off, optional)",
	" Ein/Aus": " on/off",
	"Pumpe Ein/Aus": "Pump on/off",
	"Pumpenmodulation": "Pump modulation",
	"Volumenstrom": "Flow rate",
	"Vorlauftemperatur": "Supply temperature",
	"Rücklauftemperatur (optional)": "Return temperature (optional)",
	"Anlagendruck": "System pressure",
	"Außentemperatur": "Outdoor temperature",
	" heute": " today",
	"Stromverbrauch heute": "Electricity consumption today",
	"Elektrische Leistung der Anlage (W/kW, optional)": "Electrical power (W/kW, optional)",
	"Pumpe": "Pump",
	"Speicherladung": "Cylinder charging",
	"Raumheizung freigegeben": "Space heating enabled",
	": EIN-Zustand (optional)": ": ON state (optional)",
	": AUS-Zustand (optional)": ": OFF state (optional)",
	"Warmwasserspeicher darstellen": "Show hot water cylinder",
	"Name des Speichers": "Cylinder name",
	"Warmwasserladung aktiv/inaktiv": "Hot water charging active/inactive",
	"Speichertemperatur (optional)": "Cylinder temperature (optional)",
	"Speicher-Solltemperatur (optional)": "Cylinder target temperature (optional)",
	"<p class=\"sub-label\">Das Schema nimmt eine Anlage mit Umschaltung zwischen Heizkreis und Speicherladung an. Die Ladeentität muss die tatsächliche Ladephase abbilden.</p>": "<p class=\"sub-label\">The schematic assumes a system that switches between space heating and cylinder charging. The charging entity must represent the actual charging phase.</p>",
	"Eigene Kreispumpe (optional)": "Dedicated circuit pump (optional)",
	"Kreispumpe: EIN-Zustand (optional)": "Circuit pump: ON state (optional)",
	"Kreispumpe: AUS-Zustand (optional)": "Circuit pump: OFF state (optional)",
	"Volumenstrom des Kreises (optional)": "Circuit flow rate (optional)",
	"Vorlauf des Kreises (optional)": "Circuit supply temperature (optional)",
	"Rücklauf des Kreises (optional)": "Circuit return temperature (optional)",
	"Raum-Solltemperatur des Heizkreises": "Circuit room temperature target",
	"Heizkennlinie: Verschiebung / Niveau": "Heating curve: offset / level",
	"Heizkennlinie: Neigung": "Heating curve: slope",
	"Raumname": "Room name",
	"Raumtemperatur (optional, sonst bevorzugt Heizkörperthermostat)": "Room temperature (optional; otherwise radiator thermostat preferred)",
	"Raum-Sollwert (optional, sonst bevorzugt Heizkörperthermostat)": "Room target (optional; otherwise radiator thermostat preferred)",
	"Heizfläche": "Heating surface",
	"Heizkörper": "Radiator",
	"Fußbodenheizung": "Underfloor heating",
	"Bezeichnung": "Label",
	"Fußbodenheizung: Climate oder Schaltausgang": "Underfloor heating: climate or switching output",
	"Heizkörperthermostat": "Radiator thermostat",
	"Zusätzlicher Schaltausgang (optional)": "Additional switching output (optional)",
	"EIN-Zustand (optional)": "ON state (optional)",
	"AUS-Zustand (optional)": "OFF state (optional)",
	"<p class=\"sub-label\">Ist/Soll und hvac_action; ohne Heizanforderung wird der Bedarf nur geschätzt.</p>": "<p class=\"sub-label\">Actual/target and hvac_action; without a demand signal, demand is only estimated.</p>",
	"Heizfläche entfernen": "Remove heating surface",
	"+ Heizkörper": "+ Radiator",
	"+ Fußbodenheizung": "+ Underfloor heating",
	"Raum entfernen": "Remove room",
	"Heizkreis ": "Heating circuit ",
	"Strangzuordnung und Reihenfolge": "Branch assignment and order",
	"+ Raum hinzufügen": "+ Add room",
	"Heizkreis entfernen": "Remove heating circuit",
	"</small></div><p class=\"intro\">Beta · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id=\"entity-ids\">": "</small></div><p class=\"intro\">Beta · hydraulic schematic · optional setpoint controls. ON/OFF and valves indicate functional states; branch flows are schematic, derived from heat demand and measured circuit flow.</p><datalist id=\"entity-ids\">",
	"Allgemein": "General",
	"Hintergrund und Rahmen": "Background and border",
	"Wärmeerzeuger, Hydraulik und Energie": "Heat generator, hydraulics and energy",
	"Abweichende Zustandswerte (optional)": "Custom state values (optional)",
	"<p class=\"sub-label\">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>": "<p class=\"sub-label\">Default: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unknown states remain unknown.</p>",
	"Warmwasserbereitung": "Domestic hot water",
	"Heizkreise und Räume": "Heating circuits and rooms",
	"+ Heizkreis hinzufügen": "+ Add heating circuit",
	" auswählen\" value=\"": " select\" value=\"",
	" Hex-Wert\" value=\"": " hex value\" value=\"",
	"\" placeholder=\"Automatisch (#RRGGBB)\" maxlength=\"7\"/></div></label>": "\" placeholder=\"Automatic (#RRGGBB)\" maxlength=\"7\"/></div></label>",
	"Excel-Datei wird erstellt …": "Creating Excel file …",
	"Excel-Datei erstellt.": "Excel file created.",
	"Excel-Export fehlgeschlagen: ": "Excel export failed: ",
	"Unbekannter Fehler": "Unknown error",
	"Zeitpunkt, Bezeichnung, Vorher und Nachher prüfen.": "Check the date, label, before and after values.",
	"Eintrag gespeichert.": "Entry saved.",
	"Speichern nicht möglich.": "Unable to save.",
	"Keine Bestätigung von Home Assistant erhalten.": "No confirmation received from Home Assistant.",
	"Home Assistant hat die Änderung abgelehnt.": "Home Assistant rejected the change.",
	"><small>Außentemperatur</small><span class=\"outdoor-value\">": "><small>Outdoor temperature</small><span class=\"outdoor-value\">",
	"</div>\n\t\t\t<div class=\"diagram-scroll\" tabindex=\"0\" aria-label=\"Anlagenschema\">": "</div>\n\t\t\t<div class=\"diagram-scroll\" tabindex=\"0\" aria-label=\"System schematic\">",
	"Heizungsanlage": "Heating system",
	"<div class=\"legend\"><span><i class=\"supply-key\"></i>Vorlauf</span><span><i class=\"return-key\"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>": "<div class=\"legend\"><span><i class=\"supply-key\"></i>Supply</span><span><i class=\"return-key\"></i>Return</span><span><i></i>Inactive pipes</span><span>Coloured symbols: active; grey: inactive or unmonitored; yellow ?: unknown. Heating surfaces and valves indicate local demand or switching state; branch flows are schematic and require confirmed circuit flow.</span></div>",
	"Anlagendaten fehlen": "System data missing",
	"Anlagendaten unvollständig": "System data incomplete",
	"Nicht verfügbar: ": "Unavailable: ",
	"\" data-primary-inlet=\"lower-return\" data-primary-outlet=\"upper-supply\">\n\t\t<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>\n\t\t<path class=\"boiler-coil-edge\" d=\"": "\" data-primary-inlet=\"lower-return\" data-primary-outlet=\"upper-supply\">\n\t\t<title>Heat exchanger: return at bottom, supply at top. Schematic colour gradient; not a measured temperature distribution.</title>\n\t\t<path class=\"boiler-coil-edge\" d=\"",
	" · Wärmeerzeuger</title></g>": " · Heat generator</title></g>",
	"Wärmeerzeuger": "Heat generator",
	"Unbekannt": "Unknown",
	"Raumheizung: ": "Space heating: ",
	" (Freigabe, nicht Heizanforderung)": " (enabled, not heat demand)",
	"Raumheizung": "Space heating",
	"Strom heute": "Electricity today",
	" (kein Durchflussnachweis)": " (flow not verified)",
	" · schematisch</title>": " · schematic</title>",
	"Rücklauf: ": "Return: ",
	"Rücklauf": "Return",
	"verringern": "decrease",
	"erhöhen": "increase",
	"Warte auf Bestätigung von Home Assistant": "Waiting for confirmation from Home Assistant",
	"Soll ": "Target ",
	"Raum-Soll": "Room target",
	"Verschiebung": "Offset",
	"Neigung": "Slope",
	" · Heizkurve": " · Heating curve",
	"Umwälzpumpe: ": "Circulation pump: ",
	"Ladung aktiv": "Charging active",
	"Keine Ladung": "Not charging",
	"Ladezustand unbekannt": "Charging state unknown",
	"\" data-primary-inlet=\"lower\" data-primary-outlet=\"upper\">\n\t\t\t<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>\n\t\t\t<g class=\"coil-inlet\">": "\" data-primary-inlet=\"lower\" data-primary-outlet=\"upper\">\n\t\t\t<title>Internal heat exchanger: supply enters at bottom, return exits at top. Schematic gradient; not a measured temperature distribution.</title>\n\t\t\t<g class=\"coil-inlet\">",
	"Speichertemperatur": "Cylinder temperature",
	"Warmwasser-Soll": "Hot water target",
	"Speicher-Sollwert": "Cylinder setpoint",
	"Warmwasserladung: ": "Hot water charging: ",
	": Entitätsdetails\" data-entity=\"": ": Entity details\" data-entity=\"",
	"EIN": "ON",
	"AUS": "OFF",
	")\"><title>Ventilstellung nicht überwacht</title><path class=\"valve-port\" d=\"M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z\"/></g>": ")\"><title>Valve position not monitored</title><path class=\"valve-port\" d=\"M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z\"/></g>",
	"Stellung unbekannt": "Position unknown",
	"; keine Stellungsrückmeldung</title><path class=\"valve-port\" d=\"M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z\"/><path class=\"valve-actuator-stem\" d=\"M0 0 H-9\"/><rect class=\"valve-actuator\" x=\"-15\" y=\"-4\" width=\"6\" height=\"8\"/><path class=\"valve-indicator\" d=\"": "; no position feedback</title><path class=\"valve-port\" d=\"M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z\"/><path class=\"valve-actuator-stem\" d=\"M0 0 H-9\"/><rect class=\"valve-actuator\" x=\"-15\" y=\"-4\" width=\"6\" height=\"8\"/><path class=\"valve-indicator\" d=\"",
	"Vorlauf": "Supply",
	"Pumpe ": "Pump ",
	"Durchfluss ": "Flow ",
	"Noch keine Räume konfiguriert": "No rooms configured yet",
	"Ist ": "Actual ",
	"Raumtemperatur und Sollwert": "Room temperature and setpoint",
	"Raumtemperatur": "Room temperature",
	"\"><title>Schematischer Teilstrom, nicht gemessen</title>": "\"><title>Schematic branch flow, not measured</title>",
	"Noch keine Heizkreise oder Heizflächen konfiguriert": "No heating circuits or heating surfaces configured yet",
	"\" role=\"group\" aria-label=\"Hydraulisches Anlagenbild\" style=\"--ht-diagram-min-width:": "\" role=\"group\" aria-label=\"Hydraulic schematic\" style=\"--ht-diagram-min-width:",
	"Strang ": "Branch ",
	"Nicht überwacht": "Not monitored",
	"Schaltausgang EIN": "Switching output ON",
	"Schaltausgang AUS": "Switching output OFF",
	"Stromverbrauch": "Electricity consumption",
	"Betriebszustand unbekannt": "Operating state unknown",
	"WW-Ladung · kein Durchfluss": "Hot water charging · no flow",
	"Warmwasserladung": "Hot water charging",
	"Durchfluss · Ziel unbekannt": "Flow · destination unknown",
	"Heizkreislauf aktiv": "Heating circuit active",
	"Kein gemessener Durchfluss": "No measured flow",
	"Pumpe läuft · Durchfluss unbekannt": "Pump running · flow unknown",
	"Aggregate aus · Durchfluss unbekannt": "Equipment off · flow unknown",
	"Keine Anforderung": "No demand",
	"Heizanforderung": "Heat demand",
	"Bedarf (geschätzt)": "Demand (estimated)",
	"Kein Bedarf (geschätzt)": "No demand (estimated)",
	"Ungültiger HA-Verlauf": "Invalid HA history",
	"Vortag: —": "Previous day: —",
	"Kein gültiger Vergleichswert zur gleichen Uhrzeit am Vortag verfügbar.": "No valid comparison value at the same time yesterday.",
	"Gestern bis ": "Yesterday until ",
	" Uhr: ": ": ",
	" · Heute minus gestern: ": " · Today minus yesterday: ",
	" · Prozent bei Referenzwert 0 nicht definiert": " · Percentage undefined for zero reference",
	"<p class=\"advisor-period\">Keine gleich langen Zeitfenster innerhalb der geladenen Historie verfügbar.</p>": "<p class=\"advisor-period\">No equal-length windows within the loaded history.</p>",
	"Zeitraum": "Period",
	"Außen Ø": "Outdoor avg.",
	"Vorlauf Ø": "Supply avg.",
	"Volumenstrom Ø": "Flow avg.",
	"Pumpenanzeige Ø": "Pump reading avg.",
	"Vollständige Zyklen Ø": "Complete cycles avg.",
	" (erfasste Zunahme)": " (recorded increase)",
	"Strom (erfasste Zunahme)": "Electricity (recorded increase)",
	": Ist Ø": ": Actual avg.",
	"<p class=\"advisor-period\">Vorher: ": "<p class=\"advisor-period\">Before: ",
	"<br>Nachher: ": "<br>After: ",
	"<small>Gleich lange Zeitfenster · nicht witterungsbereinigt · Zählerlücken beachten.</small>": "<small>Equal-length windows · not weather-adjusted · check counter gaps.</small>",
	"Kennzahl": "Metric",
	"Vorher": "Before",
	"Nachher": "After",
	"\" aria-label=\"Heating Analysis – Betriebsanalyse\" title=\"Heating Analysis – Betriebsanalyse\"><svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v18h18M7 15l4-5 4 3 6-7\"/>": "\" aria-label=\"Heating Analysis\" title=\"Heating Analysis\"><svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v18h18M7 15l4-5 4 3 6-7\"/>",
	"<div class=\"advisor-heading\"><h3>Heating Analysis</h3><small>Betriebsanalyse · nur lesend</small></div><div class=\"advisor-toolbar\"><div class=\"advisor-ranges\" role=\"group\" aria-label=\"Zeitraum für die nächste Analyse\"><small class=\"analysis-range-label\">Nächste Analyse</small>": "<div class=\"advisor-heading\"><h3>Heating Analysis</h3><small>Operational analysis · read-only</small></div><div class=\"advisor-toolbar\"><div class=\"advisor-ranges\" role=\"group\" aria-label=\"Period for next analysis\"><small class=\"analysis-range-label\">Next analysis</small>",
	" Tage": " days",
	"Abbrechen": "Cancel",
	"Neue Analyse starten": "Start new analysis",
	"Analyse starten": "Start analysis",
	"Excel wird erstellt …": "Creating Excel …",
	"Excel exportieren": "Export to Excel",
	"<div class=\"analysis-tabs\" role=\"tablist\" aria-label=\"Betriebsanalyse\">": "<div class=\"analysis-tabs\" role=\"tablist\" aria-label=\"Operational analysis\">",
	"<div class=\"analysis-loading\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"><div class=\"analysis-loading-heading\"><span class=\"analysis-spinner\" aria-hidden=\"true\"></span><strong>Analyse läuft …</strong></div><div class=\"analysis-loading-track\" aria-hidden=\"true\"><i></i></div><small>": "<div class=\"analysis-loading\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"><div class=\"analysis-loading-heading\"><span class=\"analysis-spinner\" aria-hidden=\"true\"></span><strong>Analysis running …</strong></div><div class=\"analysis-loading-track\" aria-hidden=\"true\"><i></i></div><small>",
	"Messwerte werden ausgewertet …": "Processing measurements …",
	"Historie wird geladen · ": "Loading history · ",
	" Abfragen": " requests",
	"<p role=\"status\">Analyse wird geladen …</p>": "<p role=\"status\">Restoring analysis …</p>",
	"<p role=\"status\">Lokaler Speicher nicht verfügbar. Vor Dashboardwechsel exportieren.</p>": "<p role=\"status\">Local storage unavailable. Export before leaving the dashboard.</p>",
	" · Letzte erfolgreiche Analyse angezeigt.": " · Showing last successful analysis.",
	" Datenquellen": " data sources",
	" nicht enthalten": " omitted",
	" · gespeicherter Stand": " · saved snapshot",
	" · erstellt ": " · created ",
	" · lokal gespeichert": " · saved locally",
	" · wird gespeichert": " · saving",
	"</div></section><section class=\"advisor-section\"><div class=\"analysis-chart\"><strong>Laufzeitverteilung · vollständige Zyklen</strong>": "</div></section><section class=\"advisor-section\"><div class=\"analysis-chart\"><strong>Runtime distribution · complete cycles</strong>",
	"</div><details class=\"advisor-missing analysis-detail\"><summary>Details zum ": "</div><details class=\"advisor-missing analysis-detail\"><summary>Details for ",
	"<small>Vollständige Phasen inkl. Warmwasser. Quelle: ": "<small>Complete phases incl. hot water. Source: ",
	"Laufzeit gesamt": "Total runtime",
	"Pause gesamt": "Total downtime",
	"Ø vollständige Laufzeit": "Avg. complete runtime",
	"Ø vollständige Pause": "Avg. complete pause",
	"Datenabdeckung": "Data coverage",
	"Ø Volumenstrom": "Avg. flow rate",
	"Ø Vorlauf": "Avg. supply",
	"Ø Außen": "Avg. outdoor",
	" · Zählerzunahme": " · counter increase",
	"Strom · Zählerzunahme": "Electricity · counter increase",
	"Ø Speicher": "Avg. cylinder",
	"Vollständige Phasen": "Complete phases",
	"Anzahl": "Count",
	" an": " on",
	" aus": " off",
	"nicht zugeordnet": "not assigned",
	"<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Details zu Hydraulik, Temperaturen und Ladezustand</summary>": "<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Hydraulics, temperatures and charging details</summary>",
	"<small>Zeitgewichtet · Pumpenanzeige: Soll/Ist nicht unterschieden · Wärmeleistung: Wasser, 1,163 Wh/l·K.</small>": "<small>Time-weighted · pump reading: target/actual not distinguished · thermal power: water, 1.163 Wh/l·K.</small>",
	"Messgröße": "Measurement",
	"Messzeit": "Measured time",
	"Pumpenanzeige": "Pump reading",
	"Spreizung": "Temperature difference",
	"Außen": "Outdoor",
	" (an)": " (on)",
	"Speicher": "Cylinder",
	"Wasser-Wärmeleistung (berechnet)": "Water thermal power (calculated)",
	"Ladezustand": "Charging state",
	"Dauer": "Duration",
	"Ø Durchfluss": "Avg. flow",
	"Keine Speicherladung": "No cylinder charging",
	"<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Heizkreisparameter · Historie</summary>": "<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Heating circuit parameters · history</summary>",
	"<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Details zu Räumen und Heizflächen</summary>": "<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Room and heating surface details</summary>",
	"<small>Δ Ø: gemeinsame gültige Ist-/Soll-Paare. Einzelmittel können abweichen.</small><details class=\"advisor-missing\"><summary>Heizflächen und Quellen</summary>": "<small>Avg. delta: common valid actual/target pairs. Individual averages may differ.</small><details class=\"advisor-missing\"><summary>Heating surfaces and sources</summary>",
	"Raum": "Room",
	"Ist Ø": "Actual avg.",
	"Soll Ø": "Target avg.",
	"Unter Soll": "Below target",
	"Paar-Messzeit": "Paired measurement time",
	"Raum / Heizfläche": "Room / heating surface",
	"Aktiv": "Active",
	"Bekannt": "Known",
	"<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Details zu Energie und Zählerqualität</summary><small>Positive Tageszähleränderungen · ": "<section class=\"advisor-section\"><details class=\"advisor-missing analysis-detail\"><summary>Energy and counter quality details</summary><small>Positive daily counter changes · ",
	"; Strom: ": "; Electricity: ",
	" · Lücken erkannt": " · gaps detected",
	"keine auswertbaren Paare": "no valid pairs",
	"<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Änderungsprotokoll</h4>": "<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Change journal</h4>",
	"Schließen": "Close",
	"Öffnen": "Open",
	"<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Zeitraumvergleich</h4>": "<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Period comparison</h4>",
	"<p>Trennzeitpunkt: ": "<p>Split time: ",
	"Mitte des Zeitraums": "Middle of period",
	"<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Datenquellen (": "<section class=\"advisor-section\"><div class=\"advisor-heading\"><h4>Data sources (",
	"Ausblenden": "Hide",
	"Anzeigen": "Show",
	" Quellen nicht enthalten (Limit oder Abruffehler).</p>": " sources omitted (limit or fetch error).</p>",
	"Entität": "Entity",
	"Zuordnung": "Assignment",
	"Letzter Zustand": "Last state",
	"<p>Lokaler Browserspeicher nicht verfügbar oder ungültig. Bestehende Daten werden nicht überschrieben.</p>": "<p>Local browser storage unavailable or invalid. Existing data will not be overwritten.</p>",
	"<div class=\"advisor-inputs\"><label>Änderungszeit (leer = jetzt)<input type=\"datetime-local\" data-analysis-input=\"time\"></label><label>Parameter / Ereignis<input maxlength=\"120\" data-analysis-input=\"label\" placeholder=\"z. B. Heizkurvenniveau\"></label><label>Vorher<input maxlength=\"120\" data-analysis-input=\"before\"></label><label>Nachher<input maxlength=\"120\" data-analysis-input=\"after\"></label><label class=\"analysis-note\">Notiz (optional)<input maxlength=\"500\" data-analysis-input=\"note\"></label></div>": "<div class=\"advisor-inputs\"><label>Change time (empty = now)<input type=\"datetime-local\" data-analysis-input=\"time\"></label><label>Parameter / event<input maxlength=\"120\" data-analysis-input=\"label\" placeholder=\"e.g. heating curve offset\"></label><label>Before<input maxlength=\"120\" data-analysis-input=\"before\"></label><label>After<input maxlength=\"120\" data-analysis-input=\"after\"></label><label class=\"analysis-note\">Note (optional)<input maxlength=\"500\" data-analysis-input=\"note\"></label></div>",
	"Eintrag speichern": "Save entry",
	"Vorher / Nachher": "Before / after",
	"<small>Noch keine Änderungen dokumentiert.</small>": "<small>No changes recorded yet.</small>",
	"Heizbetrieb · Temperaturen": "Heating · temperatures",
	"Hydraulik · Volumenstrom": "Hydraulics · flow rate",
	"Durchfluss": "Flow",
	"Heizbetrieb · Temperaturen und Volumenstrom": "Heating · temperatures and flow rate",
	"Modulation und Pumpenanzeige": "Modulation and pump reading",
	" · Betriebszustand (0/1)": " · operating state (0/1)",
	"Warmwasser · Temperaturen": "Hot water · temperatures",
	"Speicher-Soll": "Cylinder target",
	"Warmwasser · erfasster Ladezustand (0/1)": "Hot water · recorded charging state (0/1)",
	"Elektrische Leistung · Sensor": "Electrical power · sensor",
	"Leistung": "Power",
	" · Tageszähler": " · daily counter",
	"Strom · Tageszähler": "Electricity · daily counter",
	"Stromzähler": "Electricity counter",
	"Elektrische Leistung · Stundenmittel aus Energiezähler": "Electrical power · hourly mean from energy counter",
	"Stundenmittel (berechnet)": "Hourly mean (calculated)",
	"Ist": "Actual",
	"Soll": "Target",
	"An": "On",
	"Aus": "Off",
	". Maus oder Pfeiltasten für Messwerte.\"><g class=\"analysis-plot-axis\">": ". Use the mouse or arrow keys for values.\"><g class=\"analysis-plot-axis\">",
	"Zustand": "State",
	"Zustand zum Zeitpunkt": "State at timestamp",
	"Historische Stichprobe": "Historical sample",
	"Heizbetrieb und Hydraulik": "Heating and hydraulics",
	"Warmwasser": "Hot water",
	"Energie und elektrische Leistung": "Energy and electrical power",
	"Raumtemperaturen · Ist und Soll": "Room temperatures · actual and target",
	"</strong><small>Keine historischen Temperaturwerte</small></article>": "</strong><small>No historical temperature readings</small></article>",
	"<details class=\"advisor-missing analysis-detail analysis-chart-quality\"><summary>Diagrammdaten</summary><small>Ortszeit · Zustandswechsel oder Stichproben (ca. ": "<details class=\"advisor-missing analysis-detail analysis-chart-quality\"><summary>Chart data</summary><small>Local time · state changes or samples (approx. ",
	") · kurze Ereignisse zwischen Stichproben können fehlen.</small></details>": ") · short events between samples may be missed.</small></details>",
	"Keine Räume konfiguriert.": "No rooms configured.",
	"Keine auswertbaren historischen Diagrammwerte.": "No usable historical chart values.",
	"Anzeige": "Summary",
	"\" name=\"Diagramm ": "\" name=\"Chart ",
	"Heating Analysis | Betriebsanalyse": "Heating Analysis | Operational analysis",
	"Zeitraum (UTC): ": "Period (UTC): ",
	"Analyse erstellt (UTC): ": "Analysis created (UTC): ",
	"Dauer (h)": "Duration (h)",
	"Datenzeilen": "Data rows",
	"Quellen": "Sources",
	"Momentaufnahme der Card · UTC · fehlende Werte bleiben leer. Keine Geräteeinstellung oder Bewertung.": "Card snapshot · UTC · missing values stay blank. No device settings or assessment.",
	"Übersicht": "Overview",
	"Speicher Ø": "Cylinder avg.",
	"Energie: beobachtete Zählerzunahmen; Resets und Lücken siehe Details. Zeitverläufe hier wie in der Card; mehr Details im Blatt Diagramme.": "Energy: observed counter increases; see details for resets and gaps. Time series as in the card; more details on the Charts sheet.",
	"Volumenstrom (l/h)": "Flow rate (l/h)",
	"Vorlauf (°C)": "Supply (°C)",
	"Pumpenanzeige (%)": "Pump reading (%)",
	"Speichertemperatur (°C)": "Cylinder temperature (°C)",
	"Außentemperatur (°C)": "Outdoor temperature (°C)",
	"Diagramme · native Excel-Objekte": "Charts · native Excel objects",
	"Keine auswertbaren Diagrammdaten vorhanden.": "No usable chart data.",
	"Detailauswertung": "Detailed statistics",
	"Wert": "Value",
	"Einheit": "Unit",
	"Beobachtete Aus→An-Wechsel; Randphasen und unterbrochene Phasen zählen nicht zur Laufzeitverteilung. Einschließlich Warmwasser.": "Observed off→on transitions; boundary and interrupted phases are excluded from runtime distribution. Includes hot water.",
	"Laufzeitverteilung (min)": "Runtime distribution (min)",
	"Hydraulik und Temperaturen": "Hydraulics and temperatures",
	"Messzeit (h)": "Measured time (h)",
	"Zeitgewichtete Werte. Pumpenanzeige = zugeordnete Entität, keine automatische Soll/Ist-Unterscheidung. Wärmeleistung nur aus gültigem Vorlauf, Rücklauf und Durchfluss; kein Wirkungsgrad.": "Time-weighted values. Pump reading = assigned entity; no automatic target/actual distinction. Thermal power requires valid supply, return and flow; not efficiency.",
	" an (h)": " on (h)",
	"Ø Durchfluss (l/h)": "Avg. flow (l/h)",
	"Ø Vorlauf (°C)": "Avg. supply (°C)",
	"Keine Speicherladung bedeutet nicht zwingend aktiven Heizbetrieb. Unbekannte Ladezustände bleiben getrennt.": "No cylinder charging does not necessarily mean active heating. Unknown charging states are kept separate.",
	"Heizkreisparameter · Historie": "Heating circuit parameters · history",
	"Räume und Heizflächen": "Rooms and heating surfaces",
	"Ist Ø (°C)": "Actual avg. (°C)",
	"Soll Ø (°C)": "Target avg. (°C)",
	"Unter Soll (h)": "Below target (h)",
	"Paar-Messzeit (h)": "Paired time (h)",
	"Ist- und Sollmittel können unterschiedliche Messzeiten haben; Δ Ø wird nur aus gemeinsamen gültigen Paaren berechnet. Lüften, Abschaltung und Fremdwärme werden nicht herausgerechnet.": "Actual and target averages may cover different periods; avg. delta is based only on valid pairs. Ventilation, shutdowns and external heat gains are not excluded.",
	"Aktiv (h)": "Active (h)",
	"Bekannt (h)": "Known (h)",
	"Energie": "Energy",
	"Tageszähler": "Daily counter",
	"Zählerzunahme": "Counter increase",
	"Lücken": "Gaps",
	"Gültige Zunahmepaare": "Valid increase pairs",
	"Strom": "Electricity",
	"Ja": "Yes",
	"Nein": "No",
	"Summe beobachteter positiver Tageszähleränderungen. Reset-Differenzen werden nicht addiert, Datenlücken nicht überbrückt. Kein Nachweis von Einsparungen.": "Sum of observed positive daily counter changes. Reset differences are excluded and gaps are not bridged. Not proof of savings.",
	"Änderungsprotokoll · lokal dokumentiert": "Change journal · locally recorded",
	"Zeit (UTC)": "Time (UTC)",
	"Parameter / Ereignis": "Parameter / event",
	"Notiz": "Note",
	"Zeitraumvergleich · gleich lange Fenster": "Period comparison · equal-length windows",
	"Beginn (UTC)": "Start (UTC)",
	"Ende (UTC)": "End (UTC)",
	"Außen Ø (°C)": "Outdoor avg. (°C)",
	"Vorlauf Ø (°C)": "Supply avg. (°C)",
	"Volumenstrom Ø (l/h)": "Flow avg. (l/h)",
	"Pumpenanzeige Ø (%)": "Pump reading avg. (%)",
	"Vollständige Zyklen Ø (min)": "Complete cycles avg. (min)",
	" Einheit": " unit",
	"Strom Einheit": "Electricity unit",
	": Ist Ø (°C)": ": Actual avg. (°C)",
	"Keine Witterungsbereinigung oder Kausalitätsbewertung. Abweichende Datenabdeckung und Zählerlücken beachten.": "No weather correction or causal assessment. Check differing data coverage and counter gaps.",
	"Datenquellen": "Data sources",
	"Nicht enthaltene Quellen": "Omitted sources",
	"Zustandszeilen": "State rows",
	"Verläufe · Diagrammdaten": "Time series · chart data",
	"Gleiche gleichmäßig verteilte Zustandsstichproben wie in der Card. Kurze Ereignisse können fehlen. Vollständige geladene Zustandsdaten stehen im Blatt Daten.": "Same evenly spaced state samples as in the card. Short events may be missed. All loaded state records are on the Data sheet.",
	"Speicher (°C)": "Cylinder (°C)",
	"Außen (°C)": "Outdoor (°C)",
	" · Anzahl": " · Count",
	"Raumabweichung · Ist − Soll (K)": "Room deviation · actual − target (K)",
	"Heating Analysis | Zeitverläufe": "Heating Analysis | Time series",
	"Messwertverläufe · gleiche Zeitbasis (UTC) · getrennte Skalen nach Einheit · Ist und Soll je Raum.": "Measurement series · common time base (UTC) · separate scales by unit · room actual and target.",
	"Messreihen: Stichprobenabstand ": "Series: sampling interval ",
	" min. Zustandswechsel und Raumverläufe als Stufen, sofern Datenmenge es zulässt. Fehlende Werte bleiben leer.": " min. State changes and room series use steps where data volume allows. Missing values stay blank.",
	"Stundenmittel (W) = Zählerzunahme in Wh / 1 h. Keine Momentanleistung; Fenster mit Reset, Datenlücke oder Einheitenwechsel bleiben leer.": "Hourly mean (W) = counter increase in Wh / 1 h. Not instantaneous power; windows with resets, gaps or changed units stay blank.",
	"Keine gültige Momentanleistung (W/kW) in dieser Analyse. Optional im Karteneditor „Elektrische Leistung der Anlage“ zuordnen und neu analysieren.": "No valid instantaneous power (W/kW) in this analysis. Optionally assign the electrical power sensor in the editor and run a new analysis.",
	"Zeitverläufe · native, bearbeitbare Excel-Diagramme": "Time series · native, editable Excel charts",
	"Keine auswertbaren Verlaufsdaten vorhanden.": "No usable time series.",
	"Diagrammquellen und Zeitreihen": "Chart sources and time series",
	"Zustandswechsel / Stundenfenster als Stufen.": "State changes / hourly windows as steps.",
	"Gleichmäßig verteilte Zustandsstichproben; kurze Ereignisse können fehlen.": "Evenly spaced state samples; short events may be missed.",
	"Diagramme": "Charts",
	"Excel-Zeilenlimit überschritten.": "Excel row limit exceeded.",
	"Zeit ISO UTC": "ISO time UTC",
	"Zustand (Original)": "State (original)",
	"Zustand numerisch": "Numeric state",
	"Raum Ist": "Room actual",
	"Raum Soll": "Room target",
	"HVAC-Aktion": "HVAC action",
	"Temperatureinheit": "Temperature unit",
	"Synthetische Lücke": "Synthetic gap",
	"Keine passende Analyse geladen.": "No matching analysis loaded.",
	"\"><bookViews><workbookView activeTab=\"0\"/></bookViews><sheets><sheet name=\"Anzeige\" sheetId=\"1\" r:id=\"rId1\"/><sheet name=\"Diagramme\" sheetId=\"3\" r:id=\"rId3\"/><sheet name=\"Daten\" sheetId=\"2\" r:id=\"rId2\"/></sheets></workbook>": "\"><bookViews><workbookView activeTab=\"0\"/></bookViews><sheets><sheet name=\"Summary\" sheetId=\"1\" r:id=\"rId1\"/><sheet name=\"Charts\" sheetId=\"3\" r:id=\"rId3\"/><sheet name=\"Data\" sheetId=\"2\" r:id=\"rId2\"/></sheets></workbook>",
	"Neuer Raum": "New room",
	"Warmwasserspeicher": "Hot water cylinder",
	"Wohnzimmer": "Living room",
	"Bad-groß": "Main bathroom",
	"Für eine freie Zuordnung 1–3 Stränge auswählen. Die bisherige Reihenfolge bleibt als Ausgangspunkt erhalten.": "Select 1–3 branches for manual assignment. The existing order is retained as a starting point.",
	" in Strang verschieben": " move to branch",
	"Ganzen Raum mit allen Heizflächen ziehen": "Drag the entire room with all heating surfaces",
	"Nur diese Heizfläche ziehen": "Drag this heating surface only",
	" komplett ziehen": " drag entire room",
	" ziehen": " drag",
	"Leer – Raum oder Heizfläche hier ablegen": "Empty – drop a room or heating surface here",
	"Am Ende dieses Strangs ablegen": "Drop at the end of this branch",
	"Einfachste Bedienung: Zielstrang im Auswahlfeld wählen. Zum Sortieren die Pfeile nutzen. Alternativ den Raum am Namensgriff oder eine einzelne Heizfläche am eigenen Griff ziehen; auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen. Beim Reduzieren der Anzahl werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Leere Stränge erscheinen nur hier.": "Select a destination branch, or use the arrows to reorder. Drag a room or individual heating surface onto a room to insert it before that room, or onto the branch end to append. Reducing the branch count moves displaced items into the last remaining branch. Empty branches appear only here.",
	"Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.": "Comparison at the same time of day in the HA time zone, if recorder history is available for the daily consumption sensors.",
	"Die Betriebsanalyse liest erst nach Analyse-Start historische HA-Daten. Keine Einstellvorschläge oder automatischen Sollwertänderungen.": "History is read only after starting an analysis. No setting recommendations or automatic setpoint changes.",
	"Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.": "Read-only by default. When enabled, only assigned setpoint entities are changed via HA services if valid limits and steps are available.",
	"0 % = transparent, leere Farben = automatisch. Die Außenkarte und die folgenden Anlagenflächen lassen sich unabhängig gestalten.": "0% = transparent, empty colours = automatic. The card and schematic surfaces can be styled independently.",
	"Flächen im Anlagenschema": "Schematic surfaces",
	"Standardmäßig transparente Flächen mit dezenten Konturen. Wärmeerzeuger, Speicher, Bedientasten und Prozesssymbole behalten ihre eigene Darstellung.": "Transparent surfaces with subtle outlines by default. The heat generator, storage tank, controls and process symbols retain their own styling.",
	"Das Schema nimmt eine Anlage mit Umschaltung zwischen Heizkreis und Speicherladung an. Die Ladeentität muss die tatsächliche Ladephase abbilden.": "The schematic assumes a system that switches between space heating and cylinder charging. The charging entity must represent the actual charging phase.",
	"Ist/Soll und hvac_action; ohne Heizanforderung wird der Bedarf nur geschätzt.": "Actual/target and hvac_action; without a demand signal, demand is only estimated.",
	"Beta · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.": "Beta · hydraulic schematic · optional setpoint controls. ON/OFF and valves indicate functional states; branch flows are schematic, derived from heat demand and measured circuit flow.",
	"Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.": "Default: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unknown states remain unknown.",
	" auswählen": " select",
	" Hex-Wert": " hex value",
	"Automatisch (#RRGGBB)": "Automatic (#RRGGBB)",
	"Anlagenschema": "System schematic",
	"Inaktive Leitungen": "Inactive pipes",
	"Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.": "Coloured symbols: active; grey: inactive or unmonitored; yellow ?: unknown. Heating surfaces and valves indicate local demand or switching state; branch flows are schematic and require confirmed circuit flow.",
	"Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.": "Heat exchanger: return at bottom, supply at top. Schematic colour gradient; not a measured temperature distribution.",
	" · schematisch": " · schematic",
	"Niveau": "Level",
	"Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus. Farbverlauf schematisch; keine gemessene Temperaturverteilung.": "Internal heat exchanger: supply enters at bottom, return exits at top. Schematic gradient; not a measured temperature distribution.",
	"Entitätsdetails": "Entity details",
	"Ventilstellung nicht überwacht": "Valve position not monitored",
	"; keine Stellungsrückmeldung": "; no position feedback",
	"Schematischer Teilstrom, nicht gemessen": "Schematic branch flow, not measured",
	"Hydraulisches Anlagenbild": "Hydraulic schematic",
	"Keine gleich langen Zeitfenster innerhalb der geladenen Historie verfügbar.": "No equal-length windows within the loaded history.",
	"Vorher: ": "Before: ",
	"Nachher: ": "After: ",
	"Gleich lange Zeitfenster · nicht witterungsbereinigt · Zählerlücken beachten.": "Equal-length windows · not weather-adjusted · check counter gaps.",
	"Heating Analysis – Betriebsanalyse": "Heating Analysis",
	"Heizung": "Heating",
	"Räume": "Rooms",
	"Betriebsanalyse · nur lesend": "Operational analysis · read-only",
	"Zeitraum für die nächste Analyse": "Period for next analysis",
	"Nächste Analyse": "Next analysis",
	"Betriebsanalyse": "Operational analysis",
	"Analyse läuft …": "Analysis running …",
	"Analyse wird geladen …": "Restoring analysis …",
	"Lokaler Speicher nicht verfügbar. Vor Dashboardwechsel exportieren.": "Local storage unavailable. Export before leaving the dashboard.",
	"Laufzeitverteilung · vollständige Zyklen": "Runtime distribution · complete cycles",
	"Details zum ": "Details for ",
	"Vollständige Phasen inkl. Warmwasser. Quelle: ": "Complete phases incl. hot water. Source: ",
	"Details zu Hydraulik, Temperaturen und Ladezustand": "Hydraulics, temperatures and charging details",
	"Zeitgewichtet · Pumpenanzeige: Soll/Ist nicht unterschieden · Wärmeleistung: Wasser, 1,163 Wh/l·K.": "Time-weighted · pump reading: target/actual not distinguished · thermal power: water, 1.163 Wh/l·K.",
	"Details zu Räumen und Heizflächen": "Room and heating surface details",
	"Δ Ø: gemeinsame gültige Ist-/Soll-Paare. Einzelmittel können abweichen.": "Avg. delta: common valid actual/target pairs. Individual averages may differ.",
	"Heizflächen und Quellen": "Heating surfaces and sources",
	"Details zu Energie und Zählerqualität": "Energy and counter quality details",
	"Positive Tageszähleränderungen · ": "Positive daily counter changes · ",
	"Änderungsprotokoll": "Change journal",
	"Zeitraumvergleich": "Period comparison",
	"Trennzeitpunkt: ": "Split time: ",
	"Quellen nicht enthalten (Limit oder Abruffehler).": "sources omitted (limit or fetch error).",
	"Lokaler Browserspeicher nicht verfügbar oder ungültig. Bestehende Daten werden nicht überschrieben.": "Local browser storage unavailable or invalid. Existing data will not be overwritten.",
	"Änderungszeit (leer = jetzt)": "Change time (empty = now)",
	"z. B. Heizkurvenniveau": "e.g. heating curve offset",
	"Notiz (optional)": "Note (optional)",
	"Noch keine Änderungen dokumentiert.": "No changes recorded yet.",
	". Maus oder Pfeiltasten für Messwerte.": ". Use the mouse or arrow keys for values.",
	"Keine historischen Temperaturwerte": "No historical temperature readings",
	"Diagrammdaten": "Chart data",
	"Ortszeit · Zustandswechsel oder Stichproben (ca. ": "Local time · state changes or samples (approx. ",
	" · kurze Ereignisse zwischen Stichproben können fehlen.": " · short events between samples may be missed.",
	"Diagramm ": "Chart ",
	"Daten": "Data",
	"Ungültige History-Antwort": "Invalid history response",
	"Keine zugeordneten Datenquellen oder kein HA-History-Zugriff verfügbar.": "No assigned data sources or HA history access available.",
	"Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.": "Data limit reached. Select a shorter period.",
	"HA-Historie konnte nicht vollständig gelesen werden. Zugriff, Recorder und Zeitraum prüfen.": "Could not read all HA history. Check access, recorder and period.",
	"Dreiwege-Umschaltventil (Ladezustand)": "Three-way changeover valve (charging state)",
	"Auf (abgeleitet)": "Open (derived)",
	"Zu (abgeleitet)": "Closed (derived)",
	"Heizkreis 1": "Heating circuit 1",
	"Raum 3": "Room 3",
	"Raum 4": "Room 4",
	"Raum 5": "Room 5",
	"Raum 6": "Room 6"
});

// --- src/localization/i18n.js ---
// Locale is scoped to one synchronous render/export assembly. No locale is
// retained across an await, so multiple cards can use different languages.
let sUiLanguage = 'de';
function htNormalizeLanguage(vValue)
{
	return ['de', 'en', 'auto'].includes(vValue) ? vValue : 'auto';
}
function htResolveLanguage(oConfig, oHass)
{
	const sSetting = htNormalizeLanguage(oConfig?.language);
	if (sSetting !== 'auto') return sSetting;
	const sHa = oHass?.locale?.language || oHass?.language;
	return !sHa || /^de(?:[-_]|$)/i.test(sHa) ? 'de' : 'en';
}
function htLanguage() { return sUiLanguage; }
function htLocale() { return sUiLanguage === 'de' ? 'de-DE' : 'en-GB'; }
function htWithLanguage(sLanguage, fnRender)
{
	const sPrevious = sUiLanguage;
	sUiLanguage = sLanguage === 'en' ? 'en' : 'de';
	try { return fnRender(); }
	finally { sUiLanguage = sPrevious; }
}
function htText(sText)
{
	return sUiLanguage === 'en' && Object.hasOwn(EN_TEXT, sText) ? EN_TEXT[sText] : sText;
}
// Only static template fragments are translated; interpolations are kept
// byte-for-byte, including user-entered names and escaped entity IDs.
function htTemplate(aParts, ...aValues)
{
	let sText = htText(aParts[0]);
	for (let i = 0; i < aValues.length; i++) sText += String(aValues[i]) + htText(aParts[i + 1]);
	return sText;
}
// Cached reports created before 0.5.0 contain German parameter suffixes.
// Translate only the fixed suffix, leaving the circuit name unmodified.
function htSettingName(sName)
{
	const i = sName.lastIndexOf(' · ');
	return i < 0 ? sName : sName.slice(0, i + 3) + htText(sName.slice(i + 3));
}

// --- src/core/helpers.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     escapeHtml
// Date:         2026-12-23
// Return Value: string
// Comments:     Encode untrusted configuration and Home Assistant text.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function escapeHtml(vValue)
{
	return String(vValue ?? '').replace(/[&<>"']/g, (sChar) =>
	({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[sChar]));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     finiteNumber
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Reject absent values instead of converting them to zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function finiteNumber(vValue)
{
	if (typeof vValue !== 'number' && typeof vValue !== 'string')
	{
		return null;
	}
	if (String(vValue).trim() === '')
	{
		return null;
	}
	const dValue = Number(vValue);
	return Number.isFinite(dValue) ? dValue : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     clamp
// Date:         2026-12-23
// Return Value: number
// Comments:     Constrain display geometry without changing measured values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function clamp(dValue, dMinimum, dMaximum)
{
	return Math.min(dMaximum, Math.max(dMinimum, dValue));
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     formatValue
// Date:         2026-12-23
// Return Value: string
// Comments:     Format a measurement in German, including its original unit.
//               Optional minimum digits retain trailing zeros for modulation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function formatValue(oValue, iDigits = 1, iMinimumDigits = 0)
{
	if (!oValue || oValue.value === null)
	{
		return '—';
	}
	const sNumber = new Intl.NumberFormat(htLocale(),
	{
		minimumFractionDigits: Math.min(iDigits, iMinimumDigits),
		maximumFractionDigits: iDigits,
	}).format(oValue.value);
	return `${sNumber}${oValue.unit ? ` ${oValue.unit}` : ''}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     shortLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     Limit visible SVG label length; full text stays in tooltips.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function shortLabel(sValue, iLimit = 28)
{
	const aChars = Array.from(String(sValue ?? ''));
	return aChars.length > iLimit ? `${aChars.slice(0, iLimit - 1).join('')}…` : aChars.join('');
}

// --- src/core/dom-update.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateNode
// Date:         2026-12-23
// Return Value: void
// Comments:     Reconcile generated markup without replacing unchanged nodes.
//               Preserve focus, scroll containers and running CSS animations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateNode(oCurrent, oNext)
{
	if (oCurrent.nodeType !== oNext.nodeType || oCurrent.nodeName !== oNext.nodeName || oCurrent.namespaceURI !== oNext.namespaceURI)
	{
		oCurrent.replaceWith(oNext.cloneNode(true));
		return;
	}
	if (oCurrent.nodeType !== 1)
	{
		if (oCurrent.nodeValue !== oNext.nodeValue) oCurrent.nodeValue = oNext.nodeValue;
		return;
	}
	for (const oAttribute of [...oCurrent.attributes])
	{
		// Preserve user-opened Advisor disclosures across live HA state updates.
		if (oAttribute.localName === 'open' && oCurrent.localName === 'details' && oCurrent.classList.contains('advisor-missing') && oNext.classList.contains('advisor-missing')) continue;
		if (!oNext.hasAttributeNS(oAttribute.namespaceURI, oAttribute.localName)) oCurrent.removeAttributeNS(oAttribute.namespaceURI, oAttribute.localName);
	}
	for (const oAttribute of oNext.attributes)
	{
		if (oCurrent.getAttributeNS(oAttribute.namespaceURI, oAttribute.localName) !== oAttribute.value)
		{
			oCurrent.setAttributeNS(oAttribute.namespaceURI, oAttribute.name, oAttribute.value);
		}
	}
	// The chart host owns its children and interactive cursor state.
	if (oCurrent.hasAttribute('data-analysis-visual-host') && oNext.hasAttribute('data-analysis-visual-host')) return;
	updateChildren(oCurrent, oNext);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateChildren
// Date:         2026-12-23
// Return Value: void
// Comments:     Update children in structural order. Live SVG component order
//               is stable; optional animation paths change only within groups.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateChildren(oCurrent, oNext)
{
	const aCurrent = [...oCurrent.childNodes];
	const aNext = [...oNext.childNodes];
	for (let iIndex = 0; iIndex < aNext.length; iIndex++)
	{
		if (aCurrent[iIndex]) updateNode(aCurrent[iIndex], aNext[iIndex]);
		else oCurrent.appendChild(aNext[iIndex].cloneNode(true));
	}
	for (let iIndex = aNext.length; iIndex < aCurrent.length; iIndex++) aCurrent[iIndex].remove();
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateMarkup
// Date:         2026-12-23
// Return Value: void
// Comments:     Parse trusted, escaped renderer output in an inert template.
//               Only insert or remove nodes where the markup actually changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateMarkup(oRoot, sMarkup)
{
	const oTemplate = document.createElement('template');
	oTemplate.innerHTML = sMarkup;
	updateChildren(oRoot, oTemplate.content);
}

// --- src/configuration/defaults.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Create a heating surface without invented entity IDs.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createEmitter(sType = 'radiator')
{
	return {
		type: sType === 'floor' ? 'floor' : 'radiator',
		strand: null, // Optional override of room manifold.
		name: sType === 'floor' ? htText('Fußbodenheizung') : htText('Heizkörper'),
		entity: '',
		switch_entity: '', // Optional actual output for a floor thermostat.
		active_value: '',
		inactive_value: '',
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createRoom
// Date:         2026-12-23
// Return Value: object
// Comments:     A room can contain multiple independently bound surfaces.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createRoom(sName = htText('Neuer Raum'), bFloor = false)
{
	return {
		name: sName,
		strand: null,
		temperature_entity: '',
		target_entity: '',
		emitters: bFloor ? [createEmitter(), createEmitter('floor')] : [createEmitter()],
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createCircuit
// Date:         2026-12-23
// Return Value: object
// Comments:     Optional circuit-local measurements do not imply global flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createCircuit(sName = htText('Heizkreis 1'), aRooms = [createRoom()])
{
	return {
		name: sName,
		strand_count: 'auto',
		strand_names: ['', '', ''],
		pump_entity: '',
		pump_active_value: '',
		pump_inactive_value: '',
		flow_entity: '',
		supply_entity: '',
		return_entity: '',
		room_target_entity: '',
		level_entity: '',
		slope_entity: '',
		rooms: aRooms,
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     createDefaultConfig
// Date:         2026-12-23
// Return Value: object
// Comments:     Initial six-room layout for the current alpha test installation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function createDefaultConfig()
{
	return {
		type: `custom:${CARD_TYPE}`,
		title: htText('Heizungsanlage'),
		boiler_name: 'Vitodens 300',
		language: 'auto', // Follow HA language unless explicitly selected.
		fuel_type: 'gas', // Presentation only; retain legacy gas_today sensor key.
		theme: 'auto',
		background_color: '',
		background_opacity: 0,
		circuit_background_color: '',
		circuit_background_opacity: 0,
		room_background_color: '',
		room_background_opacity: 0,
		settings_background_color: '',
		settings_background_opacity: 0,
		instrument_background_color: '',
		instrument_background_opacity: 0,
		border_color: '',
		border_opacity: 40,
		border_width: 1,
		border_radius: 14,
		show_shadow: false,
		shadow_color: '',
		shadow_opacity: 30,
		shadow_blur: 6,
		shadow_spread: 0,
		shadow_x: 0,
		shadow_y: 0,
		animations: true,
		show_legend: false,
		show_energy_comparison: true,
		show_advisor: true,
		advisor_discovery: true,
		advisor_extra_entities: '',
		allow_controls: false,
		show_storage: true,
		storage_name: htText('Warmwasserspeicher'),
		entities: {
			burner: '', burner_modulation: '', pump: '', pump_modulation: '',
			flow: '', supply: '', return: '', pressure: '', outdoor: '',
			charge: '', storage_temperature: '', storage_target: '',
			gas_today: '', electricity_today: '', heating_enabled: '', electricity_power: '',
		},
		states: {
			burner_active: '', burner_inactive: '', pump_active: '', pump_inactive: '',
			charge_active: '', charge_inactive: '', heating_enabled_active: '', heating_enabled_inactive: '',
		},
		circuits: [createCircuit(htText('Heizkreis 1'), [
			createRoom(htText('Wohnzimmer'), true), createRoom(htText('Bad-groß'), true),
			createRoom(htText('Raum 3')), createRoom(htText('Raum 4')),
			createRoom(htText('Raum 5')), createRoom(htText('Raum 6')),
		])],
	};
}

// --- src/configuration/fuel.js ---
// Combustion type controls presentation, never the sensor value or hydraulics.
const FUEL_TYPES = Object.freeze([
	['gas', 'Gasheizung', 'Gas', 'Brenner'],
	['oil', 'Ölheizung', 'Öl', 'Ölbrenner'],
	['pellets', 'Pelletheizung', 'Pellets', 'Pelletbrenner'],
	['wood', 'Holzheizung', 'Holz', 'Feuerung'],
	['other', 'Sonstige Verbrennungsheizung', 'Brennstoff', 'Brenner'],
]);

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeFuelType
// Comments:     Legacy configurations are gas; unsupported values do not
//               activate a different plant model.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function normalizeFuelType(vType)
{
	return FUEL_TYPES.some(([sId]) => sId === vType) ? vType : 'gas';
}

function fuelLabels(vType)
{
	const [id, name, short, burner] = FUEL_TYPES.find(([sId]) => sId === normalizeFuelType(vType));
	if (htLanguage() === 'en')
	{
		const [name, short, burner, consumption] = {
			gas: ['Gas heating', 'Gas', 'Burner', 'Gas consumption'],
			oil: ['Oil heating', 'Oil', 'Oil burner', 'Oil consumption'],
			pellets: ['Pellet heating', 'Pellets', 'Pellet burner', 'Pellet consumption'],
			wood: ['Wood heating', 'Wood', 'Combustion', 'Wood consumption'],
			other: ['Other combustion heating', 'Fuel', 'Burner', 'Fuel consumption'],
		}[id];
		return {id,name,short,burner,consumption,modulation:`${burner} modulation`,starts:`${burner} starts`,runtime:`${burner} runtime`,coverage:`${burner} data coverage`,operation:`${burner} operation`,source:`${burner} source`,counter:`${short} counter`,runDistribution:`Complete ${burner.toLowerCase()} runtimes`};
	}
	const consumption = id === 'pellets' ? 'Pelletverbrauch' : `${short}verbrauch`;
	const stem = id === 'wood' ? 'Feuerungs' : burner;
	return { id, name, short, consumption, burner, modulation: `${stem}modulation`,
		starts: `${stem}starts`, runtime: `${stem}laufzeit`, coverage: `${burner}-Datenabdeckung`,
		operation: id === 'wood' ? 'Feuerungsbetrieb' : `${burner}betrieb`,
		source: id === 'wood' ? 'Quelle Feuerung' : `${burner}quelle`,
		counter: id === 'pellets' ? 'Pelletzähler' : `${short}zähler`,
		runDistribution: id === 'wood' ? 'Vollständige Feuerungslaufzeiten' : `Vollständige ${burner}laufzeiten` };
}

// --- src/configuration/appearance.js ---
// Only explicit hexadecimal colors enter inline CSS. Empty means theme default.
function appearanceColor(vValue)
{
	const sValue = typeof vValue === 'string' ? vValue.trim() : '';
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(sValue) ? sValue.toLowerCase() : '';
}

function normalizeAppearance(oConfig)
{
	const oDefaults = createDefaultConfig();
	for (const sKey of ['background_color', 'border_color', 'shadow_color', 'circuit_background_color', 'room_background_color', 'settings_background_color', 'instrument_background_color']) oConfig[sKey] = appearanceColor(oConfig[sKey]);
	const oBounds = { background_opacity: [0, 100], circuit_background_opacity: [0, 100], room_background_opacity: [0, 100], settings_background_opacity: [0, 100], instrument_background_opacity: [0, 100], border_opacity: [0, 100], border_width: [0, 8], border_radius: [0, 50], shadow_opacity: [0, 100], shadow_blur: [0, 40], shadow_spread: [-10, 20], shadow_x: [-20, 20], shadow_y: [-20, 20] };
	for (const [sKey, aRange] of Object.entries(oBounds)) oConfig[sKey] = clamp(finiteNumber(oConfig[sKey]) ?? oDefaults[sKey], ...aRange);
	oConfig.show_shadow = oConfig.show_shadow === true;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     cardAppearance
// Date:         2026-12-23
// Return Value: string
// Comments:     Style the outer card and schematic panels; keep component materials unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function cardAppearance(oConfig, bDark)
{
	const sBackground = oConfig.background_color || (bDark ? '#111315' : '#ffffff');
	const sBorder = oConfig.border_color || (bDark ? '#bcbfc3' : '#64717e');
	const sShadow = oConfig.shadow_color || '#000000';
	const fnAlpha = (sColor, dOpacity) => dOpacity === 0 ? 'transparent' : dOpacity === 100 ? sColor : `color-mix(in srgb, ${sColor} ${dOpacity}%, transparent)`;
	const sFrame = oConfig.border_width ? `${oConfig.border_width}px solid ${fnAlpha(sBorder, oConfig.border_opacity)}` : 'none';
	const sShadowStyle = oConfig.show_shadow ? `${oConfig.shadow_x}px ${oConfig.shadow_y}px ${oConfig.shadow_blur}px ${oConfig.shadow_spread}px ${fnAlpha(sShadow, oConfig.shadow_opacity)}` : 'none';
	const sPanelColor = bDark ? '#202326' : '#e9ebed';
	const sPanelStyles = ['circuit', 'room', 'settings', 'instrument'].map((sKey) => `--ht-${sKey}-fill:${fnAlpha(oConfig[`${sKey}_background_color`] || sPanelColor, oConfig[`${sKey}_background_opacity`])}`).join(';');
	return `background:${fnAlpha(sBackground, oConfig.background_opacity)} !important;border:${sFrame} !important;border-radius:${oConfig.border_radius}px !important;box-shadow:${sShadowStyle} !important;--ha-card-border-width:${oConfig.border_width}px;--ha-card-border-radius:${oConfig.border_radius}px;--ha-card-border-color:${fnAlpha(sBorder, oConfig.border_opacity)};--ha-card-box-shadow:${sShadowStyle};${sPanelStyles}`;
}

// --- src/topology/strands.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     strandCount
// Date:         2026-12-23
// Return Value: number|null
// Comments:     null preserves legacy automatic groups of three rooms.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function strandCount(vCount)
{
	return ['number', 'string'].includes(typeof vCount) && ['1', '2', '3'].includes(String(vCount)) ? Number(vCount) : null;
}

function strandNumber(vStrand, iCount = 3)
{
	if (!['1', '2', '3'].includes(String(vStrand)) || !['number', 'string'].includes(typeof vStrand)) return null;
	const iStrand = Number(vStrand);
	return Number.isInteger(iStrand) && iStrand >= 1 && iStrand <= 3 ? Math.min(iStrand, iCount) : null;
}

function strandName(oCircuit, iNumber)
{
	const sName = Array.isArray(oCircuit.strand_names) ? oCircuit.strand_names[iNumber - 1] : '';
	return (typeof sName === 'string' ? sName.trim() : '') || htTemplate`Strang ${iNumber}`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     groupStrands
// Date:         2026-12-23
// Return Value: array
// Comments:     Group room references and original emitter indices. A room can
//               span manifolds without duplicating entities or measurements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function groupStrands(oCircuit)
{
	const iCount = strandCount(oCircuit.strand_count);
	const aRooms = oCircuit.rooms || [];
	const aStrands = Array.from({ length: iCount ?? Math.ceil(aRooms.length / 3) }, (_, iIndex) => ({ number: iIndex + 1, name: strandName(oCircuit, iIndex + 1), rooms: [] }));
	aRooms.forEach((oRoom, iRoom) =>
	{
		const iDefault = iCount === null ? Math.floor(iRoom / 3) + 1 : Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iRoomStrand = iCount === null ? iDefault : strandNumber(oRoom.strand, iCount) ?? iDefault;
		const aGroups = new Map();
		oRoom.emitters.forEach((oEmitter, iEmitter) =>
		{
			const iStrand = iCount === null ? iRoomStrand : strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
			if (!aGroups.has(iStrand)) aGroups.set(iStrand, []);
			aGroups.get(iStrand).push(iEmitter);
		});
		if (!aGroups.size) aGroups.set(iRoomStrand, []);
		for (const [iStrand, aEmitters] of aGroups) aStrands[iStrand - 1].rooms.push({ index: iRoom, emitters: aEmitters });
	});
	return aStrands;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     moveStrandItem
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Edit only a cloned circuit. Room moves carry all surfaces;
//               emitter moves change only the selected surface's manifold.
//               Stable order uses the existing room array and insertion target.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function moveStrandItem(oCircuit, oSource, iDestination, iBefore = null)
{
	const iCount = strandCount(oCircuit?.strand_count);
	if (!oCircuit || iCount === null || !Number.isInteger(iDestination) || iDestination < 1 || iDestination > iCount) return false;
	const iRoom = oSource?.room;
	if (!Number.isInteger(iRoom) || iRoom < 0 || iRoom >= oCircuit.rooms.length) return false;
	const oRoom = oCircuit.rooms[iRoom];
	if (oSource.kind === 'emitter')
	{
		const iEmitter = oSource.emitter;
		if (!Number.isInteger(iEmitter) || iEmitter < 0 || iEmitter >= oRoom.emitters.length) return false;
		const oEmitter = oRoom.emitters[iEmitter];
		const iRoomStrand = strandNumber(oRoom.strand, iCount) ?? Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iCurrent = strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
		if (iCurrent === iDestination) return false;
		oEmitter.strand = iDestination === iRoomStrand ? null : iDestination;
		return true;
	}
	if (oSource.kind !== 'room') return false;
	if (iBefore !== null && (!Number.isInteger(iBefore) || iBefore < 0 || iBefore >= oCircuit.rooms.length)) return false;
	// Assign all formerly implicit positions before changing array order.
	oCircuit.rooms.forEach((oEntry, iIndex) => { oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1); });
	const bSplit = oRoom.emitters.some((oEmitter) => strandNumber(oEmitter.strand, iCount) !== null && strandNumber(oEmitter.strand, iCount) !== oRoom.strand);
	if (iBefore === iRoom && oRoom.strand === iDestination && !bSplit) return false;
	oRoom.strand = iDestination;
	for (const oEmitter of oRoom.emitters) oEmitter.strand = null;
	if (iBefore === iRoom) return true;
	const oBefore = iBefore === null ? null : oCircuit.rooms[iBefore];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oBefore === null ? oCircuit.rooms.length : oCircuit.rooms.indexOf(oBefore);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     reorderStrandRoom
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Move a room one position in its strand without changing any
//               emitter assignments (also safe for rooms split across strands).
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function reorderStrandRoom(oCircuit, iStrand, iRoom, iDirection)
{
	if (!oCircuit || strandCount(oCircuit.strand_count) === null || ![-1, 1].includes(iDirection)) return false;
	const aGroups = groupStrands(oCircuit).find((oStrand) => oStrand.number === iStrand)?.rooms;
	const iPosition = aGroups?.findIndex((oGroup) => oGroup.index === iRoom) ?? -1;
	if (iPosition < 0 || !aGroups[iPosition + iDirection]) return false;
	const iOther = aGroups[iPosition + iDirection].index;
	const iCount = strandCount(oCircuit.strand_count);
	oCircuit.rooms.forEach((oEntry, iIndex) => { oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1); });
	const oRoom = oCircuit.rooms[iRoom];
	const oOther = oCircuit.rooms[iOther];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oCircuit.rooms.indexOf(oOther) + (iDirection > 0 ? 1 : 0);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}

// --- src/configuration/normalize.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     normalizeConfig
// Date:         2026-12-23
// Return Value: object
// Comments:     Merge defaults without mutating incoming Lovelace configuration.
//               Preserve empty lists intentionally and reject oversized layouts.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function normalizeConfig(oInput = {})
{
	const oDefaults = createDefaultConfig();
	const oConfig = {
		...oDefaults, ...oInput,
		entities: { ...oDefaults.entities, ...oInput.entities },
		states: { ...oDefaults.states, ...oInput.states },
	};
	normalizeAppearance(oConfig);
	oConfig.language = htNormalizeLanguage(oConfig.language);
	oConfig.fuel_type = normalizeFuelType(oConfig.fuel_type);
	oConfig.show_legend = oConfig.show_legend === true;
	oConfig.show_energy_comparison = oConfig.show_energy_comparison !== false;
	oConfig.show_advisor = oConfig.show_advisor !== false;
	oConfig.advisor_discovery = oConfig.advisor_discovery !== false;
	oConfig.advisor_extra_entities = [...new Set((Array.isArray(oConfig.advisor_extra_entities) ? oConfig.advisor_extra_entities : typeof oConfig.advisor_extra_entities === 'string' ? oConfig.advisor_extra_entities.split(/[\s,;]+/) : []).filter(sId => typeof sId === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(sId)))].join(', ');
	oConfig.allow_controls = oConfig.allow_controls === true;
	oConfig.theme = ['auto', 'light', 'dark'].includes(oConfig.theme) ? oConfig.theme : 'auto';
	const aCircuits = Array.isArray(oInput.circuits) ? oInput.circuits : oDefaults.circuits;
	if (aCircuits.length > MAX_CIRCUITS)
	{
		throw new Error(`Maximal ${MAX_CIRCUITS} Heizkreise in dieser Beta-Version.`);
	}
	oConfig.circuits = aCircuits.map((oCircuit, iCircuit) =>
	{
		const oBase = createCircuit(`Heizkreis ${iCircuit + 1}`);
		const aRooms = Array.isArray(oCircuit?.rooms) ? oCircuit.rooms : oBase.rooms;
		if (aRooms.length > MAX_ROOMS)
		{
			throw new Error(`Maximal ${MAX_ROOMS} Räume je Heizkreis.`);
		}
		const iStrands = strandCount(oCircuit?.strand_count);
		return {
			...oBase, ...oCircuit,
			strand_count: iStrands === null ? 'auto' : String(iStrands),
			strand_names: Array.from({ length: 3 }, (_, iIndex) => typeof oCircuit?.strand_names?.[iIndex] === 'string' && Array.isArray(oCircuit.strand_names) ? Array.from(oCircuit.strand_names[iIndex].trim()).slice(0, 48).join('') : ''),
			rooms: aRooms.map((oRoom, iRoom) =>
			{
				const oBaseRoom = createRoom(`Raum ${iRoom + 1}`);
				const aEmitters = Array.isArray(oRoom?.emitters) ? oRoom.emitters : oBaseRoom.emitters;
				if (aEmitters.length > MAX_EMITTERS)
				{
					throw new Error(`Maximal ${MAX_EMITTERS} Heizflächen je Raum.`);
				}
				return {
					...oBaseRoom, ...oRoom,
					strand: strandNumber(oRoom?.strand, iStrands ?? 3) ?? (iStrands === null ? null : Math.min(iStrands, Math.floor(iRoom / 3) + 1)),
					emitters: aEmitters.map((oEmitter) =>
					{
						const sType = oEmitter?.type === 'floor' ? 'floor' : 'radiator';
						return { ...createEmitter(sType), ...oEmitter, type: sType, strand: strandNumber(oEmitter?.strand, iStrands ?? 3) };
					}),
				};
			}),
		};
	});
	return oConfig;
}

// --- src/process-data/entities.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getEntity
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Read local HA state only; no service or network calls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function getEntity(oHass, sEntity)
{
	if (!sEntity || typeof sEntity !== 'string')
	{
		return null;
	}
	const oEntity = oHass?.states?.[sEntity];
	return oEntity && !['unknown', 'unavailable'].includes(String(oEntity.state).toLowerCase()) ? oEntity : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readMeasurement
// Date:         2026-12-23
// Return Value: object
// Comments:     Keep HA units; the fallback applies only to unitless entities.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readMeasurement(oHass, sEntity, sUnit = '')
{
	const oEntity = getEntity(oHass, sEntity);
	return {
		value: finiteNumber(oEntity?.state),
		unit: String(oEntity?.attributes?.unit_of_measurement ?? sUnit),
		entity: sEntity || '',
	};
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parseBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Unknown is not OFF. Optional exact custom state mappings.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parseBinary(vState, sActive = '', sInactive = '')
{
	const sState = String(vState ?? '').trim().toLowerCase();
	if (['', 'unknown', 'unavailable'].includes(sState))
	{
		return null;
	}
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff)
	{
		return null;
	}
	if (sOn && sState === sOn) return true;
	if (sOff && sState === sOff) return false;
	if (!sOn && ['on', 'true', '1', 'ein', 'an', 'aktiv', 'in betrieb', 'running', 'active', 'heating'].includes(sState)) return true;
	if (!sOff && ['off', 'false', '0', 'aus', 'inaktiv', 'nicht in betrieb', 'außer betrieb', 'inactive', 'stopped', 'idle'].includes(sState)) return false;
	return null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readBinary
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Decode configured entity's current state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readBinary(oHass, sEntity, sActive = '', sInactive = '')
{
	return parseBinary(getEntity(oHass, sEntity)?.state, sActive, sInactive);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readHeatingEnabled
// Date:         2026-12-23
// Return Value: boolean|null
// Comments:     Read heating permission, not the current hvac_action. Explicit
//               mappings take precedence; ambiguous auto mode stays unknown.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readHeatingEnabled(oHass, sEntity, sActive = '', sInactive = '')
{
	const oEntity = getEntity(oHass, sEntity);
	const sState = String(oEntity?.state ?? '').trim().toLowerCase();
	const bBinary = parseBinary(sState, sActive, sInactive);
	if (bBinary !== null || !String(sEntity).startsWith('climate.')) return bBinary;
	const sOn = String(sActive ?? '').trim().toLowerCase();
	const sOff = String(sInactive ?? '').trim().toLowerCase();
	if (sOn && sOff && sOn === sOff) return null;
	// ViCare exposes auto/off as HVAC modes and the heating permission as
	// active_vicare_mode. Never use a stale attribute on an unavailable entity.
	if (!sOn && !sOff && ['auto', 'heat', 'heat_cool'].includes(sState))
	{
		const sViCareMode = String(oEntity?.attributes?.active_vicare_mode ?? '').trim().toLowerCase();
		if (sViCareMode === 'heating') return true;
		if (sViCareMode === 'standby') return false;
	}
	if (!sOn && ['heat', 'heat_cool'].includes(sState)) return true;
	if (!sOff && ['cool', 'dry', 'fan_only'].includes(sState)) return false;
	return null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowLitresPerHour
// Date:         2026-12-23
// Return Value: number|null
// Comments:     Convert known volume-flow units; reject unsupported units.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function flowLitresPerHour(oMeasurement)
{
	if (oMeasurement?.value === null || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0)
	{
		return null;
	}
	const sUnit = String(oMeasurement.unit).toLowerCase().replace(/\s/g, '').replace(/³/g, '3').replace(/ℓ/g, 'l');
	const oFactors = { 'l/h': 1, 'l/min': 60, 'l/s': 3600, 'm3/h': 1000, 'm3/min': 60000, 'm3/s': 3600000, 'ml/s': 3.6 };
	return Object.hasOwn(oFactors, sUnit) ? oMeasurement.value * oFactors[sUnit] : null;
}

// --- src/process-data/energy-history.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Daily consumption history. HA's configured time zone determines calendar
// days; a wall-clock comparison is not a fixed 24-hour subtraction.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyClock(iTime, oFormat)
{
	const oParts = Object.fromEntries(oFormat.formatToParts(iTime).filter(oPart => oPart.type !== 'literal').map(oPart => [oPart.type, Number(oPart.value)]));
	return Date.UTC(oParts.year, oParts.month - 1, oParts.day, oParts.hour, oParts.minute, oParts.second);
}

// Find exact local time, using the earlier occurrence in a repeated hour.
// A nonexistent clock time (spring transition) is deliberately unavailable.
function energyLocalTime(iWall, oFormat)
{
	const aOffsets = new Set([-36, -12, 0, 12, 36].map(iHour =>
	{
		const iProbe = iWall + iHour * 3600000;
		return energyClock(iProbe, oFormat) - iProbe;
	}));
	const aMatches = [...aOffsets].map(iOffset => iWall - iOffset).filter(iTime => energyClock(iTime, oFormat) === iWall);
	return aMatches.length ? Math.min(...aMatches) : null;
}

function energyDay(iNow, sZone)
{
	try
	{
		const oFormat = new Intl.DateTimeFormat('en-GB', { timeZone: sZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
		const iWall = energyClock(iNow, oFormat);
		const iMidnight = Math.floor(iWall / 86400000) * 86400000;
		const iToday = energyLocalTime(iMidnight, oFormat);
		const iYesterday = energyLocalTime(iMidnight - 86400000, oFormat);
		if (iToday === null || iYesterday === null) return null;
		const iCutoff = energyLocalTime(iWall - 86400000, oFormat);
		const sTime = new Date(iWall).toISOString().slice(11, 16);
		return { today: iToday, yesterday: iYesterday, cutoff: iCutoff, time: sTime };
	}
	catch (oError)
	{
		return null;
	}
}

function energyHistoryPath(aEntities, oDay)
{
	// Include a small interval before midnight so a synthetic opening state
	// from the preceding day cannot masquerade as a recorded daily value.
	const sStart = new Date(oDay.yesterday - 1000).toISOString();
	const sEnd = new Date(oDay.today).toISOString();
	return `history/period/${encodeURIComponent(sStart)}?filter_entity_id=${encodeURIComponent(aEntities.join(','))}&end_time=${encodeURIComponent(sEnd)}`;
}

function parseEnergyHistory(vHistory, aEntities, oDay)
{
	if (!Array.isArray(vHistory) || vHistory.some(vRow => !Array.isArray(vRow))) throw new Error(htText('Ungültiger HA-Verlauf'));
	const oHistory = new Map(aEntities.map(sId => [sId, []]));
	for (const aRows of vHistory)
	{
		for (const oRow of aRows)
		{
			if (!oHistory.has(oRow?.entity_id)) continue;
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime < oDay.yesterday || iTime >= oDay.today) continue;
			oHistory.get(oRow.entity_id).push({ time: iTime, value: finiteNumber(oRow.state), unit: String(oRow.attributes?.unit_of_measurement ?? '') });
		}
	}
	for (const aRows of oHistory.values()) aRows.sort((oA, oB) => oA.time - oB.time);
	return oHistory;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     energyDeltaDigits / roundEnergy
// Comments:     Keep small electricity differences visible; round signed
//               values symmetrically and suppress negative zero.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function energyDeltaDigits(sUnit)
{
	return String(sUnit).trim().toLowerCase() === 'kwh' ? 3 : 2;
}

function roundEnergy(dValue, iDigits)
{
	const iScale = 10 ** iDigits;
	const dRounded = Math.round(Math.abs(dValue) * iScale) / iScale;
	return dRounded === 0 ? 0 : Math.sign(dValue) * dRounded;
}

function compareEnergy(oMeasurement, oState, aHistory, oDay)
{
	if (!oDay || oDay.cutoff === null || !Array.isArray(aHistory) || !Number.isFinite(oMeasurement?.value) || oMeasurement.value < 0 || !oMeasurement.unit) return null;
	const iCurrent = Date.parse(oState?.last_updated || oState?.last_changed);
	if (!Number.isFinite(iCurrent) || iCurrent < oDay.today) return null;
	const oPrevious = aHistory.findLast(oRow => oRow.time <= oDay.cutoff);
	if (!oPrevious || !Number.isFinite(oPrevious.value) || oPrevious.value < 0 || oPrevious.unit !== oMeasurement.unit) return null;
	const dDelta = oMeasurement.value - oPrevious.value;
	if (!Number.isFinite(dDelta)) return null;
	const dRounded = roundEnergy(dDelta, energyDeltaDigits(oMeasurement.unit));
	const dPercent = oPrevious.value === 0 ? null : dDelta / oPrevious.value * 100;
	return { previous: oPrevious.value, delta: dRounded, percent: Number.isFinite(dPercent) ? roundEnergy(dPercent, 1) : null, unit: oMeasurement.unit, time: oDay.time, sample: oPrevious.time };
}

function energyComparisonLabel(oComparison)
{
	if (!oComparison) return { text: htText('Vortag: —'), kind: 'neutral', title: htText('Kein gültiger Vergleichswert zur gleichen Uhrzeit am Vortag verfügbar.') };
	const fnSigned = (dValue, iDigits) => `${dValue > 0 ? '+' : dValue < 0 ? '−' : ''}${new Intl.NumberFormat(htLocale(), { maximumFractionDigits: iDigits }).format(Math.abs(dValue))}`;
	const iDigits = energyDeltaDigits(oComparison.unit);
	const sDelta = `${fnSigned(oComparison.delta, iDigits)} ${oComparison.unit}`;
	const sPercent = oComparison.percent === null ? '— %' : `${fnSigned(oComparison.percent, 1)} %`;
	return { text: `${sDelta} (${sPercent})`, kind: (oComparison.delta || oComparison.percent) > 0 ? 'more' : (oComparison.delta || oComparison.percent) < 0 ? 'less' : 'neutral', title: htTemplate`Gestern bis ${oComparison.time} Uhr: ${formatValue({ value: oComparison.previous, unit: oComparison.unit }, iDigits)} · Heute minus gestern: ${sDelta} (${sPercent})${oComparison.percent === null ? htText(' · Prozent bei Referenzwert 0 nicht definiert') : ''}` };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight request per card, both sensors batched. Daily snapshots are
// refreshed hourly (retry failures/empty history after five minutes), while
// the comparison is evaluated locally every minute. No service writes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class EnergyHistory
{
	constructor(fnChanged, fnNow = Date.now)
	{
		this._fnChanged = fnChanged;
		this._fnNow = fnNow;
		this.clear();
	}

	clear()
	{
		this._sKey = '';
		this._oHistory = null;
		this._oRequest = null;
		this._iRetry = 0;
		this._sDayKey = '';
		this._oDay = null;
	}

	update(oConfig, oHass, bEnabled)
	{
		if (!bEnabled || !oConfig.show_energy_comparison || typeof oHass?.callApi !== 'function')
		{
			this.clear();
			return null;
		}
		const aEntities = [...new Set([oConfig.entities.gas_today, oConfig.entities.electricity_today].filter(sId => typeof sId === 'string' && sId.includes('.')))].sort();
		const sZone = oHass.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
		const iNow = this._fnNow();
		const iMinute = Math.floor(iNow / 60000) * 60000;
		const sDayKey = `${sZone}:${iMinute}`;
		if (this._sDayKey !== sDayKey)
		{
			this._oDay = energyDay(iMinute, sZone);
			this._sDayKey = sDayKey;
		}
		const oDay = this._oDay;
		if (!aEntities.length || !oDay)
		{
			this.clear();
			return null;
		}
		const sKey = JSON.stringify([sZone, oDay.yesterday, aEntities]);
		if (sKey !== this._sKey)
		{
			this.clear();
			this._sKey = sKey;
			this._sDayKey = sDayKey;
			this._oDay = oDay;
		}
		if (!this._oRequest && iNow >= this._iRetry)
		{
			const oRequest = {};
			this._oRequest = oRequest;
			// Store the token before starting the async call, including sync errors.
			Promise.resolve().then(() => this._oRequest === oRequest ? oHass.callApi('GET', energyHistoryPath(aEntities, oDay)) : null).then(vResult =>
			{
				if (this._oRequest !== oRequest) return;
				this._oHistory = parseEnergyHistory(vResult, aEntities, oDay);
				this._iRetry = this._fnNow() + ([...this._oHistory.values()].some(aRows => !aRows.length) ? 300000 : 3600000);
			}).catch(() =>
			{
				if (this._oRequest !== oRequest) return;
				this._oHistory = null;
				this._iRetry = this._fnNow() + 300000;
			}).finally(() =>
			{
				if (this._oRequest !== oRequest) return;
				this._oRequest = null;
				this._fnChanged();
			});
		}
		return { day: oDay, history: this._oHistory };
	}
}

// --- src/process-data/thermostat.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readThermostat
// Date:         2026-12-23
// Return Value: object
// Comments:     A heating request is not a measured valve position or flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readThermostat(oHass, sEntity)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes ?? {};
	const dActual = finiteNumber(oAttributes.current_temperature);
	const dTarget = finiteNumber(oAttributes.temperature);
	const sMode = String(oEntity?.state ?? '').toLowerCase();
	const sAction = String(oAttributes.hvac_action ?? '').toLowerCase();
	const sUnit = String(oAttributes.temperature_unit || oHass?.config?.unit_system?.temperature || '°C');
	let sStatus = htText('Unbekannt');
	let sKind = 'unknown';
	if (sMode === 'off' || sAction === 'off' || sAction === 'idle' || sMode === 'cool')
	{
		sStatus = htText('Keine Anforderung');
		sKind = 'off';
	}
	else if (sAction === 'heating')
	{
		sStatus = htText('Heizanforderung');
		sKind = 'request';
	}
	else if (['', 'unknown', 'unavailable'].includes(sAction) && ['heat', 'auto'].includes(sMode) && dActual !== null && dTarget !== null)
	{
		const dDeadband = sUnit.includes('F') ? REQUEST_DEADBAND * 1.8 : REQUEST_DEADBAND;
		const bDemand = dTarget - dActual >= dDeadband;
		sStatus = bDemand ? htText('Bedarf (geschätzt)') : htText('Kein Bedarf (geschätzt)');
		sKind = bDemand ? 'estimate' : 'off';
	}
	return { actual: { value: dActual, unit: sUnit, entity: sEntity }, target: { value: dTarget, unit: sUnit, entity: sEntity }, status: sStatus, kind: sKind, entity: sEntity };
}

// --- src/controls/parameters.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readParameter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read a configured scalar setting. Allow only explicit HA numeric
//               services with valid, entity-provided bounds and step metadata.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readParameter(oHass, sEntity, sUnit = '', sKind = 'number', bEnabled = false)
{
	const oEntity = getEntity(oHass, sEntity);
	const oAttributes = oEntity?.attributes || {};
	const sDomain = String(sEntity || '').split('.')[0];
	const bTemperature = (sKind === 'room' && sDomain === 'climate') || (sKind === 'storage' && sDomain === 'water_heater');
	const dValue = finiteNumber(bTemperature ? oAttributes.temperature : oEntity?.state);
	const oResult = { entity: sEntity || '', value: dValue, unit: String(oAttributes.unit_of_measurement ?? sUnit), write: null };
	if (!bEnabled || !oEntity || dValue === null || typeof oHass?.callService !== 'function') return oResult;
	const bNumber = ['number', 'input_number'].includes(sDomain);
	// Never change HVAC mode or attempt to edit a dual setpoint climate entity.
	if (!bNumber && (!bTemperature || !(Number(oAttributes.supported_features) & 1) || oEntity.state === 'heat_cool')) return oResult;
	const sService = bNumber ? 'set_value' : 'set_temperature';
	if (!oHass.services?.[sDomain]?.[sService]) return oResult;
	const dMin = finiteNumber(bNumber ? oAttributes.min : oAttributes.min_temp);
	const dMax = finiteNumber(bNumber ? oAttributes.max : oAttributes.max_temp);
	const dStep = finiteNumber(bNumber ? oAttributes.step : oAttributes.target_temp_step);
	if ([dMin, dMax, dStep].some((dNumber) => dNumber === null) || dStep <= 0 || dMin >= dMax || dValue < dMin || dValue > dMax) return oResult;
	oResult.write = { domain: sDomain, service: sService, field: bNumber ? 'value' : 'temperature', min: dMin, max: dMax, step: dStep };
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterChange
// Date:         2026-12-23
// Return Value: object|null
// Comments:     Advance one supported step relative to the minimum. Reject
//               out-of-bounds requests rather than sending invalid values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parameterChange(oParameter, iDirection)
{
	const oWrite = oParameter?.write;
	if (!oWrite || oParameter.pending || ![-1, 1].includes(iDirection) || !Number.isFinite(oParameter.value)) return null;
	const dIndex = (oParameter.value - oWrite.min) / oWrite.step;
	const iNext = iDirection > 0 ? Math.floor(dIndex + 1e-8) + 1 : Math.ceil(dIndex - 1e-8) - 1;
	const dValue = Number((oWrite.min + iNext * oWrite.step).toFixed(10));
	if (dValue < oWrite.min || dValue > oWrite.max || dValue === oParameter.value) return null;
	return { domain: oWrite.domain, service: oWrite.service, data: { entity_id: oParameter.entity, [oWrite.field]: dValue }, value: dValue };
}

// --- src/process-data/model.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveEmitter
// Date:         2026-12-23
// Return Value: object
// Comments:     Read climate or legacy floor switch; an optional real output
//               takes priority over an inferred heating request.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function deriveEmitter(oEmitter, oHass)
{
	const bClimate = oEmitter.type === 'radiator' || String(oEmitter.entity).startsWith('climate.');
	const oThermostat = bClimate ? readThermostat(oHass, oEmitter.entity) : {};
	const sSwitch = oEmitter.type === 'floor' ? (oEmitter.switch_entity || (!bClimate ? oEmitter.entity : '')) : '';
	// A physical emitter is independent of its optional electronic monitoring.
	if (!(typeof oEmitter.entity === 'string' && oEmitter.entity.trim()) && !(typeof sSwitch === 'string' && sSwitch.trim()))
	{
		return { ...oEmitter, kind: 'unmonitored', status: htText('Nicht überwacht') };
	}
	const bSwitch = readBinary(oHass, sSwitch, oEmitter.active_value, oEmitter.inactive_value);
	const oResult = { ...oEmitter, kind: 'unknown', status: htText('Unbekannt'), ...oThermostat };
	if (bSwitch !== null)
	{
		oResult.kind = bSwitch ? 'request' : 'off';
		oResult.status = bSwitch ? htText('Schaltausgang EIN') : htText('Schaltausgang AUS');
	}
	return oResult;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     selectRoomMeasurement
// Date:         2026-12-23
// Return Value: object|undefined
// Comments:     Prefer a valid radiator reading independently of array order.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function selectRoomMeasurement(aEmitters, sKey)
{
	const fnValid = (oEmitter) => Number.isFinite(oEmitter[sKey]?.value);
	return (aEmitters.find((oEmitter) => oEmitter.type === 'radiator' && fnValid(oEmitter)) || aEmitters.find(fnValid))?.[sKey];
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     readPlantAvailability
// Date:         2026-12-23
// Return Value: object
// Comments:     Report unavailable configured plant data, independently of
//               room thermostats. Unconfigured optional inputs are not faults.
//               HA availability is not proof of a communication diagnosis.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function readPlantAvailability(oConfig, oHass)
{
	const oFuel = fuelLabels(oConfig.fuel_type);
	const oLabels = {
		heating_enabled: htText('Raumheizung'), burner: oFuel.burner, burner_modulation: oFuel.modulation,
		pump: htText('Pumpe'), pump_modulation: htText('Pumpenmodulation'), flow: htText('Volumenstrom'),
		supply: htText('Vorlauf'), return: htText('Rücklauf'), pressure: htText('Anlagendruck'),
		outdoor: htText('Außentemperatur'), gas_today: oFuel.consumption, electricity_today: htText('Stromverbrauch'),
	};
	if (oConfig.show_storage) Object.assign(oLabels, { charge: htText('Speicherladung'), storage_temperature: htText('Speichertemperatur'), storage_target: htText('Speicher-Sollwert') });
	const aConfigured = Object.entries(oLabels).filter(([sKey]) => oConfig.entities[sKey]);
	const aMissing = aConfigured.filter(([sKey]) => !getEntity(oHass, oConfig.entities[sKey])).map(([, sLabel]) => sLabel);
	const sState = !aConfigured.length ? 'unconfigured' : !aMissing.length ? 'ok' : aMissing.length === aConfigured.length ? 'unavailable' : 'partial';
	return { state: sState, missing: aMissing };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     deriveProcessData
// Date:         2026-12-23
// Return Value: object
// Comments:     Independent burner, pump and hydraulic states. The route is a
//               model of a changeover system, not a measured branch flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function deriveProcessData(oConfig, oHass)
{
	const oE = oConfig.entities;
	const oS = oConfig.states;
	const sTemperatureUnit = oHass?.config?.unit_system?.temperature || '°C';
	const fnMeasure = (sKey, sUnit = '') => readMeasurement(oHass, oE[sKey], sUnit);
	const fnSwitch = (sKey) => readBinary(oHass, oE[sKey], oS[`${sKey}_active`], oS[`${sKey}_inactive`]);
	const bBurner = fnSwitch('burner');
	const bPump = fnSwitch('pump');
	const bCharge = oConfig.show_storage ? fnSwitch('charge') : false;
	const oFlow = fnMeasure('flow', 'l/h');
	const dFlow = flowLitresPerHour(oFlow);
	const bFlow = dFlow === null ? null : dFlow > FLOW_THRESHOLD;
	const sRoute = bCharge === true ? 'storage' : bCharge === false ? 'heating' : 'unknown';
	let sStatus = htText('Betriebszustand unbekannt');
	if (bCharge === true) sStatus = bFlow === false ? htText('WW-Ladung · kein Durchfluss') : htText('Warmwasserladung');
	else if (bCharge === null && bFlow === true) sStatus = htText('Durchfluss · Ziel unbekannt');
	else if (bFlow === true && bCharge === false) sStatus = htText('Heizkreislauf aktiv');
	else if (bFlow === false) sStatus = htText('Kein gemessener Durchfluss');
	else if (bPump === true) sStatus = htText('Pumpe läuft · Durchfluss unbekannt');
	else if (bPump === false && bBurner === false) sStatus = htText('Aggregate aus · Durchfluss unbekannt');
	const aCircuits = oConfig.circuits.map((oCircuit) =>
	{
		const oCircuitFlow = readMeasurement(oHass, oCircuit.flow_entity, 'l/h');
		const dCircuitFlow = flowLitresPerHour(oCircuitFlow);
		return {
			name: oCircuit.name,
			strand_count: oCircuit.strand_count,
			strand_names: oCircuit.strand_names,
			parameters: {
				room: readParameter(oHass, oCircuit.room_target_entity, sTemperatureUnit, 'room', oConfig.allow_controls),
				level: readParameter(oHass, oCircuit.level_entity, 'K', 'number', oConfig.allow_controls),
				slope: readParameter(oHass, oCircuit.slope_entity, '', 'number', oConfig.allow_controls),
			},
			pump: readBinary(oHass, oCircuit.pump_entity, oCircuit.pump_active_value, oCircuit.pump_inactive_value),
			pumpEntity: oCircuit.pump_entity,
			flow: oCircuitFlow,
			flowLph: dCircuitFlow,
			supply: readMeasurement(oHass, oCircuit.supply_entity, sTemperatureUnit),
			return: readMeasurement(oHass, oCircuit.return_entity, sTemperatureUnit),
			rooms: oCircuit.rooms.map((oRoom) =>
			{
				const aEmitters = oRoom.emitters.map((oEmitter) => deriveEmitter(oEmitter, oHass));
				const oActualThermostat = selectRoomMeasurement(aEmitters, 'actual');
				const oTargetThermostat = selectRoomMeasurement(aEmitters, 'target');
				return {
					name: oRoom.name,
					strand: oRoom.strand,
					actual: oRoom.temperature_entity ? readMeasurement(oHass, oRoom.temperature_entity, sTemperatureUnit) : oActualThermostat,
					target: oRoom.target_entity ? readMeasurement(oHass, oRoom.target_entity, sTemperatureUnit) : oTargetThermostat,
					emitters: aEmitters,
				};
			}),
		};
	});
	return {
		plantAvailability: readPlantAvailability(oConfig, oHass),
		heatingEnabled: readHeatingEnabled(oHass, oE.heating_enabled, oS.heating_enabled_active, oS.heating_enabled_inactive), burner: bBurner, pump: bPump, charge: bCharge, route: sRoute, flowing: bFlow, flowLph: dFlow, status: sStatus,
		burnerModulation: fnMeasure('burner_modulation', '%'), pumpModulation: fnMeasure('pump_modulation', '%'),
		flow: oFlow, supply: fnMeasure('supply', sTemperatureUnit), return: fnMeasure('return', sTemperatureUnit),
		pressure: fnMeasure('pressure', 'bar'), outdoor: fnMeasure('outdoor', sTemperatureUnit),
		storageTemperature: fnMeasure('storage_temperature', sTemperatureUnit), storageTarget: readParameter(oHass, oE.storage_target, sTemperatureUnit, 'storage', oConfig.allow_controls),
		gas: fnMeasure('gas_today'), electricity: fnMeasure('electricity_today'), circuits: aCircuits,
	};
}

// --- src/analysis/history.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Analysis: bounded, read-only Recorder access using the logged-in
// HA session. Discover relevant live entities, without guessing their roles.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const ADVISOR_DAY = 86400000;
const ADVISOR_LIMIT = 300;
const iAdvisorRowsLimit = 350000;

function advisorDiscoveryRole(sId, oState)
{
	const oAttr = oState?.attributes || {};
	const sClass = String(oAttr.device_class || '').toLowerCase();
	const sLabel = `${sId} ${oAttr.friendly_name || ''}`.toLowerCase();
	const sDomain = sId.split('.')[0];
	if (sDomain === 'binary_sensor' && (sClass === 'window' || /fenster|window/.test(sLabel))) return 'window';
	if (sDomain === 'sensor' && (sClass === 'irradiance' || /solarstrahlung|sonneneinstrahlung|irradiance/.test(sLabel))) return 'solar';
	if (sDomain === 'sensor' && sClass === 'humidity') return 'humidity';
	if (sDomain === 'sensor' && sClass === 'temperature') return 'temperature';
	if (sDomain === 'climate') return 'climate';
	if (['sensor', 'binary_sensor', 'number', 'input_number', 'switch', 'water_heater'].includes(sDomain) && /heiz|heating|vitodens|vicare|viessmann|boiler|brenner|burner|radiator|thermostat|vorlauf|rücklauf|ruecklauf|warmwasser|hot.?water|dhw|hydraul|volumenstrom|circulation|pumpen|heizkurve|heating.?curve|gasverbrauch|gas_consumption|ölverbrauch|oelverbrauch|oil_consumption|pelletverbrauch|pellet_consumption|holzverbrauch|wood_consumption|brennstoffverbrauch|fuel_consumption/.test(sLabel)) return 'context';
	return '';
}

function advisorInventory(oConfig, oHass)
{
	const oStates = oHass?.states || {};
	const oEntries = new Map();
	const fnAdd = (sId, sRole, bConfigured) =>
	{
		if (typeof sId !== 'string' || !/^[a-z_]+\.[a-z0-9_]+$/.test(sId)) return;
		if (!oEntries.has(sId)) oEntries.set(sId, { id: sId, name: String(oStates[sId]?.attributes?.friendly_name || sId), roles: [], configured: bConfigured });
		const oEntry = oEntries.get(sId);
		if (!oEntry.roles.includes(sRole)) oEntry.roles.push(sRole);
	};
	for (const [sKey, sId] of Object.entries(oConfig.entities || {})) fnAdd(sId, sKey, true);
	for (const oCircuit of oConfig.circuits || [])
	{
		for (const sKey of ['pump_entity', 'flow_entity', 'supply_entity', 'return_entity', 'room_target_entity', 'level_entity', 'slope_entity']) fnAdd(oCircuit[sKey], sKey, true);
		for (const oRoom of oCircuit.rooms || [])
		{
			fnAdd(oRoom.temperature_entity, 'room_temperature', true);
			fnAdd(oRoom.target_entity, 'room_target', true);
			for (const oEmitter of oRoom.emitters || [])
			{
				fnAdd(oEmitter.entity, 'emitter', true);
				fnAdd(oEmitter.switch_entity, 'output', true);
			}
		}
	}
	for (const sId of String(oConfig.advisor_extra_entities || '').split(/[\s,;]+/)) fnAdd(sId, 'manual_context', true);
	if (oConfig.advisor_discovery !== false)
	{
		for (const [sId, oState] of Object.entries(oStates).sort(([sA], [sB]) => sA.localeCompare(sB)))
		{
			const sRole = advisorDiscoveryRole(sId, oState);
			if (sRole) fnAdd(sId, sRole, false);
		}
	}
	const aAll = [...oEntries.values()];
	// Prioritize explicitly assigned entities and context needed by the engine.
	const fnPriority = oEntry => oEntry.configured ? 0 : oEntry.roles.some(sRole => ['window','solar'].includes(sRole)) ? 1 : 2;
	aAll.sort((oA, oB) => fnPriority(oA) - fnPriority(oB));
	return { entries: aAll.slice(0, ADVISOR_LIMIT), omitted: Math.max(0, aAll.length - ADVISOR_LIMIT), criticalOmitted: aAll.slice(ADVISOR_LIMIT).filter(o => fnPriority(o) < 2).length }; 
}

function advisorHistoryPath(aIds, iStart, iEnd)
{
	// Do not request minimal_response or no_attributes: climate actual/target
	// temperatures and HVAC mode are historical attributes, not current values.
	return `history/period/${encodeURIComponent(new Date(iStart).toISOString())}?filter_entity_id=${encodeURIComponent(aIds.join(','))}&end_time=${encodeURIComponent(new Date(iEnd).toISOString())}`;
}

function advisorAppendHistory(oMap, vRows, aIds, iStart, iEnd)
{
	if (!Array.isArray(vRows) || vRows.some(vRow => !Array.isArray(vRow))) throw new Error('Ungültige History-Antwort');
	const oAllowed = new Set(aIds);
	let iCount = 0;
	// Each independently fetched window needs its own opening state. Missing
	// windows must not inherit values from older recorder chunks.
	for (const sId of aIds) oMap.get(sId).push({ time: iStart, state: 'unknown', unit: '', synthetic: true });
	for (const aRows of vRows)
	{
		for (const oRow of aRows)
		{
			if (!oAllowed.has(oRow?.entity_id)) continue;
			const iTime = Date.parse(oRow.last_updated || oRow.last_changed);
			if (!Number.isFinite(iTime) || iTime >= iEnd) continue;
			const oAttrs = oRow.attributes || {};
			// Store only the analysis attributes, never arbitrary HA metadata.
			const oPoint = { time: Math.max(iTime, iStart), state: String(oRow.state ?? ''), unit: String(oAttrs.unit_of_measurement ?? ''), actual: finiteNumber(oAttrs.current_temperature), target: finiteNumber(oAttrs.temperature), action: String(oAttrs.hvac_action ?? ''), tempUnit: String(oAttrs.temperature_unit ?? ''), vicareMode: String(oAttrs.active_vicare_mode ?? '') };
			oMap.get(oRow.entity_id).push(oPoint);
			iCount++;
		}
	}
	return iCount;
}

// Return the last recorded state at or before the timestamp; unknown states
// remain unknown. Recorder histories are change-driven, not sample-driven.
function advisorAt(aPoints, iTime)
{
	let iLow = 0, iHigh = aPoints?.length || 0;
	while (iLow < iHigh)
	{
		const iMid = (iLow + iHigh) >>> 1;
		if (aPoints[iMid].time <= iTime) iLow = iMid + 1;
		else iHigh = iMid;
	}
	return iLow ? aPoints[iLow - 1] : null;
}

function advisorValid(oPoint)
{
	return !!oPoint && !['', 'unknown', 'unavailable'].includes(oPoint.state.toLowerCase());
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// One in-flight analysis per card. Batches of 20 IDs and one day. Explicit
// requests only, Preserve the previous complete report until a new request succeeds.
// Limits fail closed: never silently analyze a truncated core load.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class AdvisorHistory
{
	constructor(fnChanged, fnNow = Date.now)
	{
		this._fnChanged = fnChanged;
		this._fnNow = fnNow;
		this.clear();
	}

	clear()
	{
		this._oToken = null;
		this.result = null;
		this.status = 'idle';
		this.progress = '';
		this.phase = '';
		this.error = '';
	}

	cancel()
	{
		if (this.status === 'loading') { this._oToken=null;this.status=this.result?'ready':'idle';this.progress='';this.phase='';this.error=''; }
	}

	async _fetch(oHass, sPath)
	{
		let iTimer;
		try
		{
			return await Promise.race([Promise.resolve().then(() => oHass.callApi('GET', sPath)), new Promise((_, fnReject) => { iTimer = setTimeout(() => fnReject(new Error('History timeout')), 45000); })]);
		}
		finally { clearTimeout(iTimer); }
	}

	async load(oConfig, oHass, iDays)
	{
		if (this.status === 'loading') return;
		const oInventory = advisorInventory(oConfig, oHass);
		const aIds = oInventory.entries.map(oEntry => oEntry.id);
		const iNow = this._fnNow();
		this.error='';this.progress='';this.phase='';
		if (![1, 7, 30].includes(iDays) || typeof oHass?.callApi !== 'function' || !aIds.length)
		{
			this.status = 'error';
			this.error = 'Keine zugeordneten Datenquellen oder kein HA-History-Zugriff verfügbar.';
			this._fnChanged();
			return;
		}
		const oToken = {};
		this._oToken = oToken;
		this.status = 'loading';
		this.phase = 'reading';
		const iEnd = iNow;
		const iStart = iEnd - iDays * ADVISOR_DAY;
		const oMap = new Map(aIds.map(sId => [sId, []]));
		const iTotal = iDays * (Math.ceil(oInventory.entries.filter(o => o.configured || o.roles.some(s => ['window','solar'].includes(s))).length / 20) + Math.ceil(oInventory.entries.filter(o => !o.configured && !o.roles.some(s => ['window','solar'].includes(s))).length / 20));
		let iDone = 0, iRows = 0;
		this.progress = `0 / ${iTotal}`;
		this._fnChanged();
		try
		{
			// Complete all essential signals before fetching optional context. If a
			// context-only batch hits the budget or is unavailable, discard that
			// entire batch (all days); never discard essential data silently.
			const fnCore = o => o.configured || o.roles.some(s => ['window','solar'].includes(s));
			const aCore = oInventory.entries.filter(fnCore).map(o => o.id);
			const aExtra = oInventory.entries.filter(o => !fnCore(o)).map(o => o.id);
			const aBatches = [];
			for (const [aGroup,bCore] of [[aCore,true],[aExtra,false]])
				for (let i = 0; i < aGroup.length; i += 20) aBatches.push({ ids: aGroup.slice(i,i+20), core:bCore });
			const iPackages = aBatches.length * iDays;
			let bSkipContext = false;
			for (const oBatch of aBatches)
			{
				if (this._oToken !== oToken) return;
				let iBatchRows = 0;
				try
				{
					if (bSkipContext && !oBatch.core) throw new Error('Context limit');
					for (let iFrom = iStart; iFrom < iEnd; iFrom += ADVISOR_DAY)
					{
						if (this._oToken !== oToken) return;
						const iTo = Math.min(iFrom + ADVISOR_DAY, iEnd);
						const vResult = await this._fetch(oHass, advisorHistoryPath(oBatch.ids, iFrom, iTo));
						if (this._oToken !== oToken) return;
						iBatchRows += advisorAppendHistory(oMap, vResult, oBatch.ids, iFrom, iTo);
						if (iRows + iBatchRows > iAdvisorRowsLimit) throw new Error('Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.');
						this.progress = `${++iDone} / ${iPackages}`;
						this._fnChanged();
					}
					iRows += iBatchRows;
				}
				catch (oError)
				{
					if (this._oToken !== oToken) return;
					if (oBatch.core) throw oError;
					bSkipContext = true;
					for (const sId of oBatch.ids) oMap.delete(sId);
					oInventory.omitted += oBatch.ids.length;
				}
			}
			// Paint the processing status before sorting and synchronous metric calculation.
			this.phase = 'processing';
			this._fnChanged();
			await new Promise(fnResolve => setTimeout(fnResolve, 40));
			if (this._oToken !== oToken) return;
			oInventory.entries = oInventory.entries.filter(o => oMap.has(o.id));
			for (const [sId, aPoints] of oMap)
			{
				aPoints.sort((oA, oB) => oA.time - oB.time);
				// The actual opening state supersedes the same-time missing marker.
				oMap.set(sId, aPoints.filter((oPoint, iIndex) => aPoints[iIndex + 1]?.time !== oPoint.time));
			}
			this.result = { start: iStart, end: iEnd, inventory: oInventory, history: oMap, rows: iRows };
			this.status = 'ready';
		}
		catch (oError)
		{
			if (this._oToken !== oToken) return;
			this.status = 'error';
			this.error = oError?.message === 'Datenlimit erreicht. Bitte kürzeren Zeitraum wählen.' ? oError.message : 'HA-Historie konnte nicht vollständig gelesen werden. Zugriff, Recorder und Zeitraum prüfen.';
		}
		finally
		{
			if (this._oToken === oToken)
			{
				this._oToken = null;
				this.phase = '';
				this.progress = '';
				this._fnChanged();
			}
		}
	}
}

// --- src/analysis/metrics.js ---
// Read-only change-driven statistics. Never interpolate through unknown states.
const HOUR = 3600000;
const MINUTE = 60000;
const analysisNum = p => advisorValid(p) ? finiteNumber(p.state) : null;
const analysisRound = (v, n=2) => Number.isFinite(v) ? Number(v.toFixed(n)) : null;
const analysisPercent = p => { const v=analysisNum(p); return p?.unit==='%' && v>=0 && v<=100 && v!==null ? v:null; };
const analysisFlow = p => flowLitresPerHour({value:analysisNum(p),unit:p?.unit});
function analysisTemp(p, field, fallback)
{
	if(!advisorValid(p)) return null;
	const v=field ? p[field] : analysisNum(p);
	const u=(field?p.tempUnit:p.unit)||fallback;
	return Number.isFinite(v) ? (['°C','C'].includes(u)?v:['°F','F'].includes(u)?(v-32)/1.8:null):null;
}
function analysisBinary(p, config, key)
{
	return advisorValid(p)?parseBinary(p.state,config.states?.[key+'_active'],config.states?.[key+'_inactive']):null;
}
// All changes in participating signals define intervals. Initial value is
// evaluated at the requested boundary, not the beginning of the loaded history.
function analysisSegments(result, ids, from, to, fn)
{
	const a=[...new Set(ids.filter(Boolean))];
	const times=new Set([from,to]);
	for(const id of a) for(const p of result.history.get(id)||[]) if(p.time>from&&p.time<to) times.add(p.time);
	const t=[...times].sort((a,b)=>a-b);
	for(let i=0;i<t.length-1;i++) fn(id=>advisorAt(result.history.get(id),t[i]),t[i+1]-t[i],t[i]);
}
function analysisAccumulator()
{
	let ms=0,sum=0,min=Infinity,max=-Infinity;
	return {add(v,d){if(Number.isFinite(v)&&d>0){ms+=d;sum+=v*d;min=Math.min(min,v);max=Math.max(max,v);}}, result(){return {mean:analysisRound(ms?sum/ms:null),min:analysisRound(ms?min:null),max:analysisRound(ms?max:null),hours:analysisRound(ms/HOUR,3)};}};
}
function analysisDurationStats(a)
{
	const b=a.map(v=>v/MINUTE).sort((a,b)=>a-b);
	const n=b.length;
	return {count:n,mean:analysisRound(n?b.reduce((a,v)=>a+v,0)/n:null,1),min:analysisRound(b[0],1),max:analysisRound(b.at(-1),1),median:analysisRound(n?(b[(n-1)>>1]+b[n>>1])/2:null,1),histogram:[['0–10',0,10],['10–30',10,30],['30–60',30,60],['60–90',60,90],['90+',90,Infinity]].map(([label,lo,hi])=>({label,count:b.filter(v=>v>=lo&&v<hi).length}))};
}
function analysisCounter(result,id,from,to)
{
	const a=result.history.get(id)||[];
	let prev=advisorAt(a,from), sum=0,pairs=0,resets=0,unit='',gap=false;
	for(const p of a){if(p.time<=from||p.time>to)continue;const v=analysisNum(p),old=analysisNum(prev);if(v===null||v<0||!p.unit){gap=true;prev=p;continue;}if(unit&&unit!==p.unit)return null;unit=p.unit;if(old!==null&&old>=0&&prev.unit===unit){if(v>=old){sum+=v-old;pairs++;}else resets++;}else gap=true;prev=p;}
	return pairs||resets?{increase:analysisRound(sum,3),unit,resets,gap,pairs}:null;
}
function analysisRoomSources(room, kind)
{
	const id=kind==='actual'?room.temperature_entity:room.target_entity;
	if(id)return {id,field:id.startsWith('climate.')?kind:''};
	const a=room.emitters.filter(e=>e.entity?.startsWith('climate.'));
	const e=a.find(e=>e.type==='radiator')||a[0];
	return e?{id:e.entity,field:kind}:null;
}
function analysisRoom(result,room,from,to,tempUnit)
{
	const a=analysisRoomSources(room,'actual'),b=analysisRoomSources(room,'target');
	const actual=analysisAccumulator(),target=analysisAccumulator(),delta=analysisAccumulator();
	let below=0,above=0;
	analysisSegments(result,[a?.id,b?.id],from,to,(at,d)=>{
		const x=analysisTemp(at(a?.id),a?.field,tempUnit),y=analysisTemp(at(b?.id),b?.field,tempUnit);
		actual.add(x,d);target.add(y,d);
		if(Number.isFinite(x)&&Number.isFinite(y)){delta.add(x-y,d);if(x<y)below+=d;if(x>y)above+=d;}
	});
	const emitters=room.emitters.map(e=>{let known=0,active=0;const id=e.switch_entity||e.entity;analysisSegments(result,[id],from,to,(at,d)=>{const p=at(id);if(!advisorValid(p))return;let on=null;if(e.switch_entity||!id?.startsWith('climate.'))on=parseBinary(p.state,e.active_value,e.inactive_value);else if(p.state==='off')on=false;else if(p.action==='heating')on=true;else if(['idle','off'].includes(p.action))on=false;if(on!==null){known+=d;if(on)active+=d;}});return {name:e.name,id,activeHours:known?analysisRound(active/HOUR):null,knownHours:analysisRound(known/HOUR)};});
	return {name:room.name,actual:actual.result(),target:target.result(),delta:delta.result(),actualId:a?.id||'',targetId:b?.id||'',belowHours:analysisRound(below/HOUR),aboveHours:analysisRound(above/HOUR),emitters};
}
function analyzeHistory(result,config,hass,from=result.start,to=result.end)
{
	if(from<result.start||to>result.end||from>=to)return null;
	const e=config.entities,unit=hass?.config?.unit_system?.temperature||'°C';
	const defs={outdoor:[e.outdoor,p=>analysisTemp(p,'',unit)],supply:[e.supply,p=>analysisTemp(p,'',unit)],return:[e.return,p=>analysisTemp(p,'',unit)],flow:[e.flow,analysisFlow],pump:[e.pump_modulation,analysisPercent],modulation:[e.burner_modulation,analysisPercent],storage:[e.storage_temperature,p=>analysisTemp(p,'',unit)]};
	const acc=Object.fromEntries(Object.keys(defs).map(k=>[k,analysisAccumulator()]));
	const modes=Object.fromEntries(['heating','storage','unknown'].map(k=>[k,{hours:0,burner:0,burnerKnown:0,flow:analysisAccumulator(),supply:analysisAccumulator()}]));
	const spread=analysisAccumulator(),thermal=analysisAccumulator(),activeMod=analysisAccumulator();
	const runs=[],pauses=[];let starts=0,known=0,onMs=0,last=null,lastStart=null;
	const burnerId=e.burner||e.burner_modulation;
	const allIds=[...Object.values(defs).map(v=>v[0]),burnerId,e.charge];
	analysisSegments(result,allIds,from,to,(at,d,t)=>{
		const v=Object.fromEntries(Object.entries(defs).map(([k,[id,fn]])=>[k,fn(at(id))]));
		for(const k of Object.keys(v))acc[k].add(v[k],d);
		const charge=analysisBinary(at(e.charge),config,'charge');
		const mode=charge===true?'storage':charge===false?'heating':'unknown';
		const m=modes[mode];m.hours+=d;m.flow.add(v.flow,d);m.supply.add(v.supply,d);
		// "heating" here denotes confirmed non-storage route, not heat demand.
		if(Number.isFinite(v.supply)&&Number.isFinite(v.return)){const dt=v.supply-v.return;spread.add(dt,d);if(Number.isFinite(v.flow))thermal.add(1.163*v.flow/1000*dt,d);}
		const b=e.burner?analysisBinary(at(burnerId),config,'burner'):v.modulation===null?null:v.modulation>0;
		if(b!==null){known+=d;m.burnerKnown+=d;if(b){onMs+=d;m.burner+=d;activeMod.add(v.modulation,d);}}
		if(b!==last){if(last!==null&&b!==null){if(b){starts++;if(lastStart!==null)pauses.push(t-lastStart);}else if(lastStart!==null)runs.push(t-lastStart);lastStart=t;}else lastStart=null;last=b;}
	});
	const sources=result.inventory.entries.map(s=>{const a=(result.history.get(s.id)||[]).filter(p=>p.time>=from&&p.time<=to&&!p.synthetic);let hours=0;analysisSegments(result,[s.id],from,to,(at,d)=>{if(advisorValid(at(s.id)))hours+=d/HOUR;});return {...s,points:a.length,hours:analysisRound(hours),last:advisorAt(result.history.get(s.id),to)};});
	const settings=config.circuits.flatMap(c=>[[c.room_target_entity,'Raum-Soll', '°C'],[c.level_entity,'Niveau','K'],[c.slope_entity,'Neigung','']].filter(v=>v[0]).map(([id,label,unitLabel])=>{
		const a=analysisAccumulator();analysisSegments(result,[id],from,to,(at,d)=>{const p=at(id);a.add(label==='Raum-Soll'?analysisTemp(p,id.startsWith('climate.')?'target':'',unit):analysisNum(p),d);});return {name:c.name+' · '+label,unit:unitLabel,stats:a.result()};
	}));
	const series=Object.fromEntries(Object.keys(defs).map(k=>[k,[]]));
	const n=Math.min(240,Math.max(2,Math.ceil((to-from)/900000)));
	for(let i=0;i<=n;i++){const t=from+(to-from)*i/n;for(const [k,[id,fn]] of Object.entries(defs))series[k].push(fn(advisorAt(result.history.get(id),t)));}
	return {fuelType:normalizeFuelType(config.fuel_type),boilerName:config.boiler_name||'Wärmeerzeuger',start:from,end:to,hours:(to-from)/HOUR,metrics:Object.fromEntries(Object.entries(acc).map(([k,a])=>[k,a.result()])),spread:spread.result(),thermal:thermal.result(),activeMod:activeMod.result(),burner:{source:burnerId,starts:known?starts:null,runtime:known?analysisRound(onMs/HOUR):null,off:known?analysisRound((known-onMs)/HOUR):null,coverage:analysisRound(100*known/(to-from),1),runs:analysisDurationStats(runs),pauses:analysisDurationStats(pauses)},modes:Object.fromEntries(Object.entries(modes).map(([k,m])=>[k,{hours:analysisRound(m.hours/HOUR),burner:m.burnerKnown?analysisRound(m.burner/HOUR):null,flow:m.flow.result(),supply:m.supply.result()}])),gas:analysisCounter(result,e.gas_today,from,to),electricity:analysisCounter(result,e.electricity_today,from,to),rooms:config.circuits.flatMap(c=>c.rooms.map(r=>({...analysisRoom(result,r,from,to,unit),circuit:c.name}))),sources,omitted:result.inventory.omitted,settings,series};
}

// Equal-length raw windows. No inferred causal effect or weather correction.
function compareHistory(result,config,hass,split)
{
	const duration=Math.min(split-result.start,result.end-split);
	if(!Number.isFinite(duration)||duration<60000)return null;
	return {before:analyzeHistory(result,config,hass,split-duration,split),after:analyzeHistory(result,config,hass,split,split+duration)};
}

// --- src/analysis/journal.js ---
// A new journal namespace preserves the old Alpha 32 data without executing
// or displaying its recommendations. Confirmed old changes can be imported.
function analysisLegacyKey(config,hass)
{
	const ids=[Object.entries(config.entities||{}).filter(([k,v])=>k!=='electricity_power'&&v).map(([,v])=>v).sort(),(config.circuits||[]).map(c=>[c.level_entity,c.slope_entity,c.room_target_entity,c.rooms.map(r=>[r.temperature_entity,r.target_entity,r.emitters.map(e=>[e.entity,e.switch_entity])])])];
	return 'heating-topology-advisor:v1:'+JSON.stringify([hass?.user?.id||'local',ids]);
}
function analysisJournalKey(config,hass){return analysisLegacyKey(config,hass).replace('heating-topology-advisor:v1:','heating-topology-analysis:v1:');}
function analysisReadJournal(storage,config,hass)
{
	try{
		const key=analysisJournalKey(config,hass);if(!storage)throw Error();
		const raw=storage.getItem(key);
		if(raw!==null){const entries=JSON.parse(raw);if(!Array.isArray(entries)||entries.some(e=>!Number.isFinite(e.time)||typeof e.label!=='string'||typeof e.before!=='string'||typeof e.after!=='string'))throw Error();return {available:true,entries};}
		let old={};try{old=JSON.parse(storage.getItem(analysisLegacyKey(config,hass))||'{}');}catch{}
		const entries=[...(Array.isArray(old.log)?old.log:[]),...(old.active?[old.active]:[])].filter(e=>Number.isFinite(e?.confirmed)&&typeof e.label==='string').map(e=>({time:e.confirmed,label:e.label,before:`${e.from} ${e.unit||''}`.trim(),after:`${e.to} ${e.unit||''}`.trim(),note:'Aus Alpha 32 importiert (bestätigter Versuch).'})).sort((a,b)=>b.time-a.time);
		return {available:true,entries};
	}catch{return {available:false,entries:[]};}
}
function analysisWriteJournal(storage,key,entries){try{storage.setItem(key,JSON.stringify(entries));return true;}catch{return false;}}
function analysisNewEntry(time,label,before,after,note='')
{
	if(!Number.isFinite(time)||time>Date.now()||typeof label!=='string'||!label.trim()||typeof before!=='string'||typeof after!=='string'||!before.trim()||!after.trim())return null;
	return {time,label:label.trim().slice(0,120),before:before.trim().slice(0,120),after:after.trim().slice(0,120),note:String(note).trim().slice(0,500)};
}

// --- src/analysis/cache.js ---
// Persist complete analysis snapshots, scoped to the logged-in user and card configuration.
// Maps survive IndexedDB structured cloning; never serialize history into localStorage.
function analysisCacheKey(config,hass)
{
	// Preserve Alpha 35 cache keys when the new optional source is unset.
	const entities={...config.entities};if(!entities.electricity_power)delete entities.electricity_power;
	const normalized={...config,entities};delete normalized.language;if(!normalized.fuel_type||normalized.fuel_type==='gas')delete normalized.fuel_type;
	return JSON.stringify([1,hass?.user?.id||'local',normalized]);
}
const analysisCachePending=new Map();
function analysisCacheOpen()
{
	return new Promise((resolve,reject)=>{
		let req;try{req=indexedDB.open('heating-topology-analysis',1);}catch(e){reject(e);return;}
		req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('snapshots'))req.result.createObjectStore('snapshots');};
		req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Lokaler Speicher blockiert'));
	});
}
async function analysisCacheRead(key)
{
	const pending=analysisCachePending.get(key);if(pending)try{await pending;}catch{/* A previous committed report may still exist. */}
	const db=await analysisCacheOpen();
	try{return await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),req=tx.objectStore('snapshots').get(key);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
async function analysisCacheWriteTransaction(key,snapshot)
{
	const db=await analysisCacheOpen();
	try{await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);const store=tx.objectStore('snapshots');const req=store.get(key);req.onsuccess=()=>{if(!req.result||req.result.result?.end<=snapshot.result.end)store.put(snapshot,key);};});}finally{db.close();}
}
function analysisCacheWrite(key,snapshot)
{
	// Serialize writes per configuration; a remounted card waits for the save
	// already in flight rather than racing an older snapshot from IndexedDB.
	const previous=analysisCachePending.get(key);
	const pending=(previous?previous.catch(()=>{}):Promise.resolve()).then(()=>analysisCacheWriteTransaction(key,snapshot));
	analysisCachePending.set(key,pending);
	const clear=()=>{if(analysisCachePending.get(key)===pending)analysisCachePending.delete(key);};
	pending.then(clear,clear);
	return pending;
}
function analysisCacheValid(snapshot)
{
	const r=snapshot?.result,p=snapshot?.report;
	return snapshot?.schema===1&&[1,7,30].includes(snapshot.days)&&Number.isFinite(snapshot.created)&&r?.history instanceof Map&&Array.isArray(r.inventory?.entries)&&Number.isFinite(r.start)&&r.end>r.start&&p?.start===r.start&&p?.end===r.end&&!!p.burner&&!!p.metrics&&Array.isArray(p.rooms)&&Array.isArray(p.sources)&&!!p.series;
}

// --- src/analysis/visual-series.js ---
// Shared dashboard and export series. Read the stored snapshot, not live HA values. All x
// coordinates are real UTC timestamps. No interpolated or invented sensors.
const VIS_HOUR=3600000;
function visualNumber(p){return advisorValid(p)&&!p.synthetic?finiteNumber(p.state):null;}
function visualTemp(p,field,unit){
	if(!advisorValid(p)||p.synthetic)return null;
	const v=field?finiteNumber(p[field]):visualNumber(p),u=(field?p.tempUnit:p.unit)||unit;
	return Number.isFinite(v)?(['°C','C'].includes(u)?v:['°F','F'].includes(u)?(v-32)/1.8:null):null;
}
function visualPercent(p){const v=visualNumber(p);return p?.unit==='%'&&Number.isFinite(v)&&v>=0&&v<=100?v:null;}
function visualPower(p){const v=visualNumber(p);return Number.isFinite(v)&&v>=0?(p.unit==='W'?v:p.unit==='kW'?v*1000:p.unit==='mW'?v/1000:null):null;}
function visualCounter(p,unit){const v=visualNumber(p);return p?.unit===unit&&Number.isFinite(v)&&v>=0?v:null;}
function visualBinary(p,cfg,key){if(!advisorValid(p)||p.synthetic)return null;const v=parseBinary(p.state,cfg.states?.[key+'_active'],cfg.states?.[key+'_inactive']);return v===null?null:Number(v);}
// A complete hourly window with a valid opening/closing state, consistent
// units and no resets or unknown intervals. This is measured energy divided
// by elapsed time, not an instantaneous power sensor or interpolated power.
function visualHourlyPower(points,from,to){
	const times=[],values=[];let index=0;
	for(let t=from;t+VIS_HOUR<=to;t+=VIS_HOUR){
		const end=t+VIS_HOUR,first=advisorAt(points,t),last=advisorAt(points,end);
		let prev=first,ok=!!first&&['Wh','kWh'].includes(first.unit)&&visualCounter(first,first.unit)!==null;
		while(index<(points?.length||0)&&points[index].time<=t)index++;
		while(index<(points?.length||0)&&points[index].time<=end){const p=points[index++];if(!prev||visualCounter(p,first?.unit)===null||visualCounter(prev,first?.unit)===null||visualNumber(p)<visualNumber(prev))ok=false;prev=p;}
		let v=null;if(ok&&visualCounter(last,first.unit)!==null){const d=visualNumber(last)-visualNumber(first);if(d>=0)v=Number((d*(first.unit==='kWh'?1000:1)).toFixed(3));}
		times.push(t,end);values.push(v,v);
	}
	return {times,values};
}
function analysisVisualSeries(result,report,options={}){
	const cfg=options.config||{},unit=options.temperatureUnit||'°C',fuel=fuelLabels(report.fuelType??cfg.fuel_type);
	const role=k=>cfg.entities?.[k]||report.sources?.find(s=>s.roles?.includes(k))?.id||'';
	const from=result.start,to=result.end;
	const gridCount=Math.min(4320,Math.max(1,Math.ceil((to-from)/300000)));
	const grid=Array.from({length:gridCount+1},(_,i)=>from+(to-from)*i/gridCount);
	const gridMinutes=(to-from)/gridCount/60000;
	const source=(id,fn,label,color,dash=false)=>({id,fn,label,color,dash});
	const t=(id,label,color,field='',dash=false)=>source(id,p=>visualTemp(p,field,unit),label,color,dash);
	const number=(id,label,color,fn,dash=false)=>source(id,fn,label,color,dash);
	const groups=[];
	const build=(title,axis,defs,step=false,section='heating')=>{
		defs=defs.filter(d=>d.id&&result.history.has(d.id));if(!defs.length)return;
		let times=grid,evalTimes=grid,exact=false;
		if(step){const events=new Set([from,to]);for(const d of defs)for(const p of result.history.get(d.id)||[])if(p.time>from&&p.time<to)events.add(p.time);
			// Exact change-driven plots for binary and thermostat data, bounded
			// to avoid generating enormous charts from attribute-only updates.
			const ordered=[...events].sort((a,b)=>a-b).filter((v,i)=>i===0||v===to||defs.some(d=>{const a=result.history.get(d.id);return d.fn(advisorAt(a,v))!==d.fn(advisorAt(a,v-0.001));}));
			if(ordered.length<=6000){times=[from];evalTimes=[from];for(const v of ordered.slice(1)){times.push(v,v);evalTimes.push(v-0.001,v);}exact=true;}
		}
		const series=defs.map(d=>({...d,values:evalTimes.map(v=>d.fn(advisorAt(result.history.get(d.id),v)))})).filter(d=>d.values.some(Number.isFinite));
		if(series.length)groups.push({title,axis,times,series,exact,section});
	};
	const tempDefs=[t(role('supply'),htText('Vorlauf'),'D97732'),t(role('return'),htText('Rücklauf'),'277BB1'),t(role('outdoor'),htText('Außen'),'64748B')];
	build(htText('Heizbetrieb · Temperaturen'),'°C',tempDefs);
	build(htText('Hydraulik · Volumenstrom'),'l/h',[number(role('flow'),htText('Durchfluss'),'278A9C',p=>flowLitresPerHour({value:visualNumber(p),unit:p?.unit}))]);
	const temperatures=groups.find(g=>g.title===htText('Heizbetrieb · Temperaturen')),flow=groups.find(g=>g.title===htText('Hydraulik · Volumenstrom'));
	if(temperatures&&flow){groups.unshift({title:htText('Heizbetrieb · Temperaturen und Volumenstrom'),axis:'°C',secondaryAxis:'l/h',times:grid,series:[...temperatures.series.map(v=>({...v,label:v.label+' (°C)'})),...flow.series.map(v=>({...v,label:v.label+' (l/h)',secondary:true}))],exact:false});}

	build(htText('Modulation und Pumpenanzeige'),'%',[number(role('burner_modulation'),fuel.modulation,'D97732',visualPercent),number(role('pump_modulation'),htText('Pumpenanzeige'),'278A9C',visualPercent)]);
	const burner=role('burner'),mod=role('burner_modulation');
	build(htTemplate`${fuel.burner} · Betriebszustand (0/1)`,'0 / 1',[number(burner||mod,fuel.burner,'D97732',burner?p=>visualBinary(p,cfg,'burner'):p=>{const v=visualPercent(p);return v===null?null:Number(v>0);})],true);
	build(htText('Warmwasser · Temperaturen'),'°C',[t(role('storage_temperature'),htText('Speicher'),'277BB1'),t(role('supply'),htText('Vorlauf'),'D97732'),t(role('storage_target'),htText('Speicher-Soll'),'64748B',role('storage_target').startsWith('water_heater.')?'target':'',true)],false,'storage');
	build(htText('Warmwasser · erfasster Ladezustand (0/1)'),'0 / 1',[number(role('charge'),htText('Ladezustand'),'277BB1',p=>visualBinary(p,cfg,'charge'))],true,'storage');
	const powerId=role('electricity_power');
	build(htText('Elektrische Leistung · Sensor'),'W',[number(powerId,htText('Leistung'),'278A9C',visualPower)],false,'energy');
	const gasId=role('gas_today'),electricId=role('electricity_today'),gasUnit=report.gas?.unit,elUnit=report.electricity?.unit;
	if(gasUnit)build(htTemplate`${fuel.short} · Tageszähler`,gasUnit,[number(gasId,fuel.counter,'537A5A',p=>visualCounter(p,gasUnit))],false,'energy');
	if(elUnit)build(htText('Strom · Tageszähler'),elUnit,[number(electricId,htText('Stromzähler'),'537A5A',p=>visualCounter(p,elUnit))],false,'energy');
	const avg=visualHourlyPower(result.history.get(electricId)||[],from,to);
	if(avg.values.some(Number.isFinite))groups.push({title:htText('Elektrische Leistung · Stundenmittel aus Energiezähler'),axis:'W',times:avg.times,series:[{id:electricId,label:htText('Stundenmittel (berechnet)'),color:'537A5A',values:avg.values}],exact:true,section:'energy'});
	for(const [roomIndex,room] of (report.rooms||[]).entries()){
		const previousCount=groups.length;
		const actualId=room.actualId||'',targetId=room.targetId||'';
		build(`${room.circuit} · ${room.name}`,'°C',[t(actualId,htText('Ist'),'278A9C',actualId.startsWith('climate.')?'actual':''),t(targetId,htText('Soll'),'D97732',targetId.startsWith('climate.')?'target':'',true)],true,'rooms');
		if(groups.length>previousCount)groups.at(-1).roomIndex=roomIndex;
	}
	return {groups,gridMinutes,powerId,hasPower:groups.some(g=>g.title===htText('Elektrische Leistung · Sensor'))};
}

// --- src/analysis/charts.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Analysis dashboard: cached SVG charts with a local, non-interpolated
// cursor. Uses the same historic series as the XLSX export. No new HA requests.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const CHART_W = 480, CHART_H = 210, CHART_L = 62, CHART_R = 463, CHART_T = 12, CHART_B = 174;
const oAnalysisChartHosts = new WeakMap();
const oAnalysisVisualCache = new WeakMap();
const oChartFormatters = new Map();
function chartFormatters(){const locale=htLocale();if(!oChartFormatters.has(locale))oChartFormatters.set(locale,{number:new Intl.NumberFormat(locale,{maximumFractionDigits:2}),date:new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}),tick:new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})});return oChartFormatters.get(locale);}
const chartFmt = (v, unit='') => Number.isFinite(v) ? chartFormatters().number.format(v)+(unit?' '+unit:'') : '—';
const chartEsc = escapeHtml;

// The closest displayed sample for sampled series; the last known state at
// the cursor timestamp for exact step plots. Equal timestamps choose the
// post-change state, not the artificial pre-change vertex.
function analysisCursorIndex(times,time,step=false)
{
	if(!times.length||!Number.isFinite(time))return -1;
	let low=0,high=times.length;
	while(low<high){const mid=(low+high)>>>1;if(times[mid]<=time)low=mid+1;else high=mid;}
	if(step||low===times.length)return Math.max(0,low-1);
	if(low===0)return 0;
	return time-times[low-1]<=times[low]-time?low-1:low;
}

// Shared axis for series with the same physical unit. A small padding prevents
// constant traces from sitting against the frame; no fabricated data points.
function analysisChartScale(group)
{
	let min=Infinity,max=-Infinity;
	for(const s of group.series)for(const v of s.values)if(Number.isFinite(v)){min=Math.min(min,v);max=Math.max(max,v);}
	if(!Number.isFinite(min))return null;
	const binary=group.axis==='0 / 1';
	if(binary)return {min:0,max:1,ticks:[0,1]};
	if(group.axis==='%')return {min:0,max:100,ticks:[0,25,50,75,100]};
	const pad=Math.max((max-min)*.09,group.axis==='°C'?.25:Math.abs(max)*.025,.01);
	let lo=min-pad,hi=max+pad;
	if(['l/h','W','kWh','Wh','m³'].includes(group.axis))lo=Math.max(0,lo);
	const raw=(hi-lo)/4,base=10**Math.floor(Math.log10(raw));
	const step=([1,2,2.5,5,10].find(v=>v*base>=raw)||10)*base;
	lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
	if(hi<=lo)hi=lo+step;
	const ticks=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>Number((lo+i*step).toPrecision(12)));
	return {min:lo,max:hi,ticks};
}
function chartX(group,time){return CHART_L+clamp((time-group.times[0])/(group.times.at(-1)-group.times[0]||1),0,1)*(CHART_R-CHART_L);}
function chartY(scale,value){return CHART_B-(value-scale.min)/(scale.max-scale.min)*(CHART_B-CHART_T);}
function chartColor(series){return /^[0-9A-Fa-f]{6}$/.test(series.color||'')?'#'+series.color:'#459cb8';}
function chartPath(group,series,scale)
{
	let path='',previous=false;const dots=[];
	for(let i=0;i<group.times.length;i++){
		const v=series.values[i];
		if(!Number.isFinite(v)){previous=false;continue;}
		const x=chartX(group,group.times[i]).toFixed(2),y=chartY(scale,v).toFixed(2);
		path+=`${previous?'L':'M'}${x} ${y} `;
		if(!previous&&!Number.isFinite(series.values[i+1]))dots.push(`<circle cx="${x}" cy="${y}" r="2" fill="${chartColor(series)}"/>`);
		previous=true;
	}
	return `<path d="${path}" fill="none" stroke="${chartColor(series)}" stroke-width="1.7" ${series.dash?'stroke-dasharray="5 3"':''} stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${dots.join('')}`;
}
function renderAnalysisPlot(group,index)
{
	const scale=analysisChartScale(group);if(!scale)return '';
	const binary=group.axis==='0 / 1';
	const ticks=scale.ticks.map(v=>{const y=chartY(scale,v).toFixed(2);return `<path d="M${CHART_L} ${y}H${CHART_R}" class="analysis-grid-line"/><text x="${CHART_L-7}" y="${Number(y)+4}" text-anchor="end">${binary?(v?htText('An'):htText('Aus')):chartEsc(chartFmt(v))}</text>`;}).join('');
	const from=group.times[0],to=group.times.at(-1);
	const times=[from,(from+to)/2,to].map((t,i)=>`<text x="${chartX(group,t)}" y="${CHART_B+23}" text-anchor="${['start','middle','end'][i]}">${chartEsc(chartFormatters().tick.format(t))}</text>`).join('');
	const legend=group.series.map(s=>`<span><i style="--analysis-series:${chartColor(s)}"${s.dash?' class="dashed"':''}></i>${chartEsc(s.label)}</span>`).join('');
	const markers=group.series.map(s=>`<circle data-analysis-marker r="3.5" fill="${chartColor(s)}" stroke="var(--ht-room)" stroke-width="1.2" visibility="hidden"/>`).join('');
	return htTemplate`<article class="analysis-chart analysis-plot" data-analysis-plot="${index}"><div class="analysis-plot-title"><strong>${chartEsc(group.title)}</strong><small>${chartEsc(binary?htText('Zustand'):group.axis)}</small></div><div class="analysis-plot-legend">${legend}</div><div class="analysis-plot-frame"><svg data-analysis-plot-svg viewBox="0 0 ${CHART_W} ${CHART_H}" tabindex="0" role="img" aria-label="${chartEsc(group.title)}. Maus oder Pfeiltasten für Messwerte."><g class="analysis-plot-axis">${ticks}${times}</g>${group.series.map(s=>chartPath(group,s,scale)).join('')}<g data-analysis-cursor visibility="hidden" pointer-events="none"><line data-analysis-cursor-line y1="${CHART_T}" y2="${CHART_B}" class="analysis-cursor-line"/>${markers}</g></svg><div class="analysis-cursor-tooltip" data-analysis-tooltip hidden><strong data-analysis-tooltip-time></strong><div data-analysis-tooltip-values></div><small>${group.exact?htText('Zustand zum Zeitpunkt'):htText('Historische Stichprobe')}</small></div></div></article>`;
}
function chartCursorHide(plot){plot.querySelector('[data-analysis-cursor]')?.setAttribute('visibility','hidden');const tip=plot.querySelector('[data-analysis-tooltip]');if(tip)tip.hidden=true;}
function chartCursorShow(plot,group,time,index)
{
	return htWithLanguage(plot._analysisLanguage||'de',()=>chartCursorShowLocalized(plot,group,time,index));
}
function chartCursorShowLocalized(plot,group,time,index)
{
	const scale=plot._analysisScale;
	const i=index??analysisCursorIndex(group.times,time,group.exact);
	if(i<0||!scale)return;
	const displayedTime=group.exact?clamp(time,group.times[0],group.times.at(-1)):group.times[i];
	const x=chartX(group,displayedTime);
	const cursor=plot.querySelector('[data-analysis-cursor]'),line=plot.querySelector('[data-analysis-cursor-line]');
	cursor.setAttribute('visibility','visible');line.setAttribute('x1',x);line.setAttribute('x2',x);
	const markers=cursor.querySelectorAll('[data-analysis-marker]'),tip=plot.querySelector('[data-analysis-tooltip]');
	for(let n=0;n<markers.length;n++){
		const v=group.series[n].values[i],m=markers[n];m.setAttribute('visibility',Number.isFinite(v)?'visible':'hidden');
		if(Number.isFinite(v)){m.setAttribute('cx',x);m.setAttribute('cy',chartY(scale,v));}
	}
	tip.querySelector('[data-analysis-tooltip-time]').textContent=chartFormatters().date.format(displayedTime);
	const vals=tip.querySelector('[data-analysis-tooltip-values]');
	// Use textContent, including labels supplied by the HA card configuration.
	if(!vals.children.length)for(const s of group.series){const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('b');label.textContent=s.label;label.style.setProperty('--analysis-series',chartColor(s));row.append(label,value);vals.append(row);}
	for(let n=0;n<group.series.length;n++){const v=group.series[n].values[i];vals.children[n].lastElementChild.textContent=group.axis==='0 / 1'?(Number.isFinite(v)?(v?htText('An'):htText('Aus')):'—'):chartFmt(v,group.axis);}
	tip.classList.toggle('analysis-tooltip-right',x<(CHART_L+CHART_R)/2);
	tip.hidden=false;plot._analysisIndex=i;
}
function bindAnalysisPlot(plot,group)
{
	const svg=plot.querySelector('[data-analysis-plot-svg]');plot._analysisLanguage=htLanguage();plot._analysisScale=analysisChartScale(group);plot._analysisIndex=0;
	const update=e=>{
		const rect=svg.getBoundingClientRect();if(!rect.width)return;
		const x=(e.clientX-rect.left)*CHART_W/rect.width;
		const f=clamp((x-CHART_L)/(CHART_R-CHART_L),0,1);
		chartCursorShow(plot,group,group.times[0]+f*(group.times.at(-1)-group.times[0]));
	};
	svg.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')update(e);});
	svg.addEventListener('pointerleave',()=>chartCursorHide(plot));
	svg.addEventListener('pointerup',e=>{if(e.pointerType==='touch')update(e);});
	svg.addEventListener('focus',()=>chartCursorShow(plot,group,group.times[plot._analysisIndex]));
	svg.addEventListener('blur',()=>chartCursorHide(plot));
	svg.addEventListener('keydown',e=>{
		if(e.key==='Escape'){chartCursorHide(plot);return;}
		if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
		e.preventDefault();e.stopPropagation();
		let i=clamp(e.key==='Home'?0:e.key==='End'?group.times.length-1:plot._analysisIndex+(e.key==='ArrowRight'?1:-1),0,group.times.length-1);
		if(group.exact){
			if(e.key==='ArrowLeft')while(i>0&&group.times[i]===group.times[plot._analysisIndex])i--;
			i=analysisCursorIndex(group.times,group.times[i],true);
		}
		chartCursorShow(plot,group,group.times[i],i);
	});
}

// Keep the chart DOM stable across HA live state updates. Only a new analysis
// snapshot (or remount) rebuilds charts; a mouse move never re-renders the card.
function mountAnalysisCharts(host,result,report,options={})
{
	const language=htLanguage();
	const previous=host&&oAnalysisChartHosts.get(host);
	if(!host||!result||!report||(previous?.report===report&&previous.language===language))return;
	let cache=oAnalysisVisualCache.get(report);if(!cache){cache=new Map();oAnalysisVisualCache.set(report,cache);}
	let visual=cache.get(language);if(!visual){visual=analysisVisualSeries(result,report,options);cache.set(language,visual);}
	const tab=host.dataset.analysisVisualHost;
	// Use aligned single-unit plots in HA; retain dual axes in Excel.
	const groups=visual.groups.filter(g=>!g.secondaryAxis);
	const categories=[['heating',htText('Heizbetrieb und Hydraulik')],['storage',htText('Warmwasser')],['energy',htText('Energie und elektrische Leistung')],['rooms',htText('Raumtemperaturen · Ist und Soll')]];
	const sectionFor=g=>g.section||'heating';
	const sections=categories.filter(([id])=>tab==='rooms'?id==='rooms':id!=='rooms').map(([id,label])=>{
		let plots=groups.map((g,i)=>sectionFor(g)===id?renderAnalysisPlot(g,i):'').join('');
		if(id==='rooms'){
			// A configured room without usable history remains visible, without fabricated curves.
			const remaining=groups.map((g,i)=>({g,i})).filter(({g})=>g.section==='rooms');
			plots=(report.rooms||[]).map((r,roomIndex)=>{
				const title=`${r.circuit} · ${r.name}`,index=remaining.findIndex(({g})=>g.roomIndex===roomIndex);
				if(index>=0){const {g,i}=remaining.splice(index,1)[0];return renderAnalysisPlot(g,i);}
				return htTemplate`<article class="analysis-chart analysis-room-empty"><strong>${chartEsc(title)}</strong><small>Keine historischen Temperaturwerte</small></article>`;
			}).join('');
		}
		return plots?`<section class="analysis-visual-section"><h4>${label}</h4><div class="analysis-charts">${plots}</div></section>`:'';
	}).join('');
	host.innerHTML=sections?htTemplate`${sections}<details class="advisor-missing analysis-detail analysis-chart-quality"><summary>Diagrammdaten</summary><small>Ortszeit · Zustandswechsel oder Stichproben (ca. ${chartEsc(chartFmt(visual.gridMinutes,'min'))}) · kurze Ereignisse zwischen Stichproben können fehlen.</small></details>`:`<p class="advisor-period">${tab==='rooms'?htText('Keine Räume konfiguriert.'):htText('Keine auswertbaren historischen Diagrammwerte.')}</p>`;
	for(const plot of host.querySelectorAll('[data-analysis-plot]'))bindAnalysisPlot(plot,groups[Number(plot.dataset.analysisPlot)]);
	oAnalysisChartHosts.set(host,{report,language});
}

// --- src/analysis/xlsx.js ---
// Minimal local OOXML writer: numeric cells, explicit text, UTC dates,
// no macros, external links, formulas, libraries or network requests.
// ZIP members are compressed individually where the platform supports it.
const xEncoder = new TextEncoder();
const xMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const xNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const xRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xPkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
const xDecl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xCrcTable = Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function xCrc(bytes){let crc=0xffffffff;for(let i=0;i<bytes.length;i++)crc=xCrcTable[(crc^bytes[i])&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
function xXml(value){return String(value??'').slice(0,32767).replace(/_x[0-9a-f]{4}_/gi,m=>'_x005F_'+m.slice(1)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'\uFFFD').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll('\r','&#13;');}
function xCol(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
function xDate(t){return Number.isFinite(t)?t/86400000+25569:null;}
function xIso(t){return Number.isFinite(t)?new Date(t).toISOString():'';}
function xNumber(s){return typeof s==='number'&&Number.isFinite(s)?s:typeof s==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)&&Number.isFinite(Number(s))?Number(s):null;}
function xCell(v,r,c,style=0){const ref=xCol(c)+r;const a=`r="${ref}"${style?` s="${style}"`:''}`;if(v===null||v===undefined||v==='')return `<c ${a}/>`;if(typeof v==='number'&&Number.isFinite(v))return `<c ${a}><v>${v}</v></c>`;return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xXml(v)}</t></is></c>`;}
function xRow(values,r,style=0,height){return `<row r="${r}"${height?` ht="${height}" customHeight="1"`:''}>${values.map((v,i)=>xCell(v,r,i,Array.isArray(style)?style[i]||0:style)).join('')}</row>`;}
function xSheetHeader(widths,freeze,dim){return `${xDecl}<worksheet xmlns="${xNs}" xmlns:r="${xRel}"><dimension ref="${dim}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">${freeze?`<pane ySplit="${freeze}" topLeftCell="A${freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freeze+1}" sqref="A${freeze+1}"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;}
// Native, editable Excel charts. All references target the visible analysis
// tables on Anzeige. Missing values are gaps, not zeros. UTC is a real date axis.
const xChartNs='http://schemas.openxmlformats.org/drawingml/2006/chart';
const xDrawingNs='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const xArtNs='http://schemas.openxmlformats.org/drawingml/2006/main';
function xChartTitle(title){return `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1250" b="1"/></a:pPr><a:r><a:rPr lang="${htLocale()}"/><a:t>${xXml(title)}</a:t></a:r></a:p></c:rich></c:tx><c:layout/><c:overlay val="0"/></c:title>`;}
function xChartRef(col,start,end,sheet=htText('Anzeige')){return `'${sheet}'!$${col}$${start}:$${col}$${end}`;}
function xChartNum(ref,values,fmt='General'){
	return `<c:numRef><c:f>${xXml(ref)}</c:f><c:numCache><c:formatCode>${xXml(fmt)}</c:formatCode><c:ptCount val="${values.length}"/>${values.map((v,i)=>Number.isFinite(v)?`<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`:'').join('')}</c:numCache></c:numRef>`;
}
function xChartStr(ref,values){return `<c:strRef><c:f>${xXml(ref)}</c:f><c:strCache><c:ptCount val="${values.length}"/>${values.map((v,i)=>`<c:pt idx="${i}"><c:v>${xXml(v)}</c:v></c:pt>`).join('')}</c:strCache></c:strRef>`;}
function xChartAxis(id,cross,pos,fmt,grid,bounds='',cat=false,reverse=false,extra={}){
	const tag=cat?'catAx':'valAx';return `<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="${reverse?'maxMin':'minMax'}"/>${bounds}</c:scaling><c:delete val="${extra.hidden?1:0}"/><c:axPos val="${pos}"/>${grid?'<c:majorGridlines/>':''}${extra.title?xChartTitle(extra.title):''}${fmt?`<c:numFmt formatCode="${fmt}" sourceLinked="0"/>`:''}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="${cat&&reverse?'low':'nextTo'}"/><c:crossAx val="${cross}"/><c:crosses val="${extra.crosses||'autoZero'}"/>${cat?'<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>':'<c:crossBetween val="between"/>'}</c:${tag}>`;
}
function xChartXml(spec){
	const {title,color,values,labels,start,end,col,kind,sheet=htText('Anzeige')}=spec;
	const series=(name,i)=>`<c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${xXml(name)}</c:v></c:tx>`;
	const isLine=kind==='line',horizontal=kind==='horizontal';
	let plot,axes,legend='';
	if(isLine){
		const traces=spec.series||[{label:title,color,col,values}];
		const scatter=(subset,x,y)=>`<c:scatterChart><c:scatterStyle val="line"/><c:varyColors val="0"/>${subset.map(v=>`<c:ser>${series(v.label,traces.indexOf(v))}<c:spPr><a:ln w="22000"><a:solidFill><a:srgbClr val="${v.color}"/></a:solidFill>${v.dash?'<a:prstDash val="dash"/>':''}</a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker><c:xVal>${xChartNum(xChartRef('A',start,end,sheet),labels,'yyyy-mm-dd hh:mm')}</c:xVal><c:yVal>${xChartNum(xChartRef(v.col,start,end,sheet),v.values)}</c:yVal><c:smooth val="0"/></c:ser>`).join('')}<c:axId val="${x}"/><c:axId val="${y}"/></c:scatterChart>`;
		const primary=traces.filter(v=>!v.secondary),secondary=traces.filter(v=>v.secondary);
		plot=scatter(primary,10,20)+(secondary.length?scatter(secondary,30,40):'');
		const low=labels[0],high=labels.at(-1),format=high-low<=1?'hh:mm':'dd.mm',bounds=`<c:max val="${high}"/><c:min val="${low}"/>`;
		axes=xChartAxis(10,20,'b',format,false,bounds,false,false,{crosses:'min'})+xChartAxis(20,10,'l',spec.axis==='0 / 1'?'0':'0.##',true,spec.axis==='0 / 1'?'<c:max val="1"/><c:min val="0"/>':'',false,false,{crosses:'min',title:secondary.length?spec.axis:''});
		if(secondary.length)axes+=xChartAxis(30,40,'b',format,false,bounds,false,false,{hidden:true,crosses:'min'})+xChartAxis(40,30,'r','0',false,'',false,false,{crosses:'max',title:spec.secondaryAxis});
		if(traces.length>1)legend='<c:legend><c:legendPos val="b"/><c:layout/><c:overlay val="0"/></c:legend>';
	}else{
		plot=`<c:barChart><c:barDir val="${horizontal?'bar':'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser>${series(title,0)}<c:spPr><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:invertIfNegative val="0"/><c:cat>${xChartStr(xChartRef('A',start,end,sheet),labels)}</c:cat><c:val>${xChartNum(xChartRef(col,start,end,sheet),values)}</c:val></c:ser><c:gapWidth val="55"/><c:axId val="10"/><c:axId val="20"/></c:barChart>`;
		axes=xChartAxis(10,20,horizontal?'l':'b','',false,'',true,horizontal)+xChartAxis(20,10,horizontal?'b':'l',horizontal?'0.0':'0',true,horizontal?'':'<c:min val="0"/>');
	}
	return `${xDecl}<c:chartSpace xmlns:c="${xChartNs}" xmlns:a="${xArtNs}" xmlns:r="${xRel}"><c:lang val="${htLocale()}"/><c:chart>${xChartTitle(title)}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}${axes}</c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="D8E4E7"/></a:solidFill></a:ln></c:spPr></c:chartSpace>`;
}
function xChartEntries(specs,firstRow,sheet=1,offset=0){
	if(!specs.length)return [];
	const anchors=specs.map((s,i)=>{const left=i%2===0,from=firstRow-1+Math.floor(i/2)*17;const p=s.position||{left:left?0:3,right:left?3:7,top:from,height:16};return htTemplate`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${p.left}</xdr:col><xdr:colOff>38000</xdr:colOff><xdr:row>${p.top}</xdr:row><xdr:rowOff>38000</xdr:rowOff></xdr:from><xdr:to><xdr:col>${p.right}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.top+p.height}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame><xdr:nvGraphicFramePr><xdr:cNvPr id="${i+1}" name="Diagramm ${i+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${xChartNs}"><c:chart xmlns:c="${xChartNs}" xmlns:r="${xRel}" r:id="rId${i+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;}).join('');
	const drawing=`${xDecl}<xdr:wsDr xmlns:xdr="${xDrawingNs}" xmlns:a="${xArtNs}">${anchors}</xdr:wsDr>`;
	return [[`xl/worksheets/_rels/sheet${sheet}.xml.rels`,[`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/drawing" Target="../drawings/drawing${sheet}.xml"/></Relationships>`]],[`xl/drawings/drawing${sheet}.xml`,[drawing]],[`xl/drawings/_rels/drawing${sheet}.xml.rels`,[`${xDecl}<Relationships xmlns="${xPkg}">${specs.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${xRel}/chart" Target="../charts/chart${offset+i+1}.xml"/>`).join('')}</Relationships>`]],...specs.map((s,i)=>[`xl/charts/chart${offset+i+1}.xml`,[xChartXml(s)]])];
}

function xSummary(report,result,options){
	const rows=[],merges=[],specs=[];let n=0;
	let histStart,roomStart,seriesStart;
	const row=(values,style=0,height)=>{rows.push(xRow(values,++n,style,height));return n;};
	const band=(s,style=2,height=24)=>{const i=row([s,'','','','','',''],style,height);merges.push(`A${i}:G${i}`);};
	const note=s=>band(s,4,32);
	const gap=()=>row([],0,8);
	const table=(heads,items)=>{const head=row(heads,3,28);for(const v of items)row(v,4,v.some(x=>typeof x==='string'&&x.length>35)?34:20);return head+1;};
	const stat=(name,s,u)=>[name,u,s.min,s.mean,s.max,s.hours];
	const r=report,b=r.burner,fuel=fuelLabels(r.fuelType??options.config?.fuel_type);
	band(htText('Heating Analysis | Betriebsanalyse'),1,32);
	row(['Version',options.version||'',htText('Wärmeerzeuger'),r.boilerName||options.config?.boiler_name||'',htText('Heizungstyp'),fuel.name],0,28);
	band(htTemplate`Zeitraum (UTC): ${xIso(r.start).slice(0,16).replace('T',' ')} – ${xIso(r.end).slice(0,16).replace('T',' ')}`,4,24);
	if(options.created)band(htTemplate`Analyse erstellt (UTC): ${xIso(options.created).slice(0,16).replace('T',' ')}`,4,22);
	row([htText('Dauer (h)'),r.hours,htText('Datenzeilen'),Array.from(result.history.values()).reduce((a,v)=>a+v.length,0),htText('Quellen'),r.sources.length],0,20);
	note(htText('Momentaufnahme der Card · UTC · fehlende Werte bleiben leer. Keine Geräteeinstellung oder Bewertung.'));
	const kpis=(items)=>{
		const labels=[],values=[],styles=[];
		for(const [i,[label,value,unit]] of items.entries()){
			const c=[0,2,4][i],end=[1,3,6][i];labels[c]=`${label}${unit?' ('+unit+')':''}`;values[c]=value;for(let j=c;j<=end;j++){labels[j]??='';values[j]??='';styles[j]=7;}
			merges.push(`${xCol(c)}${n+1}:${xCol(end)}${n+1}`,`${xCol(c)}${n+2}:${xCol(end)}${n+2}`);
		}
		row(labels,7,23);row(values,8,36);gap();
	};
	band(htText('Übersicht'),2,26);
	kpis([[fuel.starts,b.starts,''],[htText('Laufzeit gesamt'),b.runtime,'h'],[htText('Ø vollständige Laufzeit'),b.runs.mean,'min']]);
	kpis([[htText('Pause gesamt'),b.off,'h'],[htText('Ø vollständige Pause'),b.pauses.mean,'min'],[fuel.coverage,b.coverage,'%']]);
	kpis([[htText('Volumenstrom Ø'),r.metrics.flow.mean,'l/h'],[htText('Vorlauf Ø'),r.metrics.supply.mean,'°C'],[htText('Außen Ø'),r.metrics.outdoor.mean,'°C']]);
	kpis([[htTemplate`${fuel.short} · Zählerzunahme`,r.gas?.increase,r.gas?.unit],[htText('Strom · Zählerzunahme'),r.electricity?.increase,r.electricity?.unit],[htText('Speicher Ø'),r.metrics.storage.mean,'°C']]);
	note(htText('Energie: beobachtete Zählerzunahmen; Resets und Lücken siehe Details. Zeitverläufe hier wie in der Card; mehr Details im Blatt Diagramme.'));
	const chartDefs=[['flow',htText('Volumenstrom (l/h)'),'278A9C','B'],['supply',htText('Vorlauf (°C)'),'D97732','C'],['modulation',`${fuel.modulation} (%)`,'D97732','D'],['pump',htText('Pumpenanzeige (%)'),'278A9C','G'],['storage',htText('Speichertemperatur (°C)'),'277BB1','E'],['outdoor',htText('Außentemperatur (°C)'),'687B92','F']].filter(([key])=>r.series[key]?.some(Number.isFinite));
	const histAvailable=b.runs.count>0,roomsAvailable=r.rooms.some(v=>Number.isFinite(v.delta.mean));
	const chartCount=chartDefs.length+Number(histAvailable)+Number(roomsAvailable);
	band(htText('Diagramme · native Excel-Objekte'),2,26);
	const chartRow=n+1;
	if(!chartCount)note(htText('Keine auswertbaren Diagrammdaten vorhanden.'));
	else for(let i=0;i<Math.ceil(chartCount/2)*17;i++)row([],0,16);
	gap();band(htText('Detailauswertung'),1,30);
	if(options.sourceNote)note(options.sourceNote);
	band(fuel.operation);
	table([htText('Kennzahl'),htText('Wert'),htText('Einheit')],[[fuel.starts,b.starts,''],[htText('Laufzeit gesamt'),b.runtime,'h'],[htText('Pause gesamt'),b.off,'h'],[htText('Ø vollständige Laufzeit'),b.runs.mean,'min'],[htText('Ø vollständige Pause'),b.pauses.mean,'min'],[htText('Datenabdeckung'),b.coverage,'%']]);
	table([htText('Vollständige Phasen'),htText('Anzahl'),'Min. (min)','Median (min)','Max. (min)'],[[htTemplate`${fuel.burner} an`,b.runs.count,b.runs.min,b.runs.median,b.runs.max],[htTemplate`${fuel.burner} aus`,b.pauses.count,b.pauses.min,b.pauses.median,b.pauses.max]]);
	note(htText('Beobachtete Aus→An-Wechsel; Randphasen und unterbrochene Phasen zählen nicht zur Laufzeitverteilung. Einschließlich Warmwasser.'));
	row([fuel.source,b.source||htText('nicht zugeordnet')]);
	histStart=table([htText('Laufzeitverteilung (min)'),htText('Anzahl')],b.runs.histogram.map(v=>[v.label,v.count]));
	band(htText('Hydraulik und Temperaturen'));
	table([htText('Messgröße'),htText('Einheit'),'Min.','Ø','Max.',htText('Messzeit (h)')],[stat(htText('Volumenstrom'),r.metrics.flow,'l/h'),stat(htText('Pumpenanzeige'),r.metrics.pump,'%'),stat(htText('Vorlauf'),r.metrics.supply,'°C'),stat(htText('Rücklauf'),r.metrics.return,'°C'),stat(htText('Spreizung'),r.spread,'K'),stat(htText('Außen'),r.metrics.outdoor,'°C'),stat(htTemplate`${fuel.modulation} (an)`,r.activeMod,'%'),stat(htText('Speicher'),r.metrics.storage,'°C'),stat(htText('Wasser-Wärmeleistung (berechnet)'),r.thermal,'kW')]);
	note(htText('Zeitgewichtete Werte. Pumpenanzeige = zugeordnete Entität, keine automatische Soll/Ist-Unterscheidung. Wärmeleistung nur aus gültigem Vorlauf, Rücklauf und Durchfluss; kein Wirkungsgrad.'));
	table([htText('Ladezustand'),htText('Dauer (h)'),htTemplate`${fuel.burner} an (h)`,htText('Ø Durchfluss (l/h)'),htText('Ø Vorlauf (°C)')],[[htText('Keine Speicherladung'),r.modes.heating],[htText('Speicherladung'),r.modes.storage],[htText('Unbekannt'),r.modes.unknown]].map(([label,m])=>[label,m.hours,m.burner,m.flow.mean,m.supply.mean]));
	note(htText('Keine Speicherladung bedeutet nicht zwingend aktiven Heizbetrieb. Unbekannte Ladezustände bleiben getrennt.'));
	band(htText('Heizkreisparameter · Historie'));
	table(['Parameter',htText('Einheit'),'Min.','Ø','Max.',htText('Messzeit (h)')],r.settings.map(v=>stat(htSettingName(v.name),v.stats,v.unit)));
	band(htText('Räume und Heizflächen'));
	roomStart=table([htText('Raum'),htText('Ist Ø (°C)'),htText('Soll Ø (°C)'),'Δ Ø (K)',htText('Unter Soll (h)'),htText('Paar-Messzeit (h)')],r.rooms.map(v=>[`${v.circuit} · ${v.name}`,v.actual.mean,v.target.mean,v.delta.mean,v.delta.hours?v.belowHours:null,v.delta.hours]));
	note(htText('Ist- und Sollmittel können unterschiedliche Messzeiten haben; Δ Ø wird nur aus gemeinsamen gültigen Paaren berechnet. Lüften, Abschaltung und Fremdwärme werden nicht herausgerechnet.'));
	table([htText('Raum / Heizfläche'),htText('Aktiv (h)'),htText('Bekannt (h)'),htText('Entität')],r.rooms.flatMap(v=>v.emitters.map(e=>[`${v.name} · ${e.name}`,e.activeHours,e.knownHours,e.id||htText('nicht zugeordnet')])));
	band(htText('Energie'));
	table([htText('Tageszähler'),htText('Zählerzunahme'),htText('Einheit'),'Resets',htText('Lücken'),htText('Gültige Zunahmepaare')],[[fuel.short,r.gas],[htText('Strom'),r.electricity]].map(([name,v])=>[name,v?.increase,v?.unit,v?.resets,v?v.gap?htText('Ja'):htText('Nein'):htText('Unbekannt'),v?.pairs]));
	note(htText('Summe beobachteter positiver Tageszähleränderungen. Reset-Differenzen werden nicht addiert, Datenlücken nicht überbrückt. Kein Nachweis von Einsparungen.'));
	band(htText('Änderungsprotokoll · lokal dokumentiert'));
	table([htText('Zeit (UTC)'),htText('Parameter / Ereignis'),htText('Vorher'),htText('Nachher'),htText('Notiz')],(options.journal||[]).map(e=>[xIso(e.time),e.label,e.before,e.after,e.note]));
	if(options.comparison){const a=options.comparison.before,z=options.comparison.after;band(htText('Zeitraumvergleich · gleich lange Fenster'));
		const cmp=(label,fn)=>[label,fn(a),fn(z)];
		table([htText('Kennzahl'),htText('Vorher'),htText('Nachher')],[cmp(htText('Beginn (UTC)'),v=>xIso(v.start)),cmp(htText('Ende (UTC)'),v=>xIso(v.end)),cmp(htText('Dauer (h)'),v=>v.hours),cmp(htText('Außen Ø (°C)'),v=>v.metrics.outdoor.mean),cmp(htText('Vorlauf Ø (°C)'),v=>v.metrics.supply.mean),cmp(htText('Volumenstrom Ø (l/h)'),v=>v.metrics.flow.mean),cmp(htText('Pumpenanzeige Ø (%)'),v=>v.metrics.pump.mean),cmp(fuel.starts,v=>v.burner.starts),cmp(`${fuel.runtime} (h)`,v=>v.burner.runtime),cmp(htText('Vollständige Zyklen Ø (min)'),v=>v.burner.runs.mean),cmp(`${fuel.coverage} (%)`,v=>v.burner.coverage),cmp(htTemplate`${fuel.short} (erfasste Zunahme)`,v=>v.gas?.increase),cmp(htTemplate`${fuel.short} Einheit`,v=>v.gas?.unit),cmp(htText('Strom (erfasste Zunahme)'),v=>v.electricity?.increase),cmp(htText('Strom Einheit'),v=>v.electricity?.unit),...a.rooms.map((v,i)=>cmp(htTemplate`${v.circuit} · ${v.name}: Ist Ø (°C)`,s=>s.rooms[i]?.actual.mean))]);note(htText('Keine Witterungsbereinigung oder Kausalitätsbewertung. Abweichende Datenabdeckung und Zählerlücken beachten.'));}
	band(htText('Datenquellen'));
	row([htText('Nicht enthaltene Quellen'),r.omitted||0]);
	table([htText('Entität'),htText('Zuordnung'),htText('Messzeit (h)'),htText('Letzter Zustand'),htText('Einheit'),htText('Zustandszeilen')],r.sources.map(s=>[s.id,s.roles.join(', '),s.hours,s.last&&!s.last.synthetic?s.last.state:null,s.last&&!s.last.synthetic?s.last.unit:null,s.points]));
	band(htText('Verläufe · Diagrammdaten'));
	note(htText('Gleiche gleichmäßig verteilte Zustandsstichproben wie in der Card. Kurze Ereignisse können fehlen. Vollständige geladene Zustandsdaten stehen im Blatt Daten.'));
	row([htText('Zeit (UTC)'),htText('Volumenstrom (l/h)'),htText('Vorlauf (°C)'),`${fuel.modulation} (%)`,htText('Speicher (°C)'),htText('Außen (°C)'),htText('Pumpenanzeige (%)')],3,22);
	const count=r.series.flow.length;seriesStart=n+1;for(let i=0;i<count;i++)row([xDate(r.start+(r.end-r.start)*i/Math.max(1,count-1)),r.series.flow[i],r.series.supply[i],r.series.modulation[i],r.series.storage[i],r.series.outdoor[i],r.series.pump[i]],[5,0,0,0,0,0,0]);
	const times=Array.from({length:count},(_,i)=>xDate(r.start+(r.end-r.start)*i/Math.max(1,count-1)));
	for(const [key,title,color,col] of chartDefs)specs.push({kind:'line',title,color,col,values:r.series[key],labels:times,start:seriesStart,end:seriesStart+count-1});
	if(histAvailable)specs.push({kind:'column',title:htTemplate`${fuel.runDistribution} · Anzahl`,color:'D97732',col:'B',labels:b.runs.histogram.map(v=>v.label),values:b.runs.histogram.map(v=>v.count),start:histStart,end:histStart+b.runs.histogram.length-1});
	if(roomsAvailable)specs.push({kind:'horizontal',title:htText('Raumabweichung · Ist − Soll (K)'),color:'278A9C',col:'D',labels:r.rooms.map(v=>`${v.circuit} · ${v.name}`),values:r.rooms.map(v=>v.delta.mean),start:roomStart,end:roomStart+r.rooms.length-1});
	return {specs,chartRow,parts:[xSheetHeader([45,21,21,22,22,22,22],0,`A1:G${n}`),...rows,`</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>${specs.length?'<drawing r:id="rId1"/>':''}</worksheet>`]};
}
function xVisualSheet(result,report,options){
	const visual=analysisVisualSeries(result,report,options),rows=[],merges=[],specs=[];let n=0;
	const row=(values,style=0,height)=>{rows.push(xRow(values,++n,style,height));return n;};
	const band=(text,style=2,height=24)=>{const i=row([text,'','','','','',''],style,height);merges.push(`A${i}:G${i}`);};
	band(htText('Heating Analysis | Zeitverläufe'),1,32);
	band(htTemplate`Zeitraum (UTC): ${xIso(result.start).slice(0,16).replace('T',' ')} – ${xIso(result.end).slice(0,16).replace('T',' ')}`,4,24);
	band(htText('Messwertverläufe · gleiche Zeitbasis (UTC) · getrennte Skalen nach Einheit · Ist und Soll je Raum.'),4,27);
	band(htTemplate`Messreihen: Stichprobenabstand ${visual.gridMinutes.toFixed(1)} min. Zustandswechsel und Raumverläufe als Stufen, sofern Datenmenge es zulässt. Fehlende Werte bleiben leer.`,4,36);
	band(htText('Stundenmittel (W) = Zählerzunahme in Wh / 1 h. Keine Momentanleistung; Fenster mit Reset, Datenlücke oder Einheitenwechsel bleiben leer.'),4,32);
	if(!visual.hasPower)band(htText('Keine gültige Momentanleistung (W/kW) in dieser Analyse. Optional im Karteneditor „Elektrische Leistung der Anlage“ zuordnen und neu analysieren.'),4,32);
	if(options.sourceNote)band(options.sourceNote,4,36);
	band(htText('Zeitverläufe · native, bearbeitbare Excel-Diagramme'),2,26);
	const chartRow=n+1,wide=visual.groups[0]?.secondaryAxis?1:0;
	if(!visual.groups.length)band(htText('Keine auswertbaren Verlaufsdaten vorhanden.'),4,24);
	else for(let i=0;i<wide*22+Math.ceil((visual.groups.length-wide)/2)*17;i++)row([],0,16);
	row([],0,8);band(htText('Diagrammquellen und Zeitreihen'),1,30);
	for(const [gi,group] of visual.groups.entries()){
		band(`${group.title} (${group.axis}${group.secondaryAxis?' / '+group.secondaryAxis:''})`,2,24);
		band(group.series.map(v=>`${v.label}: ${v.id}`).join(' · '),4,36);
		band(group.exact?htText('Zustandswechsel / Stundenfenster als Stufen.'):htText('Gleichmäßig verteilte Zustandsstichproben; kurze Ereignisse können fehlen.'),4,24);
		row([htText('Zeit (UTC)'),...group.series.map(s=>`${s.label} (${s.secondary?group.secondaryAxis:group.axis})`)],3,24);
		const start=n+1,labels=group.times.map(xDate);
		for(let i=0;i<labels.length;i++)row([labels[i],...group.series.map(s=>s.values[i])],[5,6,6,6,6,6,6]);
		const j=gi-wide;const position=wide&&gi===0?{left:0,right:7,top:chartRow-1,height:21}:{left:j%2===0?0:3,right:j%2===0?3:7,top:chartRow-1+wide*22+Math.floor(j/2)*17,height:16};
		specs.push({kind:'line',title:`${group.title} (${group.axis}${group.secondaryAxis?' / '+group.secondaryAxis:''})`,axis:group.axis,secondaryAxis:group.secondaryAxis,sheet:htText('Diagramme'),start,end:n,labels,position,series:group.series.map((s,i)=>({...s,col:xCol(i+1)}))});
		row([],0,8);
	}
	return {specs,chartRow,parts:[xSheetHeader([37,24,24,24,24,24,24],0,`A1:G${n}`),...rows,`</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>${specs.length?'<drawing r:id="rId1"/>':''}</worksheet>`]};
}

function xData(result){
	const count=Array.from(result.history.values()).reduce((a,v)=>a+v.length,0);if(count>=1048576)throw Error(htText('Excel-Zeilenlimit überschritten.'));
	const parts=[xSheetHeader([64,26,30,22,18,14,18,18,19,18,20],1,`A1:K${count+1}`),xRow([htText('Entität'),htText('Zeit (UTC)'),htText('Zeit ISO UTC'),htText('Zustand (Original)'),htText('Zustand numerisch'),htText('Einheit'),htText('Raum Ist'),htText('Raum Soll'),htText('HVAC-Aktion'),htText('Temperatureinheit'),htText('Synthetische Lücke')],1,3,26)];
	let r=1,chunk=[];
	for(const [id,points] of result.history)for(const p of points){chunk.push(xRow([id,xDate(p.time),xIso(p.time),String(p.state??''),xNumber(p.state),p.unit,xNumber(p.actual),xNumber(p.target),p.action,p.tempUnit,p.synthetic?1:0],++r,[6,5,6,6,6,6,6,6,6,6,6]));if(chunk.length===1024){parts.push(chunk.join(''));chunk=[];}}
	parts.push(chunk.join(''),`</sheetData><autoFilter ref="A1:K${r}"/></worksheet>`);return parts;
}
const xStyles=`${xDecl}<styleSheet xmlns="${xNs}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss.000"/></numFmts><fonts count="7"><font><sz val="11"/><color rgb="FF17232B"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF173C43"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF28624F"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF315962"/><name val="Calibri"/></font><font><b/><sz val="24"/><color rgb="FF146879"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173C43"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF27677A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0EEF0"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="4" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="5" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf><xf numFmtId="0" fontId="6" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
async function xZip(entries,compress){
	let offset=0,centralSize=0;const local=[],central=[];
	for(const [name,parts] of entries){
		const filename=xEncoder.encode(name),data=new Uint8Array(await new Blob(parts).arrayBuffer());let payload=data,method=0;
		if(compress&&typeof CompressionStream!=='undefined'){try{const packed=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());if(packed.length<data.length){payload=packed;method=8;}}catch{/* Stored ZIP entry remains a valid offline fallback. */}}
		const crc=xCrc(data),head=new Uint8Array(30+filename.length),h=new DataView(head.buffer),directory=new Uint8Array(46+filename.length),d=new DataView(directory.buffer);
		h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,method,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,payload.length,true);h.setUint32(22,data.length,true);h.setUint16(26,filename.length,true);head.set(filename,30);
		d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(10,method,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,payload.length,true);d.setUint32(24,data.length,true);d.setUint16(28,filename.length,true);d.setUint32(42,offset,true);directory.set(filename,46);
		local.push(head,payload);central.push(directory);offset+=head.length+payload.length;centralSize+=directory.length;
	}
	const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);return new Blob([...local,...central,end],{type:xMime});
}
function analysisXlsx(result,report,options={}){
	return htWithLanguage(options.language||htLanguage(),()=>analysisXlsxLocalized(result,report,options));
}
function analysisXlsxLocalized(result,report,options){
	if(!result||!report||report.start!==result.start||report.end!==result.end)throw Error(htText('Keine passende Analyse geladen.'));
	const summary=xSummary(report,result,options),visual=xVisualSheet(result,report,options);
	const allCharts=[...summary.specs,...visual.specs];
	const chartTypes=[...(summary.specs.length?[1]:[]),...(visual.specs.length?[3]:[])].map(i=>`<Override PartName="/xl/drawings/drawing${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('')+allCharts.map((_,i)=>`<Override PartName="/xl/charts/chart${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('');
	const types=`${xDecl}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1,2,3].map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}${chartTypes}</Types>`;
	const root=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
	const workbook=htTemplate`${xDecl}<workbook xmlns="${xNs}" xmlns:r="${xRel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Anzeige" sheetId="1" r:id="rId1"/><sheet name="Diagramme" sheetId="3" r:id="rId3"/><sheet name="Daten" sheetId="2" r:id="rId2"/></sheets></workbook>`;
	const rels=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${xRel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${xRel}/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId4" Type="${xRel}/styles" Target="styles.xml"/></Relationships>`;
	return xZip([['[Content_Types].xml',[types]],['_rels/.rels',[root]],['xl/workbook.xml',[workbook]],['xl/_rels/workbook.xml.rels',[rels]],['xl/styles.xml',[xStyles]],['xl/worksheets/sheet1.xml',summary.parts],['xl/worksheets/sheet2.xml',xData(result)],['xl/worksheets/sheet3.xml',visual.parts],...xChartEntries(summary.specs,summary.chartRow),...xChartEntries(visual.specs,visual.chartRow,3,summary.specs.length)],options.compress!==false);
}

// --- src/analysis/view.js ---
const aEsc=escapeHtml;
const aFmt=(v,u='',digits=2)=>Number.isFinite(v)?new Intl.NumberFormat(htLocale(),{maximumFractionDigits:digits}).format(v)+(u?' '+u:''):'—';
const aDate=t=>Number.isFinite(t)?new Date(t).toLocaleString(htLocale(),{dateStyle:'short',timeStyle:'short'}):'—';
const aButton=(action,label,extra='')=>`<button type="button" data-advisor-action="${action}" ${extra}>${aEsc(label)}</button>`;
const aMetric=(name,value)=>`<div class="advisor-metric"><small>${aEsc(name)}</small><strong>${aEsc(value)}</strong></div>`;
const aTable=(headers,rows)=>`<div class="advisor-table-scroll"><table><thead><tr>${headers.map(v=>`<th scope="col">${aEsc(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${aEsc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const aStat=(name,s,u)=>[name,aFmt(s.min,u),aFmt(s.mean,u),aFmt(s.max,u),aFmt(s.hours,'h')];
const aEnergy=c=>c?aFmt(c.increase,c.unit,3):'—';
function analysisHist(s)
{
	const max=Math.max(1,...s.histogram.map(b=>b.count));
	return `<div class="analysis-hist">${s.histogram.map(b=>`<div class="analysis-hist-row"><span>${aEsc(b.label)} min</span><div class="analysis-track"><i style="width:${100*b.count/max}%"></i></div><span>${b.count}</span></div>`).join('')}</div>`;
}
function analysisCompareView(c)
{
	if(!c)return htText('<p class="advisor-period">Keine gleich langen Zeitfenster innerhalb der geladenen Historie verfügbar.</p>');
	const a=c.before,b=c.after,fuel=fuelLabels(a.fuelType);
	const rows=[[htText('Zeitraum'),aFmt(a.hours,'h'),aFmt(b.hours,'h')],[htText('Außen Ø'),aFmt(a.metrics.outdoor.mean,'°C'),aFmt(b.metrics.outdoor.mean,'°C')],[htText('Vorlauf Ø'),aFmt(a.metrics.supply.mean,'°C'),aFmt(b.metrics.supply.mean,'°C')],[htText('Volumenstrom Ø'),aFmt(a.metrics.flow.mean,'l/h'),aFmt(b.metrics.flow.mean,'l/h')],[htText('Pumpenanzeige Ø'),aFmt(a.metrics.pump.mean,'%'),aFmt(b.metrics.pump.mean,'%')],[fuel.starts,aFmt(a.burner.starts),aFmt(b.burner.starts)],[fuel.runtime,aFmt(a.burner.runtime,'h'),aFmt(b.burner.runtime,'h')],[htText('Vollständige Zyklen Ø'),aFmt(a.burner.runs.mean,'min'),aFmt(b.burner.runs.mean,'min')],[fuel.coverage,aFmt(a.burner.coverage,'%'),aFmt(b.burner.coverage,'%')],[htTemplate`${fuel.short} (erfasste Zunahme)`,aEnergy(a.gas),aEnergy(b.gas)],[htText('Strom (erfasste Zunahme)'),aEnergy(a.electricity),aEnergy(b.electricity)],...a.rooms.map((r,i)=>[htTemplate`${r.circuit} · ${r.name}: Ist Ø`,aFmt(r.actual.mean,'°C'),aFmt(b.rooms[i]?.actual.mean,'°C')])];
	return htTemplate`<p class="advisor-period">Vorher: ${aEsc(aDate(a.start))} – ${aEsc(aDate(a.end))}<br>Nachher: ${aEsc(aDate(b.start))} – ${aEsc(aDate(b.end))}</p>${aTable([htText('Kennzahl'),htText('Vorher'),htText('Nachher')],rows)}<small>Gleich lange Zeitfenster · nicht witterungsbereinigt · Zählerlücken beachten.</small>`;
}
function renderAnalysisButton(open,status)
{
	return htTemplate`<button type="button" class="advisor-toggle" data-advisor-action="toggle" aria-expanded="${open}" aria-label="Heating Analysis – Betriebsanalyse" title="Heating Analysis – Betriebsanalyse"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18M7 15l4-5 4 3 6-7"/>${status==='loading'?'<circle cx="20" cy="4" r="2" fill="currentColor"/>':''}</svg></button>`;
}
const ANALYSIS_TABS = [['overview','Übersicht'],['heating','Heizung'],['rooms','Räume']];
function analysisTab(value){return ANALYSIS_TABS.some(([id])=>id===value)?value:'overview';}
function analysisTabPanel(id,active,content)
{
	return `<div class="analysis-tab-panel" id="analysis-panel-${id}" data-analysis-tabpanel="${id}" role="tabpanel" aria-labelledby="analysis-tab-${id}"${active===id?'':' hidden'}>${content.join('')}</div>`;
}
function renderAnalysisPanel(history,report,days,showSources,inventory,stale,ui)
{
	const busy=history.status==='loading';
	const restoring=ui.cacheStatus==='restoring';
	const journal=ui.journal;
	const sections=[],overview=[],heating=[],roomSections=[];
	const active=analysisTab(ui.tab);
	sections.push(htTemplate`<div class="advisor-heading"><h3>Heating Analysis</h3><small>Betriebsanalyse · nur lesend</small></div><div class="advisor-toolbar"><div class="advisor-ranges" role="group" aria-label="Zeitraum für die nächste Analyse"><small class="analysis-range-label">Nächste Analyse</small>${[1,7,30].map(d=>aButton('range',d===1?'24 h':htTemplate`${d} Tage`,`data-days="${d}" aria-pressed="${days===d}" ${busy||restoring?'disabled':''}`)).join('')}</div><div class="analysis-toolbar-actions">${busy?aButton('cancel',htText('Abbrechen')):aButton('load',report?htText('Neue Analyse starten'):htText('Analyse starten'),`class="advisor-primary" ${restoring||ui.exportBusy?'disabled':''}`)}${report&&!busy?aButton('export-xlsx',ui.exportBusy?htText('Excel wird erstellt …'):htText('Excel exportieren'),ui.exportBusy?'disabled':'class="advisor-export"'):''}</div></div>`);
	// Keep the successful snapshot in memory, but never mix it with an active run.
	if(busy){
		sections.push(htTemplate`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([id,label])=>aButton('tab',htText(label),`id="analysis-tab-${id}" data-analysis-tab="${id}" role="tab" aria-selected="${id===active}" disabled`)).join('')}</div>`);
		sections.push(htTemplate`<div class="analysis-loading" role="status" aria-live="polite" aria-atomic="true"><div class="analysis-loading-heading"><span class="analysis-spinner" aria-hidden="true"></span><strong>Analyse läuft …</strong></div><div class="analysis-loading-track" aria-hidden="true"><i></i></div><small>${history.phase==='processing'?htText('Messwerte werden ausgewertet …'):htTemplate`Historie wird geladen · ${aEsc(history.progress)} Abfragen`}</small></div>`);
		return `<div class="advisor-panel">${sections.join('')}</div>`;
	}
	// Stable status slots avoid moving existing chart hosts on live updates.
	sections.push(`<div class="analysis-status">${restoring?htText('<p role="status">Analyse wird geladen …</p>'):''}${ui.cacheStatus==='unavailable'?htText('<p role="status">Lokaler Speicher nicht verfügbar. Vor Dashboardwechsel exportieren.</p>'):''}${history.error?`<p role="alert">${aEsc(htText(history.error))}${report?htText(' · Letzte erfolgreiche Analyse angezeigt.'):''}</p>`:''}${!report&&!busy&&!restoring?htTemplate`<p class="advisor-period">${inventory.entries.length} Datenquellen${inventory.omitted?htTemplate` · ${inventory.omitted} nicht enthalten`:''}</p>`:''}${ui.exportMessage?`<p role="status">${aEsc(ui.exportMessage.startsWith('Excel-Export fehlgeschlagen: ')?htText('Excel-Export fehlgeschlagen: ')+ui.exportMessage.slice('Excel-Export fehlgeschlagen: '.length):htText(ui.exportMessage))}</p>`:''}</div>`);
	if(report){
		const r=report,b=r.burner,fuel=fuelLabels(r.fuelType);
		sections.push(`<p class="advisor-period">${aEsc(aDate(r.start))} – ${aEsc(aDate(r.end))}${stale?htText(' · gespeicherter Stand'):''}${ui.created?htTemplate` · erstellt ${aEsc(aDate(ui.created))}`:''}${ui.cacheStatus==='saved'?htText(' · lokal gespeichert'):ui.cacheStatus==='saving'?htText(' · wird gespeichert'):''}</p>`);
		sections.push(htTemplate`<div class="analysis-tabs" role="tablist" aria-label="Betriebsanalyse">${ANALYSIS_TABS.map(([id,label])=>aButton('tab',htText(label),`id="analysis-tab-${id}" data-analysis-tab="${id}" role="tab" aria-controls="analysis-panel-${id}" aria-selected="${id===active}" tabindex="${id===active?0:-1}"`)).join('')}</div>`);
		overview.push(htTemplate`<section class="advisor-section"><div class="advisor-metrics">${aMetric(fuel.starts,aFmt(b.starts))}${aMetric(htText('Laufzeit gesamt'),aFmt(b.runtime,'h'))}${aMetric(htText('Pause gesamt'),aFmt(b.off,'h'))}${aMetric(htText('Ø vollständige Laufzeit'),aFmt(b.runs.mean,'min'))}${aMetric(htText('Ø vollständige Pause'),aFmt(b.pauses.mean,'min'))}${aMetric(htText('Datenabdeckung'),aFmt(b.coverage,'%'))}${aMetric(htText('Ø Volumenstrom'),aFmt(r.metrics.flow.mean,'l/h'))}${aMetric(htText('Ø Vorlauf'),aFmt(r.metrics.supply.mean,'°C'))}${aMetric(htText('Ø Außen'),aFmt(r.metrics.outdoor.mean,'°C'))}${aMetric(htTemplate`${fuel.short} · Zählerzunahme`,aEnergy(r.gas))}${aMetric(htText('Strom · Zählerzunahme'),aEnergy(r.electricity))}${aMetric(htText('Ø Speicher'),aFmt(r.metrics.storage.mean,'°C'))}</div></section><section class="advisor-section"><div class="analysis-chart"><strong>Laufzeitverteilung · vollständige Zyklen</strong>${analysisHist(b.runs)}</div><details class="advisor-missing analysis-detail"><summary>Details zum ${aEsc(fuel.operation)}</summary>${aTable([htText('Vollständige Phasen'),htText('Anzahl'),'Min.','Median','Max.'],[[htTemplate`${fuel.burner} an`,aFmt(b.runs.count),aFmt(b.runs.min,'min'),aFmt(b.runs.median,'min'),aFmt(b.runs.max,'min')],[htTemplate`${fuel.burner} aus`,aFmt(b.pauses.count),aFmt(b.pauses.min,'min'),aFmt(b.pauses.median,'min'),aFmt(b.pauses.max,'min')]])}<small>Vollständige Phasen inkl. Warmwasser. Quelle: ${aEsc(b.source||htText('nicht zugeordnet'))}</small></details></section>`);
		heating.push('<div data-analysis-visual-host="heating"></div>');
		roomSections.push('<div data-analysis-visual-host="rooms"></div>');
		heating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Hydraulik, Temperaturen und Ladezustand</summary>${aTable([htText('Messgröße'),'Min.','Ø','Max.',htText('Messzeit')],[aStat(htText('Volumenstrom'),r.metrics.flow,'l/h'),aStat(htText('Pumpenanzeige'),r.metrics.pump,'%'),aStat(htText('Vorlauf'),r.metrics.supply,'°C'),aStat(htText('Rücklauf'),r.metrics.return,'°C'),aStat(htText('Spreizung'),r.spread,'K'),aStat(htText('Außen'),r.metrics.outdoor,'°C'),aStat(htTemplate`${fuel.modulation} (an)`,r.activeMod,'%'),aStat(htText('Speicher'),r.metrics.storage,'°C'),aStat(htText('Wasser-Wärmeleistung (berechnet)'),r.thermal,'kW')])}<small>Zeitgewichtet · Pumpenanzeige: Soll/Ist nicht unterschieden · Wärmeleistung: Wasser, 1,163 Wh/l·K.</small>${aTable([htText('Ladezustand'),htText('Dauer'),htTemplate`${fuel.burner} an`,htText('Ø Durchfluss'),htText('Ø Vorlauf')],[[htText('Keine Speicherladung'),...analysisModeRow(r.modes.heating)],[htText('Speicherladung'),...analysisModeRow(r.modes.storage)],[htText('Unbekannt'),...analysisModeRow(r.modes.unknown)]])}</details></section>`);
		if(r.settings.length)heating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Heizkreisparameter · Historie</summary>${aTable(['Parameter','Min.','Ø','Max.',htText('Messzeit')],r.settings.map(v=>aStat(htSettingName(v.name),v.stats,v.unit)))}</details></section>`);
		roomSections.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Räumen und Heizflächen</summary>${aTable([htText('Raum'),htText('Ist Ø'),htText('Soll Ø'),'Δ Ø',htText('Unter Soll'),htText('Paar-Messzeit')],r.rooms.map(v=>[`${v.circuit} · ${v.name}`,aFmt(v.actual.mean,'°C'),aFmt(v.target.mean,'°C'),aFmt(v.delta.mean,'K'),v.delta.hours?aFmt(v.belowHours,'h'):'—',aFmt(v.delta.hours,'h')]))}<small>Δ Ø: gemeinsame gültige Ist-/Soll-Paare. Einzelmittel können abweichen.</small><details class="advisor-missing"><summary>Heizflächen und Quellen</summary>${aTable([htText('Raum / Heizfläche'),htText('Aktiv'),htText('Bekannt')],r.rooms.flatMap(v=>v.emitters.map(e=>[`${v.name} · ${e.name} (${e.id||htText('nicht zugeordnet')})`,aFmt(e.activeHours,'h'),aFmt(e.knownHours,'h')])))}</details></details></section>`);
		heating.push(htTemplate`<section class="advisor-section"><details class="advisor-missing analysis-detail"><summary>Details zu Energie und Zählerqualität</summary><small>Positive Tageszähleränderungen · ${aEsc(fuel.short)}: ${r.gas?r.gas.resets+' Reset(s)'+(r.gas.gap?htText(' · Lücken erkannt'):''):htText('keine auswertbaren Paare')}; Strom: ${r.electricity?r.electricity.resets+' Reset(s)'+(r.electricity.gap?htText(' · Lücken erkannt'):''):htText('keine auswertbaren Paare')}.</small></details></section>`);
	}
	overview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Änderungsprotokoll</h4>${aButton('journal',ui.showJournal?htText('Schließen'):htText('Öffnen'))}</div>${ui.showJournal?analysisJournalView(journal,ui):''}</section>`);
	if(report)overview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Zeitraumvergleich</h4>${aButton('compare',ui.compare?htText('Schließen'):htText('Öffnen'))}</div>${ui.compare?htTemplate`<p>Trennzeitpunkt: ${aEsc(aDate(ui.split))}</p><div class="advisor-actions">${aButton('compare-mid',htText('Mitte des Zeitraums'))}</div>${analysisCompareView(ui.comparison)}`:''}</section>`);
	const sources=report?.sources||inventory.entries;
	overview.push(htTemplate`<section class="advisor-section"><div class="advisor-heading"><h4>Datenquellen (${sources.length})</h4>${aButton('sources',showSources?htText('Ausblenden'):htText('Anzeigen'))}</div>${(report?.omitted||inventory.omitted)?htTemplate`<p>${report?.omitted||inventory.omitted} Quellen nicht enthalten (Limit oder Abruffehler).</p>`:''}${showSources?aTable([htText('Entität'),htText('Zuordnung'),htText('Messzeit'),htText('Letzter Zustand')],sources.map(s=>[s.id,s.roles.join(', '),aFmt(s.hours,'h'),s.last&&!s.last.synthetic?`${s.last.state} ${s.last.unit||''}`:'—'])):''}</section>`);
	if(report){
		sections.push(analysisTabPanel('overview',active,overview),analysisTabPanel('heating',active,heating),analysisTabPanel('rooms',active,roomSections));
	}else sections.push(...overview);
	return `<div class="advisor-panel">${sections.join('')}</div>`;
}
function analysisModeRow(m){return [aFmt(m.hours,'h'),aFmt(m.burner,'h'),aFmt(m.flow.mean,'l/h'),aFmt(m.supply.mean,'°C')];}
function analysisJournalView(journal,ui)
{
	if(!journal?.available)return htText('<p>Lokaler Browserspeicher nicht verfügbar oder ungültig. Bestehende Daten werden nicht überschrieben.</p>');
	return htTemplate`<div class="advisor-inputs"><label>Änderungszeit (leer = jetzt)<input type="datetime-local" data-analysis-input="time"></label><label>Parameter / Ereignis<input maxlength="120" data-analysis-input="label" placeholder="z. B. Heizkurvenniveau"></label><label>Vorher<input maxlength="120" data-analysis-input="before"></label><label>Nachher<input maxlength="120" data-analysis-input="after"></label><label class="analysis-note">Notiz (optional)<input maxlength="500" data-analysis-input="note"></label></div>${aButton('journal-add',htText('Eintrag speichern'))}<p role="status">${aEsc(htText(ui.message||''))}</p>${journal.entries.map((e,i)=>`<div class="analysis-entry"><small>${aEsc(aDate(e.time))}</small><strong>${aEsc(e.label)}</strong><span>${aEsc(e.before)} → ${aEsc(e.after)}</span>${e.note?`<small>${aEsc(e.note)}</small>`:''}<div class="advisor-actions">${aButton('compare-entry',htText('Vorher / Nachher'),`data-days="${i}" ${ui.hasReport?'':'disabled'}`)}</div></div>`).join('')||htText('<small>Noch keine Änderungen dokumentiert.</small>')}`;
}

// --- src/topology/layout.js ---
// A single heating surface needs less space than a double room. Reserve
// 132 units per surface so its symbol, inlet, outlet and valve never collide.
function minimumRoomWidth(oRoom)
{
	return Math.max(200, 132 * oRoom.emitters.length + 20);
}

function minimumRowWidth(aRooms, iGap)
{
	return aRooms.reduce((iTotal, oRoom) => iTotal + minimumRoomWidth(oRoom), 0) + Math.max(0, aRooms.length - 1) * iGap;
}

// Preserve the familiar three-room geometry. Only pack rows that need
// extra space, sharing any remaining width without shrinking the symbols.
function roomWidths(aRooms, iAvailable, iGap, iLegacyWidth)
{
	const aMinimum = aRooms.map(minimumRoomWidth);
	if (aRooms.length <= 3 && aMinimum.every((iWidth) => iWidth <= iLegacyWidth)) return aMinimum.map(() => iLegacyWidth);
	const iGaps = Math.max(0, aRooms.length - 1) * iGap;
	const iMinimum = aMinimum.reduce((iTotal, iWidth) => iTotal + iWidth, 0);
	const iTarget = aRooms.length > 3 ? iAvailable - iGaps : Math.min(iAvailable - iGaps, Math.max(iMinimum, aRooms.length * iLegacyWidth));
	const iExtra = Math.max(0, iTarget - iMinimum) / Math.max(1, aRooms.length);
	return aMinimum.map((iWidth) => iWidth + iExtra);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     buildLayout
// Date:         2026-12-23
// Return Value: object
// Comments:     Arrange configured manifolds; retain automatic legacy rows.
//               All positions depend on the configuration, not entity states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function buildLayout(aCircuits)
{
	const aGroups = aCircuits.map(groupStrands);
	const aStrands = aGroups.flat();
	const iCircuitInset = 54;
	const iRoomInset = 14;
	const iRoomGap = 8;
	const iLegacyRoomWidth = 326;
	const iMargins = 2 * (iCircuitInset + iRoomInset);
	const iBaseWidth = 3 * iLegacyRoomWidth + 2 * iRoomGap + iMargins;
	// Expand only if the actual heating surfaces and room labels require it.
	const iWidth = Math.max(iBaseWidth, ...aStrands.map((oStrand) => minimumRowWidth(oStrand.rooms, iRoomGap) + iMargins));
	const iCircuitWidth = iWidth - 2 * iCircuitInset;
	// Keep both collectors outside the circuit frame and clear of the SVG edge.
	const iCollectorInset = 34;
	const iSupplyX = iCollectorInset;
	const iReturnX = iWidth - iCollectorInset;
	// Compact return instrument sits above the common return. Only the
	// clearance to the first circuit frame remains below that pipe.
	const iMainReturnY = 400;
	let iY = iMainReturnY + 22;
	const aLayout = aCircuits.map((oCircuit, iCircuit) =>
	{
		const iCircuitTop = iY;
		const aRows = [];
		const bParameters = Boolean(oCircuit.room_target_entity || oCircuit.level_entity || oCircuit.slope_entity || Object.values(oCircuit.parameters || {}).some((oValue) => oValue.entity));
		iY += bParameters && iCircuit > 0 ? 242 : 46;
		for (const oStrand of aGroups[iCircuit])
		{
			const aRooms = oStrand.rooms;
			if (!aRooms.length) continue;
			const bManual = strandCount(oCircuit.strand_count) !== null;
			if (bManual) iY += 27;
			const iRowTop = iY;
			const iSupplyY = iRowTop + 73;
			const iReturnY = iRowTop + 223;
			const aWidths = roomWidths(aRooms, iCircuitWidth - 2 * iRoomInset, iRoomGap, iLegacyRoomWidth);
			let iNextX = iCircuitInset + iRoomInset;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = iNextX;
				const iRoomWidth = aWidths[iColumn];
				iNextX += iRoomWidth + iRoomGap;
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((iEmitterIndex, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitterIndex, x: iEmitterCenter, y: iRowTop + 143, width: iEmitterWidth };
				});
				return { index: oRoom.index, x: iX, y: iRowTop, width: iRoomWidth, height: 208, emitters: aEmitters };
			});
			aRows.push({ number: oStrand.number, name: oStrand.name, labelY: bManual ? iRowTop - 9 : null, supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts });
			iY = iReturnY + 25;
		}
		if (aRows.length === 0) iY += 52;
		const oLayout = { index: iCircuit, x: iCircuitInset, width: iCircuitWidth, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows };
		iY += 18;
		return oLayout;
	});
	return { width: iWidth, height: Math.max(480, iY), mainReturnY: iMainReturnY, supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout };
}

// --- src/components/svg.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     svgText
// Date:         2026-12-23
// Return Value: string
// Comments:     Safely construct SVG text labels.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function svgText(dX, dY, sText, sClass = 'label', sAnchor = 'start', iLimit = 45)
{
	return `<text x="${dX}" y="${dY}" class="${sClass}" text-anchor="${sAnchor}">${escapeHtml(shortLabel(sText, iLimit))}</text>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     infoGroup
// Date:         2026-12-23
// Return Value: string
// Comments:     Optional HA more-info target. Never invokes a control service.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function infoGroup(sEntity, sLabel, sContent)
{
	if (!sEntity)
	{
		return `<g><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
	}
	return htTemplate`<g class="info-target" tabindex="0" role="button" aria-label="${escapeHtml(sLabel)}: Entitätsdetails" data-entity="${escapeHtml(sEntity)}"><title>${escapeHtml(sLabel)}</title>${sContent}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateClass
// Date:         2026-12-23
// Return Value: string
// Comments:     Distinguish an unavailable signal from a known inactive state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stateClass(bState)
{
	return bState === true ? 'state-active' : bState === false ? 'state-off' : 'state-unknown';
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     stateLabel
// Date:         2026-12-23
// Return Value: string
// Comments:     German discrete-state label.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function stateLabel(bState)
{
	return bState === true ? htText('EIN') : bState === false ? htText('AUS') : htText('Unbekannt');
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     surfaceDefinitions
// Date:         2026-12-23
// Return Value: string
// Comments:     Theme-aware, local vector materials. No image or network assets.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function surfaceDefinitions()
{
	return `<defs>
		<linearGradient id="ht-panel-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-surface-top)"/><stop offset="1" stop-color="var(--ht-surface-bottom)"/></linearGradient>
		<linearGradient id="ht-boiler-front" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="var(--ht-boiler-front-light)"/><stop offset=".17" stop-color="var(--ht-boiler-front-mid)"/><stop offset=".84" stop-color="var(--ht-boiler-front-mid)"/><stop offset="1" stop-color="var(--ht-boiler-front-edge)"/></linearGradient>
		<linearGradient id="ht-boiler-coil" gradientUnits="userSpaceOnUse" x1="0" y1="220" x2="0" y2="130"><stop offset="0" stop-color="var(--ht-blue)"/><stop offset=".25" stop-color="var(--ht-thermal-cool)"/><stop offset=".5" stop-color="var(--ht-thermal-neutral)"/><stop offset=".75" stop-color="var(--ht-thermal-warm)"/><stop offset="1" stop-color="var(--ht-red)"/></linearGradient>
		<linearGradient id="ht-storage-coil" gradientUnits="userSpaceOnUse" x1="0" y1="272" x2="0" y2="176"><stop offset="0" stop-color="var(--ht-red)"/><stop offset=".25" stop-color="var(--ht-thermal-warm)"/><stop offset=".5" stop-color="var(--ht-thermal-neutral)"/><stop offset=".75" stop-color="var(--ht-thermal-cool)"/><stop offset="1" stop-color="var(--ht-blue)"/></linearGradient>
		<linearGradient id="ht-boiler-display" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-boiler-display-top)"/><stop offset="1" stop-color="var(--ht-boiler-display-bottom)"/></linearGradient>
		<linearGradient id="ht-metal-face" x1="0" y1="0" x2="1" y2=".16"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".12" stop-color="var(--ht-metal-light)"/><stop offset=".32" stop-color="var(--ht-metal-mid)"/><stop offset=".77" stop-color="var(--ht-metal-mid)"/><stop offset=".93" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-lid-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></linearGradient>
		<linearGradient id="ht-room-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ht-room-top)"/><stop offset="1" stop-color="var(--ht-room-bottom)"/></linearGradient>
		<linearGradient id="ht-hot-fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--ht-hot-edge)"/><stop offset=".5" stop-color="var(--ht-hot-light)"/><stop offset="1" stop-color="var(--ht-hot-edge)"/></linearGradient>
		<linearGradient id="ht-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9520"/><stop offset=".42" stop-color="#f55a0c"/><stop offset="1" stop-color="#c62c06"/></linearGradient>
		<linearGradient id="ht-flame-tongue" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb325"/><stop offset=".55" stop-color="#ff790a"/><stop offset="1" stop-color="#ed4508"/></linearGradient>
		<linearGradient id="ht-flame-core" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff5bc"/><stop offset=".55" stop-color="#ffe05a"/><stop offset="1" stop-color="#ffab0c"/></linearGradient>
		<radialGradient id="ht-pump-face"><stop offset="0" stop-color="var(--ht-metal-edge)"/><stop offset=".74" stop-color="var(--ht-metal-mid)"/><stop offset=".88" stop-color="var(--ht-metal-light)"/><stop offset="1" stop-color="var(--ht-metal-edge)"/></radialGradient>
	</defs>`;
}

// --- src/components/parameter.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     parameterControl
// Date:         2026-12-23
// Return Value: string
// Comments:     Compact SVG setpoint with optional accessible step buttons.
//               The displayed value is always the last confirmed HA state.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function parameterControl(iX, iY, iWidth, sLabel, sKey, oValue, bCompact = false, bInline = false)
{
	const iHeight = bCompact ? 38 : bInline ? 42 : 34;
	const iButton = bCompact ? 36 : bInline ? 42 : 36;
	const sValue = formatValue(oValue, 3);
	const sButtons = oValue?.write ? [-1, 1].map((iDirection) =>
	{
		const bAllowed = Boolean(parameterChange(oValue, iDirection));
		const iLeft = iDirection < 0 ? -iWidth / 2 : iWidth / 2 - iButton;
		const sAction = iDirection < 0 ? htText('verringern') : htText('erhöhen');
		return `<g class="parameter-button${bAllowed ? '' : ' disabled'}" data-parameter="${escapeHtml(sKey)}" data-direction="${iDirection}" role="button" tabindex="${bAllowed ? 0 : -1}" aria-disabled="${!bAllowed}" aria-label="${escapeHtml(sLabel)} ${sAction}"><title>${escapeHtml(sLabel)} ${sAction}</title><rect x="${iLeft}" y="${-iHeight / 2}" width="${iButton}" height="${iHeight}" rx="4"/>${svgText(iLeft + iButton / 2, 5, iDirection < 0 ? '−' : '+', 'parameter-sign', 'middle')}</g>`;
	}).join('') : '';
	const sTitle = oValue?.pending ? htText('Warte auf Bestätigung von Home Assistant') : oValue?.error || sLabel;
	return `<g class="parameter-control${oValue?.pending ? ' pending' : ''}${oValue?.error ? ' parameter-error' : ''}" data-setting="${escapeHtml(sKey)}" transform="translate(${iX} ${iY})"><title>${escapeHtml(sTitle)}</title><rect class="parameter-body" x="${-iWidth / 2}" y="${-iHeight / 2}" width="${iWidth}" height="${iHeight}" rx="5"/>${bCompact || bInline ? '' : svgText(0, -iHeight / 2 - 7, sLabel, 'tiny muted', 'middle')}${infoGroup(oValue?.entity, sLabel, svgText(0, 5, `${bCompact ? htText('Soll ') : ''}${sValue}${oValue?.pending ? ' …' : oValue?.error ? ' !' : ''}`, bCompact ? 'parameter-value storage-value' : 'parameter-value', 'middle', 24))}${sButtons}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     circuitParameterPanel
// Date:         2026-12-23
// Return Value: string
// Comments:     Three compact labeled rows; no controls for unbound entities.
//               First circuit sits in the header, others in their own section.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function circuitParameterPanel(oCircuit, iIndex, iX, iY, iWidth)
{
	const aParameters = [['room', htText('Raum-Soll')], ['level', htText('Verschiebung')], ['slope', htText('Neigung')]];
	const aRows = aParameters.filter(([sKey]) => oCircuit.parameters[sKey]?.entity);
	if (!aRows.length) return '';
	const iHeight = 38 + aRows.length * 50;
	const iControlWidth = 156;
	return `<g class="circuit-parameters" data-circuit="${iIndex}"><rect class="settings-panel" x="${iX}" y="${iY}" width="${iWidth}" height="${iHeight}" rx="6"/>${svgText(iX + 13, iY + 25, htTemplate`${oCircuit.name} · Heizkurve`, 'settings-heading', 'start', 35)}${aRows.map(([sKey, sLabel], iRow) => {
		const iCenterY = iY + 54 + iRow * 50;
		return `<g class="settings-row"><path class="settings-rule" d="M${iX + 13} ${iCenterY + 24} H${iX + iWidth - 12}"/>${svgText(iX + 13, iCenterY + 5, sLabel, 'settings-label')}${parameterControl(iX + iWidth - iControlWidth / 2 - 12, iCenterY, iControlWidth, sLabel, `${iIndex}.${sKey}`, oCircuit.parameters[sKey], false, true)}</g>`;
	}).join('')}</g>`;
}

// --- src/animation/flow.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual speed only, not a physical velocity calculation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function flowDuration(dFlowLph)
{
	return clamp(2.7 - (Number.isFinite(dFlowLph) ? dFlowLph : 0) / 750, 0.45, 2.7);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pumpDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual rotational speed; the pump is independently switched.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pumpDuration(oModulation)
{
	return clamp(3.2 - (oModulation?.value ?? 25) * 0.026, 0.55, 3.2);
}

// --- src/components/pipe.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipe
// Date:         2026-12-23
// Return Value: string
// Comments:     Draw directional pipes. Animation requires measured flow.
//               Branch motion is schematic at fixed speed when enabled.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pipe(sPath, sType, bActive = false, dFlow = null, bAnimate = false, bBridge = false, bSchematic = false, bBranch = false)
{
	const sClass = `pipe ${sType}${bActive ? ' conducting' : ''}`;
	return `<g>${bBridge ? `<path class="pipe-bridge" d="${sPath}"/>` : ''}<path class="pipe-rim ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/><path class="${sClass}" d="${sPath}"/><path class="pipe-shine ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/>${bActive && bAnimate && (bBranch || Number.isFinite(dFlow)) ? `<path class="flow-motion${bSchematic ? ' schematic' : ''}${bBranch ? ' branch-motion' : ''}" d="${sPath}" style="--flow-duration:${bBranch ? '2.20' : flowDuration(dFlow).toFixed(2)}s"/>` : ''}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     junction
// Date:         2026-12-23
// Return Value: string
// Comments:     A filled junction explicitly indicates a hydraulic connection.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function junction(iX, iY, sType, bActive = false)
{
	return `<circle cx="${iX}" cy="${iY}" r="5" class="junction ${sType}${bActive ? ' conducting' : ''}"/>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipeCrossingMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Leave a transparent clearance on the underpassing pipe.
//               The continuous overpassing return has no junction here.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pipeCrossingMask(iX, iY, iWidth, iHeight)
{
	return `<defs><mask id="ht-heating-supply-crossing" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><rect class="pipe-crossing-cutout" x="${iX - 6.5}" y="${iY - 12}" width="13" height="24" fill="black"/></mask></defs>`;
}

// --- src/components/measurement.js ---
const FLOW_METER_RADIUS = 13;

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     inlineMeterMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Interrupt all visible pipe layers behind the transparent meter.
//               The measured path, flow animation and topology stay unchanged.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function inlineMeterMask(dX, dY, iWidth, iHeight)
{
	return `<defs><mask id="ht-inline-meter-cutout" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><circle class="inline-meter-cutout" cx="${dX}" cy="${dY}" r="${FLOW_METER_RADIUS}" fill="black"/></mask></defs>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     instrumentSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Schematic hydraulic instrument marks. Temperature and pressure
//               have a measuring connection; the flow meter is inline.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function instrumentSymbol(dX, dPipeY, bBelow, sKind)
{
	const bInline = sKind === 'flow';
	const dRadius = bInline ? FLOW_METER_RADIUS : 12;
	const dCenterY = bInline ? dPipeY : dPipeY + (bBelow ? 17 : -17);
	const sLeader = bInline ? '' : `<path class="instrument-leader" d="M${dX} ${dPipeY} V${dCenterY + (bBelow ? -dRadius : dRadius)}"/><circle class="instrument-tap" cx="${dX}" cy="${dPipeY}" r="2.6"/>`;
	let sMark;
	if (sKind === 'pressure')
	{
		sMark = '<path class="instrument-mark pressure-arrow" d="M-7 7 L5.7 -5.7"/><path class="instrument-arrowhead" d="M7.5 -7.5 L0.5 -5.8 L5.8 -0.5 Z"/>';
	}
	else if (bInline)
	{
		// Upper and lower arcs bow toward the centre, as in the supplied
		// reference. The external pipe terminates at the circular outline.
		sMark = '<path class="instrument-mark flow-arc" d="M-9 -9.38 Q0 0.6 9 -9.38"/><path class="instrument-mark flow-arc" d="M-9 9.38 Q0 -0.6 9 9.38"/>';
	}
	else
	{
		sMark = '<g transform="translate(-1 0)"><path class="instrument-mark thermometer" d="M-2.5 2 V-6.5 A2.5 2.5 0 0 1 2.5 -6.5 V2 A4.2 4.2 0 1 1 -2.5 2 Z"/><path class="instrument-mark thermometer-column" d="M0 -3.5 V6"/><circle class="instrument-mercury" cx="0" cy="6" r="1.8"/><path class="instrument-mark thermometer-ticks" d="M5.2 -6 H7.3 M5.2 -2 H6.8"/></g>';
	}
	return `${sLeader}<g class="instrument-symbol" data-instrument="${sKind}" transform="translate(${dX} ${dCenterY})"><circle class="instrument-bubble" cx="0" cy="0" r="${dRadius}"/>${sMark}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     measurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Preserve entity, measured value and pipe position while using
//               the corresponding schematic measurement symbol.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function measurement(dX, dPipeY, sLabel, oValue, iDigits = 1, sColor = '', bBelow = false, sKind = 'temperature')
{
	const dLabelY = bBelow ? dPipeY + 53 : dPipeY - 72;
	const dValueY = dLabelY + (bBelow ? 34 : 32);
	return infoGroup(oValue?.entity, `${sLabel}: ${formatValue(oValue, iDigits)}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}">${instrumentSymbol(dX, dPipeY, bBelow, sKind)}${svgText(dX, dLabelY, sLabel, 'metric-label muted', 'middle', 24)}${svgText(dX, dValueY, formatValue(oValue, iDigits), `value metric-value ${sColor}`, 'middle', 20)}</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     compactReturnMeasurement
// Date:         2026-12-23
// Return Value: string
// Comments:     Place the return thermometer, caption and reading side by side
//               above the common return, aligned to the right-hand collector.
//               Keep the actual measuring tap, entity and original sensor value.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function compactReturnMeasurement(dX, dPipeY, oValue)
{
	const dBaselineY = dPipeY - 13;
	const sValue = formatValue(oValue, 1);
	return infoGroup(oValue?.entity, htTemplate`Rücklauf: ${sValue}`,
		`<g class="measurement-point" data-pipe-y="${dPipeY}" data-layout="compact-return">${instrumentSymbol(dX, dPipeY, false, 'temperature')}${svgText(dX + 20, dBaselineY, htText('Rücklauf'), 'metric-label muted', 'start', 24)}${svgText(dX + 103, dBaselineY, sValue, 'value metric-value cool-text return-value', 'start', 20)}</g>`);
}

// --- src/components/boiler.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Shared boiler and external pipe connection coordinates.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerPorts()
{
	return { supply: { x: 374, y: 130 }, return: { x: 374, y: 220 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerEnergy
// Comments:     Fit comparison into the existing 51-unit readout panel.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boilerEnergy(oValue, iX, sLabel, sColor, bCompare)
{
	if (!oValue.entity) return '';
	if (!bCompare) return infoGroup(oValue.entity, sLabel, `<g class="boiler-energy">${svgText(iX, 269, sLabel, 'tiny muted', 'middle')}${svgText(iX, 293, formatValue(oValue, 2), `energy-reading ${sColor}`, 'middle')}</g>`);
	const oComparison = energyComparisonLabel(oValue.comparison);
	const sDelta = svgText(iX, 297, oComparison.text, `energy-comparison energy-${oComparison.kind}`, 'middle', 36);
	const sFittedDelta = Array.from(oComparison.text).length > 16 ? sDelta.replace('<text ', '<text textLength="132" lengthAdjust="spacingAndGlyphs" ') : sDelta;
	return infoGroup(oValue.entity, `${sLabel} · ${oComparison.title}`, `<g class="boiler-energy energy-with-comparison"><title>${escapeHtml(oComparison.title)}</title>${svgText(iX, 260, sLabel, 'energy-caption muted', 'middle')}${svgText(iX, 280, formatValue(oValue, 2), `energy-reading ${sColor}`, 'middle')}${sFittedDelta}</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boiler
// Date:         2026-12-23
// Return Value: string
// Comments:     Continuous primary heat exchanger from lower return to upper
//               supply. Burner, heating permission and measured flow are independent.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function boiler(oConfig, oData)
{
	const oFuel = fuelLabels(oConfig.fuel_type);
	const bActive = oData.burner === true;
	const bFlow = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const bCompare = oConfig.show_energy_comparison && Boolean(oData.gas.entity || oData.electricity.entity);
	const oPorts = boilerPorts();
	const oAvailability = oData.plantAvailability;
	const sAvailability = oAvailability.state === 'unavailable' ? htText('Anlagendaten fehlen') : oAvailability.state === 'partial' ? htText('Anlagendaten unvollständig') : '';
	const sAvailabilityDetails = oAvailability.missing.length ? htTemplate`Nicht verfügbar: ${oAvailability.missing.join(', ')}` : '';
	// Six passes in the right half of the device, with both ends on the
	// same side. The path starts at the return port, so the travelling
	// dashes follow the water towards the pump. Colour is schematic.
	const sCoil = `M${oPorts.return.x} ${oPorts.return.y} H240 Q231 220 231 211 Q231 202 240 202 H327 Q336 202 336 193 Q336 184 327 184 H240 Q231 184 231 175 Q231 166 240 166 H327 Q336 166 336 157 Q336 148 327 148 H240 Q231 148 231 139 Q231 130 240 130 H${oPorts.supply.x}`;
	const sCoilClass = `boiler-heat-exchanger${bFlow ? ' conducting' : ''}`;
	const sHeatExchanger = htTemplate`<g class="${sCoilClass}" data-flow="${bFlow ? 'measured' : oData.flowing === false ? 'stopped' : 'unknown'}" data-primary-inlet="lower-return" data-primary-outlet="upper-supply">
		<title>Wärmetauscher: Rücklauf unten, Vorlauf oben. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
		<path class="boiler-coil-edge" d="${sCoil}"/><path class="boiler-coil-tube" d="${sCoil}"/><path class="boiler-coil-light" d="${sCoil}"/>
		${bFlow && bAnimate && Number.isFinite(oData.flowLph) ? `<path class="flow-motion boiler-flow-motion" d="${sCoil}" style="--flow-duration:${flowDuration(oData.flowLph).toFixed(2)}s"/>` : ''}
		<circle class="boiler-port" cx="${oPorts.return.x}" cy="${oPorts.return.y}" r="5"/><circle class="boiler-port" cx="${oPorts.supply.x}" cy="${oPorts.supply.y}" r="5"/>
	</g>`;
	// Five layered paths share a fixed baseline; only the individual flame
	// tongues move. No geometry changes are driven by sensor updates.
	const sFlame = `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(106 89)">
		<path class="flame-outer" d="M32 2 C40 12 38 23 48 31 C52 25 51 20 50 16 C64 31 66 44 59 55 C53 65 43 68 32 68 C13 68 2 57 4 43 C5 33 12 26 17 20 C15 30 18 34 21 37 C23 22 33 15 32 2Z"/>
		<path class="flame-tongue flame-left" d="M30 66 C12 66 5 54 8 43 C10 35 16 32 18 23 C20 36 29 40 29 49 C32 44 34 40 33 33 C45 48 42 61 30 66Z"/>
		<path class="flame-tongue flame-right" d="M37 67 C25 60 28 51 35 42 C43 32 45 26 43 17 C55 29 56 39 53 46 C59 43 61 38 61 34 C67 52 57 66 37 67Z"/>
		<path class="flame-middle" d="M32 17 C39 30 34 37 44 45 C48 50 50 57 45 62 C39 69 22 69 18 59 C15 50 23 44 24 37 C28 41 29 45 29 48 C34 38 31 28 32 17Z"/>
		<path class="flame-inner" d="M32 39 C34 47 43 53 39 61 C35 69 24 67 24 59 C24 52 30 47 32 39Z"/>
	</g>`;
	// A wall-mounted appliance: bevelled enclosure, recessed status display,
	// and a separate energy readout. The physical outline and ports stay fixed.
	return htTemplate`<g class="boiler-component">
		<rect class="component-body" x="46" y="22" width="${oPorts.supply.x - 46}" height="290" rx="9"/>
		<rect class="boiler-front" x="53" y="29" width="314" height="276" rx="7"/>
		<path class="boiler-case-highlight" d="M59 37 Q59 34 64 34 H356"/>
		<path class="boiler-case-edge" d="M370 37 V296 Q370 308 358 308 H62"/>
		${svgText(210, 57, oConfig.boiler_name || htText('Wärmeerzeuger'), 'heading boiler-heading', 'middle', 25)}
		<g class="plant-data-status" data-plant-status="${oAvailability.state}"><title>${escapeHtml(sAvailabilityDetails)}</title>${svgText(210, 75, sAvailability, 'tiny state-unknown', 'middle', 36)}</g>
		<rect class="boiler-display-rim" x="62" y="81" width="296" height="162" rx="9"/>
		<rect class="boiler-display" x="66" y="85" width="288" height="154" rx="6"/>
		<path class="boiler-display-divider" d="M210 95 V229"/>
		${infoGroup(oConfig.entities.burner, `${oFuel.burner}: ${stateLabel(oData.burner)}`, sFlame + svgText(138, 181, oFuel.burner, 'label boiler-label', 'middle') + svgText(138, 200, oData.burner === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown', 'middle'))}
		${oConfig.entities.burner_modulation ? infoGroup(oData.burnerModulation.entity, oFuel.modulation, svgText(138, 231, formatValue(oData.burnerModulation, 1, 1), 'large-value boiler-modulation', 'middle')) : infoGroup(oConfig.entities.burner, oFuel.burner, svgText(138, 231, oData.burner === null ? '—' : stateLabel(oData.burner), 'large-value boiler-modulation', 'middle'))}
		${infoGroup(oConfig.entities.heating_enabled, htTemplate`Raumheizung: ${stateLabel(oData.heatingEnabled)} (Freigabe, nicht Heizanforderung)`, `<g class="heating-status" data-state="${stateClass(oData.heatingEnabled)}"><circle class="heating-permission-dot ${stateClass(oData.heatingEnabled)}" cx="224" cy="100" r="4"/>${svgText(288, 105, htText('Raumheizung'), 'label boiler-label heating-permission-label', 'middle')}${svgText(288, 118, oData.heatingEnabled === null ? htText('Unbekannt') : '', 'value boiler-state state-exception state-unknown heating-permission-warning', 'middle')}</g>`)}
		${sHeatExchanger}
		<rect class="energy-panel" x="62" y="${bCompare ? 246 : 251}" width="296" height="${bCompare ? 56 : 51}" rx="6"/><path class="component-divider" d="M210 ${bCompare ? 252 : 257} V296"/>
		${boilerEnergy(oData.gas, 138, htTemplate`${oFuel.short} heute`, 'warm-text', oConfig.show_energy_comparison)}
		${boilerEnergy(oData.electricity, 282, htText('Strom heute'), 'cool-text', oConfig.show_energy_comparison)}
		<title>${escapeHtml(oConfig.boiler_name)} · Wärmeerzeuger</title></g>`;
}

// --- src/components/pump.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pump
// Date:         2026-12-23
// Return Value: string
// Comments:     Fixed hydraulic delivery triangle pointing in flow direction.
//               A separate rotating ring indicates pump operation without
//               rotating the functional symbol itself.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function pump(oConfig, oData, iX, iY)
{
	const sSpin = oData.pump === true ? ' spinning' : '';
	const sSymbol = `<g class="pump-symbol" transform="translate(${iX} ${iY})"><circle class="pump-body" r="24"/><path class="pump-direction${oData.pump === true ? ' running' : ''}" d="M-11 -14 L19 0 L-11 14 Z"/><g class="pump-rotor${sSpin}" style="--pump-duration:${pumpDuration(oData.pumpModulation).toFixed(2)}s"><circle class="pump-motion-ring" r="19"/></g></g>`;
	const sLabel = svgText(iX, iY - 38, htText('Pumpe'), 'label pump-label', 'middle') + svgText(iX, iY - 58, oData.pump === null ? htText('Unbekannt') : '', 'state-exception state-unknown', 'middle');
	return infoGroup(oConfig.entities.pump, htTemplate`Umwälzpumpe: ${stateLabel(oData.pump)}`, sSymbol + sLabel) + infoGroup(oData.pumpModulation.entity, htText('Pumpenmodulation'), svgText(iX, iY + 51, formatValue(oData.pumpModulation, 1, 1), 'value', 'middle'));
}

// --- src/components/storage-tank.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storagePorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Primary-side connections for the owner's schematic: hot
//               supply enters low on the left; cooler return exits high right.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function storagePorts(iX)
{
	return { inlet: { x: iX, y: 272 }, outlet: { x: iX + 190, y: 176 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     storageTank
// Date:         2026-12-23
// Return Value: string
// Comments:     Indirect cylinder with a continuous primary-side heat exchanger.
//               The continuous red/blue gradient denotes supply/return, not a
//               measured temperature distribution. No assumed potable-water connections.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function storageTank(oConfig, oData, iX, bFlow, bAnimate)
{
	const oPorts = storagePorts(iX);
	const iCenter = iX + 95;
	const sStatus = oData.charge === true ? htText('Ladung aktiv') : oData.charge === false ? htText('Keine Ladung') : htText('Ladezustand unbekannt');
	const sSupply = `M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 152} Q${iX + 166} 272 ${iX + 166} 260 Q${iX + 166} 248 ${iX + 152} 248 H${iX + 38} Q${iX + 24} 248 ${iX + 24} 236 Q${iX + 24} 224 ${iX + 38} 224 H${iCenter}`;
	const sReturn = `M${iCenter} 224 H${iX + 152} Q${iX + 166} 224 ${iX + 166} 212 Q${iX + 166} 200 ${iX + 152} 200 H${iX + 38} Q${iX + 24} 200 ${iX + 24} 188 Q${iX + 24} 176 ${iX + 38} 176 H${oPorts.outlet.x}`;
	return htTemplate`<g class="storage-component">
		<path class="tank-vessel" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		<path class="tank-lid" d="M${iX} 38 Q${iCenter} 8 ${iX + 190} 38 Q${iCenter} 68 ${iX} 38 Z"/><path class="tank-seam" d="M${iX} 38 Q${iCenter} 68 ${iX + 190} 38"/><path class="tank-bottom" d="M${iX} 307 Q${iCenter} 337 ${iX + 190} 307 V318 Q${iCenter} 348 ${iX} 318 Z"/>
		${infoGroup(oData.storageTemperature.entity, htText('Speichertemperatur'), svgText(iCenter, 94, formatValue(oData.storageTemperature), 'large-value', 'middle'))}
		${oData.storageTarget.write ? parameterControl(iCenter, 132, 166, htText('Warmwasser-Soll'), 'storage', oData.storageTarget, true) : infoGroup(oData.storageTarget.entity, htText('Speicher-Sollwert'), svgText(iCenter, 133, htTemplate`Soll ${formatValue(oData.storageTarget)}`, 'tiny muted', 'middle'))}
		<g class="storage-coil ${oData.charge === true ? 'charging' : ''}" data-primary-inlet="lower" data-primary-outlet="upper">
			<title>Interner Wärmetauscher: Vorlauf unten hinein, Rücklauf oben heraus. Farbverlauf schematisch; keine gemessene Temperaturverteilung.</title>
			<g class="coil-inlet">${pipe(sSupply, 'supply', bFlow, oData.flowLph, bAnimate)}</g>
			<g class="coil-outlet">${pipe(sReturn, 'return', bFlow, oData.flowLph, bAnimate)}</g>
		</g>
		<circle class="hydraulic-port" cx="${oPorts.inlet.x}" cy="${oPorts.inlet.y}" r="5"/>
		<circle class="hydraulic-port" cx="${oPorts.outlet.x}" cy="${oPorts.outlet.y}" r="5"/>
		${oData.charge !== true && oData.charge !== false ? svgText(iCenter, 356, sStatus, `storage-status ${stateClass(oData.charge)}`, 'middle', 27) : ''}
		${infoGroup(oConfig.entities.charge, htTemplate`Warmwasserladung: ${sStatus}`, svgText(iCenter, 301, oConfig.storage_name, 'storage-name', 'middle', 20))}
	</g>`;
}

// --- src/components/emitters.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterPorts
// Date:         2026-12-23
// Return Value: object
// Comments:     Explicit geometry shared by emitter and external branch pipes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterPorts(oPosition)
{
	return { inlet: { x: oPosition.x - 48, y: oPosition.y - 15.6 }, outlet: { x: oPosition.x + 48, y: oPosition.y + 15.6 } };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterSymbol
// Date:         2026-12-23
// Return Value: string
// Comments:     Radiator with top/bottom connections or continuous floor loop.
//               Color indicates the local heating request, independently of plant flow.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterSymbol(oEmitter, oPosition)
{
	const iX = oPosition.x;
	const iY = oPosition.y;
	const oPorts = { inlet: { x: iX - 40, y: iY - 13 }, outlet: { x: iX + 40, y: iY + 13 } };
	const sKind = oEmitter.kind;
	const bRequested = sKind === 'request' || sKind === 'estimate';
	const sStatusClass = sKind === 'unknown' ? 'state-unknown' : sKind === 'unmonitored' ? 'state-unmonitored' : bRequested ? 'state-active' : 'state-off';
	const sStatus = sKind === 'unknown' ? '?' : '';
	const sSurfaceClass = `surface ${bRequested ? 'requested' : ''}`;
	let sSymbol;
	if (oEmitter.type === 'floor')
	{
		const sCoil = 'M-40 -13 H-35 Q-30 -13 -30 -8 V5 A7.5 7.5 0 0 0 -15 5 V-5 A7.5 7.5 0 0 1 0 -5 V5 A7.5 7.5 0 0 0 15 5 V-5 A7.5 7.5 0 0 1 30 -5 V9 Q30 13 34 13 H40';
		sSymbol = `<rect class="floor-body" x="${iX - 40}" y="${iY - 21}" width="80" height="42" rx="5"/><rect class="emitter-inset" x="${iX - 36}" y="${iY - 17}" width="72" height="34" rx="3"/><g transform="translate(${iX} ${iY})"><path class="floor-coil-rim" d="${sCoil}"/><path class="floor-coil" d="${sCoil}"/><path class="floor-coil-shine" d="${sCoil}"/></g>`;
	}
	else
	{
		const sFins = Array.from({ length: 8 }, (_, iIndex) => `<rect class="radiator-fin" x="${iX - 33 + iIndex * (60 / 7)}" y="${iY - 15}" width="6" height="30" rx="2"/>`).join('');
		sSymbol = `<rect class="radiator-body" x="${iX - 40}" y="${iY - 20}" width="80" height="40" rx="5"/><path class="radiator-manifold" d="M${oPorts.inlet.x} ${oPorts.inlet.y} H${iX + 30} M${iX - 30} ${iY + 13} H${oPorts.outlet.x}"/>${sFins}`;
	}
	return infoGroup(sKind === 'unmonitored' ? '' : oEmitter.entity || oEmitter.switch_entity, htTemplate`${oEmitter.name}: ${oEmitter.status} (kein Durchflussnachweis)`, htTemplate`<g class="${sSurfaceClass}" data-emitter-state="${sKind}" transform="translate(${iX} ${iY}) scale(1.2) translate(${-iX} ${-iY})">${sSymbol}</g>${svgText(iX - (oEmitter.type === 'floor' ? 5 : 0), iY + 45, oEmitter.name, 'emitter-label', 'middle', 17)}${svgText(iX, iY - 33, sStatus, `emitter-status ${sStatusClass}`, 'middle', 20)}<title>${escapeHtml(oEmitter.name)} · ${escapeHtml(oEmitter.status)} · schematisch</title>`);
}

// --- src/components/valve.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     changeoverValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Conventional three-port functional symbol: common inlet left,
//               cylinder branch above, heating branch below. Position is a
//               model derived from the charging bit, not valve feedback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function changeoverValve(sEntity, sRoute, iX, iY)
{
	const sHeating = sRoute === 'heating' ? ' selected' : '';
	const sStorage = sRoute === 'storage' ? ' selected' : '';
	return infoGroup(sEntity, htText('Dreiwege-Umschaltventil (Ladezustand)'), `<g class="changeover-valve" data-route="${sRoute}">
		<g transform="translate(${iX} ${iY})">
			<path class="valve-port common${sRoute === 'unknown' ? '' : ' selected'}" d="M-15 -8 L0 0 L-15 8 Z"/>
			<path class="valve-port storage${sStorage}" d="M-8 -15 L0 0 L8 -15 Z"/>
			<path class="valve-port heating${sHeating}" d="M-8 15 L0 0 L8 15 Z"/>
		</g>
	</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Functional open/closed indication inferred from the request or
//               switch output, never a measured valve position.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function emitterValve(oEmitter, iX, iY)
{
	if (oEmitter.kind === 'unmonitored')
	{
		return htTemplate`<g class="emitter-valve unmonitored" data-valve-state="unmonitored" transform="translate(${iX} ${iY})"><title>Ventilstellung nicht überwacht</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/></g>`;
	}
	const sState = oEmitter.kind === 'unknown' ? 'unknown' : oEmitter.kind === 'off' ? 'closed' : 'open';
	const sLabel = sState === 'open' ? htText('Auf (abgeleitet)') : sState === 'closed' ? htText('Zu (abgeleitet)') : htText('Stellung unbekannt');
	return htTemplate`<g class="emitter-valve ${sState}" data-valve-state="${sState}" transform="translate(${iX} ${iY})"><title>${sLabel}; keine Stellungsrückmeldung</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/><path class="valve-actuator-stem" d="M0 0 H-9"/><rect class="valve-actuator" x="-15" y="-4" width="6" height="8"/><path class="valve-indicator" d="${sState === 'open' ? 'M0 -9 V9' : sState === 'closed' ? 'M-8 0 H8' : 'M-3 -3 L3 3 M3 -3 L-3 3'}"/></g>`;
}

// --- src/topology/render.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderTopology
// Date:         2026-12-23
// Return Value: string
// Comments:     Build a closed, schematic hydraulic loop with separate supply
//               and return. Branch animations require measured circuit flow and demand.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderTopology(oConfig, oData)
{
	const oLayout = buildLayout(oData.circuits);
	const iWidth = oLayout.width;
	const iSupplyX = oLayout.supplyX;
	const iReturnX = oLayout.returnX;
	const iTankX = iWidth - 246;
	const oTankPorts = storagePorts(iTankX);
	const oBoilerPorts = boilerPorts();
	// Join the storage return directly at the right-hand return collector.
	// The vertical heating return and horizontal common return meet at this T.
	const iReturnJoinX = iReturnX;
	const iValveX = iTankX - 54;
	const iCommonSupplyY = 310;
	const iSupplyY = 356;
	const iReturnY = oLayout.mainReturnY;
	// Both boiler ports are on the right. The return riser sits below the
	// pump and crosses the heating supply without a hydraulic connection.
	const iBoilerReturnRiserX = oBoilerPorts.return.x + 34;
	const iReturnMetricX = iReturnX - 224;
	const bHeating = oData.route === 'heating' && oData.flowing === true;
	const bStorage = oConfig.show_storage && oData.route === 'storage' && oData.flowing === true;
	const bMain = oData.flowing === true;
	const bAnimate = oConfig.animations !== false;
	const aRows = oLayout.circuits.flatMap((oCircuit) => oCircuit.rows).filter((oRow) => oRow.rooms.some((oRoom) => oRoom.emitters.length > 0));
	const iLastSupply = aRows.length ? aRows.at(-1).supplyY : iSupplyY;
	const iLastReturn = aRows.length ? aRows.at(-1).returnY : iReturnY;
	const iMetricFirst = 510;
	const dMetricGap = (iValveX - 55 - iMetricFirst) / 2;
	const dFlowMeterX = iMetricFirst + dMetricGap;
	const aContent = [surfaceDefinitions(), inlineMeterMask(dFlowMeterX, iCommonSupplyY, iWidth, oLayout.height), pipeCrossingMask(iBoilerReturnRiserX, iSupplyY, iWidth, oLayout.height)];

	// Shared supply and return are drawn once, regardless of operating mode.
	// The heating supply crosses the boiler return with a visible bridge.
	if (aRows.length)
	{
		aContent.push(pipe(`M${iReturnX} ${iLastReturn} V${iReturnY}`, 'return', bHeating, oData.flowLph, bAnimate));
	}
	aContent.push(pipe(`M${iReturnJoinX} ${iReturnY} H${iBoilerReturnRiserX} V${oBoilerPorts.return.y} H${oBoilerPorts.return.x}`, 'return', bHeating || bStorage, oData.flowLph, bAnimate));
	if (oConfig.show_storage)
	{
		aContent.push(pipe(`M${oTankPorts.outlet.x} ${oTankPorts.outlet.y} H${iReturnJoinX} V${iReturnY}`, 'return', bStorage, oData.flowLph, bAnimate));
		// Without heating branches this is simply an elbow, not a T.
		if (aRows.length) aContent.push(junction(iReturnJoinX, iReturnY, 'return', bStorage || bHeating));
		aContent.push(pipe(`M${iValveX} ${iCommonSupplyY} V${oTankPorts.inlet.y} H${oTankPorts.inlet.x}`, 'supply', bStorage, oData.flowLph, bAnimate));
	}
	if (aRows.length)
	{
		aContent.push(`<g class="heating-supply-underpass" mask="url(#ht-heating-supply-crossing)">${pipe(`M${iValveX} ${iCommonSupplyY} V${iSupplyY} H${iSupplyX} V${iLastSupply}`, 'supply', bHeating, oData.flowLph, bAnimate)}</g>`);
	}
	aContent.push(`<g class="primary-supply" mask="url(#ht-inline-meter-cutout)">${pipe(`M${oBoilerPorts.supply.x} ${oBoilerPorts.supply.y} H461 V${iCommonSupplyY} H${iValveX}`, 'supply', bMain, oData.flowLph, bAnimate)}</g>`);
	aContent.push(boiler(oConfig, oData));
	aContent.push(pump(oConfig, oData, 420, oBoilerPorts.supply.y));
	if (oLayout.circuits[0]?.parameters)
	{
		const iPanelX = 518;
		const iPanelWidth = Math.min(302, iValveX - iPanelX - 22);
		aContent.push(circuitParameterPanel(oData.circuits[0], 0, iPanelX, 25, iPanelWidth));
	}
	if (oConfig.show_storage)
	{
		aContent.push(storageTank(oConfig, oData, iTankX, bStorage, bAnimate));
		aContent.push(changeoverValve(oConfig.entities.charge, oData.route, iValveX, iCommonSupplyY));
	}

	// The instruments are attached to the common lines upstream of the route
	// change. They remain valid in heating and DHW mode; no values are invented.
	aContent.push(measurement(iMetricFirst, iCommonSupplyY, htText('Vorlauf'), oData.supply, 1, 'warm-text'));
	aContent.push(measurement(dFlowMeterX, iCommonSupplyY, htText('Volumenstrom'), oData.flow, 3, '', false, 'flow'));
	aContent.push(measurement(iMetricFirst + dMetricGap * 2, iCommonSupplyY, htText('Anlagendruck'), oData.pressure, 2, '', false, 'pressure'));
	aContent.push(compactReturnMeasurement(iReturnMetricX, iReturnY, oData.return));

	// Each row is a supply/return manifold with parallel emitters. Multiple
	// circuits get their own branch; no separate circuit flow is invented.
	for (const oCircuitLayout of oLayout.circuits)
	{
		const oCircuit = oData.circuits[oCircuitLayout.index];
		const bCircuitMeasured = Number.isFinite(oCircuit.flowLph) && oCircuit.flowLph > FLOW_THRESHOLD;
		const bUseMainFlow = !oCircuit.flow.entity && bHeating && oData.circuits.length === 1;
		const bCircuitAvailable = oData.route === 'heating' && (bCircuitMeasured || bUseMainFlow);
		const dManifoldFlow = bCircuitMeasured ? oCircuit.flowLph : bUseMainFlow ? oData.flowLph : null;
		const bCircuitMotion = bCircuitAvailable && Number.isFinite(dManifoldFlow) && dManifoldFlow > FLOW_THRESHOLD;
		aContent.push(`<rect class="circuit-body" x="${oCircuitLayout.x}" y="${oCircuitLayout.top}" width="${oCircuitLayout.width}" height="${oCircuitLayout.bottom - oCircuitLayout.top}" rx="9"/>`);
		aContent.push(svgText(oCircuitLayout.x + 17, oCircuitLayout.top + 29, oCircuit.name, 'heading', 'start', 40));
		const aCircuitLabels = [];
		if (oCircuit.pumpEntity) aCircuitLabels.push(htTemplate`Pumpe ${stateLabel(oCircuit.pump)}`);
		if (oCircuit.flow.entity) aCircuitLabels.push(htTemplate`Durchfluss ${formatValue(oCircuit.flow, 3)}`);
		if (oCircuit.supply.entity) aCircuitLabels.push(`VL ${formatValue(oCircuit.supply)}`);
		if (oCircuit.return.entity) aCircuitLabels.push(`RL ${formatValue(oCircuit.return)}`);
		aContent.push(svgText(oCircuitLayout.x + oCircuitLayout.width - 17, oCircuitLayout.top + 29, aCircuitLabels.join('  ·  '), 'tiny muted', 'end', 90));
		if (oCircuitLayout.parameters && oCircuitLayout.index > 0)
		{
			aContent.push(circuitParameterPanel(oCircuit, oCircuitLayout.index, iWidth - 385, oCircuitLayout.top + 38, 320));
		}
		if (!oCircuitLayout.rows.length)
		{
			aContent.push(svgText(iWidth / 2, oCircuitLayout.top + (oCircuitLayout.parameters && oCircuitLayout.index > 0 ? 250 : 83), htText('Noch keine Räume konfiguriert'), 'label muted', 'middle'));
		}
		for (const oRow of oCircuitLayout.rows)
		{
			if (oRow.labelY !== null) aContent.push(svgText(oCircuitLayout.x + 14, oRow.labelY, oRow.name, 'tiny muted strand-label', 'start', 48));
			for (const oRoomLayout of oRow.rooms)
			{
				aContent.push(`<rect class="room-body" data-strand="${oRow.number}" data-room="${oRoomLayout.index}" data-circuit="${oCircuitLayout.index}" x="${oRoomLayout.x}" y="${oRoomLayout.y}" width="${oRoomLayout.width}" height="${oRoomLayout.height}" rx="5"/>`);
			}
			const aEmitters = oRow.rooms.flatMap((oRoom) => oRoom.emitters);
			if (aEmitters.length)
			{
				const iEnd = Math.max(...aEmitters.map((oEmitter) => oEmitter.x - 60));
				const iStart = Math.min(...aEmitters.map((oEmitter) => oEmitter.x + 60));
				aContent.push(pipe(`M${iSupplyX} ${oRow.supplyY} H${iEnd}`, 'supply', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(pipe(`M${iStart} ${oRow.returnY} H${iReturnX}`, 'return', bCircuitAvailable, dManifoldFlow, bCircuitMotion && bAnimate, false, true));
				aContent.push(junction(iSupplyX, oRow.supplyY, 'supply', bCircuitAvailable), junction(iReturnX, oRow.returnY, 'return', bCircuitAvailable));
			}
			for (const oRoomLayout of oRow.rooms)
			{
				const oRoom = oCircuit.rooms[oRoomLayout.index];
				const iCenter = oRoomLayout.x + oRoomLayout.width / 2;
				const bCompact = oRoomLayout.width < 270;
				const bTarget = oRoomLayout.emitters.length > 0 && Boolean(oRoom.target?.entity);
				const bSplitTemperature = bCompact && bTarget;
				const iNameLimit = Math.min(40, Math.floor((oRoomLayout.width - 18) / 13));
				const sHeading = svgText(iCenter, oRoomLayout.y + (bSplitTemperature ? 24 : 28), oRoom.name, 'room-heading', 'middle', iNameLimit);
				aContent.push(sHeading.replace('<text ', `<text aria-label="${escapeHtml(oRoom.name)}" `));
				const sActual = htTemplate`Ist ${formatValue(oRoom.actual)}`;
				const sTarget = htTemplate`Soll ${formatValue(oRoom.target)}`;
				const sTemperature = bSplitTemperature ?
					svgText(iCenter, oRoomLayout.y + 44, sActual, 'room-temperature compact-room-temperature', 'middle', 24) +
					svgText(iCenter, oRoomLayout.y + 61, sTarget, 'room-temperature compact-room-temperature', 'middle', 24) :
					svgText(iCenter, oRoomLayout.y + 54, `${sActual}${bTarget ? `  /  ${sTarget}` : ''}`, 'room-temperature', 'middle', 42);
				aContent.push(infoGroup(oRoom.actual?.entity || (bTarget ? oRoom.target?.entity : ''), bTarget ? htText('Raumtemperatur und Sollwert') : htText('Raumtemperatur'), sTemperature));
				for (const oEmitterLayout of oRoomLayout.emitters)
				{
					const oEmitter = oRoom.emitters[oEmitterLayout.index];
					const iIn = oEmitterLayout.x - 60;
					const iOut = oEmitterLayout.x + 60;
					const oPorts = emitterPorts(oEmitterLayout);
					// Model branch delivery only when a request and measured circuit flow
					// coincide. No individual volume flow or valve feedback is claimed.
					const bRequested = ['request', 'estimate'].includes(oEmitter.kind);
					const bBranch = bRequested && bCircuitMotion;
					aContent.push(htTemplate`<g class="emitter-branch" data-branch-state="${bBranch ? 'modeled' : 'idle'}"><title>Schematischer Teilstrom, nicht gemessen</title>` +
						pipe(`M${iIn} ${oRow.supplyY} V${oPorts.inlet.y} H${oPorts.inlet.x}`, 'supply', bBranch, null, bAnimate, false, true, true) +
						pipe(`M${oPorts.outlet.x} ${oPorts.outlet.y} H${iOut} V${oRow.returnY}`, 'return', bBranch, null, bAnimate, false, true, true) +
						junction(iIn, oRow.supplyY, 'supply', bBranch) + junction(iOut, oRow.returnY, 'return', bBranch) +
						emitterValve(oEmitter, iIn, oRow.supplyY + 15) + '</g>');
					aContent.push(emitterSymbol(oEmitter, oEmitterLayout));
				}
			}
		}
	}
	if (!oLayout.circuits.length && !oConfig.show_storage) aContent.push(svgText(iWidth / 2, 453, htText('Noch keine Heizkreise oder Heizflächen konfiguriert'), 'label muted', 'middle'));
	return htTemplate`<svg class="topology" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${iWidth} ${oLayout.height}" role="group" aria-label="Hydraulisches Anlagenbild" style="--ht-diagram-min-width:${Math.round(iWidth * 0.65)}px">${aContent.join('')}</svg>`;
}

// --- src/styles/generated.js ---
// Generated by tools/build.mjs; edit CSS sources instead.
const CARD_CSS = ":host {\n\t--ht-bg: var(--ha-card-background, var(--card-background-color, #fff));\n\t--ht-text: var(--primary-text-color, #25313b);\n\t--ht-muted: var(--secondary-text-color, #64717e);\n\t--ht-line: #b7c0c7;\n\t--ht-panel: #e8edf0;\n\t--ht-component: #f0f3f5;\n\t--ht-room: #fafbfc;\n\t--ht-pipe-idle: #8c959f;\n\t--ht-red: #be4d36;\n\t--ht-blue: #2874ad;\n\t--ht-thermal-cool: #69b1d5;\n\t--ht-thermal-neutral: #b8b8b8;\n\t--ht-thermal-warm: #e29b46;\n\t--ht-warm-text: #a63e2a;\n\t--ht-cool-text: #23689a;\n\t--ht-active: #24784b;\n\t--ht-unknown: #8b681f;\n\t--ht-demand: #8c5521;\n\t--ht-rotor: #586976;\n\t--ht-meter: #c1cbd2;\n\tdisplay: block;\n\tfont-family: var(--paper-font-body1_-_font-family, system-ui, sans-serif);\n\tcolor: var(--ht-text);\n}\n.shell.dark {\n\t--ht-bg: #171b20;\n\t--ht-text: #e0e6eb;\n\t--ht-muted: #a6b0bb;\n\t--ht-line: #465360;\n\t--ht-panel: #202831;\n\t--ht-component: #2a333c;\n\t--ht-room: #1b222a;\n\t--ht-pipe-idle: #68737d;\n\t--ht-red: #dd725d;\n\t--ht-blue: #629bce;\n\t--ht-warm-text: #f19b86;\n\t--ht-cool-text: #9ac9f0;\n\t--ht-active: #82cba1;\n\t--ht-unknown: #ddbc79;\n\t--ht-demand: #e9b77e;\n\t--ht-rotor: #c4cbd1;\n\t--ht-meter: #414d58;\n}\n.shell.light {\n\t--ht-bg: #fff;\n\t--ht-text: #25313b;\n\t--ht-muted: #5e6d79;\n}\nha-card { display: block; overflow: hidden; }\n.shell { background: var(--ht-bg); color: var(--ht-text); }\n.header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 20px 10px; }\n.title { margin: 0; font-size: 19px; font-weight: 650; letter-spacing: .01em; }\n.outdoor { font-size: 16px; font-weight: 600; white-space: nowrap; text-align: right; }\n.outdoor small { display: block; font-size: 11px; font-weight: 400; color: var(--ht-muted); }\n.diagram-scroll { overflow-x: auto; overflow-y: hidden; padding: 0 10px; scrollbar-width: thin; }\n.topology { display: block; width: 100%; min-width: var(--ht-diagram-min-width, 0px); height: auto; color: var(--ht-text); overflow: visible; }\n.topology text { fill: var(--ht-text); font-family: inherit; pointer-events: none; }\n.topology .heading { font-size: 15px; font-weight: 650; }\n.topology .room-heading { font-size: 14px; font-weight: 650; }\n.topology .label { font-size: 12.5px; }\n.topology .tiny { font-size: 11px; }\n.topology .value { font-size: 18px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.topology .large-value { font-size: 25px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.topology .muted, .topology .state-off { fill: var(--ht-muted); }\n.topology .warm-text { fill: var(--ht-warm-text); }\n.topology .cool-text { fill: var(--ht-cool-text); }\n.topology .state-active { fill: var(--ht-active); }\n.topology .state-unknown { fill: var(--ht-unknown); }\n.topology .request-text { fill: var(--ht-demand); }\n.component-body, .pump-body, .valve-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.6; }\n.circuit-body { fill: var(--ht-panel); fill-opacity: .18; stroke: var(--ht-line); stroke-width: 1; }\n.room-body { fill: none; stroke: var(--ht-line); stroke-width: .8; stroke-dasharray: 4 4; }\n.instrument-leader { fill: none; stroke: var(--ht-muted); stroke-width: 1.4; }\n.instrument-tap { fill: var(--ht-component); stroke: var(--ht-muted); stroke-width: 1.5; }\n.pipe, .pipe-bridge, .flow-motion { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.pipe { stroke: var(--ht-pipe-idle); stroke-width: 4; }\n.pipe-bridge { stroke: var(--ht-bg); stroke-width: 10; }\n.pipe.supply.conducting { stroke: var(--ht-red); stroke-width: 5; }\n.pipe.return.conducting { stroke: var(--ht-blue); stroke-width: 5; }\n.junction { fill: var(--ht-pipe-idle); }\n.junction.supply.conducting { fill: var(--ht-red); }\n.junction.return.conducting { fill: var(--ht-blue); }\n.flow-motion { stroke: #fff; stroke-opacity: .85; stroke-width: 2; stroke-dasharray: 4 15; animation: ht-flow var(--flow-duration, 1.8s) linear infinite; }\n.flow-motion.schematic { stroke-opacity: .55; }\n@keyframes ht-flow { to { stroke-dashoffset: -19; } }\n.pump-direction { fill: var(--ht-pipe-idle); }\n.pump-direction.running { fill: var(--ht-active); }\n.pump-motion-ring { fill: none; stroke: var(--ht-muted); stroke-width: 1.8; stroke-dasharray: 5 10 2 10; }\n.pump-rotor.spinning .pump-motion-ring { stroke: var(--ht-active); }\n.pump-rotor.spinning { animation: ht-spin var(--pump-duration, 2s) linear infinite; }\n@keyframes ht-spin { to { transform: rotate(360deg); } }\n.flame { fill: var(--ht-pipe-idle); }\n.flame-tongue { opacity: 0; }\n.flame-middle { fill: var(--ht-component); opacity: .38; }\n.flame-inner { fill: var(--ht-component); }\n.flame.burning { animation: ht-flame 1.8s ease-in-out infinite; }\n.flame.burning .flame-outer { fill: url(#ht-flame); transform-box: fill-box; transform-origin: 50% 100%; animation: ht-flame-outer 2.45s ease-in-out -.6s infinite; }\n.flame.burning .flame-tongue { opacity: .92; fill: url(#ht-flame-tongue); }\n.flame.burning .flame-left, .flame.burning .flame-right,\n.flame.burning .flame-middle, .flame.burning .flame-inner {\n\ttransform-box: fill-box; transform-origin: 50% 100%;\n}\n.flame.burning .flame-left { animation: ht-flame-left 1.55s ease-in-out -.42s infinite; }\n.flame.burning .flame-right { animation: ht-flame-right 2.05s ease-in-out -.83s infinite; }\n.flame.burning .flame-middle { fill: url(#ht-flame-tongue); animation: ht-flame-middle 1.35s ease-in-out -.27s infinite; }\n.flame.burning .flame-inner { fill: url(#ht-flame-core); animation: ht-flame-inner .95s ease-in-out -.18s infinite; }\n@keyframes ht-flame { 0%, 100% { opacity: 1; } 32% { opacity: .94; } 65% { opacity: .99; } }\n@keyframes ht-flame-outer {\n\t0%, 100% { transform: skewX(-2deg) scale(1,.96); }\n\t40% { transform: skewX(4deg) scale(.98,1.04); }\n\t72% { transform: skewX(-3deg) scale(1.02,1); }\n}\n@keyframes ht-flame-left {\n\t0%, 100% { transform: skewX(-5deg) scale(1,.92); opacity: .88; }\n\t38% { transform: skewX(8deg) scale(.91,1.12); opacity: 1; }\n\t72% { transform: skewX(-3deg) scale(1.05,.99); opacity: .82; }\n}\n@keyframes ht-flame-right {\n\t0%, 100% { transform: skewX(4deg) scale(.98,1.02); opacity: .92; }\n\t34% { transform: skewX(-9deg) scale(1.02,.86); opacity: .78; }\n\t71% { transform: skewX(7deg) scale(.93,1.12); opacity: 1; }\n}\n@keyframes ht-flame-middle {\n\t0%, 100% { transform: skewX(4deg) scale(1,.93); opacity: .94; }\n\t42% { transform: skewX(-8deg) scale(.94,1.13); opacity: 1; }\n\t75% { transform: skewX(3deg) scale(1.02,.98); opacity: .86; }\n}\n@keyframes ht-flame-inner {\n\t0%, 100% { transform: skewX(-4deg) scale(1,.96); opacity: .96; }\n\t50% { transform: skewX(7deg) scale(.93,1.16); opacity: 1; }\n}\n/* Functional hydraulic symbols (not a certified standard drawing). */\n.tank-vessel { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.8; }\n.tank-seam { fill: none; stroke: var(--ht-line); stroke-width: 1.3; }\n.hydraulic-port { fill: var(--ht-component); stroke: var(--ht-muted); stroke-width: 1.5; }\n.valve-port { fill: var(--ht-bg); stroke: var(--ht-muted); stroke-width: 1.5; stroke-linejoin: round; }\n.valve-port.selected { fill: var(--ht-red); stroke: var(--ht-warm-text); }\n.valve-actuator, .valve-actuator-stem { fill: none; stroke: var(--ht-muted); stroke-width: 1.2; }\n.emitter-valve.open .valve-actuator { fill: var(--ht-active); stroke: var(--ht-active); }\n.generator-symbol { fill: none; stroke: var(--ht-line); stroke-width: 1.5; }\n/* The inline supply is masked independently of the configurable face fill. */\n.instrument-bubble { fill: var(--ht-instrument-fill, transparent); stroke: var(--ht-text); stroke-width: 1.5; }\n.instrument-mark { fill: none; stroke: var(--ht-text); stroke-width: 1.45; stroke-linecap: round; stroke-linejoin: round; }\n.instrument-arrowhead, .instrument-mercury { fill: var(--ht-text); stroke: none; }\n.thermometer-ticks { stroke-width: 1; }\n.thermometer-column { stroke-width: 1.6; }\n.radiator-body, .floor-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1.4; }\n.radiator-fin, .radiator-manifold { fill: none; stroke: var(--ht-pipe-idle); stroke-width: 2.8; stroke-linecap: round; }\n.floor-coil { stroke: var(--ht-pipe-idle); stroke-width: 3; fill: none; stroke-linejoin: round; stroke-linecap: round; }\n.surface.requested .radiator-body, .surface.requested .floor-body { stroke: var(--ht-demand); }\n.surface.requested .radiator-fin, .surface.requested .radiator-manifold { stroke: var(--ht-red); }\n.surface.requested .floor-coil { stroke: var(--ht-red); }\n.info-target, .html-info { cursor: pointer; }\n.info-target:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 3px; }\n.info-target:hover text { text-decoration: underline; }\n.html-info:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 2px; }\n.legend { padding: 8px 20px 12px; display: flex; flex-wrap: wrap; gap: 7px 16px; font-size: 11px; line-height: 1.5; color: var(--ht-muted); }\n.legend span { display: flex; align-items: center; gap: 6px; }\n.legend i { width: 14px; height: 4px; display: inline-block; border-radius: 2px; background: var(--ht-pipe-idle); }\n.legend .supply-key { background: var(--ht-red); }\n.legend .return-key { background: var(--ht-blue); }\n.legend .request-key { background: var(--ht-demand); }\n.no-animations .flow-motion, .no-animations .pump-rotor, .no-animations .flame { animation: none !important; }\n@media (prefers-reduced-motion: reduce) { .flow-motion, .pump-rotor, .flame { animation: none !important; } }\n.info-target text { pointer-events: visiblePainted; }\n\n/* Schematic valve indicator: open line, closed crossbar, unknown cross. */\n.emitter-valve .valve-port { fill: var(--ht-bg); }\n.emitter-valve.open .valve-port { stroke: var(--ht-active); }\n.emitter-valve.closed .valve-port { fill: var(--ht-pipe-idle); }\n.valve-indicator { fill: none; stroke: var(--ht-muted); stroke-width: 2; stroke-linecap: round; }\n.emitter-valve.open .valve-indicator { stroke: var(--ht-active); }\n.emitter-valve.unknown .valve-port { stroke-dasharray: 2 2; }\n.emitter-valve.unknown .valve-indicator { stroke: var(--ht-unknown); }\n.flow-motion.branch-motion { stroke-opacity: .55; }\n.topology .energy-reading { font-size: 15px; font-weight: 650; font-variant-numeric: tabular-nums; }\n\n/* Optional setpoint operator controls: independent of hydraulic animations. */\n.parameter-body { fill: var(--ht-component); stroke: var(--ht-line); stroke-width: 1; }\n.parameter-button { cursor: pointer; }\n.parameter-button rect { fill: var(--ht-meter); stroke: var(--ht-line); stroke-width: 1; }\n.parameter-button:not(.disabled):hover rect, .parameter-button:focus-visible rect { stroke: var(--ht-cool-text); stroke-width: 2; }\n.parameter-button.disabled { cursor: default; opacity: .35; }\n.topology .parameter-sign { font-size: 16px; font-weight: 650; }\n.topology .parameter-value { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }\n.topology .parameter-value.tiny { font-size: 11px; }\n.parameter-control.pending .parameter-body { stroke: var(--ht-unknown); }\n.parameter-control.parameter-error .parameter-body { stroke: #db7961; stroke-width: 2; }\n\n/* Independent space-heating permission symbol and compact settings rows. */\n\n.settings-panel { fill: var(--ht-panel); stroke: var(--ht-line); stroke-width: 1.2; }\n.settings-row .parameter-value { font-size: 16px; }\n.topology .storage-value { font-size: 13px; }\n\n.plant-data-status text { pointer-events: visiblePainted; cursor: help; }\n\n\n/* Dimensioned HMI materials: neutral graphite and saturated process colors. */\n:host {\n\t--ht-surface-top: #f5f5f5;\n\t--ht-surface-bottom: #d7d9db;\n\t--ht-metal-edge: #777b80;\n\t--ht-metal-light: #f5f5f5;\n\t--ht-metal-mid: #c6c9cc;\n\t--ht-room-top: #fafafa;\n\t--ht-room-bottom: #e9ebed;\n\t--ht-hot-edge: #9d2409;\n\t--ht-hot-light: #e95614;\n\t--ht-pipe-shadow: #505459;\n\t--ht-highlight: #fff;\n}\n.shell.dark {\n\t--ht-bg: #111315;\n\t--ht-text: #f5f5f5;\n\t--ht-muted: #bcbfc3;\n\t--ht-line: #494e53;\n\t--ht-panel: #202326;\n\t--ht-component: #292c30;\n\t--ht-meter: #45494d;\n\t--ht-demand: #ff8b23;\n\t--ht-unknown: #ffc044;\n\t--ht-rotor: #a4a8ac;\n\t--ht-red: #e83b18;\n\t--ht-blue: #0789ed;\n\t--ht-thermal-cool: #48b8ed;\n\t--ht-thermal-neutral: #c6c6c6;\n\t--ht-thermal-warm: #ff9a36;\n\t--ht-pipe-idle: #676d73;\n\t--ht-active: #36da5b;\n\t--ht-warm-text: #ff7935;\n\t--ht-cool-text: #40a7ff;\n\t--ht-surface-top: #24272b;\n\t--ht-surface-bottom: #17191c;\n\t--ht-metal-edge: #151719;\n\t--ht-metal-light: #5d6166;\n\t--ht-metal-mid: #282b2f;\n\t--ht-room-top: #202326;\n\t--ht-room-bottom: #17191c;\n\t--ht-hot-edge: #9f260d;\n\t--ht-hot-light: #ff741f;\n\t--ht-pipe-shadow: #08090a;\n\t--ht-highlight: #eeeeee;\n}\n.shell { background: linear-gradient(150deg,var(--ht-bg),var(--ht-room-bottom)); }\n.header { align-items: center; padding-bottom: 14px; }\n.title { font-size: 23px; font-weight: 720; }\n.outdoor { font-size: 19px; padding: 6px 12px; border: 1px solid var(--ht-line); border-radius: 12px; background: var(--ht-panel); }\n.outdoor small { font-size: 13px; }\n.topology .heading { font-size: 17px; font-weight: 700; }\n.topology .room-heading { font-size: 18px; font-weight: 720; }\n.topology .label { font-size: 15px; }\n.topology .tiny { font-size: 13px; }\n.topology .value { font-size: 21px; font-weight: 700; }\n.topology .large-value { font-size: 28px; font-weight: 720; }\n.topology .energy-reading { font-size: 18px; font-weight: 700; }\n.topology .emitter-status { font-weight: 700; }\n.topology .parameter-value { font-size: 17px; }\n.topology .storage-value { font-size: 15px; }\n.topology .parameter-sign { font-size: 19px; }\n.component-body,.settings-panel { fill: url(#ht-panel-face); stroke-width: 1.6; }\n.component-divider { stroke: var(--ht-line); stroke-width: 1; }\n.energy-panel,.parameter-body { fill: var(--ht-metal-edge); stroke: var(--ht-line); stroke-width: 1; }\n.shell.light .energy-panel,.shell.light .parameter-body { fill: var(--ht-component); }\n.parameter-button rect { fill: url(#ht-panel-face); }\n.circuit-body { fill: url(#ht-panel-face); fill-opacity: .55; stroke-width: 1.4; }\n.room-body { fill: url(#ht-room-face); stroke: var(--ht-line); stroke-width: 1.1; stroke-dasharray: none; }\n.pipe-rim,.pipe-shine { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.pipe-rim { stroke: var(--ht-pipe-shadow); stroke-width: 8; }\n.pipe-rim.conducting { stroke-width: 9; }\n.pipe-rim.supply.conducting { stroke: #8c210e; }\n.pipe-rim.return.conducting { stroke: #06467e; }\n.pipe { stroke-width: 5; }\n.pipe.supply.conducting,.pipe.return.conducting { stroke-width: 6; }\n.pipe-shine { stroke: var(--ht-highlight); stroke-width: 1.6; stroke-opacity: .28; }\n.pipe-shine.conducting { stroke-opacity: .38; }\n.flow-motion { stroke-width: 2.4; stroke-opacity: .72; stroke-dasharray: 4 15; }\n.junction { stroke: var(--ht-pipe-shadow); stroke-width: 1.1; }\n.pump-body { fill: url(#ht-pump-face); stroke-width: 2; }\n.pump-direction.running { filter: drop-shadow(0 0 2px var(--ht-active)); }\n/* Alpha.24: continuous primary heat exchanger, independent permission lamp. */\n.boiler-coil-edge, .boiler-coil-tube, .boiler-coil-light { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.boiler-coil-edge { stroke: var(--ht-pipe-shadow); stroke-width: 8; }\n.boiler-coil-tube { stroke: var(--ht-pipe-idle); stroke-width: 5; }\n.boiler-coil-light { stroke: var(--ht-highlight); stroke-width: 1.2; stroke-opacity: .38; }\n.boiler-heat-exchanger.conducting .boiler-coil-tube { stroke: url(#ht-boiler-coil); stroke-width: 6; }\n.boiler-heat-exchanger.conducting .boiler-coil-light { stroke-opacity: .48; }\n.boiler-port { fill: none; stroke: var(--ht-muted); stroke-width: 1.4; }\n.heating-permission-dot { stroke: var(--ht-muted); stroke-width: 1; fill: var(--ht-pipe-idle); }\n.heating-permission-dot.state-active { fill: var(--ht-active); stroke: var(--ht-active); }\n.heating-permission-dot.state-unknown { fill: var(--ht-unknown); stroke: var(--ht-unknown); }\n.topology .boiler-label.heating-permission-label { font-size: 15px; }\n.topology .heating-permission-warning.state-exception { font-size: 11px; }\n.no-animations .boiler-flow-motion { opacity: 0; }\n@media (prefers-reduced-motion: reduce) { .boiler-flow-motion { opacity: 0; } }\n/* Shared user-space gradient across both storage coil segments, without\n * restarting the colour at their joint. Inactive pipes remain neutral. */\n.storage-coil .pipe.conducting { stroke: url(#ht-storage-coil); }\n.storage-coil .pipe-rim.conducting { stroke: var(--ht-pipe-shadow); }\n.tank-vessel { fill: url(#ht-metal-face); stroke-width: 1.8; }\n.tank-lid,.tank-bottom { fill: url(#ht-lid-face); stroke: var(--ht-line); stroke-width: 1; }\n.tank-seam { stroke: var(--ht-highlight); stroke-opacity: .5; }\n.hydraulic-port { fill: url(#ht-pump-face); stroke-width: 1.4; }\n.radiator-body,.floor-body { fill: url(#ht-metal-face); }\n.emitter-inset { fill: var(--ht-room-bottom); stroke: var(--ht-line); stroke-width: .8; }\n.radiator-fin { fill: url(#ht-metal-face); stroke: var(--ht-pipe-idle); stroke-width: .8; }\n.surface.requested .radiator-fin { fill: url(#ht-hot-fin); stroke: var(--ht-hot-edge); stroke-width: .8; }\n.surface.requested .radiator-manifold { stroke: var(--ht-red); stroke-width: 4; }\n.floor-coil { stroke-width: 4.5; }\n.surface.requested .floor-coil { stroke: var(--ht-red); }\n.topology .emitter-state-pill { fill: var(--ht-room-bottom); stroke: var(--ht-line); stroke-width: 1; }\n.topology .emitter-state-pill.state-active { stroke: var(--ht-active); }\n.topology .emitter-state-pill.state-unknown { stroke: var(--ht-unknown); }\n\n.floor-coil-rim,.floor-coil-shine { fill: none; stroke-linecap: round; stroke-linejoin: round; }\n.floor-coil-rim { stroke: var(--ht-metal-edge); stroke-width: 7; }\n.floor-coil-shine { stroke: var(--ht-highlight); stroke-width: 1.4; stroke-opacity: .38; }\n.surface.requested .floor-coil-rim { stroke: var(--ht-hot-edge); }\n.surface.requested .floor-coil-shine { stroke: #ffb04b; stroke-opacity: .65; }\n\n/* Alpha.11: compact widget and balanced generator proportions. */\n.header { flex-wrap: wrap; align-items: center; padding: 14px 20px 10px; }\n.outdoor { display: inline-flex; align-items: baseline; gap: 10px; margin-left: auto; padding: 6px 12px; border-radius: 9px; }\n.outdoor small { display: inline; font-size: 13px; }\n.outdoor-value { font-size: 18px; font-variant-numeric: tabular-nums; }\n.diagram-scroll { padding-inline: 12px; }\n.topology .boiler-heading { font-size: 18px; }\n.topology .boiler-label { font-size: 16px; }\n.topology .boiler-state { font-size: 19px; }\n.topology .boiler-modulation { font-size: 24px; }\n\n/* Alpha.12: unobtrusive outdoor reading, no surrounding widget. */\n.outdoor { border: 0; border-radius: 0; background: none; padding: 0; }\n\n/* Alpha.13: outer card material is configurable, never dim the components. */\nha-card { box-sizing: border-box; }\n.shell { background: transparent; }\n.no-animations .flame *, .no-animations .flame { animation: none !important; }\n@media (prefers-reduced-motion: reduce) { .flame *, .flame { animation: none !important; } }\n\n/* Alpha.14: open schematic surfaces, independent of physical materials. */\n.circuit-body { fill: var(--ht-circuit-fill, transparent); fill-opacity: 1; stroke-opacity: .75; }\n.room-body { fill: var(--ht-room-fill, transparent); fill-opacity: 1; stroke-opacity: .65; }\n.settings-panel { fill: var(--ht-settings-fill, transparent); fill-opacity: 1; stroke-opacity: .8; }\n\n/* Alpha.15: symbol-first hierarchy, larger readings and aligned operator controls. */\n.title { font-size: 24px; font-weight: 720; }\n.outdoor small { font-size: 14px; }\n.outdoor-value { font-size: 20px; }\n.topology .heading { font-size: 19px; font-weight: 700; }\n.topology .boiler-heading { font-size: 21px; }\n.topology .boiler-label { font-size: 18px; font-weight: 550; }\n.topology .room-heading { font-size: 21px; font-weight: 700; }\n.topology .room-temperature { font-size: 17px; font-variant-numeric: tabular-nums; }\n.topology .strand-label { font-size: 17px; font-weight: 650; }\n.topology .label { font-size: 17px; }\n.topology .tiny { font-size: 14px; }\n.topology .metric-label { font-size: 16px; }\n.topology .value { font-size: 22px; }\n.topology .metric-value { font-size: 24px; }\n.topology .large-value { font-size: 30px; }\n.topology .boiler-modulation { font-size: 27px; }\n.topology .energy-reading { font-size: 21px; }\n.topology .parameter-value { font-size: 19px; }\n.topology .settings-row .parameter-value { font-size: 19px; }\n.topology .parameter-sign { font-size: 22px; }\n.topology .storage-value { font-size: 16px; }\n.topology .storage-status { font-size: 15px; font-weight: 550; }\n.topology .emitter-label { font-size: 14px; }\n.topology .emitter-status { font-size: 20px; font-weight: 700; }\n.topology .state-exception { font-size: 15px; font-weight: 650; }\n.topology .pump-label { font-size: 16px; }\n.parameter-body { stroke-width: 1.2; }\n.parameter-button rect { fill: url(#ht-panel-face); }\n.parameter-button:not(.disabled):hover rect { stroke: var(--ht-cool-text); }\n\n\n/* Alpha.16: quiet header, inline circuit settings and touch-safe focus. */\n.header { align-items: baseline; padding-block: 15px 9px; gap: 8px 14px; }\n.title { font-size: 19px; font-weight: 500; letter-spacing: 0; line-height: 1.35; }\n.outdoor { gap: 8px; }\n.outdoor small { font-size: 13px; }\n.outdoor-value { font-size: 17px; font-weight: 550; }\n.settings-panel { stroke-opacity: .38; stroke-width: 1; }\n.topology .settings-heading { font-size: 17px; font-weight: 600; }\n.topology .settings-label { font-size: 15px; fill: var(--ht-text); }\n.settings-rule { fill: none; stroke: var(--ht-line); stroke-opacity: .4; stroke-width: 1; pointer-events: none; }\n.settings-row:last-child .settings-rule { display: none; }\n.settings-row .parameter-body, .shell.light .settings-row .parameter-body { fill: transparent; stroke: none; }\n.settings-row .parameter-button rect { fill: var(--ht-component); fill-opacity: .32; stroke: var(--ht-line); stroke-opacity: .65; }\n.topology .settings-row .parameter-value { font-size: 18px; font-weight: 600; }\n.topology .settings-row .parameter-sign { font-size: 20px; font-weight: 500; }\n.settings-row .parameter-control.pending .parameter-body { stroke: var(--ht-unknown); stroke-width: 1.5; }\n.settings-row .parameter-control.parameter-error .parameter-body { stroke: #db7961; stroke-width: 2; }\n.surface.requested .floor-coil-shine { stroke-opacity: .48; }\n/* Touch highlights are distinct from keyboard focus; keep keyboard navigation visible. */\n:host, .shell, .diagram-scroll, .topology, .info-target, .html-info, .parameter-button { -webkit-tap-highlight-color: transparent; }\n.topology .info-target text { pointer-events: auto; }\n.info-target:focus, .html-info:focus, .parameter-button:focus, .diagram-scroll:focus { outline: none; }\n.info-target:focus-visible, .html-info:focus-visible, .parameter-button:focus-visible, .diagram-scroll:focus-visible { outline: 2px solid var(--ht-cool-text); outline-offset: 2px; }\n:host([data-pointer-focus]) .info-target:focus,\n:host([data-pointer-focus]) .html-info:focus,\n:host([data-pointer-focus]) .parameter-button:focus,\n:host([data-pointer-focus]) .diagram-scroll:focus { outline: none; }\n@media (hover: none) {\n  .info-target:hover text { text-decoration: none; }\n  .parameter-button:not(.disabled):hover rect { stroke: var(--ht-line); stroke-width: 1; }\n}\n\n/* A manual/unmonitored valve has no electronic actuator or position indicator. */\n.emitter-valve.unmonitored .valve-port { fill: var(--ht-component); stroke: var(--ht-muted); }\n\n/* Alpha.17: allow for wider platform fonts inside the cylinder caption. */\n.topology .storage-name { font-size: 14px; font-weight: 600; }\n\n/* Alpha.19: fit the entire SVG in the HA editor's available preview width.\n   Normal cards keep their minimum diagram width and horizontal scrolling. */\n:host([data-editor-preview]) { min-width: 0; max-width: 100%; }\n:host([data-editor-preview]) .topology { min-width: 0; max-width: 100%; }\n:host([data-editor-preview]) .diagram-scroll { min-width: 0; }\n\n\n/* Alpha.23: wall-mounted enclosure and recessed appliance display. */\n:host {\n\t--ht-boiler-front-light: #fafafa;\n\t--ht-boiler-front-mid: #e2e4e6;\n\t--ht-boiler-front-edge: #b6b9bc;\n\t--ht-boiler-display-top: #f9fafa;\n\t--ht-boiler-display-bottom: #e8eaec;\n\t--ht-boiler-display-rim: #b4b8bc;\n}\n.shell.dark {\n\t--ht-boiler-front-light: #55595d;\n\t--ht-boiler-front-mid: #303337;\n\t--ht-boiler-front-edge: #1c1e20;\n\t--ht-boiler-display-top: #222629;\n\t--ht-boiler-display-bottom: #111416;\n\t--ht-boiler-display-rim: #101214;\n}\n.boiler-front { fill: url(#ht-boiler-front); stroke: var(--ht-line); stroke-width: 1.1; }\n.boiler-case-highlight, .boiler-case-edge, .boiler-display-divider { fill: none; stroke-linecap: round; pointer-events: none; }\n.boiler-case-highlight { stroke: var(--ht-highlight); stroke-width: 1.4; stroke-opacity: .35; }\n.boiler-case-edge { stroke: var(--ht-pipe-shadow); stroke-width: 1.4; stroke-opacity: .8; }\n.boiler-display-rim { fill: var(--ht-boiler-display-rim); stroke: var(--ht-line); stroke-width: 1; }\n.boiler-display { fill: url(#ht-boiler-display); stroke: var(--ht-highlight); stroke-width: .8; stroke-opacity: .16; }\n.boiler-display-divider { stroke: var(--ht-line); stroke-width: 1; stroke-opacity: .75; }\n.topology .boiler-state.state-exception { font-size: 13px; }\n.topology .boiler-modulation { font-size: 27px; font-weight: 680; }\n\n/* Alpha.25: one-line return reading above the common return collector. */\n.topology .metric-value.return-value { font-size: 22px; }\n\n/* Compact daily comparisons: no change to the appliance or hydraulic geometry. */\n.topology .energy-with-comparison .energy-caption { font-size: 12px; }\n.topology .energy-with-comparison .energy-reading { font-size: 18px; }\n.topology .energy-comparison { font-size: 13px; font-weight: 650; font-variant-numeric: tabular-nums; }\n.shell.light .energy-more { fill: #a52a21; }\n.shell.light .energy-less { fill: #236d3c; }\n.shell.light .energy-neutral { fill: #545d65; }\n.shell.dark .energy-more { fill: #ff9a90; }\n.shell.dark .energy-less { fill: #80e6a3; }\n.shell.dark .energy-neutral { fill: #c4cbd0; }\n\n/* Alpha.29: stack room readings in narrow room cells, not the hydraulic row. */\n.topology .compact-room-temperature { font-size: 15px; }\n\n/* Alpha.30: optional read-only Advisor. Keep collapsed header and SVG compact. */\n.advisor-title-group { display:flex; align-items:center; gap:8px; min-width:0; }\n.advisor-toggle { display:inline-flex; align-items:center; justify-content:center; width:26px; height:20px; padding:0; flex:none; background:none; border:1px solid transparent; border-radius:6px; color:var(--ht-muted); cursor:pointer; }\n.advisor-toggle:hover,.advisor-toggle[aria-expanded=true] { border-color:var(--ht-line); color:var(--ht-text); }\n.advisor-toggle:focus-visible,.advisor-panel button:focus-visible { outline:2px solid #44a7cf; outline-offset:2px; }\n.advisor-panel { container-type:inline-size; margin:0 16px 8px; padding:14px; border:1px solid var(--ht-line); border-radius:10px; background:var(--ht-panel); color:var(--ht-text); font-size:13px; line-height:1.45; }\n.advisor-heading,.advisor-toolbar,.advisor-circuit-title { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }\n.advisor-heading h3,.advisor-section h4 { margin:0; font-size:15px; font-weight:650; }\n.advisor-panel small { color:var(--ht-muted); font-size:11px; }\n.advisor-toolbar { margin:10px 0; }\n.advisor-ranges { display:flex; flex-wrap:wrap; gap:4px; }\n.advisor-panel button { font:inherit; font-weight:600; color:inherit; border:1px solid var(--ht-line); border-radius:6px; padding:5px 9px; background:transparent; cursor:pointer; }\n.advisor-panel button[aria-pressed=true],.advisor-panel .advisor-primary { border-color:#459cb8; background:rgba(69,156,184,.14); }\n.advisor-panel button:disabled { opacity:.5; cursor:default; }\n.advisor-panel p { margin:7px 0; overflow-wrap:anywhere; }\n.advisor-section { border-top:1px solid var(--ht-line); margin-top:12px; padding-top:10px; }\n.advisor-metrics { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:8px 0; }\n.advisor-metric { display:flex; flex-direction:column; gap:2px; min-width:0; padding:7px; border:1px solid var(--ht-line); border-radius:6px; }\n.advisor-metric strong { font-size:17px; font-variant-numeric:tabular-nums; }\n.advisor-circuit { border:1px solid var(--ht-line); border-radius:7px; margin:9px 0; padding:9px; }\n.advisor-alert,.advisor-warn { border-left:3px solid #d6a64a; padding-left:8px; }\n.advisor-period,.advisor-manual { color:var(--ht-muted); font-size:12px; }\n.advisor-table-scroll { overflow-x:auto; margin:6px 0; }\n.advisor-panel table { width:100%; border-collapse:collapse; text-align:left; font-size:12px; font-variant-numeric:tabular-nums; }\n.advisor-panel th,.advisor-panel td { padding:5px 6px; border-bottom:1px solid var(--ht-line); vertical-align:top; overflow-wrap:anywhere; }\n.advisor-panel th { font-weight:550; color:var(--ht-muted); }\n.advisor-panel td:not(:first-child) { white-space:nowrap; }\n.advisor-panel td:first-child { min-width:60px; }\n.advisor-panel .advisor-source-toggle { width:100%; text-align:left; }\n\n.advisor-hydraulic-metrics { grid-template-columns:repeat(4,minmax(0,1fr)); }\n@container (max-width: 560px) { .advisor-metrics,.advisor-hydraulic-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); } }\n@container (max-width: 240px) { .advisor-metrics,.advisor-hydraulic-metrics { grid-template-columns:minmax(0,1fr); } }\n\n/* Guided optimization: primary action and a separate expert disclosure. */\n.advisor-actions { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }\n.advisor-inputs { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:8px 0; }\n.advisor-inputs label { display:flex; flex-direction:column; gap:4px; min-width:0; }\n.advisor-inputs input { box-sizing:border-box; width:100%; min-width:0; background:var(--ht-panel); color:var(--ht-text); border:1px solid var(--ht-line); border-radius:6px; padding:7px; font:inherit; }\n.advisor-missing { margin-top:9px; }\n.advisor-missing summary { cursor:pointer; font-weight:600; }\n.advisor-missing ul { margin:6px 0; padding-left:22px; }\n.advisor-journal-note { display:block; margin-top:8px; }\n@container (max-width: 380px) { .advisor-inputs { grid-template-columns:minmax(0,1fr); } .advisor-actions button { width:100%; } }\n.advisor-panel td:nth-child(4) { white-space:normal; }\n\n\n/* Neutral analysis; the closed topology retains its original geometry. */\n.analysis-charts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:9px 0; }\n.analysis-chart { border:1px solid var(--ht-line); border-radius:7px; padding:8px; min-width:0; margin-top:6px; }\n.analysis-chart svg { display:block; width:100%; height:auto; color:#459cb8; }\n.analysis-hist { display:grid; gap:5px; margin-top:8px; }\n.analysis-hist-row { display:grid; grid-template-columns:80px minmax(0,1fr) 28px; gap:7px; align-items:center; font-variant-numeric:tabular-nums; }\n.analysis-track { height:10px; background:rgba(127,127,127,.15); border-radius:4px; overflow:hidden; }\n.analysis-track i { display:block; height:100%; background:#459cb8; }\n.analysis-entry { display:flex; flex-direction:column; gap:4px; border-top:1px solid var(--ht-line); margin-top:9px; padding-top:9px; overflow-wrap:anywhere; }\n.analysis-note { grid-column:1/-1; }\n@container (max-width: 440px) { .analysis-charts {grid-template-columns: minmax(0,1fr);} }\n\n/* v0.2.1: chart-first analysis dashboard. Hover state is local to each plot. */\n.analysis-visual-section { border-top:1px solid var(--ht-line); margin-top:14px; padding-top:12px; }\n.analysis-visual-section h4 { font-size:15px; margin:0 0 4px; font-weight:650; }\n.analysis-visual-hint { color:var(--ht-muted); }\n.analysis-visual-section .analysis-charts { margin:5px 0 0; gap:9px; }\n.analysis-plot { background:var(--ht-room); padding:10px 8px 6px; margin:0; overflow:hidden; }\n.analysis-plot-title { display:flex; align-items:baseline; justify-content:space-between; gap:5px; }\n.analysis-plot-title strong { font-size:13px; overflow-wrap:anywhere; }\n.analysis-plot-title small { white-space:nowrap; }\n.analysis-plot-legend { display:flex; flex-wrap:wrap; gap:3px 12px; min-height:17px; margin:5px 0 2px; color:var(--ht-muted); font-size:11px; }\n.analysis-plot-legend span { display:inline-flex; gap:5px; align-items:center; }\n.analysis-plot-legend i { width:16px; height:0; border-top:2px solid var(--analysis-series); flex:none; }\n.analysis-plot-legend i.dashed { border-top-style:dashed; }\n.analysis-plot-frame { position:relative; }\n.analysis-plot svg { width:100%; height:auto; color:var(--ht-text); cursor:crosshair; touch-action:pan-y; }\n.analysis-plot svg:focus-visible { outline:2px solid #459cb8; outline-offset:0; border-radius:4px; }\n.analysis-plot-axis text { font-family:inherit; font-size:12px; fill:var(--ht-muted); font-variant-numeric:tabular-nums; pointer-events:none; }\n.analysis-grid-line { stroke:var(--ht-line); stroke-opacity:.52; stroke-width:1; fill:none; vector-effect:non-scaling-stroke; }\n.analysis-cursor-line { stroke:var(--ht-text); stroke-opacity:.85; stroke-dasharray:4 4; stroke-width:1; vector-effect:non-scaling-stroke; }\n.analysis-cursor-tooltip { position:absolute; pointer-events:none; top:5px; left:3px; z-index:1; min-width:105px; max-width:calc(100% - 6px); box-sizing:border-box; border:1px solid var(--ht-line); padding:7px 9px; border-radius:6px; color:var(--ht-text); background:var(--ht-room); box-shadow:0 3px 12px rgba(0,0,0,.2); font-size:11px; line-height:1.55; font-variant-numeric:tabular-nums; }\n.analysis-cursor-tooltip[hidden] { display:none; }\n.analysis-cursor-tooltip.analysis-tooltip-right { left:auto; right:3px; }\n.analysis-cursor-tooltip strong { display:block; font-size:11px; }\n.analysis-cursor-tooltip [data-analysis-tooltip-values] > div { display:flex; align-items:baseline; justify-content:space-between; gap:10px; }\n.analysis-cursor-tooltip [data-analysis-tooltip-values] span { display:flex; align-items:center; gap:5px; }\n.analysis-cursor-tooltip [data-analysis-tooltip-values] span::before { content:''; flex:none; width:7px; height:7px; border-radius:50%; background:var(--analysis-series); }\n.analysis-cursor-tooltip b { white-space:nowrap; font-weight:650; }\n.analysis-detail { margin-top:0; }\n.analysis-detail summary { padding:4px 0; }\n.analysis-detail summary:focus-visible { outline:2px solid #459cb8; outline-offset:2px; }\n@container (max-width: 640px) { .analysis-visual-section .analysis-charts { grid-template-columns:minmax(0,1fr); } }\n\n.analysis-plot [data-analysis-cursor][visibility=\"hidden\"] { display:none; }\n\n/* v0.3.0: compact, responsive three-tab analysis workspace. */\n.analysis-toolbar-actions { display:flex; flex-wrap:wrap; gap:5px; }\n.advisor-panel .advisor-export { color:var(--ht-text); border-color:#458477; background:rgba(69,132,119,.10); }\n.analysis-tabs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; padding:3px; margin:9px 0 2px; border:1px solid var(--ht-line); border-radius:8px; background:var(--ht-room); }\n.advisor-panel .analysis-tabs button { border:1px solid transparent; border-radius:5px; padding:7px 4px; min-width:0; color:var(--ht-muted); }\n.advisor-panel .analysis-tabs button[aria-selected=true] { border-color:#459cb8; color:var(--ht-text); background:rgba(69,156,184,.16); }\n.analysis-tab-panel[hidden] { display:none !important; }\n.analysis-tab-panel > .advisor-section:first-child { border-top:0; padding-top:0; margin-top:9px; }\n.analysis-tab-panel .analysis-visual-section:first-child { border-top:0; padding-top:0; margin-top:11px; }\n.analysis-room-empty { display:flex; flex-direction:column; gap:6px; background:var(--ht-room); min-height:64px; }\n.analysis-chart-quality { margin-top:8px; color:var(--ht-muted); font-size:11px; }\n.analysis-status:empty { display:none; }\n@container (max-width: 440px) { .analysis-toolbar-actions { width:100%; } .analysis-toolbar-actions button { flex:1 1 auto; } }\n.analysis-range-label { align-self:center; padding-right:2px; }\n\n/* v0.3.1: explicit analysis-in-progress state; no stale results are shown. */\n.analysis-loading { display:flex; flex-direction:column; gap:10px; padding:24px 12px; min-height:104px; justify-content:center; align-items:center; }\n.analysis-loading-heading { display:flex; align-items:center; gap:9px; font-size:15px; }\n.analysis-spinner { width:16px; height:16px; box-sizing:border-box; border:2px solid var(--ht-line); border-top-color:#459cb8; border-radius:50%; animation:analysis-spin .8s linear infinite; }\n.analysis-loading-track { width:min(340px,100%); height:5px; background:var(--ht-line); border-radius:4px; overflow:hidden; }\n.analysis-loading-track i { display:block; height:100%; width:32%; background:#459cb8; border-radius:4px; animation:analysis-loading-slide 1.5s ease-in-out infinite alternate; }\n.analysis-loading small { font-variant-numeric:tabular-nums; text-align:center; }\n@keyframes analysis-spin { to { transform:rotate(360deg); } }\n@keyframes analysis-loading-slide { from { transform:translateX(0); } to { transform:translateX(212%); } }\n@media (prefers-reduced-motion: reduce) { .analysis-spinner,.analysis-loading-track i { animation:none; } }\n";
const EDITOR_CSS = ":host { display: block; color: var(--primary-text-color, #25313b); font: inherit; }\n.editor { padding: 2px; }\n.editor-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0 15px; font-weight:600; }\n.editor-header small { font-size:11px; font-weight:400; color:var(--secondary-text-color, #687786); }\n.intro { font-size:12px; color:var(--secondary-text-color, #687786); line-height:1.55; margin:0 0 12px; }\ndetails { border:1px solid var(--divider-color, #b8c0c7); border-radius:7px; padding:0 10px 10px; margin:8px 0; }\nsummary { padding:12px 0 3px; cursor:pointer; font-weight:600; }\ndetails:not([open]) { padding-bottom:0; } details:not([open]) summary { padding-bottom:12px; }\n.field { display:flex; flex-direction:column; gap:5px; margin:10px 0; font-size:12px; }\n.field span { color:var(--secondary-text-color, #687786); }\ninput:not([type=checkbox]), select { font:inherit; font-size:14px; color:var(--primary-text-color, #25313b); background:var(--secondary-background-color, #edf0f3); border:1px solid var(--divider-color, #b8c0c7); border-radius:5px; min-height:38px; box-sizing:border-box; width:100%; padding:8px; }\nha-entity-picker { display:block; min-width:0; }\n.check-field { display:flex; align-items:center; gap:10px; margin:10px 0; font-size:14px; }\ninput[type=checkbox] { width:18px; height:18px; accent-color:var(--primary-color, #257daf); }\n.actions { display:flex; gap:6px; flex-wrap:wrap; margin:10px 0; }\nbutton { color:var(--primary-color, #257daf); background:transparent; border:1px solid var(--divider-color, #b8c0c7); border-radius:5px; padding:8px 11px; font:inherit; font-size:12px; cursor:pointer; }\nbutton:disabled { opacity:.45; cursor:not-allowed; }\nbutton.remove { color:var(--error-color, #c44e43); }\n.sub-label { font-size:12px; color:var(--secondary-text-color, #687786); line-height:1.5; }\n.room-editor { margin-left:5px; }\n.emitter-editor { margin-left:5px; }\n\n.strand-board { display:grid; gap:9px; margin:12px 0; }\n.strand-lane { border:1px solid var(--divider-color,#70767b); border-radius:7px; padding:8px; background:var(--secondary-background-color,#eceff1); }\n.strand-heading { font-size:12px; font-weight:650; margin-bottom:7px; }\n.strand-rooms { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr)); gap:6px; }\n.strand-room { min-width:0; border:1px solid var(--divider-color,#70767b); border-radius:5px; background:var(--card-background-color,var(--secondary-background-color,#eceff1)); color:var(--primary-text-color,#25313b); padding:5px; }\n.strand-room-head { display:flex; gap:2px; align-items:center; }\n.strand-grip { text-align:left; cursor:grab; border:0; font-weight:600; color:inherit; padding:6px 3px; flex:1; min-width:0; overflow-wrap:anywhere; }\n.strand-grip:active { cursor:grabbing; }\n.strand-order-buttons { display:flex; gap:2px; }\n.strand-order { padding:5px; min-width:24px; }\n.strand-select { font-size:11px; min-height:29px; padding:3px; margin:3px 0; }\n.strand-emitter { border-top:1px solid var(--divider-color,#70767b); margin-top:3px; padding-top:2px; }\n.strand-emitter .emitter-grip { width:100%; font-size:11px; font-weight:400; }\n.strand-end,.strand-empty { grid-column:1/-1; color:var(--secondary-text-color,#687786); font-size:11px; border:1px dashed var(--divider-color,#70767b); border-radius:5px; padding:8px; text-align:center; }\n.strand-empty { border:0; }\n.strand-drop-active { outline:2px solid var(--primary-color,#257daf); outline-offset:-2px; }\n.strand-dragging { opacity:.45; }\n\n/* Alpha.13: readable single-column strand board for narrow HA editors. */\n.strand-rooms { grid-template-columns: minmax(0, 1fr); gap: 8px; }\n.strand-heading { display:flex; align-items:flex-end; gap:8px; }\n.strand-heading label { flex:1; min-width:0; display:grid; gap:5px; }\n.strand-heading small { color:var(--secondary-text-color,#687786); white-space:nowrap; padding-bottom:10px; }\n.strand-room { padding:8px; }\n.strand-grip { min-height:38px; padding:8px; border:1px dashed var(--divider-color,#70767b); font-size:14px; background:var(--secondary-background-color,#eceff1); }\n.strand-order { min-width:36px; min-height:38px; font-size:16px; }\n.strand-select { min-height:36px; font-size:12px; padding:6px; }\n.strand-emitter { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:6px; align-items:center; }\n.strand-emitter .emitter-grip { font-size:12px; text-align:left; }\n.strand-end { min-height:32px; display:grid; place-items:center; font-size:12px; }\n.appearance-color { display:grid; grid-template-columns:48px minmax(0,1fr); gap:8px; }\n.appearance-color input[type=color] { padding:4px; cursor:pointer; }\n";

// --- src/card.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyCard
// Date:         2026-12-23
// Comments:     Standalone HA custom element, optional explicit setpoint controls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class HeatingTopologyCard extends HTMLElement
{
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sSnapshot = '';
		this._sConfig = '';
		this._oPending = new Map();
		this._oErrors = new Map();
		this._oEnergyHistory = new EnergyHistory(() => this._render());
		this._iEnergyTimer = null;
		this._oAdvisorHistory = new AdvisorHistory(() => this._render());
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._sAnalysisTab = 'overview';
		this._iAdvisorDays = 7;
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAnalysisJournal = false;
		this._oAnalysisJournal = null;
		this._sAnalysisJournalKey = '';
		this._sAnalysisMessage = '';
		this._bAnalysisExport = false;
		this._sAnalysisExport = '';
		this._bAnalysisCompare = false;
		this._iAnalysisSplit = null;
		this._oAnalysisComparison = null;
		this._fnKeyboardFocus = () => this.removeAttribute('data-pointer-focus');
		this.shadowRoot.addEventListener('pointerdown', () => this.setAttribute('data-pointer-focus', ''));
		this.shadowRoot.addEventListener('click', (oEvent) => this._activate(oEvent));
		this.shadowRoot.addEventListener('keydown', (oEvent) =>
		{
			const oTab = oEvent.target.closest?.('[data-analysis-tab]');
			if (oTab && ['ArrowLeft','ArrowRight','Home','End'].includes(oEvent.key))
			{
				oEvent.preventDefault();oEvent.stopPropagation();
				const i=ANALYSIS_TABS.findIndex(([id])=>id===oTab.dataset.analysisTab);
				const n=ANALYSIS_TABS.length;
				const next=ANALYSIS_TABS[oEvent.key==='Home'?0:oEvent.key==='End'?n-1:(i+(oEvent.key==='ArrowRight'?1:-1)+n)%n][0];
				this._advisorAction('tab',0,next);
				this.shadowRoot.querySelector(`[data-analysis-tab="${next}"]`)?.focus();
				return;
			}
			if (!oEvent.repeat && ['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity], [data-parameter]'))
			{
				oEvent.preventDefault();
				this._activate(oEvent);
			}
		});
	}

	static getStubConfig()
	{
		return htWithLanguage(htResolveLanguage({}, {language:globalThis.navigator?.language}), () => {const cfg=createDefaultConfig();cfg.boiler_name=htText('Wärmeerzeuger');return cfg;});
	}

	static getConfigElement()
	{
		return document.createElement(EDITOR_TYPE);
	}

	setConfig(oConfig)
	{
		const oNext = normalizeConfig(oConfig);
		const sConfig = JSON.stringify(oNext);
		if (sConfig === this._sConfig) return;
		if (this._oConfig && JSON.stringify({...oNext,language:undefined}) === JSON.stringify({...this._oConfig,language:undefined}))
		{
			this._oConfig = oNext; this._sConfig = sConfig; this._sSnapshot = ''; this._render(); return;
		}
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._sAnalysisTab = 'overview';
		this._bAnalysisJournal = false;
		this._oAnalysisJournal = null;
		this._sAnalysisJournalKey = '';
		this._sAnalysisMessage = '';
		this._bAnalysisCompare = false;
		this._iAnalysisSplit = null;
		this._oAnalysisComparison = null;
		this._oConfig = oNext;
		this._sConfig = sConfig;
		this._sSnapshot = '';
		this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		this._render();
	}

	getCardSize()
	{
		const oConfig = this._oConfig || createDefaultConfig();
		const oLayout = buildLayout(oConfig.circuits);
		return Math.max(5, Math.ceil((oLayout.height * .71 + (oConfig.show_legend ? 100 : 60)) / 50));
	}

	getGridOptions()
	{
		return { columns: 12, min_columns: 6, rows: 'auto', min_rows: 4 };
	}

	// Resolve only parameters explicitly assigned in the current configuration.
	_parameters(oData)
	{
		const oParameters = new Map([['storage', oData.storageTarget]]);
		oData.circuits.forEach((oCircuit, iIndex) =>
		{
			for (const [sKey, oValue] of Object.entries(oCircuit.parameters)) oParameters.set(`${iIndex}.${sKey}`, oValue);
		});
		if (!this._oConfig.show_storage) oParameters.delete('storage');
		return oParameters;
	}

	_applyPending(oData)
	{
		for (const oValue of this._parameters(oData).values())
		{
			const oPending = this._oPending.get(oValue.entity);
			if (oPending && Number.isFinite(oValue.value) && Math.abs(oValue.value - oPending.value) < 1e-8)
			{
				clearTimeout(oPending.timer);
				this._oPending.delete(oValue.entity);
			}
			oValue.pending = this._oPending.has(oValue.entity);
			oValue.error = htText(this._oErrors.get(oValue.entity) || '');
		}
	}

	_activate(oEvent)
	{
		const oAdvisor = oEvent.target.closest?.('[data-advisor-action]');
		if (oAdvisor)
		{
			oEvent.stopPropagation();
			if (!oAdvisor.disabled) this._advisorAction(oAdvisor.dataset.advisorAction, Number(oAdvisor.dataset.days), oAdvisor.dataset.analysisTab);
			return;
		}
		const oButton = oEvent.target.closest?.('[data-parameter]');
		if (!oButton)
		{
			this._openInfo(oEvent);
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oButton.getAttribute('aria-disabled') === 'true') return;
		this._changeParameter(oButton.dataset.parameter, Number(oButton.dataset.direction));
	}

	// Restore only on an explicit panel open. No Recorder access during restore.
	_syncAnalysisCache()
	{
		if(!this.isConnected||!this._oHass||!this._oConfig?.show_advisor||this._isEditorPreview())return;
		const key=analysisCacheKey(this._oConfig,this._oHass);
		if(this._sAnalysisCacheKey&&key!==this._sAnalysisCacheKey){
			this._oAdvisorHistory.clear();this._oAdvisorAnalyzed=null;this._oAdvisorReport=null;this._sAnalysisCacheKey='';this._sAnalysisCacheStatus='';this._iAnalysisCreated=null;this._bAnalysisCompare=false;this._oAnalysisComparison=null;this._oAnalysisCacheToken=null;
		}
		if(!this._bAdvisorOpen||key===this._sAnalysisCacheKey)return;
		this._sAnalysisCacheKey=key;this._sAnalysisCacheStatus='restoring';
		try{this._sAnalysisTab=analysisTab(this._analysisStorage()?.getItem('heating-topology-analysis-tab:v1:'+key));}catch{this._sAnalysisTab='overview';}
		const token={};this._oAnalysisCacheToken=token;
		analysisCacheRead(key).then(snapshot=>{
			if(this._oAnalysisCacheToken!==token)return;
			if(analysisCacheValid(snapshot)){
				const h=this._oAdvisorHistory;h.result=snapshot.result;h.status='ready';
				this._oAdvisorAnalyzed=snapshot.result;this._oAdvisorReport=snapshot.report;
				this._iAdvisorDays=snapshot.days;this._iAnalysisCreated=snapshot.created;this._sAnalysisUnit=snapshot.unit||'°C';
				this._sAnalysisCacheStatus='saved';
			}else this._sAnalysisCacheStatus='empty';
		},()=>{if(this._oAnalysisCacheToken===token)this._sAnalysisCacheStatus='unavailable';}).finally(()=>{if(this._oAnalysisCacheToken===token)this._render();});
	}

	_saveAnalysisCache()
	{
		const key=this._sAnalysisCacheKey,token=this._oAnalysisCacheToken;
		if(!key||!this._oAdvisorReport)return;
		const snapshot={schema:1,created:this._iAnalysisCreated,days:Math.round((this._oAdvisorReport.end-this._oAdvisorReport.start)/86400000),unit:this._sAnalysisUnit,result:this._oAdvisorHistory.result,report:this._oAdvisorReport};
		this._sAnalysisCacheStatus='saving';
		analysisCacheWrite(key,snapshot).then(()=>{if(this._oAnalysisCacheToken===token&&this._oAdvisorHistory.result===snapshot.result)this._sAnalysisCacheStatus='saved';},()=>{if(this._oAnalysisCacheToken===token&&this._oAdvisorHistory.result===snapshot.result)this._sAnalysisCacheStatus='unavailable';}).finally(()=>{if(this._oAnalysisCacheToken===token)this._render();});
	}

	_analysisStorage()
	{
		try { return window.localStorage; } catch { return null; }
	}

	_analysisJournal(refresh=false)
	{
		const key=analysisJournalKey(this._oConfig,this._oHass);
		if(refresh||key!==this._sAnalysisJournalKey||!this._oAnalysisJournal){this._sAnalysisJournalKey=key;this._oAnalysisJournal=analysisReadJournal(this._analysisStorage(),this._oConfig,this._oHass);}
		return this._oAnalysisJournal;
	}

	_analysisCompare(split)
	{
		this._iAnalysisSplit=split;
		this._bAnalysisCompare=true;
		this._oAnalysisComparison=this._oAdvisorHistory.result?compareHistory(this._oAdvisorHistory.result,this._oConfig,{config:{unit_system:{temperature:this._sAnalysisUnit||'°C'}}},split):null;
	}

	async _exportAnalysisXlsx()
	{
		if(this._bAnalysisExport||this._oAdvisorHistory.status==='loading'||!this._oAdvisorHistory.result||!this._oAdvisorReport)return;
		const result=this._oAdvisorHistory.result,report=this._oAdvisorReport;
		const options={language:htResolveLanguage(this._oConfig,this._oHass),version:VERSION,created:this._iAnalysisCreated,config:this._oConfig,temperatureUnit:this._sAnalysisUnit||'°C',journal:this._analysisJournal().entries,comparison:this._bAnalysisCompare?this._oAnalysisComparison:null};
		this._bAnalysisExport=true;this._sAnalysisExport='Excel-Datei wird erstellt …';this._render();
		try{
			await new Promise(resolve=>setTimeout(resolve,0));
			const blob=await analysisXlsx(result,report,options);
			const url=URL.createObjectURL(blob),link=document.createElement('a');
			link.href=url;link.download=`heating-analysis-${new Date(report.end).toISOString().slice(0,10)}.xlsx`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
			this._sAnalysisExport='Excel-Datei erstellt.';
		}catch(error){this._sAnalysisExport='Excel-Export fehlgeschlagen: '+(error?.message||'Unbekannter Fehler');}
		finally{this._bAnalysisExport=false;this._render();}
	}

	_advisorAction(sAction, iDays, sTab)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview()) return;
		const h=this._oAdvisorHistory;
		if(sAction==='toggle'){
			this._bAdvisorOpen=!this._bAdvisorOpen;
			if(!this._bAdvisorOpen)h.cancel();else this._analysisJournal(true);
		}else if(this._bAdvisorOpen){
			if(sAction==='tab'&&h.status!=='loading'&&this._oAdvisorReport){
				this._sAnalysisTab=analysisTab(sTab);
				try{if(this._sAnalysisCacheKey)this._analysisStorage()?.setItem('heating-topology-analysis-tab:v1:'+this._sAnalysisCacheKey,this._sAnalysisTab);}catch{/* Tab selection is usable without local storage. */}
			}
			if(sAction==='sources')this._bAdvisorSources=!this._bAdvisorSources;
			if(sAction==='journal'){this._bAnalysisJournal=!this._bAnalysisJournal;this._sAnalysisMessage='';}
			if(sAction==='journal-add'){
				const journal=this._analysisJournal(true),read=k=>this.shadowRoot.querySelector(`[data-analysis-input="${k}"]`)?.value||'';
				const date=read('time'),entry=analysisNewEntry(date?new Date(date).getTime():Date.now(),read('label'),read('before'),read('after'),read('note'));
				if(!entry)this._sAnalysisMessage='Zeitpunkt, Bezeichnung, Vorher und Nachher prüfen.';
				else if(journal.available&&analysisWriteJournal(this._analysisStorage(),this._sAnalysisJournalKey,[entry,...journal.entries].sort((a,b)=>b.time-a.time))){
					this._analysisJournal(true);this._sAnalysisMessage='Eintrag gespeichert.';
					for(const input of this.shadowRoot.querySelectorAll('[data-analysis-input]'))input.value='';
				}else this._sAnalysisMessage='Speichern nicht möglich.';
			}
			if(sAction==='compare'&&h.result){if(this._bAnalysisCompare)this._bAnalysisCompare=false;else this._analysisCompare((h.result.start+h.result.end)/2);}
			if(sAction==='compare-mid'&&h.result)this._analysisCompare((h.result.start+h.result.end)/2);
			if(sAction==='compare-entry'&&h.result){const e=this._analysisJournal().entries[iDays];if(e)this._analysisCompare(e.time);}
			if(sAction==='cancel')h.cancel();
			if(sAction==='range'&&[1,7,30].includes(iDays)&&h.status!=='loading'&&this._sAnalysisCacheStatus!=='restoring')this._iAdvisorDays=iDays;
			if(sAction==='load'&&h.status!=='loading'&&this._sAnalysisCacheStatus!=='restoring'&&!this._bAnalysisExport){this._sAnalysisExport='';h.load(this._oConfig,this._oHass,this._iAdvisorDays);}
			if(sAction==='export-xlsx'&&h.result){this._exportAnalysisXlsx();return;}
		}
		this._render();
	}

	// Never write on render, configuration changes or a HA state update.
	// Recheck the latest state and service metadata at the time of each click.
	_changeParameter(sKey, iDirection)
	{
		if (!this._oConfig?.allow_controls || !this._oHass) return;
		const oData = deriveProcessData(this._oConfig, this._oHass);
		this._applyPending(oData);
		const oParameter = this._parameters(oData).get(sKey);
		const oChange = parameterChange(oParameter, iDirection);
		if (!oChange || this._oPending.has(oParameter.entity)) return;
		const sEntity = oParameter.entity;
		this._oErrors.delete(sEntity);
		const oPending = { value: oChange.value, timer: null };
		const fnFail = (sMessage) =>
		{
			if (this._oPending.get(sEntity) !== oPending) return;
			clearTimeout(oPending.timer);
			this._oPending.delete(sEntity);
			this._oErrors.set(sEntity, sMessage);
			this._render();
		};
		oPending.timer = setTimeout(() => fnFail('Keine Bestätigung von Home Assistant erhalten.'), 60000);
		this._oPending.set(sEntity, oPending);
		this._render();
		try
		{
			Promise.resolve(this._oHass.callService(oChange.domain, oChange.service, oChange.data))
				.catch(() => fnFail('Home Assistant hat die Änderung abgelehnt.'));
		}
		catch (oError)
		{
			fnFail('Home Assistant hat die Änderung abgelehnt.');
		}
	}

	// Detect the native HA preview through composed ancestors, including slots
	// and shadow hosts. Never change the layout of HA's surrounding dialog.
	_isEditorPreview()
	{
		let oNode = this;
		while (oNode)
		{
			if (['hui-card-preview', 'hui-dialog-edit-card'].includes(oNode.localName)) return true;
			oNode = oNode.assignedSlot || oNode.parentElement || oNode.getRootNode()?.host || null;
		}
		return false;
	}

	connectedCallback()
	{
		this.toggleAttribute('data-editor-preview', this._isEditorPreview());
		this.ownerDocument.addEventListener('keydown', this._fnKeyboardFocus, true);
		this._iEnergyTimer = setInterval(() => { if (this._oConfig?.show_energy_comparison || this._oAdvisorReport || this._bAdvisorOpen) this._render(); }, 60000);
		this._render();
	}

	disconnectedCallback()
	{
		this.ownerDocument.removeEventListener('keydown', this._fnKeyboardFocus, true);
		clearInterval(this._iEnergyTimer);
		this._iEnergyTimer = null;
		this._oEnergyHistory.clear();
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAdvisorOpen = false;
		this.removeAttribute('data-pointer-focus');
		for (const oPending of this._oPending.values()) clearTimeout(oPending.timer);
		this._oPending.clear();
		this._sSnapshot = '';
	}

	_openInfo(oEvent)
	{
		const sEntity = oEvent.target.closest?.('[data-entity]')?.dataset.entity;
		if (!sEntity) return;
		this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: sEntity }, bubbles: true, composed: true }));
	}

	_render()
	{
		return htWithLanguage(htResolveLanguage(this._oConfig, this._oHass), () => this._renderLocalized());
	}

	_renderLocalized()
	{
		if (!this._oConfig) return;
		const oConfig = this._oConfig;
		this._syncAnalysisCache();
		const oData = deriveProcessData(oConfig, this._oHass);
		const oEnergy = this._oEnergyHistory.update(oConfig, this._oHass, this.isConnected && !this._isEditorPreview());
		for (const sKey of ['gas', 'electricity'])
		{
			const oMeasurement = oData[sKey];
			oMeasurement.comparison = compareEnergy(oMeasurement, this._oHass?.states?.[oMeasurement.entity], oEnergy?.history?.get(oMeasurement.entity), oEnergy?.day);
		}
		this._applyPending(oData);
		const bDark = oConfig.theme === 'dark' || (oConfig.theme === 'auto' && this._oHass?.themes?.darkMode === true);
		const sTheme = bDark ? 'dark' : 'light';
		const oAdvisor = this._oAdvisorHistory;
		if(oAdvisor.result!==this._oAdvisorAnalyzed){
			this._oAdvisorAnalyzed=oAdvisor.result;
			this._oAdvisorReport=oAdvisor.result?analyzeHistory(oAdvisor.result,oConfig,this._oHass):null;
			this._bAnalysisCompare=false;this._oAnalysisComparison=null;
			if(this._oAdvisorReport){this._iAnalysisCreated=Date.now();this._sAnalysisUnit=this._oHass?.config?.unit_system?.temperature||'°C';this._saveAnalysisCache();}
		}
		const bAdvisorStale=!!this._oAdvisorReport&&Date.now()-this._oAdvisorReport.end>=900000;
		const bAdvisor=oConfig.show_advisor&&!this._isEditorPreview();
		const oAdvisorInventory=bAdvisor&&this._bAdvisorOpen&&oAdvisor.status==='idle'?advisorInventory(oConfig,this._oHass):{entries:[],omitted:0};
		const oUi=bAdvisor&&this._bAdvisorOpen?{journal:this._analysisJournal(),showJournal:this._bAnalysisJournal,message:this._sAnalysisMessage,compare:this._bAnalysisCompare,split:this._iAnalysisSplit,comparison:this._oAnalysisComparison,hasReport:!!this._oAdvisorReport,exportBusy:this._bAnalysisExport,exportMessage:this._sAnalysisExport,cacheStatus:this._sAnalysisCacheStatus,created:this._iAnalysisCreated,tab:this._sAnalysisTab}:null;
		const sSnapshot=JSON.stringify([oData,sTheme,htResolveLanguage(oConfig,this._oHass),bAdvisor,oUi?.journal,oUi?.showJournal,oUi?.message,oUi?.exportBusy,oUi?.exportMessage,oUi?.cacheStatus,oUi?.created,oUi?.tab,oUi?.compare,oUi?.split,this._bAdvisorOpen,this._iAdvisorDays,this._bAdvisorSources,oAdvisor.status,oAdvisor.phase,oAdvisor.progress,oAdvisor.error,this._oAdvisorReport?.end,bAdvisorStale,oAdvisorInventory.entries.length,oAdvisorInventory.omitted]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = htTemplate`<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || htText('Heizungsanlage'))}</h2>${bAdvisor ? renderAnalysisButton(this._bAdvisorOpen, oAdvisor.status) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAdvisor && this._bAdvisorOpen ? renderAnalysisPanel(oAdvisor, this._oAdvisorReport, this._iAdvisorDays, this._bAdvisorSources, oAdvisorInventory, bAdvisorStale, oUi) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? htText('<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>') : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
		if (bAdvisor && this._bAdvisorOpen && oAdvisor.status!=='loading' && this._oAdvisorReport)
			{
				// Build each tab on first visit. Its DOM stays mounted when hidden.
				const host=this.shadowRoot.querySelector(`[data-analysis-visual-host="${this._sAnalysisTab}"]`);
				if(host)mountAnalysisCharts(host,oAdvisor.result,this._oAdvisorReport,{config:oConfig,temperatureUnit:this._sAnalysisUnit||'°C'});
			}
	}
}

// --- src/editor/fields.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorField
// Date:         2026-12-23
// Return Value: string
// Comments:     Native entity picker when available, datalist fallback otherwise.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorField(sLabel, sPath, vValue, sKind = 'text', sDomains = '')
{
	const sKey = escapeHtml(sPath);
	const sValue = escapeHtml(vValue);
	const sSafeLabel = escapeHtml(sLabel);
	if (sKind === 'checkbox')
	{
		return `<label class="check-field"><input type="checkbox" data-path="${sKey}" ${vValue ? 'checked' : ''}/>${sSafeLabel}</label>`;
	}
	if (sKind === 'entity' && globalThis.customElements?.get('ha-entity-picker'))
	{
		return `<label class="field"><span>${sSafeLabel}</span><ha-entity-picker data-picker="${sKey}" data-domains="${escapeHtml(sDomains)}" aria-label="${sSafeLabel}"></ha-entity-picker></label>`;
	}
	return `<label class="field"><span>${sSafeLabel}</span><input type="text" data-path="${sKey}" value="${sValue}" ${sKind === 'entity' ? 'list="entity-ids" placeholder="sensor.…" autocomplete="off"' : ''}/></label>`;
}

function editorNumber(sLabel, sPath, dValue, dMin, dMax, dStep = 1)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><input type="number" data-path="${escapeHtml(sPath)}" value="${escapeHtml(dValue)}" min="${dMin}" max="${dMax}" step="${dStep}"/></label>`;
}

function editorColor(sLabel, sPath, sValue, sFallback)
{
	const sHex = sValue.length === 4 ? '#' + [...sValue.slice(1)].map(sChar => sChar + sChar).join('') : sValue || sFallback;
	return htTemplate`<label class="field"><span>${escapeHtml(sLabel)}</span><div class="appearance-color"><input type="color" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} auswählen" value="${escapeHtml(sHex)}"/><input type="text" data-path="${sPath}" aria-label="${escapeHtml(sLabel)} Hex-Wert" value="${escapeHtml(sValue)}" placeholder="Automatisch (#RRGGBB)" maxlength="7"/></div></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorSelect
// Date:         2026-12-23
// Return Value: string
// Comments:     Render a configuration select with explicit allowed values.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorSelect(sLabel, sPath, sValue, aOptions)
{
	return `<label class="field"><span>${escapeHtml(sLabel)}</span><select data-path="${escapeHtml(sPath)}">${aOptions.map(([sOption, sText]) => `<option value="${escapeHtml(sOption)}" ${sOption === sValue ? 'selected' : ''}>${escapeHtml(sText)}</option>`).join('')}</select></label>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     getConfigValue
// Date:         2026-12-23
// Return Value: any
// Comments:     Resolve a path generated internally by the visual editor.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function getConfigValue(oConfig, sPath)
{
	return sPath.split('.').reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     setConfigValue
// Date:         2026-12-23
// Return Value: void
// Comments:     Update an existing config property; never construct arbitrary paths.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function setConfigValue(oConfig, sPath, vValue)
{
	const aParts = sPath.split('.');
	if (aParts.some((sKey) => ['__proto__', 'prototype', 'constructor'].includes(sKey))) return;
	const sLast = aParts.pop();
	const oParent = aParts.reduce((vCurrent, sKey) => vCurrent?.[sKey], oConfig);
	if (oParent && Object.hasOwn(oParent, sLast)) oParent[sLast] = vValue;
}

// --- src/editor/view.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     editorButton
// Date:         2026-12-23
// Return Value: string
// Comments:     Structural actions are local configuration edits only.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function editorButton(sAction, sPath, sLabel, bDisabled = false, sClass = '')
{
	return `<button type="button" class="${sClass}" data-action="${sAction}" data-list="${escapeHtml(sPath)}" ${bDisabled ? 'disabled' : ''}>${escapeHtml(sLabel)}</button>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderStrandEditor
// Date:         2026-12-23
// Return Value: string
// Comments:     Manifold assignment board; native drag handles and select/button
//               alternatives for keyboard and touch. Only configuration changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderStrandEditor(oCircuit, iCircuit)
{
	const iCount = strandCount(oCircuit.strand_count);
	const sPath = `circuits.${iCircuit}.strand_count`;
	const sSelect = editorSelect(htText('Anzahl Stränge'), sPath, oCircuit.strand_count, [['auto', htText('Automatisch (3 Räume pro Zeile)')], ['1', htText('1 Strang')], ['2', htText('2 Stränge')], ['3', htText('3 Stränge')]]);
	if (iCount === null) return htTemplate`${sSelect}<p class="sub-label">Für eine freie Zuordnung 1–3 Stränge auswählen. Die bisherige Reihenfolge bleibt als Ausgangspunkt erhalten.</p>`;
	const fnMoveSelect = (sKind, iRoom, iEmitter, iStrand, sName) => htTemplate`<select class="strand-select" data-move-kind="${sKind}" data-move-circuit="${iCircuit}" data-move-room="${iRoom}" data-move-emitter="${iEmitter}" aria-label="${escapeHtml(sName)} in Strang verschieben"><option value="" selected>${sKind === 'room' ? htText('Raum verschieben …') : htText('Zielstrang …')}</option>${Array.from({ length: iCount }, (_, iIndex) => `<option value="${iIndex + 1}" ${sKind === 'emitter' && iStrand === iIndex + 1 ? 'disabled' : ''}>${escapeHtml(strandName(oCircuit, iIndex + 1))}</option>`).join('')}</select>`;
	const sRows = groupStrands(oCircuit).map((oStrand) =>
	{
		const sTarget = `data-drop-circuit="${iCircuit}" data-drop-strand="${oStrand.number}"`;
		const sRooms = oStrand.rooms.map((oGroup, iPosition) =>
		{
			const oRoom = oCircuit.rooms[oGroup.index];
			const sDrag = `data-drag-circuit="${iCircuit}" data-drag-room="${oGroup.index}"`;
			const sRoomName = escapeHtml(oRoom.name || htTemplate`Raum ${oGroup.index + 1}`);
			const fnOrderButton = (iDirection, bDisabled) => htTemplate`<button type="button" class="strand-order" data-order-circuit="${iCircuit}" data-order-strand="${oStrand.number}" data-order-room="${oGroup.index}" data-order-direction="${iDirection}" aria-label="${sRoomName} nach ${iDirection < 0 ? htText('vorne') : htText('hinten')}" ${bDisabled ? 'disabled' : ''}>${iDirection < 0 ? '↑' : '↓'}</button>`;
			return htTemplate`<div class="strand-room" ${sTarget} data-drop-before="${oGroup.index}"><div class="strand-room-head"><button type="button" class="strand-grip" draggable="true" data-drag-kind="room" ${sDrag} title="Ganzen Raum mit allen Heizflächen ziehen" aria-label="${sRoomName} komplett ziehen">⠿ ${sRoomName}</button><div class="strand-order-buttons">${fnOrderButton(-1, iPosition === 0)}${fnOrderButton(1, iPosition === oStrand.rooms.length - 1)}</div></div>${fnMoveSelect('room', oGroup.index, -1, oStrand.number, oRoom.name)}${oGroup.emitters.map((iEmitter) => {
				const oEmitter = oRoom.emitters[iEmitter];
				const sName = oEmitter.name || htTemplate`Heizfläche ${iEmitter + 1}`;
				return htTemplate`<div class="strand-emitter"><button type="button" class="strand-grip emitter-grip" draggable="true" data-drag-kind="emitter" ${sDrag} data-drag-emitter="${iEmitter}" title="Nur diese Heizfläche ziehen" aria-label="${escapeHtml(oRoom.name + ': ' + sName)} ziehen">⠿ ${escapeHtml(sName)}</button>${fnMoveSelect('emitter', oGroup.index, iEmitter, oStrand.number, oRoom.name + ': ' + sName)}</div>`;
			}).join('')}</div>`;
		}).join('');
		return htTemplate`<section class="strand-lane" ${sTarget}><div class="strand-heading"><label><span>Strang ${oStrand.number} · Name</span><input type="text" data-path="circuits.${iCircuit}.strand_names.${oStrand.number - 1}" value="${escapeHtml(oCircuit.strand_names?.[oStrand.number - 1] || '')}" placeholder="Strang ${oStrand.number}" maxlength="48"/></label><small>${oStrand.rooms.length} ${oStrand.rooms.length === 1 ? htText('Raumgruppe') : htText('Raumgruppen')}</small></div><div class="strand-rooms">${sRooms || htText('<span class="strand-empty">Leer – Raum oder Heizfläche hier ablegen</span>')}<div class="strand-end" ${sTarget}>＋ Am Ende dieses Strangs ablegen</div></div></section>`;
	}).join('');
	return htTemplate`${sSelect}<p class="sub-label">Einfachste Bedienung: Zielstrang im Auswahlfeld wählen. Zum Sortieren die Pfeile nutzen. Alternativ den Raum am Namensgriff oder eine einzelne Heizfläche am eigenen Griff ziehen; auf einer Raumkarte ablegen = davor einfügen, am Strangende = anhängen. Beim Reduzieren der Anzahl werden entfallende Zuordnungen in den letzten verbleibenden Strang verschoben. Leere Stränge erscheinen nur hier.</p><div class="strand-board">${sRows}</div>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     renderEditor
// Date:         2026-12-23
// Return Value: string
// Comments:     Nested editor for arbitrary circuits, rooms and surfaces.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function renderEditor(oConfig, aOpen, aEntityIds)
{
	const fnDetails = (sKey, sTitle, sBody) => `<details data-section="${escapeHtml(sKey)}" ${aOpen.includes(sKey) ? 'open' : ''}><summary>${escapeHtml(sTitle)}</summary>${sBody}</details>`;
	const fnEntity = (sLabel, sPath, sValue, sDomains = 'sensor,binary_sensor,switch,input_boolean,input_number,number,climate') => editorField(sLabel, sPath, sValue, 'entity', sDomains);
	const oFuel = fuelLabels(oConfig.fuel_type);
	const aGeneral = [editorSelect(htText('Sprache'), 'language', oConfig.language, [['auto', htText('Automatisch (Home Assistant)')], ['de', 'Deutsch'], ['en', 'English']]), editorField(htText('Kartentitel'), 'title', oConfig.title), editorField(htText('Name des Wärmeerzeugers'), 'boiler_name', oConfig.boiler_name), editorSelect(htText('Heizungstyp'), 'fuel_type', oFuel.id, FUEL_TYPES.map(([sId]) => [sId, fuelLabels(sId).name])), editorSelect(htText('Darstellung'), 'theme', oConfig.theme, [['auto', htText('Automatisch')], ['light', htText('Hell')], ['dark', htText('Dunkel')]]), editorField(htText('Animationen aktivieren'), 'animations', oConfig.animations, 'checkbox'), editorField(htText('Legende anzeigen'), 'show_legend', oConfig.show_legend, 'checkbox'), editorField(htTemplate`${oFuel.short}/Strom: Vergleich zum Vortag anzeigen`, 'show_energy_comparison', oConfig.show_energy_comparison, 'checkbox'), htText('<p class="sub-label">Vergleich zur gleichen Uhrzeit in der HA-Zeitzone, sofern Recorder-Verlauf für die Tagesverbrauchssensoren verfügbar ist.</p>'), editorField(htText('Heating Analysis anzeigen'), 'show_advisor', oConfig.show_advisor, 'checkbox'), editorField(htText('Analyse: zusätzliche relevante Entitäten automatisch erkennen'), 'advisor_discovery', oConfig.advisor_discovery, 'checkbox'), editorField(htText('Analyse: weitere Entitäts-IDs (kommagetrennt, optional)'), 'advisor_extra_entities', oConfig.advisor_extra_entities), htText('<p class="sub-label">Die Betriebsanalyse liest erst nach Analyse-Start historische HA-Daten. Keine Einstellvorschläge oder automatischen Sollwertänderungen.</p>'), editorField(htText('Sollwerte über Plus/Minus verändern (optional)'), 'allow_controls', oConfig.allow_controls, 'checkbox'), htText('<p class="sub-label">Standardmäßig nur lesend. Bei Freigabe werden ausschließlich die zugeordneten Sollwert-Entitäten über HA-Dienste geändert, sofern gültige Grenzen und Schrittweiten verfügbar sind.</p>')];
	const aAppearance = [
		editorColor(htText('Hintergrundfarbe'), 'background_color', oConfig.background_color, '#111315'),
		editorNumber(htText('Hintergrunddeckkraft (%)'), 'background_opacity', oConfig.background_opacity, 0, 100),
		editorColor(htText('Rahmenfarbe'), 'border_color', oConfig.border_color, '#bcbfc3'),
		editorNumber(htText('Rahmendeckkraft (%)'), 'border_opacity', oConfig.border_opacity, 0, 100),
		editorNumber(htText('Rahmenstärke (px, 0 = aus)'), 'border_width', oConfig.border_width, 0, 8, .5),
		editorNumber(htText('Eckenradius (px)'), 'border_radius', oConfig.border_radius, 0, 50),
		editorField(htText('Schatten anzeigen'), 'show_shadow', oConfig.show_shadow, 'checkbox'),
		editorColor(htText('Schattenfarbe'), 'shadow_color', oConfig.shadow_color, '#000000'),
		editorNumber(htText('Schattendeckkraft (%)'), 'shadow_opacity', oConfig.shadow_opacity, 0, 100),
		editorNumber(htText('Schattenunschärfe (px)'), 'shadow_blur', oConfig.shadow_blur, 0, 40),
		editorNumber(htText('Schattenausdehnung (px)'), 'shadow_spread', oConfig.shadow_spread, -10, 20),
		editorNumber(htText('Schatten X (px)'), 'shadow_x', oConfig.shadow_x, -20, 20),
		editorNumber(htText('Schatten Y (px)'), 'shadow_y', oConfig.shadow_y, -20, 20),
		htText('<p class="sub-label">0 % = transparent, leere Farben = automatisch. Die Außenkarte und die folgenden Anlagenflächen lassen sich unabhängig gestalten.</p>'),
		htText('<h4>Flächen im Anlagenschema</h4>'),
		editorColor(htText('Heizkreisfläche: Farbe'), 'circuit_background_color', oConfig.circuit_background_color, '#202326'),
		editorNumber(htText('Heizkreisfläche: Deckkraft (%)'), 'circuit_background_opacity', oConfig.circuit_background_opacity, 0, 100),
		editorColor(htText('Raumflächen: Farbe'), 'room_background_color', oConfig.room_background_color, '#202326'),
		editorNumber(htText('Raumflächen: Deckkraft (%)'), 'room_background_opacity', oConfig.room_background_opacity, 0, 100),
		editorColor(htText('Einstellpanel: Farbe'), 'settings_background_color', oConfig.settings_background_color, '#202326'),
		editorNumber(htText('Einstellpanel: Deckkraft (%)'), 'settings_background_opacity', oConfig.settings_background_opacity, 0, 100),
		editorColor(htText('Messinstrumente: Farbe'), 'instrument_background_color', oConfig.instrument_background_color, '#202326'),
		editorNumber(htText('Messinstrumente: Deckkraft (%)'), 'instrument_background_opacity', oConfig.instrument_background_opacity, 0, 100),
		htText('<p class="sub-label">Standardmäßig transparente Flächen mit dezenten Konturen. Wärmeerzeuger, Speicher, Bedientasten und Prozesssymbole behalten ihre eigene Darstellung.</p>'),
		editorButton('reset-appearance', '', htText('Standard-Kartenstil wiederherstellen')),
	];
	const aMain = [
		['heating_enabled', htText('Raumheizung freigegeben (Climate oder Ein/Aus, optional)')], ['burner', htTemplate`${oFuel.burner} Ein/Aus`], ['burner_modulation', `${oFuel.modulation} (optional)`], ['pump', htText('Pumpe Ein/Aus')], ['pump_modulation', htText('Pumpenmodulation')],
		['flow', htText('Volumenstrom')], ['supply', htText('Vorlauftemperatur')], ['return', htText('Rücklauftemperatur (optional)')], ['pressure', htText('Anlagendruck')], ['outdoor', htText('Außentemperatur')],
		['gas_today', htTemplate`${oFuel.consumption} heute`], ['electricity_today', htText('Stromverbrauch heute')], ['electricity_power', htText('Elektrische Leistung der Anlage (W/kW, optional)')],
	].map(([sKey, sLabel]) => fnEntity(sLabel, `entities.${sKey}`, oConfig.entities[sKey]));
	const aStates = ['burner', 'pump', 'charge', 'heating_enabled'].map((sKey) =>
	{
		const sLabel = { burner: oFuel.burner, pump: htText('Pumpe'), charge: htText('Speicherladung'), heating_enabled: htText('Raumheizung freigegeben') }[sKey];
		return editorField(htTemplate`${sLabel}: EIN-Zustand (optional)`, `states.${sKey}_active`, oConfig.states[`${sKey}_active`]) + editorField(htTemplate`${sLabel}: AUS-Zustand (optional)`, `states.${sKey}_inactive`, oConfig.states[`${sKey}_inactive`]);
	});
	const aStorage = [editorField(htText('Warmwasserspeicher darstellen'), 'show_storage', oConfig.show_storage, 'checkbox'), editorField(htText('Name des Speichers'), 'storage_name', oConfig.storage_name), fnEntity(htText('Warmwasserladung aktiv/inaktiv'), 'entities.charge', oConfig.entities.charge), fnEntity(htText('Speichertemperatur (optional)'), 'entities.storage_temperature', oConfig.entities.storage_temperature), fnEntity(htText('Speicher-Solltemperatur (optional)'), 'entities.storage_target', oConfig.entities.storage_target, 'number,input_number,sensor,water_heater'), htText('<p class="sub-label">Das Schema nimmt eine Anlage mit Umschaltung zwischen Heizkreis und Speicherladung an. Die Ladeentität muss die tatsächliche Ladephase abbilden.</p>')];
	const sCircuits = oConfig.circuits.map((oCircuit, iCircuit) =>
	{
		const sC = `circuits.${iCircuit}`;
		const aFields = [editorField('Name', `${sC}.name`, oCircuit.name), fnEntity(htText('Eigene Kreispumpe (optional)'), `${sC}.pump_entity`, oCircuit.pump_entity), editorField(htText('Kreispumpe: EIN-Zustand (optional)'), `${sC}.pump_active_value`, oCircuit.pump_active_value), editorField(htText('Kreispumpe: AUS-Zustand (optional)'), `${sC}.pump_inactive_value`, oCircuit.pump_inactive_value), fnEntity(htText('Volumenstrom des Kreises (optional)'), `${sC}.flow_entity`, oCircuit.flow_entity), fnEntity(htText('Vorlauf des Kreises (optional)'), `${sC}.supply_entity`, oCircuit.supply_entity), fnEntity(htText('Rücklauf des Kreises (optional)'), `${sC}.return_entity`, oCircuit.return_entity), fnEntity(htText('Raum-Solltemperatur des Heizkreises'), `${sC}.room_target_entity`, oCircuit.room_target_entity, 'number,input_number,sensor,climate'), fnEntity(htText('Heizkennlinie: Verschiebung / Niveau'), `${sC}.level_entity`, oCircuit.level_entity, 'number,input_number,sensor'), fnEntity(htText('Heizkennlinie: Neigung'), `${sC}.slope_entity`, oCircuit.slope_entity, 'number,input_number,sensor')];
		const sRooms = oCircuit.rooms.map((oRoom, iRoom) =>
		{
			const sR = `${sC}.rooms.${iRoom}`;
			const aRoomFields = [editorField(htText('Raumname'), `${sR}.name`, oRoom.name), fnEntity(htText('Raumtemperatur (optional, sonst bevorzugt Heizkörperthermostat)'), `${sR}.temperature_entity`, oRoom.temperature_entity, 'sensor'), fnEntity(htText('Raum-Sollwert (optional, sonst bevorzugt Heizkörperthermostat)'), `${sR}.target_entity`, oRoom.target_entity, 'sensor,input_number,number')];
			const sEmitters = oRoom.emitters.map((oEmitter, iEmitter) =>
			{
				const sE = `${sR}.emitters.${iEmitter}`;
				const bFloor = oEmitter.type === 'floor';
				const sFields = editorSelect(htText('Heizfläche'), `${sE}.type`, oEmitter.type, [['radiator', htText('Heizkörper')], ['floor', htText('Fußbodenheizung')]]) + editorField(htText('Bezeichnung'), `${sE}.name`, oEmitter.name) + fnEntity(bFloor ? htText('Fußbodenheizung: Climate oder Schaltausgang') : htText('Heizkörperthermostat'), `${sE}.entity`, oEmitter.entity, bFloor ? 'climate,switch,binary_sensor,input_boolean,sensor' : 'climate') + (bFloor ? fnEntity(htText('Zusätzlicher Schaltausgang (optional)'), `${sE}.switch_entity`, oEmitter.switch_entity, 'switch,binary_sensor,input_boolean,sensor') + editorField(htText('EIN-Zustand (optional)'), `${sE}.active_value`, oEmitter.active_value) + editorField(htText('AUS-Zustand (optional)'), `${sE}.inactive_value`, oEmitter.inactive_value) : htText('<p class="sub-label">Ist/Soll und hvac_action; ohne Heizanforderung wird der Bedarf nur geschätzt.</p>')) + editorButton('remove', sE, htText('Heizfläche entfernen'), false, 'remove');
				return fnDetails(sE, oEmitter.name || htTemplate`Heizfläche ${iEmitter + 1}`, sFields);
			}).join('');
			return fnDetails(sR, oRoom.name || htTemplate`Raum ${iRoom + 1}`, aRoomFields.join('') + sEmitters + `<div class="actions">${editorButton('add-radiator', `${sR}.emitters`, htText('+ Heizkörper'), oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('add-floor', `${sR}.emitters`, htText('+ Fußbodenheizung'), oRoom.emitters.length >= MAX_EMITTERS)}${editorButton('remove', sR, htText('Raum entfernen'), false, 'remove')}</div>`);
		}).join('');
		return fnDetails(sC, oCircuit.name || htTemplate`Heizkreis ${iCircuit + 1}`, fnDetails(`${sC}.strands`, htText('Strangzuordnung und Reihenfolge'), renderStrandEditor(oCircuit, iCircuit)) + aFields.join('') + sRooms + `<div class="actions">${editorButton('add-room', `${sC}.rooms`, htText('+ Raum hinzufügen'), oCircuit.rooms.length >= MAX_ROOMS)}${editorButton('remove', sC, htText('Heizkreis entfernen'), false, 'remove')}</div>`);
	}).join('');
	return htTemplate`<div class="editor"><div class="editor-header"><span>Heating Topology Card</span><small>v${VERSION}</small></div><p class="intro">Beta · hydraulisches Schema · Sollwertbedienung optional. EIN/AUS und Ventile sind Funktionsanzeigen; Teilströme werden schematisch aus Heizanforderung und gemessenem Kreisfluss abgeleitet.</p><datalist id="entity-ids">${aEntityIds.map((sId) => `<option value="${escapeHtml(sId)}"></option>`).join('')}</datalist>${fnDetails('general', htText('Allgemein'), aGeneral.join(''))}${fnDetails('appearance', htText('Hintergrund und Rahmen'), aAppearance.join(''))}${fnDetails('main', htText('Wärmeerzeuger, Hydraulik und Energie'), aMain.join('') + fnDetails('states', htText('Abweichende Zustandswerte (optional)'), htText('<p class="sub-label">Standard: on/off, ein/aus, aktiv/inaktiv, in Betrieb/nicht in Betrieb. Unbekannte Zustände bleiben unbekannt.</p>') + aStates.join('')))}${fnDetails('storage', htText('Warmwasserbereitung'), aStorage.join(''))}${fnDetails('circuits', htText('Heizkreise und Räume'), sCircuits + editorButton('add-circuit', 'circuits', htText('+ Heizkreis hinzufügen'), oConfig.circuits.length >= MAX_CIRCUITS))}</div>`;
}

// --- src/editor/editor.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyEditor
// Date:         2026-12-23
// Comments:     HA visual editor with nested, repeatable configuration elements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
class HeatingTopologyEditor extends HTMLElement
{
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sRenderedConfig = '';
		this._aOpen = ['general', 'main'];
		this._bInitialized = false;
		this.shadowRoot.addEventListener('change', (oEvent) => this._change(oEvent));
		this.shadowRoot.addEventListener('click', (oEvent) => this._action(oEvent));
		this._oDrag = null;
		this.shadowRoot.addEventListener('dragstart', (oEvent) => this._startDrag(oEvent));
		this.shadowRoot.addEventListener('dragover', (oEvent) => this._overDrag(oEvent));
		this.shadowRoot.addEventListener('dragleave', (oEvent) => this._leaveDrag(oEvent));
		this.shadowRoot.addEventListener('drop', (oEvent) => this._dropDrag(oEvent));
		this.shadowRoot.addEventListener('dragend', () => this._clearDrag());
	}

	setConfig(oConfig)
	{
		this._oConfig = normalizeConfig(oConfig);
		if (JSON.stringify(this._oConfig) !== this._sRenderedConfig) this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		if (this._oConfig && (!this._bInitialized || this._sRenderedLanguage !== htResolveLanguage(this._oConfig,oHass))) this._render();
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]')) oPicker.hass = oHass;
		const oDatalist = this.shadowRoot.querySelector('datalist');
		if (oDatalist)
		{
			const aIds = Object.keys(oHass?.states ?? {}).sort();
			const sIds = aIds.join('\n');
			if (sIds !== this._sEntityIds)
			{
				this._sEntityIds = sIds;
				oDatalist.replaceChildren(...aIds.map((sId) =>
				{
					const oOption = document.createElement('option');
					oOption.value = sId;
					return oOption;
				}));
			}
		}
	}

	_rememberSections()
	{
		if (this._bInitialized) this._aOpen = [...this.shadowRoot.querySelectorAll('details[open]')].map((oDetails) => oDetails.dataset.section);
	}

	_render()
	{
		return htWithLanguage(htResolveLanguage(this._oConfig,this._oHass),()=>this._renderLocalized());
	}

	_renderLocalized()
	{
		this._rememberSections();
		this._clearDrag();
		const oConfig = this._oConfig || createDefaultConfig();
		const aIds = Object.keys(this._oHass?.states ?? {}).sort();
		this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>${renderEditor(oConfig, this._aOpen, aIds)}`;
		this._sRenderedConfig = JSON.stringify(oConfig);
		this._sRenderedLanguage = htResolveLanguage(oConfig,this._oHass);
		this._sEntityIds = aIds.join('\n');
		this._bInitialized = true;
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]'))
		{
			const sPath = oPicker.dataset.picker;
			oPicker.hass = this._oHass;
			oPicker.value = getConfigValue(oConfig, sPath) || '';
			oPicker.allowCustomEntity = true;
			oPicker.includeDomains = oPicker.dataset.domains.split(',').filter(Boolean);
			oPicker.addEventListener('value-changed', (oEvent) =>
			{
				oEvent.stopPropagation();
				if (typeof oEvent.detail?.value !== 'string' && oEvent.detail?.value != null) return;
				this._setField(sPath, oEvent.detail?.value || '');
			});
		}
	}

	_emit(oNext, bRender = false)
	{
		this._oConfig = normalizeConfig(oNext);
		if (bRender) this._render();
		else this._sRenderedConfig = JSON.stringify(this._oConfig);
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: structuredClone(this._oConfig) }, bubbles: true, composed: true }));
	}

	_setField(sPath, vValue)
	{
		if (!this._oConfig || getConfigValue(this._oConfig, sPath) === vValue) return;
		const oNext = structuredClone(this._oConfig);
		setConfigValue(oNext, sPath, vValue);
		const bTypeChange = sPath.endsWith('.type');
		if (bTypeChange)
		{
			const oEmitter = getConfigValue(oNext, sPath.slice(0, -5));
			const oDefault = htWithLanguage(htResolveLanguage(oNext,this._oHass),()=>createEmitter(vValue));
			oEmitter.name = oDefault.name;
			oEmitter.entity = '';
			oEmitter.switch_entity = '';
			oEmitter.active_value = '';
			oEmitter.inactive_value = '';
		}
		this._emit(oNext, sPath === 'fuel_type' || sPath === 'language' || bTypeChange || sPath.endsWith('.name') || sPath.endsWith('.strand_count') || sPath.includes('.strand_names.') || /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sPath));
	}

	_change(oEvent)
	{
		const oField = oEvent.target;
		if (oField?.dataset?.moveKind)
		{
			if (oField.value) this._moveItem(Number(oField.dataset.moveCircuit), { kind: oField.dataset.moveKind, room: Number(oField.dataset.moveRoom), emitter: Number(oField.dataset.moveEmitter) }, Number(oField.value));
			oField.value = '';
			return;
		}
		const sPath = oField?.dataset?.path;
		if (!sPath) return;
		this._setField(sPath, oField.type === 'checkbox' ? oField.checked : oField.value);
	}

	// Only the visual editor changes manifold assignments. No HA service calls.
	_moveItem(iCircuit, oSource, iStrand, iBefore = null)
	{
		if (!this._oConfig) return;
		const oNext = structuredClone(this._oConfig);
		if (moveStrandItem(oNext.circuits[iCircuit], oSource, iStrand, iBefore)) this._emit(oNext, true);
	}

	_startDrag(oEvent)
	{
		const oGrip = oEvent.target.closest?.('[data-drag-kind]');
		if (!oGrip || !oEvent.dataTransfer) return;
		this._clearDrag();
		this._oDrag = { circuit: Number(oGrip.dataset.dragCircuit), kind: oGrip.dataset.dragKind, room: Number(oGrip.dataset.dragRoom), emitter: Number(oGrip.dataset.dragEmitter) };
		oEvent.dataTransfer.effectAllowed = 'move';
		oEvent.dataTransfer.setData('text/plain', 'heating-topology-layout');
		oGrip.classList.add('strand-dragging');
		oEvent.stopPropagation();
	}

	_dragTarget(oEvent)
	{
		const oTarget = oEvent.target.closest?.('[data-drop-strand]');
		return this._oDrag && oTarget && Number(oTarget.dataset.dropCircuit) === this._oDrag.circuit ? oTarget : null;
	}

	_overDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget) return;
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oEvent.dataTransfer) oEvent.dataTransfer.dropEffect = 'move';
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active')) if (oNode !== oTarget) oNode.classList.remove('strand-drop-active');
		oTarget.classList.add('strand-drop-active');
	}

	_leaveDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (oTarget && !oTarget.contains(oEvent.relatedTarget)) oTarget.classList.remove('strand-drop-active');
	}

	_clearDrag()
	{
		this._oDrag = null;
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active, .strand-dragging')) oNode.classList.remove('strand-drop-active', 'strand-dragging');
	}

	_dropDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget) return;
		oEvent.preventDefault();
		oEvent.stopPropagation();
		const oSource = this._oDrag;
		const iBefore = oTarget.dataset.dropBefore === undefined ? null : Number(oTarget.dataset.dropBefore);
		const iStrand = Number(oTarget.dataset.dropStrand);
		this._clearDrag();
		this._moveItem(oSource.circuit, oSource, iStrand, iBefore);
	}

	_action(oEvent)
	{
		return htWithLanguage(htResolveLanguage(this._oConfig,this._oHass),()=>this._actionLocalized(oEvent));
	}

	_actionLocalized(oEvent)
	{
		const oOrder = oEvent.target.closest?.('[data-order-room]');
		if (oOrder && this._oConfig && !oOrder.disabled)
		{
			const oNext = structuredClone(this._oConfig);
			const oCircuit = oNext.circuits[Number(oOrder.dataset.orderCircuit)];
			if (reorderStrandRoom(oCircuit, Number(oOrder.dataset.orderStrand), Number(oOrder.dataset.orderRoom), Number(oOrder.dataset.orderDirection))) this._emit(oNext, true);
			return;
		}
		const oButton = oEvent.target.closest?.('[data-action]');
		if (!oButton || !this._oConfig || oButton.disabled) return;
		const sAction = oButton.dataset.action;
		const sPath = oButton.dataset.list;
		const oNext = structuredClone(this._oConfig);
		if (sAction === 'reset-appearance')
		{
			const oDefaults = createDefaultConfig();
			for (const sKey of Object.keys(oDefaults).filter(sKey => /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sKey))) oNext[sKey] = oDefaults[sKey];
		}
		else if (sAction === 'remove')
		{
			const aPath = sPath.split('.');
			const iIndex = Number(aPath.pop());
			const aList = getConfigValue(oNext, aPath.join('.'));
			if (!Array.isArray(aList) || !Number.isInteger(iIndex) || iIndex < 0 || iIndex >= aList.length) return;
			aList.splice(iIndex, 1);
		}
		else
		{
			const aList = getConfigValue(oNext, sPath);
			if (!Array.isArray(aList)) return;
			if (sAction === 'add-circuit' && aList.length < MAX_CIRCUITS) aList.push(createCircuit(htTemplate`Heizkreis ${aList.length + 1}`));
			else if (sAction === 'add-room' && aList.length < MAX_ROOMS) aList.push(createRoom(htTemplate`Raum ${aList.length + 1}`));
			else if (sAction === 'add-radiator' && aList.length < MAX_EMITTERS) aList.push(createEmitter());
			else if (sAction === 'add-floor' && aList.length < MAX_EMITTERS) aList.push(createEmitter('floor'));
			else return;
		}
		this._emit(oNext, true);
	}
}

// --- src/register.js ---
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     registerCard
// Date:         2026-12-23
// Return Value: void
// Comments:     Register custom elements exactly once; no external dependencies.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function registerCard()
{
	if (!customElements.get(EDITOR_TYPE)) customElements.define(EDITOR_TYPE, HeatingTopologyEditor);
	if (!customElements.get(CARD_TYPE)) customElements.define(CARD_TYPE, HeatingTopologyCard);
	window.customCards = window.customCards || [];
	if (!window.customCards.some((oCard) => oCard.type === CARD_TYPE))
	{
		window.customCards.push({ type: CARD_TYPE, name: 'Heating Topology Card', description: 'Hydraulic schematic and operational analysis for combustion heating systems (Beta).', preview: true });
	}
	console.info(`%c HEATING TOPOLOGY CARD %c ${VERSION} `, 'background:#344a5c;color:white;font-weight:bold;', 'background:#59656f;color:white;');
}
registerCard();

})();
