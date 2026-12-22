# FruitWave v3.0.0 — Engineering Decisions, Adversarial Review & Verification Matrix

## 1. Key Architecture & Gameplay Decisions

| Area | Decision | Rationale & Trade-off |
| --- | --- | --- |
| **Pointer vs Webcam Filtering** | Raw zero-lag pointer (`pointerSmoothing = 0.0`) for mouse/touch; `OneEuroFilter2D` retained strictly for MediaPipe webcam landmarks | Eliminates `158–341 px` cursor drag lag and fixes missed 250 Hz / multi-fruit slashes without destabilizing camera hand tracking. Optional `0.25` smooth preset remains toggleable in dev Debug Playground. |
| **Velocity-Based Slice Gate** | Accept cut when `blade.speed >= 170 px/s` or `bladeDist >= 2.0 px` (above `0.5 px` jitter floor) | Decouples cutting from mouse polling rate (fixes 250 Hz / 500 Hz gaming mice whose per-event step is `< 2.5 px` even during fast swipes) while still blocking stationary click/hover accidents. |
| **Exact Velocity-Verlet Physics** | `y += vy*dt + 0.5*g*dt^2; vy += g*dt` + time-based `hitstopTimer` | Guarantees mathematically identical apex heights (`0.000 px` drift) and consistent freeze-frame feel across 30 Hz, 60 Hz, 120 Hz, and 144 Hz monitors. |
| **Monotonic Simulation Clock** | Drive `comboTimer`, stroke expiry, giant-fruit cadence, and blade trail decay from `simTimeMs` | Pausing the game cleanly freezes all gameplay timers so players never lose an active combo or blade stroke when resuming. |
| **Zero-Blur Luminous Particles + Hard Cap** | Dual-pass halo + core rendering (zero `ctx.shadowBlur`) + uniform `MAX_PARTICLES = 190` cap across bomb & giant bursts | Eliminates multi-hundred-millisecond software/low-end GPU blur stalls while keeping visual juice vibrant and preventing unbounded array growth. |
| **Responsive Portrait Geometry** | Compact `<header>` layout (`0 px` horizontal overflow, `0` clipped buttons at `390×844`) + width-scaled Pattern 2 `vxBias` + edge-aligned side spawns (`x = ±18`) | Lifts 390×844 portrait trajectory visibility from `92.5%` to `100.0%` with zero regression on 1280×800 or 1920×1080 desktop viewports. |
| **Dev-Only Debug Playground** | Lazy-loaded `DebugPlayground.tsx`, `window.__FRUITWAVE_DEBUG__`, and `drawDebugOverlay` body strictly guarded by `import.meta.env.DEV` | Zero production bundle leakage (`DEBUG PLAYGROUND`, `__FRUITWAVE_DEBUG__`, `DebugPlayground`, `DEV LAB` = `0` matches in `dist/`; `drawDebugOverlay` body dead-code-eliminated). |

---

## 2. Adversarial Review Findings

1. **Tight-Loop Benchmark Trap (Fixed in Methodology)**: Calling `stepFixed(1/60, true)` synchronously 120 times in a single JS tick without yielding to RAF causes Chromium Skia's software command buffer to flush synchronously once per ~100 frames (~2.0s spike). We separated deterministic CPU/entity stress testing (`game-audit-suite.mjs`) from real-time async RAF frame-pacing measurement (`capture-after-evidence.mjs`) and documented the software rasterizer ceiling explicitly.
2. **Portrait Side-Toss Regression (Caught & Reverted)**: Our first attempt slowed `fromSide` horizontal speed on `W < 520`, which dropped portrait visibility from `92.5%` to `81.5%`. Automated 1,400-launch auditing caught the regression immediately; reverting the slowdown and pulling spawn `x` closer (`±18 px`) raised visibility to `100.0%`.
3. **Production Bundle Leakage Audit (Caught & Hardened)**: First `dist/` grep showed `DebugPlayground` and `__FRUITWAVE_DEBUG__` were cleanly stripped, while the `drawDebugOverlay` method symbol remained on the engine prototype. Adding `if (!import.meta.env.DEV) return;` at line 1 of `drawDebugOverlay` ensures Rollup dead-code-eliminates all diagnostic rendering logic from the Chrome Extension release bundle.
4. **Dominant Strategy / Anti-Spam Check**: Automated `Stress` bot (continuous high-speed full-screen zigzag slashing) averaged `0.98–0.99` bombs hit per Classic game (`342–401` avg score) vs `Expert` (`0.03–0.06` bombs hit, `2087–2139` avg score), proving mindless spamming cannot exploit the scoring system.
5. **Preserved Core Features & Store Compliance**:
   - 100% offline MV3 Chrome Web Store compliance preserved (`verify-deep-audit.mjs` verified).
   - Kids Mode toggle verified live (`kidsModeToggleOk: true`).
   - Chrome Extension Publish Modal verified live (`publishModalReadyOk: true`, no `校验中 0%` stall).
   - Existing `localStorage` / `chrome.storage.local` save format untouched.

---

## 3. Verification Status Classification

| Requirement / Claim | Status | Measured Evidence / Limitation |
| --- | --- | --- |
| Zero pointer lag & 100% geometric cut recall (60–250 Hz, multi-fruit, edge, near-miss, no duplicate score) | **Verified** | `audit_optimized.json` & `audit_heldout.json`: `precision = 1.0`, `recall = 1.0`, `maxLagPx = 0.0`, `duplicateScoringPrevented = true`. |
| 1,400-launch trajectory visibility across 1280×800, 1920×1080, 390×844 | **Verified** | `100.0%` visibility pass across all 3 aspect ratios on both `seedOffset=1000` and held-out `seedOffset=2000`. |
| Frame-rate independent physics (30 / 60 / 120 Hz) | **Verified** | `0.000 px` apex drift (`200.000 px` exact at all 3 rates); `16.66 ms` max hitstop drift (down from `100.0 ms`). |
| State invariants (pause/resume combo, restart cleanup, `bestSingleSlash`, strict 190 particle cap, 0 runtime errors) | **Verified** | `5/5` invariants pass; 10-restart memory audit shows `0` stale entities and bounded GC oscillation (`22.3–27.9 MB`). |
| Portrait 390×844 header layout & active gameplay visuals | **Verified** | Visually inspected `after_portrait.png` (`0 px` overflow, `0` clipped buttons), `after_gameplay_active.png`, `after_gameover.png`, `after_debug_playground.png`. |
| Production build isolation & Chrome Web Store MV3 package | **Verified** | `dist/` leakage grep + `compile_applet` + `lint_applet` + `node scripts/verify-deep-audit.mjs` (ZIP `< 25 MB`, 0 remote URLs, 0 inline scripts). |
| Physical hardware 60 FPS GPU pacing | **Partially Verified (Requires Physical Device Evaluation)** | JS engine update+render P95 is `1.1 ms` (`0.2 ms` update + `0.9 ms` render) at 5× load — well inside `16.67 ms`. However, headless Linux Chromium uses CPU software rasterization (~36–41 FPS RAF ceiling); true hardware-accelerated 60/120 FPS pacing must be confirmed on a physical desktop/laptop Chrome browser. |
| Real-webcam MediaPipe hand-tracking feel & audio/tactile game feel | **Requires Human / Physical Device Evaluation** | No physical webcam or speakers exist in the headless container; MediaPipe WASM paths & Web Audio code were preserved intact, but live hand-tracking latency and subjective slash feel require human playtesting with a physical camera and speakers. |
