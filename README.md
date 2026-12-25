# solana-token-check

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-raphaelbgr-solana-token-check-aa7516a5/badge.svg)](https://www.tensorblock.co/mcp/servers/github-raphaelbgr-solana-token-check-aa7516a5)

Check a Solana token for rug signs from your terminal or your AI agent. Free, no key, no signup, no dependencies.

```sh
npx github:raphaelbgr/solana-token-check JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
```

```text
Jupiter (JUP)
JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN

1 risk flag found:
  - TOP_HOLDERS_CONCENTRATED: the top 10 holder accounts hold 63.74% of the supply (limit 50%) ...

Advisory only. These checks can miss a rug and can flag a legitimate token.

Can it be sold again? https://getrugshield.com/pricing.md (honeypot check, US$0.005 a call)
```

You need Node.js 18 or newer. Pass the token's **mint address**, not its ticker: many tokens share one ticker.

## What it checks

| Check | Why it matters |
| --- | --- |
| Mint authority | The creator can still print more tokens |
| Freeze authority | The creator can stop holders from moving theirs |
| Top holders | Few accounts hold most of the supply |
| Token-2022 extensions | A permanent delegate, a transfer fee or a transfer hook can take or block tokens |
| Launch fee pattern | The pool's fee setup matches one seen on sniped launches |
| Serial launcher | The deployer launched very many tokens and few of them lasted |
| Reported scams | The mint is on a small, incomplete list of publicly reported cases |

**No flags does not mean safe.** These checks can miss a rug, and they can flag a legitimate token. This is information, not financial advice.

## Use it from an AI agent

The package includes a local MCP server with one free tool, `check_solana_token`.

Claude Code:

```sh
claude mcp add solana-token-check -- npx --yes --package=github:raphaelbgr/solana-token-check solana-token-check-mcp
```

Claude Desktop, Cursor and other clients that read a JSON config:

```json
{
  "mcpServers": {
    "solana-token-check": {
      "command": "npx",
      "args": ["--yes", "--package=github:raphaelbgr/solana-token-check", "solana-token-check-mcp"]
    }
  }
}
```

For agents that read skill files, there is a [SKILL.md](SKILL.md).

## More ways to call it

```sh
npx github:raphaelbgr/solana-token-check <mint> --json     # the full answer
curl https://getrugshield.com/v1/trial/token-risk/<mint>   # plain HTTP, no install
python examples/check.py <mint>                            # Python standard library
```

The command exits with `0` when it finds no flags, `1` when it finds at least one and `2` when a check did not run, so it fits in a script. [filter-list.sh](examples/filter-list.sh) keeps only the unflagged mints of a list.

## Limits and data

- 10 checks a minute per connection. Results can be up to 2 minutes old.
- Your request goes to `getrugshield.com`, which runs the checks. It keeps the request, without your IP address, for up to 30 days. Never send a private key: no check needs one.
- The code in this repository is the client. The checks run on the server.

## Paid checks

The same service has checks this free one does not include. They are paid per call in USDC through [x402](https://www.x402.org/), with no account.

| Question | Request | Price |
| --- | --- | --- |
| Can this token be sold again? Simulates real sales | `GET /v1/solana-honeypot-check?mint=` | US$0.005 |
| One verdict with a 0 to 100 score | `GET /v1/solana-token-verdict?mint=` | US$0.005 |
| What would this transaction do before I sign it? | `POST /v1/tx-guard` | US$0.01 |

Details for agents: [agents.md](https://getrugshield.com/agents.md). Current prices: [pricing.md](https://getrugshield.com/pricing.md).

## License

[MIT](LICENSE). Made by the people behind [RugShield](https://getrugshield.com/).
