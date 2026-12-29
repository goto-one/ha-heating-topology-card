import { htTemplate, htWithLanguage, htResolveLanguage } from '../localization/i18n.js';
import { createDefaultConfig, createCircuit, createRoom, createEmitter } from '../configuration/defaults.js';
import { normalizeConfig } from '../configuration/normalize.js';
import { MAX_CIRCUITS, MAX_ROOMS, MAX_EMITTERS } from '../core/constants.js';
import { getConfigValue, setConfigValue } from './fields.js';
import { moveStrandItem, reorderStrandRoom } from '../topology/strands.js';
import { renderEditor } from './view.js';
import { EDITOR_CSS } from '../styles/generated.js';
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyEditor
// Date:         2026-12-23
// Comments:     HA visual editor with nested, repeatable configuration elements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export class HeatingTopologyEditor extends HTMLElement
{
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     constructor
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Initialize shadow DOM, section state and editor event handlers.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sRenderedConfig = '';
		this._aOpen = ['general', 'main'];
		this._bInitialized = false;
		this.shadowRoot.addEventListener('change', (oEvent) => this._change(oEvent));
		this.shadowRoot.addEventListener('click', (oEvent) => this._action(oEvent));
		this._oDrag = null;
		this.shadowRoot.addEventListener('dragstart', (oEvent) => this._startDrag(oEvent));
		this.shadowRoot.addEventListener('dragover', (oEvent) => this._overDrag(oEvent));
		this.shadowRoot.addEventListener('dragleave', (oEvent) => this._leaveDrag(oEvent));
		this.shadowRoot.addEventListener('drop', (oEvent) => this._dropDrag(oEvent));
		this.shadowRoot.addEventListener('dragend', () => this._clearDrag());
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     setConfig
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Normalize the supplied configuration and refresh editable fields.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	setConfig(oConfig)
	{
		this._oConfig = normalizeConfig(oConfig);
		if (JSON.stringify(this._oConfig) !== this._sRenderedConfig)
		{
			this._render();
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     hass
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Accept current HA state and refresh native entity selectors.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	set hass(oHass)
	{
		this._oHass = oHass;
		if (this._oConfig && (!this._bInitialized || this._sRenderedLanguage !== htResolveLanguage(this._oConfig, oHass)))
		{
			this._render();
		}
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]'))
		{
			oPicker.hass = oHass;
		}
		const oDatalist = this.shadowRoot.querySelector('datalist');
		if (oDatalist)
		{
			const aIds = Object.keys(oHass?.states ?? {}).sort();
			const sIds = aIds.join('\n');
			if (sIds !== this._sEntityIds)
			{
				this._sEntityIds = sIds;
				oDatalist.replaceChildren(...aIds.map((sId) =>
				{
					const oOption = document.createElement('option');
					oOption.value = sId;
					return oOption;
				}));
			}
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _rememberSections
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Remember open editor sections before rebuilding the view.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_rememberSections()
	{
		if (this._bInitialized)
		{
			this._aOpen = [...this.shadowRoot.querySelectorAll('details[open]')].map((oDetails) => oDetails.dataset.section);
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _render
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Render the editor in its resolved language scope.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_render()
	{
		return htWithLanguage(htResolveLanguage(this._oConfig, this._oHass), () => this._renderLocalized());
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _renderLocalized
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Build editor markup and synchronize supported HA input elements.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_renderLocalized()
	{
		this._rememberSections();
		this._clearDrag();
		const oConfig = this._oConfig || createDefaultConfig();
		const aIds = Object.keys(this._oHass?.states ?? {}).sort();
		this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>${renderEditor(oConfig, this._aOpen, aIds)}`;
		this._sRenderedConfig = JSON.stringify(oConfig);
		this._sRenderedLanguage = htResolveLanguage(oConfig, this._oHass);
		this._sEntityIds = aIds.join('\n');
		this._bInitialized = true;
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]'))
		{
			const sPath = oPicker.dataset.picker;
			oPicker.hass = this._oHass;
			oPicker.value = getConfigValue(oConfig, sPath) || '';
			oPicker.allowCustomEntity = true;
			oPicker.includeDomains = oPicker.dataset.domains.split(',').filter(Boolean);
			oPicker.addEventListener('value-changed', (oEvent) =>
			{
				oEvent.stopPropagation();
				if (typeof oEvent.detail?.value !== 'string' && oEvent.detail?.value != null)
				{
					return;
				}
				this._setField(sPath, oEvent.detail?.value || '');
			});
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _emit
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Normalize and emit a config-changed event for an explicit editor change.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_emit(oNext, bRender = false)
	{
		this._oConfig = normalizeConfig(oNext);
		if (bRender)
		{
			this._render();
		}
		else
		{
			this._sRenderedConfig = JSON.stringify(this._oConfig);
		}
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: structuredClone(this._oConfig) }, bubbles: true, composed: true }));
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _setField
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Update the chosen configuration field without discarding unrelated values.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_setField(sPath, vValue)
	{
		if (!this._oConfig || getConfigValue(this._oConfig, sPath) === vValue)
		{
			return;
		}
		const oNext = structuredClone(this._oConfig);
		setConfigValue(oNext, sPath, vValue);
		const bTypeChange = sPath.endsWith('.type');
		if (bTypeChange)
		{
			const oEmitter = getConfigValue(oNext, sPath.slice(0, -5));
			const oDefault = htWithLanguage(htResolveLanguage(oNext, this._oHass), () => createEmitter(vValue));
			oEmitter.name = oDefault.name;
			oEmitter.entity = '';
			oEmitter.switch_entity = '';
			oEmitter.active_value = '';
			oEmitter.inactive_value = '';
		}
		this._emit(oNext, sPath === 'fuel_type' || sPath === 'language' || bTypeChange || sPath.endsWith('.name') || sPath.endsWith('.strand_count') || sPath.includes('.strand_names.') || /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sPath));
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _change
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Interpret editor input events and route field changes.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_change(oEvent)
	{
		const oField = oEvent.target;
		if (oField?.dataset?.moveKind)
		{
			if (oField.value)
			{
				this._moveItem(Number(oField.dataset.moveCircuit), { kind: oField.dataset.moveKind, room: Number(oField.dataset.moveRoom), emitter: Number(oField.dataset.moveEmitter) }, Number(oField.value));
			}
			oField.value = '';
			return;
		}
		const sPath = oField?.dataset?.path;
		if (!sPath)
		{
			return;
		}
		this._setField(sPath, oField.type === 'checkbox' ? oField.checked : oField.value);
	}
	// Only the visual editor changes manifold assignments. No HA service calls.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _moveItem
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Apply an explicit room or heating-surface move to a strand.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_moveItem(iCircuit, oSource, iStrand, iBefore = null)
	{
		if (!this._oConfig)
		{
			return;
		}
		const oNext = structuredClone(this._oConfig);
		if (moveStrandItem(oNext.circuits[iCircuit], oSource, iStrand, iBefore))
		{
			this._emit(oNext, true);
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _startDrag
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Initialize drag state for the selected strand item.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_startDrag(oEvent)
	{
		const oGrip = oEvent.target.closest?.('[data-drag-kind]');
		if (!oGrip || !oEvent.dataTransfer)
		{
			return;
		}
		this._clearDrag();
		this._oDrag = { circuit: Number(oGrip.dataset.dragCircuit), kind: oGrip.dataset.dragKind, room: Number(oGrip.dataset.dragRoom), emitter: Number(oGrip.dataset.dragEmitter) };
		oEvent.dataTransfer.effectAllowed = 'move';
		oEvent.dataTransfer.setData('text/plain', 'heating-topology-layout');
		oGrip.classList.add('strand-dragging');
		oEvent.stopPropagation();
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _dragTarget
	// Date:         2026-12-29
	// Return Value: HTMLElement|null
	// Comments:     Resolve the permitted destination element for the current drag.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_dragTarget(oEvent)
	{
		const oTarget = oEvent.target.closest?.('[data-drop-strand]');
		return this._oDrag && oTarget && Number(oTarget.dataset.dropCircuit) === this._oDrag.circuit ? oTarget : null;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _overDrag
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Update drag-over feedback for a valid destination.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_overDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget)
		{
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oEvent.dataTransfer)
		{
			oEvent.dataTransfer.dropEffect = 'move';
		}
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active'))
		{
			if (oNode !== oTarget)
			{
				oNode.classList.remove('strand-drop-active');
			}
		}
		oTarget.classList.add('strand-drop-active');
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _leaveDrag
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Remove the drag-over highlight when leaving a destination.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_leaveDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (oTarget && !oTarget.contains(oEvent.relatedTarget))
		{
			oTarget.classList.remove('strand-drop-active');
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _clearDrag
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Clear drag state and visual feedback.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_clearDrag()
	{
		this._oDrag = null;
		for (const oNode of this.shadowRoot.querySelectorAll('.strand-drop-active, .strand-dragging'))
		{
			oNode.classList.remove('strand-drop-active', 'strand-dragging');
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _dropDrag
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Apply a validated drag-and-drop move to the configuration.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_dropDrag(oEvent)
	{
		const oTarget = this._dragTarget(oEvent);
		if (!oTarget)
		{
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		const oSource = this._oDrag;
		const iBefore = oTarget.dataset.dropBefore === undefined ? null : Number(oTarget.dataset.dropBefore);
		const iStrand = Number(oTarget.dataset.dropStrand);
		this._clearDrag();
		this._moveItem(oSource.circuit, oSource, iStrand, iBefore);
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _action
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Route editor actions using the resolved language scope.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_action(oEvent)
	{
		return htWithLanguage(htResolveLanguage(this._oConfig, this._oHass), () => this._actionLocalized(oEvent));
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _actionLocalized
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Handle explicit add, remove, reorder and other configuration actions.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_actionLocalized(oEvent)
	{
		const oOrder = oEvent.target.closest?.('[data-order-room]');
		if (oOrder && this._oConfig && !oOrder.disabled)
		{
			const oNext = structuredClone(this._oConfig);
			const oCircuit = oNext.circuits[Number(oOrder.dataset.orderCircuit)];
			if (reorderStrandRoom(oCircuit, Number(oOrder.dataset.orderStrand), Number(oOrder.dataset.orderRoom), Number(oOrder.dataset.orderDirection)))
			{
				this._emit(oNext, true);
			}
			return;
		}
		const oButton = oEvent.target.closest?.('[data-action]');
		if (!oButton || !this._oConfig || oButton.disabled)
		{
			return;
		}
		const sAction = oButton.dataset.action;
		const sPath = oButton.dataset.list;
		const oNext = structuredClone(this._oConfig);
		if (sAction === 'reset-appearance')
		{
			const oDefaults = createDefaultConfig();
			for (const sKey of Object.keys(oDefaults).filter(sKey => /^(background_|border_|shadow_|show_shadow$|(?:circuit|room|settings|instrument)_background_)/.test(sKey)))
			{
				oNext[sKey] = oDefaults[sKey];
			}
		}
		else if (sAction === 'remove')
		{
			const aPath = sPath.split('.');
			const iIndex = Number(aPath.pop());
			const aList = getConfigValue(oNext, aPath.join('.'));
			if (!Array.isArray(aList) || !Number.isInteger(iIndex) || iIndex < 0 || iIndex >= aList.length)
			{
				return;
			}
			aList.splice(iIndex, 1);
		}
		else
		{
			const aList = getConfigValue(oNext, sPath);
			if (!Array.isArray(aList))
			{
				return;
			}
			if (sAction === 'add-circuit' && aList.length < MAX_CIRCUITS)
			{
				aList.push(createCircuit(htTemplate`Heizkreis ${aList.length + 1}`));
			}
			else if (sAction === 'add-room' && aList.length < MAX_ROOMS)
			{
				aList.push(createRoom(htTemplate`Raum ${aList.length + 1}`));
			}
			else if (sAction === 'add-radiator' && aList.length < MAX_EMITTERS)
			{
				aList.push(createEmitter());
			}
			else if (sAction === 'add-floor' && aList.length < MAX_EMITTERS)
			{
				aList.push(createEmitter('floor'));
			}
			else
			{
				return;
			}
		}
		this._emit(oNext, true);
	}
}
