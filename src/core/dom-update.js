//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateNode
// Date:         2026-12-23
// Return Value: void
// Comments:     Reconcile generated markup without replacing unchanged nodes.
//               Preserve focus, scroll containers and running CSS animations.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateNode(oCurrent, oNext)
{
	if (oCurrent.nodeType !== oNext.nodeType || oCurrent.nodeName !== oNext.nodeName || oCurrent.namespaceURI !== oNext.namespaceURI)
	{
		oCurrent.replaceWith(oNext.cloneNode(true));
		return;
	}
	if (oCurrent.nodeType !== 1)
	{
		if (oCurrent.nodeValue !== oNext.nodeValue)
		{
			oCurrent.nodeValue = oNext.nodeValue;
		}
		return;
	}
	for (const oAttribute of [...oCurrent.attributes])
	{
		// Preserve user-opened Advisor disclosures across live HA state updates.
		if (oAttribute.localName === 'open' && oCurrent.localName === 'details' && oCurrent.classList.contains('advisor-missing') && oNext.classList.contains('advisor-missing'))
		{
			continue;
		}
		if (!oNext.hasAttributeNS(oAttribute.namespaceURI, oAttribute.localName))
		{
			oCurrent.removeAttributeNS(oAttribute.namespaceURI, oAttribute.localName);
		}
	}
	for (const oAttribute of oNext.attributes)
	{
		if (oCurrent.getAttributeNS(oAttribute.namespaceURI, oAttribute.localName) !== oAttribute.value)
		{
			oCurrent.setAttributeNS(oAttribute.namespaceURI, oAttribute.name, oAttribute.value);
		}
	}
	// The chart host owns its children and interactive cursor state.
	if (oCurrent.hasAttribute('data-analysis-visual-host') && oNext.hasAttribute('data-analysis-visual-host'))
	{
		return;
	}
	updateChildren(oCurrent, oNext);
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateChildren
// Date:         2026-12-23
// Return Value: void
// Comments:     Update children in structural order. Live SVG component order
//               is stable; optional animation paths change only within groups.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
function updateChildren(oCurrent, oNext)
{
	const aCurrent = [...oCurrent.childNodes];
	const aNext = [...oNext.childNodes];
	for (let iIndex = 0; iIndex < aNext.length; iIndex++)
	{
		if (aCurrent[iIndex])
		{
			updateNode(aCurrent[iIndex], aNext[iIndex]);
		}
		else
		{
			oCurrent.appendChild(aNext[iIndex].cloneNode(true));
		}
	}
	for (let iIndex = aNext.length; iIndex < aCurrent.length; iIndex++)
	{
		aCurrent[iIndex].remove();
	}
}
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Function:     updateMarkup
// Date:         2026-12-23
// Return Value: void
// Comments:     Parse trusted, escaped renderer output in an inert template.
//               Only insert or remove nodes where the markup actually changes.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function updateMarkup(oRoot, sMarkup)
{
	const oTemplate = document.createElement('template');
	oTemplate.innerHTML = sMarkup;
	updateChildren(oRoot, oTemplate.content);
}
