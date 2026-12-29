import { groupStrands, strandCount } from './strands.js';
// A single heating surface needs less space than a double room. Reserve
// 132 units per surface so its symbol, inlet, outlet and valve never collide.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     minimumRoomWidth
// Date:         2026-12-29
// Return Value: number
// Comments:     Determine the minimum room width from its heating-surface layout.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function minimumRoomWidth(oRoom)
{
	return Math.max(200, 132 * oRoom.emitters.length + 20);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     minimumRowWidth
// Date:         2026-12-29
// Return Value: number
// Comments:     Sum minimum room widths and gaps for a strand row.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function minimumRowWidth(aRooms, iGap)
{
	return aRooms.reduce((iTotal, oRoom) => iTotal + minimumRoomWidth(oRoom), 0) + Math.max(0, aRooms.length - 1) * iGap;
}
// Preserve the familiar three-room geometry. Only pack rows that need
// extra space, sharing any remaining width without shrinking the symbols.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     roomWidths
// Date:         2026-12-29
// Return Value: Array
// Comments:     Allocate room widths within the available diagram area.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function roomWidths(aRooms, iAvailable, iGap, iLegacyWidth)
{
	const aMinimum = aRooms.map(minimumRoomWidth);
	if (aRooms.length <= 3 && aMinimum.every((iWidth) => iWidth <= iLegacyWidth))
	{
		return aMinimum.map(() => iLegacyWidth);
	}
	const iGaps = Math.max(0, aRooms.length - 1) * iGap;
	const iMinimum = aMinimum.reduce((iTotal, iWidth) => iTotal + iWidth, 0);
	const iTarget = aRooms.length > 3 ? iAvailable - iGaps : Math.min(iAvailable - iGaps, Math.max(iMinimum, aRooms.length * iLegacyWidth));
	const iExtra = Math.max(0, iTarget - iMinimum) / Math.max(1, aRooms.length);
	return aMinimum.map((iWidth) => iWidth + iExtra);
}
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
	const iCircuitInset = 54;
	const iRoomInset = 14;
	const iRoomGap = 8;
	const iLegacyRoomWidth = 326;
	const iMargins = 2 * (iCircuitInset + iRoomInset);
	const iBaseWidth = 3 * iLegacyRoomWidth + 2 * iRoomGap + iMargins;
	// Expand only if the actual heating surfaces and room labels require it.
	const iWidth = Math.max(iBaseWidth, ...aStrands.map((oStrand) => minimumRowWidth(oStrand.rooms, iRoomGap) + iMargins));
	const iCircuitWidth = iWidth - 2 * iCircuitInset;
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
			if (!aRooms.length)
			{
				continue;
			}
			const bManual = strandCount(oCircuit.strand_count) !== null;
			if (bManual)
			{
				iY += 27;
			}
			const iRowTop = iY;
			const iSupplyY = iRowTop + 73;
			const iReturnY = iRowTop + 223;
			const aWidths = roomWidths(aRooms, iCircuitWidth - 2 * iRoomInset, iRoomGap, iLegacyRoomWidth);
			let iNextX = iCircuitInset + iRoomInset;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = iNextX;
				const iRoomWidth = aWidths[iColumn];
				iNextX += iRoomWidth + iRoomGap;
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((iEmitterIndex, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitterIndex, x: iEmitterCenter, y: iRowTop + 143, width: iEmitterWidth };
				});
				return {
					index: oRoom.index, x: iX, y: iRowTop, width: iRoomWidth, height: 208, emitters: aEmitters
				};
			});
			aRows.push({
				number: oStrand.number, name: oStrand.name, labelY: bManual ? iRowTop - 9 : null, supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts
			});
			iY = iReturnY + 25;
		}
		if (aRows.length === 0)
		{
			iY += 52;
		}
		const oLayout = {
			index: iCircuit, x: iCircuitInset, width: iCircuitWidth, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows
		};
		iY += 18;
		return oLayout;
	});
	return {
		width: iWidth, height: Math.max(480, iY), mainReturnY: iMainReturnY, supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout
	};
}
