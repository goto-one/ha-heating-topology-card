# Changelog

## v0.1.0-alpha.4

- Kompakter Kartenkopf ohne Betriebsstatustext, Heizkreis ohne Verteilungshinweis.
- Optionale Legende (standardmäßig ausgeblendet).
- Tagesverbrauch von Gas und Strom direkt im Wärmeerzeuger.
- Fußbodenheizung mit Climate-Entität oder bisherigem Schaltausgang; optionaler zusätzlicher Schaltausgang.
- Gemeinsame Raumwerte mit Vorrang gültiger Heizkörperwerte, keine doppelten Temperaturanzeigen.
- EIN/AUS und schematische Ventilstellung; aktive Teilzweige rot/blau und animiert, nur bei gemessenem Heizkreisfluss.
- Erweiterte Engine- und Browserregressionen; bestehende Entitätszuordnungen und CI-Fix erhalten.

## v0.1.0-alpha.3

- Technische, an hydraulische Funktionssymbole angelehnte Darstellung.
- Pumpenkreis mit festem Förderrichtungsdreieck und separatem animiertem Ring.
- Dreiwegeventil mit modelliertem Umschaltpfad.
- Zylindrischer Warmwasserspeicher mit durchgehender primärseitiger Wendel:
  Vorlauf unten hinein, Rücklauf oben heraus, beide Segmente animiert bei Ladefluss.
- Messstellen mit T-, F- und P-Symbolen, Heizkörperanschlüsse oben/unten,
  Thermostatventil ohne erfundene Stellung und durchgehende Fußbodenheizschlange.
- Unaufdringliche gestrichelte Raumgrenzen; keine zusätzlichen Konfigurationsfelder.
- Regressionstests für die Anschlüsse, Flussrichtung und Umschaltlogik.

## v0.1.0-alpha.2

- Live-Updates aktualisieren vorhandene DOM-Elemente statt die Card neu aufzubauen.
- Scrollposition, Fokus und laufende Animationen bleiben im Browsertest erhalten.
- Volumenstrom mit bis zu drei Nachkommastellen in der originalen Sensoreinheit.
- Vorlauf, Rücklauf, Volumenstrom und Druck als Messstellen direkt an den Leitungen.
- Verteileranimation bei einem Heizkreis anhand des gemessenen Gesamtflusses;
  bei mehreren Heizkreisen nur anhand des jeweiligen gemessenen Kreisflusses.
- Keine angenommene Durchflussmessung an einzelnen Heizflächen.
- Regressionstests und aktualisierte Demo-Screenshots; CI-Runner Ubuntu 24.04 beibehalten.
- Bestehende Kartenkonfigurationen bleiben unverändert gültig.

## v0.1.0-alpha.1

- Erste eigenständige Alpha, modularer Quellcode und deutscher Editor.
- Hydraulisches Anlagenbild mit dynamischen Raumgruppen und Heizkreisen.
- Unabhängige Brenner-, Pumpen-, Durchfluss- und Warmwasserzustände.
- Automatisierte Prozess-, Topologie- und Browserprüfungen.
- Automatischer GitHub-Pre-Release, keine HACS-Einreichung.
