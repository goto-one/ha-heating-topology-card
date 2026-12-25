import { finiteNumber } from '../core/helpers.js';
import { parseBinary, flowLitresPerHour } from '../process-data/entities.js';
import { advisorAt, advisorValid, ADVISOR_DAY } from './history.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Heating Advisor: deterministic, conservative analysis of historical states.
// A 15-minute grid prevents frequent sensor updates from weighting the result.
// Missing data are never interpreted as zero or as inactive heating.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
const iAdvisorStep = 900000;
const fnAdvisorMean = a => a.length ? a.reduce((dSum, dValue) => dSum + dValue, 0) / a.length : null;
const fnAdvisorRound = (d, i = 1) => Number.isFinite(d) ? Number(d.toFixed(i)) : null;
const fnAdvisorNum = o => advisorValid(o) ? finiteNumber(o.state) : null;
const fnAdvisorTemp = (o, sField, sDefault) =>
{
	if (!advisorValid(o)) return null;
	const d = sField ? o[sField] : finiteNumber(o.state);
	const sUnit = (sField ? o.tempUnit : o.unit) || sDefault;
	if (!Number.isFinite(d)) return null;
	const dC = ['°F', 'F'].includes(sUnit) ? (d - 32) / 1.8 : ['°C', 'C'].includes(sUnit) ? d : null;
	return dC !== null && dC >= -60 && dC <= 120 ? dC : null;
};

function advisorRoomSource(oRoom, sKind)
{
	const sExplicit = sKind === 'actual' ? oRoom.temperature_entity : oRoom.target_entity;
	if (sExplicit) return { id: sExplicit, field: sKind === 'target' && sExplicit.startsWith('climate.') ? 'target' : sKind === 'actual' && sExplicit.startsWith('climate.') ? 'actual' : '' };
	const aClimate = (oRoom.emitters || []).filter(o => o.entity?.startsWith('climate.'));
	const oClimate = aClimate.find(o => o.type === 'radiator') || aClimate[0];
	return oClimate ? { id: oClimate.entity, field: sKind } : null;
}

function advisorStable(aValues)
{
	return aValues.length > 0 && aValues.every(d => Number.isFinite(d) && Math.abs(d - aValues[0]) < 1e-6);
}

// Require a constant value throughout a historical interval, not merely
// equal endpoints (a schedule may have changed and returned in between).
function advisorConstant(oResult, sId, iFrom, iTo, fnValue, dExpected)
{
	const aPoints = oResult.history.get(sId) || [];
	const oOpening = advisorAt(aPoints, iFrom);
	if (!Number.isFinite(dExpected) || !Number.isFinite(fnValue(oOpening)) || Math.abs(fnValue(oOpening) - dExpected) > 1e-6) return false;
	let iLow = 0, iHigh = aPoints.length;
	while (iLow < iHigh)
	{
		const iMid = (iLow + iHigh) >>> 1;
		if (aPoints[iMid].time <= iFrom) iLow = iMid + 1; else iHigh = iMid;
	}
	for (let i = iLow; i < aPoints.length && aPoints[i].time <= iTo; i++)
	{
		const dValue = fnValue(aPoints[i]);
		if (!Number.isFinite(dValue) || Math.abs(dValue - dExpected) > 1e-6) return false;
	}
	return true;
}

// A candidate value is exactly one supported device step, never an arbitrary
// value. No writes, even when the existing card allows setpoint controls.
function advisorLevelCandidate(oHass, sId, dHistoric)
{
	const o = oHass?.states?.[sId];
	if (!o || !Number.isFinite(dHistoric) || Math.abs((finiteNumber(o.state) ?? Infinity) - dHistoric) > 1e-6) return null;
	const a = o.attributes || {};
	const dMin = finiteNumber(a.min), dMax = finiteNumber(a.max), dStep = finiteNumber(a.step);
	if (![dMin, dMax, dStep].every(Number.isFinite) || dStep <= 0 || dStep > 1 || dMin >= dMax || dHistoric > dMax || dHistoric < dMin) return null;
	if (!['K', '°C', ''].includes(String(a.unit_of_measurement ?? ''))) return null;
	const dNext = Number((dMin + (Math.ceil((dHistoric - dMin) / dStep - 1e-8) - 1) * dStep).toFixed(8));
	return dNext >= dMin && dNext < dHistoric ? dNext : null;
}

function advisorBinaryAt(oPoint, oConfig, sKey)
{
	if (!advisorValid(oPoint)) return null;
	const oS = oConfig.states || {};
	const b = parseBinary(oPoint.state, oS[`${sKey}_active`], oS[`${sKey}_inactive`]);
	if (b !== null || sKey !== 'heating_enabled' || oS.heating_enabled_active || oS.heating_enabled_inactive) return b;
	if (oPoint.vicareMode === 'heating' || oPoint.state === 'heat') return true;
	if (oPoint.vicareMode === 'standby' || ['off','cool'].includes(oPoint.state)) return false;
	return null;
}

function advisorBurnerMetrics(oResult, oConfig)
{
	const sBurner = oConfig.entities.burner;
	const sMod = oConfig.entities.burner_modulation;
	const aPoints = oResult.history.get(sBurner) || oResult.history.get(sMod) || [];
	let bLast = null, iStarted = null, iStarts = 0, iRun = 0, iKnown = 0, iLastTime = oResult.start;
	const aCycles = [];
	for (const oPoint of aPoints)
	{
		const iTime = Math.max(iLastTime, Math.min(oPoint.time, oResult.end));
		if (bLast !== null) iKnown += iTime - iLastTime;
		if (bLast === true) iRun += iTime - iLastTime;
		const dMod = fnAdvisorNum(oPoint);
		const bOn = sBurner ? advisorBinaryAt(oPoint, oConfig, 'burner') : dMod === null || dMod < 0 || dMod > 100 || oPoint.unit !== '%' ? null : dMod > 0;
		// Chunk sentinel and initial state at the same timestamp are boundaries,
		// not real transitions. Count only observed OFF -> ON edges.
		if (bOn === true && bLast === false) { iStarts++; iStarted = iTime; }
		if (bOn === false && bLast === true && iStarted !== null) aCycles.push(iTime - iStarted);
		if (bOn !== true) iStarted = null;
		bLast = bOn;
		iLastTime = iTime;
	}
	if (bLast !== null) iKnown += oResult.end - iLastTime;
	if (bLast === true) iRun += oResult.end - iLastTime;
	return { starts: iKnown > 0 ? iStarts : null, runtime: iKnown > 0 ? fnAdvisorRound(iRun / 3600000, 2) : null, cycleMinutes: fnAdvisorRound(aCycles.length ? fnAdvisorMean(aCycles) / 60000 : null), cycles: aCycles.length, coverage: fnAdvisorRound(iKnown / (oResult.end - oResult.start) * 100, 0), includesStorage: true };
}

function advisorCounter(oResult, sId)
{
	const aPoints = oResult.history.get(sId) || [];
	let dSum = 0, oPrevious = null, iPairs = 0, iResets = 0;
	let sUnit = '';
	for (const o of aPoints)
	{
		const d = fnAdvisorNum(o);
		if (d === null || d < 0 || !o.unit) { oPrevious = null; continue; }
		if (sUnit && sUnit !== o.unit) return null;
		sUnit = o.unit;
		if (oPrevious !== null)
		{
			if (d >= oPrevious) { dSum += d - oPrevious; iPairs++; }
			else iResets++;
		}
		oPrevious = d;
	}
	return iPairs ? { increase: fnAdvisorRound(dSum, 3), unit: sUnit, resets: iResets } : null;
}

export function analyzeAdvisor(oResult, oConfig, oHass)
{
	const oE = oConfig.entities;
	const sTempUnit = oHass?.config?.unit_system?.temperature || '°C';
	const fnAt = (sId, iTime) => advisorAt(oResult.history.get(sId), iTime);
	const fnTemp = (sId, sField, iTime) => fnAdvisorTemp(fnAt(sId, iTime), sField, sTempUnit);
	const aWindows = oResult.inventory.entries.filter(o => o.roles.includes('window')).map(o => o.id);
	const aSolar = oResult.inventory.entries.filter(o => o.roles.includes('solar')).map(o => o.id);
	const aHydraulic = [], aOutdoor = [];
	const aCircuits = oConfig.circuits.map(oCircuit => ({ config: oCircuit, rooms: oCircuit.rooms.map(oRoom => ({ name: oRoom.name, actual: advisorRoomSource(oRoom, 'actual'), target: advisorRoomSource(oRoom, 'target'), deviations: [], days: new Set(), nights: 0, nightDeviations: [], emitters:oRoom.emitters, coldSlots:0, demandKnown:0, demandActive:0 })), levels: [], slopes: [], roomTargets: [], outdoor: [], slots: 0 }));
	let iSlots = 0, iHeating = 0, iStorage = 0, iUnknownRoute = 0, iWindow = 0, iSolar = 0, iUnknownWindow = 0;
	let oHour;
	try { oHour = new Intl.DateTimeFormat('en-GB', { timeZone: oHass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone, hour: 'numeric', hourCycle: 'h23' }); }
	catch { oHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: 'numeric', hourCycle: 'h23' }); }
	for (let iTime = oResult.start + iAdvisorStep; iTime <= oResult.end; iTime += iAdvisorStep)
	{
		iSlots++;
		const bCharge = advisorBinaryAt(fnAt(oE.charge, iTime), oConfig, 'charge');
		const bHeating = advisorBinaryAt(fnAt(oE.heating_enabled, iTime), oConfig, 'heating_enabled');
		const dOutside = fnTemp(oE.outdoor, '', iTime);
		if (dOutside !== null) aOutdoor.push(dOutside);
		if (bCharge === true) { iStorage++; continue; }
		if (bCharge !== false) { iUnknownRoute++; continue; }
		const oFlow = fnAt(oE.flow, iTime), oPump = fnAt(oE.pump_modulation, iTime);
		const dFlow = flowLitresPerHour({ value: fnAdvisorNum(oFlow), unit: oFlow?.unit });
		const dPump = fnAdvisorNum(oPump);
		const dSupply = fnTemp(oE.supply, '', iTime), dReturn = fnTemp(oE.return, '', iTime);
		if (dFlow !== null && dFlow > 5 && dPump !== null && dPump > 0 && dPump <= 100 && oPump.unit === '%')
		{
			const dDelta = dSupply !== null && dReturn !== null && dSupply >= dReturn ? dSupply - dReturn : null;
			aHydraulic.push({ flow: dFlow / 1000, pump: dPump, delta: dDelta, power: dDelta !== null ? 1.163 * dFlow / 1000 * dDelta : null, outside: dOutside });
		}
		// Curve guidance needs explicit heating permission and a known route.
		if (bHeating !== true || dOutside === null || dOutside > 15) continue;
		iHeating++;
		const aWindowStates = aWindows.map(sId => advisorBinaryAt(fnAt(sId, iTime), oConfig, 'window'));
		if (aWindowStates.includes(true)) { iWindow++; continue; }
		if (aWindowStates.includes(null)) iUnknownWindow++;
		const bSunny = aSolar.some(sId => { const o = fnAt(sId, iTime); return ['W/m²','W/m2'].includes(o?.unit) && fnAdvisorNum(o) > 150; });
		if (bSunny) { iSolar++; continue; }
		const bNight = Number(oHour.format(iTime)) < 6;
		for (const oC of aCircuits)
		{
			oC.slots++;
			oC.levels.push(fnAdvisorNum(fnAt(oC.config.level_entity, iTime)));
			oC.slopes.push(fnAdvisorNum(fnAt(oC.config.slope_entity, iTime)));
			const sRoomSet = oC.config.room_target_entity;
			oC.roomTargets.push(fnTemp(sRoomSet, sRoomSet?.startsWith('climate.') ? 'target' : '', iTime));
			oC.outdoor.push(dOutside);
			for (const oRoom of oC.rooms)
			{
				if (!oRoom.actual || !oRoom.target) continue;
				const oA = fnAt(oRoom.actual.id, iTime), oT = fnAt(oRoom.target.id, iTime);
				if ([oA, oT].some(o => ['off','cool','heat_cool'].includes(o?.state))) continue;
				const dA = fnAdvisorTemp(oA, oRoom.actual.field, sTempUnit), dT = fnAdvisorTemp(oT, oRoom.target.field, sTempUnit);
				// Allow target changes, but exclude the first two hours following one.
				if (dA === null || dT === null || dT < 12 || dT > 30 || !advisorConstant(oResult, oRoom.target.id, iTime - 7200000, iTime, o => fnAdvisorTemp(o, oRoom.target.field, sTempUnit), dT)) continue;
				oRoom.deviations.push(dA - dT);
				if (dA-dT<-.3)
				{
					oRoom.coldSlots++;
					const aDemand=[];
					for (const oEmitter of oRoom.emitters || [])
					{
						const sOutput=oEmitter.switch_entity || (oEmitter.entity?.startsWith('switch.') ? oEmitter.entity : '');
						if (sOutput) { const o=fnAt(sOutput,iTime); if(advisorValid(o)) aDemand.push(parseBinary(o.state,oEmitter.active_value,oEmitter.inactive_value)); }
						else if(oEmitter.entity?.startsWith('climate.')) { const o=fnAt(oEmitter.entity,iTime); if(advisorValid(o)) aDemand.push(o.action==='heating'?true:['idle','off'].includes(o.action)?false:null); }
					}
					if(aDemand.includes(true)) { oRoom.demandKnown++; oRoom.demandActive++; }
					else if(aDemand.length&&aDemand.every(v=>v===false)) oRoom.demandKnown++;
				}
				oRoom.days.add(Math.floor(iTime / ADVISOR_DAY));
				if (bNight) { oRoom.nights++; oRoom.nightDeviations.push(dA - dT); }
			}
		}
	}
	const aCurve = aCircuits.map(oC =>
	{
		const aRooms = oC.rooms.map(o => ({ name: o.name, mean: fnAdvisorRound(fnAdvisorMean(o.deviations), 2), hours: o.deviations.length / 4, days: o.days.size, nights: o.nights / 4, nightMean: fnAdvisorRound(fnAdvisorMean(o.nightDeviations), 2), warm: o.deviations.length ? o.deviations.filter(d => d >= .3).length / o.deviations.length : 0, cold: o.deviations.length ? o.deviations.filter(d => d < -.3).length / o.deviations.length : 0, coldDemandKnown:o.coldSlots?o.demandKnown/o.coldSlots:0, coldDemand:o.demandKnown?o.demandActive/o.demandKnown:0 }));
		const aEligible = aRooms.filter(o => o.hours >= 24 && o.days >= 3 && o.nights >= 6 && o.hours * 4 >= oC.slots * .65);
		const aBound = oC.rooms.filter(o => o.actual && o.target);
		const iBound = aBound.length;
		const iUniqueActual = new Set(aBound.map(o => `${o.actual.id}:${o.actual.field}`)).size;
		let sReason = 'Noch nicht genügend vergleichbare Raumdaten: mindestens zwei Referenzräume, 24 Stunden je Raum an mindestens drei Tagen, davon sechs Nachtstunden, mit stabilen Sollwerten.';
		let sKind = 'insufficient', dCurrent = null, dCandidate = null;
		if (aEligible.length >= 2 && aEligible.length === iBound && iUniqueActual === iBound && iBound >= Math.ceil(oC.rooms.length * .6) && (oResult.inventory.criticalOmitted ?? oResult.inventory.omitted) === 0 && iHeating >= iSlots * .35 && iUnknownWindow <= iHeating * .2)
		{
			if (aEligible.some(o => o.cold >= .3) && aEligible.some(o => o.warm >= .5))
			{
				sKind = 'distribution'; sReason = 'Einige Referenzräume bleiben zu kalt, andere zu warm. Zuerst Heizflächen, Ventile und hydraulische Verteilung prüfen; keine globale Kurvenänderung.';
			}
			else if (aEligible.every(o => o.mean >= .5 && o.nightMean >= .3 && o.warm >= .75 && o.cold <= .05))
			{
				sKind = 'observe'; sReason = 'Alle auswertbaren Referenzräume sind über längere Zeit wärmer als ihr Sollwert. Für einen konkreten Testschritt müssen Niveau, Neigung und Heizkreis-Raumsoll historisch stabil und der aktuelle Niveauwert mit gültigen Grenzen bekannt sein.';
				if (advisorStable(oC.levels) && advisorStable(oC.slopes) && advisorStable(oC.roomTargets) &&
					advisorConstant(oResult, oC.config.level_entity, oResult.start, oResult.end, fnAdvisorNum, oC.levels[0]) &&
					advisorConstant(oResult, oC.config.slope_entity, oResult.start, oResult.end, fnAdvisorNum, oC.slopes[0]) &&
					advisorConstant(oResult, oC.config.room_target_entity, oResult.start, oResult.end, o => fnAdvisorTemp(o, oC.config.room_target_entity?.startsWith('climate.') ? 'target' : '', sTempUnit), oC.roomTargets[0]))
				{
					dCurrent = oC.levels[0]; dCandidate = advisorLevelCandidate(oHass, oC.config.level_entity, dCurrent);
					const dCurrentSlope = finiteNumber(oHass?.states?.[oC.config.slope_entity]?.state);
					const oRoomState = oHass?.states?.[oC.config.room_target_entity];
					const dCurrentRoom = fnAdvisorTemp(oRoomState && { state: String(oRoomState.state), unit: oRoomState.attributes?.unit_of_measurement, target: finiteNumber(oRoomState.attributes?.temperature), tempUnit: oRoomState.attributes?.temperature_unit }, oC.config.room_target_entity?.startsWith('climate.') ? 'target' : '', sTempUnit);
					if (dCurrentSlope !== oC.slopes[0] || dCurrentRoom !== oC.roomTargets[0]) dCandidate = null;
					if (dCandidate !== null)
					{
						sKind = 'proposal'; sReason = 'Alle auswertbaren Referenzräume waren überwiegend mindestens 0,3 K zu warm. Testweise das Niveau um einen zulässigen Schritt senken, Neigung und Pumpe belassen. Komfort auch in nicht überwachten Räumen kontrollieren; nach 24 Stunden Einlaufzeit und mindestens 48 Stunden Beobachtung erneut bewerten. Kein Nachweis einer Einsparung.';
					}
				}
			}
			else if (aEligible.some(o => o.cold >= .3)) { sKind = 'observe'; sReason = 'Referenzräume unterschreiten regelmäßig ihre Solltemperatur. Wärmebedarf und Verteilung prüfen; noch keine sichere globale Einstelländerung.'; }
			else { sKind = 'stable'; sReason = 'Aus den Referenzräumen ergibt sich derzeit kein eindeutiger Bedarf für eine Heizkurvenänderung.'; }
		}
		// Name the missing inputs instead of treating manual radiators as cold.
		const aRoomDetails = aRooms.map((o, i) => ({ ...o, actualId: oC.rooms[i].actual?.id || '', targetId: oC.rooms[i].target?.id || '', eligible: aEligible.includes(o), missing: !oC.rooms[i].actual ? 'Isttemperatur nicht zugeordnet' : !oC.rooms[i].target ? 'Solltemperatur nicht zugeordnet' : !o.hours ? 'Keine gültige Ist-/Soll-Historie oder keine stabilen Sollwerte' : !aEligible.includes(o) ? 'Zu wenig vergleichbare Messzeit' : '' }));
		return { name: oC.config.name, entity: oC.config.level_entity, rooms: aRoomDetails, eligible: aEligible.length, total: oC.rooms.length, kind: sKind, reason: sReason, current: dCurrent, candidate: dCandidate };
	});
	const aDelta = aHydraulic.filter(o => o.delta !== null);
	const oGroups = new Map();
	for (const o of aHydraulic)
	{
		const iBin = Math.min(95, Math.floor(o.pump / 5) * 5);
		if (!oGroups.has(iBin)) oGroups.set(iBin, []);
		oGroups.get(iBin).push(o);
	}
	const aGroups = [...oGroups].sort(([iA], [iB]) => iA - iB).map(([iBin, a]) => ({ min: iBin, max: iBin + 5, hours: a.length / 4, flow: fnAdvisorRound(fnAdvisorMean(a.map(o => o.flow)), 3), outdoor: fnAdvisorRound(fnAdvisorMean(a.map(o => o.outside).filter(Number.isFinite))), delta: fnAdvisorRound(fnAdvisorMean(a.map(o => o.delta).filter(Number.isFinite))) }));
	const oHydraulic = { hours: aHydraulic.length / 4, pump: fnAdvisorRound(fnAdvisorMean(aHydraulic.map(o => o.pump))), flow: fnAdvisorRound(fnAdvisorMean(aHydraulic.map(o => o.flow)), 3), delta: fnAdvisorRound(fnAdvisorMean(aDelta.map(o => o.delta))), power: fnAdvisorRound(fnAdvisorMean(aDelta.map(o => o.power)), 2), thermalHours: aDelta.length / 4, groups: aGroups, reason: aHydraulic.length ? 'Gemessene Modulation und Durchfluss sind keine gespeicherten Pumpen-Sollwerte. Ein Vergleich manuell dokumentierter Sollwertphasen bei ähnlicher Witterung und Wärmeanforderung ist nötig. Keine konkrete Drehzahl ableitbar.' : 'Keine ausreichenden historischen Messwerte aus eindeutigem Heizbetrieb.' };
	const aSources = oResult.inventory.entries.map(o => { const a = (oResult.history.get(o.id) || []).filter(oPoint => !oPoint.synthetic); const oLast = a.at(-1); return { ...o, points: a.length, valid: a.some(advisorValid), last: advisorValid(oLast) ? `${oLast.state}${oLast.unit ? ' ' + oLast.unit : ''}` : '—' }; });
	return { start: oResult.start, end: oResult.end, slots: iSlots, heating: iHeating / 4, storage: iStorage / 4, unknown: iUnknownRoute / 4, windows: iWindow / 4, windowSources: aWindows.length, unknownWindow: iUnknownWindow / 4, solar: iSolar / 4, solarSources: aSolar.length, outdoor: fnAdvisorRound(fnAdvisorMean(aOutdoor)), burner: advisorBurnerMetrics(oResult, oConfig), hydraulic: oHydraulic, curves: aCurve, sources: aSources, omitted: oResult.inventory.omitted, criticalOmitted: oResult.inventory.criticalOmitted ?? oResult.inventory.omitted, gas: advisorCounter(oResult, oE.gas_today), electricity: advisorCounter(oResult, oE.electricity_today) };
}

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Trial window: only aggregate comparable samples, no raw history persisted.
// Same 2 K outdoor bin, 6-hour local time bin and exact room target.
// Counter increases are contextual only; no weather-normalized savings claim.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function advisorTrialWindow(oResult,oConfig,oHass,iFrom,iTo,oSettings)
{
	if (!oResult || iFrom<oResult.start || iTo>oResult.end || iTo-iFrom<2*ADVISOR_DAY || (oResult.inventory.criticalOmitted ?? oResult.inventory.omitted)) return null;
	const sTempUnit=oHass?.config?.unit_system?.temperature || '°C';
	for (const [sId,dExpected] of Object.entries(oSettings))
		if (!advisorConstant(oResult,sId,iFrom,iTo-1,o=>sId.startsWith('climate.') ? (advisorValid(o)?o.target:null) : fnAdvisorNum(o),dExpected)) return null;
	const oE=oConfig.entities, fnAt=(s,t)=>advisorAt(oResult.history.get(s),t);
	const aWindows=oResult.inventory.entries.filter(o=>o.roles.includes('window')).map(o=>o.id);
	const aSolar=oResult.inventory.entries.filter(o=>o.roles.includes('solar')).map(o=>o.id);
	const aRooms=[]; const oSeen=new Set();
	for(const [i,oC] of oConfig.circuits.entries()) for(const oR of oC.rooms)
	{
		const a=advisorRoomSource(oR,'actual'), b=advisorRoomSource(oR,'target');
		if(!a||!b||oSeen.has(a.id+':'+a.field)) continue;
		oSeen.add(a.id+':'+a.field);
		aRooms.push({id:JSON.stringify([i,a,b]),name:oR.name,a,b,buckets:new Map(),n:0});
	}
	let oHour;
	try { oHour=new Intl.DateTimeFormat('en-GB',{timeZone:oHass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone,hour:'numeric',hourCycle:'h23'}); } catch { return null; }
	const oFlow=new Map(), aOutside=[]; let iFlow=0;
	const fnAdd=(m,k,v,bCold=false)=>{ const o=m.get(k)||{key:k,n:0,sum:0,cold:0};o.n++;o.sum+=v;if(bCold)o.cold++;m.set(k,o); };
	for(let t=iFrom+iAdvisorStep;t<iTo;t+=iAdvisorStep)
	{
		const dOutside=fnAdvisorTemp(fnAt(oE.outdoor,t),'',sTempUnit);
		if(Number.isFinite(dOutside))aOutside.push(dOutside);
		if(dOutside===null || dOutside>15 || advisorBinaryAt(fnAt(oE.charge,t),oConfig,'charge')!==false || advisorBinaryAt(fnAt(oE.heating_enabled,t),oConfig,'heating_enabled')!==true)continue;
		if(aWindows.some(s=>advisorBinaryAt(fnAt(s,t),oConfig,'window')!==false))continue;
		if(aSolar.some(s=>{const o=fnAt(s,t);return ['W/m²','W/m2'].includes(o?.unit)&&fnAdvisorNum(o)>150;}))continue;
		const sWeather=`${Math.floor(dOutside/2)}:${Math.floor(Number(oHour.format(t))/6)}`;
		const oF=fnAt(oE.flow,t),dF=flowLitresPerHour({value:fnAdvisorNum(oF),unit:oF?.unit});
		if(dF!==null&&dF>5){fnAdd(oFlow,sWeather,dF/1000);iFlow++;}
		for(const r of aRooms)
		{
			const a=fnAt(r.a.id,t),b=fnAt(r.b.id,t);
			if([a,b].some(o=>['off','cool','heat_cool'].includes(o?.state)))continue;
			const dA=fnAdvisorTemp(a,r.a.field,sTempUnit),dB=fnAdvisorTemp(b,r.b.field,sTempUnit);
			if(dA===null||dB===null||dB<12||dB>30||!advisorConstant(oResult,r.b.id,Math.max(iFrom,t-7200000),t,o=>fnAdvisorTemp(o,r.b.field,sTempUnit),dB))continue;
			if(t-iFrom<7200000)continue;
			fnAdd(r.buckets,`${sWeather}:${dB}`,dA-dB,dA-dB<-.5);r.n++;
		}
	}
	const fnCounterWindow=sId=>{
		const a=oResult.history.get(sId)||[];
		const oOpening=advisorAt(a,iFrom);
		const oMap=new Map([[sId,[...(oOpening?[{...oOpening,time:iFrom}]:[]),...a.filter(o=>o.time>iFrom&&o.time<iTo)]]]);
		const o=advisorCounter({...oResult,history:oMap},sId);
		return o?{perDay:fnAdvisorRound(o.increase*ADVISOR_DAY/(iTo-iFrom),3),unit:o.unit}:null;
	};
	const sBurner=oE.burner||oE.burner_modulation;
	const aBurner=oResult.history.get(sBurner)||[];
	const oOpening=advisorAt(aBurner,iFrom);
	const oBurnerMap=new Map([[sBurner,[...(oOpening?[{...oOpening,time:iFrom}]:[]),...aBurner.filter(o=>o.time>iFrom&&o.time<iTo)]]]);
	const oBurner=advisorBurnerMetrics({...oResult,start:iFrom,end:iTo,history:oBurnerMap},oConfig);
	const dDays=(iTo-iFrom)/ADVISOR_DAY;
	const oBurnerDay={starts:fnAdvisorRound(Number.isFinite(oBurner.starts)?oBurner.starts/dDays:null,1),runtime:fnAdvisorRound(Number.isFinite(oBurner.runtime)?oBurner.runtime/dDays:null,2),cycleMinutes:oBurner.cycleMinutes,coverage:oBurner.coverage};
	return {burner:oBurnerDay,start:iFrom,end:iTo,hours:(iTo-iFrom)/3600000,outdoor:fnAdvisorRound(fnAdvisorMean(aOutside)),rooms:aRooms.map(r=>({id:r.id,name:r.name,hours:r.n/4,buckets:[...r.buckets.values()]})),flow:[...oFlow.values()],flowHours:iFlow/4,gas:fnCounterWindow(oE.gas_today),electricity:fnCounterWindow(oE.electricity_today)};
}
