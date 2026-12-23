# Coding Style

- Tabs mit Anzeigegröße 4; JSON/YAML mit zwei Leerzeichen.
- Englisch im Quellcode, in der Oberfläche Deutsch.
- Aussagekräftige Funktionsnamen und typbezogene Präfixe (`s`, `i`, `d`, `b`,
  `a`, `o`, `fn`, `v`); Konstanten in Großbuchstaben.
- Funktionskopf mit Function, Date, Return Value, Comments; geschweifte Klammern
  für mehrzeilige Blöcke in eigener Zeile.
- Trennung von Prozesslogik, Topologie, Visualisierung und Konfiguration.
- Fehlende Werte bleiben unbekannt. Kein angenommener Messwert als Ersatz.
- Keine HA-Schreibbefehle, keine externen Laufzeitabhängigkeiten.
- Bei Änderungen Tests ergänzen, Build generieren und `npm run check` ausführen.
  Generierte Dateien nicht manuell bearbeiten.
