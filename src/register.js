import { VERSION, CARD_TYPE, EDITOR_TYPE } from './core/constants.js';
import { HeatingTopologyCard } from './card.js';
import { HeatingTopologyEditor } from './editor/editor.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     registerCard
// Date:         2026-12-23
// Return Value: void
// Comments:     Register custom elements exactly once; no external dependencies.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function registerCard()
{
	if (!customElements.get(EDITOR_TYPE))
	{
		customElements.define(EDITOR_TYPE, HeatingTopologyEditor);
	}
	if (!customElements.get(CARD_TYPE))
	{
		customElements.define(CARD_TYPE, HeatingTopologyCard);
	}
	window.customCards = window.customCards || [];
	if (!window.customCards.some((oCard) => oCard.type === CARD_TYPE))
	{
		window.customCards.push({ type: CARD_TYPE, name: 'Heating Topology Card', description: 'Hydraulic schematic and operational analysis for combustion heating systems (Beta).', preview: true });
	}
	console.info(`%c HEATING TOPOLOGY CARD %c ${VERSION} `, 'background:#344a5c;color:white;font-weight:bold;', 'background:#59656f;color:white;');
}
registerCard();
