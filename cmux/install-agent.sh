#!/usr/bin/env bash
set -euo pipefail

label=com.user.cmux-limits
agent="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
script="${XDG_CONFIG_HOME:-$HOME/.config}/cmux/update-limits.py"
launcher="$(dirname "$script")/Refresh Limits.app"
mkdir -p "$(dirname "$agent")"

# The custom sidebar can open a local app without creating a terminal.
/usr/bin/osacompile -o "$launcher" <<'APPLESCRIPT'
do shell script "/bin/launchctl kickstart gui/$(/usr/bin/id -u)/com.user.cmux-limits"
APPLESCRIPT
/usr/bin/plutil -replace LSUIElement -bool YES "$launcher/Contents/Info.plist"
/usr/bin/codesign --force --sign - "$launcher"

if [ -f "$agent" ]; then
  cp "$agent" "$agent.bak.$(date +%Y%m%d%H%M%S)"
fi

python3 - "$agent" "$label" "$script" <<'PY'
import pathlib
import plistlib
import shutil
import sys

agent, label, script = sys.argv[1:]
sentinel = pathlib.Path.home() / ".local/state/cmux/lifecycle/com.cmuxterm.app/running.sentinel"
config = {
    "Label": label,
    "ProgramArguments": [shutil.which("python3"), script, "--once"],
    "EnvironmentVariables": {"XDG_CONFIG_HOME": str(pathlib.Path(script).parent.parent)},
    "WatchPaths": [str(sentinel)],
    "StartInterval": 900,
    "ProcessType": "Background",
    "LowPriorityIO": True,
    "Nice": 10,
    "ThrottleInterval": 30,
    "StandardErrorPath": str(pathlib.Path.home() / "Library/Logs/cmux-limits.log"),
}
pathlib.Path(agent).write_bytes(plistlib.dumps(config))
PY

if launchctl print "$domain/$label" >/dev/null 2>&1; then
  launchctl bootout "$domain/$label"
fi
# bootout can return before the previous process has exited.
for attempt in {1..20}; do
  if launchctl bootstrap "$domain" "$agent" 2>/dev/null; then
    exit 0
  fi
  sleep 1
done
launchctl bootstrap "$domain" "$agent"
