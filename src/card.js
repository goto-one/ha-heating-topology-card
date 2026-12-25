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
import { analyzeAdvisor, advisorTrialWindow } from './advisor/analysis.js';
import { advisorTrialSettings, advisorJournalKey, advisorReadJournal, advisorWriteJournal, advisorPrepareTrial, advisorConfirmTrial, advisorReviewTrial, advisorSettingsMatch, advisorFinishTrial, advisorRejectedProposal, TRIAL_SETTLE, TRIAL_OBSERVE } from './advisor/trial.js';
import { advisorPumpProfile, advisorPumpPlan } from './advisor/plan.js';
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
		this._bAdvisorExpert = false;
		this._bAdvisorPumpForm = false;
		this._bAdvisorPumpProfile = false;
		this._bAdvisorJournalLog = false;
		this._sAdvisorJournalKey = '';
		this._oAdvisorJournal = null;
		this._sAdvisorMessage = '';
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
		this._bAdvisorExpert = false;
		this._bAdvisorPumpForm = false;
		this._bAdvisorPumpProfile = false;
		this._sAdvisorJournalKey = '';
		this._oAdvisorJournal = null;
		this._sAdvisorMessage = '';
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

	_advisorStorage()
	{
		try { return window.localStorage; } catch { return null; }
	}

	_advisorJournal(bRefresh=false)
	{
		const sKey=advisorJournalKey(this._oConfig,this._oHass);
		if(bRefresh||sKey!==this._sAdvisorJournalKey||!this._oAdvisorJournal)
		{
			this._sAdvisorJournalKey=sKey;
			this._oAdvisorJournal=advisorReadJournal(this._advisorStorage(),sKey);
		}
		return this._oAdvisorJournal;
	}

	_saveAdvisorJournal(oJournal)
	{
		if(!advisorWriteJournal(this._advisorStorage(),this._sAdvisorJournalKey,oJournal))
		{
			this._sAdvisorMessage='Versuch konnte nicht im lokalen Browserspeicher gespeichert werden. Bitte keine Einstellung auf dieser Grundlage verändern.';
			return false;
		}
		this._oAdvisorJournal=oJournal;
		return true;
	}

	_advisorAction(sAction, iDays)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview()) return;
		if (sAction === 'toggle')
		{
			this._bAdvisorOpen = !this._bAdvisorOpen;
			if (!this._bAdvisorOpen) this._oAdvisorHistory.cancel();
			else this._advisorJournal(true);
		}
		else if (this._bAdvisorOpen)
		{
			if (sAction === 'sources') this._bAdvisorSources = !this._bAdvisorSources;
			if (sAction === 'expert') this._bAdvisorExpert = !this._bAdvisorExpert;
			if (sAction === 'pump-form') this._bAdvisorPumpForm = !this._bAdvisorPumpForm;
			if (sAction === 'journal') this._bAdvisorJournalLog = !this._bAdvisorJournalLog;
			if (sAction === 'pump-profile-edit') this._bAdvisorPumpProfile = !this._bAdvisorPumpProfile;
			if (sAction === 'pump-profile-save')
			{
				const oJ=this._advisorJournal(true);
				const dValue=Number(this.shadowRoot.querySelector('[data-trial-input="pump-profile-value"]')?.value || NaN);
				const bStable=!!this.shadowRoot.querySelector('[data-trial-input="pump-profile-stable"]')?.checked;
				const oP=advisorPumpProfile(dValue,bStable);
				if(oJ.available&&!oJ.active&&oP&&this._saveAdvisorJournal({...oJ,pump:oP}))
				{
					this._bAdvisorPumpProfile=false;
					this._sAdvisorMessage='Geräte-Sollwert gespeichert. '+(bStable?'Eine frische 7-Tage-Analyse starten.':'72 Stunden unverändert lassen, dann erneut analysieren.');
					this._oAdvisorHistory.clear();
				}
				else this._sAdvisorMessage='Gültigen Geräte-Sollwert eingeben. Während eines aktiven Versuchs kann das Profil nicht geändert werden.';
			}
			if (sAction.startsWith('trial-') || sAction==='pump-prepare'||sAction==='pump-suggested-prepare')
			{
				const oJ=this._advisorJournal(true), oT=oJ.active;
				this._sAdvisorMessage='';
				if ((sAction==='trial-prepare'||sAction==='pump-prepare'||sAction==='pump-suggested-prepare')&&!oT&&oJ.available&&this._oAdvisorHistory.status==='ready'&&!this._bAdvisorInvalid)
				{
					const bStable=!!this.shadowRoot.querySelector(sAction==='trial-prepare'?'[data-trial-input="level-stable"]':sAction==='pump-suggested-prepare'?'[data-trial-input="pump-suggested-stable"]':'[data-trial-input="pump-stable"]')?.checked;
					const oPlan=advisorPumpPlan(this._oAdvisorReport,oJ);
					const oChoice=sAction==='pump-suggested-prepare'?{kind:'pump',from:oPlan.from,to:oPlan.to,stable:bStable&&oPlan.kind==='proposal'}:sAction==='trial-prepare'?{kind:'level',index:iDays,stable:bStable}:{kind:'pump',from:this.shadowRoot.querySelector('[data-trial-input="from"]')?.value,to:this.shadowRoot.querySelector('[data-trial-input="to"]')?.value,stable:bStable};
					const bRejected=oChoice.kind==='level'&&(oPlan.kind==='wait'||advisorRejectedProposal(oJ,this._oAdvisorReport?.curves[oChoice.index]));
					const oNew=bRejected?null:advisorPrepareTrial(this._oAdvisorHistory.result,this._oAdvisorReport,this._oConfig,this._oHass,oChoice);
					if(oNew) this._saveAdvisorJournal({...oJ,active:oNew});
					else this._sAdvisorMessage='Test nicht vorbereitet. Frische 7-Tage-Analyse, Bestätigung unveränderter Einstellungen in den letzten 72 h, ausreichend Referenzdaten und zulässigen Testwert prüfen.';
				}
				else if(sAction==='trial-confirm'&&oT)
				{
					const oNew=advisorConfirmTrial(oT,this._oConfig,this._oHass);
					if(oNew) this._saveAdvisorJournal({...oJ,active:oNew,pump:oNew.kind==='pump'?{value:oNew.to,since:oNew.confirmed,recorded:oNew.confirmed}:oJ.pump});
					else this._sAdvisorMessage='Testwert wurde noch nicht bestätigt, andere Heizkurvenparameter sind verändert oder die Vorbereitung ist älter als 24 Stunden. Geräteeinstellung und HA-Wert prüfen.';
				}
				else if(sAction==='trial-review'&&oT?.phase==='observing'&&this._oAdvisorHistory.status!=='loading')
				{
					this._iAdvisorDays=Date.now()-oT.confirmed>6*86400000?30:7;
					this._oAdvisorHistory.clear();
					this._oAdvisorHistory.load(this._oConfig,this._oHass,this._iAdvisorDays);
				}
				else if (oT&&['trial-keep','trial-revert','trial-cancel'].includes(sAction))
				{
					const sDecision=({'trial-keep':'kept','trial-revert':'reverted','trial-cancel':'cancelled'})[sAction];
					if(sDecision==='kept'&&(oT.phase!=='reviewed'||oT.result?.status!=='review'||!advisorSettingsMatch(oT,this._oConfig,this._oHass,true))) this._sAdvisorMessage='Testwert oder weitere Heizkurvenparameter stimmen nicht überein.';
					else if(sDecision==='reverted'&&!advisorSettingsMatch(oT,this._oConfig,this._oHass,false)) this._sAdvisorMessage='Vorherige Einstellungen sind in Home Assistant noch nicht wiederhergestellt.';
					else if(this._saveAdvisorJournal(advisorFinishTrial(oJ,sDecision)))
					{
						this._oAdvisorHistory.clear();
						this._sAdvisorMessage=sDecision==='cancelled'?'Versuch ohne Bewertung beendet. Einstellungen am Gerät selbst prüfen; es wurde nichts verändert.':'Versuch im lokalen Tagebuch gespeichert. Neue Analyse starten.';
					}
				}
			}
			if (sAction === 'cancel') this._oAdvisorHistory.cancel();
			if (sAction === 'range' && [1, 7, 30].includes(iDays) && this._iAdvisorDays !== iDays)
			{
				this._iAdvisorDays = iDays;
				this._oAdvisorHistory.clear();
			}
			if (sAction === 'load' && this._oAdvisorHistory.status !== 'loading')
			{
				this._sAdvisorMessage='';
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
		this._iEnergyTimer = setInterval(() => { if (this._oConfig?.show_energy_comparison || this._oAdvisorReport || this._bAdvisorOpen) this._render(); }, 60000);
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
			if(this._oAdvisorReport&&oAdvisor.result.end-oAdvisor.result.start>=3*86400000)
			{
				this._oAdvisorReport.recent=analyzeAdvisor({...oAdvisor.result,start:oAdvisor.result.end-3*86400000},oConfig,this._oHass);
				const oSettings=advisorTrialSettings(oConfig,this._oHass);
				const oBaseline=Object.keys(oSettings).length&&Object.values(oSettings).every(Number.isFinite)?advisorTrialWindow(oAdvisor.result,oConfig,this._oHass,oAdvisor.result.end-3*86400000,oAdvisor.result.end,oSettings):null;
				this._oAdvisorReport.baselineReady=!!oBaseline&&oBaseline.flowHours>=24&&oBaseline.rooms.filter(r=>r.hours>=24).length>=2;
			}
			this._sAdvisorSettings = this._advisorSettings();
			this._bAdvisorInvalid = false;
			if(oAdvisor.result && this._bAdvisorOpen)
			{
				const oJ=this._advisorJournal(true),oT=oJ.active;
				if(oT?.phase==='observing')
				{
					const oReview=advisorReviewTrial(oT,oAdvisor.result,oConfig,this._oHass);
					if(oReview) this._saveAdvisorJournal({...oJ,active:{...oT,result:oReview,phase:oReview.status==='waiting'?'observing':'reviewed'}});
				}
			}
		}
		if (this._oAdvisorReport && this._sAdvisorSettings !== this._advisorSettings()) this._bAdvisorInvalid = true;
		const bAdvisorStale = !!this._oAdvisorReport && (Date.now() - this._oAdvisorReport.end >= 900000 || this._bAdvisorInvalid);
		const bAdvisor = oConfig.show_advisor && !this._isEditorPreview();
		const oAdvisorInventory = bAdvisor && this._bAdvisorOpen && oAdvisor.status === 'idle' ? advisorInventory(oConfig, this._oHass) : { entries: [], omitted: 0 };
		const oLiveSettings=advisorTrialSettings(oConfig,this._oHass);
		const oGuided = bAdvisor&&this._bAdvisorOpen?{journal:this._advisorJournal(),expert:this._bAdvisorExpert,pumpForm:this._bAdvisorPumpForm,pumpProfile:this._bAdvisorPumpProfile,settings:oConfig.circuits.map(c=>({name:c.name,level:oLiveSettings[c.level_entity],slope:oLiveSettings[c.slope_entity],target:oLiveSettings[c.room_target_entity]})),showLog:this._bAdvisorJournalLog,message:this._sAdvisorMessage}:null;
		const bTrialDue=!!(oGuided?.journal?.active?.confirmed && Date.now()>=oGuided.journal.active.confirmed+TRIAL_SETTLE+TRIAL_OBSERVE);
		const bPumpDue=!!(oGuided?.journal?.pump && Date.now()>=oGuided.journal.pump.since+3*86400000);
		const oHeaderPlan=advisorPumpPlan(this._oAdvisorReport,this._oAdvisorJournal);
		const sSnapshot = JSON.stringify([oData, sTheme, bAdvisor, oGuided, bTrialDue, bPumpDue, oHeaderPlan.kind, this._bAdvisorOpen, this._iAdvisorDays, this._bAdvisorSources, oAdvisor.status, oAdvisor.progress, oAdvisor.error, this._oAdvisorReport?.end, bAdvisorStale, oAdvisorInventory.entries.length, oAdvisorInventory.omitted]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = `<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || 'Heizungsanlage')}</h2>${bAdvisor ? renderAdvisorButton(this._bAdvisorOpen, oAdvisor.status, bAdvisorStale || this._oAdvisorJournal?.active ? null : this._oAdvisorReport, oHeaderPlan) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAdvisor && this._bAdvisorOpen ? renderAdvisorPanel(oAdvisor, this._oAdvisorReport, this._iAdvisorDays, this._bAdvisorSources, oAdvisorInventory, bAdvisorStale, oGuided) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? '<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>' : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
	}
}
