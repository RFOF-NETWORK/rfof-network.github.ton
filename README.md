# rfof-network.github.ton

[![CI](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/ci.yml/badge.svg)](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/pages.yml/badge.svg)](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/pages.yml)
[![Final Deploy](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/final-deploy.yml/badge.svg)](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/final-deploy.yml)

PRAIAI[Copilot(PRAI[Gemini/GoogleAI{Deepseek}]GPT) #BlueDeepGold macht alles nutzbar in GitHub von RFOF-NETWORK.
Mit eigener Python Paket Reihe v0.1.0 **multi_spark_tokenizer_python_paket**

[![Python Package](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/python-publish.yml/badge.svg)](https://github.com/RFOF-NETWORK/rfof-network.github.ton/actions/workflows/python-publish.yml)

## Live Demo & Docs

- 🌐 **Live Demo (GitHub Pages):** <https://RFOF-NETWORK.github.io/rfof-network.github.ton/>
- 📖 Projektdoku: [`docs/README.md`](docs/README.md)
- 🚀 Deployment-Guide: [`DEPLOYMENT.md`](DEPLOYMENT.md)
- 🔐 Security-Policy: [`SECURITY.md`](SECURITY.md)
- 🔑 OAuth2 Setup: [`OAUTH2-SETUP.md`](OAUTH2-SETUP.md)
- 🧪 Testing Guide: [`TESTING.md`](TESTING.md)
- ⚡ TON and polyglot workspace: [`docs/TON-WORKSPACE.md`](docs/TON-WORKSPACE.md)
- 🔌 Read-only MCP/RPC Worker: [`docs/MCP-RPC.md`](docs/MCP-RPC.md)

## Prototype capabilities and limits

- Browser-only **System Account prototype** (local data; not production authentication)
- GitHub/Google/Microsoft login buttons fail closed until a server-side OAuth backend is configured
- AES-256-GCM Secure Note, SHA256→SHA512 Passwort-Flow, Lockout, Audit Logs
- Admin Panel mit User-Überblick und Export-Funktionen
- **PRAIAI Chat UI** im Frontend mit lokaler Antwort-Engine (Demo, kein externer API-Key nötig)
- Rollen-Quota für Chat: **Admin unbegrenzt**, **User mit Tageslimit** (Nachrichten/Tokens)
- Silent-Autonomy-Hinweise für erkannte Themen (z. B. Wallet/Admin/Security/Tokenizer)

The static site is not a production identity, profile, wallet-custody, bridge,
or blockchain-node service. The separate MCP Worker exposes read-only status
calls only and must be deployed/configured independently; it does not sign or
broadcast transactions.

## Schneller Test

```bash
node --test auth.test.mjs
npm ci --prefix services/mcp
npm test --prefix services/mcp
python test_tokenizers.py
python -m unittest discover -s tools -p 'test_*.py'
cargo test --manifest-path tools/rust/repo-update/Cargo.toml
npm ci --prefix apps/ton-connect
npm run build --prefix apps/ton-connect
npm ci --prefix contracts
npm run compile --prefix contracts
```

The TON Connect React app and isolated Tolk/FunC compiler examples are described
in [`docs/TON-WORKSPACE.md`](docs/TON-WORKSPACE.md). The Tact example is
reference-only because upstream has deprecated Tact; its compiler is not
installed in CI.

# Mein Tokenizer-Projekt

Ein Lernprojekt, um zu verstehen, wie LLMs Text (Buchstaben, Zahlen,
Sonderzeichen) in etwas umwandeln, mit dem sie rechnen können.

## Was ist hier drin?

| Datei | Was sie zeigt |
|---|---|
| `char_tokenizer.py` | Zeichen-Tokenizer: jedes Zeichen = eine Zahl (ID) |
| `bpe_tokenizer.py` | BPE-Tokenizer: das Verfahren, das echte LLMs (GPT, Llama, ...) nutzen |

## Grundkonzepte

- **Tokenisierung**: Text → Zahlen. Ein Modell "liest" keine Buchstaben,
  sondern nur Zahlen (IDs), die auf Text-Bausteine zeigen.
- **Vokabular**: die Liste aller möglichen Tokens, die ein Modell kennt.
- **BPE (Byte Pair Encoding)**: häufige Buchstaben-Kombinationen werden
  automatisch zu einem einzigen Token verschmolzen. Macht das Modell
  effizienter, weil häufige Wortteile weniger "Denkschritte" brauchen.

## Installation

```bash
pip install git+https://github.com/RFOF-NETWORK/rfof-network.github.ton.git
```

## Ausführen

```bash
python3 char_tokenizer.py
python3 bpe_tokenizer.py
python3 test_tokenizers.py
python3 test_security_web3.py
```

## Als Python-Paket nutzen

## Neue Module

- `auth.py`: Basic Auth, OAuth2-Provider (Google/GitHub), JWT
- `crypto_utils.py`: SHA256/SHA512, Double-Hashing, Password-Salting, AES-GCM
- `web3_integration.py`: Wallet-Handling, Contract-Laden, Transaction Signing
- `config.py`: Environment-Variablen-Config via `.env`
- `logging_utils.py`: zentrales Logging
- `errors.py`: modulare Fehlerklassen


```python
from multi_spark_tokenizer_python_paket import CharTokenizer, BPETokenizer

# Zeichen-Tokenizer
tok = CharTokenizer()
ids = tok.encode("Hallo Welt!")
text = tok.decode(ids)
print(ids)   # [32, 9, 22, 22, 25, 0, ...]
print(text)  # 'Hallo Welt!'

# BPE-Tokenizer
bpe = BPETokenizer(anzahl_merges=20)
bpe.trainieren("python python python lernen lernen")
tokens = bpe.tokenisieren("python")
print(tokens)  # ['python</w>']
```

## Warum das der richtige erste Schritt ist

Bevor ein LLM irgendetwas "versteht", muss der Text erst in Zahlen
umgewandelt werden. Dieses Projekt zeigt genau diesen ersten,
fundamentalen Schritt - ganz ohne dass man ein riesiges Modell
braucht oder trainieren muss.

## Lizenz

Siehe [PRAIAI_LICENSE](./PRAIAI_LICENSE)


## Ökosystem-Grundsatz: verbinden statt ersetzen

Dieses Repo ist Teil des RFOF-NETWORK-Ökosystems (Zentrum:
[rfof-mining-blockchain](https://github.com/RFOF-NETWORK/rfof-mining-blockchain)).
Alles, was hier bereits existiert, bleibt: neue Fähigkeiten werden
**parallel zum Bestehenden** angeschlossen — Serverless ∥ Serverfull,
RFOF Connect ∥ bestehende Logins, Box ∥ direkte Node. Nichts wird ersetzt
oder abgeschaltet; fällt ein Bein aus, tragen die anderen weiter. So entsteht
stetig mehr, und das Netz wird mit jedem Anschluss stabiler.

Rolle in dieser Ordnung: der **PRAI-Hub** (Auth, BIP39, KI-Chat, RBAC,
Contracts) — Entwickler-Grad 4: eigene Auth (15 min, CSRF, Lockout) und die
vereinheitlichte RFOF-Session sind bereits angeschlossen (Stecker gekoppelt
in auth.js, `RFOF_PLUG` im Log sichtbar).


## Ökosystem-Matrix (identisch in allen READMEs)

Diese Matrix steht **wortgleich in allen Repos** — egal von wo aus man
sie liest, das Bild ist dasselbe: sieben Knoten, ein Netz, eine Ordnung
(**verbinden statt ersetzen**). Bestehendes bleibt, Neues wird parallel
angeschlossen; so entsteht stetig mehr und das Netz wird stabiler.

| # | Repo | Rolle im Netz | Connect-Punkt | Session | Grad |
|---|------|---------------|---------------|---------|------|
| 1 | [rfof-mining-blockchain](https://github.com/RFOF-NETWORK/rfof-mining-blockchain) | Zentrum: PoWS-Kette (Go), Wallet-UI, SDK/ABI, Unified rApp Center | Quelle des RFOF-Connect-Steckers + rApp-Registry (`web/apps/rapp-registry.json`) | `rfof.connect.v1` (Quelle) + on-chain `X-RFOF-Session` | 5 |
| 2 | [TGRAM](https://github.com/RFOF-NETWORK/TGRAM) | Telegram Mini App: Trading, Launchpad, Mining, Stars, KI-Gateway | Kabel-Box (16 Steckdosen, `api/_rfof.js`) | `rfof.connect.v1` via Box + Supabase + Telegram initData | 5 |
| 3 | [TON-Coin](https://github.com/RFOF-NETWORK/TON-Coin) | TON-dApp-Fundament: TonConnect, Swap, Launchpad, Global Profile API | TonConnect + ton_proof (TABU — korrekt) + Stecker-Anschluss vorbereitet | Telegram initData + GitHub Device-Flow | 5 |
| 4 | [rfof-network.github.ton](https://github.com/RFOF-NETWORK/rfof-network.github.ton) | PRAI-Hub: Auth, BIP39, KI-Chat, RBAC, Contracts | Stecker gekoppelt (`_rfofPlug`/`_rfofUnplug` in auth.js) | Hub-Session (15 min, CSRF, Lockout) + `rfof.connect.v1` | 4 |
| 5 | [PRAI-MTK-NEC](https://github.com/RFOF-NETWORK/PRAI-MTK-NEC) | AI-Studio-App + rApp-Center (Banking-rApp) + Alchemy-Demo | rApp in der Unified-Registry + Stecker-Anschluss | offen | 1 |
| 6 | [RFOF-NETWORK-CORE](https://github.com/RFOF-NETWORK/RFOF-NETWORK-CORE) | Android-Basis-App + frontend + contracts | Stecker anschließbar | Skeleton | 1 |
| 7 | [MajoranaQubitBytes-](https://github.com/RFOF-NETWORK/MajoranaQubitBytes-) | Quantum-Android-Skeleton | Stecker anschließbar | Skeleton | 1 |
| 8 | [RFOF-NETWORK.github.io](https://github.com/RFOF-NETWORK/RFOF-NETWORK.github.io) | **Ebene über allem**: reine Domain-Oberseite, keine Entwicklung | — | statisch | TABU |

Grad-Legende: **1** statisch + CI/Pages + Hygiene · **2** + Auth (eigen oder
fremd, CSRF/Lockout) · **3** + Settings/Profil mit Maske · **4** +
vereinheitlichte Session (`rfof.connect.v1`) · **5** + Kettendaten live
(Node/ABI-Sockets, Cells, Transfers). Grad 1 → 4 schafft der eine
RFOF-Connect-Stecker, ohne Design oder Theming anzutasten — jede Website
behält ihr Gesicht, alle sprechen dieselbe Session-Sprache.

Zeile 8 ist **TABU**: `RFOF-NETWORK.github.io` ist die Ebene über allem —
dieses Repo wird niemals von uns bzw. der KI angefasst oder
weiterentwickelt; es bleibt dauerhaft unberührt.
