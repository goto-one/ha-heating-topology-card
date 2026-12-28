import { htText, htTemplate, htWithLanguage, htLanguage, htLocale, htSettingName } from '../localization/i18n.js';
import { fuelLabels } from '../configuration/fuel.js';
import { analysisVisualSeries } from './visual-series.js';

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
// Native, editable Excel charts. All references target the visible analysis
// tables on Anzeige. Missing values are gaps, not zeros. UTC is a real date axis.
const xChartNs='http://schemas.openxmlformats.org/drawingml/2006/chart';
const xDrawingNs='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const xArtNs='http://schemas.openxmlformats.org/drawingml/2006/main';
function xChartTitle(title){return `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1250" b="1"/></a:pPr><a:r><a:rPr lang="${htLocale()}"/><a:t>${xXml(title)}</a:t></a:r></a:p></c:rich></c:tx><c:layout/><c:overlay val="0"/></c:title>`;}
function xChartRef(col,start,end,sheet=htText('Anzeige')){return `'${sheet}'!$${col}$${start}:$${col}$${end}`;}
function xChartNum(ref,values,fmt='General'){
	return `<c:numRef><c:f>${xXml(ref)}</c:f><c:numCache><c:formatCode>${xXml(fmt)}</c:formatCode><c:ptCount val="${values.length}"/>${values.map((v,i)=>Number.isFinite(v)?`<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`:'').join('')}</c:numCache></c:numRef>`;
}
function xChartStr(ref,values){return `<c:strRef><c:f>${xXml(ref)}</c:f><c:strCache><c:ptCount val="${values.length}"/>${values.map((v,i)=>`<c:pt idx="${i}"><c:v>${xXml(v)}</c:v></c:pt>`).join('')}</c:strCache></c:strRef>`;}
function xChartAxis(id,cross,pos,fmt,grid,bounds='',cat=false,reverse=false,extra={}){
	const tag=cat?'catAx':'valAx';return `<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="${reverse?'maxMin':'minMax'}"/>${bounds}</c:scaling><c:delete val="${extra.hidden?1:0}"/><c:axPos val="${pos}"/>${grid?'<c:majorGridlines/>':''}${extra.title?xChartTitle(extra.title):''}${fmt?`<c:numFmt formatCode="${fmt}" sourceLinked="0"/>`:''}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="${cat&&reverse?'low':'nextTo'}"/><c:crossAx val="${cross}"/><c:crosses val="${extra.crosses||'autoZero'}"/>${cat?'<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>':'<c:crossBetween val="between"/>'}</c:${tag}>`;
}
function xChartXml(spec){
	const {title,color,values,labels,start,end,col,kind,sheet=htText('Anzeige')}=spec;
	const series=(name,i)=>`<c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${xXml(name)}</c:v></c:tx>`;
	const isLine=kind==='line',horizontal=kind==='horizontal';
	let plot,axes,legend='';
	if(isLine){
		const traces=spec.series||[{label:title,color,col,values}];
		const scatter=(subset,x,y)=>`<c:scatterChart><c:scatterStyle val="line"/><c:varyColors val="0"/>${subset.map(v=>`<c:ser>${series(v.label,traces.indexOf(v))}<c:spPr><a:ln w="22000"><a:solidFill><a:srgbClr val="${v.color}"/></a:solidFill>${v.dash?'<a:prstDash val="dash"/>':''}</a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker><c:xVal>${xChartNum(xChartRef('A',start,end,sheet),labels,'yyyy-mm-dd hh:mm')}</c:xVal><c:yVal>${xChartNum(xChartRef(v.col,start,end,sheet),v.values)}</c:yVal><c:smooth val="0"/></c:ser>`).join('')}<c:axId val="${x}"/><c:axId val="${y}"/></c:scatterChart>`;
		const primary=traces.filter(v=>!v.secondary),secondary=traces.filter(v=>v.secondary);
		plot=scatter(primary,10,20)+(secondary.length?scatter(secondary,30,40):'');
		const low=labels[0],high=labels.at(-1),format=high-low<=1?'hh:mm':'dd.mm',bounds=`<c:max val="${high}"/><c:min val="${low}"/>`;
		axes=xChartAxis(10,20,'b',format,false,bounds,false,false,{crosses:'min'})+xChartAxis(20,10,'l',spec.axis==='0 / 1'?'0':'0.##',true,spec.axis==='0 / 1'?'<c:max val="1"/><c:min val="0"/>':'',false,false,{crosses:'min',title:secondary.length?spec.axis:''});
		if(secondary.length)axes+=xChartAxis(30,40,'b',format,false,bounds,false,false,{hidden:true,crosses:'min'})+xChartAxis(40,30,'r','0',false,'',false,false,{crosses:'max',title:spec.secondaryAxis});
		if(traces.length>1)legend='<c:legend><c:legendPos val="b"/><c:layout/><c:overlay val="0"/></c:legend>';
	}else{
		plot=`<c:barChart><c:barDir val="${horizontal?'bar':'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser>${series(title,0)}<c:spPr><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:invertIfNegative val="0"/><c:cat>${xChartStr(xChartRef('A',start,end,sheet),labels)}</c:cat><c:val>${xChartNum(xChartRef(col,start,end,sheet),values)}</c:val></c:ser><c:gapWidth val="55"/><c:axId val="10"/><c:axId val="20"/></c:barChart>`;
		axes=xChartAxis(10,20,horizontal?'l':'b','',false,'',true,horizontal)+xChartAxis(20,10,horizontal?'b':'l',horizontal?'0.0':'0',true,horizontal?'':'<c:min val="0"/>');
	}
	return `${xDecl}<c:chartSpace xmlns:c="${xChartNs}" xmlns:a="${xArtNs}" xmlns:r="${xRel}"><c:lang val="${htLocale()}"/><c:chart>${xChartTitle(title)}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}${axes}</c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="D8E4E7"/></a:solidFill></a:ln></c:spPr></c:chartSpace>`;
}
function xChartEntries(specs,firstRow,sheet=1,offset=0){
	if(!specs.length)return [];
	const anchors=specs.map((s,i)=>{const left=i%2===0,from=firstRow-1+Math.floor(i/2)*17;const p=s.position||{left:left?0:3,right:left?3:7,top:from,height:16};return htTemplate`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${p.left}</xdr:col><xdr:colOff>38000</xdr:colOff><xdr:row>${p.top}</xdr:row><xdr:rowOff>38000</xdr:rowOff></xdr:from><xdr:to><xdr:col>${p.right}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${p.top+p.height}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame><xdr:nvGraphicFramePr><xdr:cNvPr id="${i+1}" name="Diagramm ${i+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${xChartNs}"><c:chart xmlns:c="${xChartNs}" xmlns:r="${xRel}" r:id="rId${i+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;}).join('');
	const drawing=`${xDecl}<xdr:wsDr xmlns:xdr="${xDrawingNs}" xmlns:a="${xArtNs}">${anchors}</xdr:wsDr>`;
	return [[`xl/worksheets/_rels/sheet${sheet}.xml.rels`,[`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/drawing" Target="../drawings/drawing${sheet}.xml"/></Relationships>`]],[`xl/drawings/drawing${sheet}.xml`,[drawing]],[`xl/drawings/_rels/drawing${sheet}.xml.rels`,[`${xDecl}<Relationships xmlns="${xPkg}">${specs.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${xRel}/chart" Target="../charts/chart${offset+i+1}.xml"/>`).join('')}</Relationships>`]],...specs.map((s,i)=>[`xl/charts/chart${offset+i+1}.xml`,[xChartXml(s)]])];
}

function xSummary(report,result,options){
	const rows=[],merges=[],specs=[];let n=0;
	let histStart,roomStart,seriesStart;
	const row=(values,style=0,height)=>{rows.push(xRow(values,++n,style,height));return n;};
	const band=(s,style=2,height=24)=>{const i=row([s,'','','','','',''],style,height);merges.push(`A${i}:G${i}`);};
	const note=s=>band(s,4,32);
	const gap=()=>row([],0,8);
	const table=(heads,items)=>{const head=row(heads,3,28);for(const v of items)row(v,4,v.some(x=>typeof x==='string'&&x.length>35)?34:20);return head+1;};
	const stat=(name,s,u)=>[name,u,s.min,s.mean,s.max,s.hours];
	const r=report,b=r.burner,fuel=fuelLabels(r.fuelType??options.config?.fuel_type);
	band(htText('Heating Analysis | Betriebsanalyse'),1,32);
	row(['Version',options.version||'',htText('Wärmeerzeuger'),r.boilerName||options.config?.boiler_name||'',htText('Heizungstyp'),fuel.name],0,28);
	band(htTemplate`Zeitraum (UTC): ${xIso(r.start).slice(0,16).replace('T',' ')} – ${xIso(r.end).slice(0,16).replace('T',' ')}`,4,24);
	if(options.created)band(htTemplate`Analyse erstellt (UTC): ${xIso(options.created).slice(0,16).replace('T',' ')}`,4,22);
	row([htText('Dauer (h)'),r.hours,htText('Datenzeilen'),Array.from(result.history.values()).reduce((a,v)=>a+v.length,0),htText('Quellen'),r.sources.length],0,20);
	note(htText('Momentaufnahme der Card · UTC · fehlende Werte bleiben leer. Keine Geräteeinstellung oder Bewertung.'));
	const kpis=(items)=>{
		const labels=[],values=[],styles=[];
		for(const [i,[label,value,unit]] of items.entries()){
			const c=[0,2,4][i],end=[1,3,6][i];labels[c]=`${label}${unit?' ('+unit+')':''}`;values[c]=value;for(let j=c;j<=end;j++){labels[j]??='';values[j]??='';styles[j]=7;}
			merges.push(`${xCol(c)}${n+1}:${xCol(end)}${n+1}`,`${xCol(c)}${n+2}:${xCol(end)}${n+2}`);
		}
		row(labels,7,23);row(values,8,36);gap();
	};
	band(htText('Übersicht'),2,26);
	kpis([[fuel.starts,b.starts,''],[htText('Laufzeit gesamt'),b.runtime,'h'],[htText('Ø vollständige Laufzeit'),b.runs.mean,'min']]);
	kpis([[htText('Pause gesamt'),b.off,'h'],[htText('Ø vollständige Pause'),b.pauses.mean,'min'],[fuel.coverage,b.coverage,'%']]);
	kpis([[htText('Volumenstrom Ø'),r.metrics.flow.mean,'l/h'],[htText('Vorlauf Ø'),r.metrics.supply.mean,'°C'],[htText('Außen Ø'),r.metrics.outdoor.mean,'°C']]);
	kpis([[htTemplate`${fuel.short} · Zählerzunahme`,r.gas?.increase,r.gas?.unit],[htText('Strom · Zählerzunahme'),r.electricity?.increase,r.electricity?.unit],[htText('Speicher Ø'),r.metrics.storage.mean,'°C']]);
	note(htText('Energie: beobachtete Zählerzunahmen; Resets und Lücken siehe Details. Zeitverläufe hier wie in der Card; mehr Details im Blatt Diagramme.'));
	const chartDefs=[['flow',htText('Volumenstrom (l/h)'),'278A9C','B'],['supply',htText('Vorlauf (°C)'),'D97732','C'],['modulation',`${fuel.modulation} (%)`,'D97732','D'],['pump',htText('Pumpenanzeige (%)'),'278A9C','G'],['storage',htText('Speichertemperatur (°C)'),'277BB1','E'],['outdoor',htText('Außentemperatur (°C)'),'687B92','F']].filter(([key])=>r.series[key]?.some(Number.isFinite));
	const histAvailable=b.runs.count>0,roomsAvailable=r.rooms.some(v=>Number.isFinite(v.delta.mean));
	const chartCount=chartDefs.length+Number(histAvailable)+Number(roomsAvailable);
	band(htText('Diagramme · native Excel-Objekte'),2,26);
	const chartRow=n+1;
	if(!chartCount)note(htText('Keine auswertbaren Diagrammdaten vorhanden.'));
	else for(let i=0;i<Math.ceil(chartCount/2)*17;i++)row([],0,16);
	gap();band(htText('Detailauswertung'),1,30);
	if(options.sourceNote)note(options.sourceNote);
	band(fuel.operation);
	table([htText('Kennzahl'),htText('Wert'),htText('Einheit')],[[fuel.starts,b.starts,''],[htText('Laufzeit gesamt'),b.runtime,'h'],[htText('Pause gesamt'),b.off,'h'],[htText('Ø vollständige Laufzeit'),b.runs.mean,'min'],[htText('Ø vollständige Pause'),b.pauses.mean,'min'],[htText('Datenabdeckung'),b.coverage,'%']]);
	table([htText('Vollständige Phasen'),htText('Anzahl'),'Min. (min)','Median (min)','Max. (min)'],[[htTemplate`${fuel.burner} an`,b.runs.count,b.runs.min,b.runs.median,b.runs.max],[htTemplate`${fuel.burner} aus`,b.pauses.count,b.pauses.min,b.pauses.median,b.pauses.max]]);
	note(htText('Beobachtete Aus→An-Wechsel; Randphasen und unterbrochene Phasen zählen nicht zur Laufzeitverteilung. Einschließlich Warmwasser.'));
	row([fuel.source,b.source||htText('nicht zugeordnet')]);
	histStart=table([htText('Laufzeitverteilung (min)'),htText('Anzahl')],b.runs.histogram.map(v=>[v.label,v.count]));
	band(htText('Hydraulik und Temperaturen'));
	table([htText('Messgröße'),htText('Einheit'),'Min.','Ø','Max.',htText('Messzeit (h)')],[stat(htText('Volumenstrom'),r.metrics.flow,'l/h'),stat(htText('Pumpenanzeige'),r.metrics.pump,'%'),stat(htText('Vorlauf'),r.metrics.supply,'°C'),stat(htText('Rücklauf'),r.metrics.return,'°C'),stat(htText('Spreizung'),r.spread,'K'),stat(htText('Außen'),r.metrics.outdoor,'°C'),stat(htTemplate`${fuel.modulation} (an)`,r.activeMod,'%'),stat(htText('Speicher'),r.metrics.storage,'°C'),stat(htText('Wasser-Wärmeleistung (berechnet)'),r.thermal,'kW')]);
	note(htText('Zeitgewichtete Werte. Pumpenanzeige = zugeordnete Entität, keine automatische Soll/Ist-Unterscheidung. Wärmeleistung nur aus gültigem Vorlauf, Rücklauf und Durchfluss; kein Wirkungsgrad.'));
	table([htText('Ladezustand'),htText('Dauer (h)'),htTemplate`${fuel.burner} an (h)`,htText('Ø Durchfluss (l/h)'),htText('Ø Vorlauf (°C)')],[[htText('Keine Speicherladung'),r.modes.heating],[htText('Speicherladung'),r.modes.storage],[htText('Unbekannt'),r.modes.unknown]].map(([label,m])=>[label,m.hours,m.burner,m.flow.mean,m.supply.mean]));
	note(htText('Keine Speicherladung bedeutet nicht zwingend aktiven Heizbetrieb. Unbekannte Ladezustände bleiben getrennt.'));
	band(htText('Heizkreisparameter · Historie'));
	table(['Parameter',htText('Einheit'),'Min.','Ø','Max.',htText('Messzeit (h)')],r.settings.map(v=>stat(htSettingName(v.name),v.stats,v.unit)));
	band(htText('Räume und Heizflächen'));
	roomStart=table([htText('Raum'),htText('Ist Ø (°C)'),htText('Soll Ø (°C)'),'Δ Ø (K)',htText('Unter Soll (h)'),htText('Paar-Messzeit (h)')],r.rooms.map(v=>[`${v.circuit} · ${v.name}`,v.actual.mean,v.target.mean,v.delta.mean,v.delta.hours?v.belowHours:null,v.delta.hours]));
	note(htText('Ist- und Sollmittel können unterschiedliche Messzeiten haben; Δ Ø wird nur aus gemeinsamen gültigen Paaren berechnet. Lüften, Abschaltung und Fremdwärme werden nicht herausgerechnet.'));
	table([htText('Raum / Heizfläche'),htText('Aktiv (h)'),htText('Bekannt (h)'),htText('Entität')],r.rooms.flatMap(v=>v.emitters.map(e=>[`${v.name} · ${e.name}`,e.activeHours,e.knownHours,e.id||htText('nicht zugeordnet')])));
	band(htText('Energie'));
	table([htText('Tageszähler'),htText('Zählerzunahme'),htText('Einheit'),'Resets',htText('Lücken'),htText('Gültige Zunahmepaare')],[[fuel.short,r.gas],[htText('Strom'),r.electricity]].map(([name,v])=>[name,v?.increase,v?.unit,v?.resets,v?v.gap?htText('Ja'):htText('Nein'):htText('Unbekannt'),v?.pairs]));
	note(htText('Summe beobachteter positiver Tageszähleränderungen. Reset-Differenzen werden nicht addiert, Datenlücken nicht überbrückt. Kein Nachweis von Einsparungen.'));
	band(htText('Änderungsprotokoll · lokal dokumentiert'));
	table([htText('Zeit (UTC)'),htText('Parameter / Ereignis'),htText('Vorher'),htText('Nachher'),htText('Notiz')],(options.journal||[]).map(e=>[xIso(e.time),e.label,e.before,e.after,e.note]));
	if(options.comparison){const a=options.comparison.before,z=options.comparison.after;band(htText('Zeitraumvergleich · gleich lange Fenster'));
		const cmp=(label,fn)=>[label,fn(a),fn(z)];
		table([htText('Kennzahl'),htText('Vorher'),htText('Nachher')],[cmp(htText('Beginn (UTC)'),v=>xIso(v.start)),cmp(htText('Ende (UTC)'),v=>xIso(v.end)),cmp(htText('Dauer (h)'),v=>v.hours),cmp(htText('Außen Ø (°C)'),v=>v.metrics.outdoor.mean),cmp(htText('Vorlauf Ø (°C)'),v=>v.metrics.supply.mean),cmp(htText('Volumenstrom Ø (l/h)'),v=>v.metrics.flow.mean),cmp(htText('Pumpenanzeige Ø (%)'),v=>v.metrics.pump.mean),cmp(fuel.starts,v=>v.burner.starts),cmp(`${fuel.runtime} (h)`,v=>v.burner.runtime),cmp(htText('Vollständige Zyklen Ø (min)'),v=>v.burner.runs.mean),cmp(`${fuel.coverage} (%)`,v=>v.burner.coverage),cmp(htTemplate`${fuel.short} (erfasste Zunahme)`,v=>v.gas?.increase),cmp(htTemplate`${fuel.short} Einheit`,v=>v.gas?.unit),cmp(htText('Strom (erfasste Zunahme)'),v=>v.electricity?.increase),cmp(htText('Strom Einheit'),v=>v.electricity?.unit),...a.rooms.map((v,i)=>cmp(htTemplate`${v.circuit} · ${v.name}: Ist Ø (°C)`,s=>s.rooms[i]?.actual.mean))]);note(htText('Keine Witterungsbereinigung oder Kausalitätsbewertung. Abweichende Datenabdeckung und Zählerlücken beachten.'));}
	band(htText('Datenquellen'));
	row([htText('Nicht enthaltene Quellen'),r.omitted||0]);
	table([htText('Entität'),htText('Zuordnung'),htText('Messzeit (h)'),htText('Letzter Zustand'),htText('Einheit'),htText('Zustandszeilen')],r.sources.map(s=>[s.id,s.roles.join(', '),s.hours,s.last&&!s.last.synthetic?s.last.state:null,s.last&&!s.last.synthetic?s.last.unit:null,s.points]));
	band(htText('Verläufe · Diagrammdaten'));
	note(htText('Gleiche gleichmäßig verteilte Zustandsstichproben wie in der Card. Kurze Ereignisse können fehlen. Vollständige geladene Zustandsdaten stehen im Blatt Daten.'));
	row([htText('Zeit (UTC)'),htText('Volumenstrom (l/h)'),htText('Vorlauf (°C)'),`${fuel.modulation} (%)`,htText('Speicher (°C)'),htText('Außen (°C)'),htText('Pumpenanzeige (%)')],3,22);
	const count=r.series.flow.length;seriesStart=n+1;for(let i=0;i<count;i++)row([xDate(r.start+(r.end-r.start)*i/Math.max(1,count-1)),r.series.flow[i],r.series.supply[i],r.series.modulation[i],r.series.storage[i],r.series.outdoor[i],r.series.pump[i]],[5,0,0,0,0,0,0]);
	const times=Array.from({length:count},(_,i)=>xDate(r.start+(r.end-r.start)*i/Math.max(1,count-1)));
	for(const [key,title,color,col] of chartDefs)specs.push({kind:'line',title,color,col,values:r.series[key],labels:times,start:seriesStart,end:seriesStart+count-1});
	if(histAvailable)specs.push({kind:'column',title:htTemplate`${fuel.runDistribution} · Anzahl`,color:'D97732',col:'B',labels:b.runs.histogram.map(v=>v.label),values:b.runs.histogram.map(v=>v.count),start:histStart,end:histStart+b.runs.histogram.length-1});
	if(roomsAvailable)specs.push({kind:'horizontal',title:htText('Raumabweichung · Ist − Soll (K)'),color:'278A9C',col:'D',labels:r.rooms.map(v=>`${v.circuit} · ${v.name}`),values:r.rooms.map(v=>v.delta.mean),start:roomStart,end:roomStart+r.rooms.length-1});
	return {specs,chartRow,parts:[xSheetHeader([45,21,21,22,22,22,22],0,`A1:G${n}`),...rows,`</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>${specs.length?'<drawing r:id="rId1"/>':''}</worksheet>`]};
}
function xVisualSheet(result,report,options){
	const visual=analysisVisualSeries(result,report,options),rows=[],merges=[],specs=[];let n=0;
	const row=(values,style=0,height)=>{rows.push(xRow(values,++n,style,height));return n;};
	const band=(text,style=2,height=24)=>{const i=row([text,'','','','','',''],style,height);merges.push(`A${i}:G${i}`);};
	band(htText('Heating Analysis | Zeitverläufe'),1,32);
	band(htTemplate`Zeitraum (UTC): ${xIso(result.start).slice(0,16).replace('T',' ')} – ${xIso(result.end).slice(0,16).replace('T',' ')}`,4,24);
	band(htText('Messwertverläufe · gleiche Zeitbasis (UTC) · getrennte Skalen nach Einheit · Ist und Soll je Raum.'),4,27);
	band(htTemplate`Messreihen: Stichprobenabstand ${visual.gridMinutes.toFixed(1)} min. Zustandswechsel und Raumverläufe als Stufen, sofern Datenmenge es zulässt. Fehlende Werte bleiben leer.`,4,36);
	band(htText('Stundenmittel (W) = Zählerzunahme in Wh / 1 h. Keine Momentanleistung; Fenster mit Reset, Datenlücke oder Einheitenwechsel bleiben leer.'),4,32);
	if(!visual.hasPower)band(htText('Keine gültige Momentanleistung (W/kW) in dieser Analyse. Optional im Karteneditor „Elektrische Leistung der Anlage“ zuordnen und neu analysieren.'),4,32);
	if(options.sourceNote)band(options.sourceNote,4,36);
	band(htText('Zeitverläufe · native, bearbeitbare Excel-Diagramme'),2,26);
	const chartRow=n+1,wide=visual.groups[0]?.secondaryAxis?1:0;
	if(!visual.groups.length)band(htText('Keine auswertbaren Verlaufsdaten vorhanden.'),4,24);
	else for(let i=0;i<wide*22+Math.ceil((visual.groups.length-wide)/2)*17;i++)row([],0,16);
	row([],0,8);band(htText('Diagrammquellen und Zeitreihen'),1,30);
	for(const [gi,group] of visual.groups.entries()){
		band(`${group.title} (${group.axis}${group.secondaryAxis?' / '+group.secondaryAxis:''})`,2,24);
		band(group.series.map(v=>`${v.label}: ${v.id}`).join(' · '),4,36);
		band(group.exact?htText('Zustandswechsel / Stundenfenster als Stufen.'):htText('Gleichmäßig verteilte Zustandsstichproben; kurze Ereignisse können fehlen.'),4,24);
		row([htText('Zeit (UTC)'),...group.series.map(s=>`${s.label} (${s.secondary?group.secondaryAxis:group.axis})`)],3,24);
		const start=n+1,labels=group.times.map(xDate);
		for(let i=0;i<labels.length;i++)row([labels[i],...group.series.map(s=>s.values[i])],[5,6,6,6,6,6,6]);
		const j=gi-wide;const position=wide&&gi===0?{left:0,right:7,top:chartRow-1,height:21}:{left:j%2===0?0:3,right:j%2===0?3:7,top:chartRow-1+wide*22+Math.floor(j/2)*17,height:16};
		specs.push({kind:'line',title:`${group.title} (${group.axis}${group.secondaryAxis?' / '+group.secondaryAxis:''})`,axis:group.axis,secondaryAxis:group.secondaryAxis,sheet:htText('Diagramme'),start,end:n,labels,position,series:group.series.map((s,i)=>({...s,col:xCol(i+1)}))});
		row([],0,8);
	}
	return {specs,chartRow,parts:[xSheetHeader([37,24,24,24,24,24,24],0,`A1:G${n}`),...rows,`</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>${specs.length?'<drawing r:id="rId1"/>':''}</worksheet>`]};
}

function xData(result){
	const count=Array.from(result.history.values()).reduce((a,v)=>a+v.length,0);if(count>=1048576)throw Error(htText('Excel-Zeilenlimit überschritten.'));
	const parts=[xSheetHeader([64,26,30,22,18,14,18,18,19,18,20],1,`A1:K${count+1}`),xRow([htText('Entität'),htText('Zeit (UTC)'),htText('Zeit ISO UTC'),htText('Zustand (Original)'),htText('Zustand numerisch'),htText('Einheit'),htText('Raum Ist'),htText('Raum Soll'),htText('HVAC-Aktion'),htText('Temperatureinheit'),htText('Synthetische Lücke')],1,3,26)];
	let r=1,chunk=[];
	for(const [id,points] of result.history)for(const p of points){chunk.push(xRow([id,xDate(p.time),xIso(p.time),String(p.state??''),xNumber(p.state),p.unit,xNumber(p.actual),xNumber(p.target),p.action,p.tempUnit,p.synthetic?1:0],++r,[6,5,6,6,6,6,6,6,6,6,6]));if(chunk.length===1024){parts.push(chunk.join(''));chunk=[];}}
	parts.push(chunk.join(''),`</sheetData><autoFilter ref="A1:K${r}"/></worksheet>`);return parts;
}
const xStyles=`${xDecl}<styleSheet xmlns="${xNs}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss.000"/></numFmts><fonts count="7"><font><sz val="11"/><color rgb="FF17232B"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF173C43"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF28624F"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF315962"/><name val="Calibri"/></font><font><b/><sz val="24"/><color rgb="FF146879"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173C43"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF27677A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0EEF0"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="4" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="5" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf><xf numFmtId="0" fontId="6" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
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
	return htWithLanguage(options.language||htLanguage(),()=>analysisXlsxLocalized(result,report,options));
}
function analysisXlsxLocalized(result,report,options){
	if(!result||!report||report.start!==result.start||report.end!==result.end)throw Error(htText('Keine passende Analyse geladen.'));
	const summary=xSummary(report,result,options),visual=xVisualSheet(result,report,options);
	const allCharts=[...summary.specs,...visual.specs];
	const chartTypes=[...(summary.specs.length?[1]:[]),...(visual.specs.length?[3]:[])].map(i=>`<Override PartName="/xl/drawings/drawing${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('')+allCharts.map((_,i)=>`<Override PartName="/xl/charts/chart${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join('');
	const types=`${xDecl}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1,2,3].map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}${chartTypes}</Types>`;
	const root=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
	const workbook=htTemplate`${xDecl}<workbook xmlns="${xNs}" xmlns:r="${xRel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Anzeige" sheetId="1" r:id="rId1"/><sheet name="Diagramme" sheetId="3" r:id="rId3"/><sheet name="Daten" sheetId="2" r:id="rId2"/></sheets></workbook>`;
	const rels=`${xDecl}<Relationships xmlns="${xPkg}"><Relationship Id="rId1" Type="${xRel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${xRel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${xRel}/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId4" Type="${xRel}/styles" Target="styles.xml"/></Relationships>`;
	return xZip([['[Content_Types].xml',[types]],['_rels/.rels',[root]],['xl/workbook.xml',[workbook]],['xl/_rels/workbook.xml.rels',[rels]],['xl/styles.xml',[xStyles]],['xl/worksheets/sheet1.xml',summary.parts],['xl/worksheets/sheet2.xml',xData(result)],['xl/worksheets/sheet3.xml',visual.parts],...xChartEntries(summary.specs,summary.chartRow),...xChartEntries(visual.specs,visual.chartRow,3,summary.specs.length)],options.compress!==false);
}
