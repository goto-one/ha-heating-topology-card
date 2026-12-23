import { createDefaultConfig, createCircuit, createRoom, createEmitter } from '../configuration/defaults.js';
import { normalizeConfig } from '../configuration/normalize.js';
import { MAX_CIRCUITS, MAX_ROOMS, MAX_EMITTERS } from '../core/constants.js';
import { getConfigValue, setConfigValue } from './fields.js';
import { renderEditor } from './view.js';
import { EDITOR_CSS } from '../styles/generated.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyEditor
// Date:         2026-12-23
// Comments:     HA visual editor with nested, repeatable configuration elements.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export class HeatingTopologyEditor extends HTMLElement
{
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
	}

	setConfig(oConfig)
	{
		this._oConfig = normalizeConfig(oConfig);
		if (JSON.stringify(this._oConfig) !== this._sRenderedConfig) this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		if (!this._bInitialized && this._oConfig) this._render();
		for (const oPicker of this.shadowRoot.querySelectorAll('[data-picker]')) oPicker.hass = oHass;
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

	_rememberSections()
	{
		if (this._bInitialized) this._aOpen = [...this.shadowRoot.querySelectorAll('details[open]')].map((oDetails) => oDetails.dataset.section);
	}

	_render()
	{
		this._rememberSections();
		const oConfig = this._oConfig || createDefaultConfig();
		const aIds = Object.keys(this._oHass?.states ?? {}).sort();
		this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>${renderEditor(oConfig, this._aOpen, aIds)}`;
		this._sRenderedConfig = JSON.stringify(oConfig);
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
				if (typeof oEvent.detail?.value !== 'string' && oEvent.detail?.value != null) return;
				this._setField(sPath, oEvent.detail?.value || '');
			});
		}
	}

	_emit(oNext, bRender = false)
	{
		this._oConfig = normalizeConfig(oNext);
		if (bRender) this._render();
		else this._sRenderedConfig = JSON.stringify(this._oConfig);
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: structuredClone(this._oConfig) }, bubbles: true, composed: true }));
	}

	_setField(sPath, vValue)
	{
		if (!this._oConfig || getConfigValue(this._oConfig, sPath) === vValue) return;
		const oNext = structuredClone(this._oConfig);
		setConfigValue(oNext, sPath, vValue);
		const bTypeChange = sPath.endsWith('.type');
		if (bTypeChange)
		{
			const oEmitter = getConfigValue(oNext, sPath.slice(0, -5));
			const oDefault = createEmitter(vValue);
			oEmitter.name = oDefault.name;
			oEmitter.entity = '';
			oEmitter.switch_entity = '';
			oEmitter.active_value = '';
			oEmitter.inactive_value = '';
		}
		this._emit(oNext, bTypeChange || sPath.endsWith('.name'));
	}

	_change(oEvent)
	{
		const oField = oEvent.target;
		const sPath = oField?.dataset?.path;
		if (!sPath) return;
		this._setField(sPath, oField.type === 'checkbox' ? oField.checked : oField.value);
	}

	_action(oEvent)
	{
		const oButton = oEvent.target.closest?.('[data-action]');
		if (!oButton || !this._oConfig || oButton.disabled) return;
		const sAction = oButton.dataset.action;
		const sPath = oButton.dataset.list;
		const oNext = structuredClone(this._oConfig);
		if (sAction === 'remove')
		{
			const aPath = sPath.split('.');
			const iIndex = Number(aPath.pop());
			const aList = getConfigValue(oNext, aPath.join('.'));
			if (!Array.isArray(aList) || !Number.isInteger(iIndex) || iIndex < 0 || iIndex >= aList.length) return;
			aList.splice(iIndex, 1);
		}
		else
		{
			const aList = getConfigValue(oNext, sPath);
			if (!Array.isArray(aList)) return;
			if (sAction === 'add-circuit' && aList.length < MAX_CIRCUITS) aList.push(createCircuit(`Heizkreis ${aList.length + 1}`));
			else if (sAction === 'add-room' && aList.length < MAX_ROOMS) aList.push(createRoom(`Raum ${aList.length + 1}`));
			else if (sAction === 'add-radiator' && aList.length < MAX_EMITTERS) aList.push(createEmitter());
			else if (sAction === 'add-floor' && aList.length < MAX_EMITTERS) aList.push(createEmitter('floor'));
			else return;
		}
		this._emit(oNext, true);
	}
}
