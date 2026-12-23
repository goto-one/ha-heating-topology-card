# v0.1.0-alpha.3

Hydraulisches Funktionsschema statt generischer Komponentensymbole.

- Pumpenkreis mit festem Förderrichtungsdreieck und separater Rotationsanzeige.
- Dreiwegeventil mit aus der Speicherladung abgeleitetem Schaltpfad.
- Zylindrischer Speicher mit durchgehender Primärwendel: Vorlauf unten hinein, Rücklauf oben heraus.
- Animation der Wendel und Ladeleitungen ausschließlich bei gemessenem Volumenstrom.
- Instrumentensymbole T, F und P direkt an den Leitungen.
- Heizkörper mit Vorlauf oben, Rücklauf unten und neutralem Thermostatventil; durchgehende Fußbodenheizschlange.
- Strukturelle Anpassungen der Raumgruppen und zusätzliche Anschlussprüfungen.
- Konfiguration, Entitätszuordnung, Live-Update-Logik und CI-Runner Ubuntu 24.04 bleiben unverändert.

45 JavaScript-Tests und 57 Browserprüfungen lokal erfolgreich. Die Symbole sind an gebräuchliche hydraulische Funktionsdarstellungen angelehnt, nicht normgeprüft. GitHub-Validierung und erneuter HA-Praxistest stehen aus. Keine HACS-Einreichung.
