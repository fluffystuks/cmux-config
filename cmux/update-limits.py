#!/usr/bin/env python3
"""Fetch live server-side Codex & Agy (Gemini + Claude/GPT) limits + Git branch/commit info and render cmux custom sidebar.

Supports:
  --once (default): single update pass, exits immediately if cmux is not running (unless --force).
  --daemon: runs an immediate update on cmux launch, refreshes every REFRESH_INTERVAL_SECONDS
            while cmux is open, and exits automatically as soon as the cmux process closes.
  --force: run a single update even if cmux is not detected.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
import pathlib
import select
import signal
import subprocess
import sys
import tempfile
import time

REFRESH_INTERVAL_SECONDS = 900  # 15 minutes while cmux is open
LIVENESS_CHECK_SECONDS = 15     # quick PID check interval while sleeping in --daemon mode

HOME = pathlib.Path.home()
CMUX_DIR = pathlib.Path(os.environ.get("XDG_CONFIG_HOME") or HOME / ".config").absolute() / "cmux"
CMUX_CONFIG_PATH = CMUX_DIR / "cmux.json"
TEMPLATE_PATH = CMUX_DIR / "sidebar.template.js"
SIDEBAR_PATH = CMUX_DIR / "sidebars" / "limits-workspaces.js"
CACHE_PATH = CMUX_DIR / "limits-cache.json"
SENTINEL_PATH = HOME / ".local" / "state" / "cmux" / "lifecycle" / "com.cmuxterm.app" / "running.sentinel"
AGY_BIN = HOME / ".local" / "bin" / "agy"
CODEX_BIN = pathlib.Path("/opt/homebrew/bin/codex")
CMUX_APP_BIN = "/Applications/cmux.app/Contents/MacOS/cmux"

LOCAL_CONFIG_PATH = CMUX_DIR / "local.json"

DEFAULT_PROJECT_STYLES: dict[str, tuple[str, str]] = {
    "example project": ("folder.fill", "#D9A75A"),
}


def _load_local_overrides() -> tuple[dict[str, tuple[str, str]], list[pathlib.Path]]:
    styles = dict(DEFAULT_PROJECT_STYLES)
    extra_dirs: list[pathlib.Path] = []
    try:
        if LOCAL_CONFIG_PATH.exists():
            data = json.loads(LOCAL_CONFIG_PATH.read_text(encoding="utf-8"))
            for name, val in (data.get("projectStyles") or {}).items():
                if isinstance(val, list) and len(val) == 2:
                    styles[str(name).lower()] = (str(val[0]), str(val[1]))
            for raw_dir in data.get("extraGitDirs") or []:
                extra_dirs.append(pathlib.Path(str(raw_dir)).expanduser())
    except Exception:
        pass
    return styles, extra_dirs


PROJECT_STYLES, EXTRA_GIT_DIRS = _load_local_overrides()

_STOP_REQUESTED = False


def _handle_stop(signum: int, frame: object) -> None:
    global _STOP_REQUESTED
    _STOP_REQUESTED = True


def get_cmux_pid() -> int | None:
    """Return active cmux PID using zero-fork sentinel check first, falling back to pgrep."""
    try:
        if SENTINEL_PATH.exists():
            raw = SENTINEL_PATH.read_text(encoding="utf-8").strip()
            for line in raw.splitlines():
                if line.startswith("pid="):
                    pid = int(line.split("=", 1)[1].strip())
                    if pid > 0:
                        os.kill(pid, 0)
                        return pid
    except ProcessLookupError:
        pass
    except PermissionError:
        return 1
    except Exception:
        pass

    try:
        proc = subprocess.run(
            ["/usr/bin/pgrep", "-f", CMUX_APP_BIN],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return int(proc.stdout.strip().splitlines()[0])
    except Exception:
        pass
    return None


def is_cmux_running() -> bool:
    return get_cmux_pid() is not None


def parse_iso_epoch(ts: str | None) -> int | None:
    if not ts:
        return None
    try:
        parsed = dt.datetime.fromisoformat(ts.replace("Z", "+00:00"))
        return int(parsed.timestamp())
    except Exception:
        return None


def fmt_hhmm(epoch: int | None) -> str:
    if not epoch:
        return ""
    return dt.datetime.fromtimestamp(epoch).strftime("%H:%M")


def normalize_bucket(bucket: dict | None, now: int) -> dict:
    if not isinstance(bucket, dict):
        return {"rem": None, "reset": None}
    rem = bucket.get("rem")
    reset = bucket.get("reset")
    reset_int = int(reset) if reset is not None else None
    if reset_int is not None and reset_int <= now:
        return {"rem": 100, "reset": None}
    return {"rem": rem, "reset": reset_int}


def normalize_cached_group(cached: dict | None, now: int) -> dict:
    base = cached if isinstance(cached, dict) else {}
    updated_at = base.get("updatedAt")
    updated_label = base.get("updatedLabel") or fmt_hhmm(updated_at)
    return {
        "h5": normalize_bucket(base.get("h5"), now),
        "weekly": normalize_bucket(base.get("weekly"), now),
        "updatedAt": updated_at,
        "updatedLabel": updated_label,
        "stale": True,
    }


def make_fresh_group(group: dict, now: int) -> dict:
    return {
        "h5": normalize_bucket(group.get("h5"), now),
        "weekly": normalize_bucket(group.get("weekly"), now),
        "updatedAt": now,
        "updatedLabel": fmt_hhmm(now),
        "stale": False,
    }


def read_codex_limits(now: int, profile: pathlib.Path) -> dict | None:
    if not profile.is_dir():
        return None
    codex_cmd = str(CODEX_BIN) if CODEX_BIN.exists() else "codex"
    proc = None
    try:
        proc = subprocess.Popen(
            [codex_cmd, "app-server"],
            env=dict(os.environ, CODEX_HOME=str(profile)),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
        )
        reqs = [
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {"clientInfo": {"name": "cmux-limits", "version": "1.0"}},
            },
            {"jsonrpc": "2.0", "method": "initialized", "params": {}},
            {"jsonrpc": "2.0", "id": 2, "method": "account/rateLimits/read", "params": {}},
        ]
        assert proc.stdin is not None and proc.stdout is not None
        payload = "".join(json.dumps(r) + "\n" for r in reqs).encode("utf-8")
        proc.stdin.write(payload)
        proc.stdin.flush()

        fd = proc.stdout.fileno()
        deadline = time.monotonic() + 12.0
        buf = bytearray()
        rl = None
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                break
            ready, _, _ = select.select([fd], [], [], remaining)
            if not ready:
                break
            chunk = os.read(fd, 4096)
            if not chunk:
                break
            buf.extend(chunk)
            while b"\n" in buf:
                line_bytes, _, rest = buf.partition(b"\n")
                buf = bytearray(rest)
                try:
                    obj = json.loads(line_bytes.decode("utf-8", errors="replace"))
                except Exception:
                    continue
                if obj.get("id") == 2:
                    rl = obj.get("result", {}).get("rateLimits")
                    break
            if rl is not None:
                break
    except Exception:
        return None
    finally:
        if proc is not None:
            try:
                proc.terminate()
                proc.wait(timeout=2)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass

    if not rl:
        return None

    def extract_bucket(b: dict | None) -> dict:
        if not b:
            return {"rem": None, "reset": None}
        used = b.get("usedPercent")
        reset = b.get("resetsAt")
        reset_int = int(reset) if reset is not None else None
        if reset_int is not None and reset_int <= now:
            return {"rem": 100, "reset": None}
        rem = max(0, min(100, round(100.0 - float(used)))) if used is not None else None
        return {"rem": rem, "reset": reset_int}

    return {
        "h5": extract_bucket(rl.get("primary")),
        "weekly": extract_bucket(rl.get("secondary")),
    }


def extract_agy_group(group: dict | None, now: int) -> dict:
    h5 = {"rem": None, "reset": None}
    weekly = {"rem": None, "reset": None}
    if not group:
        return {"h5": h5, "weekly": weekly}
    for b in group.get("buckets", []):
        rem_frac = b.get("remaining_fraction")
        rem = max(0, min(100, round(float(rem_frac) * 100.0))) if rem_frac is not None else None
        reset_int = parse_iso_epoch(b.get("reset_time"))
        if reset_int is not None and reset_int <= now:
            rem = 100
            reset_int = None
        win = (b.get("window") or "").lower()
        if win == "5h":
            h5 = {"rem": rem, "reset": reset_int}
        elif win == "weekly":
            weekly = {"rem": rem, "reset": reset_int}
    return {"h5": h5, "weekly": weekly}


def read_agy_limits(now: int) -> tuple[dict | None, dict | None]:
    if not AGY_BIN.exists():
        return None, None
    try:
        proc = subprocess.run(
            [str(AGY_BIN), "usage", "--json"],
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return None, None
        payload = json.loads(proc.stdout)
        groups = payload.get("command", {}).get("data", {}).get("groups", [])
    except Exception:
        return None, None

    gemini_group = None
    claude_group = None
    gpt_group = None
    for g in groups:
        name = (g.get("name") or "").lower()
        if "gemini" in name:
            if gemini_group is None:
                gemini_group = g
        elif "claude" in name:
            if claude_group is None:
                claude_group = g
        elif "gpt" in name:
            if gpt_group is None:
                gpt_group = g

    if claude_group is None:
        claude_group = gpt_group

    return (
        extract_agy_group(gemini_group, now) if gemini_group else None,
        extract_agy_group(claude_group, now) if claude_group else None,
    )


def load_projects() -> list[dict]:
    """Read workspace projects from cmux.json commands as the single source of truth."""
    projects: list[dict] = []
    try:
        cfg = json.loads(CMUX_CONFIG_PATH.read_text(encoding="utf-8"))
    except Exception:
        return projects

    for cmd in cfg.get("commands", []):
        ws = cmd.get("workspace")
        if not isinstance(ws, dict):
            continue
        name = ws.get("name") or cmd.get("name")
        raw_cwd = ws.get("cwd")
        if not name or not raw_cwd:
            continue
        expanded = str(pathlib.Path(raw_cwd).expanduser())
        short_cwd = raw_cwd if raw_cwd.startswith("~") else expanded.replace(str(HOME), "~", 1)
        keywords = [str(k).lower() for k in cmd.get("keywords", [])]
        icon, color = PROJECT_STYLES.get(name.lower(), ("terminal.fill", "#C8B8A6"))
        projects.append(
            {
                "name": name,
                "cwd": expanded,
                "shortCwd": short_cwd,
                "isEducation": "education" in keywords,
                "icon": icon,
                "color": color,
            }
        )
    return projects


def _find_git_dir(path: pathlib.Path) -> bool:
    """Fast filesystem check to skip spawning git on non-repository directories."""
    cur = path
    for _ in range(4):
        if (cur / ".git").exists():
            return True
        if cur == HOME or cur.parent == cur:
            break
        cur = cur.parent
    return False


def read_git_info(projects: list[dict]) -> dict[str, dict[str, str]]:
    project_dirs = [pathlib.Path(p["cwd"]) for p in projects]
    candidates: list[pathlib.Path] = [*project_dirs, *EXTRA_GIT_DIRS]
    for parent in project_dirs:
        if parent.is_dir():
            try:
                for child in parent.iterdir():
                    if child.is_dir() and not child.name.startswith("."):
                        candidates.append(child)
            except OSError:
                pass

    info: dict[str, dict[str, str]] = {}
    seen: set[str] = set()
    home_str = str(HOME)
    for d in candidates:
        if not d.is_dir():
            continue
        d_str = str(d)
        key = "~" + d_str[len(home_str):] if d_str.startswith(home_str) else d_str
        if key in seen:
            continue
        seen.add(key)
        if not _find_git_dir(d):
            continue
        try:
            proc = subprocess.run(
                ["git", "-C", d_str, "log", "-1", "--format=%h\t%D\t%s"],
                capture_output=True,
                text=True,
                timeout=2,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                parts = proc.stdout.strip().split("\t", 2)
                commit_hash = parts[0]
                refs = parts[1] if len(parts) > 1 else ""
                subject = parts[2][:34] if len(parts) > 2 else ""
                branch = ""
                if "HEAD -> " in refs:
                    branch = refs.split("HEAD -> ", 1)[1].split(",", 1)[0].strip()
                info[key.lower()] = {"hash": commit_hash, "msg": subject, "branch": branch}
        except Exception:
            continue
    return info


def load_cache() -> dict:
    try:
        return json.loads(CACHE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_cache(data: dict) -> None:
    CMUX_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_PATH.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def update_once() -> None:
    now = int(time.time())
    cache = load_cache()

    projects = load_projects()
    with ThreadPoolExecutor(max_workers=4) as pool:
        work_req = pool.submit(read_codex_limits, now, HOME / ".codex-work")
        work2_req = pool.submit(read_codex_limits, now, HOME / ".codex-work2")
        personal_req = pool.submit(read_codex_limits, now, HOME / ".codex")
        agy_req = pool.submit(read_agy_limits, now)
        git_info = read_git_info(projects)
        work_live = work_req.result()
        work2_live = work2_req.result()
        personal_live = personal_req.result()
        agy_gemini_live, agy_claude_live = agy_req.result()

    work = make_fresh_group(work_live, now) if work_live else normalize_cached_group(cache.get("codexWork"), now)
    work2 = (
        make_fresh_group(work2_live, now) if work2_live
        else normalize_cached_group(cache.get("codexWork2"), now)
    )
    personal = (
        make_fresh_group(personal_live, now) if personal_live
        else normalize_cached_group(cache.get("codexPersonal"), now)
    )
    agy = make_fresh_group(agy_gemini_live, now) if agy_gemini_live else normalize_cached_group(cache.get("agy"), now)
    agy_claude = (
        make_fresh_group(agy_claude_live, now)
        if agy_claude_live
        else normalize_cached_group(cache.get("agyClaude"), now)
    )

    any_fresh = bool(work_live or work2_live or personal_live or agy_gemini_live or agy_claude_live)
    updated_label = fmt_hhmm(now) if any_fresh else (cache.get("updatedLabel") or "")

    limits = {
        "updatedLabel": updated_label,
        "codexWork": work,
        "codexWork2": work2,
        "codexPersonal": personal,
        "agy": agy,
        "agyClaude": agy_claude,
    }
    save_cache(limits)

    template = TEMPLATE_PATH.read_text(encoding="utf-8")

    rendered = (
        template
        .replace("__HOME_DIR__", json.dumps(str(HOME), ensure_ascii=False))
        .replace("__REFRESH_LIMITS_URL__", json.dumps((CMUX_DIR / "Refresh Limits.app").as_uri()))
        .replace("__PROJECTS_JSON__", json.dumps(projects, ensure_ascii=False))
        .replace("__LIMITS_JSON__", json.dumps(limits, ensure_ascii=False))
        .replace("__GIT_INFO_JSON__", json.dumps(git_info, ensure_ascii=False))
    )

    SIDEBAR_PATH.parent.mkdir(parents=True, exist_ok=True)
    if SIDEBAR_PATH.exists():
        try:
            if SIDEBAR_PATH.read_text(encoding="utf-8") == rendered:
                return
        except OSError:
            pass

    fd, tmp_name = tempfile.mkstemp(dir=str(SIDEBAR_PATH.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            tmp_file.write(rendered)
        os.replace(tmp_name, SIDEBAR_PATH)
    finally:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)


def run_daemon() -> None:
    signal.signal(signal.SIGTERM, _handle_stop)
    signal.signal(signal.SIGINT, _handle_stop)

    if not is_cmux_running():
        time.sleep(1.0)
        if not is_cmux_running():
            try:
                if SENTINEL_PATH.exists():
                    SENTINEL_PATH.unlink()
            except OSError:
                pass
            return

    while not _STOP_REQUESTED and is_cmux_running():
        update_once()
        slept = 0
        while slept < REFRESH_INTERVAL_SECONDS and not _STOP_REQUESTED:
            step = min(LIVENESS_CHECK_SECONDS, REFRESH_INTERVAL_SECONDS - slept)
            time.sleep(step)
            slept += step
            if not is_cmux_running():
                return


def main(argv: list[str]) -> int:
    force = "--force" in argv
    daemon = "--daemon" in argv

    if daemon:
        run_daemon()
        return 0

    if not force and not is_cmux_running():
        return 0

    update_once()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
