# FruitWave v3.0.0 — Autonomous Optimization Progress & Reproduction Guide

## 1. Completed Milestones

- [x] **Architecture & Baseline Capture** (`.game-optimization/architecture.md`, `baseline.md`)
- [x] **Deterministic Instrumentation & Dev-Only Debug Playground** (`src/game/debugTypes.ts`, `src/game/engine.ts`, `src/components/DebugPlayground.tsx`)
- [x] **Baseline Audit & Root-Cause Defect Catalog** (`.game-optimization/issues.md` — 7 verified defects `ISS-01` through `ISS-07`)
- [x] **Implementation of All 7 Verified Fixes** (Zero-lag raw pointer, velocity-based slice gate, zero-blur halo particles + hard 190 cap, exact Velocity-Verlet + time-based hitstop, sim-clock timers, `bestSingleSlash` flush fix, responsive portrait header + 100% portrait trajectory visibility)
- [x] **Controlled A/B/C Experiments & Held-Out Validation** (`.game-optimization/experiments.md`, `seedOffset=1000` + unseen `seedOffset=2000`)
- [x] **Real-Time Async RAF Profiling, Visual Evidence & Production Leakage Hardening** (`.game-optimization/decisions.md`, `after_*.png`, `after_session.webm`, `after_perf_raf.json`)
- [x] **Final Build, Lint & Chrome Web Store MV3 Deep Audit** (`compile_applet`, `lint_applet`, `verify-deep-audit.mjs`)

---

## 2. Exact Reproduction Commands

With the Vite dev server running on `http://localhost:3000/`:

```bash
# 1. Baseline audit (forces v3.0.0 baseline tuning)
bun scripts/game-audit-suite.mjs --label=baseline --seedOffset=1000 --preset=baseline --seeds=100

# 2. Optimized default audit (Preset B: Crisp 0.0)
bun scripts/game-audit-suite.mjs --label=optimized --seedOffset=1000 --preset=default --seeds=100

# 3. Subtle polish comparison (Preset C: 0.25 Smooth)
bun scripts/game-audit-suite.mjs --label=smooth --seedOffset=1000 --preset=smooth --seeds=50

# 4. Held-out validation on 600 completely unseen Classic games + 1,400 unseen launches
bun scripts/game-audit-suite.mjs --label=heldout --seedOffset=2000 --preset=default --seeds=100

# 5. Live async RAF benchmark, 10-restart memory check, Kids Mode / Modal checks, and after screenshots + video
bun scripts/capture-after-evidence.mjs

# 6. Production build + Chrome Web Store MV3 offline package verification
npm run build && npm run lint && node scripts/verify-deep-audit.mjs
```

### Interactive Debug Playground (Development Only)
Press `` ` `` (backtick) or click **`DEV LAB (\`)`** in the bottom-left corner while running `npm run dev` to:
- Toggle the real-time Camera / Trajectory / Collision / Pointer-Lag Diagnostic Overlay
- Switch live between **A: Baseline v3.0.0**, **B: Crisp Arcade (Optimized)**, and **C: Subtle Polish (0.25)**
- Adjust gravity, launch velocity, fruit size, angular velocity, spawn frequency, collision tolerance, pointer smoothing, particle intensity, hitstop scale, camera zoom, and vertical offset
- Replay any deterministic seed, toggle Slow-Mo (`1x / 0.5x / 0.25x`), step `+1 Frame` while paused, and save/load local presets.

---

## 3. Evidence Artifacts (`.game-optimization/evidence/`, gitignored)

- **Baseline**: `baseline_menu.png`, `baseline_gameplay.png`, `baseline_gameplay_active.png`, `baseline_pause.png`, `baseline_gameover.png`, `baseline_portrait.png`, `baseline_debug_overlay.png`, `baseline_session.webm`, `audit_baseline.json`
- **Optimized & Validation**: `optimized_debug_overlay.png`, `after_gameplay_active.png`, `after_debug_playground.png`, `after_gameover.png`, `after_portrait.png`, `after_session.webm`, `audit_optimized.json`, `audit_smooth.json`, `audit_heldout.json`, `after_perf_raf.json`

---

## 4. Prioritized Next Improvements (If Continuing Beyond This Cycle)

1. **Physical Hardware & Webcam Pass**: Profile 60/120 Hz GPU frame pacing in desktop Chrome and tune webcam `OneEuroFilter2D` cutoffs across 15 fps / 30 fps / 60 fps real webcams.
2. **Arcade & Zen Mode Bot Coverage**: Extend `scripts/game-audit-suite.mjs` with dedicated 60-second Arcade (Freeze/Frenzy/Double-Points) and 90-second Zen automated player benchmarks to validate mode-specific score curves.
3. **Optional Player-Facing Smoothing Slider**: If human playtesters on noisy trackpads prefer Preset C (`0.25`), expose a simple "Blade Feel: Crisp / Smooth" toggle inside the player Settings modal while keeping `Crisp (0.0)` as default.
