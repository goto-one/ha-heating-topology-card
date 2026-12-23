import { groupStrands, strandCount } from './strands.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     buildLayout
// Date:         2026-12-23
// Return Value: object
// Comments:     Arrange configured manifolds; retain automatic legacy rows.
//               All positions depend on the configuration, not entity states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function buildLayout(aCircuits)
{
	const aGroups = aCircuits.map(groupStrands);
	const aStrands = aGroups.flat();
	const iMaxEmitters = Math.max(2, ...aStrands.flatMap((oStrand) => oStrand.rooms.map((oRoom) => oRoom.emitters.length)));
	const iColumnCount = Math.max(3, ...aStrands.map((oStrand) => oStrand.rooms.length));
	const iCircuitInset = 54;
	const iRoomInset = 14;
	const iRoomGap = 8;
	const iMinimumRoomWidth = Math.max(326, iMaxEmitters * 138 + 20);
	// Include both inter-room gaps and both margins in the SVG width.
	const iWidth = Math.max(1040, iColumnCount * iMinimumRoomWidth + (iColumnCount - 1) * iRoomGap + 2 * (iCircuitInset + iRoomInset));
	const iCircuitWidth = iWidth - 2 * iCircuitInset;
	const iRoomWidth = (iCircuitWidth - 2 * iRoomInset - (iColumnCount - 1) * iRoomGap) / iColumnCount;
	// Keep both collectors outside the circuit frame and clear of the SVG edge.
	const iCollectorInset = 34;
	const iSupplyX = iCollectorInset;
	const iReturnX = iWidth - iCollectorInset;
	// Compact return instrument sits above the common return. Only the
	// clearance to the first circuit frame remains below that pipe.
	const iMainReturnY = 400;
	let iY = iMainReturnY + 22;
	const aLayout = aCircuits.map((oCircuit, iCircuit) =>
	{
		const iCircuitTop = iY;
		const aRows = [];
		const bParameters = Boolean(oCircuit.room_target_entity || oCircuit.level_entity || oCircuit.slope_entity || Object.values(oCircuit.parameters || {}).some((oValue) => oValue.entity));
		iY += bParameters && iCircuit > 0 ? 242 : 46;
		for (const oStrand of aGroups[iCircuit])
		{
			const aRooms = oStrand.rooms;
			if (!aRooms.length) continue;
			const bManual = strandCount(oCircuit.strand_count) !== null;
			if (bManual) iY += 27;
			const iRowTop = iY;
			const iSupplyY = iRowTop + 73;
			const iReturnY = iRowTop + 223;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = iCircuitInset + iRoomInset + iColumn * (iRoomWidth + iRoomGap);
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((iEmitterIndex, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitterIndex, x: iEmitterCenter, y: iRowTop + 143, width: iEmitterWidth };
				});
				return { index: oRoom.index, x: iX, y: iRowTop, width: iRoomWidth, height: 208, emitters: aEmitters };
			});
			aRows.push({ number: oStrand.number, name: oStrand.name, labelY: bManual ? iRowTop - 9 : null, supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts });
			iY = iReturnY + 25;
		}
		if (aRows.length === 0) iY += 52;
		const oLayout = { index: iCircuit, x: iCircuitInset, width: iCircuitWidth, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows };
		iY += 18;
		return oLayout;
	});
	return { width: iWidth, height: Math.max(480, iY), mainReturnY: iMainReturnY, supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout };
}
