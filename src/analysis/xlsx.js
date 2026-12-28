// Minimal local OOXML writer: numeric cells, explicit text, UTC dates,
// no macros, external links, formulas, libraries or network requests.
// ZIP members are compressed individually where the platform supports it.
const xEncoder = new TextEncoder();
const xMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const xNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const xRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xPkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
const xDecl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xCrcTable = Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function xCrc(bytes){let crc=0xffffffff;for(let i=0;i<bytes.length;i++)crc=xCrcTable[(crc^bytes[i])&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
function xXml(value){return String(value??'').slice(0,32767).replace(/_x[0-9a-f]{4}_/gi,m=>'_x005F_'+m.slice(1)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'\uFFFD').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll('\r','&#13;');}
function xCol(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
function xDate(t){return Number.isFinite(t)?t/86400000+25569:null;}
function xIso(t){return Number.isFinite(t)?new Date(t).toISOString():'';}
function xNumber(s){return typeof s==='number'&&Number.isFinite(s)?s:typeof s==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)&&Number.isFinite(Number(s))?Number(s):null;}
function xCell(v,r,c,style=0){const ref=xCol(c)+r;const a=`r="${ref}"${style?` s="${style}"`:''}`;if(v===null||v===undefined||v==='')return `<c ${a}/>`;if(typeof v==='number'&&Number.isFinite(v))return `<c ${a}><v>${v}</v></c>`;return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xXml(v)}</t></is></c>`;}
function xRow(values,r,style=0,height){return `<row r="${r}"${height?` ht="${height}" customHeight="1"`:''}>${values.map((v,i)=>xCell(v,r,i,Array.isArray(style)?style[i]||0:style)).join('')}</row>`;}
function xSheetHeader(widths,freeze,dim){return `${xDecl}<worksheet xmlns="${xNs}" xmlns:r="${xRel}"><dimension ref="${dim}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">${freeze?`<pane ySplit="${freeze}" topLeftCell="A${freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freeze+1}" sqref="A${freeze+1}"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;}
function xSummary(report,result,options){
	const rows=[],merges=[];let n=0;
	const row=(values,style=0,height)=>{rows.push(xRow(values,++n,style,height));return n;};
	const band=(s,style=2,height=24)=>{const i=row([s,'','','','','',''],style,height);merges.push(`A${i}:G${i}`);};
	const note=s=>band(s,4,32);
	const table=(heads,items)=>{row(heads,3,22);for(const v of items)row(v,0,18);};
	const stat=(name,s,u)=>[name,u,s.min,s.mean,s.max,s.hours];
	const r=report,b=r.burner;
	band('Heating Analysis | Betriebsanalyse',1,32);
	row(['Version',options.version||''],0,20);
	row(['Zeitraum (UTC)',xIso(r.start),'bis',xIso(r.end)],0,20);
	row(['Dauer (h)',r.hours,'Datenzeilen',Array.from(result.history.values()).reduce((a,v)=>a+v.length,0),'Quellen',r.sources.length],0,20);
	note('Exportierter Stand der in der Card berechneten Kennzahlen. Keine Geräteeinstellung, keine Bewertung. Leere numerische Felder = unbekannt. Alle Zeitstempel in UTC.');
	if(options.sourceNote)note(options.sourceNote);
	band('Brennerbetrieb');
	table(['Kennzahl','Wert','Einheit'],[['Brennerstarts',b.starts,''],['Laufzeit gesamt',b.runtime,'h'],['Pause gesamt',b.off,'h'],['Ø vollständige Laufzeit',b.runs.mean,'min'],['Ø vollständige Pause',b.pauses.mean,'min'],['Datenabdeckung',b.coverage,'%']]);
	table(['Vollständige Phasen','Anzahl','Min. (min)','Median (min)','Max. (min)'],[['Brenner an',b.runs.count,b.runs.min,b.runs.median,b.runs.max],['Brenner aus',b.pauses.count,b.pauses.min,b.pauses.median,b.pauses.max]]);
	note('Beobachtete Aus→An-Wechsel; Randphasen und unterbrochene Phasen zählen nicht zur Laufzeitverteilung. Einschließlich Warmwasser.');
	row(['Brennerquelle',b.source||'nicht zugeordnet']);
	table(['Laufzeitverteilung (min)','Anzahl'],b.runs.histogram.map(v=>[v.label,v.count]));
	band('Hydraulik und Temperaturen');
	table(['Messgröße','Einheit','Min.','Ø','Max.','Messzeit (h)'],[stat('Volumenstrom',r.metrics.flow,'l/h'),stat('Pumpenanzeige',r.metrics.pump,'%'),stat('Vorlauf',r.metrics.supply,'°C'),stat('Rücklauf',r.metrics.return,'°C'),stat('Spreizung',r.spread,'K'),stat('Außen',r.metrics.outdoor,'°C'),stat('Brennermodulation (an)',r.activeMod,'%'),stat('Speicher',r.metrics.storage,'°C'),stat('Wasser-Wärmeleistung (berechnet)',r.thermal,'kW')]);
	note('Zeitgewichtete Werte. Pumpenanzeige = zugeordnete Entität, keine automatische Soll/Ist-Unterscheidung. Wärmeleistung nur aus gültigem Vorlauf, Rücklauf und Durchfluss; kein Wirkungsgrad.');
	table(['Ladezustand','Dauer (h)','Brenner an (h)','Ø Durchfluss (l/h)','Ø Vorlauf (°C)'],[['Keine Speicherladung',r.modes.heating],['Speicherladung',r.modes.storage],['Unbekannt',r.modes.unknown]].map(([label,m])=>[label,m.hours,m.burner,m.flow.mean,m.supply.mean]));
	note('Keine Speicherladung bedeutet nicht zwingend aktiven Heizbetrieb. Unbekannte Ladezustände bleiben getrennt.');
	band('Heizkreisparameter · Historie');
	table(['Parameter','Einheit','Min.','Ø','Max.','Messzeit (h)'],r.settings.map(v=>stat(v.name,v.stats,v.unit)));
	band('Räume und Heizflächen');
	table(['Raum','Ist Ø (°C)','Soll Ø (°C)','Δ Ø (K)','Unter Soll (h)','Paar-Messzeit (h)'],r.rooms.map(v=>[`${v.circuit} · ${v.name}`,v.actual.mean,v.target.mean,v.delta.mean,v.delta.hours?v.belowHours:null,v.delta.hours]));
	note('Ist- und Sollmittel können unterschiedliche Messzeiten haben; Δ Ø wird nur aus gemeinsamen gültigen Paaren berechnet. Lüften, Abschaltung und Fremdwärme werden nicht herausgerechnet.');
	table(['Raum / Heizfläche','Aktiv (h)','Bekannt (h)','Entität'],r.rooms.flatMap(v=>v.emitters.map(e=>[`${v.name} · ${e.name}`,e.activeHours,e.knownHours,e.id||'nicht zugeordnet'])));
	band('Energie');
	table(['Tageszähler','Zählerzunahme','Einheit','Resets','Lücken','Gültige Zunahmepaare'],[['Gas',r.gas],['Strom',r.electricity]].map(([name,v])=>[name,v?.increase,v?.unit,v?.resets,v?v.gap?'Ja':'Nein':'Unbekannt',v?.pairs]));
	note('Summe beobachteter positiver Tageszähleränderungen. Reset-Differenzen werden nicht addiert, Datenlücken nicht überbrückt. Kein Nachweis von Einsparungen.');
	band('Änderungsprotokoll · lokal dokumentiert');
	table(['Zeit (UTC)','Parameter / Ereignis','Vorher','Nachher','Notiz'],(options.journal||[]).map(e=>[xIso(e.time),e.label,e.before,e.after,e.note]));
	if(options.comparison){const a=options.comparison.before,z=options.comparison.after;band('Zeitraumvergleich · gleich lange Fenster');
		const cmp=(label,fn)=>[label,fn(a),fn(z)];
		table(['Kennzahl','Vorher','Nachher'],[cmp('Beginn (UTC)',v=>xIso(v.start)),cmp('Ende (UTC)',v=>xIso(v.end)),cmp('Dauer (h)',v=>v.hours),cmp('Außen Ø (°C)',v=>v.metrics.outdoor.mean),cmp('Vorlauf Ø (°C)',v=>v.metrics.supply.mean),cmp('Volumenstrom Ø (l/h)',v=>v.metrics.flow.mean),cmp('Pumpenanzeige Ø (%)',v=>v.metrics.pump.mean),cmp('Brennerstarts',v=>v.burner.starts),cmp('Brennerlaufzeit (h)',v=>v.burner.runtime),cmp('Vollständige Zyklen Ø (min)',v=>v.burner.runs.mean),cmp('Brenner-Datenabdeckung (%)',v=>v.burner.coverage),cmp('Gas (erfasste Zunahme)',v=>v.gas?.increase),cmp('Gas Einheit',v=>v.gas?.unit),cmp('Strom (erfasste Zunahme)',v=>v.electricity?.increase),cmp('Strom Einheit',v=>v.electricity?.unit),...a.rooms.map((v,i)=>cmp(`${v.circuit} · ${v.name}: Ist Ø (°C)`,s=>s.rooms[i]?.actual.mean))]);note('Keine Witterungsbereinigung oder Kausalitätsbewertung. Abweichende Datenabdeckung und Zählerlücken beachten.');}
	band('Datenquellen');
	row(['Nicht enthaltene Quellen',r.omitted||0]);
	table(['Entität','Zuordnung','Messzeit (h)','Letzter Zustand','Einheit','Zustandszeilen'],r.sources.map(s=>[s.id,s.roles.join(', '),s.hours,s.last&&!s.last.synthetic?s.last.state:null,s.last&&!s.last.synthetic?s.last.unit:null,s.points]));
	band('Verläufe · Diagrammdaten');
	note('Gleiche gleichmäßig verteilte Zustandsstichproben wie in der Card. Kurze Ereignisse können fehlen. Vollständige geladene Zustandsdaten stehen im Blatt Daten.');
	row(['Zeit (UTC)','Volumenstrom (l/h)','Vorlauf (°C)','Brennermodulation (%)','Speicher (°C)','Außen (°C)','Pumpenanzeige (%)'],3,22);
	const count=r.series.flow.length;for(let i=0;i<count;i++)row([xDate(r.start+(r.end-r.start)*i/Math.max(1,count-1)),r.series.flow[i],r.series.supply[i],r.series.modulation[i],r.series.storage[i],r.series.outdoor[i],r.series.pump[i]],[5,0,0,0,0,0,0]);
	return [xSheetHeader([60,30,25,34,32,25,26],0,`A1:G${n}`),...rows,`</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells></worksheet>`];
}
function xData(result){
	const count=Array.from(result.history.values()).reduce((a,v)=>a+v.length,0);if(count>=1048576)throw Error('Excel-Zeilenlimit überschritten.');
	const parts=[xSheetHeader([64,26,30,22,18,14,18,18,19,18,20],1,`A1:K${count+1}`),xRow(['Entität','Zeit (UTC)','Zeit ISO UTC','Zustand (Original)','Zustand numerisch','Einheit','Raum Ist','Raum Soll','HVAC-Aktion','Temperatureinheit','Synthetische Lücke'],1,3,26)];
	let r=1,chunk=[];
	for(const [id,points] of result.history)for(const p of points){chunk.push(xRow([id,xDate(p.time),xIso(p.time),String(p.state??''),xNumber(p.state),p.unit,xNumber(p.actual),xNumber(p.target),p.action,p.tempUnit,p.synthetic?1:0],++r,[6,5,6,6,6,6,6,6,6,6,6]));if(chunk.length===1024){parts.push(chunk.join(''));chunk=[];}}
	parts.push(chunk.join(''),`</sheetData><autoFilter ref="A1:K${r}"/></worksheet>`);return parts;
}
const xStyles=`${xDecl}<styleSheet xmlns="${xNs}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss.000"/></numFmts><fonts count="5"><font><sz val="11"/><color rgb="FF17232B"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF173C43"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF28624F"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173C43"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF27677A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0EEF0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="4" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
async function xZip(entries,compress){
	let offset=0,centralSize=0;const local=[],central=[];
	for(const [name,parts] of entries){
		const filename=xEncoder.encode(name),data=new Uint8Array(await new Blob(parts).arrayBuffer());let payload=data,method=0;
		if(compress&&typeof CompressionStream!=='undefined'){try{const packed=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());if(packed.length<data.length){payload=packed;method=8;}}catch{/* Stored ZIP entry remains a valid offline fallback. */}}
		const crc=xCrc(data),head=new Uint8Array(30+filename.length),h=new DataView(head.buffer),directory=new Uint8Array(46+filename.length),d=new DataView(directory.buffer);
		h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,method,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,payload.length,true);h.setUint32(22,data.length,true);h.setUint16(26,filename.length,true);head.set(filename,30);
		d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(10,method,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,payload.length,true);d.setUint32(24,data.length,true);d.setUint16(28,filename.length,true);d.setUint32(42,offset,true);directory.set(filename,46);
		local.push(head,payload);central.push(directory);offset+=head.length+payload.length;centralSize+=directory.length;
	}
	const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);return new Blob([...local,...central,end],{type:xMime});
}
export function analysisXlsx(result,report,options={}){
	if(!result||!report||report.start!==result.start||report.end!==result.end)throw Error('Keine passende Analyse geladen.');
	const types=`${xDecl}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1,2].map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
	const root=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
	const workbook=`${xDecl}<workbook xmlns="${xNs}" xmlns:r="${xRel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Anzeige" sheetId="1" r:id="rId1"/><sheet name="Daten" sheetId="2" r:id="rId2"/></sheets></workbook>`;
	const rels=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${xRel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${xRel}/styles" Target="styles.xml"/></Relationships>`;
	return xZip([['[Content_Types].xml',[types]],['_rels/.rels',[root]],['xl/workbook.xml',[workbook]],['xl/_rels/workbook.xml.rels',[rels]],['xl/styles.xml',[xStyles]],['xl/worksheets/sheet1.xml',xSummary(report,result,options)],['xl/worksheets/sheet2.xml',xData(result)]],options.compress!==false);
}
