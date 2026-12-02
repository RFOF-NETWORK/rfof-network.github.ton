# TON contract compiler examples

The sample contracts are intentionally empty smoke examples. Compile the
supported examples with Node.js 22 or newer:

```bash
npm ci
npm run compile
```

The scripts compile `tolk/empty.tolk` with the official `@ton/tolk-js`
WebAssembly compiler and `func/empty.fc` with `@ton-community/func-js`.
Generated output is written to the ignored top-level `build/ton/` directory.
`npm audit --audit-level=high` checks the pinned compiler dependency tree.

## Tact compatibility sample

`tact/empty.tact` is kept as a small legacy reference because the official Tact
compiler repository now marks Tact as deprecated and recommends Tolk. The
compiler is deliberately not installed or run in CI: its current npm package
reported high-severity transitive dependency advisories without a compatible
fix in the current release. Use Tact only to maintain existing projects, and
review its current status and dependency audit before compiling it.

These are compiler smoke checks, not audited contracts. Do not deploy the
examples or treat them as wallet, bridge, or token implementations.

See [`../docs/TON-WORKSPACE.md`](../docs/TON-WORKSPACE.md) and each language's
official docs linked there.
