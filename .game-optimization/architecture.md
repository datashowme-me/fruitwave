# FruitWave v3.0.0 — System Architecture & Audit Map

## 1. Platform & Stack Identity
- **Game Title**: FruitWave v3.0.0 — Hand-Crafted Wooden Dojo Gesture & Pointer Fruit Slicer
- **Target Platform**: Chrome Web Store (Manifest V3 Extension, 100% offline, zero remote scripts/CDNs, ZIP < 25 MB, Chrome 96+) + Web SPA (`vite --port=3000`).
- **Rendering Engine**: HTML5 Canvas 2D (`alpha: false`, DPR capped at `2`) with pre-rendered procedural offscreen sprite canvases (`src/game/fruits.ts`).
  - *Note on `skills/game.md` adaptation*: The project is an existing 2D orthographic Canvas game (not a Three.js 3D / Apple TV app). Camera/projection audits map directly to Canvas 2D viewport projection (`W × H`, `dpr`), camera trauma/shake offset & rotation (`cameraOffset`), safe playable margins (HUD header clearance & bottom launch clearance), and multi-aspect-ratio layout (16:10, 16:9, 4:3, portrait).
- **UI Framework**: React 19 + TypeScript + Tailwind CSS v4 + Lucide icons.
- **Vision Input**: Local MediaPipe Tasks Vision (`HandLandmarker` WebAssembly + `hand_landmarker.task` 7.46 MB model in `public/vendor/`).
- **Audio Engine**: Procedural Web Audio API synthesizer (`src/game/audio.ts`) with Japanese In-Sen pentatonic adaptive ambient loop and procedural slice/crit/blitz/bomb/giant SFX.
- **Build & Packaging**: `npm run build` (`vite build && node scripts/pack-extension.mjs`), `npm run lint` (`tsc --noEmit`), `node scripts/verify-deep-audit.mjs`.

## 2. Core Modules
| Module | Responsibility |
|--------|---------------|
| `src/game/engine.ts` | Core simulation (`FruitWaveEngine`), `requestAnimationFrame` loop, Wave Director (5 patterns + opening + DDA mercy), physics integration, collision detection, scoring, combo/blitz/crit/giant/3-life systems, Canvas 2D renderer, MediaPipe vision loop, persistence (`localStorage` + `chrome.storage.local`). |
| `src/game/fruits.ts` | Procedural Canvas 2D offscreen sprites (15 fruit/special definitions, whole & cross-section halves, giant boss, bomb, Kids Mode balloon, warm wooden dojo plank backdrop, 5 blade skins). |
| `src/game/filters.ts` | `OneEuroFilter2D` low-pass adaptive smoothing filter + `AdaptiveRegionManager` (hand tracking reach mapping & Kids Mode `0.28` active-area compression). |
| `src/game/audio.ts` | Web Audio API adaptive BGM + procedural SFX. |
| `src/game/types.ts` | Entities (`FruitEntity`, `HalfEntity`, `ParticleEntity`, `SlashFlashEntity`, `MissMarkerEntity`, `WallSplatEntity`, `PopTextEntity`, `ComboBannerEntity`, `BladePoint`, `GameStats`). |
| `src/game/i18n.ts` | 9-language localization (`en`, `zh_CN`, `zh_TW`, `es`, `ja`, `ko`, `fr`, `de`, `pt_BR`). |
| `src/components/FruitWaveGame.tsx` | Canvas mount, pointer/keyboard listeners, HUD, Slice-to-Start Dojo Menu overlay, Pause/GameOver modals, Camera dock. |
| `src/components/ExtensionPublishModal.tsx` | Chrome Web Store compliance center & verified `blob:` ZIP downloader. |

## 3. Game Loop & State Machine
- **States**: `'menu' | 'playing' | 'paused' | 'gameover'` (plus transient timers `pendingMenuStartMode`/`pendingMenuStartTimer` and `pendingGameOverTimer`).
- **Modes**:
  - `classic`: 3-life survival, bomb ends round, every 100 pts restores +1 life (max 3), missed fruit deducts 1 life (protected in Kids Mode).
  - `zen`: 90s timed, no bombs, pure combo flow.
  - `frenzy`: 60s timed, bombs deduct 10 pts (no game over), higher special fruit & side-fountain rate.
  - `practice`: Endless, no bombs, no timer, no miss penalty.
- **Physics & Integration (Baseline)**:
  - Variable timestep `dt = min((now - lastFrameTime)/1000, 0.1)`.
  - Explicit forward Euler (`x += vx * simDt; y += vy * simDt; vy += gravity * simDt;`), `gravity = H * 1.85`.
  - Hitstop currently decremented in raw frame count (`hitstopFrames--`), making hitstop duration refresh-rate dependent.
  - Time freeze scales `simDt = dt * 0.42` for 5.0s.
- **Collision Detection (Baseline)**:
  - Point-to-segment distance (`distToSegment`) between `(blade.px, blade.py)` and `(blade.x, blade.y)` plus 1-segment trail coyote lookback.
  - Speed gate uses raw per-event pixel displacement (`bladeDist < 6.5` or `< 4` in Kids Mode) rather than velocity (`px/s`), creating a high-polling-rate drop risk.
  - `handlePointerMove` passes mouse coordinates through `OneEuroFilter2D`.

## 4. Constraints to Preserve
- 100% offline MV3 compliance (zero external URLs/CDNs, zero inline scripts, ZIP < 25 MB, Chrome 96+ Canvas API compat).
- Preserve Kids Mode (`span` 0.28 compression, harmless balloon pop, generous tolerance, 3-life protection) and 3rd-party webcam compatibility.
- Preserve existing `localStorage` / `chrome.storage.local` best-score key format (`fruitwave_best_*`).
- Debug Playground & diagnostic overlays must be strictly excluded from production/release builds (`import.meta.env.DEV`).
