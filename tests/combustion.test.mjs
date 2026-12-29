import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { boilerCombustion } from '../src/components/combustion.js';
import { boilerPorts } from '../src/components/boiler.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { renderTopology } from '../src/topology/render.js';
import { htWithLanguage } from '../src/localization/i18n.js';
import { createDemo } from './demo-fixture.mjs';

const FUEL_FIXTURES = [
	['gas', 'combustion-gas-burner'],
	['oil', 'combustion-oil-nozzle'],
	['pellets', 'combustion-pellet-bed'],
	['wood', 'combustion-log-bed'],
	['other', 'combustion-neutral-burner'],
];
const BURNER_FIXTURES = [['on', true, 'active'], ['off', false, 'off'], ['unavailable', null, 'unknown']];

// Compare the drawn shapes, ignoring state and presentation attributes. This
// catches a nominal fuel switch that only renames the same generic icon.
function flameGeometry(sMarkup)
{
	return [...sMarkup.matchAll(/<path class="[^"]*\bflame-(?:outer|left|right|middle|inner)\b[^"]*" d="([^"]+)"/g)].map(oMatch => oMatch[1]);
}

for (const [sFuel, sHardware] of FUEL_FIXTURES)
{
	for (const [sEntityState, bBurner, sDisplayState] of BURNER_FIXTURES)
	{
		test(`${sFuel}: ${sDisplayState} combustion follows the configured burner sensor`, () =>
		{
			const { config: oConfig, hass: oHass } = createDemo();
			oConfig.fuel_type = sFuel;
			oHass.states[oConfig.entities.burner].state = sEntityState;
			const oData = deriveProcessData(oConfig, oHass);
			const sBefore = JSON.stringify({ oConfig, oData });
			const sCombustion = boilerCombustion(oConfig, oData);
			const sSvg = renderTopology(oConfig, oData);
			assert.equal(oData.burner, bBurner);
			assert.match(sCombustion, new RegExp(`^<g class="boiler-combustion fuel-${sFuel}"[^>]*data-fuel="${sFuel}"[^>]*data-burner-state="${sDisplayState}"`));
			assert.match(sCombustion, /transform="translate\(221 231\) scale\(1.2 1.3\)"/);
			assert.match(sCombustion, new RegExp(`class="[^"]*\\b${sHardware}\\b`));
			assert.equal((sCombustion.match(/class="flame /g) || []).length, 1);
			assert.equal(sCombustion.includes('class="flame burning"'), bBurner === true);
			assert.match(sCombustion, new RegExp(`<g class="flame [^"]*"[^>]*visibility="${bBurner === true ? 'visible' : 'hidden'}"`));
			assert.equal(flameGeometry(sCombustion).length, 5);
			assert.equal((sSvg.match(/class="boiler-combustion /g) || []).length, 1);
			assert.equal(sSvg.includes('class="flame burning"'), bBurner === true);
			assert.equal(JSON.stringify({ oConfig, oData }), sBefore);
		});
	}
}

test('all five fuels have different flame geometry and their own physical fuel symbol', () =>
{
	const aGeometry = FUEL_FIXTURES.map(([sFuel, sHardware]) =>
	{
		const sMarkup = boilerCombustion({ fuel_type: sFuel }, { burner: true });
		for (const [, sOtherHardware] of FUEL_FIXTURES)
		{
			assert.equal(sMarkup.includes(sOtherHardware), sOtherHardware === sHardware);
		}
		assert.equal(sMarkup.includes('combustion-ember'), ['pellets', 'wood'].includes(sFuel));
		return JSON.stringify(flameGeometry(sMarkup));
	});
	assert.equal(new Set(aGeometry).size, 5);
});

test('burner state changes preserve each fuel geometry and its fixed placement', () =>
{
	for (const [sFuel] of FUEL_FIXTURES)
	{
		const aMarkup = [true, false, null].map(bBurner => boilerCombustion({ fuel_type: sFuel }, { burner: bBurner }));
		const aGeometry = aMarkup.map(sMarkup => sMarkup.replace(/data-burner-state="[^"]+"/, '').replace('class="flame burning"', 'class="flame "').replace(/visibility="(?:visible|hidden)"/g, ''));
		assert.equal(new Set(aGeometry).size, 1, `${sFuel} does not change shape on sensor updates`);
	}
});

test('legacy and unsupported fuel selections remain gas, and only explicit other selects neutral combustion', () =>
{
	assert.equal(createDefaultConfig().fuel_type, 'gas');
	for (const vFuel of [undefined, null, '', 'unknown', 'hydrogen', 'Gas', 17, 'oil" onload="alert(1)'])
	{
		const oConfig = normalizeConfig({ fuel_type: vFuel });
		assert.equal(oConfig.fuel_type, 'gas');
		const sMarkup = boilerCombustion(oConfig, { burner: null });
		assert.match(sMarkup, /data-fuel="gas"/);
		assert.doesNotMatch(sMarkup, /onload|alert\(|fuel-other/);
	}
	assert.match(boilerCombustion(normalizeConfig({ fuel_type: 'other' }), { burner: false }), /data-fuel="other"/);
});

test('pump, heating permission, water flow and modulation never invent combustion for any fuel', () =>
{
	for (const [sFuel] of FUEL_FIXTURES)
	{
		const { config: oConfig, hass: oHass } = createDemo();
		oConfig.fuel_type = sFuel;
		oConfig.entities.heating_enabled = 'climate.heating';
		oHass.states['climate.heating'] = { state: 'heat', attributes: { hvac_action: 'heating' } };
		oHass.states[oConfig.entities.burner_modulation].state = '94';
		for (const sBurner of ['off', 'unknown', 'unavailable', 'unrecognized'])
		{
			oHass.states[oConfig.entities.burner].state = sBurner;
			const oData = deriveProcessData(oConfig, oHass);
			assert.equal(oData.pump, true);
			assert.equal(oData.heatingEnabled, true);
			assert.equal(oData.flowing, true);
			assert.equal(oData.burnerModulation.value, 94);
			const sSvg = renderTopology(oConfig, oData);
			assert.doesNotMatch(sSvg, /class="flame burning"/);
			assert.match(sSvg, /class="flow-motion boiler-flow-motion"/);
			assert.match(sSvg, new RegExp(`data-burner-state="${sBurner === 'off' ? 'off' : 'unknown'}"`));
		}
		delete oHass.states[oConfig.entities.burner];
		assert.doesNotMatch(renderTopology(oConfig, deriveProcessData(oConfig, oHass)), /class="flame burning"/);
		oConfig.entities.burner = '';
		assert.doesNotMatch(renderTopology(oConfig, deriveProcessData(oConfig, oHass)), /class="flame burning"/);
	}
});

test('a confirmed burner remains active independently of stopped water, disabled heating and absent modulation', () =>
{
	for (const [sFuel] of FUEL_FIXTURES)
	{
		const { config: oConfig, hass: oHass } = createDemo();
		oConfig.fuel_type = sFuel;
		oConfig.entities.heating_enabled = 'climate.heating';
		oHass.states['climate.heating'] = { state: 'off' };
		oHass.states[oConfig.entities.pump].state = 'off';
		oHass.states[oConfig.entities.flow].state = '0';
		oHass.states[oConfig.entities.burner_modulation].state = 'unavailable';
		const oData = deriveProcessData(oConfig, oHass);
		assert.equal(oData.burner, true);
		assert.equal(oData.flowing, false);
		const sSvg = renderTopology(oConfig, oData);
		assert.match(sSvg, /class="flame burning"/);
		assert.doesNotMatch(sSvg, /class="flow-motion boiler-flow-motion"/);
	}
});

test('fuel switching preserves bound process values, water path and external connections', () =>
{
	const { config: oConfig, hass: oHass } = createDemo();
	const sBindings = JSON.stringify(oConfig.entities);
	const sData = JSON.stringify(deriveProcessData(oConfig, oHass));
	const aPaths = [];
	for (const [sFuel] of FUEL_FIXTURES)
	{
		oConfig.fuel_type = sFuel;
		const oData = deriveProcessData(oConfig, oHass);
		assert.equal(JSON.stringify(oData), sData);
		assert.equal(JSON.stringify(oConfig.entities), sBindings);
		const sSvg = renderTopology(oConfig, oData);
		aPaths.push(sSvg.match(/class="boiler-coil-tube" d="([^"]+)"/)[1]);
		assert.match(sSvg, /class="boiler-port" cx="374" cy="214"/);
		assert.match(sSvg, /class="boiler-port" cx="374" cy="130"/);
	}
	assert.equal(new Set(aPaths).size, 1);
	assert.deepEqual(boilerPorts(), { supply: { x: 374, y: 130 }, return: { x: 374, y: 214 } });
});

test('combustion uses local native SVG without entity commands or external assets', () =>
{
	for (const [sFuel] of FUEL_FIXTURES)
	{
		const sMarkup = boilerCombustion({ fuel_type: sFuel }, { burner: true });
		assert.doesNotMatch(sMarkup, /<(?:script|image|foreignObject|iframe)\b|(?:https?:|data:)\/\/|\bon\w+=|callService|hass-more-info/);
	}
});

test('stacked daily readings retain independent entities and leave the right combustion column clear', () =>
{
	for (const bCompare of [false, true])
	{
		const { config: oConfig, hass: oHass } = createDemo();
		oConfig.show_energy_comparison = bCompare;
		const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
		assert.doesNotMatch(sSvg, /boiler-fuel-badge/);
		const aRows = [...sSvg.matchAll(/<g class="boiler-energy(?: energy-with-comparison)?">([\s\S]*?)<\/g>/g)];
		assert.equal(aRows.length, 2);
		for (const [iIndex, oRow] of aRows.entries())
		{
			const iY = iIndex ? 238 : 176;
			assert.match(oRow[1], new RegExp(`<rect class="energy-panel" x="74" y="${iY}" width="128" height="58"`));
			const aTexts = [...oRow[1].matchAll(/<text\b[^>]*\bx="([^\"]+)"[^>]*\by="([^\"]+)"[^>]*>/g)];
			assert.equal(aTexts.length, bCompare ? 3 : 2);
			assert.ok(aTexts.every(oText => Number(oText[1]) === 138 && Number(oText[2]) > iY && Number(oText[2]) < iY + 58));
			const sEntity = iIndex ? oConfig.entities.electricity_today : oConfig.entities.gas_today;
			assert.ok(sSvg.includes(`data-entity="${sEntity}"><title>`));
		}
	}
});

test('French electricity caption contains the accent bounds captured by the CI browser', () =>
{
	const { config: oConfig, hass: oHass } = createDemo();
	oConfig.show_energy_comparison = true;
	const sSvg = htWithLanguage('fr', () => renderTopology(oConfig, deriveProcessData(oConfig, oHass)));
	const aRows = [...sSvg.matchAll(/<g class="boiler-energy energy-with-comparison">([\s\S]*?)<\/g>/g)];
	const sRow = aRows.find(oRow => oRow[1].includes('Électricité aujourd’hui'))?.[1];
	assert.ok(sRow, 'the actual French electricity caption is rendered');
	const aPanel = sRow.match(/<rect class="energy-panel" x="[^"]+" y="([^"]+)" width="[^"]+" height="([^"]+)"/);
	const aCaption = sRow.match(/<text\b[^>]*\by="([^"]+)"[^>]*class="energy-caption muted"[^>]*>Électricité aujourd’hui<\/text>/);
	assert.ok(aPanel && aCaption, 'the caption and its own panel remain measurable');
	// Validate Beta #49 measured this 12px monospace caption at baseline 253:
	// top 239.51168823242188 and bottom 255.99739265441895. Preserve these real
	// glyph extents relative to the rendered baseline; this is not a browser run.
	const dBaseline = Number(aCaption[1]);
	const dGlyphTop = dBaseline - 13.488311767578125;
	const dGlyphBottom = dBaseline + 2.9973926544189453;
	const dPanelTop = Number(aPanel[1]);
	const dPanelBottom = dPanelTop + Number(aPanel[2]);
	assert.ok(dGlyphTop >= dPanelTop, `accent top ${dGlyphTop} must stay below panel top ${dPanelTop}`);
	assert.ok(dGlyphBottom <= dPanelBottom, `caption bottom ${dGlyphBottom} must stay above panel bottom ${dPanelBottom}`);
});

test('missing daily sensor bindings remove only their own readout without changing the boiler or flame placement', () =>
{
	for (const sMissing of ['gas_today', 'electricity_today'])
	{
		const { config: oConfig, hass: oHass } = createDemo();
		oConfig.entities[sMissing] = '';
		const sSvg = renderTopology(oConfig, deriveProcessData(oConfig, oHass));
		assert.equal((sSvg.match(/class="boiler-energy/g) || []).length, 1);
		assert.match(sSvg, /class="component-body" x="46" y="22" width="328" height="290"/);
		assert.match(sSvg, /class="boiler-combustion[^>]*transform="translate\(221 231\) scale\(1\.2 1\.3\)"/);
		assert.match(sSvg, /data-coil-bottom="214"/);
	}
});
