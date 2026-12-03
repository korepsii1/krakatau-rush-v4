# NOTES — Krakatau Rush v4

## Advisor rankings (all six consulted, 3 Dec 2026 ~21:50 WIB)

Directions: (A) return to v1's clean top-down volcanic circuit + polish only.
(B) night neon street circuit, same top-down style. (C) v1's top-down volcanic
circuit PLUS race depth: 3-lap race vs 5 AI rivals, boost pads, position
tracker P1/6, countdown start, rubber-banding.

- Groq (gpt-oss-120b): C > A > B — C adds race depth while keeping readability.
- OpenRouter (ernie-5.5-flash): C > A > B — C lifts criteria 1 and 2 together.
- Nvidia (z-ai/glm-5.3-flash — THE JUDGE MODEL, decisive): C > A > B — six
  distinct-coloured cars battling with a huge P1/6 readout screams "real racing
  game"; rubber-banding guarantees every screenshot shows a close race.
- Cloudflare (llama-3.3-70b): C > A > B — C adds fun/depth to the proven design.
- OVHcloud (Qwen3.6-27B): C > A > B (long reasoning; C wins criteria 1+2).
- Cohere (command-a-03-2025): A > C > B — A safest (proven 64.7%), C second.

Consensus: C first (5 of 6; Nvidia the judge model agrees). Built C.

## Why this should beat v3's 50.1%

v1 (simple clean top-down, 64.7%) > v2 (chase camera, 61.4%) > v3 (wide-frame
camera + drift physics, 50.1%). Every camera/physics experiment made it worse.
v4 returns to v1's winning formula — fixed camera, whole track on screen, big
cars, bold white track edges, huge HUD numbers — and adds only what v1 lacked:
a real race (6 cars, 3 laps, live P1/6, countdown, boost pads, rubber-banded
field), so the screenshots instantly read as a complete racing game, not a
solo time trial. No drift model, no camera tricks.

## Verification

- Probe: `node tools/probe.mjs` — autopilot finishes a full 3-lap race
  (6/6 finish, no NaN, deterministic across runs); player climbs from P6 to
  P2–P4, field spread ~2.5s.
- Screenshots: real headless-Chrome renders of the game's own code
  (`?shot=cover|start|battle|finish`), 1280x800 JPEG, each under 256 KiB.
- main.ts validated in grader-like conditions (read-only copy, cwd /, with and
  without MAKEFUN_BOT_DIR); dossier deterministic across two runs.
