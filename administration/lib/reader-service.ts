import {env} from 'cloudflare:workers';
import {getLibraryCredentials} from './credentials';
import {authenticate,transport} from './worldcat.mjs';
import {searchLibrary,localHoldings} from './reader-search.mjs';
import {hashKey} from './holdings-cache.mjs';
const tokens=new Map<string,{token:string,expiresAt:number}>();
async function sender(){
 const c=await getLibraryCredentials();if(!c)throw Error('OCLC 館藏服務尚未設定 / Library connection is not configured');
 const ns=await hashKey(c.id+'|'+c.secret);let t=tokens.get(ns);
 if(!t||t.expiresAt<Date.now()){const a=await authenticate(c.id,c.secret);t={token:a.token,expiresAt:Date.now()+Math.max(0,Math.min(a.expiresIn,3600)-60)*1000};tokens.set(ns,t);}
 const send=transport(t.token);
 return async(path:string,params:Record<string,string>)=>{
  let r=await send(path,params);
  // Detailed holdings uses a distinct read scope; request it only if the normal token is rejected.
  if(path==='bibs-detailed-holdings'&&(r.http===401||r.http===403)){
   try{const response=await fetch('https://oauth.oclc.org/token',{method:'POST',redirect:'manual',headers:{Authorization:'Basic '+btoa(c.id+':'+c.secret),'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body:new URLSearchParams({grant_type:'client_credentials',scope:'wcapi:view_holdings'}),signal:AbortSignal.timeout(15000)});
    if(response.ok){const a:any=await response.json();if(a.access_token)r=await transport(a.access_token)(path,params);}
   }catch{/* Preserve the denied response; never reveal authentication bodies. */}
  }
  return r;
 };
}
async function limit(uid:string){
 if(!uid)throw Error('請先登入 / Sign in required');
 const user=await hashKey(uid);const minute=Math.floor(Date.now()/60000);
 const row:any=await env.DB.prepare('INSERT INTO holdings_cache(cache_key,payload,expires_at) VALUES(?,\'1\',?) ON CONFLICT(cache_key) DO UPDATE SET payload=CAST(CAST(payload AS INTEGER)+1 AS TEXT) RETURNING payload').bind('reader-rate:'+user+':'+minute,(minute+2)*60000).first();
 if(Number(row?.payload)>20)throw Error('查詢過於頻繁，請稍後再試 / Too many searches; retry in a minute');
 await env.DB.prepare('DELETE FROM holdings_cache WHERE cache_key LIKE \'reader-rate:%\' AND expires_at < ?').bind(Date.now()).run();
}
export async function readerSearch(uid:string,input:unknown){await limit(uid);if(!input||typeof input!=='object')throw Error('查詢格式不符 / Invalid search');return searchLibrary(input,await sender());}
export async function readerHoldings(uid:string,oclc:unknown){await limit(uid);return localHoldings(oclc,await sender());}
export function readerError(e:unknown){const m=e instanceof Error?e.message:'';return /^(OCLC|請|查詢|ISBN)/.test(m)?m:'查詢未完成，請重試 / Search incomplete; retry';}
