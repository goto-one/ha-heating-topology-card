//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     buildLayout
// Date:         2026-12-23
// Return Value: object
// Comments:     Arrange parallel room branches in rows of up to three rooms.
//               All positions depend on the configuration, not entity states.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function buildLayout(aCircuits)
{
	const iMaxEmitters = Math.max(2, ...aCircuits.flatMap((oCircuit) => oCircuit.rooms.map((oRoom) => oRoom.emitters.length)));
	const iColumnCount = 3;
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
	let iY = 402;
	const aLayout = aCircuits.map((oCircuit, iCircuit) =>
	{
		const iCircuitTop = iY;
		const aRows = [];
		const bParameters = Boolean(oCircuit.room_target_entity || oCircuit.level_entity || oCircuit.slope_entity || Object.values(oCircuit.parameters || {}).some((oValue) => oValue.entity));
		iY += bParameters && iCircuit > 0 ? 210 : 40;
		for (let iStart = 0; iStart < oCircuit.rooms.length; iStart += iColumnCount)
		{
			const aRooms = oCircuit.rooms.slice(iStart, iStart + iColumnCount);
			const iRowTop = iY;
			const iSupplyY = iRowTop + 62;
			const iReturnY = iRowTop + 197;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = iCircuitInset + iRoomInset + iColumn * (iRoomWidth + iRoomGap);
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((oEmitter, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitter, x: iEmitterCenter, y: iRowTop + 136, width: iEmitterWidth };
				});
				return { index: iStart + iColumn, x: iX, y: iRowTop, width: iRoomWidth, height: 184, emitters: aEmitters };
			});
			aRows.push({ supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts });
			iY = iReturnY + 25;
		}
		if (aRows.length === 0) iY += 52;
		const oLayout = { index: iCircuit, x: iCircuitInset, width: iCircuitWidth, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows };
		iY += 18;
		return oLayout;
	});
	return { width: iWidth, height: Math.max(422, iY), supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout };
}
