#!/usr/bin/env python3
"""Open education workspaces defined in cmux.json without creating duplicates."""

from __future__ import annotations

import json
import pathlib
import subprocess

CMUX_CONFIG = pathlib.Path.home() / ".config" / "cmux" / "cmux.json"


def load_education_projects() -> list[tuple[str, str]]:
    cfg = json.loads(CMUX_CONFIG.read_text(encoding="utf-8"))
    projects: list[tuple[str, str]] = []
    for cmd in cfg.get("commands", []):
        keywords = {str(k).lower() for k in cmd.get("keywords", [])}
        if "education" not in keywords:
            continue
        ws = cmd.get("workspace") or {}
        name = ws.get("name") or cmd.get("name")
        cwd = ws.get("cwd")
        if name and cwd:
            projects.append((name, str(pathlib.Path(cwd).expanduser())))
    return projects


def existing_workspaces() -> tuple[set[str], set[str]]:
    proc = subprocess.run(
        ["cmux", "--json", "workspace", "list"],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0 or not proc.stdout.strip():
        return set(), set()
    data = json.loads(proc.stdout)
    titles: set[str] = set()
    dirs: set[str] = set()
    for ws in data.get("workspaces", []):
        title = (ws.get("custom_title") or ws.get("title") or "").strip().lower()
        if title:
            titles.add(title)
        cwd = (ws.get("current_directory") or "").rstrip("/").lower()
        if cwd:
            dirs.add(cwd)
    return titles, dirs


def main() -> None:
    titles, dirs = existing_workspaces()
    for name, cwd in load_education_projects():
        norm_dir = cwd.rstrip("/").lower()
        if name.lower() in titles or any(d == norm_dir or d.startswith(norm_dir + "/") for d in dirs):
            continue
        subprocess.run(
            ["cmux", "new-workspace", "--name", name, "--cwd", cwd],
            check=False,
        )


if __name__ == "__main__":
    main()
