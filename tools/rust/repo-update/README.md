# Rust GitHub repository updater

This crate is a small host-side CLI. It accepts a local repository directory,
checks that it is a Git worktree with an HTTPS `github.com` origin, and invokes
`git pull --ff-only`. It does not merge divergent branches or execute a shell.

```bash
cargo run --manifest-path tools/rust/repo-update/Cargo.toml -- ./checkout
cargo test --manifest-path tools/rust/repo-update/Cargo.toml
```

Rust is used here for repository tooling. This crate does not compile TON
smart contracts.
