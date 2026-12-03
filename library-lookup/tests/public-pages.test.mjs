import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../server/worker.mjs';
const env={RELEASE_CHANNEL:'public',PUBLIC_MCP_ENABLED:'true',PUBLIC_PUBLISHER_NAME:'Example Maintainer',PUBLIC_SUPPORT_EMAIL:'support@example.org'};

test('domain verification serves only the public runtime challenge without provider access',async()=>{
 const url='https://lookup.example.invalid/.well-known/openai-apps-challenge';
 const challenge='example-domain-challenge-123456789';
 const configured={...env,OPENAI_APPS_CHALLENGE:challenge};
 const upstream=()=>{throw Error('Verification must not call a provider');};
 const response=await handle(new Request(url),configured,upstream);
 assert.equal(response.status,200);assert.equal(await response.text(),challenge);
 assert.match(response.headers.get('Content-Type'),/^text\/plain/);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal(response.headers.get('Set-Cookie'),null);
 const head=await handle(new Request(url,{method:'HEAD'}),configured,upstream);
 assert.equal(head.status,200);assert.equal(await head.text(),'');
 const post=await handle(new Request(url,{method:'POST'}),configured,upstream);
 assert.equal(post.status,405);assert.equal(post.headers.get('Allow'),'GET, HEAD');
 for(const settings of [env,{...env,OPENAI_APPS_CHALLENGE:'bad\nvalue'}, {OPENAI_APPS_CHALLENGE:challenge}]){
  assert.equal((await handle(new Request(url),settings,upstream)).status,404);
 }
});

test('public listing URLs serve the correct bilingual information without calling a provider',async()=>{
 let calls=0;
 for(const [path,expected] of [['/','Academic catalogue'],['/support','Contact the maintainer'],['/privacy','Storage and retention'],['/terms','Responsible use']]){
  const response=await handle(new Request('https://lookup.example.invalid'+path),env,()=>{calls++;throw Error('Unexpected upstream request');});
  assert.equal(response.status,200);const html=await response.text();
  assert.ok(html.includes(expected));assert.ok(html.includes('lang="zh-Hant"'));assert.ok(html.includes('lang="en"'));
  assert.ok(html.includes('Example Maintainer'));assert.ok(html.includes('support@example.org'));
  assert.equal(response.headers.get('Set-Cookie'),null);assert.ok(!html.includes('<script'));
 }
 assert.equal(calls,0);
 const head=await handle(new Request('https://lookup.example.invalid/privacy',{method:'HEAD'}),env);
 assert.equal(head.status,200);assert.equal(await head.text(),'');
});

test('public information fails closed for missing identity and escapes runtime text',async()=>{
 assert.equal((await handle(new Request('https://lookup.example.invalid/privacy'),{RELEASE_CHANNEL:'public'})).status,503);
 const html=await (await handle(new Request('https://lookup.example.invalid/'),{...env,PUBLIC_PUBLISHER_NAME:'<img src=x onerror=alert(1)>'})).text();
 assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));
 assert.equal((await handle(new Request('https://lookup.example.invalid/privacy',{method:'POST'}),env)).status,405);
});

test('public information routing preserves private landing pages and the public MCP transport',async()=>{
 const privateHome=await (await handle(new Request('https://lookup.example.invalid/'),{})).text();
 assert.ok(privateHome.includes('COLLEAGUE TEST SERVICE'));
 assert.equal((await handle(new Request('https://lookup.example.invalid/privacy'),{})).status,404);
 const response=await handle(new Request('https://lookup.example.invalid/public-mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})}),{...env,LIBRARY_MODE:'oclc'});
 assert.equal(response.status,200);assert.equal((await response.json()).result.tools.length,7);
});
