# Repository tools

## Python GitHub clone/update CLI

The standard-library CLI clones public GitHub repositories over HTTPS and
fast-forwards existing GitHub clones. It never invokes a shell:

```bash
python tools/github_repo.py clone https://github.com/OWNER/REPOSITORY
python tools/github_repo.py clone https://github.com/OWNER/REPOSITORY.git --destination ./checkout
python tools/github_repo.py update ./checkout
```

Updates use `git pull --ff-only`; divergent histories are not merged
automatically. Only HTTPS URLs whose host is exactly `github.com` are accepted.
Private repositories and GitHub App installation are outside this CLI's scope.

Run its unit tests from the repository root:

```bash
python -m unittest discover -s tools -p 'test_*.py'
```

## Rust updater

`rust/repo-update` is a dependency-free Rust CLI for fast-forwarding an
existing HTTPS GitHub clone:

```bash
cargo run --manifest-path tools/rust/repo-update/Cargo.toml -- ./checkout
cargo test --manifest-path tools/rust/repo-update/Cargo.toml
```

This is a host-side Git helper, not a TON smart-contract compiler or a contract
deployment tool. It verifies the clone and GitHub origin, then runs
`git pull --ff-only`.
