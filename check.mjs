#!/usr/bin/env node
import { CheckError, checkToken, formatResult } from './lib.mjs';

const HELP = `Usage: solana-token-check <mint> [<mint> ...] [--json]

Checks Solana tokens for known risk signs. Free, no key, 10 checks a minute.

  --json   print the full answer
  --help   print this text

Exit code: 0 no flags, 1 at least one flag, 2 a check did not run.`;

const args = process.argv.slice(2);
const mints = args.filter((arg) => !arg.startsWith('-'));
if (args.includes('--help') || args.includes('-h') || !mints.length) {
  console.log(HELP);
  process.exit(mints.length || args.length ? 0 : 2);
}

let code = 0;
let done = 0;
for (const [index, mint] of mints.entries()) {
  try {
    const body = await checkToken(mint);
    if (index) console.log('');
    console.log(args.includes('--json') ? JSON.stringify(body.analysis, null, 2) : formatResult(body));
    done += 1;
    if (body.analysis.flags?.length) code = Math.max(code, 1);
  } catch (error) {
    if (!(error instanceof CheckError)) throw error;
    console.error(`${mint}: ${error.message}`);
    code = 2;
  }
}
if (done && !args.includes('--json')) {
  console.log('\nCan it be sold again? https://getrugshield.com/pricing.md (honeypot check, US$0.005 a call)');
}
process.exitCode = code;
