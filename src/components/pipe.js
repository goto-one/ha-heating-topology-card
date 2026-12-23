import { flowDuration } from '../animation/flow.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipe
// Date:         2026-12-23
// Return Value: string
// Comments:     Draw directional pipes. Animation requires measured flow.
//               Branch motion is schematic at fixed speed when enabled.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function pipe(sPath, sType, bActive = false, dFlow = null, bAnimate = false, bBridge = false, bSchematic = false, bBranch = false)
{
	const sClass = `pipe ${sType}${bActive ? ' conducting' : ''}`;
	return `<g>${bBridge ? `<path class="pipe-bridge" d="${sPath}"/>` : ''}<path class="pipe-rim ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/><path class="${sClass}" d="${sPath}"/><path class="pipe-shine ${sType}${bActive ? ' conducting' : ''}" d="${sPath}"/>${bActive && bAnimate && (bBranch || Number.isFinite(dFlow)) ? `<path class="flow-motion${bSchematic ? ' schematic' : ''}${bBranch ? ' branch-motion' : ''}" d="${sPath}" style="--flow-duration:${bBranch ? '2.20' : flowDuration(dFlow).toFixed(2)}s"/>` : ''}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     junction
// Date:         2026-12-23
// Return Value: string
// Comments:     A filled junction explicitly indicates a hydraulic connection.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function junction(iX, iY, sType, bActive = false)
{
	return `<circle cx="${iX}" cy="${iY}" r="5" class="junction ${sType}${bActive ? ' conducting' : ''}"/>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pipeCrossingMask
// Date:         2026-12-23
// Return Value: string
// Comments:     Leave a transparent clearance on the underpassing pipe.
//               The continuous overpassing return has no junction here.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function pipeCrossingMask(iX, iY, iWidth, iHeight)
{
	return `<defs><mask id="ht-heating-supply-crossing" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${iWidth}" height="${iHeight}" style="mask-type:luminance"><rect width="${iWidth}" height="${iHeight}" fill="white"/><rect class="pipe-crossing-cutout" x="${iX - 6.5}" y="${iY - 12}" width="13" height="24" fill="black"/></mask></defs>`;
}
