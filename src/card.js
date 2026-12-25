import { CARD_TYPE, EDITOR_TYPE } from './core/constants.js';
import { escapeHtml, formatValue } from './core/helpers.js';
import { updateMarkup } from './core/dom-update.js';
import { createDefaultConfig } from './configuration/defaults.js';
import { cardAppearance } from './configuration/appearance.js';
import { normalizeConfig } from './configuration/normalize.js';
import { deriveProcessData } from './process-data/model.js';
import { EnergyHistory, compareEnergy } from './process-data/energy-history.js';
import { renderTopology } from './topology/render.js';
import { buildLayout } from './topology/layout.js';
import { parameterChange } from './controls/parameters.js';
import { AdvisorHistory, advisorInventory } from './advisor/history.js';
import { analyzeAdvisor } from './advisor/analysis.js';
import { renderAdvisorButton, renderAdvisorPanel } from './advisor/view.js';
import { CARD_CSS } from './styles/generated.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyCard
// Date:         2026-12-23
// Comments:     Standalone HA custom element, optional explicit setpoint controls.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export class HeatingTopologyCard extends HTMLElement
{
	constructor()
	{
		super();
		this.attachShadow({ mode: 'open' });
		this._oConfig = null;
		this._oHass = null;
		this._sSnapshot = '';
		this._sConfig = '';
		this._oPending = new Map();
		this._oErrors = new Map();
		this._oEnergyHistory = new EnergyHistory(() => this._render());
		this._iEnergyTimer = null;
		this._oAdvisorHistory = new AdvisorHistory(() => this._render());
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._iAdvisorDays = 7;
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAdvisorSettings = '';
		this._bAdvisorInvalid = false;
		this._fnKeyboardFocus = () => this.removeAttribute('data-pointer-focus');
		this.shadowRoot.addEventListener('pointerdown', () => this.setAttribute('data-pointer-focus', ''));
		this.shadowRoot.addEventListener('click', (oEvent) => this._activate(oEvent));
		this.shadowRoot.addEventListener('keydown', (oEvent) =>
		{
			if (!oEvent.repeat && ['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity], [data-parameter]'))
			{
				oEvent.preventDefault();
				this._activate(oEvent);
			}
		});
	}

	static getStubConfig()
	{
		return createDefaultConfig();
	}

	static getConfigElement()
	{
		return document.createElement(EDITOR_TYPE);
	}

	setConfig(oConfig)
	{
		const oNext = normalizeConfig(oConfig);
		const sConfig = JSON.stringify(oNext);
		if (sConfig === this._sConfig) return;
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._oConfig = oNext;
		this._sConfig = sConfig;
		this._sSnapshot = '';
		this._render();
	}

	set hass(oHass)
	{
		this._oHass = oHass;
		this._render();
	}

	getCardSize()
	{
		const oConfig = this._oConfig || createDefaultConfig();
		const oLayout = buildLayout(oConfig.circuits);
		return Math.max(5, Math.ceil((oLayout.height * .71 + (oConfig.show_legend ? 100 : 60)) / 50));
	}

	getGridOptions()
	{
		return { columns: 12, min_columns: 6, rows: 'auto', min_rows: 4 };
	}

	// Resolve only parameters explicitly assigned in the current configuration.
	_parameters(oData)
	{
		const oParameters = new Map([['storage', oData.storageTarget]]);
		oData.circuits.forEach((oCircuit, iIndex) =>
		{
			for (const [sKey, oValue] of Object.entries(oCircuit.parameters)) oParameters.set(`${iIndex}.${sKey}`, oValue);
		});
		if (!this._oConfig.show_storage) oParameters.delete('storage');
		return oParameters;
	}

	_applyPending(oData)
	{
		for (const oValue of this._parameters(oData).values())
		{
			const oPending = this._oPending.get(oValue.entity);
			if (oPending && Number.isFinite(oValue.value) && Math.abs(oValue.value - oPending.value) < 1e-8)
			{
				clearTimeout(oPending.timer);
				this._oPending.delete(oValue.entity);
			}
			oValue.pending = this._oPending.has(oValue.entity);
			oValue.error = this._oErrors.get(oValue.entity) || '';
		}
	}

	_activate(oEvent)
	{
		const oAdvisor = oEvent.target.closest?.('[data-advisor-action]');
		if (oAdvisor)
		{
			oEvent.stopPropagation();
			if (!oAdvisor.disabled) this._advisorAction(oAdvisor.dataset.advisorAction, Number(oAdvisor.dataset.days));
			return;
		}
		const oButton = oEvent.target.closest?.('[data-parameter]');
		if (!oButton)
		{
			this._openInfo(oEvent);
			return;
		}
		oEvent.preventDefault();
		oEvent.stopPropagation();
		if (oButton.getAttribute('aria-disabled') === 'true') return;
		this._changeParameter(oButton.dataset.parameter, Number(oButton.dataset.direction));
	}

	_advisorSettings()
	{
		return JSON.stringify(this._oConfig.circuits.map(oC => [oC.level_entity, oC.slope_entity, oC.room_target_entity].map(sId => { const o = this._oHass?.states?.[sId]; return [o?.state, o?.attributes?.temperature, o?.attributes?.min, o?.attributes?.max, o?.attributes?.step]; })));
	}

	_advisorAction(sAction, iDays)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview()) return;
		if (sAction === 'toggle')
		{
			this._bAdvisorOpen = !this._bAdvisorOpen;
			if (!this._bAdvisorOpen) this._oAdvisorHistory.cancel();
		}
		else if (this._bAdvisorOpen)
		{
			if (sAction === 'sources') this._bAdvisorSources = !this._bAdvisorSources;
			if (sAction === 'cancel') this._oAdvisorHistory.cancel();
			if (sAction === 'range' && [1, 7, 30].includes(iDays) && this._iAdvisorDays !== iDays)
			{
				this._iAdvisorDays = iDays;
				this._oAdvisorHistory.clear();
			}
			if (sAction === 'load' && this._oAdvisorHistory.status !== 'loading')
			{
				// Force a new snapshot when a curve setting has changed.
				if (this._bAdvisorInvalid || this._sAdvisorSettings !== this._advisorSettings()) this._oAdvisorHistory.clear();
				this._oAdvisorHistory.load(this._oConfig, this._oHass, this._iAdvisorDays);
			}
		}
		this._render();
	}

	// Never write on render, configuration changes or a HA state update.
	// Recheck the latest state and service metadata at the time of each click.
	_changeParameter(sKey, iDirection)
	{
		if (!this._oConfig?.allow_controls || !this._oHass) return;
		const oData = deriveProcessData(this._oConfig, this._oHass);
		this._applyPending(oData);
		const oParameter = this._parameters(oData).get(sKey);
		const oChange = parameterChange(oParameter, iDirection);
		if (!oChange || this._oPending.has(oParameter.entity)) return;
		const sEntity = oParameter.entity;
		this._oErrors.delete(sEntity);
		const oPending = { value: oChange.value, timer: null };
		const fnFail = (sMessage) =>
		{
			if (this._oPending.get(sEntity) !== oPending) return;
			clearTimeout(oPending.timer);
			this._oPending.delete(sEntity);
			this._oErrors.set(sEntity, sMessage);
			this._render();
		};
		oPending.timer = setTimeout(() => fnFail('Keine Bestätigung von Home Assistant erhalten.'), 60000);
		this._oPending.set(sEntity, oPending);
		this._render();
		try
		{
			Promise.resolve(this._oHass.callService(oChange.domain, oChange.service, oChange.data))
				.catch(() => fnFail('Home Assistant hat die Änderung abgelehnt.'));
		}
		catch (oError)
		{
			fnFail('Home Assistant hat die Änderung abgelehnt.');
		}
	}

	// Detect the native HA preview through composed ancestors, including slots
	// and shadow hosts. Never change the layout of HA's surrounding dialog.
	_isEditorPreview()
	{
		let oNode = this;
		while (oNode)
		{
			if (['hui-card-preview', 'hui-dialog-edit-card'].includes(oNode.localName)) return true;
			oNode = oNode.assignedSlot || oNode.parentElement || oNode.getRootNode()?.host || null;
		}
		return false;
	}

	connectedCallback()
	{
		this.toggleAttribute('data-editor-preview', this._isEditorPreview());
		this.ownerDocument.addEventListener('keydown', this._fnKeyboardFocus, true);
		this._iEnergyTimer = setInterval(() => { if (this._oConfig?.show_energy_comparison || this._oAdvisorReport) this._render(); }, 60000);
		this._render();
	}

	disconnectedCallback()
	{
		this.ownerDocument.removeEventListener('keydown', this._fnKeyboardFocus, true);
		clearInterval(this._iEnergyTimer);
		this._iEnergyTimer = null;
		this._oEnergyHistory.clear();
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._bAdvisorOpen = false;
		this.removeAttribute('data-pointer-focus');
		for (const oPending of this._oPending.values()) clearTimeout(oPending.timer);
		this._oPending.clear();
		this._sSnapshot = '';
	}

	_openInfo(oEvent)
	{
		const sEntity = oEvent.target.closest?.('[data-entity]')?.dataset.entity;
		if (!sEntity) return;
		this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: sEntity }, bubbles: true, composed: true }));
	}

	_render()
	{
		if (!this._oConfig) return;
		const oConfig = this._oConfig;
		const oData = deriveProcessData(oConfig, this._oHass);
		const oEnergy = this._oEnergyHistory.update(oConfig, this._oHass, this.isConnected && !this._isEditorPreview());
		for (const sKey of ['gas', 'electricity'])
		{
			const oMeasurement = oData[sKey];
			oMeasurement.comparison = compareEnergy(oMeasurement, this._oHass?.states?.[oMeasurement.entity], oEnergy?.history?.get(oMeasurement.entity), oEnergy?.day);
		}
		this._applyPending(oData);
		const bDark = oConfig.theme === 'dark' || (oConfig.theme === 'auto' && this._oHass?.themes?.darkMode === true);
		const sTheme = bDark ? 'dark' : 'light';
		const oAdvisor = this._oAdvisorHistory;
		if (oAdvisor.result !== this._oAdvisorAnalyzed)
		{
			this._oAdvisorAnalyzed = oAdvisor.result;
			this._oAdvisorReport = oAdvisor.result ? analyzeAdvisor(oAdvisor.result, oConfig, this._oHass) : null;
			this._sAdvisorSettings = this._advisorSettings();
			this._bAdvisorInvalid = false;
		}
		if (this._oAdvisorReport && this._sAdvisorSettings !== this._advisorSettings()) this._bAdvisorInvalid = true;
		const bAdvisorStale = !!this._oAdvisorReport && (Date.now() - this._oAdvisorReport.end >= 900000 || this._bAdvisorInvalid);
		const bAdvisor = oConfig.show_advisor && !this._isEditorPreview();
		const oAdvisorInventory = bAdvisor && this._bAdvisorOpen && oAdvisor.status === 'idle' ? advisorInventory(oConfig, this._oHass) : { entries: [], omitted: 0 };
		const sSnapshot = JSON.stringify([oData, sTheme, bAdvisor, this._bAdvisorOpen, this._iAdvisorDays, this._bAdvisorSources, oAdvisor.status, oAdvisor.progress, oAdvisor.error, this._oAdvisorReport?.end, bAdvisorStale, oAdvisorInventory.entries.length, oAdvisorInventory.omitted]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = `<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || 'Heizungsanlage')}</h2>${bAdvisor ? renderAdvisorButton(this._bAdvisorOpen, oAdvisor.status, bAdvisorStale ? null : this._oAdvisorReport) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAdvisor && this._bAdvisorOpen ? renderAdvisorPanel(oAdvisor, this._oAdvisorReport, this._iAdvisorDays, this._bAdvisorSources, oAdvisorInventory, bAdvisorStale) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? '<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>' : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
	}
}
