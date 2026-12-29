#!/bin/bash
cd /AI/agents/workspaces/_active/padezh-russian-tetris
timeout 2400 hermes -z "Read gate1-story/common/master-assignment.md and gate1-story/common/verified-infrastructure.md. You are the Mishima lane. Write ONLY in gate1-story/lane-mishima/: proposal.md, characters.md, dialogue-outline.md, art-direction.md, engine-decision.md, risks.md, per the output contract. No code, no build, no edits outside your lane. English only. When completely done, print exactly: MISHIMA_GATE1_DONE" -m qwen4-uncensored --provider basalt --yolo > gate1-story/lane-mishima/run.log 2>&1
echo "EXIT=$?" >> gate1-story/lane-mishima/run.log
