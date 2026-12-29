// Standalone ZIP archive writer. Each member can use deflate-raw or stored compression.
const oXlsxEncoder = new TextEncoder();
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const aXlsxCrcTable = Uint32Array.from({ length: 256 }, (_, iIndex) =>
{
	for (let iBit = 0; iBit < 8; iBit++)
	{
		iIndex = iIndex & 1 ? 0xedb88320 ^ (iIndex >>> 1) : iIndex >>> 1;
	}
	return iIndex >>> 0;
});
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxCrc32
// Date:         2026-12-29
// Return Value: number
// Comments:     Compute the ZIP CRC-32 checksum for uncompressed member bytes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function xlsxCrc32(aBytes)
{
	let iCrc = 0xffffffff;
	for (let iIndex = 0; iIndex < aBytes.length; iIndex++)
	{
		iCrc = aXlsxCrcTable[(iCrc ^ aBytes[iIndex]) & 255] ^ (iCrc >>> 8);
	}
	return (iCrc ^ 0xffffffff) >>> 0;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     xlsxArchive
// Date:         2026-12-29
// Return Value: Promise<Blob>
// Comments:     Assemble ZIP headers and optional compressed member payloads into a workbook blob.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export async function xlsxArchive(aEntries, bCompress)
{
	let iOffset = 0, iCentralSize = 0;
	const aLocal = [], aCentral = [];
	for (const [sName, aParts] of aEntries)
	{
		const aFilename = oXlsxEncoder.encode(sName), aData = new Uint8Array(await new Blob(aParts).arrayBuffer());
		let aPayload = aData, iMethod = 0;
		if (bCompress && typeof CompressionStream !== 'undefined')
		{
			try
			{
				const aPacked = new Uint8Array(await new Response(new Blob([aData]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
				if (aPacked.length < aData.length)
				{
					aPayload = aPacked;
					iMethod = 8;
				}
			}
			catch
			{ /* Stored ZIP entry remains a valid offline fallback. */
			}
		}
		const iCrc = xlsxCrc32(aData), aHeader = new Uint8Array(30 + aFilename.length), oHeaderView = new DataView(aHeader.buffer), aDirectory = new Uint8Array(46 + aFilename.length), oDirectoryView = new DataView(aDirectory.buffer);
		oHeaderView.setUint32(0, 0x04034b50, true);
		oHeaderView.setUint16(4, 20, true);
		oHeaderView.setUint16(8, iMethod, true);
		oHeaderView.setUint16(12, 33, true);
		oHeaderView.setUint32(14, iCrc, true);
		oHeaderView.setUint32(18, aPayload.length, true);
		oHeaderView.setUint32(22, aData.length, true);
		oHeaderView.setUint16(26, aFilename.length, true);
		aHeader.set(aFilename, 30);
		oDirectoryView.setUint32(0, 0x02014b50, true);
		oDirectoryView.setUint16(4, 20, true);
		oDirectoryView.setUint16(6, 20, true);
		oDirectoryView.setUint16(10, iMethod, true);
		oDirectoryView.setUint16(14, 33, true);
		oDirectoryView.setUint32(16, iCrc, true);
		oDirectoryView.setUint32(20, aPayload.length, true);
		oDirectoryView.setUint32(24, aData.length, true);
		oDirectoryView.setUint16(28, aFilename.length, true);
		oDirectoryView.setUint32(42, iOffset, true);
		aDirectory.set(aFilename, 46);
		aLocal.push(aHeader, aPayload);
		aCentral.push(aDirectory);
		iOffset += aHeader.length + aPayload.length;
		iCentralSize += aDirectory.length;
	}
	const aEnd = new Uint8Array(22), oEndView = new DataView(aEnd.buffer);
	oEndView.setUint32(0, 0x06054b50, true);
	oEndView.setUint16(8, aEntries.length, true);
	oEndView.setUint16(10, aEntries.length, true);
	oEndView.setUint32(12, iCentralSize, true);
	oEndView.setUint32(16, iOffset, true);
	return new Blob([...aLocal, ...aCentral, aEnd], { type: XLSX_MIME });
}
