import {readerSearch,readerHoldings,readerError} from '../../../lib/reader-service';
import {userId,json,sameOrigin} from '../../../lib/service';
export async function POST(req:Request){try{const uid=userId(req);sameOrigin(req);const text=await req.text();if(text.length>2000)return json({error:'查詢內容過長 / Request too large'},413);const d=JSON.parse(text);return json(d.action==='holdings'?await readerHoldings(uid,d.oclcNumber):await readerSearch(uid,d));}catch(e){return json({error:readerError(e)},400);}}
