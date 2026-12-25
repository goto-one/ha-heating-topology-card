import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultConfig, createRoom } from '../src/configuration/defaults.js';
import { normalizeConfig } from '../src/configuration/normalize.js';
import { groupStrands, moveStrandItem, reorderStrandRoom } from '../src/topology/strands.js';
import { buildLayout } from '../src/topology/layout.js';
import { deriveProcessData } from '../src/process-data/model.js';
import { renderTopology } from '../src/topology/render.js';

const fnManual = (iCount = 3) => {
	const oConfig = createDefaultConfig();
	oConfig.circuits[0].strand_count = iCount;
	oConfig.circuits[0].rooms.forEach((oRoom, iRoom) => {
		oRoom.emitters.forEach((oEmitter, iEmitter) => { oEmitter.entity = `climate.r${iRoom}_e${iEmitter}`; });
	});
	return normalizeConfig(oConfig);
};
const fnIndices = (oCircuit) => groupStrands(oCircuit).map(oStrand => oStrand.rooms.map(oRoom => oRoom.index));
const fnSurfaceKeys = (oCircuit) => oCircuit.rooms.flatMap(oRoom => oRoom.emitters.map(oEmitter => oEmitter.entity)).sort();

test('legacy automatic layout and order unchanged', () => {
	const oConfig = normalizeConfig(createDefaultConfig());
	assert.equal(oConfig.circuits[0].strand_count, 'auto');
	assert.deepEqual(fnIndices(oConfig.circuits[0]), [[0, 1, 2], [3, 4, 5]]);
	assert.equal(buildLayout(oConfig.circuits).circuits[0].rows.length, 2);
});
test('three manual strands retain legacy room order and hide empty third lane', () => {
	const oConfig = fnManual();
	assert.deepEqual(fnIndices(oConfig.circuits[0]), [[0, 1, 2], [3, 4, 5], []]);
	assert.deepEqual(buildLayout(oConfig.circuits).circuits[0].rows.map(oRow => oRow.number), [1, 2]);
});
test('move complete room across strands without losing entities', () => {
	const oConfig = fnManual();
	const oCircuit = oConfig.circuits[0];
	const aBefore = fnSurfaceKeys(oCircuit);
	const oRoom = oCircuit.rooms[0];
	assert.ok(moveStrandItem(oCircuit, { kind: 'room', room: 0 }, 3));
	assert.equal(oCircuit.rooms.at(-1), oRoom);
	assert.equal(oRoom.strand, 3);
	assert.equal(oRoom.emitters.length, 2);
	assert.deepEqual(fnSurfaceKeys(oCircuit), aBefore);
	assert.deepEqual(fnIndices(oCircuit), [[0, 1], [2, 3, 4], [5]]);
	assert.equal(buildLayout(oConfig.circuits).circuits[0].rows.length, 3);
});
test('separate surface can share room data across two strands, never duplicate surface', () => {
	const oConfig = fnManual();
	const oCircuit = oConfig.circuits[0];
	assert.ok(moveStrandItem(oCircuit, { kind: 'emitter', room: 0, emitter: 1 }, 3));
	assert.deepEqual(groupStrands(oCircuit)[0].rooms[0].emitters, [0]);
	assert.deepEqual(groupStrands(oCircuit)[2].rooms[0].emitters, [1]);
	const oHass = { states: { 'climate.r0_e0': { state: 'heat', attributes: { current_temperature: 19, temperature: 21, hvac_action: 'heating' } } } };
	const oData = deriveProcessData(oConfig, oHass);
	assert.equal(oData.circuits[0].rooms[0].actual.value, 19);
	const oLayout = buildLayout(oData.circuits);
	assert.equal(oLayout.circuits[0].rows.flatMap(oRow => oRow.rooms.flatMap(oRoom => oRoom.emitters)).length, 8);
	const sSvg = renderTopology(oConfig, oData);
	assert.equal((sSvg.match(/class="room-heading"[^>]*>Wohnzimmer<\/text>/g) || []).length, 2);
	assert.equal((sSvg.match(/class="emitter-branch"/g) || []).length, 8);
	assert.ok(moveStrandItem(oCircuit, { kind: 'room', room: 0 }, 2));
	assert.ok(oCircuit.rooms.at(-1).emitters.every(oEmitter => oEmitter.strand === null));
});
test('move before existing room and preserve other room order', () => {
	const oCircuit = fnManual().circuits[0];
	const aNames = oCircuit.rooms.map(oRoom => oRoom.name);
	assert.ok(moveStrandItem(oCircuit, { kind: 'room', room: 2 }, 1, 0));
	assert.deepEqual(groupStrands(oCircuit)[0].rooms.map(oGroup => oCircuit.rooms[oGroup.index].name), [aNames[2], aNames[0], aNames[1]]);
	assert.ok(reorderStrandRoom(oCircuit, 1, 0, 1));
	assert.deepEqual(groupStrands(oCircuit)[0].rooms.map(oGroup => oCircuit.rooms[oGroup.index].name), [aNames[0], aNames[2], aNames[1]]);
});
test('reduce count without dropping rooms or surface assignments', () => {
	const oConfig = fnManual();
	const oCircuit = oConfig.circuits[0];
	moveStrandItem(oCircuit, { kind: 'room', room: 0 }, 3);
	moveStrandItem(oCircuit, { kind: 'emitter', room: 0, emitter: 0 }, 3);
	const aBefore = fnSurfaceKeys(oCircuit);
	oCircuit.strand_count = '2';
	const oNext = normalizeConfig(oConfig).circuits[0];
	assert.equal(oNext.rooms.length, 6);
	assert.deepEqual(fnSurfaceKeys(oNext), aBefore);
	assert.ok(oNext.rooms.every(oRoom => oRoom.strand <= 2 && oRoom.emitters.every(oEmitter => oEmitter.strand === null || oEmitter.strand <= 2)));
});
test('wide manual strand grows geometry instead of overlapping or discarding rooms', () => {
	const oConfig = fnManual(1);
	const oLayout = buildLayout(oConfig.circuits);
	const oCircuit = oLayout.circuits[0];
	assert.equal(oCircuit.rows[0].rooms.length, 6);
	assert.ok(oLayout.width > 1130);
	for (const oRoom of oCircuit.rows[0].rooms) {
		assert.ok(oRoom.x >= oCircuit.x + 14 && oRoom.x + oRoom.width <= oCircuit.x + oCircuit.width - 14 + 1e-8);
	}
});
test('invalid assignments fall back safely and invalid operations have no effect', () => {
	const oConfig = fnManual();
	const oCircuit = oConfig.circuits[0];
	oCircuit.rooms[0].strand = true;
	oCircuit.rooms[0].emitters[0].strand = [2];
	const oNext = normalizeConfig(oConfig).circuits[0];
	assert.equal(oNext.rooms[0].strand, 1);
	assert.equal(oNext.rooms[0].emitters[0].strand, null);
	const sBefore = JSON.stringify(oNext);
	assert.equal(moveStrandItem(oNext, { kind: 'room', room: 100 }, 2), false);
	assert.equal(moveStrandItem(oNext, { kind: 'emitter', room: 0, emitter: -1 }, 2), false);
	assert.equal(moveStrandItem(oNext, { kind: 'room', room: 0 }, 4), false);
	assert.equal(JSON.stringify(oNext), sBefore);
});
test('additional automatic rooms and empty rooms retained', () => {
	const oConfig = createDefaultConfig();
	for (let i=0; i<5; i++) oConfig.circuits[0].rooms.push(createRoom(`extra ${i}`));
	oConfig.circuits[0].rooms[0].emitters = [];
	assert.equal(buildLayout(normalizeConfig(oConfig).circuits).circuits[0].rows.length, 4);
	assert.deepEqual(groupStrands(oConfig.circuits[0])[0].rooms[0].emitters, []);
});

test('four rooms with two dual and two single surfaces fit the original diagram width', () => {
	const oConfig = fnManual(2);
	const oCircuit = oConfig.circuits[0];
	const oBefore = buildLayout(oConfig.circuits);
	const oRoom = createRoom('Flur');
	oRoom.strand = 1;
	oCircuit.rooms.push(oRoom);
	const oAfter = buildLayout(oConfig.circuits);
	const aRooms = oAfter.circuits[0].rows[0].rooms;
	assert.equal(aRooms.length, 4);
	assert.equal(oAfter.width, oBefore.width);
	assert.equal(oAfter.height, oBefore.height);
	assert.deepEqual(oAfter.circuits[0].rows[1], oBefore.circuits[0].rows[1]);
	assert.ok(aRooms[0].width > aRooms[2].width && aRooms[1].width > aRooms[3].width);
	assert.ok(aRooms.every(oEntry => oEntry.emitters.every(oEmitter => oEmitter.x - 60 >= oEntry.x && oEmitter.x + 60 <= oEntry.x + oEntry.width)));
	for (let i=1;i<aRooms.length;i++) assert.ok(aRooms[i].x - (aRooms[i-1].x+aRooms[i-1].width) >= 7.99);
	assert.ok(aRooms.at(-1).x+aRooms.at(-1).width <= oAfter.width-68+1e-8);
	const oData = deriveProcessData(oConfig, { states: {} });
	const sSvg = renderTopology(oConfig, oData);
	assert.equal((sSvg.match(/class="room-body"/g)||[]).length, 7);
	assert.equal((sSvg.match(/class="emitter-branch"/g)||[]).length, 9);
	assert.ok(sSvg.includes('data-emitter-state="unmonitored"'));
});
test('five single-surface rooms stay compact and large surface groups expand only as needed', () => {
	const aRooms = Array.from({length:5}, (_,i)=>({...createRoom(`Raum ${i+1}`),strand:1}));
	const oCircuit = { strand_count:1, rooms:aRooms };
	const oLayout = buildLayout([oCircuit]);
	assert.equal(oLayout.width,1168); // five 200-unit cells, four gaps, margins
	assert.ok(oLayout.width*.65+24<800);
	const oLarge = createRoom('Mehrere Heizflächen');
	for (let i=0;i<5;i++) oLarge.emitters.push({...oLarge.emitters[0]});
	oLarge.strand=1;
	aRooms.push(oLarge);
	const oWide = buildLayout([oCircuit]);
	assert.ok(oWide.width>oLayout.width);
	const aWideRooms = oWide.circuits[0].rows[0].rooms;
	assert.equal(aWideRooms.at(-1).emitters.length,6);
	assert.ok(aWideRooms.at(-1).emitters.every(e=>e.x-60>=aWideRooms.at(-1).x && e.x+60<=aWideRooms.at(-1).x+aWideRooms.at(-1).width));
});
