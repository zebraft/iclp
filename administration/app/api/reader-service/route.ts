import {env} from 'cloudflare:workers';
import {readerSearch,readerHoldings,readerError} from '../../../lib/reader-service';
import {json} from '../../../lib/service';

// Narrow service bridge for the separately published reader plugin. No staff operations.
export async function POST(req:Request){
 try{
  const secret=(env as unknown as Record<string,string>).READER_SERVICE_SECRET;
  const stamp=req.headers.get('x-library-time')||'',signature=req.headers.get('x-library-signature')||'';
  if(!secret||!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>60000||!/^[a-f0-9]{64}$/.test(signature))return json({error:'Service authentication required'},401);
  const body=await req.text();if(body.length>2200)return json({error:'Request too large'},413);
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g)!,x=>parseInt(x,16)),new TextEncoder().encode(stamp+'\n'+body)))return json({error:'Service authentication failed'},401);
  const d=JSON.parse(body);if(!/^[a-f0-9]{64}$/.test(d.caller||''))return json({error:'Invalid caller'},400);
  if(!['search','holdings'].includes(d.action))return json({error:'Unsupported operation'},400);
  // A bounded shared pilot budget protects the institutional key even with public distribution.
  const day=Math.floor(Date.now()/86400000);
  const total:any=await env.DB.prepare('INSERT INTO holdings_cache(cache_key,payload,expires_at) VALUES(?,\'1\',?) ON CONFLICT(cache_key) DO UPDATE SET payload=CAST(CAST(payload AS INTEGER)+1 AS TEXT) RETURNING payload').bind('reader-global:'+day,(day+2)*86400000).first();
  if(Number(total?.payload)>2000)return json({error:'今日試辦查詢額度已用完，請明日再試 / Pilot daily search limit reached; retry tomorrow'},429);
  return json(d.action==='search'?await readerSearch('public-reader:'+d.caller,d.input):await readerHoldings('public-reader:'+d.caller,d.oclcNumber));
 }catch(e){return json({error:readerError(e)},400);}
}
