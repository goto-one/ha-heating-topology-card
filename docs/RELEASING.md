# Releases für HACS

Die Card befindet sich ab v0.2.0 in der Beta. Die offizielle Einreichung (PR #17501) ist erfolgt; Freigabe hier noch nicht bestätigt. Für den regulären HACS-Zugriff muss das GitHub-Repository öffentlich erreichbar sein. Die Sichtbarkeit wird nicht durch den Workflow geändert.

1. Version in `package.json` und `src/core/constants.js` aktualisieren.
2. Release Notes und CHANGELOG pflegen.
3. `npm run build`, `npm run check`, `npm test` und alle Browserprüfungen (`python tests/browser_test.py`, `python tests/combustion_browser_test.py`, `python tests/energy_browser_test.py`, `python tests/compact_layout_browser_test.py`, `python tests/analysis_browser_test.py`, `python tests/localization_browser_test.py`) ausführen.
4. Commit auf `main`, pushen und Workflow **Validate Beta** kontrollieren.
5. Erst nach grünen Prüfungen den passenden Tag setzen, beispielsweise:

   ```bash
   git push origin HEAD:refs/tags/v0.7.1
   ```

6. Der Workflow **Publish HACS release** prüft Engine und Browser nochmals und erzeugt ein reguläres GitHub-Release mit der JS-Datei als Asset. `hacs.json` benennt exakt dieses Asset. Das Release ist absichtlich nicht als GitHub-Pre-Release markiert, damit die Beta über den normalen HACS-Updatekanal angeboten werden kann.
7. In HACS die neue Version installieren und das Dashboard neu laden. Nach der einmaligen Migration von `/local/` zu `/hacsfiles/` sind keine manuellen Dateiübertragungen oder Änderungen der Ressourcen-URL nötig. Details siehe README.

Der Workflow akzeptiert numerische Versions-Tags (z. B. `v0.2.0`) sowie die bisherigen Tags der Form `v*-alpha.*` und `v*-beta.*`, die mit der Paketversion exakt übereinstimmen müssen. Ein veröffentlichter Tag wird nicht nachträglich umgebogen. Eine neue Softwareänderung erhält eine neue Version. Reine README-/Dokumentationsänderungen können als eigener Commit auf dem Hauptbranch veröffentlicht werden; dafür sind weder eine neue JS-Datei noch ein erneuter Release-Tag erforderlich. Vor öffentlicher Freigabe Screenshots, Entitätsnamen und Git-Historie auf private Daten prüfen. Die tatsächliche Erkennung und Installation des Releases in HACS ist nach der ersten Veröffentlichung praktisch zu prüfen.


## Migration from Alpha.32

Use the full Alpha.33 repository contents, preserving your existing `.git` directory. When copying over a checkout, remove retired `src/advisor/`, `tests/advisor.test.mjs`, `tests/advisor_browser_test.py` and `tests/guided_browser_test.py` first. The legacy YAML keys remain supported.

HACS validation runs separately via `.github/workflows/hacs.yml` (`hacs/action@main`, category `plugin`). Check the GitHub result before publishing a release.

For migration from v0.5.0: remove the retired `src/localization/en.js` when replacing the checkout contents. The new generated `catalogues.js` replaces it; keep the existing `.git` directory. Run `npm run check` on the copied files.
