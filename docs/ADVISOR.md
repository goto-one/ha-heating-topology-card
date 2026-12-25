# Heating Advisor – Alpha.30

Der Advisor ist eine optionale, lokal arbeitende **regelbasierte Betriebsanalyse**, kein autonomer Regler und kein trainiertes KI-Modell. Er nutzt vorhandene Home-Assistant-Recorder-Daten und benötigt keine zusätzlichen Pflichtentitäten. Die Analyse läuft im Browser der geöffneten Karte, nicht kontinuierlich auf dem HA-Server.

## Bedienung

1. Glühbirne neben dem Kartentitel anklicken.
2. Zeitraum wählen: 24 Stunden, 7 Tage (Standard) oder 30 Tage.
3. **Analyse starten**. Die Pakete werden nacheinander geladen, mit Fortschrittsanzeige und Abbruchmöglichkeit.
4. Betriebsübersicht, Pumpe/Hydraulik, Heizkurve und Datenquellen ansehen. Die gelbe Glühbirne signalisiert einen verfügbaren Testvorschlag.
5. Den Advisor schließen, um zum unveränderten Anlagenbild zurückzukehren.

Alle Abbildungen und Tests in diesem Repository verwenden synthetische Daten. Es wird keine Einstellung automatisch übernommen. Bestehende, unabhängig aktivierte +/- Sollwertbedienelemente der Topology Card funktionieren weiterhin wie zuvor. Pumpenparameter müssen am Gerät selbst verändert werden.

## Datenzugriff und Grenzen

- Konfigurierte Anlagen-, Heizkreis-, Raum-, Heizflächen- und Sollwertentitäten werden berücksichtigt. Bei eingeschalteter automatischer Erkennung werden zusätzliche relevante Entitäten anhand ihrer HA-Geräteklasse bzw. ihres Namens aufgenommen (z. B. Fensterkontakte, Strahlung, Temperatur, Luftfeuchte, Climate, heizungsbezogene Sensoren und Parameter). Weitere IDs können im Editor ergänzt werden. Es gibt keine automatische Zuordnung unbekannter Sensoren zu einem Raum oder einer konkreten hydraulischen Funktion.
- Zugriff ausschließlich über `hass.callApi('GET', 'history/period/...')` in der angemeldeten HA-Sitzung. Keine direkte SQL-/SQLite-Abfrage, keine externe API, keine Übermittlung an einen KI-Dienst. Es gelten die Recorder-Einstellungen und Zugriffsrechte der HA-Sitzung.
- Die Alpha fragt bewusst maximal 120 Entitäten und 350.000 Historienzeilen pro Lauf in Paketen von höchstens 20 Entitäten / 24 Stunden ab. Bei abgeschnittener Entitätsliste werden konkrete Empfehlungen gesperrt; bei überschrittenem Zeilenlimit oder nicht erfolgreichem Paket wird keine teilweise Analyse freigegeben. Ein Paket hat 45 Sekunden Wartezeitlimit. Abbrechen verhindert weitere Pakete und ignoriert ausstehende Antworten, bricht jedoch nicht zwingend eine bereits laufende HA-Serverabfrage ab.
- Ein vollständiges Ergebnis wird maximal 15 Minuten im Arbeitsspeicher der Karte wiederverwendet. Konfigurationswechsel und Entfernen der Karte verwerfen das Ergebnis; bei geänderten Heizkurvenparametern wird eine vorhandene Empfehlung als veraltet markiert. Es wird nichts dauerhaft gespeichert.
- Die Analyse nutzt ausschließlich für diese Zeiträume tatsächlich verfügbare **History**-Daten. 30 Tage sind insbesondere dann nicht vollständig, wenn der Recorder ältere Zustände gelöscht hat. Die Langzeitstatistik-Schnittstelle, archivierte/nicht mehr vorhandene Entitäten und alle historischen Metadaten der Registry werden in Alpha.30 noch nicht separat abgefragt. Für nicht erfasste Entitäten gibt es keine erfundenen Daten. In der Quellenliste sind Kontextentitäten und historische Abdeckung sichtbar.

## Kennzahlen

- **Brenner:** beobachtete AUS→EIN-Übergänge, geschätzte Laufzeit aus dem Zeitverlauf, mittlere Dauer vollständig beobachteter Zyklen. Heiz- und Warmwasserbetrieb gemeinsam; fehlende Anfangs-/Endzustände werden nicht als zusätzliche Starts gezählt. Der Anteil bekannter Zeit wird ausgewiesen.
- **Hydraulik:** 15-Minuten-Raster, nur bei historisch eindeutig nicht aktiver Speicherladung, gemessenem Durchfluss > 5 l/h und gültiger Pumpenmodulation in Prozent. Durchschnittswerte und beobachtete Gruppen nach Modulationsbereich; optional Spreizung und Wärmeleistung (Wasser, näherungsweise `1,163 × m³/h × K`) nur bei historischen Vorlauf-/Rücklaufdaten. Durchschnittswerte sind Näherungen, nicht exakte Integrale. Gemessene Pumpenmodulation ist ausdrücklich kein Pumpen-Sollwert. Unterschiedliche Gruppen können unterschiedliche Wärmeanforderungen oder Ventilstellungen haben; daher kein automatischer Kausalvergleich oder konkreter Pumpensollwert.
- **Verbrauch:** Summe der beobachteten positiven Änderungen kompatibler Tageszähler. Negative Sprünge durch Resets werden nicht addiert, unbekannte Abschnitte nicht interpoliert. Die Werte sind keine garantiert vollständigen Tages-/Periodenverbräuche und noch nicht witterungsbereinigt.
- **Heizkurve:** eindeutige Wärmefreigabe, bekannte nicht aktive Speicherladung, Außentemperatur ≤ 15 °C, unabhängige Raum-Ist- und Solltemperaturen. Einheitliche zeitliche Rasterung, Ausschluss der ersten zwei Stunden nach erkannten Raum-Sollwertänderungen; bei erkannten offenen Fenstern oder starker Strahlung (> 150 W/m²) Ausschluss der betreffenden Zeitpunkte. Ohne passende Sensoren können diese Störeinflüsse nicht ausgeschlossen werden. Die Regeln gelten nur für die auswertbaren Referenzräume.

## Einstellhinweise

Erst bei ausreichender Abdeckung (mindestens zwei unabhängige Referenzräume, mindestens 60 % der Räume zugeordnet, mindestens 24 Stunden gültige Messzeit je Raum an mindestens drei Tagen, darunter sechs Nachtstunden, sowie weitere Datenqualitätsgrenzen) werden spezifischere Hinweise ausgegeben. Wenn einige Räume regelmäßig zu kalt und andere zu warm sind, empfiehlt der Advisor zunächst eine Prüfung der Wärmeverteilung, ohne die globale Heizkurve zu verändern.

Sind alle auswertbaren Referenzräume dauerhaft zu warm (durchschnittlich mindestens +0,5 K, nachts ebenfalls erhöht, mindestens 75 % der auswertbaren Zeit mindestens +0,3 K, seltene Unterschreitung), wird höchstens **ein geräteseitig unterstützter Niveau-Schritt nach unten** als manueller Test vorgeschlagen, sofern Niveau, Neigung und Heizkreis-Raumsoll in der gesamten Historie unverändert und die aktuellen Werte konsistent sind. Nur vorhandene, gültige Grenzen und Schritte von höchstens 1 K werden benutzt. Keine Empfehlung außerhalb der Gerätegrenzen. Das ist eine konservative Heuristik und keine Optimierungsgarantie. Andere Ursachen (interne Wärmegewinne, Sensoroffsets, hydraulischer Abgleich) bleiben möglich. Nicht überwachte Räume ebenfalls kontrollieren; nur einen Parameter auf einmal verändern, bei Komfortverlust zurückstellen und nach mindestens 48 Stunden erneut auswerten. Ein pauschaler Pumpen-Sollwert und ein numerischer Neigungswechsel werden bewusst noch nicht vorgeschlagen.

## Spätere Ausbaustufen

Manuell dokumentierte Pumpen-Sollwertänderungen, dauerhafte Versuchshistorie, Vergleich unter ähnlichen Wetter- und Lastbedingungen, Nutzung langfristiger Recorder-Statistiken und fortlaufende Analyse über eine optionale HA-Integration. Die Topology Card soll weiterhin eigenständig und ohne Zusatzintegration nutzbar bleiben.
