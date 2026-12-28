import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { VERSION, CARD_TYPE } from '../src/core/constants.js';

const fnRead = (sFile) => readFileSync(new URL(`../${sFile}`, import.meta.url), 'utf8');

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// HACS packaging and release contract. No network or HACS account required.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
test('HACS manifest identifies the existing standalone root JavaScript asset', () =>
{
	const oHacs = JSON.parse(fnRead('hacs.json'));
	assert.equal(oHacs.name, 'Heating Topology Card');
	assert.equal(oHacs.filename, `${CARD_TYPE}.js`);
	assert.equal(oHacs.render_readme, true);
	assert.ok(existsSync(new URL(`../${oHacs.filename}`, import.meta.url)));
	assert.ok(fnRead(oHacs.filename).startsWith(`/* Heating Topology Card v${VERSION} |`));
	assert.equal(JSON.parse(fnRead('package.json')).version, VERSION);
});

test('tag workflow verifies and publishes the declared HACS asset as a regular release', () =>
{
	const oHacs = JSON.parse(fnRead('hacs.json'));
	const sWorkflow = fnRead('.github/workflows/release.yml');
	assert.ok(sWorkflow.includes('uses: ./.github/workflows/tests.yml'));
	assert.ok(sWorkflow.includes('needs: verify'));
	assert.ok(sWorkflow.includes('npm run check'));
	assert.ok(sWorkflow.includes('gh release create "$GITHUB_REF_NAME" ' + oHacs.filename));
	assert.ok(sWorkflow.includes('--verify-tag --latest'));
	assert.doesNotMatch(sWorkflow, /--prerelease|--draft/);
});

test('migration documentation specifies the HACS resource path and duplicate resource avoidance', () =>
{
	const oHacs = JSON.parse(fnRead('hacs.json'));
	const sReadme = fnRead('README.md');
	assert.ok(sReadme.includes(`/hacsfiles/${CARD_TYPE}/${oHacs.filename}`));
	assert.ok(sReadme.includes(`/local/${oHacs.filename}?v=...`));
	assert.ok(sReadme.includes('Keep only one resource registration')); 
	assert.ok(sReadme.includes('Custom repositories'));
	assert.ok(fnRead('README.de.md').includes('Nur eine Ressourcenregistrierung'));
	assert.ok(fnRead('README.de.md').includes('Benutzerdefinierte Repositorys'));
});

test('numeric beta version tag is accepted by the release workflow',()=>{
 assert.match(VERSION,/^\d+\.\d+\.\d+$/);assert.ok(fnRead('.github/workflows/release.yml').includes("'v[0-9]+.[0-9]+.[0-9]+'"));
});


test('MIT license and official HACS validation workflow are present',()=>{
 assert.match(fnRead('LICENSE'),/MIT License/);
 assert.equal(JSON.parse(fnRead('package.json')).license,'MIT');
 const workflow=fnRead('.github/workflows/hacs.yml');
 assert.match(workflow,/uses: hacs\/action@main/);
 assert.match(workflow,/category: plugin/);
});
