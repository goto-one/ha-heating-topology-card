import { ADVISOR_DAY } from './history.js';
import { advisorRejectedProposal } from './trial.js';

//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
// Guided planner. A candidate is a reversible experiment, not a calculated
// hydraulic optimum. Use a user-recorded DEVICE setpoint, never modulation.
// Compare the most recent 72 hours after a confirmed unchanged baseline.
//+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
export function advisorPumpProfile(dValue, bStable, iNow = Date.now())
{
	if (!Number.isFinite(dValue) || dValue <= 0 || dValue > 100) return null;
	return { value:dValue, since:bStable ? iNow-3*ADVISOR_DAY : iNow, recorded:iNow };
}

export function advisorPumpPlan(oReport, oJournal, iNow = Date.now())
{
	const oProfile=oJournal?.pump;
	if (!oProfile) return {kind:'record',reason:'Einmal den tatsächlichen Heizkreispumpen-Sollwert am Gerät ablesen und hier speichern. Die gemessene Modulation ist kein Sollwert.'};
	if (iNow<oProfile.since+3*ADVISOR_DAY) return {kind:'wait',due:oProfile.since+3*ADVISOR_DAY,reason:'Die Pumpeneinstellung zunächst unverändert lassen. Erst nach 72 Stunden mit stabilem Ausgangszustand erneut analysieren.'};
	if (!oReport || oReport.end<oProfile.since+3*ADVISOR_DAY || iNow-oReport.end>=900000 || oReport.end-oReport.start<3*ADVISOR_DAY) return {kind:'data',reason:'Eine frische 7-Tage-Analyse starten, damit die letzten 72 Stunden ausgewertet werden können.'};
	if (oReport.criticalOmitted ?? oReport.omitted) return {kind:'data',reason:'Wesentliche Datenquellen fehlen. Keine neue Pumpeneinstellung ableitbar.'};
	if (!oReport.baselineReady) return {kind:'data',reason:'Die letzten 72 Stunden enthalten keine bestätigte, stabile Heizkurve oder zu wenige vergleichbare Referenzmessungen. Einstellungen unverändert lassen und erneut analysieren.'};
	const oRecent=oReport.recent;
	if (!oRecent || oRecent.end-oRecent.start<3*ADVISOR_DAY || oRecent.hydraulic.hours<24 || oRecent.heating<25.2 || oRecent.unknownWindow>oRecent.heating*.2) return {kind:'data',reason:'Mindestens 24 Stunden verwertbare Hydraulikdaten und ausreichend Heizbetrieb in den letzten 72 Stunden erforderlich.'};
	const aRooms=oRecent.curves.flatMap(c=>c.rooms), aRef=aRooms.filter(r=>r.eligible);
	const aBound=aRooms.filter(r=>r.actualId&&r.targetId);
	if (aRef.length<2 || aRef.length!==aBound.length || aRef.length<Math.ceil(aRooms.length*.5) || new Set(aRef.map(r=>r.actualId)).size!==aRef.length) return {kind:'data',reason:'Zu wenige unabhängige Referenzräume mit ausreichender Soll-Ist-Historie. Fehlende Zuordnungen in den Raumdaten prüfen.'};
	if (oReport.curves.some(c=>c.kind==='proposal'&&!advisorRejectedProposal(oJournal,c,iNow))) return {kind:'hold',reason:'Zuerst den begründeten Heizkurvenversuch durchführen. Nicht gleichzeitig die Pumpe ändern.'};
	const aCold=aRef.filter(r=>r.mean<=-.5&&r.cold>=.3);
	const aRequest=aCold.filter(r=>r.coldDemandKnown>=.6&&r.coldDemand>=.6);
	let iDirection=0,sReason='';
	if (aCold.length>=2 && aRequest.length===aCold.length && aRef.some(r=>r.mean>-.5) && aRef.every(r=>r.mean<.5))
	{
		iDirection=1;
		sReason=`${aCold.map(r=>r.name).join(' und ')} bleiben trotz häufig dokumentierter Heizanforderung zu kalt. Ein kleiner höherer Pumpen-Sollwert kann als kontrollierter Versuch zeigen, ob die Wärmeverteilung profitiert. Heizanforderung ist kein Nachweis einer offenen oder durchströmten Heizfläche.`;
	}
	else if (aRef.length>=Math.ceil(aRooms.length*.6) && aRef.every(r=>Math.abs(r.mean)<=.3 && r.cold<=.05 && r.nightMean>=-.3))
	{
		iDirection=-1;
		sReason='Die auswertbaren Räume erreichen ihr Soll weitgehend zuverlässig. Ein kleiner niedrigerer Pumpen-Sollwert kann auf möglichen Spielraum getestet werden, solange auch die nicht überwachten Räume warm bleiben. Eine Einsparung ist nicht nachgewiesen.';
	}
	else return {kind:'hold',reason:aCold.length?'Mindestens ein Raum bleibt zu kalt, aber die Historie belegt keine geeignete gemeinsame Pumpenänderung. Die betroffenen Heizflächen bei tatsächlicher Wärmeanforderung prüfen.':'Die Messdaten ergeben derzeit keine eindeutige Richtung für einen Pumpentest.'};
	const dFrom=oProfile.value,dTo=Number((dFrom+2*iDirection).toFixed(2));
	if (dTo<=0||dTo>100) return {kind:'hold',reason:'Kein kleiner Testschritt innerhalb des darstellbaren Prozentbereichs. Gerätegrenzen beachten.'};
	if (oJournal.log?.some(t=>t.kind==='pump'&&iNow-t.ended<30*ADVISOR_DAY&&((t.from===dFrom&&t.to===dTo)||(t.decision==='kept'&&t.to===dFrom&&t.from===dTo)))) return {kind:'hold',reason:'Ein gleicher oder unmittelbar umgekehrter Pumpenversuch wurde kürzlich dokumentiert. Nicht ohne neue Erkenntnisse wiederholen.'};
	return {kind:'proposal',from:dFrom,to:dTo,reason:sReason};
}
