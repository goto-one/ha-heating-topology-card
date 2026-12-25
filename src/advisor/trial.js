import { finiteNumber } from '../core/helpers.js';
import { ADVISOR_DAY } from './history.js';
import { advisorTrialWindow } from './analysis.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Guided optimization: one user-confirmed trial, local browser journal.
// Never writes HA states or assumes that measured pump modulation is a setpoint.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export const TRIAL_SETTLE = ADVISOR_DAY;
export const TRIAL_OBSERVE = 2 * ADVISOR_DAY;
const iTrialMaxAge = 30 * ADVISOR_DAY;

export function advisorTrialSettings(oConfig, oHass)
{
	const oValues = {};
	for (const oC of oConfig.circuits || [])
		for (const sId of [oC.level_entity, oC.slope_entity, oC.room_target_entity].filter(Boolean))
		{
			const o = oHass?.states?.[sId];
			oValues[sId] = finiteNumber(sId.startsWith('climate.') ? o?.attributes?.temperature : o?.state);
		}
	return oValues;
}

export function advisorJournalKey(oConfig, oHass)
{
	// Scope by HA user and logical installation, not display/theme changes.
	const aIds = [Object.values(oConfig.entities || {}).filter(Boolean).sort(), (oConfig.circuits || []).map(o => [o.level_entity,o.slope_entity,o.room_target_entity,o.rooms.map(r => [r.temperature_entity,r.target_entity,r.emitters.map(e => [e.entity,e.switch_entity])])])];
	return 'heating-topology-advisor:v1:' + JSON.stringify([oHass?.user?.id || 'local', aIds]);
}

export function advisorReadJournal(oStorage, sKey)
{
	try
	{
		if (!oStorage) throw new Error('Storage unavailable');
		const o = JSON.parse(oStorage.getItem(sKey) || '{"active":null,"log":[]}');
		const fnBuckets=a=>Array.isArray(a)&&a.every(b=>b&&typeof b.key==='string'&&Number.isFinite(b.n)&&b.n>0&&Number.isFinite(b.sum));
		const t=o?.active;
		if (!o || !Array.isArray(o.log) || o.log.some(v=>!v||typeof v.label!=='string'||!Number.isFinite(v.ended)) || (t && (!['prepared','observing','reviewed'].includes(t.phase)||!['level','pump'].includes(t.kind)||typeof t.label!=='string'||!Number.isFinite(t.from)||!Number.isFinite(t.to)||!Number.isFinite(t.prepared)||(t.phase!=='prepared'&&!Number.isFinite(t.confirmed))||!t.settings||typeof t.settings!=='object'||!Array.isArray(t.baseline?.rooms)||!t.baseline.rooms.every(r=>r&&typeof r.id==='string'&&fnBuckets(r.buckets))||!fnBuckets(t.baseline.flow)||(t.result?.rooms&&!Array.isArray(t.result.rooms))))) throw new Error('Invalid journal');
		const p=o.pump;
		const pump=p&&Number.isFinite(p.value)&&p.value>0&&p.value<=100&&Number.isFinite(p.since)&&Number.isFinite(p.recorded)&&p.since<=p.recorded?p:null;
		return { available:true, active:o.active || null, log:o.log.slice(0,12), pump };
	}
	catch { return { available:false, active:null, log:[] }; }
}

export function advisorWriteJournal(oStorage, sKey, oJournal)
{
	try { oStorage.setItem(sKey, JSON.stringify({ active:oJournal.active, log:oJournal.log.slice(0,12), pump:oJournal.pump||null })); return true; }
	catch { return false; }
}

export function advisorSettingsMatch(oTrial, oConfig, oHass, bAfter)
{
	const oExpected = { ...oTrial.settings };
	if (bAfter && oTrial.kind === 'level') oExpected[oTrial.entity] = oTrial.to;
	const oCurrent = advisorTrialSettings(oConfig,oHass);
	return Object.keys(oExpected).length === Object.keys(oCurrent).length && Object.keys(oExpected).every(s => Number.isFinite(oExpected[s]) && oExpected[s] === oCurrent[s]);
}

export function advisorPrepareTrial(oResult, oReport, oConfig, oHass, oChoice, iNow = Date.now())
{
	if (oChoice.stable!==true || !oResult || !oReport || oReport.end !== oResult.end || iNow - oResult.end >= 900000 || (oReport.criticalOmitted ?? oReport.omitted) || oResult.end - oResult.start < 3*ADVISOR_DAY) return null;
	const oSettings = advisorTrialSettings(oConfig,oHass);
	if (!Object.keys(oSettings).length || Object.values(oSettings).some(v => !Number.isFinite(v))) return null;
	let oTrial;
	if (oChoice.kind === 'level')
	{
		const oCurve = oReport.curves[oChoice.index], oCircuit = oConfig.circuits[oChoice.index];
		if (!oCircuit || oCurve?.kind !== 'proposal' || !Number.isFinite(oCurve.candidate) || oSettings[oCircuit.level_entity] !== oCurve.current) return null;
		oTrial = { kind:'level', label:oCircuit.name + ' · Niveau', entity:oCircuit.level_entity, from:oCurve.current, to:oCurve.candidate, unit:'K' };
	}
	else if (oChoice.kind === 'pump')
	{
		const dFrom = finiteNumber(oChoice.from), dTo = finiteNumber(oChoice.to);
		// User-chosen test only. Device-specific limits are not discoverable.
		if (!Number.isFinite(dFrom) || !Number.isFinite(dTo) || dFrom <= 0 || dTo <= 0 || dFrom > 100 || dTo > 100 || Math.abs(dTo-dFrom) > 5 || dTo === dFrom || oReport.hydraulic.hours < 24) return null;
		oTrial = { kind:'pump', label:'Heizkreispumpe · manueller Test', from:dFrom, to:dTo, unit:'%' };
	}
	else return null;
	const oBaseline = advisorTrialWindow(oResult,oConfig,oHass,oResult.end-3*ADVISOR_DAY,oResult.end,oSettings);
	if (!oBaseline || oBaseline.rooms.filter(r=>r.hours>=24).length < 2 || (oTrial.kind === 'pump' && oBaseline.flowHours < 24)) return null;
	return { ...oTrial, phase:'prepared', prepared:iNow, confirmed:null, settings:oSettings, baseline:oBaseline, result:null };
}

export function advisorConfirmTrial(oTrial,oConfig,oHass,iNow=Date.now())
{
	if (oTrial?.phase !== 'prepared' || iNow < oTrial.prepared || iNow-oTrial.prepared > ADVISOR_DAY || !advisorSettingsMatch(oTrial,oConfig,oHass,true)) return null;
	return { ...oTrial, phase:'observing', confirmed:iNow };
}

function trialMatched(aOld,aNew)
{
	const oNew = new Map(aNew.map(o=>[o.key,o]));
	let n=0, dA=0, dB=0, dColdA=0, dColdB=0;
	for (const a of aOld)
	{
		const b=oNew.get(a.key);
		if (!b) continue;
		const w=Math.min(a.n,b.n);
		if (!(w>0)) continue;
		n+=w; dA+=w*a.sum/a.n; dB+=w*b.sum/b.n; dColdA+=w*(a.cold||0)/a.n; dColdB+=w*(b.cold||0)/b.n;
	}
	return n ? { hours:n/4, before:dA/n, after:dB/n, coldBefore:dColdA/n, coldAfter:dColdB/n } : { hours:0,before:null,after:null,coldBefore:null,coldAfter:null };
}

export function advisorReviewTrial(oTrial,oResult,oConfig,oHass,iNow=Date.now())
{
	if (oTrial?.phase !== 'observing') return null;
	const iStart=oTrial.confirmed+TRIAL_SETTLE, iEnd=iStart+TRIAL_OBSERVE;
	if (!advisorSettingsMatch(oTrial,oConfig,oHass,true)) return { status:'invalid', reason:'Weitere Heizkurvenparameter oder der Testwert wurden verändert. Kein belastbarer Vergleich möglich.' };
	if (iNow < iEnd) return { status:'waiting', reason:'24 Stunden Einlaufzeit und mindestens 48 Stunden Messzeit abwarten.' };
	if (iNow-oTrial.confirmed > iTrialMaxAge) return { status:'invalid', reason:'Versuch älter als 30 Tage. Neuen Ausgangszustand erfassen.' };
	if (!oResult || oResult.start > iStart || oResult.end < iEnd) return { status:'waiting', reason:'Bitte eine frische 7- oder 30-Tage-Analyse mit vollständiger Beobachtungsphase starten.' };
	// Match the available post-settling interval to the baseline. Longer
	// observation can provide additional comparable weather/time groups.
	const oSettings={...oTrial.settings}; if(oTrial.kind==='level')oSettings[oTrial.entity]=oTrial.to;
	const oAfter=advisorTrialWindow(oResult,oConfig,oHass,iStart,oResult.end,oSettings);
	if (!oAfter) return { status:'invalid', reason:'Historische Einstellungen oder wesentliche Daten sind lückenhaft bzw. nicht unverändert. Versuch nicht bewertbar.' };
	const aOld=oTrial.baseline.rooms.filter(r=>r.hours>=24);
	const aRooms=aOld.map(r=>({name:r.name,...trialMatched(r.buckets,oAfter.rooms.find(t=>t.id===r.id)?.buckets || [])}));
	const oFlow=trialMatched(oTrial.baseline.flow,oAfter.flow);
	const aValid=aRooms.filter(r=>r.hours>=24);
	const oMetrics={rooms:aRooms,flow:oFlow,burnerBefore:oTrial.baseline.burner,burnerAfter:oAfter.burner,gasBefore:oTrial.baseline.gas,gasAfter:oAfter.gas, electricityBefore:oTrial.baseline.electricity,electricityAfter:oAfter.electricity, beforeOutdoor:oTrial.baseline.outdoor,afterOutdoor:oAfter.outdoor, beforeHours:oTrial.baseline.hours,afterHours:oAfter.hours};
	if (aValid.length<2 || aValid.length!==aOld.length || (oTrial.kind==='pump'&&oFlow.hours<24)) return {status:'waiting',reason:'Noch zu wenige vergleichbare Messstunden bei ähnlicher Außentemperatur, Tageszeit und gleichen Raum-Sollwerten. Länger beobachten; bei Komfortverlust zurückstellen.',...oMetrics};
	if (aValid.some(r=>(r.after<-.5 && r.after<r.before-.3) || r.coldAfter-r.coldBefore>=.2)) return {status:'revert',reason:'Mindestens ein Referenzraum ist messbar kälter und unter Soll. Vorherigen Wert manuell wiederherstellen und alle Räume prüfen.',...oMetrics};
	if (oTrial.kind==='pump' && oTrial.to>oTrial.from && !aValid.some(r=>r.before<-.3&&r.after-r.before>=.3)) return {status:'review',recommendation:'reconsider',reason:'Durch die höhere Pumpeneinstellung ist in den vergleichbaren Referenzräumen kein deutlicher Komfortgewinn erkennbar. Wenn auch die nicht überwachten Räume nicht profitieren, den vorherigen Wert wiederherstellen. Durchfluss allein ist kein Effizienznachweis.',...oMetrics};
	if (oTrial.kind==='pump' && oFlow.after<oFlow.before*.95) return {status:'review',recommendation:'inspect',reason:'Der vergleichbare Durchfluss ist gesunken. Hydraulik und Komfort prüfen; ohne Rücklauf- und Lastvergleich kein sicherer Effizienzgewinn.',...oMetrics};
	return {status:'review',recommendation:'keep-provisional',reason:'Kein deutlicher mittlerer Komfortverlust in den vergleichbaren Referenzdaten erkannt. Testwert vorläufig beibehalten, wenn alle Räume angenehm bleiben. Verbrauchswerte sind nicht witterungsbereinigt; eine Einsparung ist nicht nachgewiesen.',...oMetrics};
}

export function advisorFinishTrial(oJournal,sDecision,iNow=Date.now())
{
	if (!oJournal.active || !['kept','reverted','cancelled'].includes(sDecision)) return oJournal;
	const o = oJournal.active;
	const pump=o.kind==='pump'?(sDecision==='cancelled'?null:sDecision==='kept'?{value:o.to,since:o.confirmed,recorded:iNow}:{value:o.from,since:iNow,recorded:iNow}):oJournal.pump;
	return {...oJournal,pump,active:null,log:[{kind:o.kind,label:o.label,entity:o.entity||'',from:o.from,to:o.to,unit:o.unit,prepared:o.prepared,confirmed:o.confirmed,ended:iNow,decision:sDecision,result:o.result?.status || '',reason:o.result?.reason || '',metrics:o.result||null},...oJournal.log].slice(0,12)};
}

// Avoid immediately suggesting the same previously measured comfort loss.
export function advisorRejectedProposal(oJournal,oCurve,iNow=Date.now())
{
	if(!oCurve)return null;
	return oJournal?.log?.find(o=>o.kind==='level'&&o.entity===oCurve?.entity&&o.from===oCurve.current&&o.to===oCurve.candidate&&o.decision==='reverted'&&o.result==='revert'&&iNow-o.ended<30*ADVISOR_DAY) || null;
}
