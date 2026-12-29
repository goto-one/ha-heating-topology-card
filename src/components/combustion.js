import { normalizeFuelType } from '../configuration/fuel.js';

// Every fuel keeps five flame layers and a fixed base. Only the configured
// fuel changes their shape; sensor updates never resize the combustion zone.
const COMBUSTION_FLAME_CLASSES = Object.freeze(['flame-outer', 'flame-tongue flame-left', 'flame-tongue flame-right', 'flame-middle', 'flame-inner']);
const COMBUSTION_FLAME_PATHS = Object.freeze({
	gas: [
		'M24 35 C13 33 14 25 19 19 C22 15 24 11 23 7 C31 15 34 22 30 27 C36 25 36 21 35 18 C43 28 36 35 28 35Z M50 35 C38 35 37 25 43 17 C47 11 50 7 49 2 C59 12 61 20 56 27 C62 24 63 20 62 16 C71 28 61 35 54 35Z M78 35 C66 34 65 26 71 20 C74 16 76 12 75 8 C83 15 86 23 82 28 C88 25 88 22 87 19 C95 29 87 35 81 35Z',
		'M25 35 C18 34 18 28 22 23 C25 19 26 16 25 13 C32 21 33 28 29 31 C33 29 35 28 36 26 C36 33 31 35 25 35Z',
		'M78 35 C71 34 69 29 73 24 C76 20 78 17 77 13 C84 21 85 28 81 31 C85 29 88 27 89 25 C89 32 84 35 78 35Z',
		'M51 35 C43 35 42 29 46 23 C50 17 52 13 51 9 C58 18 58 26 55 30 C59 28 61 25 61 22 C66 30 59 35 51 35Z',
		'M25 35 C21 34 22 30 26 26 C26 29 30 31 29 34Z M50 35 C46 33 48 28 52 23 C51 28 56 31 55 34Z M77 35 C73 33 76 29 79 26 C79 30 83 32 81 35Z',
	],
	oil: [
		'M27 35 C34 30 36 24 45 19 C50 16 52 12 51 8 C61 12 65 21 73 22 C79 23 84 20 88 17 C87 25 81 29 76 31 C84 33 89 31 94 28 C88 39 68 41 53 38 C41 36 33 38 27 35Z',
		'M29 35 C37 30 43 26 46 21 C48 18 48 15 47 13 C57 20 56 29 49 33 C45 37 36 38 29 35Z',
		'M45 36 C54 29 66 29 73 24 C76 22 77 20 77 18 C84 25 76 33 68 34 C74 35 81 33 84 31 C77 38 60 40 45 36Z',
		'M29 35 C39 33 43 26 50 23 C55 21 57 17 56 15 C65 23 62 30 54 33 C61 32 66 28 68 25 C70 34 56 38 44 37Z',
		'M28 35 C35 31 42 32 48 27 C49 31 46 34 42 35 C48 34 52 32 55 31 C52 37 38 38 28 35Z',
	],
	pellets: [
		'M48 37 C32 37 25 31 29 22 C31 17 36 14 35 9 C42 13 45 19 43 24 C49 20 51 11 49 3 C60 11 62 20 58 25 C65 21 69 17 68 12 C79 21 82 30 73 35 C66 39 55 38 48 37Z',
		'M44 37 C32 35 32 29 36 23 C39 19 39 17 38 14 C46 20 49 28 45 32 C49 30 51 27 51 23 C58 31 52 37 44 37Z',
		'M58 37 C52 33 57 27 62 23 C66 19 67 17 66 15 C75 21 78 29 71 33 C75 32 77 29 78 26 C81 34 68 39 58 37Z',
		'M51 37 C42 35 44 29 49 24 C54 19 56 14 54 9 C63 18 61 27 57 30 C61 29 65 26 65 23 C72 32 61 39 51 37Z',
		'M51 37 C46 34 48 30 52 27 C55 24 55 22 55 20 C60 27 56 30 61 32 C62 36 57 38 51 37Z',
	],
	wood: [
		'M47 38 C32 39 21 32 26 23 C28 18 32 16 31 11 C39 15 42 20 40 26 C47 22 53 13 50 2 C61 11 65 20 60 26 C69 23 74 17 73 11 C84 21 85 31 76 36 C68 40 54 39 47 38Z',
		'M42 37 C30 35 28 29 33 23 C36 20 36 18 35 16 C44 22 48 28 43 32 C48 30 50 26 50 22 C58 32 51 38 42 37Z',
		'M61 38 C54 34 58 27 65 23 C69 20 71 17 70 14 C81 23 79 30 72 33 C78 31 80 28 81 25 C84 34 73 40 61 38Z',
		'M52 38 C43 35 45 29 50 23 C55 17 57 13 55 8 C65 18 63 26 58 30 C64 28 67 24 66 20 C75 31 65 40 52 38Z',
		'M52 38 C47 35 49 31 53 27 C56 24 57 21 56 19 C63 26 59 30 62 33 C63 37 57 40 52 38Z',
	],
	other: [
		'M51 37 C36 37 28 30 32 22 C35 17 39 14 38 9 C45 13 47 19 45 24 C52 20 54 11 52 3 C62 12 65 20 61 26 C67 24 70 20 69 15 C79 24 78 32 68 36 C62 39 57 38 51 37Z',
		'M47 37 C37 36 33 29 39 23 C42 20 43 17 42 14 C50 20 52 29 47 32 C52 29 54 27 54 23 C60 31 56 38 47 37Z',
		'M57 37 C51 33 55 28 61 24 C65 21 66 19 65 16 C73 23 75 29 68 33 C73 31 75 28 75 25 C79 34 67 40 57 37Z',
		'M52 37 C45 35 44 30 49 24 C54 19 57 14 55 9 C62 17 62 25 58 29 C63 27 65 24 65 21 C71 31 62 39 52 37Z',
		'M51 37 C47 34 49 30 53 27 C56 24 56 22 56 20 C61 26 58 30 61 33 C61 37 56 39 51 37Z',
	],
});

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     combustionFlame
// Date:         2026-12-29
// Return Value: string
// Comments:     Keep the existing five animation hooks and stable group
//               geometry. Only a confirmed active burner reveals the flame.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function combustionFlame(sFuelType, bActive)
{
	const aPaths = COMBUSTION_FLAME_PATHS[sFuelType];
	return `<g class="flame ${bActive ? 'burning' : ''}" transform="translate(0 0)" visibility="${bActive ? 'visible' : 'hidden'}">${aPaths.map((sPath, iIndex) => `<path class="${COMBUSTION_FLAME_CLASSES[iIndex]}" d="${sPath}"/>`).join('')}</g>`;
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     combustionHardware
// Date:         2026-12-29
// Return Value: string
// Comments:     Draw static fuel symbols and burner hardware. Solid-fuel beds
//               indicate the configured type, never a measured fuel quantity.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function combustionHardware(sFuelType, bActive)
{
	const sEmberVisibility = bActive ? 'visible' : 'hidden';
	switch (sFuelType)
	{
		case 'gas': return `<g class="combustion-gas-burner">
			<path class="combustion-metal" d="M14 36 H88 Q91 36 91 39 V43 Q91 46 88 46 H14 Q11 46 11 43 V39 Q11 36 14 36Z"/>
			<path class="combustion-metal-edge" fill="none" d="M14 39 H88 M19 46 V48 M83 46 V48"/>
			<path class="combustion-port" d="M22 35 H29 V38 H22Z M48 35 H55 V38 H48Z M75 35 H82 V38 H75Z"/>
		</g>`;
		case 'oil': return `<g class="combustion-oil-nozzle">
			<path class="combustion-metal" d="M8 29 H21 V42 H8 Q6 42 6 40 V31 Q6 29 8 29Z M21 31 H27 L33 35 L27 39 H21Z"/>
			<path class="combustion-metal-edge" fill="none" d="M10 32 H17 M10 36 H17 M10 39 H17 M21 31 V39 M8 44 H26"/>
			<path class="combustion-port" d="M29 33 L33 35 L29 37Z"/>
		</g>`;
		case 'pellets': return `<g class="combustion-pellet-bed">
			<path class="combustion-metal" d="M13 35 H89 L84 47 H18Z"/>
			<path class="combustion-ember" visibility="${sEmberVisibility}" d="M21 36 Q49 30 81 36 L78 41 H24Z"/>
			<path class="combustion-fuel" d="M24 32 L36 35 Q39 36 38 39 Q37 41 34 40 L22 37 Q19 36 20 33 Q21 31 24 32Z M43 32 L56 30 Q59 30 59 33 Q60 36 57 36 L44 38 Q41 38 40 35 Q40 33 43 32Z M66 33 L79 36 Q82 37 81 40 Q80 42 77 41 L64 38 Q61 37 62 34 Q63 32 66 33Z M33 37 L46 39 Q49 40 48 43 Q47 45 44 44 L31 42 Q28 41 29 38 Q30 36 33 37Z M55 38 L69 37 Q72 37 72 40 Q72 43 69 43 L55 44 Q52 44 52 41 Q52 38 55 38Z"/>
			<path class="combustion-fuel-cut" d="M22 32 Q25 32 25 35 Q24 38 22 37 Q19 36 20 33Z M43 32 Q46 32 46 35 Q46 38 44 38 Q40 38 40 35 Q40 33 43 32Z M65 33 Q68 33 67 36 Q66 39 64 38 Q61 37 62 34Z M32 37 Q35 38 34 40 Q34 43 31 42 Q28 41 29 38Z M55 38 Q58 38 58 41 Q58 44 55 44 Q52 44 52 41 Q52 38 55 38Z"/>
			<path class="combustion-metal-edge" fill="none" d="M14 36 L19 46 H83 L88 36 M24 46 V48 M78 46 V48"/>
		</g>`;
		case 'wood': return `<g class="combustion-log-bed">
			<path class="combustion-metal" d="M13 44 H89 V47 H13Z"/>
			<path class="combustion-ember" visibility="${sEmberVisibility}" d="M20 40 Q48 35 82 40 L79 44 H23Z"/>
			<path class="combustion-fuel" d="M27 35 L74 29 Q80 29 81 34 Q82 39 76 40 L30 46 Q24 47 23 42 Q22 37 27 35Z M26 31 L74 39 Q80 40 79 44 Q78 48 72 47 L24 40 Q19 39 20 35 Q21 30 26 31Z"/>
			<path class="combustion-fuel-cut" d="M76 30 C82 30 83 38 77 39 C71 40 70 31 76 30Z M25 32 C31 32 32 39 26 40 C19 40 18 32 25 32Z"/>
			<path class="combustion-fuel-grain" fill="none" d="M33 36 L60 32 M36 40 L61 36 M34 35 L67 41 M39 39 L62 43 M25 34 C28 34 28 38 25 38 C22 38 22 34 25 34Z M76 32 C79 32 80 36 77 37 C74 38 73 33 76 32Z"/>
			<path class="combustion-metal-edge" fill="none" d="M14 47 H88 M21 47 V49 M81 47 V49"/>
		</g>`;
		default: return `<g class="combustion-neutral-burner">
			<path class="combustion-metal" d="M22 36 H80 L76 45 H26Z M19 45 H83 V48 H19Z"/>
			<path class="combustion-metal-edge" fill="none" d="M26 39 H76 M32 45 V48 M70 45 V48"/>
			<path class="combustion-port" d="M33 35 H39 V38 H33Z M48 35 H54 V38 H48Z M63 35 H69 V38 H63Z"/>
		</g>`;
	}
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     boilerCombustion
// Date:         2026-12-29
// Return Value: string
// Comments:     Enlarge fuel-specific combustion below the primary exchanger.
//               Burner activity is independent of permission, flow and power.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function boilerCombustion(oConfig, oData)
{
	const sFuelType = normalizeFuelType(oConfig.fuel_type);
	const bActive = oData.burner === true;
	const sState = bActive ? 'active' : oData.burner === false ? 'off' : 'unknown';
	return `<g class="boiler-combustion fuel-${sFuelType}" data-fuel="${sFuelType}" data-burner-state="${sState}" transform="translate(221 231) scale(1.2 1.3)">${combustionFlame(sFuelType, bActive)}${combustionHardware(sFuelType, bActive)}</g>`;
}
