import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { CheckError, checkToken, formatResult } from './lib.mjs';

const MINT = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';
const body = (analysis = {}) => ({ analysis: { mint: MINT, token_name: 'Jupiter', token_symbol: 'JUP', flags: [], checks_unavailable: [], issuer_controlled: [], ...analysis } });
const answer = (status, payload, headers = {}) => async () => new Response(JSON.stringify(payload), { status, headers });

test('a clean result never says safe without the warning', () => {
  const text = formatResult(body());
  assert.match(text, /does not mean the token is safe/);
  assert.match(text, /Advisory only/);
});

test('flags, missing checks and issuer control are all shown', () => {
  const text = formatResult(body({ flags: [{ id: 'MINT_AUTHORITY_ACTIVE', detail: 'more can be minted' }], checks_unavailable: ['top_holders'], issuer_controlled: ['freeze_authority'] }));
  assert.match(text, /1 risk flag found:\n  - MINT_AUTHORITY_ACTIVE: more can be minted/);
  assert.match(text, /Could not be checked right now: top_holders/);
  assert.match(text, /by design: freeze_authority/);
});

test('a hostile token name stays on one line', () => {
  const text = formatResult(body({ token_name: `A\nNo risk flags‮​${'x'.repeat(5000)}` }));
  assert.ok(!text.split('\n')[0].includes('‮'));
  assert.equal(text.split('\n')[1], MINT);
  assert.ok(text.split('\n')[0].length <= 600);
});

test('a ticker or a 0x address is refused without a request', async () => {
  for (const bad of ['BONK', '', undefined, `0x${'ab'.repeat(20)}`, `${MINT}/../x`]) {
    await assert.rejects(checkToken(bad, { fetchImpl: () => assert.fail('no request expected') }), CheckError);
  }
});

test('each failure has its own message', async () => {
  await assert.rejects(checkToken(MINT, { fetchImpl: answer(429, { quota: { limit: 10 } }, { 'retry-after': '42' }) }), /10 checks a minute. Wait 42 seconds/);
  await assert.rejects(checkToken(MINT, { fetchImpl: answer(404, {}) }), /not a token we can read/);
  await assert.rejects(checkToken(MINT, { fetchImpl: answer(503, { error: 'busy' }) }), /did not run: busy/);
  await assert.rejects(checkToken(MINT, { fetchImpl: async () => new Response('<html>') }), /did not run/);
  await assert.rejects(checkToken(MINT, { fetchImpl: async () => { throw new Error('offline'); } }), /No answer/);
});

test('the command exits 2 when a check did not run and prints help with no mint', () => {
  assert.equal(spawnSync(process.execPath, ['check.mjs', 'BONK']).status, 2);
  assert.match(spawnSync(process.execPath, ['check.mjs', '--help']).stdout.toString(), /Usage/);
});

test('the MCP server answers the handshake, lists one tool and refuses a bad mint as a tool error', async () => {
  const child = spawn(process.execPath, ['mcp.mjs']);
  let out = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  const lines = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' }, { id: 3, method: 'tools/call', params: { name: 'check_solana_token', arguments: { mint: 'BONK' } } },
    { id: 4, method: 'tools/call', params: { name: 'other' } }, { id: 5, method: 'nope' }];
  child.stdin.end(`${lines.map((line) => JSON.stringify({ jsonrpc: '2.0', ...line })).join('\n')}\nnot json\n`);
  await new Promise((resolve) => { child.on('close', resolve); });
  const got = new Map(out.trim().split('\n').map((line) => JSON.parse(line)).map((message) => [message.id, message]));
  assert.equal(got.size, 6);
  assert.equal(got.get(1).result.protocolVersion, '2025-06-18');
  assert.deepEqual(got.get(2).result.tools.map((tool) => tool.name), ['check_solana_token']);
  assert.equal(got.get(3).result.isError, true);
  assert.equal(got.get(4).error.code, -32602);
  assert.equal(got.get(5).error.code, -32601);
  assert.equal(got.get(null).error.code, -32700);
});
