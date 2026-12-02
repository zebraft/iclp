// Public bibliographic/holdings projection only. Never expose MARC private notes or barcodes.
export function readerQuery({query,kind='keyword'}) {
 const text=String(query||'').trim();
 if(text.length<2||text.length>300)throw Error('請輸入 2 至 300 字 / Enter 2–300 characters');
 const prefixes={title:'ti',author:'au',isbn:'bn',issn:'in',oclc:'no'};
 if(kind==='oclc'&&!/^\d+$/.test(text))throw Error('OCLC 號碼須為數字 / OCLC number must contain digits');
 if(kind==='isbn'&&!/^(?:\d{13}|\d{9}[\dXx])$/.test(text.replace(/[-\s]/g,'')))throw Error('ISBN 格式不符 / Invalid ISBN');
 if(kind!=='keyword'&&!prefixes[kind])throw Error('查詢類型不符 / Invalid search type');
 const clean=(kind==='isbn'||kind==='issn'?text.replace(/[-\s]/g,''):text).replace(/["\\\x00-\x1f]/g,' ');
 return kind==='keyword'?'kw:"'+clean+'"':prefixes[kind]+':"'+clean+'"';
}
export function bib(b,scope='as'){const number=encodeURIComponent(b.oclcNumber);return {oclcNumber:String(b.oclcNumber||''),title:b.title||'',author:b.creator||'',year:b.date||'',publisher:b.publisher||'',format:b.specificFormat||'',isbns:b.isbns||[],catalogUrl:scope==='worldcat'?'https://www.worldcat.org/oclc/'+number:'https://aslib.on.worldcat.org/oclc/'+number,...(scope==='worldcat'?{asHolding:'not_checked',asCatalogUrl:'https://aslib.on.worldcat.org/oclc/'+number}:{})};}
export async function searchLibrary(input,send){
 const q=readerQuery(input),offset=Number(input.offset||0),scope=input.scope??'as';
 if(!['as','worldcat'].includes(scope))throw Error('查詢範圍不符 / Invalid search scope');
 if(!Number.isInteger(offset)||offset<0||offset>200)throw Error('查詢頁數超出範圍 / Search page outside supported range');
 const params={q,groupRelatedEditions:'false',groupVariantRecords:'false',enableSearchExpansion:'false',limit:'10',offset:String(offset)};
 if(scope==='as')params.heldBySymbol='AAE';
 const r=await send('brief-bibs',params);
 if(r.http!==200)throw Error('OCLC 查詢未完成 / Search incomplete: HTTP '+r.http);
 const d=r.data;if(!Number.isInteger(d?.numberOfRecords)||!Array.isArray(d.briefRecords??(d.numberOfRecords===0?[]:null)))throw Error('OCLC 回應格式異常 / Invalid search response');
 const records=(d.briefRecords||[]).map(b=>bib(b,scope));
 return {checkedAt:new Date().toISOString(),query:input.query,kind:input.kind||'keyword',symbol:scope==='as'?'AAE':null,scope,scopeDescription:scope==='as'?'AAE symbol filtered; branch ownership requires local-record inspection':'All WorldCat bibliographic records; AS holdings have not been checked',total:d.numberOfRecords,offset,records,nextOffset:offset+records.length<d.numberOfRecords&&records.length&&offset<200?offset+records.length:null,searchCapped:d.numberOfRecords>210,allASCoverageVerified:false};
}
function parts(h){return (h.holdingParts||[]).map(p=>({summaryOfHoldings:p.summaryOfHoldings||'',textualHoldings:p.textualHoldings||'',enumerations:(p.enumerations||[]).map(x=>({caption:x.caption,value:x.value})),chronologies:(p.chronologies||[]).map(x=>({caption:x.caption,value:x.value})),publicNotes:p.publicNotes||[]}));}
export function projectHoldings(d,oclc){
 const bs=Array.isArray(d?.briefRecords)?d.briefRecords:[];
 const containers=bs.map(b=>b.institutionHolding).filter(Boolean);
 if(Array.isArray(d?.detailedHoldings))containers.push(d);
 if(!containers.length && d?.numberOfRecords!==0)throw Error('OCLC 未回傳詳細館藏 / Detailed holdings response missing');
 const rows=containers.flatMap(c=>(c.detailedHoldings||[])).filter(h=>!h.oclcNumber||String(h.oclcNumber)===oclc);
 const max=200,holdings=rows.slice(0,max).map(h=>({recordId:h.lhrControlNumber||'',holdingLocation:h.location?.holdingLocation||'',sublocationCollection:h.location?.sublocationCollection||'',shelvingLocation:h.location?.shelvingLocation||'',displayCallNumber:h.callNumber?.displayCallNumber||'',summary:h.summary||'',holdingParts:parts(h)}));
 // totalHoldingCount counts holding institutions, not LHRs; never compare it with LHR rows.
 return {record:bs.find(b=>String(b.oclcNumber)===oclc)?bib(bs.find(b=>String(b.oclcNumber)===oclc)):null,holdings,lhrRowsReturned:rows.length,displayTruncated:rows.length>max,providerCompletenessVerified:false};
}
export async function localHoldings(oclc,send){
 oclc=String(oclc||'').trim();if(!/^\d{1,20}$/.test(oclc))throw Error('OCLC 號碼格式不符 / Invalid OCLC number');
 const r=await send('bibs-detailed-holdings',{oclcNumber:oclc,heldBySymbol:'AAE'});
 if(r.http===401||r.http===403)return {oclcNumber:oclc,detailSupported:false,message:'目前共用金鑰未取得詳細館藏讀取權限，請由目錄查看位置。 / This shared key cannot read detailed holdings; open the catalog for locations.',catalogUrl:'https://aslib.on.worldcat.org/oclc/'+oclc};
 if(r.http!==200)throw Error('OCLC 詳細館藏查詢未完成 / Detailed holdings incomplete: HTTP '+r.http);
 return {checkedAt:new Date().toISOString(),oclcNumber:oclc,symbol:'AAE',detailSupported:true,...projectHoldings(r.data,oclc),allASCoverageVerified:false,catalogUrl:'https://aslib.on.worldcat.org/oclc/'+oclc};
}
