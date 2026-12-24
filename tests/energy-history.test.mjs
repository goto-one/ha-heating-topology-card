import test from 'node:test';
import assert from 'node:assert/strict';
import { energyDay, energyHistoryPath, parseEnergyHistory, compareEnergy, energyComparisonLabel, EnergyHistory } from '../src/process-data/energy-history.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { createDefaultConfig } from '../src/configuration/defaults.js';

const sGas = 'sensor.gas_today';
const sElectricity = 'sensor.electricity_today';
const sZone = 'Europe/Berlin';
const iNow = Date.parse('2026-12-24T11:37:00+01:00');
const oDay = energyDay(iNow, sZone);
const fnState = (sId, vState, sTime, sUnit = 'm³') => ({ entity_id: sId, state: String(vState), last_changed: sTime, attributes: { unit_of_measurement: sUnit } });
const fnRow = (vState, sTime, sUnit = 'm³') => fnState(sGas, vState, sTime, sUnit);
const fnYesterday = () => [[fnRow(9, '2026-12-22T23:59:59+01:00'), fnRow(0, '2026-12-23T00:00:00+01:00'), fnRow(3.5, '2026-12-23T11:30:00+01:00'), fnRow(6.7, '2026-12-23T16:00:00+01:00')], [fnState(sElectricity, 1, '2026-12-23T09:00:00+01:00', 'kWh')]];
const fnToday = (vValue = 4.2, sUnit = 'm³') => ({ value: vValue, unit: sUnit, entity: sGas });
const oCurrent = fnRow(4.2, '2026-12-24T11:36:00+01:00');
const fnFlush = () => new Promise(fnResolve => setImmediate(fnResolve));
const fnConfig = () => normalizeConfig({ entities: { gas_today: sGas, electricity_today: sElectricity } });

test('comparison enabled by default and explicitly switchable without changing existing entities', () =>
{
	assert.equal(createDefaultConfig().show_energy_comparison, true);
	assert.equal(fnConfig().entities.gas_today, sGas);
	assert.equal(normalizeConfig({ show_energy_comparison: false }).show_energy_comparison, false);
});
test('day bounds use HA timezone rather than browser timezone', () =>
{
	assert.equal(oDay.yesterday, Date.parse('2026-12-23T00:00:00+01:00'));
	assert.equal(oDay.today, Date.parse('2026-12-24T00:00:00+01:00'));
	assert.equal(oDay.cutoff, Date.parse('2026-12-23T11:37:00+01:00'));
	assert.equal(oDay.time, '11:37');
});
test('DST spring change preserves wall time, not a fixed 24-hour difference', () =>
{
	const iSpring = Date.parse('2026-03-29T11:37:00+02:00');
	const oSpring = energyDay(iSpring, sZone);
	assert.equal(oSpring.cutoff, Date.parse('2026-03-28T11:37:00+01:00'));
	assert.equal(iSpring - oSpring.cutoff, 23 * 3600000);
	assert.equal(energyDay(Date.parse('2026-03-30T02:30:00+02:00'), sZone).cutoff, null);
});
test('DST fall day is 25 hours; repeated reference hour uses earlier occurrence', () =>
{
	const oFall = energyDay(Date.parse('2026-10-26T02:30:00+01:00'), sZone);
	assert.equal(oFall.today - oFall.yesterday, 25 * 3600000);
	assert.equal(oFall.cutoff, Date.parse('2026-10-25T02:30:00+02:00'));
});
test('history path batches both sensors and requests only previous local day plus opening boundary', () =>
{
	const oUrl = new URL(energyHistoryPath([sGas, sElectricity], oDay), 'https://ha.invalid/api/');
	assert.equal(decodeURIComponent(oUrl.pathname.split('/').at(-1)), new Date(oDay.yesterday - 1000).toISOString());
	assert.equal(oUrl.searchParams.get('end_time'), new Date(oDay.today).toISOString());
	assert.equal(oUrl.searchParams.get('filter_entity_id'), `${sGas},${sElectricity}`);
});
test('history parsing discards carried-in prior day and values from today; keeps actual midnight reset', () =>
{
	const aRows = fnYesterday();
	aRows[0].push(fnRow(1, '2026-12-24T00:00:00+01:00'));
	const oHistory = parseEnergyHistory(aRows, [sGas, sElectricity], oDay);
	assert.deepEqual(oHistory.get(sGas).map(oRow => oRow.value), [0, 3.5, 6.7]);
	assert.equal(oHistory.get(sElectricity)[0].unit, 'kWh');
});
test('same-time comparison uses only latest recorded value at or before cutoff', () =>
{
	const oHistory = parseEnergyHistory(fnYesterday(), [sGas], oDay);
	const oResult = compareEnergy(fnToday(), oCurrent, oHistory.get(sGas), oDay);
	assert.equal(oResult.previous, 3.5);
	assert.equal(oResult.delta, .7);
	assert.equal(oResult.percent, 20);
	assert.equal(energyComparisonLabel(oResult).kind, 'more');
	assert.equal(energyComparisonLabel(oResult).text, '+0,7 m³ (+20 %)');
	assert.ok(energyComparisonLabel(oResult).title.includes('11:37 Uhr'));
	const oLess = compareEnergy(fnToday(2.8), oCurrent, oHistory.get(sGas), oDay);
	assert.equal(oLess.percent, -20);
	assert.equal(energyComparisonLabel(oLess).kind, 'less');
	assert.equal(energyComparisonLabel(compareEnergy(fnToday(3.5), oCurrent, oHistory.get(sGas), oDay)).kind, 'neutral');
});
test('zero yesterday retains absolute delta but percent is undefined', () =>
{
	const aHistory = [{ time: oDay.yesterday, value: 0, unit: 'm³' }];
	const oResult = compareEnergy(fnToday(1), oCurrent, aHistory, oDay);
	assert.equal(oResult.delta, 1);
	assert.equal(oResult.percent, null);
	assert.match(energyComparisonLabel(oResult).text, /— %/);
});
test('missing, future, unavailable, incompatible or stale data never invent comparison', () =>
{
	const aHistory = parseEnergyHistory(fnYesterday(), [sGas], oDay).get(sGas);
	assert.equal(compareEnergy(fnToday(), oCurrent, [], oDay), null);
	assert.equal(compareEnergy(fnToday(null), oCurrent, aHistory, oDay), null);
	assert.equal(compareEnergy(fnToday(-1), oCurrent, aHistory, oDay), null);
	assert.equal(compareEnergy(fnToday(4.2, 'kWh'), oCurrent, aHistory, oDay), null);
	assert.equal(compareEnergy(fnToday(), fnRow(4.2, '2026-12-23T23:59:00+01:00'), aHistory, oDay), null);
	assert.equal(compareEnergy(fnToday(), oCurrent, [{ time: oDay.cutoff + 1, value: 1, unit: 'm³' }], oDay), null);
	const aUnavailable = [...aHistory, { time: oDay.cutoff, value: null, unit: 'm³' }].sort((a,b) => a.time-b.time);
	assert.equal(compareEnergy(fnToday(), oCurrent, aUnavailable, oDay), null);
	assert.equal(energyComparisonLabel(null).text, 'Vortag: —');
});
test('history cache coalesces updates, batches both entities, and rolls over at midnight', async () =>
{
	let iClock = iNow, iCalls = 0, iChanges = 0;
	const oCache = new EnergyHistory(() => iChanges++, () => iClock);
	const oHass = { config: { time_zone: sZone }, callApi: (sMethod, sPath) => { iCalls++; assert.equal(sMethod, 'GET'); assert.match(sPath, /filter_entity_id=/); return Promise.resolve(fnYesterday()); } };
	assert.equal(oCache.update(fnConfig(), oHass, true).history, null);
	oCache.update(fnConfig(), oHass, true);
	await fnFlush();
	assert.equal(iCalls, 1);
	assert.equal(iChanges, 1);
	assert.equal(oCache.update(fnConfig(), oHass, true).history.get(sGas).length, 3);
	iClock += 120000;
	assert.equal(oCache.update(fnConfig(), oHass, true).day.time, '11:39');
	await fnFlush();
	assert.equal(iCalls, 1);
	iClock = Date.parse('2026-12-25T00:01:00+01:00');
	assert.equal(oCache.update(fnConfig(), oHass, true).history, null);
	await fnFlush();
	assert.equal(iCalls, 2);
});
test('errors retry no sooner than five minutes, and disabled mode does not request', async () =>
{
	let iClock = iNow, iCalls = 0;
	const oCache = new EnergyHistory(() => {}, () => iClock);
	const oHass = { config: { time_zone: sZone }, callApi: () => { iCalls++; throw new Error('Recorder unavailable'); } };
	oCache.update({ ...fnConfig(), show_energy_comparison: false }, oHass, true);
	oCache.update(fnConfig(), oHass, false);
	await fnFlush();
	assert.equal(iCalls, 0);
	oCache.update(fnConfig(), oHass, true);
	await fnFlush();
	assert.equal(oCache.update(fnConfig(), oHass, true).history, null);
	iClock += 299999;
	oCache.update(fnConfig(), oHass, true);
	await fnFlush();
	assert.equal(iCalls, 1);
	iClock += 1;
	oCache.update(fnConfig(), oHass, true);
	await fnFlush();
	assert.equal(iCalls, 2);
});
test('stale async response after configuration change/disconnect cannot populate new cache', async () =>
{
	let fnResolve, iChanges = 0;
	const oCache = new EnergyHistory(() => iChanges++, () => iNow);
	const oHass = { config: { time_zone: sZone }, callApi: () => new Promise(fnDone => { fnResolve = fnDone; }) };
	oCache.update(fnConfig(), oHass, true);
	await fnFlush();
	oCache.clear();
	fnResolve(fnYesterday());
	await fnFlush();
	assert.equal(iChanges, 0);
	assert.equal(oCache.update(fnConfig(), oHass, false), null);
});

// Synthetic test data: no private HA history is included in the repository.
test('electricity delta retains millikWh and tenths of a percent in both directions', () =>
{
	const aHistory = [{ time: oDay.cutoff, value: .60097, unit: 'kWh' }];
	const oLess = compareEnergy(fnToday(.59993, 'kWh'), oCurrent, aHistory, oDay);
	assert.equal(oLess.delta, -.001);
	assert.equal(oLess.percent, -.2);
	assert.equal(energyComparisonLabel(oLess).text, '−0,001 kWh (−0,2 %)');
	assert.equal(energyComparisonLabel(oLess).kind, 'less');
	const oMore = compareEnergy(fnToday(.60201, 'kWh'), oCurrent, aHistory, oDay);
	assert.equal(energyComparisonLabel(oMore).text, '+0,001 kWh (+0,2 %)');
	assert.equal(energyComparisonLabel(oMore).kind, 'more');
});
test('gas comparison keeps centi cubic metres and tenths of a percent', () =>
{
	const aHistory = [{ time: oDay.cutoff, value: 3.5, unit: 'm³' }];
	assert.equal(energyComparisonLabel(compareEnergy(fnToday(3.51), oCurrent, aHistory, oDay)).text, '+0,01 m³ (+0,3 %)');
	assert.equal(energyComparisonLabel(compareEnergy(fnToday(3.49), oCurrent, aHistory, oDay)).text, '−0,01 m³ (−0,3 %)');
});
test('zero display is neutral without negative zero and visible percentage retains direction', () =>
{
	const aHistory = [{ time: oDay.cutoff, value: 1, unit: 'kWh' }];
	const oZero = compareEnergy(fnToday(.9999, 'kWh'), oCurrent, aHistory, oDay);
	assert.equal(Object.is(oZero.delta, -0), false);
	assert.equal(Object.is(oZero.percent, -0), false);
	assert.equal(energyComparisonLabel(oZero).text, '0 kWh (0 %)');
	assert.equal(energyComparisonLabel(oZero).kind, 'neutral');
	const oRelative = compareEnergy(fnToday(.0998, 'kWh'), oCurrent, [{ time: oDay.cutoff, value: .1, unit: 'kWh' }], oDay);
	assert.equal(energyComparisonLabel(oRelative).text, '0 kWh (−0,2 %)');
	assert.equal(energyComparisonLabel(oRelative).kind, 'less');
});
