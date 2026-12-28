import { htText, htTemplate, htWithLanguage, htResolveLanguage } from './localization/i18n.js';
import { CARD_TYPE, EDITOR_TYPE, VERSION } from './core/constants.js';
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
import { AdvisorHistory, advisorInventory } from './analysis/history.js';
import { analyzeHistory, compareHistory } from './analysis/metrics.js';
import { analysisJournalKey, analysisReadJournal, analysisWriteJournal, analysisNewEntry } from './analysis/journal.js';
import { analysisCacheKey, analysisCacheRead, analysisCacheWrite, analysisCacheValid } from './analysis/cache.js';
import { analysisXlsx } from './analysis/xlsx.js';
import { mountAnalysisCharts } from './analysis/charts.js';
import { ANALYSIS_TABS, analysisTab, renderAnalysisButton, renderAnalysisPanel } from './analysis/view.js';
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
		this._sAnalysisTab = 'overview';
		this._iAdvisorDays = 7;
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAnalysisJournal = false;
		this._oAnalysisJournal = null;
		this._sAnalysisJournalKey = '';
		this._sAnalysisMessage = '';
		this._bAnalysisExport = false;
		this._sAnalysisExport = '';
		this._bAnalysisCompare = false;
		this._iAnalysisSplit = null;
		this._oAnalysisComparison = null;
		this._fnKeyboardFocus = () => this.removeAttribute('data-pointer-focus');
		this.shadowRoot.addEventListener('pointerdown', () => this.setAttribute('data-pointer-focus', ''));
		this.shadowRoot.addEventListener('click', (oEvent) => this._activate(oEvent));
		this.shadowRoot.addEventListener('keydown', (oEvent) =>
		{
			const oTab = oEvent.target.closest?.('[data-analysis-tab]');
			if (oTab && ['ArrowLeft','ArrowRight','Home','End'].includes(oEvent.key))
			{
				oEvent.preventDefault();oEvent.stopPropagation();
				const i=ANALYSIS_TABS.findIndex(([id])=>id===oTab.dataset.analysisTab);
				const n=ANALYSIS_TABS.length;
				const next=ANALYSIS_TABS[oEvent.key==='Home'?0:oEvent.key==='End'?n-1:(i+(oEvent.key==='ArrowRight'?1:-1)+n)%n][0];
				this._advisorAction('tab',0,next);
				this.shadowRoot.querySelector(`[data-analysis-tab="${next}"]`)?.focus();
				return;
			}
			if (!oEvent.repeat && ['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity], [data-parameter]'))
			{
				oEvent.preventDefault();
				this._activate(oEvent);
			}
		});
	}

	static getStubConfig()
	{
		return htWithLanguage(htResolveLanguage({}, {language:globalThis.navigator?.language}), () => {const cfg=createDefaultConfig();cfg.boiler_name=htText('Wärmeerzeuger');return cfg;});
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
		if (this._oConfig && JSON.stringify({...oNext,language:undefined}) === JSON.stringify({...this._oConfig,language:undefined}))
		{
			this._oConfig = oNext; this._sConfig = sConfig; this._sSnapshot = ''; this._render(); return;
		}
		this._oAdvisorHistory.clear();
		this._oAdvisorAnalyzed = null;
		this._oAdvisorReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAdvisorOpen = false;
		this._bAdvisorSources = false;
		this._sAnalysisTab = 'overview';
		this._bAnalysisJournal = false;
		this._oAnalysisJournal = null;
		this._sAnalysisJournalKey = '';
		this._sAnalysisMessage = '';
		this._bAnalysisCompare = false;
		this._iAnalysisSplit = null;
		this._oAnalysisComparison = null;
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
			oValue.error = htText(this._oErrors.get(oValue.entity) || '');
		}
	}

	_activate(oEvent)
	{
		const oAdvisor = oEvent.target.closest?.('[data-advisor-action]');
		if (oAdvisor)
		{
			oEvent.stopPropagation();
			if (!oAdvisor.disabled) this._advisorAction(oAdvisor.dataset.advisorAction, Number(oAdvisor.dataset.days), oAdvisor.dataset.analysisTab);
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

	// Restore only on an explicit panel open. No Recorder access during restore.
	_syncAnalysisCache()
	{
		if(!this.isConnected||!this._oHass||!this._oConfig?.show_advisor||this._isEditorPreview())return;
		const key=analysisCacheKey(this._oConfig,this._oHass);
		if(this._sAnalysisCacheKey&&key!==this._sAnalysisCacheKey){
			this._oAdvisorHistory.clear();this._oAdvisorAnalyzed=null;this._oAdvisorReport=null;this._sAnalysisCacheKey='';this._sAnalysisCacheStatus='';this._iAnalysisCreated=null;this._bAnalysisCompare=false;this._oAnalysisComparison=null;this._oAnalysisCacheToken=null;
		}
		if(!this._bAdvisorOpen||key===this._sAnalysisCacheKey)return;
		this._sAnalysisCacheKey=key;this._sAnalysisCacheStatus='restoring';
		try{this._sAnalysisTab=analysisTab(this._analysisStorage()?.getItem('heating-topology-analysis-tab:v1:'+key));}catch{this._sAnalysisTab='overview';}
		const token={};this._oAnalysisCacheToken=token;
		analysisCacheRead(key).then(snapshot=>{
			if(this._oAnalysisCacheToken!==token)return;
			if(analysisCacheValid(snapshot)){
				const h=this._oAdvisorHistory;h.result=snapshot.result;h.status='ready';
				this._oAdvisorAnalyzed=snapshot.result;this._oAdvisorReport=snapshot.report;
				this._iAdvisorDays=snapshot.days;this._iAnalysisCreated=snapshot.created;this._sAnalysisUnit=snapshot.unit||'°C';
				this._sAnalysisCacheStatus='saved';
			}else this._sAnalysisCacheStatus='empty';
		},()=>{if(this._oAnalysisCacheToken===token)this._sAnalysisCacheStatus='unavailable';}).finally(()=>{if(this._oAnalysisCacheToken===token)this._render();});
	}

	_saveAnalysisCache()
	{
		const key=this._sAnalysisCacheKey,token=this._oAnalysisCacheToken;
		if(!key||!this._oAdvisorReport)return;
		const snapshot={schema:1,created:this._iAnalysisCreated,days:Math.round((this._oAdvisorReport.end-this._oAdvisorReport.start)/86400000),unit:this._sAnalysisUnit,result:this._oAdvisorHistory.result,report:this._oAdvisorReport};
		this._sAnalysisCacheStatus='saving';
		analysisCacheWrite(key,snapshot).then(()=>{if(this._oAnalysisCacheToken===token&&this._oAdvisorHistory.result===snapshot.result)this._sAnalysisCacheStatus='saved';},()=>{if(this._oAnalysisCacheToken===token&&this._oAdvisorHistory.result===snapshot.result)this._sAnalysisCacheStatus='unavailable';}).finally(()=>{if(this._oAnalysisCacheToken===token)this._render();});
	}

	_analysisStorage()
	{
		try { return window.localStorage; } catch { return null; }
	}

	_analysisJournal(refresh=false)
	{
		const key=analysisJournalKey(this._oConfig,this._oHass);
		if(refresh||key!==this._sAnalysisJournalKey||!this._oAnalysisJournal){this._sAnalysisJournalKey=key;this._oAnalysisJournal=analysisReadJournal(this._analysisStorage(),this._oConfig,this._oHass);}
		return this._oAnalysisJournal;
	}

	_analysisCompare(split)
	{
		this._iAnalysisSplit=split;
		this._bAnalysisCompare=true;
		this._oAnalysisComparison=this._oAdvisorHistory.result?compareHistory(this._oAdvisorHistory.result,this._oConfig,{config:{unit_system:{temperature:this._sAnalysisUnit||'°C'}}},split):null;
	}

	async _exportAnalysisXlsx()
	{
		if(this._bAnalysisExport||this._oAdvisorHistory.status==='loading'||!this._oAdvisorHistory.result||!this._oAdvisorReport)return;
		const result=this._oAdvisorHistory.result,report=this._oAdvisorReport;
		const options={language:htResolveLanguage(this._oConfig,this._oHass),version:VERSION,created:this._iAnalysisCreated,config:this._oConfig,temperatureUnit:this._sAnalysisUnit||'°C',journal:this._analysisJournal().entries,comparison:this._bAnalysisCompare?this._oAnalysisComparison:null};
		this._bAnalysisExport=true;this._sAnalysisExport='Excel-Datei wird erstellt …';this._render();
		try{
			await new Promise(resolve=>setTimeout(resolve,0));
			const blob=await analysisXlsx(result,report,options);
			const url=URL.createObjectURL(blob),link=document.createElement('a');
			link.href=url;link.download=`heating-analysis-${new Date(report.end).toISOString().slice(0,10)}.xlsx`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
			this._sAnalysisExport='Excel-Datei erstellt.';
		}catch(error){this._sAnalysisExport='Excel-Export fehlgeschlagen: '+(error?.message||'Unbekannter Fehler');}
		finally{this._bAnalysisExport=false;this._render();}
	}

	_advisorAction(sAction, iDays, sTab)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview()) return;
		const h=this._oAdvisorHistory;
		if(sAction==='toggle'){
			this._bAdvisorOpen=!this._bAdvisorOpen;
			if(!this._bAdvisorOpen)h.cancel();else this._analysisJournal(true);
		}else if(this._bAdvisorOpen){
			if(sAction==='tab'&&h.status!=='loading'&&this._oAdvisorReport){
				this._sAnalysisTab=analysisTab(sTab);
				try{if(this._sAnalysisCacheKey)this._analysisStorage()?.setItem('heating-topology-analysis-tab:v1:'+this._sAnalysisCacheKey,this._sAnalysisTab);}catch{/* Tab selection is usable without local storage. */}
			}
			if(sAction==='sources')this._bAdvisorSources=!this._bAdvisorSources;
			if(sAction==='journal'){this._bAnalysisJournal=!this._bAnalysisJournal;this._sAnalysisMessage='';}
			if(sAction==='journal-add'){
				const journal=this._analysisJournal(true),read=k=>this.shadowRoot.querySelector(`[data-analysis-input="${k}"]`)?.value||'';
				const date=read('time'),entry=analysisNewEntry(date?new Date(date).getTime():Date.now(),read('label'),read('before'),read('after'),read('note'));
				if(!entry)this._sAnalysisMessage='Zeitpunkt, Bezeichnung, Vorher und Nachher prüfen.';
				else if(journal.available&&analysisWriteJournal(this._analysisStorage(),this._sAnalysisJournalKey,[entry,...journal.entries].sort((a,b)=>b.time-a.time))){
					this._analysisJournal(true);this._sAnalysisMessage='Eintrag gespeichert.';
					for(const input of this.shadowRoot.querySelectorAll('[data-analysis-input]'))input.value='';
				}else this._sAnalysisMessage='Speichern nicht möglich.';
			}
			if(sAction==='compare'&&h.result){if(this._bAnalysisCompare)this._bAnalysisCompare=false;else this._analysisCompare((h.result.start+h.result.end)/2);}
			if(sAction==='compare-mid'&&h.result)this._analysisCompare((h.result.start+h.result.end)/2);
			if(sAction==='compare-entry'&&h.result){const e=this._analysisJournal().entries[iDays];if(e)this._analysisCompare(e.time);}
			if(sAction==='cancel')h.cancel();
			if(sAction==='range'&&[1,7,30].includes(iDays)&&h.status!=='loading'&&this._sAnalysisCacheStatus!=='restoring')this._iAdvisorDays=iDays;
			if(sAction==='load'&&h.status!=='loading'&&this._sAnalysisCacheStatus!=='restoring'&&!this._bAnalysisExport){this._sAnalysisExport='';h.load(this._oConfig,this._oHass,this._iAdvisorDays);}
			if(sAction==='export-xlsx'&&h.result){this._exportAnalysisXlsx();return;}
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
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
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
		return htWithLanguage(htResolveLanguage(this._oConfig, this._oHass), () => this._renderLocalized());
	}

	_renderLocalized()
	{
		if (!this._oConfig) return;
		const oConfig = this._oConfig;
		this._syncAnalysisCache();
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
		if(oAdvisor.result!==this._oAdvisorAnalyzed){
			this._oAdvisorAnalyzed=oAdvisor.result;
			this._oAdvisorReport=oAdvisor.result?analyzeHistory(oAdvisor.result,oConfig,this._oHass):null;
			this._bAnalysisCompare=false;this._oAnalysisComparison=null;
			if(this._oAdvisorReport){this._iAnalysisCreated=Date.now();this._sAnalysisUnit=this._oHass?.config?.unit_system?.temperature||'°C';this._saveAnalysisCache();}
		}
		const bAdvisorStale=!!this._oAdvisorReport&&Date.now()-this._oAdvisorReport.end>=900000;
		const bAdvisor=oConfig.show_advisor&&!this._isEditorPreview();
		const oAdvisorInventory=bAdvisor&&this._bAdvisorOpen&&oAdvisor.status==='idle'?advisorInventory(oConfig,this._oHass):{entries:[],omitted:0};
		const oUi=bAdvisor&&this._bAdvisorOpen?{journal:this._analysisJournal(),showJournal:this._bAnalysisJournal,message:this._sAnalysisMessage,compare:this._bAnalysisCompare,split:this._iAnalysisSplit,comparison:this._oAnalysisComparison,hasReport:!!this._oAdvisorReport,exportBusy:this._bAnalysisExport,exportMessage:this._sAnalysisExport,cacheStatus:this._sAnalysisCacheStatus,created:this._iAnalysisCreated,tab:this._sAnalysisTab}:null;
		const sSnapshot=JSON.stringify([oData,sTheme,htResolveLanguage(oConfig,this._oHass),bAdvisor,oUi?.journal,oUi?.showJournal,oUi?.message,oUi?.exportBusy,oUi?.exportMessage,oUi?.cacheStatus,oUi?.created,oUi?.tab,oUi?.compare,oUi?.split,this._bAdvisorOpen,this._iAdvisorDays,this._bAdvisorSources,oAdvisor.status,oAdvisor.phase,oAdvisor.progress,oAdvisor.error,this._oAdvisorReport?.end,bAdvisorStale,oAdvisorInventory.entries.length,oAdvisorInventory.omitted]);
		if (sSnapshot === this._sSnapshot) return;
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = htTemplate`<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || htText('Heizungsanlage'))}</h2>${bAdvisor ? renderAnalysisButton(this._bAdvisorOpen, oAdvisor.status) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAdvisor && this._bAdvisorOpen ? renderAnalysisPanel(oAdvisor, this._oAdvisorReport, this._iAdvisorDays, this._bAdvisorSources, oAdvisorInventory, bAdvisorStale, oUi) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? htText('<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>') : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
		if (bAdvisor && this._bAdvisorOpen && oAdvisor.status!=='loading' && this._oAdvisorReport)
			{
				// Build each tab on first visit. Its DOM stays mounted when hidden.
				const host=this.shadowRoot.querySelector(`[data-analysis-visual-host="${this._sAnalysisTab}"]`);
				if(host)mountAnalysisCharts(host,oAdvisor.result,this._oAdvisorReport,{config:oConfig,temperatureUnit:this._sAnalysisUnit||'°C'});
			}
	}
}
