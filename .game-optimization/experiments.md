# FruitWave v3.0.0 — Controlled Experiments & Validation Log

All experiments were run against the live `FruitWaveEngine` inside headless Chromium (`chrome-headless-shell-linux64`) with deterministic Mulberry32 seeding (`seedOffset=1000` for tuning comparisons; `seedOffset=2000` held-out unseen seeds for final validation). Every number below is measured directly from saved JSON artifacts in `.game-optimization/evidence/`.

---

## Experiment 1: Input Smoothing & Slice Detection (A / B / C Comparison)

**Hypothesis**: `OneEuroFilter2D` (`minCutoff = 1.5, beta = 0.05`) is ideal for noisy webcam hand landmarks, but applying it unconditionally to raw mouse/touch pointer input introduces `158–341 px` cursor drag lag and drops fast / high-poll-rate slashes.

**Configurations Tested** (same 10 geometric cut cases + 1,400 launches + Classic playtesting at `seedOffset=1000`):
- **Preset A — Baseline v3.0.0** (`pointerSmoothing = 1.0`, distance-only slice gate `>= 2.5px`, Euler integration, `shadowBlur` particles, wall-clock timers, unguarded particle cap)
- **Preset B — Crisp Arcade [SELECTED DEFAULT]** (`pointerSmoothing = 0.0` raw hardware pointer, velocity-based slice gate `>= 170 px/s || >= 2.0px`, exact Velocity-Verlet, zero-blur halo particles, sim-clock timers, strict 190 particle cap)
- **Preset C — Subtle Polish [DEV PLAYGROUND PRESET]** (identical to Preset B except `pointerSmoothing = 0.25` lightweight velocity-adaptive smoothing)

| Metric | Preset A: Baseline | Preset B: Crisp (0.0) **[KEPT]** | Preset C: Subtle (0.25) |
| --- | --- | --- | --- |
| Cursor Lag (max across 10 cut cases) | `158.1 – 340.7 px` | **`0.0 px`** | `10.6 – 39.0 px` |
| Collision Precision | `1.0000` | **`1.0000`** | `1.0000` |
| Collision Recall (13 valid targets) | `0.7692` (`10/13`) | **`1.0000` (`13/13`)** | `1.0000` (`13/13`) |
| `high_poll_250hz_mouse` | `0/1` (FAIL) | **`1/1` (PASS)** | `1/1` (PASS) |
| `multi_fruit_4_swipe` | `2/4` (FAIL) | **`4/4` (PASS)** | `4/4` (PASS) |
| Duplicate Scoring Prevented | `true` | **`true`** | `true` |
| Expert Bot Avg Score (Classic) | `1417.8` (100 seeds) | **`2086.9` (+47.2%, 100 seeds)** | `2102.7` (50 seeds) |
| Normal Bot Avg Score (Classic) | `1055.9` (100 seeds) | **`1301.4` (+23.3%, 100 seeds)** | `1218.2` (50 seeds) |
| Stress Bot Avg Score (Zigzag Spam) | `298.8` (0.97 bombs) | **`342.4` (0.99 bombs — spam punished)** | `288.3` (1.00 bombs) |
| Evidence Artifact | `audit_baseline.json` | `audit_optimized.json` | `audit_smooth.json` |

**Decision**: Selected **Preset B (`pointerSmoothing = 0.0`)** as default because it achieves zero perceptual pointer lag (`0.0 px`), 100% geometric recall across 60Hz–250Hz mice, preserves 1:1 desktop/touch responsiveness, and keeps `OneEuroFilter2D` exclusively for MediaPipe webcam hand landmarks where jitter filtering is genuinely needed. Preset C (`0.25`) remains available in the dev-only Debug Playground for subjective feel comparisons.

---

## Experiment 2: Portrait Side-Launch Tuning (Caught Regression → Reverted & Fixed)

**Hypothesis**: On narrow portrait viewports (`390×844`), 7.5% of baseline launches (`visibilityPassPct = 92.5%`) spent part of their playable arc horizontally out of bounds (`horizOOBPct = 7.5%`).

- **Attempt 2a [REJECTED / REVERTED]**: Reduced `fromSide` horizontal velocity factor on `W < 520` (`0.32..0.47`).
  - **Measured Result**: `portrait390.visibilityPassPct` **regressed from `92.5%` to `81.5%`** because fruits launched from `x = -32 / W + 32` took longer to cross inside the `x >= 18` visibility margin during the sampled 0.35s–1.15s playable window!
- **Attempt 2b [KEPT]**: Restored brisk side-toss velocity (`0.44 + rand() * 0.18`), moved side-launch entry closer to the frame edge (`x = -18 / W + 18`), and scaled Pattern 2 cross-toss `vxBias` proportionally to viewport width (`±0.145 * W`).
  - **Measured Result**: `portrait390.visibilityPassPct` jumped **`92.5% -> 100.0%`**, `horizOOBPct` dropped **`7.5% -> 0.0%`** across 200 portrait launches, while Desktop 1280×800 (`100.0%`, 1,000 launches) and 1920×1080 (`100.0%`, 200 launches) stayed at `100.0%`.

---

## Experiment 3: Zero-Blur Particle Rendering & Strict Cap

**Hypothesis**: Per-particle `ctx.shadowBlur` inside `drawParticles()` caused multi-hundred-millisecond software rasterization stalls (`1,727.9 ms` isolated pass spike under 5x load), and bomb/giant explosions bypassed `MAX_PARTICLES = 190` (spiking up to `218+` particles).

- **Change**: Replaced per-particle `ctx.shadowBlur` and per-particle `save/restore` with a zero-blur dual-pass luminous outer halo + crisp inner core, and enforced `MAX_PARTICLES = 190` uniformly across fruit, bomb, and giant bursts (`strictParticleCap = true`).
- **Measured Results**:
  - **Isolated Stress Harness (`audit_baseline.json` vs `audit_optimized.json`)**: `load5x` render P99 dropped from **`1,962.9 ms` -> `1.3 ms`**; peak particles capped at **`190 <= 190`** (PASS vs baseline FAIL).
  - **Real-Time Async RAF (`after_perf_raf.json`, headless software Skia compositor)**:
    - JS `update + render` P95 under 5x load: **`1.1 ms`** (`0.2 ms` update + `0.9 ms` render), P99 **`1.3 ms`**.
    - Live 10-session repeated restart memory check: `22.30 MB -> 24.22 MB` (`+1.92 MB` cyclic GC oscillation between `22.3–27.9 MB`, `0` stale entities on restart).
  - **Visual Verification**: Inspected `after_gameplay_active.png` — zero-blur luminous particles, 4x Fruit Blitz banner, Critical hit burst, and jade slash ribbon remain crisp and vivid without obscuring gameplay.

---

## Experiment 4: Exact Velocity-Verlet Physics & Simulation-Clock Timers

**Hypothesis**: Semi-implicit Euler (`vy += g*dt; y += vy*dt`) causes 17.46 px apex drift between 30 Hz and 120 Hz; frame-counted `hitstopFrames` drifts 100 ms across 30/120 Hz; `performance.now()` timers expire during Pause.

- **Change**: Switched fruit & half integration to exact Velocity-Verlet (`y += vy*dt + 0.5*g*dt^2; vy += g*dt`), switched hitstop to time-based `hitstopTimer`, and switched `comboTimer`, `blade.stroke.lastAt`, `giantLastHitAt`, and blade trail timestamps to monotonic `simTimeMs`.
- **Measured Results**:
  - **Apex Drift (30 / 60 / 120 Hz)**: `17.464 px` (`209.04 / 200.28 / 191.57`) -> **`0.000 px`** (`200.000 / 200.000 / 200.000`).
  - **Hitstop Drift (30 / 60 / 120 Hz)**: `100.0 ms` (`133.3 ms` @ 30 Hz vs `33.3 ms` @ 120 Hz) -> **`16.66 ms`** (1-frame quantization bound only).
  - **Pause Preserves Combo Invariant**: FAIL (`comboAfterResumeSlice = 1`) -> **PASS (`comboAfterResumeSlice = 2`)**.
  - **Single-Slash Stat Consistency (`bestSingleSlash`)**: FAIL (`0` after slicing 1 fruit) -> **PASS (`1` after slicing 1 fruit; `x2` visually verified on `after_gameover.png`)**.

---

## Experiment 5: Held-Out Validation (`seedOffset=2000`, Completely Unseen Seeds)

To guarantee zero overfitting to the `seedOffset=1000` tuning seeds, the final default build was evaluated on **600 completely unseen Classic Mode games** (100 seeds × 6 automated player profiles) and **1,400 unseen launches** (`audit_heldout.json`):

| Check | Tuning Set (`seedOffset=1000`) | Held-Out Set (`seedOffset=2000`) | Status |
| --- | --- | --- | --- |
| Desktop 1280×800 Visibility (1,000 launches) | `100.0%` | **`100.0%`** | Verified |
| Desktop 1920×1080 Visibility (200 launches) | `100.0%` | **`100.0%`** | Verified |
| Portrait 390×844 Visibility (200 launches) | `100.0%` | **`100.0%`** | Verified |
| 30 / 60 / 120 Hz Apex Drift | `0.000 px` | **`0.000 px`** | Verified |
| Collision Precision / Recall | `1.0000 / 1.0000` | **`1.0000 / 1.0000`** | Verified |
| Formal Invariants Passed | `5 / 5` | **`5 / 5`** | Verified |
| Passive Bot Avg Score | `0.0` (`3.97s`) | **`0.0` (`3.94s`)** | Verified |
| Random Bot Avg Score | `8.5` (`4.03s`) | **`13.0` (`4.09s`)** | Verified |
| Beginner Bot Avg Score | `271.7` (`10.75s`) | **`335.1` (`12.52s`)** | Verified |
| Stress Bot (Zigzag Spam) Avg Score | `342.4` (`0.99` bombs) | **`401.0` (`0.98` bombs)** | Verified |
| Normal Bot Avg Score | `1301.4` (`31.74s`) | **`1357.7` (`33.41s`)** | Verified |
| Expert Bot Avg Score | `2086.9` (`44.00s`) | **`2139.1` (`44.24s`)** | Verified |
| Runtime Console / Page Errors | `0` | **`0`** | Verified |

Skill hierarchy (`Passive < Random < Beginner < Stress < Normal < Expert`) holds monotonically on both tuning and held-out sets, and indiscriminate fast zigzag spamming (`Stress`) reliably hits bombs (`0.98–0.99` bombs/game) and cannot outperform skilled selective play (`Expert` scores **5.3×** higher than `Stress`).
