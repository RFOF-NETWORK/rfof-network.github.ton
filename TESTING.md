# Testing Guide

## Manueller Test Flow

1. Admin registrieren
2. Ausloggen
3. Fünfmal falsches Passwort eingeben
4. Sperrlog im Audit Log Viewer prüfen

## OAuth callback safety check

The GitHub, Google, and Microsoft buttons must not redirect or create a login
without a configured server-side callback. Callback query parameters are
discarded; authorization codes are never accepted as identities. The automated
test asserts that the local `AuthManager` exposes no OAuth code-login methods.

## Automatisierte Tests

```bash
node --test auth.test.mjs
npm ci --prefix services/mcp
npm test --prefix services/mcp
npm audit --prefix services/mcp --audit-level=high
npm run deploy --prefix services/mcp -- --dry-run
python test_tokenizers.py
python test_security_web3.py
python -m unittest discover -s tools -p 'test_*.py'
cargo test --manifest-path tools/rust/repo-update/Cargo.toml
npm ci --prefix apps/ton-connect
npm run lint --prefix apps/ton-connect
npm run build --prefix apps/ton-connect
npm ci --prefix contracts
npm run compile --prefix contracts
npm audit --prefix contracts --audit-level=high
```

Die TON-Connect-Oberfläche und die Contract-Beispiele benötigen Node.js 22 oder
neuer. Der Tact-Quelltext ist nur eine Referenz und wird absichtlich nicht von
CI kompiliert; Details und offizielle Quellen stehen in
[`docs/TON-WORKSPACE.md`](docs/TON-WORKSPACE.md).
Der MCP Worker benötigt Node.js 22.12.0 oder neuer.

## Abgedeckte Szenarien

- OAuth callback without backend is rejected
- Login mit System Account
- Password Strength Validierung
- Account Lockout nach 5 Versuchen
- AES-256 Verschlüsselung/Entschlüsselung
- Audit Log Export
- Session Management
- XSS/CSRF Prevention Checks
