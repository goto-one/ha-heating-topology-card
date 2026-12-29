# Coding Style

- Tabs mit Anzeigegröße 4; JSON/YAML mit zwei Leerzeichen.
- Englisch im Quellcode; statische UI-Texte in zehn Sprachen.
- UI-Texte mit literalen `htText`-Schlüsseln, `htMessage` für stabile
  Berichtsschlüssel und `htTemplate` für statische Markup-Fragmente.
  Kataloge in `src/localization/messages.json` und `fragments.json` pflegen;
  strukturelle Fragmente nur nach Prüfung in `structural-fragments.json` aufnehmen.
  Technische Werte und Anwendernamen nicht übersetzen.
- Aussagekräftige Funktionsnamen und typbezogene Präfixe (`s`, `i`, `d`, `b`,
  `a`, `o`, `fn`, `v`); Konstanten in Großbuchstaben.
- Funktionskopf mit Function, Date, Return Value, Comments; geschweifte Klammern
  für mehrzeilige Blöcke in eigener Zeile.
- Trennung von Prozesslogik, Topologie, Visualisierung und Konfiguration.
- Fehlende Werte bleiben unbekannt. Kein angenommener Messwert als Ersatz.
- Keine HA-Schreibbefehle in der Analyse. Optionale manuelle Bedienelemente nur bei expliziter Aktivierung; keine externen Laufzeitabhängigkeiten.
- Bei Änderungen Tests ergänzen, Build generieren und `npm run check` ausführen.
  Generierte Dateien nicht manuell bearbeiten.

## Automatische Quellcodeprüfung (v0.6.1)

`npm run lint:source` kontrolliert die handgeschriebenen JavaScript-Module unter
`src/`: Funktionsköpfe (einschließlich erkannter Methoden und benannter
Modul-Arrow-Funktionen), Klammerposition der Deklarationen und Tab-Einrückung
des Codes. Die Prüfung ist Bestandteil von `npm run build` und `npm run check`
und damit auch der bestehenden CI- und Release-Workflows. Fehlermeldungen nennen
Datei und Zeile. Die Regressionstests prüfen auch absichtlich fehlerhaften Code.

Generierte Sprachkataloge und CSS-Module sind ausgenommen. Kurze lokale
Callbacks benötigen keinen separaten Funktionskopf. Typpräfixe, sinnvolle
Bezeichner, fachlich korrekte Kommentare und die Modulgrenzen bleiben Gegenstand
der Code-Review; der lexikalische Prüfer ersetzt keinen vollständigen JS-Linter
oder eine Typprüfung. Lange statische HTML-, SVG- und OOXML-Fragmente dürfen
beibehalten werden, wenn eine Aufteilung Übersetzungsschlüssel oder Ausgabeformat
verändern würde. Kompatible Konfigurations- und Speicherschlüssel sowie externe
Datenfelder werden nicht umbenannt.

Zum direkten Vergleich mit einer extrahierten v0.6.0-Referenz:

```bash
node tools/compare-v060.mjs /path/to/v0.6.0-repository
```

Der Vergleich verwendet synthetische Daten, zehn Sprachen und fünf
Brennstofftypen (14 Kombinationen). Er überprüft Statistik, Vergleichszeiträume,
Messreihen, Modell, gerenderte Oberfläche und unkomprimierte Excel-Dateien
bei fixierten Exportparametern. Die angezeigte Editorversion ist ausgenommen.

Der v0.6.0-Differenzvergleich dokumentiert den strukturwahrenden Umbau der
v0.6.1. Ab v0.7.0 unterscheidet sich die Brennraumdarstellung absichtlich von
dieser Referenz; ein unverändertes Rendering ist dafür kein Freigabekriterium.
Die aktuellen Brennraumtests und die Browserprüfung sind dafür maßgeblich.
