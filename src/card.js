import { htText, htTemplate, htWithLanguage, htResolveLanguage, htMessage, htStatusText } from './localization/i18n.js';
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
import { AnalysisHistory, analysisInventory } from './analysis/history.js';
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
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     constructor
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Create shadow DOM, analysis and energy state, and bind user interaction handlers.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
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
		this._oAnalysisHistory = new AnalysisHistory(() => this._render());
		this._bAnalysisOpen = false;
		this._bAnalysisSources = false;
		this._sAnalysisTab = 'overview';
		this._iAnalysisDays = 7;
		this._oAnalysisAnalyzed = null;
		this._oAnalysisReport = null;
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
			if (oTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(oEvent.key))
			{
				oEvent.preventDefault();
				oEvent.stopPropagation();
				const iTabIndex = ANALYSIS_TABS.findIndex(([sId]) => sId === oTab.dataset.analysisTab);
				const iTabCount = ANALYSIS_TABS.length;
				const sNextTab = ANALYSIS_TABS[oEvent.key === 'Home' ? 0 : oEvent.key === 'End' ? iTabCount - 1 : (iTabIndex + (oEvent.key === 'ArrowRight' ? 1 : -1) + iTabCount) % iTabCount][0];
				this._analysisAction('tab', 0, sNextTab);
				this.shadowRoot.querySelector(`[data-analysis-tab="${sNextTab}"]`)?.focus();
				return;
			}
			if (!oEvent.repeat && ['Enter', ' '].includes(oEvent.key) && oEvent.target.closest?.('[data-entity], [data-parameter]'))
			{
				oEvent.preventDefault();
				this._activate(oEvent);
			}
		});
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     getStubConfig
	// Date:         2026-12-29
	// Return Value: object
	// Comments:     Create a localized default card configuration for the HA card picker.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	static getStubConfig()
	{
		return htWithLanguage(htResolveLanguage({}, { language: globalThis.navigator?.language }), () =>
		{
			const oStubConfig = createDefaultConfig();
			oStubConfig.boiler_name = htText('Wärmeerzeuger');
			return oStubConfig;
		});
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     getConfigElement
	// Date:         2026-12-29
	// Return Value: HTMLElement
	// Comments:     Create the registered graphical configuration editor.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	static getConfigElement()
	{
		return document.createElement(EDITOR_TYPE);
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     setConfig
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Normalize card configuration; reset derived state only when required.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	setConfig(oConfig)
	{
		const oNext = normalizeConfig(oConfig);
		const sConfig = JSON.stringify(oNext);
		if (sConfig === this._sConfig)
		{
			return;
		}
		if (this._oConfig && JSON.stringify({ ...oNext, language: undefined }) === JSON.stringify({ ...this._oConfig, language: undefined }))
		{
			this._oConfig = oNext;
			this._sConfig = sConfig;
			this._sSnapshot = '';
			this._render();
			return;
		}
		this._oAnalysisHistory.clear();
		this._oAnalysisAnalyzed = null;
		this._oAnalysisReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAnalysisOpen = false;
		this._bAnalysisSources = false;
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

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     hass
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Accept the latest Home Assistant state and trigger a render.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	set hass(oHass)
	{
		this._oHass = oHass;
		this._render();
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     getCardSize
	// Date:         2026-12-29
	// Return Value: number
	// Comments:     Estimate the Lovelace card height from the hydraulic layout.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	getCardSize()
	{
		const oConfig = this._oConfig || createDefaultConfig();
		const oLayout = buildLayout(oConfig.circuits);
		return Math.max(5, Math.ceil((oLayout.height * .71 + (oConfig.show_legend ? 100 : 60)) / 50));
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     getGridOptions
	// Date:         2026-12-29
	// Return Value: object
	// Comments:     Provide the Home Assistant sections layout sizing options.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	getGridOptions()
	{
		return { columns: 12, min_columns: 6, rows: 'auto', min_rows: 4 };
	}
	// Resolve only parameters explicitly assigned in the current configuration.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _parameters
	// Date:         2026-12-29
	// Return Value: Map
	// Comments:     Index currently available plant and circuit parameters for control actions.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_parameters(oData)
	{
		const oParameters = new Map([['storage', oData.storageTarget]]);
		oData.circuits.forEach((oCircuit, iIndex) =>
		{
			for (const [sKey, oValue] of Object.entries(oCircuit.parameters))
			{
				oParameters.set(`${iIndex}.${sKey}`, oValue);
			}
		});
		if (!this._oConfig.show_storage)
		{
			oParameters.delete('storage');
		}
		return oParameters;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _applyPending
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Reconcile pending explicit parameter changes with the latest HA measurements.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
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
			oValue.error = htStatusText(this._oErrors.get(oValue.entity) || '');
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _activate
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Route an explicit click or keyboard activation to analysis, entity info or controls.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_activate(oEvent)
	{
		const oAnalysis = oEvent.target.closest?.('[data-advisor-action]');
		if (oAnalysis)
		{
			oEvent.stopPropagation();
			if (!oAnalysis.disabled)
			{
				this._analysisAction(oAnalysis.dataset.advisorAction, Number(oAnalysis.dataset.days), oAnalysis.dataset.analysisTab);
			}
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
		if (oButton.getAttribute('aria-disabled') === 'true')
		{
			return;
		}
		this._changeParameter(oButton.dataset.parameter, Number(oButton.dataset.direction));
	}
	// Restore only on an explicit panel open. No Recorder access during restore.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _syncAnalysisCache
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Restore the matching analysis snapshot only when the analysis panel is opened.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_syncAnalysisCache()
	{
		if (!this.isConnected || !this._oHass || !this._oConfig?.show_advisor || this._isEditorPreview())
		{
			return;
		}
		const sStorageKey = analysisCacheKey(this._oConfig, this._oHass);
		if (this._sAnalysisCacheKey && sStorageKey !== this._sAnalysisCacheKey)
		{
			this._oAnalysisHistory.clear();
			this._oAnalysisAnalyzed = null;
			this._oAnalysisReport = null;
			this._sAnalysisCacheKey = '';
			this._sAnalysisCacheStatus = '';
			this._iAnalysisCreated = null;
			this._bAnalysisCompare = false;
			this._oAnalysisComparison = null;
			this._oAnalysisCacheToken = null;
		}
		if (!this._bAnalysisOpen || sStorageKey === this._sAnalysisCacheKey)
		{
			return;
		}
		this._sAnalysisCacheKey = sStorageKey;
		this._sAnalysisCacheStatus = 'restoring';
		try
		{
			this._sAnalysisTab = analysisTab(this._analysisStorage()?.getItem('heating-topology-analysis-tab:v1:' + sStorageKey));
		}
		catch
		{
			this._sAnalysisTab = 'overview';
		}
		const oToken = {};
		this._oAnalysisCacheToken = oToken;
		analysisCacheRead(sStorageKey).then(oSnapshot =>
		{
			if (this._oAnalysisCacheToken !== oToken)
			{
				return;
			}
			if (analysisCacheValid(oSnapshot))
			{
				const oHistory = this._oAnalysisHistory;
				oHistory.result = oSnapshot.result;
				oHistory.status = 'ready';
				this._oAnalysisAnalyzed = oSnapshot.result;
				this._oAnalysisReport = oSnapshot.report;
				this._iAnalysisDays = oSnapshot.days;
				this._iAnalysisCreated = oSnapshot.created;
				this._sAnalysisUnit = oSnapshot.unit || '°C';
				this._sAnalysisCacheStatus = 'saved';
			}
			else
			{
				this._sAnalysisCacheStatus = 'empty';
			}
		}, () =>
		{
			if (this._oAnalysisCacheToken === oToken)
			{
				this._sAnalysisCacheStatus = 'unavailable';
			}
		}).finally(() =>
		{
			if (this._oAnalysisCacheToken === oToken)
			{
				this._render();
			}
		});
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _saveAnalysisCache
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Persist the last complete report and update storage status for the active card.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_saveAnalysisCache()
	{
		const sStorageKey = this._sAnalysisCacheKey, oToken = this._oAnalysisCacheToken;
		if (!sStorageKey || !this._oAnalysisReport)
		{
			return;
		}
		const oSnapshot = {
			schema: 1, created: this._iAnalysisCreated, days: Math.round((this._oAnalysisReport.end - this._oAnalysisReport.start) / 86400000), unit: this._sAnalysisUnit, result: this._oAnalysisHistory.result, report: this._oAnalysisReport
		};
		this._sAnalysisCacheStatus = 'saving';
		analysisCacheWrite(sStorageKey, oSnapshot).then(() =>
		{
			if (this._oAnalysisCacheToken === oToken && this._oAnalysisHistory.result === oSnapshot.result)
			{
				this._sAnalysisCacheStatus = 'saved';
			}
		}, () =>
		{
			if (this._oAnalysisCacheToken === oToken && this._oAnalysisHistory.result === oSnapshot.result)
			{
				this._sAnalysisCacheStatus = 'unavailable';
			}
		}).finally(() =>
		{
			if (this._oAnalysisCacheToken === oToken)
			{
				this._render();
			}
		});
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _analysisStorage
	// Date:         2026-12-29
	// Return Value: Storage|null
	// Comments:     Access local UI and journal storage safely when permitted.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_analysisStorage()
	{
		try
		{
			return window.localStorage;
		}
		catch
		{
			return null;
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _analysisJournal
	// Date:         2026-12-29
	// Return Value: object
	// Comments:     Load or refresh the journal for the current user and configuration.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_analysisJournal(bRefresh = false)
	{
		const sStorageKey = analysisJournalKey(this._oConfig, this._oHass);
		if (bRefresh || sStorageKey !== this._sAnalysisJournalKey || !this._oAnalysisJournal)
		{
			this._sAnalysisJournalKey = sStorageKey;
			this._oAnalysisJournal = analysisReadJournal(this._analysisStorage(), this._oConfig, this._oHass);
		}
		return this._oAnalysisJournal;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _analysisCompare
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Build an equal-length comparison around the selected change timestamp.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_analysisCompare(iSplit)
	{
		this._iAnalysisSplit = iSplit;
		this._bAnalysisCompare = true;
		this._oAnalysisComparison = this._oAnalysisHistory.result ? compareHistory(this._oAnalysisHistory.result, this._oConfig, { config: { unit_system: { temperature: this._sAnalysisUnit || '°C' } } }, iSplit) : null;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _exportAnalysisXlsx
	// Date:         2026-12-29
	// Return Value: Promise<void>
	// Comments:     Create and download the current complete report without rereading history.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	async _exportAnalysisXlsx()
	{
		if (this._bAnalysisExport || this._oAnalysisHistory.status === 'loading' || !this._oAnalysisHistory.result || !this._oAnalysisReport)
		{
			return;
		}
		const oResult = this._oAnalysisHistory.result, oReport = this._oAnalysisReport;
		const oOptions = {
			language: htResolveLanguage(this._oConfig, this._oHass), version: VERSION, created: this._iAnalysisCreated, config: this._oConfig, temperatureUnit: this._sAnalysisUnit || '°C', journal: this._analysisJournal().entries, comparison: this._bAnalysisCompare ? this._oAnalysisComparison : null
		};
		this._bAnalysisExport = true;
		this._sAnalysisExport = htMessage('Excel-Datei wird erstellt …');
		this._render();
		try
		{
			await new Promise(fnResolve => setTimeout(fnResolve, 0));
			const oBlob = await analysisXlsx(oResult, oReport, oOptions);
			const sUrl = URL.createObjectURL(oBlob), oLink = document.createElement('a');
			oLink.href = sUrl;
			oLink.download = `heating-analysis-${new Date(oReport.end).toISOString().slice(0, 10)}.xlsx`;
			document.body.append(oLink);
			oLink.click();
			oLink.remove();
			setTimeout(() => URL.revokeObjectURL(sUrl), 60000);
			this._sAnalysisExport = htMessage('Excel-Datei erstellt.');
		}
		catch (oExportError)
		{
			this._sAnalysisExport = 'Excel-Export fehlgeschlagen: ' + (oExportError?.message || htMessage('Unbekannter Fehler'));
		}
		finally
		{
			this._bAnalysisExport = false;
			this._render();
		}
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _analysisAction
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Dispatch explicit user actions for analysis, tabs, journal and export.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_analysisAction(sAction, iDays, sTab)
	{
		if (!this._oConfig?.show_advisor || this._isEditorPreview())
		{
			return;
		}
		const oHistory = this._oAnalysisHistory;
		if (sAction === 'toggle')
		{
			this._bAnalysisOpen = !this._bAnalysisOpen;
			if (!this._bAnalysisOpen)
			{
				oHistory.cancel();
			}
			else
			{
				this._analysisJournal(true);
			}
		}
		else if (this._bAnalysisOpen)
		{
			if (sAction === 'tab' && oHistory.status !== 'loading' && this._oAnalysisReport)
			{
				this._sAnalysisTab = analysisTab(sTab);
				try
				{
					if (this._sAnalysisCacheKey)
					{
						this._analysisStorage()?.setItem('heating-topology-analysis-tab:v1:' + this._sAnalysisCacheKey, this._sAnalysisTab);
					}
				}
				catch
				{ /* Tab selection is usable without local storage. */
				}
			}
			if (sAction === 'sources')
			{
				this._bAnalysisSources = !this._bAnalysisSources;
			}
			if (sAction === 'journal')
			{
				this._bAnalysisJournal = !this._bAnalysisJournal;
				this._sAnalysisMessage = '';
			}
			if (sAction === 'journal-add')
			{
				const oJournal = this._analysisJournal(true), fnRead = sInputKey => this.shadowRoot.querySelector(`[data-analysis-input="${sInputKey}"]`)?.value || '';
				const sDateInput = fnRead('time'), oEntry = analysisNewEntry(sDateInput ? new Date(sDateInput).getTime() : Date.now(), fnRead('label'), fnRead('before'), fnRead('after'), fnRead('note'));
				if (!oEntry)
				{
					this._sAnalysisMessage = htMessage('Zeitpunkt, Bezeichnung, Vorher und Nachher prüfen.');
				}
				else if (oJournal.available && analysisWriteJournal(this._analysisStorage(), this._sAnalysisJournalKey, [oEntry, ...oJournal.entries].sort((oBefore, oAfter) => oAfter.time - oBefore.time)))
				{
					this._analysisJournal(true);
					this._sAnalysisMessage = htMessage('Eintrag gespeichert.');
					for (const oInput of this.shadowRoot.querySelectorAll('[data-analysis-input]'))
					{
						oInput.value = '';
					}
				}
				else
				{
					this._sAnalysisMessage = htMessage('Speichern nicht möglich.');
				}
			}
			if (sAction === 'compare' && oHistory.result)
			{
				if (this._bAnalysisCompare)
				{
					this._bAnalysisCompare = false;
				}
				else
				{
					this._analysisCompare((oHistory.result.start + oHistory.result.end) / 2);
				}
			}
			if (sAction === 'compare-mid' && oHistory.result)
			{
				this._analysisCompare((oHistory.result.start + oHistory.result.end) / 2);
			}
			if (sAction === 'compare-entry' && oHistory.result)
			{
				const oJournalEntry = this._analysisJournal().entries[iDays];
				if (oJournalEntry)
				{
					this._analysisCompare(oJournalEntry.time);
				}
			}
			if (sAction === 'cancel')
			{
				oHistory.cancel();
			}
			if (sAction === 'range' && [1, 7, 30].includes(iDays) && oHistory.status !== 'loading' && this._sAnalysisCacheStatus !== 'restoring')
			{
				this._iAnalysisDays = iDays;
			}
			if (sAction === 'load' && oHistory.status !== 'loading' && this._sAnalysisCacheStatus !== 'restoring' && !this._bAnalysisExport)
			{
				this._sAnalysisExport = '';
				oHistory.load(this._oConfig, this._oHass, this._iAnalysisDays);
			}
			if (sAction === 'export-xlsx' && oHistory.result)
			{
				this._exportAnalysisXlsx();
				return;
			}
		}
		this._render();
	}
	// Never write on render, configuration changes or a HA state update.
	// Recheck the latest state and service metadata at the time of each click.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _changeParameter
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Validate current limits before making an explicitly enabled HA service call.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_changeParameter(sKey, iDirection)
	{
		if (!this._oConfig?.allow_controls || !this._oHass)
		{
			return;
		}
		const oData = deriveProcessData(this._oConfig, this._oHass);
		this._applyPending(oData);
		const oParameter = this._parameters(oData).get(sKey);
		const oChange = parameterChange(oParameter, iDirection);
		if (!oChange || this._oPending.has(oParameter.entity))
		{
			return;
		}
		const sEntity = oParameter.entity;
		this._oErrors.delete(sEntity);
		const oPending = { value: oChange.value, timer: null };
		const fnFail = (sMessage) =>
		{
			if (this._oPending.get(sEntity) !== oPending)
			{
				return;
			}
			clearTimeout(oPending.timer);
			this._oPending.delete(sEntity);
			this._oErrors.set(sEntity, sMessage);
			this._render();
		};
		oPending.timer = setTimeout(() => fnFail(htMessage('Keine Bestätigung von Home Assistant erhalten.')), 60000);
		this._oPending.set(sEntity, oPending);
		this._render();
		try
		{
			Promise.resolve(this._oHass.callService(oChange.domain, oChange.service, oChange.data))
				.catch(() => fnFail(htMessage('Home Assistant hat die Änderung abgelehnt.')));
		}
		catch (oError)
		{
			fnFail(htMessage('Home Assistant hat die Änderung abgelehnt.'));
		}
	}
	// Detect the native HA preview through composed ancestors, including slots
	// and shadow hosts. Never change the layout of HA's surrounding dialog.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _isEditorPreview
	// Date:         2026-12-29
	// Return Value: boolean
	// Comments:     Detect the native editor preview through composed ancestors.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_isEditorPreview()
	{
		let oNode = this;
		while (oNode)
		{
			if (['hui-card-preview', 'hui-dialog-edit-card'].includes(oNode.localName))
			{
				return true;
			}
			oNode = oNode.assignedSlot || oNode.parentElement || oNode.getRootNode()?.host || null;
		}
		return false;
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     connectedCallback
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Attach document handlers and periodic local refresh when mounted.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	connectedCallback()
	{
		this.toggleAttribute('data-editor-preview', this._isEditorPreview());
		this.ownerDocument.addEventListener('keydown', this._fnKeyboardFocus, true);
		this._iEnergyTimer = setInterval(() =>
		{
			if (this._oConfig?.show_energy_comparison || this._oAnalysisReport || this._bAnalysisOpen)
			{
				this._render();
			}
		}, 60000);
		this._render();
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     disconnectedCallback
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Detach listeners, timers and pending work when the card is removed.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	disconnectedCallback()
	{
		this.ownerDocument.removeEventListener('keydown', this._fnKeyboardFocus, true);
		clearInterval(this._iEnergyTimer);
		this._iEnergyTimer = null;
		this._oEnergyHistory.clear();
		this._oAnalysisHistory.clear();
		this._oAnalysisAnalyzed = null;
		this._oAnalysisReport = null;
		this._sAnalysisCacheKey = '';
		this._sAnalysisCacheStatus = '';
		this._iAnalysisCreated = null;
		this._sAnalysisUnit = '';
		this._oAnalysisCacheToken = null;
		this._bAnalysisOpen = false;
		this.removeAttribute('data-pointer-focus');
		for (const oPending of this._oPending.values())
		{
			clearTimeout(oPending.timer);
		}
		this._oPending.clear();
		this._sSnapshot = '';
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _openInfo
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Dispatch the native Home Assistant more-info event for an entity.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_openInfo(oEvent)
	{
		const sEntity = oEvent.target.closest?.('[data-entity]')?.dataset.entity;
		if (!sEntity)
		{
			return;
		}
		this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: sEntity }, bubbles: true, composed: true }));
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _render
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Run the render under the card's resolved synchronous language scope.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_render()
	{
		return htWithLanguage(htResolveLanguage(this._oConfig, this._oHass), () => this._renderLocalized());
	}

	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	// Function:     _renderLocalized
	// Date:         2026-12-29
	// Return Value: void
	// Comments:     Derive current process data, update the analysis state and patch the existing DOM.
	//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
	_renderLocalized()
	{
		if (!this._oConfig)
		{
			return;
		}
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
		const oAnalysis = this._oAnalysisHistory;
		if (oAnalysis.result !== this._oAnalysisAnalyzed)
		{
			this._oAnalysisAnalyzed = oAnalysis.result;
			this._oAnalysisReport = oAnalysis.result ? analyzeHistory(oAnalysis.result, oConfig, this._oHass) : null;
			this._bAnalysisCompare = false;
			this._oAnalysisComparison = null;
			if (this._oAnalysisReport)
			{
				this._iAnalysisCreated = Date.now();
				this._sAnalysisUnit = this._oHass?.config?.unit_system?.temperature || '°C';
				this._saveAnalysisCache();
			}
		}
		const bAnalysisStale = !!this._oAnalysisReport && Date.now() - this._oAnalysisReport.end >= 900000;
		const bAnalysis = oConfig.show_advisor && !this._isEditorPreview();
		const oAnalysisInventory = bAnalysis && this._bAnalysisOpen && oAnalysis.status === 'idle' ? analysisInventory(oConfig, this._oHass) : { entries: [], omitted: 0 };
		const oUi = bAnalysis && this._bAnalysisOpen ? {
			journal: this._analysisJournal(), showJournal: this._bAnalysisJournal, message: this._sAnalysisMessage, compare: this._bAnalysisCompare, split: this._iAnalysisSplit, comparison: this._oAnalysisComparison, hasReport: !!this._oAnalysisReport, exportBusy: this._bAnalysisExport, exportMessage: this._sAnalysisExport, cacheStatus: this._sAnalysisCacheStatus, created: this._iAnalysisCreated, tab: this._sAnalysisTab
		} : null;
		const sSnapshot = JSON.stringify([oData, sTheme, htResolveLanguage(oConfig, this._oHass), bAnalysis, oUi?.journal, oUi?.showJournal, oUi?.message, oUi?.exportBusy, oUi?.exportMessage, oUi?.cacheStatus, oUi?.created, oUi?.tab, oUi?.compare, oUi?.split, this._bAnalysisOpen, this._iAnalysisDays, this._bAnalysisSources, oAnalysis.status, oAnalysis.phase, oAnalysis.progress, oAnalysis.error, this._oAnalysisReport?.end, bAnalysisStale, oAnalysisInventory.entries.length, oAnalysisInventory.omitted]);
		if (sSnapshot === this._sSnapshot)
		{
			return;
		}
		this._sSnapshot = sSnapshot;
		const fnInfo = (oValue) => oValue?.entity ? ` data-entity="${escapeHtml(oValue.entity)}" role="button" tabindex="0"` : '';
		const sMarkup = htTemplate`<style>${CARD_CSS}</style><ha-card style="${escapeHtml(cardAppearance(oConfig, bDark))}"><div class="shell ${sTheme}${oConfig.animations === false ? ' no-animations' : ''}">
			<header class="header"><div class="advisor-title-group"><h2 class="title">${escapeHtml(oConfig.title || htText('Heizungsanlage'))}</h2>${bAnalysis ? renderAnalysisButton(this._bAnalysisOpen, oAnalysis.status) : ''}</div><div class="outdoor html-info"${fnInfo(oData.outdoor)}><small>Außentemperatur</small><span class="outdoor-value">${escapeHtml(formatValue(oData.outdoor))}</span></div></header>
			<div class="advisor-container">${bAnalysis && this._bAnalysisOpen ? renderAnalysisPanel(oAnalysis, this._oAnalysisReport, this._iAnalysisDays, this._bAnalysisSources, oAnalysisInventory, bAnalysisStale, oUi) : ''}</div>
			<div class="diagram-scroll" tabindex="0" aria-label="Anlagenschema">${renderTopology(oConfig, oData)}</div>
			${oConfig.show_legend ? htText('<div class="legend"><span><i class="supply-key"></i>Vorlauf</span><span><i class="return-key"></i>Rücklauf</span><span><i></i>Inaktive Leitungen</span><span>Farbige Symbole: aktiv; graue Symbole: inaktiv oder nicht überwacht; gelbes ?: unbekannt. Heizflächenfarbe und Ventilstellung aus lokaler Heizanforderung bzw. Schaltausgang; Teilströme nur bei nachgewiesenem Kreisfluss schematisch.</span></div>') : ''}
			</div></ha-card>`;
		updateMarkup(this.shadowRoot, sMarkup);
		if (bAnalysis && this._bAnalysisOpen && oAnalysis.status !== 'loading' && this._oAnalysisReport)
		{
			// Build each tab on first visit. Its DOM stays mounted when hidden.
			const oHost = this.shadowRoot.querySelector(`[data-analysis-visual-host="${this._sAnalysisTab}"]`);
			if (oHost)
			{
				mountAnalysisCharts(oHost, oAnalysis.result, this._oAnalysisReport, { config: oConfig, temperatureUnit: this._sAnalysisUnit || '°C' });
			}
		}
	}
}
