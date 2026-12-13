# Deployment Guide

## GitHub Pages (automatisch)

Jeder Push auf den `main`-Branch löst den Workflow
`.github/workflows/final-deploy.yml` (und kompatibel `pages.yml`) aus:

1. HTML/JS werden validiert.
2. Node.js-Tests (`auth.test.mjs`) und Python-Tests laufen.
3. React TON Connect wird gebaut; Tolk/FunC-Beispiele werden kompiliert und
   zusätzliche Python-/Rust-Checks laufen.
4. Einfache Security-/Lint-Checks laufen mit.
5. Bei Erfolg wird die fertige Site samt React-App unter `/ton-connect/` als
   Pages-Artefakt hochgeladen und
   automatisch deployed.
6. Nach Deploy folgt ein Health-Check der Live-URL.

**Live-URL:**
```
https://RFOF-NETWORK.github.io/rfof-network.github.ton/
```

## Lokale Vorschau

```bash
# Beliebigen statischen Server starten, z. B. mit Python:
python3 -m http.server 8080
# Dann im Browser öffnen:
# http://localhost:8080/
```

## Manuelles Deployment auslösen

Im GitHub-Repository → **Actions** → **Deploy Docs and Demo to GitHub Pages**
→ **Run workflow**.

## Umgebungsvariablen / Secrets

Für den reinen Front-end-Build werden keine Secrets benötigt.
Python-Module (Auth, Web3) benötigen `.env` – siehe `.env.example`.

The read-only MCP/RPC Worker in `services/mcp/` is a separate Cloudflare
deployment. It needs operator-provided HTTPS RPC endpoints and Cloudflare's
secret store for provider credentials and its required MCP bearer token. No
endpoint, token, or Cloudflare account details
are committed. See [`docs/MCP-RPC.md`](docs/MCP-RPC.md) for configuration and
security requirements.

## Voraussetzungen

| Tool | Version |
|------|---------|
| Node.js | ≥ 22 |
| Python | ≥ 3.11 |
| Rust | stable |
| pip-Pakete | siehe `requirements.txt` |

Die TON Connect-App und die Contract-Beispiele brauchen keine CI-Secrets und
führen keine Wallet-Transaktionen aus. Der Tact-Compiler ist wegen des
upstream-Deprecated-Status und seiner ungepatchten Audit-Funde nicht Teil des
Builds; siehe [`docs/TON-WORKSPACE.md`](docs/TON-WORKSPACE.md).

## RFOF Connect (Session-Kopplung)

Der Hub ist über `rfof-connect.js` mit dem Zentrum gekoppelt: nach jedem
erfolgreichen Login entsteht parallel die einheitliche RFOF-Session
(`rfof.connect.v1`), beim Logout wird sie serverseitig beendet. Aktivieren
mit einer Zeile vor dem AuthManager-Load:

```html
<script>
  globalThis.__RFOF_CONNECT_CONFIG__ = {
    nodeUrl: "https://<rfof-node>/",   // direkt ...
    // boxUrl: "https://<tgram>/api/rfof", // ... oder durch die TGRAM-Kabel-Box
    timeoutMs: 8000
  };
</script>
```

Ohne Config bleibt der Hub voll funktionsfähig (Serverless parallel, wie
gehabt); ist die Node nicht erreichbar, loggt der Hub `RFOF_PLUG failure`
und läuft weiter.
