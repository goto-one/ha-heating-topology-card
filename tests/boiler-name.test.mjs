import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { renderTopology } from '../src/topology/render.js';
import { renderEditor } from '../src/editor/view.js';
import { escapeHtml } from '../src/core/helpers.js';
import { HT_LANGUAGES, htText, htWithLanguage, htResolveLanguage } from '../src/localization/i18n.js';

// v0.7.3: No vendor-specific YAML fallback; keep language-derived labels
// out of saved config so the same card follows live Home Assistant locale changes.
test('minimal YAML, normalized config and picker defaults keep generator name unset', () =>
{
  assert.equal(createDefaultConfig().boiler_name, '');
  assert.equal(normalizeConfig({ type: 'custom:ha-heating-topology-card' }).boiler_name, '');
  assert.equal(normalizeConfig({ boiler_name: '' }).boiler_name, '');
  assert.equal(normalizeConfig({ boiler_name: 'My Vaillant' }).boiler_name, 'My Vaillant');
});

for (const [sLang, , sLocale] of HT_LANGUAGES)
{
  test(`YAML, editor placeholder and SVG tooltip use locale ${sLang}`, () =>
  {
    const oConfig = normalizeConfig({ type: 'custom:ha-heating-topology-card', language: 'auto' });
    const oHass = { language: sLocale, states: {} };
    assert.equal(htResolveLanguage(oConfig, oHass), sLang);
    htWithLanguage(htResolveLanguage(oConfig, oHass), () =>
    {
      const sDefault = htText('Wärmeerzeuger');
      const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
      const sEditor = renderEditor(oConfig, ['general'], []);
      assert.ok(sSvg.includes(`class="heading boiler-heading" text-anchor="middle">${escapeHtml(sDefault)}</text>`), sLang);
      assert.ok(sSvg.includes(`<title>${escapeHtml(sDefault)} · ${escapeHtml(sDefault)}</title>`), sLang);
      assert.ok(sEditor.includes(`data-path="boiler_name" value="" placeholder="${escapeHtml(sDefault)}"`), sLang);
      assert.ok(!sSvg.includes('Vitodens 300') && !sEditor.includes('Vitodens 300'), sLang);
    });
  });
}

test('user-entered heat generator names are preserved during language changes', () =>
{
  const sCustom = 'Vaillant & Buderus';
  const oConfig = normalizeConfig({ boiler_name: sCustom, language: 'auto' });
  for (const [sLang] of HT_LANGUAGES)
  {
    htWithLanguage(sLang, () =>
    {
      const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, { states: {} }));
      const sEditor = renderEditor(oConfig, ['general'], []);
      assert.ok(sSvg.includes(`class="heading boiler-heading" text-anchor="middle">${escapeHtml(sCustom)}</text>`), sLang);
      assert.ok(sEditor.includes(`data-path="boiler_name" value="${escapeHtml(sCustom)}"`), sLang);
      assert.equal(oConfig.boiler_name, sCustom);
    });
  }
});
