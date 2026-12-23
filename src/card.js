import { CARD_TYPE, EDITOR_TYPE } from './core/constants.js';
import { escapeHtml, formatValue } from './core/helpers.js';
import { updateMarkup } from './core/dom-update.js';
import { createDefaultConfig } from './configuration/defaults.js';
import { normalizeConfig } from './configuration/normalize.js';
import { deriveProcessData } from './process-data/model.js';
import { renderTopology } from './topology/render.js';
import { buildLayout } from './topology/layout.js';
import { CARD_CSS } from './styles/generated.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Class:        HeatingTopologyCard
// Date:         2026-12-23
// Comments:     Standalone HA custom element, exclusively read-only.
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
		this.shadowRoot.addEventListener('click', (oEvent) => this._openInfo(oEvent));
		this.shadowRoot.addEventListener('keydown', (oEvent) =>
		{
			if (['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity]'))
			{
				oEvent.preventDefault();
				this._openInfo(oEvent);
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
		const oLayout = buildLayout((this._oConfig || createDefaultConfig()).circuits);
		return Math.max(5, Math.ceil((oLayout.height * .71 + 125) / 50));
	}

	getGridOptions()
	{
		return { columns: 12, min_columns: 6, rows: 'auto', min_rows: 4 };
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
		const bDark = oConfig.theme === 'dark' || (oConfig.theme === 'auto' && this._oHass?.themes?.darkMode === true);
		const sTheme = bDark ? 'dark' : 'light';
		const sSnapshot = JSON.stringify([oData, sTheme]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = `<style>${CARD_CSS}</style><ha-card><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div><h2 class="title">${escapeHtml(oConfig.title || 'Heizungsanlage')}</h2><div class="subtitle">${escapeHtml(oData.status)}</div></div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small>${escapeHtml(formatValue(oData.outdoor))}</div></header>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema, horizontal scrollbar">${renderTopology(oConfig, oData)}</div>
			<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktiv / Teilstrom unbekannt</span><span><i class="request-key"></i>Heizanforderung (kein Durchflussnachweis)</span><span>Animation: gemessener Gesamt-/Kreisfluss · Verteilung schematisch</span></div>
			<footer class="energy"><div class="html-info"${fnInfo(oData.gas)}><div class="energy-label">Gas heute</div><div class="energy-value gas">${escapeHtml(formatValue(oData.gas, 2))}</div></div><div class="html-info"${fnInfo(oData.electricity)}><div class="energy-label">Strom heute</div><div class="energy-value electricity">${escapeHtml(formatValue(oData.electricity, 2))}</div></div></footer>
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
	}
}
