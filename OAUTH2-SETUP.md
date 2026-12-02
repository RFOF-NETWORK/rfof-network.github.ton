# OAuth Setup (GitHub / Google / Microsoft)

## Status in diesem Repository

GitHub Pages hosts a static frontend, not an OAuth callback service. Provider
login is intentionally unavailable: the browser no longer stores client IDs or
turns a returned authorization code into an identity. A callback query is
discarded and reported as unconfigured. No provider credentials, registered
redirect URIs, session backend, or GitHub App slug were supplied, so none are
invented here.

The local System Account flow is browser-only prototype data and is not
production authentication. Do not use its roles, sessions, or local storage to
protect real accounts, profile data, or blockchain operations.

## Requirements before enabling provider login

Deploy a dedicated HTTPS backend with a registered callback URI, server-side
client credentials, secure session storage/issuance, provider-specific token
verification, logout/revocation handling, and a database-backed identity
mapping. Keep provider secrets and refresh tokens in the backend's secret
store. A public client ID alone does not implement sign-in.

### GitHub

OAuth user authorization and GitHub App installation are distinct flows. For
user sign-in, exchange the short-lived callback code server-side and fetch the
authenticated GitHub user using the resulting token. Validate the returned
`state`. Keep API permissions and scopes minimal.

For repository access as a GitHub App, configure its public slug, permissions,
webhook/callback URLs, and installation flow separately. The installation
`setup_url` and OAuth callback are not interchangeable. Verify an
`installation_id` with GitHub before using it, and mint short-lived installation
tokens server-side.

### Google

Use the web-server authorization-code flow with the exact registered redirect
URI. Validate `state`, exchange the code on the backend, and verify the OIDC ID
token signature and its `iss`, `aud`, `exp`, and (when used) `nonce` claims.
Request only `openid profile email` for basic sign-in; request offline access
only when a backend actually needs it.

### Microsoft

Use the authorization-code flow with a per-request `state`, OIDC `nonce`, and
PKCE (`S256`). Exchange the code server-side, validate the ID token and issuer,
and choose the intended tenant authority and API scopes deliberately.

## Security checklist

- Require HTTPS and exact callback URI matches.
- Generate and validate single-use `state`; use PKCE and OIDC `nonce` where supported.
- Verify provider-issued tokens and stable provider subject IDs on the backend.
- Never trust an email address alone to link accounts.
- Keep secrets, refresh tokens, and session signing keys server-side.
- Protect callback responses and remove authorization parameters from browser URLs.
- Audit and rate-limit login, account linking, and logout endpoints.

## Official documentation

- [GitHub OAuth authorization flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
- [GitHub App user authorization](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-with-a-github-app-on-behalf-of-a-user)
- [GitHub App setup URL](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/about-the-setup-url)
- [Google OAuth for web server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google OpenID Connect reference](https://developers.google.com/identity/openid-connect/reference)
- [Microsoft authorization-code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)
