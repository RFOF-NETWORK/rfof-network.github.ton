# Read-only Multi-chain MCP and REST Worker

`services/mcp/` is a Cloudflare Worker that provides a stateless MCP endpoint
and a small REST API. It supports read-only status queries for Bitcoin Core,
Ethereum JSON-RPC, and TON Center. The service does not sign, submit, or
broadcast transactions, and it does not operate a blockchain node or validator.

The Worker uses the official MCP TypeScript v2 server package
(`@modelcontextprotocol/server` 2.4.0), which supports the MCP
2026-07-28 protocol revision. The handler also serves stateless 2025-era MCP
requests for compatibility. MCP v2 removes protocol sessions and the GET
stream endpoint; the modern transport uses per-request HTTP exchanges.

## Endpoints and tools

| Route / tool | Behavior |
|---|---|
| `GET /health` | Unauthenticated service liveness response |
| `GET /api/v1/networks` | Lists the fixed supported networks and endpoint configuration state |
| `GET /api/v1/networks/{bitcoin,ethereum,ton}` | Queries one configured read-only provider |
| `POST /mcp` | Stateless MCP Streamable HTTP endpoint |
| `list_networks` | MCP tool listing the same fixed supported networks |
| `get_bitcoin_status` | Calls Bitcoin Core `getblockchaininfo` |
| `get_ethereum_status` | Calls `eth_chainId`, `eth_blockNumber`, and `eth_syncing` |
| `get_ton_status` | Reads TON Center `masterchainInfo` |

Unavailable providers return a sanitized `available: false` status; errors do
not include provider responses, URLs, credentials, or raw exception messages.
The Ethereum block height is returned as a decimal string to preserve large
values.

## Configure and deploy

Requirements: Node.js 22.12.0 or newer and a Cloudflare account with Workers
deployment access.

```bash
cd services/mcp
npm ci
npm test
npm audit --audit-level=high
npm run dev
npm run deploy
```

`wrangler login` is required before deployment. Configure the variables for the
deployed Worker in its Cloudflare environment; use the Wrangler secret store
for credentials and tokens:

| Variable / secret | Required | Purpose |
|---|---|---|
| `BITCOIN_RPC_URL` | For Bitcoin | HTTPS endpoint for a trusted Bitcoin Core RPC gateway |
| `BITCOIN_RPC_USERNAME` / `BITCOIN_RPC_PASSWORD` | Together, if used | HTTP Basic credentials for the Bitcoin gateway |
| `ETHEREUM_RPC_URL` | For Ethereum | HTTPS JSON-RPC endpoint |
| `TONCENTER_API_URL` | No | HTTPS-compatible `masterchainInfo` URL; defaults to `https://toncenter.com/api/v3/masterchainInfo` |
| `TONCENTER_API_KEY` | No | Toncenter API key sent in the `X-API-Key` header |
| `MCP_BEARER_TOKEN` | Required | Shared bearer credential required by REST and MCP routes |
| `MCP_ALLOWED_HOSTNAMES` | Optional | Comma-separated Host header allowlist (hostnames only) |
| `MCP_ALLOWED_ORIGINS` | For browser clients | Comma-separated exact browser origins, including scheme |

For secrets, run `npm exec -- wrangler secret put NAME` from this directory.
Set the allowlists as non-secret Worker variables. The Worker returns `503`
from REST/MCP routes until `MCP_BEARER_TOKEN` is configured; `/health` remains
available. Origin-bearing requests are rejected unless their exact origin is
configured; native MCP clients without an `Origin` header are supported. Host
validation checks the request against the configured hostname allowlist (or
the current request hostname when no allowlist is set).

This shared bearer guard is not an OAuth authorization server or a
multi-user identity system. For public, multi-user MCP access, deploy an
OAuth-capable resource server with audience and scope validation as specified
by MCP; never reuse an upstream RPC credential as the MCP token.

Bitcoin Core RPC is privileged. Do not expose a node's RPC port publicly;
place an authenticated, network-restricted HTTPS gateway in front of it. Do
not put credentials in RPC URLs. The Worker accepts only HTTPS URLs with DNS
hostnames and rejects localhost, IP-literal hosts, redirects, and partial
Bitcoin Basic-auth pairs. RPC calls have an 8-second timeout; requests and
provider responses are bounded. Apply Cloudflare rate limits before exposing a
public endpoint.

No RPC endpoint, Cloudflare account, OAuth provider registration, or secret was
provided for this repository. Therefore the checked-in Worker is deployable
code, but live Bitcoin/Ethereum status remains unconfigured until an operator
supplies those values. TON Center's public endpoint is used by default and is
subject to its published rate limits.

## Tests

The tests mock all upstream RPC responses and exercise MCP discovery/tool
calls, REST routes, authentication, Origin and Host validation, size limits,
timeouts/configuration handling, and sanitized failures. They do not make
transactions or require provider credentials:

```bash
npm test
npm audit --audit-level=high
npm run deploy -- --dry-run
```

## Official documentation

- [MCP 2026-07-28 Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)
- [MCP authorization and token audience requirements](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- [Official MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Cloudflare remote MCP Worker guide](https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/)
- [Cloudflare MCP handler API](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/)
- [Bitcoin Core `getblockchaininfo`](https://bitcoincore.org/en/doc/25.0.0/rpc/blockchain/getblockchaininfo/)
- [Ethereum Execution APIs](https://ethereum.github.io/execution-apis/)
- [TON Center API v3 masterchain info](https://docs.ton.org/api/v3/blockchain-data/get-masterchain-info)

## Public repository review

Public RFOF ecosystem projects were inspected as references, not copied or
modified:

- [TGRAM](https://github.com/RFOF-NETWORK/TGRAM) contains a Cloudflare Worker,
  serverless API routes, and a GitHub device-flow helper. Its device flow uses
  broad `repo` scope and is not GitHub App installation; it is not reused here.
- [TON-Coin](https://github.com/RFOF-NETWORK/TON-Coin) contains TON Connect and
  a profile API authenticated with Telegram WebApp data. That API is not a
  GitHub/Google/Microsoft login service or a public multi-chain RPC gateway.
- [AbilityChain](https://github.com/QCH-L-C/AbilityChain) has a small custom
  JSON-RPC prototype, not a standard blockchain node or a hardened public MCP
  service; it is not reused.
- [ton-org/kit MCP package](https://github.com/ton-org/kit/tree/main/packages/mcp)
  is an existing TON MCP implementation worth evaluating separately. Its
  signing/transaction capabilities and current protocol compatibility require
  an independent security review before reuse.

These are architectural leads, not proof of production readiness or deployment
access. No other repository was changed.
