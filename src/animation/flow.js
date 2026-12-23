import { clamp } from '../core/helpers.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     flowDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual speed only, not a physical velocity calculation.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function flowDuration(dFlowLph)
{
	return clamp(2.7 - (Number.isFinite(dFlowLph) ? dFlowLph : 0) / 750, 0.45, 2.7);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     pumpDuration
// Date:         2026-12-23
// Return Value: number
// Comments:     Visual rotational speed; the pump is independently switched.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function pumpDuration(oModulation)
{
	return clamp(3.2 - (oModulation?.value ?? 25) * 0.026, 0.55, 3.2);
}
