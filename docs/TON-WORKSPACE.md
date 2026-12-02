# TON and polyglot workspace

This repository now includes a small, documentation-led starter for TON wallet
connection, contract compiler checks, and repository maintenance tools. The
examples are deliberately isolated from the existing static demo and are not
production contracts or a token/bridge implementation.

## Components

| Path | Purpose | Local check |
|---|---|---|
| `apps/ton-connect/` | React + TypeScript wallet connection UI | `npm ci && npm run lint && npm run build` |
| `contracts/tolk/` | Current Tolk compiler smoke example | `npm ci && npm run compile:tolk` in `contracts/` |
| `contracts/func/` | FunC compatibility compiler smoke example | `npm ci && npm run compile:func` in `contracts/` |
| `contracts/tact/` | Tact legacy reference source | See the Tact status below |
| `tools/github_repo.py` | Safe public GitHub clone and fast-forward CLI | `python -m unittest discover -s tools -p 'test_*.py'` |
| `tools/rust/repo-update/` | Rust host-side GitHub clone updater | `cargo test --manifest-path tools/rust/repo-update/Cargo.toml` |
| `services/mcp/` | Stateless read-only MCP and REST status service for configured Bitcoin/Ethereum/TON RPCs | `npm ci && npm test && npm audit --audit-level=high` |

CI checks the React build and MCP Worker bundle, compiles the Tolk and FunC
examples, audits installed Node dependencies, and runs the Python and Rust
tests. GitHub Pages deploys the React app beneath `/ton-connect/` and publishes
its manifest and PNG icon with the built assets. The MCP Worker is deployed
separately by an operator and is not published by GitHub Pages.

## TON Connect behavior and setup

The React app uses the official `@tonconnect/ui-react` provider and
`TonConnectButton`. The public manifest is
`apps/ton-connect/public/tonconnect-manifest.json`; it points to this site's
HTTPS GitHub Pages URL and to a 180 × 180 PNG icon. The manifest must remain
publicly reachable without authentication. If the repository owner or Pages
URL changes, update the manifest URL, icon URL, and Vite base path together.

The sample requires an explicit wallet connection, disables SDK analytics, and
only displays wallet-provided public account details. It does not sign messages,
send transactions, deploy contracts, or request a seed phrase. CI does not need
a wallet, signing key, or blockchain credentials.

The earlier GitHub App/profile messages are not configured by this starter:
the GitHub App installation flow still requires the operator's public App slug,
and profile load/save still requires a deployed HTTPS API. Neither an App slug
nor a backend endpoint is invented or committed here. Keep App secrets and
profile credentials server-side.

The static site's GitHub, Google, and Microsoft OAuth callback simulation has
been removed. Provider buttons now fail closed until a server-side callback,
token verification, and session backend have been deployed and registered.
Browser-stored Client-IDs were removed because they did not make the OAuth
flow real. See [`OAUTH2-SETUP.md`](../OAUTH2-SETUP.md).

Likewise, this workspace does not implement Spider Cloud/InterBOxSpiderWeb,
TON-Coin token operations, or a TGRAM bridge. Those require the canonical
contract addresses, bridge/API protocol, network configuration, and security
requirements; a wallet-connect button is not a bridge or blockchain
integration.

## Read-only MCP and chain status

`services/mcp/` is a separate Cloudflare Worker using the official MCP v2 SDK.
It exposes only fixed read operations: Bitcoin Core `getblockchaininfo`,
Ethereum `eth_chainId`/`eth_blockNumber`/`eth_syncing`, and TON Center
`masterchainInfo`. RPC URLs are operator configuration, never request inputs.
No wallet keys, transaction signing, broadcasting, mining, or consensus changes
are included. Bitcoin and Ethereum status remain unavailable until the
operator configures HTTPS providers; no API keys, endpoint URLs, or Cloudflare
credentials were supplied.

See [`MCP-RPC.md`](MCP-RPC.md) for deployment steps and a review of public
TGRAM, TON-Coin, AbilityChain, and ton-org MCP projects. Their code was not
copied or modified.

## Contracts and language status

The TON documentation recommends Tolk for new smart contracts and describes
Acton as the higher-level build/test workflow. This repository uses the
official Node/WASM Tolk compiler for a deterministic smoke check; use
[Acton's installation](https://ton-blockchain.github.io/acton/docs/installation)
and [CI guide](https://ton-blockchain.github.io/acton/docs/ci-setup) when
building a complete contract project.

FunC remains in the workspace only as a compiler-checked compatibility
example. Tact is retained as a reference source because the requested
ecosystem included it, but the upstream Tact compiler project currently marks
the language deprecated and recommends Tolk. Its current npm package also
produced high-severity dependency audit findings without an available
compatible fix in this workspace. The Tact compiler is therefore not installed
or run in CI; check upstream support and audit dependencies before maintaining
legacy Tact contracts.

None of the sample contracts is audited, tested in a blockchain emulator, or
safe to deploy. Rust is used for host-side repository tooling only; this
workspace does not claim that Rust compiles TON contracts.

## GitHub repository tools

The Python CLI accepts public HTTPS URLs on the exact `github.com` host. Its
clone command passes arguments directly to Git, without a shell. The update
command checks the existing worktree and origin, then runs `git pull
--ff-only`, so it never creates a merge commit for divergent histories. The
Rust CLI provides the same fast-forward-only update behavior for a local
GitHub-origin worktree. Neither tool implements GitHub App installation or
private-repository authentication.

## Official documentation

- [TON smart-contract overview and language recommendations](https://docs.ton.org/contracts/overview)
- [TON Connect getting started and manifest](https://docs.ton.org/applications/ton-connect/get-started)
- [TON Connect React SDK](https://github.com/ton-connect/sdk/tree/main/packages/ui-react)
- [Tolk compiler Node/WASM wrapper](https://github.com/ton-blockchain/tolk-js)
- [Acton install](https://ton-blockchain.github.io/acton/docs/installation) · [Acton CI](https://ton-blockchain.github.io/acton/docs/ci-setup)
- [FunC overview](https://docs.ton.org/languages/func/overview) · [FunC Node/WASM compiler](https://github.com/ton-community/func-js)
- [Tact compiler status and installation](https://github.com/tact-lang/tact)
- [React documentation](https://react.dev/learn) · [Vite guide](https://vite.dev/guide/)
- [Rust Cargo book](https://doc.rust-lang.org/cargo/)
- [MCP Streamable HTTP specification (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)
- [Cloudflare remote MCP Worker guide](https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/)
- [GitHub OAuth authorization](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [Google OAuth web-server flow](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Microsoft authorization-code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)
- [TON Center API v3 masterchain info](https://docs.ton.org/api/v3/blockchain-data/get-masterchain-info)
