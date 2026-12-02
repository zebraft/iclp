import test from 'node:test';
import assert from 'node:assert/strict';
import {searchLibrary,localHoldings} from '../lib/reader-search.mjs';
const fixture={http:200,data:{numberOfRecords:11,briefRecords:[{oclcNumber:'900000101',title:'Synthetic catalogue title',creator:'Example Author',isbns:['9780306406157']}]}};
test('omitted scope remains AS; global results are not labeled as AS holdings',async()=>{
 const calls=[];const send=async(path,params)=>{calls.push({path,params});return fixture;};
 const a=await searchLibrary({query:'jazz',kind:'keyword'},send);
 assert.equal(calls[0].params.heldBySymbol,'AAE');assert.equal(a.scope,'as');assert.equal(a.symbol,'AAE');
 const w=await searchLibrary({query:'jazz',kind:'keyword',scope:'worldcat'},send);
 assert.equal(Object.hasOwn(calls[1].params,'heldBySymbol'),false);assert.equal(w.scope,'worldcat');assert.equal(w.symbol,null);
 assert.equal(w.records[0].asHolding,'not_checked');assert.match(w.records[0].catalogUrl,/worldcat.org\/oclc/);assert.match(w.records[0].asCatalogUrl,/aslib.on.worldcat.org/);
 await searchLibrary({query:'jazz',kind:'keyword',scope:w.scope,offset:w.nextOffset},send);
 assert.equal(calls[2].params.offset,'1');assert.equal(Object.hasOwn(calls[2].params,'heldBySymbol'),false);
 let sent=false;await assert.rejects(searchLibrary({query:'jazz',scope:'worldwide'},async()=>{sent=true;return fixture;}));assert.equal(sent,false);
});
test('local holding detail remains AAE-scoped after worldwide discovery',async()=>{
 let params;await localHoldings('900000101',async(p,v)=>{params=v;return {http:200,data:{numberOfRecords:0}};});assert.equal(params.heldBySymbol,'AAE');
});
