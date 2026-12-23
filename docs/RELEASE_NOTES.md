# v0.1.0-alpha.8

Verbesserte Station Overview mit ViCare-Freigabe, ruhigerer Animation und robuster Darstellung bei fehlenden Anlagendaten.

- Climate-Modus `auto` wird bei ViCare über `active_vicare_mode` (heating/standby) ausgewertet; Brennerpause beeinflusst die Freigabe nicht.
- Größerer Wärmeerzeuger, filigranere Heizwendel, gleichmäßige Flammenanimation ohne Skalierung; Pumpe und Einstellpanel besser ausgerichtet.
- Lokale Heizanforderungen bleiben farbig, auch wenn Anlagendaten fehlen. Die Heizflächenfarbe ist keine Temperatur- oder Durchflussmessung.
- Anlagendaten fehlen/unvollständig als Hinweis im Wärmeerzeuger. Ohne bestätigten Durchfluss keine Flussanimation. Wiederkehr der Daten wird automatisch verarbeitet.
- Bestehende Entitätszuordnungen, Bedienfunktionen, Ubuntu-24.04-Workflows und Live-Updates bleiben kompatibel.
- Erweiterte automatisierte Tests und Screenshots für Normalbetrieb und simulierten Ausfall.

Private Alpha, keine HACS-Einreichung. Reale HA-Prüfung der neuen Änderungen steht aus.
