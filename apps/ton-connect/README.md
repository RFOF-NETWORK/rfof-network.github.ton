# TON Connect React starter

This app is a small React and TypeScript example using the official
[`@tonconnect/ui-react`](https://github.com/ton-connect/sdk/tree/main/packages/ui-react)
provider and wallet button.

## Run locally

```bash
npm ci
npm run dev
```

The app is also built and checked with:

```bash
npm run lint
npm run build
```

The TON Connect manifest is in `public/tonconnect-manifest.json`; its public
HTTPS URL and PNG icon must be deployed together. The Vite base path is set for
the repository's GitHub Pages site at `/rfof-network.github.ton/ton-connect/`.

The demo requires an explicit wallet connection, disables SDK analytics, and
only displays the wallet address and network. It does not request signatures or
send transactions. Do not add wallet seed phrases, private keys, or signing
secrets to the frontend or CI.

See [`../../docs/TON-WORKSPACE.md`](../../docs/TON-WORKSPACE.md) for the full
workspace layout and official documentation links.
