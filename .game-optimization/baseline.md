# FruitWave v3.0.0 — Baseline Measurements & Evidence

- **Captured At**: 2026-12-15 (pre-optimization unmodified v3.0.0)
- **Environment**: Linux x64 container, Playwright `chrome-headless-shell` (software SwiftShader/CPU compositor, 1280×800 desktop + 390×844 portrait), Vite dev server on `http://localhost:3000/`.
- **Measurement Limitations**: Software headless Chromium has no physical GPU; `requestAnimationFrame` cadence reflects software Canvas 2D compositing + JS CPU work. Pure JS simulation/render cost (`updateMs`/`renderMs`) will be additionally profiled via engine instrumentation in Step 3.

## 1. Visual Evidence Captured
All screenshots and recording saved under `.game-optimization/evidence/` (excluded from version control):
- `baseline_menu.png`: Slice-to-Start Dojo Menu (1280×800) — clean warm wooden dojo planks, 3 rotating rings (Classic/Zen/Frenzy), bottom action bar.
- `baseline_gameplay_active.png`: Active Zen Mode gameplay with fruits, blade trail, juice splatter, and HUD.
- `baseline_pause.png`: Pause modal over frozen playfield.
- `baseline_gameover.png`: Round Complete summary card (revealed `Best Single Slash: ×0` defect when 2 fruits were sliced!).
- `baseline_portrait.png`: 390×844 portrait viewport (revealed top header horizontal overflow / clipping of `FruitWave` and `ZIP MV3` button!).
- `baseline_session.webm`: Full gameplay session video recording.

## 2. Performance Baseline
| Metric | Measurement Method | Sample Size | Baseline Result | Notes / Limitations |
|--------|-------------------|-------------|-----------------|---------------------|
| Startup Time | `page.goto` to canvas ready (`networkidle`) | 1 cold load | `1884 ms` | Includes Vite dev transform |
| Menu-to-Play Transition | Slice Dojo Ring to HUD visible | 1 | `1671 ms` (includes 360ms slice anim + swipe time) | Intentional 360ms ring-slice celebration |
| Average FPS (clean, no video) | `requestAnimationFrame` delta over active Zen slicing | 441 frames | `57.0 FPS` (`17.54 ms`) | Software compositor; no hardware GPU |
| Frame Time P50 / P95 / P99 | Sorted RAF deltas (post 10-frame warmup) | 441 frames | `16.70 ms / 16.80 ms / 33.40 ms` | P99 spikes to 2× frame budget (33.4 ms) |
| Frame Budget Miss Rate (>16.67ms) | `% frames > 16.67 ms` | 441 frames | `62.81%` | Software timer quantization (~16.7ms tick) + P99 drops |
| Average FPS (with WebM recording) | RAF delta during `recordVideo` | 256 frames | `13.5 FPS` (`74.35 ms`) | Dominated by CPU WebM video encoder |
| JS Heap Used (active play) | `performance.memory.usedJSHeapSize` | 1 | `21.74 MB` (30.07 MB total) | Stable |
| Memory Growth (5 rapid restarts) | Heap before vs after 5× `KeyR` restarts | 5 restarts | `23.31 MB → 22.27 MB` (`-1.04 MB`) | No gross restart leak observed |
| Runtime / Console Errors | Playwright `pageerror` + `console.error` | Full session | `0` | Clean startup & transitions |
| GPU Utilization | Not accessible in headless Linux sandbox | N/A | `N/A` | Software rasterizer only |

## 3. Initial Visual & Functional Defects Observed at Baseline
1. **Portrait Header Overflow (P2)**: At 390×844 (`baseline_portrait.png`), the top `<header>` clips the right-side `ZIP MV3` badge and collides with the `FruitWave` logo.
2. **Best Single Slash = `×0` After Slicing Fruits (P1)**: In `baseline_gameover.png`, `Fruits Sliced = 2` yet `Best Single Slash = ×0` because `flushBladeStroke` exits early when `count < 3` without updating `bestSingleSlash` for 1–2 fruit slashes.
3. **Code-Verified Suspects Queued for Quantitative Testing (Step 4)**:
   - Explicit forward Euler integration causing FPS-dependent apex height drift (30 vs 60 vs 120 Hz).
   - Frame-counted `hitstopFrames` causing refresh-rate-dependent freeze durations.
   - `OneEuroFilter2D` applied to hardware mouse/touch pointers in `handlePointerMove`, causing severe cursor lag & missed short/fast flicks.
   - Raw per-event pixel distance gate (`bladeDist < 6.5`) dropping valid cuts on high-polling-rate mice (125–250 Hz).
   - Wall-clock `performance.now()` used for `comboTimer`, `stroke.lastAt`, and `giantLastHitAt`, breaking combos across pause/resume and preventing deterministic simulation.
   - Uncapped particle pushes in `handleGiantBossHit`, `detonateGiantBoss`, and `handleBombHit`.
