#!/usr/bin/env python3
"""Clone public GitHub repositories and fast-forward existing GitHub clones."""

import argparse
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit


_COMPONENT = re.compile(r"^[A-Za-z0-9_.-]+$")


def github_repository_name(url):
    parsed = urlsplit(url)
    if (
        parsed.scheme != "https"
        or parsed.hostname is None
        or parsed.hostname.lower() != "github.com"
        or parsed.username is not None
        or parsed.password is not None
        or parsed.port is not None
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("use a public HTTPS URL from github.com")

    parts = parsed.path.strip("/").split("/")
    if len(parts) != 2:
        raise ValueError("URL must have the form https://github.com/owner/repository")

    owner, repository = parts
    if repository.endswith(".git"):
        repository = repository[:-4]
    if not all(_COMPONENT.fullmatch(part) and part not in {".", ".."} for part in (owner, repository)):
        raise ValueError("owner and repository must be valid GitHub path components")
    return repository


def clone_repository(url, destination=None):
    repository = github_repository_name(url)
    target = Path(destination or repository)
    if target.exists():
        raise ValueError("destination already exists; choose an empty path")
    subprocess.run(["git", "clone", "--", url, str(target)], check=True)
    return target


def update_repository(path):
    target = Path(path)
    if not target.is_dir():
        raise ValueError("repository path must be an existing directory")
    subprocess.run(
        ["git", "-C", str(target), "rev-parse", "--show-toplevel"],
        check=True,
        stdout=subprocess.DEVNULL,
    )
    remote = subprocess.run(
        ["git", "-C", str(target), "remote", "get-url", "origin"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    github_repository_name(remote)
    subprocess.run(["git", "-C", str(target), "pull", "--ff-only"], check=True)
    return target


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)

    clone = commands.add_parser("clone", help="clone a public GitHub repository")
    clone.add_argument("url")
    clone.add_argument("--destination")

    update = commands.add_parser("update", help="fast-forward a GitHub clone")
    update.add_argument("path")

    args = parser.parse_args(argv)
    try:
        if args.command == "clone":
            result = clone_repository(args.url, args.destination)
            print("Cloned repository to {}".format(result))
        else:
            result = update_repository(args.path)
            print("Updated repository at {}".format(result))
    except (ValueError, FileNotFoundError, subprocess.CalledProcessError) as error:
        print("Repository operation failed: {}".format(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
