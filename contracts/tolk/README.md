# Tolk

`empty.tolk` is compiled by the Node/WASM wrapper `@ton/tolk-js`; the wrapper
does not require a separate native compiler installation.

From `contracts/`:

```bash
npm ci
npm run compile:tolk
```

The current Tolk compiler version is pinned by `package-lock.json`. For a full
project lifecycle with tests and deployment configuration, follow the TON
documentation's Acton workflow rather than treating this smoke example as a
production contract.
