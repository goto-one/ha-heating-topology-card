# Alpha-Releases

Das Projekt ist zunächst privat. Es gibt keine HACS-Validierung oder -Einreichung.

1. Version in `package.json` und `src/core/constants.js` aktualisieren.
2. Release Notes und CHANGELOG pflegen.
3. `npm run build`, `npm run check`, `npm test` und Browserprüfungen ausführen.
4. Commit auf `main`, pushen und Workflow **Validate Alpha** kontrollieren.
5. Erst nach grünen Prüfungen den passenden Tag setzen, beispielsweise:

   ```bash
   git push origin HEAD:refs/tags/v0.1.0-alpha.10
   ```

6. Der Workflow **Publish alpha or beta prerelease** prüft Engine und Browser
   nochmals und erzeugt einen GitHub-Pre-Release mit der JS-Datei als Asset.
7. JS-Datei manuell in HA übernehmen, Ressourcenversion aktualisieren und testen.

Der Workflow akzeptiert Tags der Form `v*-alpha.*` und `v*-beta.*`, die mit der
Paketversion exakt übereinstimmen müssen. Ein Pre-Release-Tag wird nicht nachträglich
umgebogen. Eine neue Änderung erhält eine neue Alpha-Version.
