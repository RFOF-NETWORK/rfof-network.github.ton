use std::env;
use std::path::Path;
use std::process::{self, Command};

fn is_github_https_remote(remote: &str) -> bool {
    let Some(repository) = remote.strip_prefix("https://github.com/") else {
        return false;
    };
    let repository = repository.strip_suffix(".git").unwrap_or(repository);
    let parts: Vec<&str> = repository.split('/').collect();
    parts.len() == 2
        && parts.iter().all(|part| {
            !part.is_empty()
                && *part != "."
                && *part != ".."
                && part
                    .chars()
                    .all(|character| character.is_ascii_alphanumeric() || "_.-".contains(character))
        })
}

fn run_git(path: &Path, args: &[&str]) -> Result<String, String> {
    let output = Command::new("git")
        .arg("-C")
        .arg(path)
        .args(args)
        .output()
        .map_err(|error| format!("could not start git: {error}"))?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).trim().to_owned());
    }

    Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

fn update_repository(path: &Path) -> Result<(), String> {
    if !path.is_dir() {
        return Err("path must be an existing Git repository directory".to_owned());
    }

    run_git(path, &["rev-parse", "--show-toplevel"])?;
    let remote = run_git(path, &["remote", "get-url", "origin"])?;
    if !is_github_https_remote(&remote) {
        return Err("origin must be an HTTPS GitHub repository URL".to_owned());
    }

    run_git(path, &["pull", "--ff-only"])?;
    Ok(())
}

fn main() {
    let mut args = env::args_os().skip(1);
    let Some(path) = args.next() else {
        eprintln!("Usage: rfof-repo-update <github-clone-path>");
        process::exit(2);
    };
    if args.next().is_some() {
        eprintln!("Usage: rfof-repo-update <github-clone-path>");
        process::exit(2);
    }

    let path = Path::new(&path);
    match update_repository(path) {
        Ok(()) => println!("Updated repository at {}", path.display()),
        Err(error) => {
            eprintln!("Repository update failed: {error}");
            process::exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::is_github_https_remote;

    #[test]
    fn accepts_github_https_clone_urls() {
        assert!(is_github_https_remote(
            "https://github.com/example/project.git"
        ));
        assert!(is_github_https_remote(
            "https://github.com/example/project"
        ));
    }

    #[test]
    fn rejects_other_hosts_credentials_and_extra_paths() {
        for remote in [
            "https://github.com.evil.example/example/project",
            "******github.com/example/project",
            "https://example.com/example/project",
            "https://github.com/example/project/tree/main",
        ] {
            assert!(!is_github_https_remote(remote), "{remote}");
        }
    }
}
