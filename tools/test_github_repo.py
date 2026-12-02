import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from github_repo import clone_repository, github_repository_name, update_repository


class GitHubRepositoryTests(unittest.TestCase):
    def test_extracts_repository_name(self):
        self.assertEqual(
            github_repository_name("https://github.com/example/project.git"),
            "project",
        )

    def test_rejects_non_github_or_credential_urls(self):
        for url in (
            "http://github.com/example/project",
            "https://github.com.evil.example/example/project",
            "https://user@github.com/example/project",
            "https://github.com/example/project/tree/main",
        ):
            with self.subTest(url=url), self.assertRaises(ValueError):
                github_repository_name(url)

    @patch("github_repo.subprocess.run")
    def test_clone_uses_argument_list_and_rejects_existing_directory(self, run):
        with tempfile.TemporaryDirectory() as temp_dir:
            destination = Path(temp_dir) / "checkout"
            clone_repository("https://github.com/example/project", destination)
            run.assert_called_once_with(
                ["git", "clone", "--", "https://github.com/example/project", str(destination)],
                check=True,
            )
            with self.assertRaises(ValueError):
                clone_repository(
                    "https://github.com/example/project",
                    temp_dir,
                )

    @patch("github_repo.subprocess.run")
    def test_update_only_fast_forwards_github_origin(self, run):
        run.side_effect = [
            subprocess.CompletedProcess([], 0),
            subprocess.CompletedProcess(
                [], 0, stdout="https://github.com/example/project.git\n"
            ),
            subprocess.CompletedProcess([], 0),
        ]
        with tempfile.TemporaryDirectory() as repo:
            update_repository(repo)
        self.assertEqual(run.call_args_list[-1].args[0][-2:], ["pull", "--ff-only"])

    @patch("github_repo.subprocess.run")
    def test_update_rejects_non_github_origin(self, run):
        run.side_effect = [
            subprocess.CompletedProcess([], 0),
            subprocess.CompletedProcess([], 0, stdout="https://example.com/project.git"),
        ]
        with tempfile.TemporaryDirectory() as repo, self.assertRaises(ValueError):
            update_repository(repo)
        self.assertEqual(run.call_count, 2)


if __name__ == "__main__":
    unittest.main()
