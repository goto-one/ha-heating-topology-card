import { infoGroup, svgText } from './svg.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     changeoverValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Conventional three-port functional symbol: common inlet left,
//               cylinder branch above, heating branch below. Position is a
//               model derived from the charging bit, not valve feedback.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function changeoverValve(sEntity, sRoute, iX, iY)
{
	const sHeating = sRoute === 'heating' ? ' selected' : '';
	const sStorage = sRoute === 'storage' ? ' selected' : '';
	return infoGroup(sEntity, 'Dreiwege-Umschaltventil (Ladezustand)', `<g class="changeover-valve" data-route="${sRoute}">
		<g transform="translate(${iX} ${iY})">
			<path class="valve-port common${sRoute === 'unknown' ? '' : ' selected'}" d="M-15 -8 L0 0 L-15 8 Z"/>
			<path class="valve-port storage${sStorage}" d="M-8 -15 L0 0 L8 -15 Z"/>
			<path class="valve-port heating${sHeating}" d="M-8 15 L0 0 L8 15 Z"/>
		</g>
		${svgText(iX - 20, iY + 30, '3-Wege-Umschaltventil', 'tiny muted', 'end')}
	</g>`);
}
