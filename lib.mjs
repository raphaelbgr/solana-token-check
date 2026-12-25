// One free request to the RugShield trial and the text made from its answer. No key, no wallet, no dependencies.
export const VERSION = '1.0.0';
export const BASE = process.env.RUGSHIELD_URL || 'https://getrugshield.com';
const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export class CheckError extends Error {
  constructor(message, { status = 0, retryAfter = null } = {}) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/** The free analysis of one mint. Throws CheckError with a message a person can act on. */
export async function checkToken(mint, { client = 'cli', fetchImpl = fetch, timeoutMs = 45000 } = {}) {
  const address = String(mint ?? '').trim();
  if (!MINT.test(address)) {
    throw new CheckError('That is not a Solana token mint. Send the base58 address (32 to 44 characters) from the token page, not a ticker.');
  }
  let response;
  try {
    response = await fetchImpl(`${BASE}/v1/trial/token-risk/${address}`, {
      headers: { 'user-agent': `solana-token-check/${VERSION} (${client})`, accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new CheckError(`No answer from ${BASE}: ${error.name === 'TimeoutError' ? 'it took too long' : error.message}. Try again.`);
  }
  const body = await response.json().catch(() => null);
  if (response.ok && body?.analysis) return body;
  const retryAfter = Number(response.headers.get('retry-after')) || body?.quota?.retry_after_s || null;
  if (response.status === 429) {
    throw new CheckError(`The free limit is ${body?.quota?.limit ?? 10} checks a minute. Wait ${retryAfter ?? 60} seconds.`, { status: 429, retryAfter });
  }
  if (response.status === 404) throw new CheckError('That address is not a token we can read. A wallet, a pool or a trading pair is not a token mint.', { status: 404 });
  const reason = body?.input_diagnosis?.explanation || body?.error || `HTTP ${response.status}`;
  throw new CheckError(`The check did not run: ${reason}`, { status: response.status, retryAfter });
}

/** Plain text for a terminal or an agent. Never says a token is safe, whatever the answer. */
export function formatResult(body) {
  const a = body.analysis;
  const name = a.token_symbol ? `${a.token_name || a.token_symbol} (${a.token_symbol})` : 'Token';
  const flags = Array.isArray(a.flags) ? a.flags : [];
  const missing = Array.isArray(a.checks_unavailable) ? a.checks_unavailable : [];
  const lines = [clean(name), a.mint, ''];
  if (flags.length) {
    lines.push(`${flags.length} risk flag${flags.length > 1 ? 's' : ''} found:`);
    for (const flag of flags) lines.push(`  - ${flag.id}: ${clean(flag.detail)}`);
  } else {
    lines.push('No risk flags found. That does not mean the token is safe.');
  }
  if (missing.length) lines.push('', `Could not be checked right now: ${missing.map(clean).join(', ')}.`);
  if (a.issuer_controlled?.length) lines.push('', `Controlled by a known issuer by design: ${a.issuer_controlled.map(clean).join(', ')}.`);
  lines.push('', 'Advisory only. These checks can miss a rug and can flag a legitimate token.');
  return lines.join('\n');
}

/** Token names come from whoever created the token: one line, no control or invisible formatting characters, bounded. */
function clean(value) {
  return String(value ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').slice(0, 600).trim();
}
