import { htText, htTemplate } from '../localization/i18n.js';
import { infoGroup } from './svg.js';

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
	return infoGroup(sEntity, htText('Dreiwege-Umschaltventil (Ladezustand)'), `<g class="changeover-valve" data-route="${sRoute}">
		<g transform="translate(${iX} ${iY})">
			<path class="valve-port common${sRoute === 'unknown' ? '' : ' selected'}" d="M-15 -8 L0 0 L-15 8 Z"/>
			<path class="valve-port storage${sStorage}" d="M-8 -15 L0 0 L8 -15 Z"/>
			<path class="valve-port heating${sHeating}" d="M-8 15 L0 0 L8 15 Z"/>
		</g>
	</g>`);
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     emitterValve
// Date:         2026-12-23
// Return Value: string
// Comments:     Functional open/closed indication inferred from the request or
//               switch output, never a measured valve position.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function emitterValve(oEmitter, iX, iY)
{
	if (oEmitter.kind === 'unmonitored')
	{
		return htTemplate`<g class="emitter-valve unmonitored" data-valve-state="unmonitored" transform="translate(${iX} ${iY})"><title>Ventilstellung nicht überwacht</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/></g>`;
	}
	const sState = oEmitter.kind === 'unknown' ? 'unknown' : oEmitter.kind === 'off' ? 'closed' : 'open';
	const sLabel = sState === 'open' ? htText('Auf (abgeleitet)') : sState === 'closed' ? htText('Zu (abgeleitet)') : htText('Stellung unbekannt');
	return htTemplate`<g class="emitter-valve ${sState}" data-valve-state="${sState}" transform="translate(${iX} ${iY})"><title>${sLabel}; keine Stellungsrückmeldung</title><path class="valve-port" d="M-7 -9 H7 L0 0 Z M-7 9 H7 L0 0 Z"/><path class="valve-actuator-stem" d="M0 0 H-9"/><rect class="valve-actuator" x="-15" y="-4" width="6" height="8"/><path class="valve-indicator" d="${sState === 'open' ? 'M0 -9 V9' : sState === 'closed' ? 'M-8 0 H8' : 'M-3 -3 L3 3 M3 -3 L-3 3'}"/></g>`;
}
