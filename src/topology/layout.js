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
	const iRoomWidth = Math.max(326, iMaxEmitters * 138 + 20);
	const iWidth = Math.max(1040, 3 * iRoomWidth + 116);
	const iSupplyX = 28;
	const iReturnX = iWidth - 28;
	let iY = 402;
	const aLayout = aCircuits.map((oCircuit, iCircuit) =>
	{
		const iCircuitTop = iY;
		const aRows = [];
		const bParameters = Boolean(oCircuit.room_target_entity || oCircuit.level_entity || oCircuit.slope_entity || Object.values(oCircuit.parameters || {}).some((oValue) => oValue.entity));
		iY += bParameters && iCircuit > 0 ? 210 : 40;
		for (let iStart = 0; iStart < oCircuit.rooms.length; iStart += 3)
		{
			const aRooms = oCircuit.rooms.slice(iStart, iStart + 3);
			const iRowTop = iY;
			const iSupplyY = iRowTop + 54;
			const iReturnY = iRowTop + 177;
			const aRoomLayouts = aRooms.map((oRoom, iColumn) =>
			{
				const iX = 58 + iColumn * (iRoomWidth + 8);
				const iCount = oRoom.emitters.length;
				const iEmitterWidth = Math.min(132, (iRoomWidth - 20) / Math.max(1, iCount));
				const iCenter = iX + iRoomWidth / 2;
				const aEmitters = oRoom.emitters.map((oEmitter, iEmitter) =>
				{
					const iEmitterCenter = iCenter + (iEmitter - (iCount - 1) / 2) * iEmitterWidth;
					return { index: iEmitter, x: iEmitterCenter, y: iRowTop + 121, width: iEmitterWidth };
				});
				return { index: iStart + iColumn, x: iX, y: iRowTop, width: iRoomWidth, height: 164, emitters: aEmitters };
			});
			aRows.push({ supplyY: iSupplyY, returnY: iReturnY, rooms: aRoomLayouts });
			iY = iReturnY + 25;
		}
		if (aRows.length === 0) iY += 52;
		const oLayout = { index: iCircuit, top: iCircuitTop, bottom: iY - 5, parameters: bParameters, rows: aRows };
		iY += 18;
		return oLayout;
	});
	return { width: iWidth, height: Math.max(422, iY), supplyX: iSupplyX, returnX: iReturnX, circuits: aLayout };
}
