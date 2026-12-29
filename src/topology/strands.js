import { htTemplate } from '../localization/i18n.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     strandCount
// Date:         2026-12-23
// Return Value: number|null
// Comments:     null preserves legacy automatic groups of three rooms.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function strandCount(vCount)
{
	return ['number', 'string'].includes(typeof vCount) && ['1', '2', '3'].includes(String(vCount)) ? Number(vCount) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     strandNumber
// Date:         2026-12-29
// Return Value: number
// Comments:     Clamp a strand assignment to the valid configured range.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function strandNumber(vStrand, iCount = 3)
{
	if (!['1', '2', '3'].includes(String(vStrand)) || !['number', 'string'].includes(typeof vStrand))
	{
		return null;
	}
	const iStrand = Number(vStrand);
	return Number.isInteger(iStrand) && iStrand >= 1 && iStrand <= 3 ? Math.min(iStrand, iCount) : null;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     strandName
// Date:         2026-12-29
// Return Value: string
// Comments:     Return the configured strand name or its generated default.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function strandName(oCircuit, iNumber)
{
	const sName = Array.isArray(oCircuit.strand_names) ? oCircuit.strand_names[iNumber - 1] : '';
	return (typeof sName === 'string' ? sName.trim() : '') || htTemplate`Strang ${iNumber}`;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     groupStrands
// Date:         2026-12-23
// Return Value: array
// Comments:     Group room references and original emitter indices. A room can
//               span manifolds without duplicating entities or measurements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function groupStrands(oCircuit)
{
	const iCount = strandCount(oCircuit.strand_count);
	const aRooms = oCircuit.rooms || [];
	const aStrands = Array.from({ length: iCount ?? Math.ceil(aRooms.length / 3) }, (_, iIndex) => ({ number: iIndex + 1, name: strandName(oCircuit, iIndex + 1), rooms: [] }));
	aRooms.forEach((oRoom, iRoom) =>
	{
		const iDefault = iCount === null ? Math.floor(iRoom / 3) + 1 : Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iRoomStrand = iCount === null ? iDefault : strandNumber(oRoom.strand, iCount) ?? iDefault;
		const aGroups = new Map();
		oRoom.emitters.forEach((oEmitter, iEmitter) =>
		{
			const iStrand = iCount === null ? iRoomStrand : strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
			if (!aGroups.has(iStrand))
			{
				aGroups.set(iStrand, []);
			}
			aGroups.get(iStrand).push(iEmitter);
		});
		if (!aGroups.size)
		{
			aGroups.set(iRoomStrand, []);
		}
		for (const [iStrand, aEmitters] of aGroups)
		{
			aStrands[iStrand - 1].rooms.push({ index: iRoom, emitters: aEmitters });
		}
	});
	return aStrands;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     moveStrandItem
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Edit only a cloned circuit. Room moves carry all surfaces;
//               emitter moves change only the selected surface's manifold.
//               Stable order uses the existing room array and insertion target.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function moveStrandItem(oCircuit, oSource, iDestination, iBefore = null)
{
	const iCount = strandCount(oCircuit?.strand_count);
	if (!oCircuit || iCount === null || !Number.isInteger(iDestination) || iDestination < 1 || iDestination > iCount)
	{
		return false;
	}
	const iRoom = oSource?.room;
	if (!Number.isInteger(iRoom) || iRoom < 0 || iRoom >= oCircuit.rooms.length)
	{
		return false;
	}
	const oRoom = oCircuit.rooms[iRoom];
	if (oSource.kind === 'emitter')
	{
		const iEmitter = oSource.emitter;
		if (!Number.isInteger(iEmitter) || iEmitter < 0 || iEmitter >= oRoom.emitters.length)
		{
			return false;
		}
		const oEmitter = oRoom.emitters[iEmitter];
		const iRoomStrand = strandNumber(oRoom.strand, iCount) ?? Math.min(iCount, Math.floor(iRoom / 3) + 1);
		const iCurrent = strandNumber(oEmitter.strand, iCount) ?? iRoomStrand;
		if (iCurrent === iDestination)
		{
			return false;
		}
		oEmitter.strand = iDestination === iRoomStrand ? null : iDestination;
		return true;
	}
	if (oSource.kind !== 'room')
	{
		return false;
	}
	if (iBefore !== null && (!Number.isInteger(iBefore) || iBefore < 0 || iBefore >= oCircuit.rooms.length))
	{
		return false;
	}
	// Assign all formerly implicit positions before changing array order.
	oCircuit.rooms.forEach((oEntry, iIndex) =>
	{
		oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1);
	});
	const bSplit = oRoom.emitters.some((oEmitter) => strandNumber(oEmitter.strand, iCount) !== null && strandNumber(oEmitter.strand, iCount) !== oRoom.strand);
	if (iBefore === iRoom && oRoom.strand === iDestination && !bSplit)
	{
		return false;
	}
	oRoom.strand = iDestination;
	for (const oEmitter of oRoom.emitters)
	{
		oEmitter.strand = null;
	}
	if (iBefore === iRoom)
	{
		return true;
	}
	const oBefore = iBefore === null ? null : oCircuit.rooms[iBefore];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oBefore === null ? oCircuit.rooms.length : oCircuit.rooms.indexOf(oBefore);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     reorderStrandRoom
// Date:         2026-12-23
// Return Value: boolean
// Comments:     Move a room one position in its strand without changing any
//               emitter assignments (also safe for rooms split across strands).
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function reorderStrandRoom(oCircuit, iStrand, iRoom, iDirection)
{
	if (!oCircuit || strandCount(oCircuit.strand_count) === null || ![-1, 1].includes(iDirection))
	{
		return false;
	}
	const aGroups = groupStrands(oCircuit).find((oStrand) => oStrand.number === iStrand)?.rooms;
	const iPosition = aGroups?.findIndex((oGroup) => oGroup.index === iRoom) ?? -1;
	if (iPosition < 0 || !aGroups[iPosition + iDirection])
	{
		return false;
	}
	const iOther = aGroups[iPosition + iDirection].index;
	const iCount = strandCount(oCircuit.strand_count);
	oCircuit.rooms.forEach((oEntry, iIndex) =>
	{
		oEntry.strand = strandNumber(oEntry.strand, iCount) ?? Math.min(iCount, Math.floor(iIndex / 3) + 1);
	});
	const oRoom = oCircuit.rooms[iRoom];
	const oOther = oCircuit.rooms[iOther];
	oCircuit.rooms.splice(iRoom, 1);
	const iInsert = oCircuit.rooms.indexOf(oOther) + (iDirection > 0 ? 1 : 0);
	oCircuit.rooms.splice(iInsert, 0, oRoom);
	return true;
}
