---
name: mobile-web-challenge
description: Run a time-boxed, spec-driven Expo React Native Web development workflow with acceptance gates and evidence.
---
Read AGENTS.md and prompts/ORCHESTRATOR.md. Start with the authorized brief, not code. Use five named project agents according to their ownership; ask the human to approve scope. Use actual clock checkpoints, single writer per file, and stop optional work if time slips. Use prompts/CODEX-REVIEW.md for the independent reviewer; the human runs scripts/harness-review.sh. Preserve honest QA evidence, public-release approval and delivery notes. If agent or MCP is unavailable, perform the role in the main session and log the fallback.

## Git workflow
Follow docs/GIT-WORKFLOW.md. Architect fills the Git table in PLAN before implementation. Default to challenge/implementation. Only use prompts/PARALLEL-IMPLEMENTATION.md for independent slices with fixed contracts, disjoint paths and real time savings. Developer agents report diffs and checks without staging. Only the orchestrator stages reviewed paths, commits by requirement and manages worktrees. Never push automatically. Keep private briefs out of Git. Pass sanitized acceptance criteria when BRIEF is unavailable in a linked tree.

## Human gates (override earlier timing instructions)
Follow docs/HUMAN-REVIEW.md and prompts/HUMAN-APPROVAL.md. G1 approves SPEC. Prepare draft design and QA plan before separate G2 approval of PLAN and design. Only then implement. Pause for G3 after every slice, fix and integration. Use conversational G3 per prompts/HUMAN-APPROVAL.md. Only the orchestrator may register the actual user reply. Never self-approve. Orchestrator uses git-review.sh before git-checkpoint.sh. No direct commits or automatic merges. G4 requires human triage of findings. G5 requires explicit authorization for each deployment and final promotion. Report actual remaining time supplied by human.

## Session workflow
Follow docs/OPERACION.md throughout. Use challenge-status.sh at each handoff and adapt scope to its phase. Confirm discrepancies against the official clock. Map all approved SPEC IDs into session.py task, record authentic decisions and next actions, and close only verified integrated tasks. Use visual.cjs on relevant screens, run audit and assessment review before final human triage, log approved releases after public smoke tests and prepare the private delivery report. Never submit raw logs. Preserve G1–G5.

## Mandatory session synchronization
Follow docs/SYNC.md. Main orchestrator runs all session commands. Reconcile existing sessions immediately without restarting. After real G1 and G2 record spec and plan. Use explicit task rows and checkpoint groups. Before work register begin, and link grouped IDs before G3. Record actual human decisions when received. After every checkpoint inspect dashboard, reconcile missing links with Git evidence, run verification on clean integrated HEAD and close only evidenced tasks. Update next before delegating. Never defer sync to final delivery. Use stable after authorized deployment and smoke test, then record observed production coverage and finish. Never invent evidence or ask the user to maintain state.

## Mandatory G6 delivery gate
Follow docs/DELIVERY.md after G5 and before submission. Delegate private drafting to delivery-specialist during QA (65–85 min). Finalize project README, DEVLOG, QA and both delivery notes after production verification. Use templates/ only as sources. Run delivery-verify.sh, audit and independent assessment review. Present the exact full and short notes and production URL directly in chat. Wait for explicit separate human G6 approval and record it with delivery.py. Never submit or infer approval from previous gates.

## Current mandatory policy
Follow docs/CONTROL.md over prior scheduling or grouping guidance. Separate G1–G6. Human review for every slice, fix and merge. Never batch without an explicit human request naming the slices. Freeze writers in that worktree during G3. Show complete diff, per-file details on request, decisions, risks and checks. No time-pressure exceptions. Orchestrator records acceptance evidence via session.py accept, verifies clean HEAD after every commit, inspects dashboard, and handles all administrative commands. Always delegate deployments to release-engineer via deploy.sh with explicit G5 for the exact SHA and project. Record unavailable agents and reasons. Report capabilities at start and retrospective before G6.
