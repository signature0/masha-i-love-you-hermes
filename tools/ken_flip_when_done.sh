#!/usr/bin/env bash
# PO 2026-11-30 (night order): when kenpachi finishes coding on the Russian game,
# flip it back into the sarsor v2 fleet. "Done" = Padezh test suite green AND no
# agent/build process touching padezh on this host for 5 consecutive minutes.
# One-shot: flips once, logs, exits. Mask file is the fleet-wide ken switch.
set -u
MASK=/AI/c2002/sarsor/work/MASK_KEN
LOG=/AI/c2002/sarsor_v2/logs/ken_flip.log
PROJ=/AI/agents/workspaces/padezh-russian-tetris
mkdir -p "$(dirname "$LOG")"
log() { echo "[$(date -u +%FT%TZ)] $*" >> "$LOG"; }

quiet_since=0
while true; do
  # 1) engine tests must pass (PO: "make sure its done first")
  if ! timeout 120 node "$PROJ/tests/engine-test.mjs" >/dev/null 2>&1; then
    quiet_since=0; sleep 120; continue
  fi
  # 2) nothing actively working on the project (agents, editors, builds, playwright QA)
  busy=$(pgrep -af "padezh|opencode|playwright" 2>/dev/null | grep -v "$$" | grep -vc "$0" || true)
  if [ "${busy:-0}" -gt 0 ]; then
    quiet_since=0
  else
    now=$(date +%s)
    if [ "$quiet_since" -eq 0 ]; then quiet_since=$now; fi
    if [ $((now - quiet_since)) -ge 300 ]; then
      if [ -f "$MASK" ]; then
        rm -f "$MASK"
        log "Padezh verified done (tests green, 5 min quiet). Mask removed -> reconciler sweep will wake ken worker."
        # kenpachi runs its worker as a user unit; reconciler restarts masked boxes automatically once the mask is gone.
        ssh -i ~/.ssh/ubuntu-node -o ConnectTimeout=8 kenpachi@192.168.77.101 \
          'XDG_RUNTIME_DIR=/run/user/$(id -u) systemctl --user enable --now sarsorv2-worker.service' >> "$LOG" 2>&1 \
          || log "WARN: could not start ken user worker via ssh (reconciler will retry)"
      fi
      exit 0
    fi
  fi
  sleep 120
done
