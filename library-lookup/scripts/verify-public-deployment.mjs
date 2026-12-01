import assert from 'node:assert/strict';

const origin = new URL(process.argv[2]);
assert.equal(origin.protocol, 'https:');
assert.ok(!origin.username && !origin.password && !origin.search && !origin.hash, 'Use a credential-free Worker URL');
assert.ok(['/', '/public-mcp'].includes(origin.pathname), 'Use the Worker origin or its public MCP endpoint');
const endpoint = new URL('/public-mcp', origin);
let id = 0;
async function call(method, params = {}) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', origin: 'https://chatgpt.com' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
    redirect: 'error',
    signal: AbortSignal.timeout(60_000),
  });
  assert.ok(response.ok, `${method} failed with HTTP ${response.status}`);
  const { jsonrpc, id: responseId, result, error } = await response.json();
  assert.equal(jsonrpc, '2.0');
  assert.equal(responseId, id);
  assert.ok(result && !error && !result.isError, `${method} returned an MCP error`);
  return result;
}

const initialized = await call('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'deployment-check', version: '1.0.0' } });
assert.equal(initialized.protocolVersion, '2025-11-25');
const { tools } = await call('tools/list');
assert.ok(tools.some(({ name }) => name === 'search_library_catalog'));
const { structuredContent: status } = await call('tools/call', {
  name: 'library_status', arguments: {},
});
assert.equal(status.mode, 'oclc');
assert.equal(status.configured, true);
assert.equal(status.publicAuthorizationDeclared, true);
assert.equal(status.sample, false);
assert.ok(process.env.LIBRARY_SYMBOL, 'Set LIBRARY_SYMBOL to the expected production library');
assert.equal(status.symbol, process.env.LIBRARY_SYMBOL);
const { structuredContent: search } = await call('tools/call', {
  name: 'search_library_catalog', arguments: { kind: 'title', query: 'Chinese poetry', refresh: true },
});
assert.equal(search.scope, 'library');
assert.equal(search.symbol, process.env.LIBRARY_SYMBOL);
assert.equal(search.sample, false);
assert.ok(search.records.length > 0, 'Live catalog lookup returned no records');
assert.ok(search.records.every(record => /^\d{1,20}$/.test(record.oclcNumber)), 'Live records must have OCLC identifiers');
console.log('Public MCP initialization, discovery, and live catalog lookup passed.');
