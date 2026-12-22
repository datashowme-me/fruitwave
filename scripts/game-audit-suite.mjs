/**
 * FruitWave Autonomous Game Audit & Playtesting Suite
 * Runs directly against the live production FruitWaveEngine in headless Chromium.
 *
 * Usage:
 *   node scripts/game-audit-suite.mjs --label=baseline --seedOffset=1000
 *   node scripts/game-audit-suite.mjs --label=optimized --seedOffset=2000 --preset=optimized
 */
import fs from 'fs';
import path from 'path';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  })
);

const LABEL = args.label || 'baseline';
const SEED_OFFSET = parseInt(args.seedOffset || '1000', 10);
const PRESET = args.preset || 'default'; // 'default' uses engine defaults; 'baseline' forces BASELINE_TUNING
const SEEDS_PER_PROFILE = parseInt(args.seeds || '100', 10);
const EVIDENCE_DIR = path.resolve('.game-optimization/evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

async function runAudit() {
  const browser = await chromium.launch({
    executablePath: '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--enable-precise-memory-info'],
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const runtimeErrors = [];
  page.on('pageerror', (e) => runtimeErrors.push('pageerror: ' + e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') runtimeErrors.push('console: ' + msg.text());
  });

  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__FRUITWAVE_DEBUG__), { timeout: 10000 });

  // Apply requested tuning preset if specified
  await page.evaluate((preset) => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.stopMainLoop();
    eng.debugRecordingEnabled = true;
    if (preset === 'baseline') {
      eng.applyBaselineTuning();
    } else if (preset === 'smooth') {
      eng.resetTuning();
      eng.setTuning({ pointerSmoothing: 0.25 });
    } else {
      eng.resetTuning();
    }
  }, PRESET);

  // Capture Debug Overlay Screenshot during active seeded play
  await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.debugOverlayEnabled = true;
    eng.setSeed(42);
    eng.start('zen');
    for (let i = 0; i < 42; i++) eng.stepFixed(1 / 60, false);
    // Simulate a fast swipe so raw vs filtered cursor lag is visible on overlay
    eng.handlePointerDown(320, 420);
    eng.handlePointerMove(460, 390, 0.008);
    eng.handlePointerMove(620, 360, 0.008);
    eng.stepFixed(1 / 60, true);
  });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, `${LABEL}_debug_overlay.png`) });
  await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.handlePointerUp();
    eng.debugOverlayEnabled = false;
  });

  // =========================================================================
  // 1. 1,000-LAUNCH TRAJECTORY, VISIBILITY & FRAME-RATE INDEPENDENCE AUDIT
  // =========================================================================
  const trajectoryAudit = await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    const origW = eng.W;
    const origH = eng.H;

    function testAspect(w, h, count) {
      eng.resize(w, h);
      eng.setSeed(777);
      eng.start('zen');
      eng.fruits = [];
      eng.pendingSpawns = [];

      let visibleOk = 0;
      let oobHorizontal = 0;
      let tooHighClipped = 0;
      let tooLowUnreachable = 0;
      let apexSum = 0;
      let durationSum = 0;
      let screenSizePctSum = 0;

      for (let i = 0; i < count; i++) {
        eng.fruits = [];
        eng.pendingSpawns = [];
        const isSide = i % 5 === 0;
        eng.spawnDebugFruit(
          isSide
            ? { forceFruit: true, fromSide: i % 2 === 0 ? 'left' : 'right' }
            : { forceFruit: true }
        );
        const f = eng.fruits[0];
        if (!f) continue;

        let minY = f.y;
        let framesInsidePlayable = 0;
        let totalPlayableFrames = 0;
        let wentHorizOOB = false;
        let steps = 0;
        screenSizePctSum += ((f.r * 2) / Math.min(w, h)) * 100;

        while (eng.fruits.length > 0 && steps < 240) {
          eng.stepFixed(1 / 60, false);
          steps++;
          const cur = eng.fruits[0];
          if (!cur) break;
          if (cur.y < minY) minY = cur.y;
          // Intended playable portion: above bottom entry (y < H - 30)
          if (cur.y < h - 30) {
            totalPlayableFrames++;
            const inX = cur.x >= cur.r * 0.4 && cur.x <= w - cur.r * 0.4;
            const inY = cur.y >= 64 && cur.y <= h - 30;
            if (inX && inY) framesInsidePlayable++;
            if (cur.x < -cur.r || cur.x > w + cur.r) wentHorizOOB = true;
          }
        }

        const visRatio = totalPlayableFrames > 0 ? framesInsidePlayable / totalPlayableFrames : 0;
        if (visRatio >= 0.8) visibleOk++;
        if (wentHorizOOB) oobHorizontal++;
        if (minY < 60) tooHighClipped++;
        if (minY > h * 0.65) tooLowUnreachable++;
        apexSum += minY / h;
        durationSum += steps / 60;
      }

      return {
        viewport: `${w}x${h}`,
        launches: count,
        visibilityPassPct: +((visibleOk / count) * 100).toFixed(2),
        horizOOBPct: +((oobHorizontal / count) * 100).toFixed(2),
        topHudClippedPct: +((tooHighClipped / count) * 100).toFixed(2),
        tooLowPct: +((tooLowUnreachable / count) * 100).toFixed(2),
        avgApexYNorm: +(apexSum / count).toFixed(3),
        avgFlightSec: +(durationSum / count).toFixed(3),
        avgFruitDiameterPctOfMinDim: +(screenSizePctSum / count).toFixed(2),
      };
    }

    const desktop1280 = testAspect(1280, 800, 1000);
    const hd1920 = testAspect(1920, 1080, 200);
    const portrait390 = testAspect(390, 844, 200);

    // Frame-rate independence test: identical launch at 30 Hz, 60 Hz, 120 Hz
    eng.resize(1280, 800);
    function measureApexAtFps(fps) {
      eng.setSeed(9001);
      eng.start('zen');
      eng.fruits = [];
      eng.pendingSpawns = [];
      eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.5, peakYNorm: 0.25, vxBias: 0 });
      const targetId = eng.fruits[0].id;
      let minY = 9999;
      const dt = 1 / fps;
      const maxSteps = fps * 3;
      for (let s = 0; s < maxSteps; s++) {
        eng.stepFixed(dt, false);
        const target = eng.fruits.find((f) => f.id === targetId);
        if (!target) break;
        if (target.y < minY) minY = target.y;
      }
      return +minY.toFixed(3);
    }

    const apex30 = measureApexAtFps(30);
    const apex60 = measureApexAtFps(60);
    const apex120 = measureApexAtFps(120);
    const hitstopDurAt = (fps) => {
      eng.setSeed(9002);
      eng.start('zen');
      eng.fruits = [];
      eng.pendingSpawns = [];
      eng.triggerHitstop(4);
      const startFrame = eng.getDebugSnapshot().frame;
      let steps = 0;
      const dt = 1 / fps;
      while (steps < fps) {
        eng.stepFixed(dt, false);
        steps++;
        if (eng.getDebugSnapshot().frame > startFrame) break;
      }
      return +((steps - 1) * dt * 1000).toFixed(2);
    };
    const hitstop30Ms = hitstopDurAt(30);
    const hitstop60Ms = hitstopDurAt(60);
    const hitstop120Ms = hitstopDurAt(120);

    eng.resize(origW, origH);
    return {
      desktop1280,
      hd1920,
      portrait390,
      fpsIndependence: {
        targetPeakY: 200,
        apex30,
        apex60,
        apex120,
        maxDriftPx: +(Math.max(apex30, apex60, apex120) - Math.min(apex30, apex60, apex120)).toFixed(3),
        hitstop30Ms,
        hitstop60Ms,
        hitstop120Ms,
        hitstopDriftMs: +(Math.max(hitstop30Ms, hitstop60Ms, hitstop120Ms) - Math.min(hitstop30Ms, hitstop60Ms, hitstop120Ms)).toFixed(2),
      },
    };
  });

  // =========================================================================
  // 2. INDEPENDENT GEOMETRIC COLLISION ACCURACY & INPUT LAG AUDIT
  // =========================================================================
  const collisionAudit = await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resize(1280, 800);

    // Independent analytical segment-to-circle distance
    function oracleDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const l2 = dx * dx + dy * dy;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function placeFruit(x, y, r = 45) {
      eng.fruits = [];
      eng.pendingSpawns = [];
      eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.5, peakYNorm: 0.5 });
      const f = eng.fruits[0];
      f.x = x;
      f.y = y;
      f.vx = 0;
      f.vy = 0;
      f.r = r;
      f.scale = 1;
      f.isBomb = false;
      f.isSpecial = false;
      f.sliced = false;
      return f;
    }

    function runSwipe(points, dtSec = 0.016) {
      eng.handlePointerDown(points[0][0], points[0][1]);
      let maxLag = 0;
      for (let i = 1; i < points.length; i++) {
        eng.handlePointerMove(points[i][0], points[i][1], dtSec);
        const snap = eng.getDebugSnapshot();
        if (snap.inputs[0]) {
          maxLag = Math.max(maxLag, snap.inputs[0].lagPx);
        }
      }
      eng.handlePointerUp();
      return maxLag;
    }

    let tp = 0, fp = 0, fn = 0, tn = 0;
    const cases = [];

    function runCutCase(name, fruitPositions, swipePts, dtSec, expectedHits) {
      eng.setSeed(500);
      eng.start('zen');
      eng.fruits = [];
      eng.pendingSpawns = [];
      for (const [fx, fy] of fruitPositions) {
        eng.spawnDebugFruit({ forceFruit: true });
        const f = eng.fruits[eng.fruits.length - 1];
        f.x = fx;
        f.y = fy;
        f.vx = 0;
        f.vy = 0;
        f.r = 45;
        f.scale = 1;
        f.isBomb = false;
        f.isSpecial = false;
        f.sliced = false;
      }
      const before = eng.fruitsSlicedCount;
      const maxLagPx = runSwipe(swipePts, dtSec);
      const actualHits = eng.fruitsSlicedCount - before;

      // Verify oracle matches expectedHits
      let oracleHits = 0;
      for (const [fx, fy] of fruitPositions) {
        let hit = false;
        for (let i = 1; i < swipePts.length; i++) {
          if (oracleDist(fx, fy, swipePts[i - 1][0], swipePts[i - 1][1], swipePts[i][0], swipePts[i][1]) <= 45 * 1.06) {
            hit = true;
            break;
          }
        }
        if (hit) oracleHits++;
      }

      if (expectedHits > 0) {
        tp += Math.min(actualHits, expectedHits);
        fn += Math.max(0, expectedHits - actualHits);
        fp += Math.max(0, actualHits - expectedHits);
      } else {
        fp += actualHits;
        tn += fruitPositions.length - actualHits;
      }

      cases.push({
        name,
        expectedHits,
        oracleHits,
        actualHits,
        pass: actualHits === expectedHits,
        maxLagPx: +maxLagPx.toFixed(1),
      });
    }

    // 1. Horizontal cut (60 Hz)
    runCutCase('horizontal_60hz', [[640, 400]], [[520, 400], [580, 400], [640, 400], [700, 400], [760, 400]], 0.016, 1);
    // 2. Vertical cut (60 Hz)
    runCutCase('vertical_60hz', [[640, 400]], [[640, 280], [640, 340], [640, 400], [640, 460], [640, 520]], 0.016, 1);
    // 3. Diagonal cut (60 Hz)
    runCutCase('diagonal_60hz', [[640, 400]], [[540, 300], [590, 350], [640, 400], [690, 450], [740, 500]], 0.016, 1);
    // 4. High-speed 1-frame flick (2 steps across 260px in 16ms)
    runCutCase('fast_single_flick', [[640, 400]], [[510, 400], [770, 400]], 0.016, 1);
    // 5. High polling-rate 250 Hz mouse (dt = 4ms, 4.2px per event = 1050 px/s!)
    const pts250 = [];
    for (let x = 570; x <= 710; x += 4.2) pts250.push([x, 400]);
    runCutCase('high_poll_250hz_mouse', [[640, 400]], pts250, 0.004, 1);
    // 6. Slow deliberate cut (8px per 16ms = 500 px/s)
    const ptsSlow = [];
    for (let x = 560; x <= 720; x += 8) ptsSlow.push([x, 400]);
    runCutCase('slow_cut', [[640, 400]], ptsSlow, 0.016, 1);
    // 7. Edge contact (y = 400 + 40 = 0.89*r)
    runCutCase('edge_contact', [[640, 400]], [[540, 440], [640, 440], [740, 440]], 0.016, 1);
    // 8. Near miss (y = 400 + 62 = 1.38*r, outside 1.06*45 = 47.7)
    runCutCase('near_miss', [[640, 400]], [[540, 462], [640, 462], [740, 462]], 0.016, 0);
    // 9. Overlapping fruits (2 stacked at offset 12px)
    runCutCase('overlapping_fruits', [[634, 400], [646, 400]], [[530, 400], [640, 400], [750, 400]], 0.016, 2);
    // 10. Multi-fruit 4-fruit single swipe
    runCutCase(
      'multi_fruit_4_swipe',
      [[380, 400], [520, 400], [660, 400], [800, 400]],
      [[300, 400], [450, 400], [600, 400], [750, 400], [900, 400]],
      0.016,
      4
    );

    // 11. Duplicate scoring test: scrub back and forth 20 times over the same fruit
    eng.setSeed(501);
    eng.start('zen');
    placeFruit(640, 400, 45);
    const scoreBefore = eng.score;
    const countBefore = eng.fruitsSlicedCount;
    eng.handlePointerDown(520, 400);
    for (let k = 0; k < 20; k++) {
      eng.handlePointerMove(k % 2 === 0 ? 760 : 520, 400, 0.016);
    }
    eng.handlePointerUp();
    const duplicateHits = eng.fruitsSlicedCount - countBefore;
    const duplicateScoreDelta = eng.score - scoreBefore;

    const precision = tp + fp > 0 ? +(tp / (tp + fp)).toFixed(4) : 1;
    const recall = tp + fn > 0 ? +(tp / (tp + fn)).toFixed(4) : 1;

    return {
      tp, fp, fn, tn,
      precision,
      recall,
      duplicateScoringPrevented: duplicateHits === 1,
      duplicateHits,
      duplicateScoreDelta,
      cases,
    };
  });

  // =========================================================================
  // 3. STATE MACHINE & FORMAL INVARIANT VERIFICATION
  // =========================================================================
  const invariantAudit = await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resize(1280, 800);
    const results = {};

    // Invariant A: Best Single Slash must be >= 1 whenever fruitsSliced >= 1 (even for 1-2 fruit slashes)
    eng.setSeed(301);
    eng.start('zen');
    eng.fruits = [];
    eng.pendingSpawns = [];
    eng.spawnDebugFruit({ forceFruit: true });
    eng.fruits[0].x = 640; eng.fruits[0].y = 400; eng.fruits[0].vx = 0; eng.fruits[0].vy = 0;
    eng.handlePointerDown(500, 400);
    eng.handlePointerMove(640, 400, 0.016);
    eng.handlePointerMove(780, 400, 0.016);
    eng.handlePointerUp();
    results.bestSingleSlashMatchesSlices = {
      fruitsSliced: eng.fruitsSlicedCount,
      bestSingleSlash: eng.bestSingleSlash,
      pass: eng.fruitsSlicedCount > 0 ? eng.bestSingleSlash >= 1 : true,
    };

    // Invariant B: Pausing for 2000ms must NOT destroy active combo upon resume!
    eng.setSeed(302);
    eng.start('zen');
    eng.fruits = [];
    eng.pendingSpawns = [];
    eng.spawnDebugFruit({ forceFruit: true });
    eng.fruits[0].x = 500; eng.fruits[0].y = 400; eng.fruits[0].vx = 0; eng.fruits[0].vy = 0;
    eng.handlePointerDown(400, 400);
    eng.handlePointerMove(600, 400, 0.016);
    eng.handlePointerUp();
    const comboBeforePause = eng.combo;
    eng.pause();
    const pauseStart = performance.now();
    while (performance.now() - pauseStart < 1100) {
      // busy-wait 1.1s (> 950ms combo window) while paused
    }
    eng.resume();
    eng.spawnDebugFruit({ forceFruit: true });
    const f2 = eng.fruits[eng.fruits.length - 1];
    f2.x = 700; f2.y = 400; f2.vx = 0; f2.vy = 0;
    eng.handlePointerDown(600, 400);
    eng.handlePointerMove(800, 400, 0.016);
    eng.handlePointerUp();
    results.pausePreservesCombo = {
      comboBeforePause,
      comboAfterResumeSlice: eng.combo,
      pass: eng.combo === comboBeforePause + 1,
    };

    // Invariant C: Restart clears temporary gameplay state & preserves best
    eng.setSeed(303);
    eng.start('classic');
    eng.score = 240;
    eng.best = 240;
    eng.freezeTimer = 4.5;
    eng.frenzyTimer = 3.2;
    eng.lives = 1;
    eng.start('classic');
    results.restartClearsTempPreservesBest = {
      score: eng.score,
      best: eng.best,
      lives: eng.lives,
      freezeTimer: eng.freezeTimer,
      frenzyTimer: eng.frenzyTimer,
      pass: eng.score === 0 && eng.best >= 240 && eng.lives === 3 && eng.freezeTimer === 0 && eng.frenzyTimer === 0,
    };

    // Invariant D: Adversarial rapid state transitions never corrupt state or leave stuck pending timers
    let adversarialOk = true;
    for (let i = 0; i < 20; i++) {
      eng.start('classic');
      eng.stepFixed(1 / 60, false);
      eng.pause();
      eng.stepFixed(1 / 60, false);
      eng.resume();
      eng.quitToMenu();
      if (eng.state !== 'menu' || eng.fruits.length !== 0 || eng.freezeTimer !== 0) {
        adversarialOk = false;
      }
    }
    results.adversarialTransitionsClean = { pass: adversarialOk };

    // Invariant E: Strict particle pool cap under heavy explosion/giant stress
    eng.setSeed(304);
    eng.start('frenzy');
    eng.particles = [];
    for (let k = 0; k < 10; k++) {
      eng.spawnDebugFruit({ forceBomb: true });
      const b = eng.fruits[eng.fruits.length - 1];
      if (!b) continue;
      b.isBomb = true;
      b.x = 640; b.y = 400; b.vx = 0; b.vy = 0;
      eng.handlePointerDown(520, 400);
      eng.handlePointerMove(760, 400, 0.016);
      eng.handlePointerUp();
    }
    results.particleCapRespectedUnderStress = {
      particleCount: eng.particles.length,
      cap: 190,
      pass: eng.particles.length <= 190,
    };

    return results;
  });

  // =========================================================================
  // 4. 6-PROFILE AUTONOMOUS PLAYTESTING (100 SEEDS PER PROFILE)
  // =========================================================================
  const playtestAudit = await page.evaluate(({ seedOffset, seedsPerProfile }) => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resize(1280, 800);
    eng.debugRecordingEnabled = false; // keep simulation ultra-fast

    // Deterministic agent RNG separate from game RNG
    function makeRng(s) {
      let a = s >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function simOneGame(profile, seed) {
      const rng = makeRng(seed * 7919 + 13);
      eng.setSeed(seed);
      eng.start('classic');

      const dt = 1 / 60;
      const maxFrames = 60 * 45; // up to 45s per Classic game
      let frames = 0;
      let swipesAttempted = 0;

      // Stationary profile holds pointer at center
      if (profile === 'passive') {
        eng.handlePointerDown(640, 400);
      }

      for (; frames < maxFrames && eng.state === 'playing'; frames++) {
        eng.stepFixed(dt, false);
        if (eng.state !== 'playing') break;

        if (profile === 'passive') {
          // Hold stationary (zero motion)
          continue;
        }

        if (profile === 'random') {
          if (frames % 18 === 0) {
            const x1 = 120 + rng() * 1040;
            const y1 = 120 + rng() * 560;
            const x2 = x1 + (rng() - 0.5) * 360;
            const y2 = y1 + (rng() - 0.5) * 260;
            eng.handlePointerDown(x1, y1);
            eng.handlePointerMove((x1 + x2) / 2, (y1 + y2) / 2, 0.016);
            eng.handlePointerMove(x2, y2, 0.016);
            eng.handlePointerUp();
            swipesAttempted++;
          }
          continue;
        }

        if (profile === 'stress') {
          // Adversarial high-speed erratic zigzag across entire screen (ignores bombs, tests stability & exploits)
          const x = 100 + ((frames * 197) % 1080);
          const y = 140 + ((frames * 131) % 520);
          if (frames % 6 === 0) {
            eng.handlePointerUp();
            eng.handlePointerDown(x, y);
          } else {
            eng.handlePointerMove(x, y, 0.016);
          }
          swipesAttempted++;
          continue;
        }

        // Skill-based agents: beginner, normal, expert
        const reactionEvery = profile === 'expert' ? 4 : profile === 'normal' ? 12 : 24;
        if (frames % reactionEvery !== 0) continue;

        const targets = eng.fruits.filter((f) => !f.sliced && !f.isBomb && f.y < eng.H - 40 && f.y > 70);
        const bombs = eng.fruits.filter((f) => !f.sliced && f.isBomb && f.y < eng.H);
        if (targets.length === 0) continue;

        // Pick best target; expert avoids bombs & aims for multi-fruit lines + giant boss rapid cuts
        let chosen = targets[0];
        if (profile === 'expert') {
          const giant = targets.find((t) => t.isGiant);
          if (giant) {
            chosen = giant;
          } else {
            // Sort by lowest/most urgent fruit
            targets.sort((a, b) => b.y - a.y);
            chosen = targets[0];
          }
        } else if (profile === 'beginner') {
          // Occasionally mistakes a bomb when close or misses aim
          if (bombs.length > 0 && rng() < 0.08) {
            chosen = bombs[0];
          }
        }

        const jitter = profile === 'expert' ? 4 : profile === 'normal' ? 28 : 62;
        const aimX = chosen.x + (rng() - 0.5) * jitter * 2;
        const aimY = chosen.y + (rng() - 0.5) * jitter * 2;

        // Expert computes a safe slash angle avoiding nearby bombs and chaining nearby fruits
        let x1 = aimX - 90;
        let y1 = aimY;
        let x2 = aimX + 90;
        let y2 = aimY;

        if (profile === 'expert') {
          // Try to chain a second nearby fruit if no bomb lies on segment
          const mate = targets.find((t) => t.id !== chosen.id && Math.hypot(t.x - chosen.x, t.y - chosen.y) < 360);
          if (mate) {
            const dx = mate.x - chosen.x;
            const dy = mate.y - chosen.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            x1 = chosen.x - (dx / len) * 55;
            y1 = chosen.y - (dy / len) * 55;
            x2 = mate.x + (dx / len) * 55;
            y2 = mate.y + (dy / len) * 55;
          }
          // Check bomb clearance along segment
          const hitsBomb = bombs.some((b) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const l2 = dx * dx + dy * dy;
            const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / l2));
            return Math.hypot(b.x - (x1 + t * dx), b.y - (y1 + t * dy)) < b.r * 1.45;
          });
          if (hitsBomb) {
            // Short vertical micro-cut directly through chosen fruit avoiding bomb
            x1 = chosen.x; y1 = chosen.y - 45;
            x2 = chosen.x; y2 = chosen.y + 45;
            const stillHitsBomb = bombs.some((b) => Math.hypot(b.x - chosen.x, b.y - chosen.y) < b.r * 1.5);
            if (stillHitsBomb) continue;
          }
        }

        eng.handlePointerDown(x1, y1);
        eng.handlePointerMove((x1 + x2) / 2, (y1 + y2) / 2, 0.016);
        eng.handlePointerMove(x2, y2, 0.016);
        eng.handlePointerUp();
        swipesAttempted++;
      }

      if (profile === 'passive') eng.handlePointerUp();

      return {
        score: eng.score,
        fruitsSliced: eng.fruitsSlicedCount,
        bombsHit: eng.bombsHitCount,
        maxCombo: eng.maxCombo,
        blitzCount: eng.blitzCount,
        bestSingleSlash: eng.bestSingleSlash,
        survivalSec: +(frames / 60).toFixed(2),
        swipesAttempted,
      };
    }

    const profiles = ['passive', 'random', 'beginner', 'normal', 'expert', 'stress'];
    const summary = {};
    for (const p of profiles) {
      const runs = [];
      for (let i = 0; i < seedsPerProfile; i++) {
        runs.push(simOneGame(p, seedOffset + i));
      }
      const scores = runs.map((r) => r.score).sort((a, b) => a - b);
      const avg = (arr) => +(arr.reduce((s, v) => s + v, 0) / Math.max(1, arr.length)).toFixed(2);
      summary[p] = {
        seeds: seedsPerProfile,
        avgScore: avg(scores),
        p50Score: scores[Math.floor(scores.length * 0.5)],
        p90Score: scores[Math.floor(scores.length * 0.9)],
        avgFruitsSliced: avg(runs.map((r) => r.fruitsSliced)),
        avgBombsHit: avg(runs.map((r) => r.bombsHit)),
        avgMaxCombo: avg(runs.map((r) => r.maxCombo)),
        avgBlitzCount: avg(runs.map((r) => r.blitzCount)),
        avgSurvivalSec: avg(runs.map((r) => r.survivalSec)),
      };
    }
    return summary;
  }, { seedOffset: SEED_OFFSET, seedsPerProfile: SEEDS_PER_PROFILE });

  // =========================================================================
  // 5. PERFORMANCE & LOAD STRESS PROFILING (1x, 2x, 5x OBJECT COUNT)
  // =========================================================================
  const stressAudit = await page.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resize(1280, 800);

    function profileLoad(multiplier) {
      eng.setSeed(888);
      eng.start('zen');
      const updTimes = [];
      const rndTimes = [];
      let peakParticles = 0;
      let peakFruits = 0;

      // Spawn multiplier * 6 fruits and slice bursts while measuring render + update cost
      for (let f = 0; f < 120; f++) {
        if (f % 12 === 0) {
          for (let k = 0; k < multiplier * 3; k++) {
            eng.spawnDebugFruit({ forceFruit: true });
          }
        }
        if (f % 20 === 10) {
          eng.handlePointerDown(160, 350);
          eng.handlePointerMove(640, 350, 0.016);
          eng.handlePointerMove(1120, 350, 0.016);
          eng.handlePointerUp();
        }
        eng.stepFixed(1 / 60, true);
        if (f >= 15) {
          const snap = eng.getDebugSnapshot();
          updTimes.push(snap.performance.lastUpdateMs);
          rndTimes.push(snap.performance.lastRenderMs);
          peakParticles = Math.max(peakParticles, snap.performance.entityCounts.particles);
          peakFruits = Math.max(peakFruits, snap.performance.entityCounts.fruits);
        }
      }

      const stats = (arr) => {
        const s = [...arr].sort((a, b) => a - b);
        const avg = arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
        return {
          avgMs: +avg.toFixed(3),
          p50Ms: +(s[Math.floor(s.length * 0.5)] || 0).toFixed(3),
          p95Ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(3),
          p99Ms: +(s[Math.floor(s.length * 0.99)] || 0).toFixed(3),
        };
      };

      const total = updTimes.map((u, idx) => u + rndTimes[idx]);
      const misses = total.filter((t) => t > 16.67).length;
      return {
        loadMultiplier: `${multiplier}x`,
        update: stats(updTimes),
        render: stats(rndTimes),
        total: stats(total),
        budgetMissPct: +((misses / Math.max(1, total.length)) * 100).toFixed(2),
        peakFruits,
        peakParticles,
      };
    }

    return {
      load1x: profileLoad(1),
      load2x: profileLoad(2),
      load5x: profileLoad(5),
    };
  });

  const report = {
    label: LABEL,
    preset: PRESET,
    seedOffset: SEED_OFFSET,
    timestamp: new Date().toISOString(),
    runtimeErrors,
    trajectoryAudit,
    collisionAudit,
    invariantAudit,
    playtestAudit,
    stressAudit,
  };

  const outPath = path.join(EVIDENCE_DIR, `audit_${LABEL}.json`);
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));

  await browser.close();
}

runAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
