# FunC

`empty.fc` is a compile-only legacy example. FunC is compiled by the
WebAssembly-based `@ton-community/func-js` CLI, so CI does not download a
native compiler.

From `contracts/`:

```bash
npm ci
npm run compile:func
```

Use FunC when maintaining existing contracts. For new TON smart contracts,
review the current TON language recommendations and prefer Tolk.
