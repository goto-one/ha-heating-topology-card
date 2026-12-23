import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { cardAppearance } from '../src/configuration/appearance.js';
import { groupStrands } from '../src/topology/strands.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { renderTopology } from '../src/topology/render.js';
import { renderStrandEditor } from '../src/editor/view.js';

test('legacy config defaults to a transparent card with visible frame', () => {
	const oConfig = normalizeConfig({});
	assert.equal(oConfig.background_opacity, 0);
	assert.equal(oConfig.border_width, 1);
	assert.equal(oConfig.border_opacity, 40);
	assert.match(cardAppearance(oConfig, true), /background:transparent !important;border:1px solid color-mix/);
	assert.match(cardAppearance(oConfig, false), /border:1px solid color-mix/);
});
test('normalize numeric appearance values and reject CSS injection', () => {
	const oConfig = normalizeConfig({background_color: '#AABBCC', border_color: 'red; background:url(https://example.invalid)', shadow_color: '#bad', background_opacity: '125', border_width: -2, border_opacity: 'bad', border_radius: 100, shadow_spread: -25, show_shadow: 'true'});
	assert.equal(oConfig.background_color, '#aabbcc');
	assert.equal(oConfig.border_color, '');
	assert.equal(oConfig.shadow_color, '#bad');
	assert.equal(oConfig.background_opacity, 100);
	assert.equal(oConfig.border_width, 0);
	assert.equal(oConfig.border_opacity, 40);
	assert.equal(oConfig.border_radius, 50);
	assert.equal(oConfig.shadow_spread, -10);
	assert.equal(oConfig.show_shadow, false);
	assert.doesNotMatch(cardAppearance(oConfig, true), /url\(/);
});
test('independent background, frame and shadow styles', () => {
	const oConfig = normalizeConfig({background_color: '#123456', background_opacity: 25, border_color: '#abcdef', border_opacity: 100, border_width: 2, border_radius: 8, show_shadow: true, shadow_color: '#222', shadow_opacity: 50, shadow_x: 2, shadow_y: 4, shadow_blur: 10, shadow_spread: -1});
	const sStyle = cardAppearance(oConfig, true);
	assert.match(sStyle, /background:color-mix\(in srgb, #123456 25%, transparent\)/);
	assert.match(sStyle, /border:2px solid #abcdef/);
	assert.match(sStyle, /border-radius:8px/);
	assert.match(sStyle, /box-shadow:2px 4px 10px -1px color-mix\(in srgb, #222 50%, transparent\)/);
});
test('named strands are persisted by index, unused names survive count changes', () => {
	const oConfig = createDefaultConfig();
	Object.assign(oConfig.circuits[0], {strand_count: 3, strand_names: [' Erdgeschoss ', 'Obergeschoss', 'Dachgeschoss']});
	const oNext = normalizeConfig(oConfig);
	assert.deepEqual(groupStrands(oNext.circuits[0]).map(oStrand => oStrand.name), ['Erdgeschoss','Obergeschoss','Dachgeschoss']);
	oNext.circuits[0].strand_count = '2';
	assert.equal(normalizeConfig(oNext).circuits[0].strand_names[2], 'Dachgeschoss');
	oNext.circuits[0].strand_count = '3';
	assert.equal(groupStrands(normalizeConfig(oNext).circuits[0])[2].name, 'Dachgeschoss');
});
test('named live rows and editor are escaped; blank names fall back', () => {
	const oConfig = createDefaultConfig();
	Object.assign(oConfig.circuits[0], {strand_count: 3, strand_names: ['Keller & EG', '<script>', '   ']});
	const oNext = normalizeConfig(oConfig);
	const sSvg = renderTopology(oNext, deriveProcessData(oNext, {states: {}}));
	assert.match(sSvg, /Keller &amp; EG/);
	assert.match(sSvg, /&lt;script&gt;/);
	assert.doesNotMatch(sSvg, /<script>/);
	assert.doesNotMatch(sSvg, /Strang 3<\/text>/);
	const sEditor = renderStrandEditor(oNext.circuits[0], 0);
	assert.match(sEditor, /&lt;script&gt;/);
	assert.match(sEditor, /Strang 3/);
	assert.doesNotMatch(sEditor, /<script>/);
});
test('malformed strand names safely normalize with fallback', () => {
	const oConfig = normalizeConfig({circuits: [{strand_count: 3, strand_names: [123, 'A'.repeat(70), null]}]});
	assert.deepEqual(oConfig.circuits[0].strand_names, ['', 'A'.repeat(48), '']);
	assert.equal(groupStrands(oConfig.circuits[0])[0].name, 'Strang 1');
});

test('all schematic surfaces default to transparent without changing outer card defaults', () => {
	const oConfig = normalizeConfig({background_opacity: 80, border_opacity: 19});
	for (const sKey of ['circuit', 'room', 'settings'])
	{
		assert.equal(oConfig[`${sKey}_background_color`], '');
		assert.equal(oConfig[`${sKey}_background_opacity`], 0);
		assert.ok(cardAppearance(oConfig, true).includes(`--ht-${sKey}-fill:transparent`));
		assert.ok(cardAppearance(oConfig, false).includes(`--ht-${sKey}-fill:transparent`));
	}
	assert.equal(oConfig.background_opacity, 80);
	assert.equal(oConfig.border_opacity, 19);
});
test('schematic surface colors are independent, normalized, and safe', () => {
	const oConfig = normalizeConfig({circuit_background_color: '#AABBCC', circuit_background_opacity: '25', room_background_color: '#123', room_background_opacity: 150, settings_background_color: 'red;fill:url(https://example.invalid)', settings_background_opacity: -3});
	assert.equal(oConfig.circuit_background_color, '#aabbcc');
	assert.equal(oConfig.circuit_background_opacity, 25);
	assert.equal(oConfig.room_background_color, '#123');
	assert.equal(oConfig.room_background_opacity, 100);
	assert.equal(oConfig.settings_background_color, '');
	assert.equal(oConfig.settings_background_opacity, 0);
	const sStyle = cardAppearance(oConfig, true);
	assert.ok(sStyle.includes('--ht-circuit-fill:color-mix(in srgb, #aabbcc 25%, transparent)'));
	assert.ok(sStyle.includes('--ht-room-fill:#123'));
	assert.ok(sStyle.includes('--ht-settings-fill:transparent'));
	assert.doesNotMatch(sStyle, /url\(/);
});
test('automatic schematic fill follows theme without changing explicit colors', () => {
	const oConfig = normalizeConfig({circuit_background_opacity: 100, room_background_color: '#345678', room_background_opacity: 100, settings_background_opacity: 100});
	for (const bDark of [true, false])
	{
		const sStyle = cardAppearance(oConfig, bDark);
		const sColor = bDark ? '#202326' : '#e9ebed';
		assert.ok(sStyle.includes(`--ht-circuit-fill:${sColor}`));
		assert.ok(sStyle.includes('--ht-room-fill:#345678'));
		assert.ok(sStyle.includes(`--ht-settings-fill:${sColor}`));
	}
});


test('instrument faces default to transparency and independently normalize safe colors', () => {
	const oDefault = normalizeConfig({});
	assert.equal(oDefault.instrument_background_opacity, 0);
	assert.equal(oDefault.instrument_background_color, '');
	assert.match(cardAppearance(oDefault, true), /--ht-instrument-fill:transparent/);
	const oConfig = normalizeConfig({instrument_background_color: '#A1B2C3', instrument_background_opacity: '45', room_background_opacity: 0});
	assert.equal(oConfig.instrument_background_color, '#a1b2c3');
	assert.equal(oConfig.instrument_background_opacity, 45);
	assert.ok(cardAppearance(oConfig, true).includes('--ht-instrument-fill:color-mix(in srgb, #a1b2c3 45%, transparent)'));
	assert.ok(cardAppearance(oConfig, false).includes('--ht-room-fill:transparent'));
	const oBad = normalizeConfig({instrument_background_color: 'url(https://example.invalid)', instrument_background_opacity: 200});
	assert.equal(oBad.instrument_background_color, '');
	assert.equal(oBad.instrument_background_opacity, 100);
	assert.doesNotMatch(cardAppearance(oBad, true), /url\(/);
});
