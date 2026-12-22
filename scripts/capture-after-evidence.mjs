#!/usr/bin/env bun
/**
 * Real-time async RAF performance benchmark + visual after-evidence capture.
 * Measures genuine browser RAF frame pacing (avoiding synchronous tight-loop
 * Skia command-buffer flush artifacts), 10-session memory growth, Kids Mode,
 * Extension Publish modal readiness, and records after-optimization screenshots + video.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

const URL = process.env.FRUITWAVE_URL || 'http://localhost:3000/';
const CHROME = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
const EVIDENCE_DIR = path.resolve('.game-optimization/evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

function summarizeMs(samples) {
  if (!samples.length) return { count: 0, avgMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 };
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
  return {
    count: samples.length,
    avgMs: Number(avg.toFixed(2)),
    p50Ms: percentile(samples, 50),
    p95Ms: percentile(samples, 95),
    p99Ms: percentile(samples, 99),
    maxMs: Number(Math.max(...samples).toFixed(2)),
  };
}

async function runAsyncRafLoad(page, preset, spawnRateScale, durationMs = 3500) {
  return await page.evaluate(
    async ({ presetName, rateScale, durMs }) => {
      const eng = window.__FRUITWAVE_DEBUG__;
      if (presetName === 'baseline') {
        eng.applyBaselineTuning();
      } else {
        eng.resetTuning();
      }
      eng.setTuning({ spawnFrequencyScale: rateScale });
      eng.debugOverlayEnabled = false;
      eng.setSeed(424242);
      eng.start('classic');

      // Warm up 250ms
      await new Promise((r) => setTimeout(r, 250));

      const rafDeltas = [];
      const updateSamples = [];
      const renderSamples = [];
      let peakFruits = 0;
      let peakParticles = 0;

      const start = performance.now();
      let prev = start;
      let frameIdx = 0;

      await new Promise((resolve) => {
        function tick(now) {
          const dt = now - prev;
          prev = now;
          if (frameIdx > 0 && dt < 500) {
            rafDeltas.push(dt);
          }
          frameIdx++;

          const snap = eng.getDebugSnapshot();
          updateSamples.push(snap.performance.lastUpdateMs);
          renderSamples.push(snap.performance.lastRenderMs);
          peakFruits = Math.max(peakFruits, snap.performance.entityCounts.fruits);
          peakParticles = Math.max(peakParticles, snap.performance.entityCounts.particles);

          const w = snap.camera.width || 1280;
          const h = snap.camera.height || 800;

          // Periodically slice active fruits to generate real juice, halves & luminous particles
          if (frameIdx % 4 === 0 && eng.fruits.length > 0) {
            const target = eng.fruits.find((f) => !f.sliced && !f.isBomb && f.y < h - 40);
            if (target) {
              eng.handlePointerDown(target.x - 55, target.y + 12);
              eng.handlePointerMove(target.x + 55, target.y - 12, 0.016);
              eng.handlePointerUp();
            }
          }

          // Under 5x stress, add frequent multi-fruit waves to sustain heavy particle/render pressure
          if (rateScale >= 5 && frameIdx % 14 === 0) {
            for (let k = 0; k < 4; k++) {
              eng.spawnDebugFruit({
                forceFruit: true,
                xNorm: 0.2 + k * 0.2,
                peakYNorm: 0.26,
              });
            }
          }

          if (eng.state === 'gameover') {
            eng.start('classic');
          }

          if (now - start >= durMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });

      const heapMB = performance.memory
        ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2))
        : null;

      return {
        rafDeltas,
        updateSamples,
        renderSamples,
        peakFruits,
        peakParticles,
        heapMB,
      };
    },
    { presetName: preset, rateScale: spawnRateScale, durMs: durationMs },
  );
}

function formatRafSummary(raw) {
  const raf = summarizeMs(raw.rafDeltas);
  const avgFps = raf.avgMs > 0 ? Number((1000 / raf.avgMs).toFixed(1)) : 0;
  const budgetMissPct = raw.rafDeltas.length
    ? Number(((raw.rafDeltas.filter((d) => d > 20).length / raw.rafDeltas.length) * 100).toFixed(2))
    : 0;
  return {
    avgFps,
    raf,
    budgetMissPct,
    update: summarizeMs(raw.updateSamples),
    render: summarizeMs(raw.renderSamples),
    peakFruits: raw.peakFruits,
    peakParticles: raw.peakParticles,
    heapMB: raw.heapMB,
  };
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--enable-precise-memory-info',
    ],
  });

  const errors = [];

  // =========================================================================
  // PART 1: Clean real-time async RAF benchmark & memory / feature verification
  // =========================================================================
  const perfCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const perfPage = await perfCtx.newPage();
  perfPage.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  perfPage.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('WebSocket') && !txt.includes('hmr')) {
        errors.push(`console.error: ${txt}`);
      }
    }
  });

  const t0 = Date.now();
  await perfPage.goto(URL, { waitUntil: 'networkidle' });
  await perfPage.waitForFunction(() => Boolean(window.__FRUITWAVE_DEBUG__), {
    timeout: 15000,
  });
  const startupMs = Date.now() - t0;

  const baseline1x = formatRafSummary(await runAsyncRafLoad(perfPage, 'baseline', 1.0, 3500));
  const baseline5x = formatRafSummary(await runAsyncRafLoad(perfPage, 'baseline', 5.0, 3500));
  const optimized1x = formatRafSummary(await runAsyncRafLoad(perfPage, 'default', 1.0, 3500));
  const optimized2x = formatRafSummary(await runAsyncRafLoad(perfPage, 'default', 2.0, 3500));
  const optimized5x = formatRafSummary(await runAsyncRafLoad(perfPage, 'default', 5.0, 3500));

  // 10 repeated session restarts — verify memory stability & state cleanup
  const restartAudit = await perfPage.evaluate(async () => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resetTuning();
    const heapSamples = [];
    let staleEntitiesOnRestart = 0;

    for (let i = 0; i < 10; i++) {
      eng.setSeed(9000 + i);
      eng.start('classic');
      if (eng.fruits.length > 0 || eng.particles.length > 0) {
        staleEntitiesOnRestart++;
      }
      await new Promise((r) => setTimeout(r, 220));
      eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.5, peakYNorm: 0.3 });
      const f = eng.fruits[eng.fruits.length - 1];
      if (f) {
        f.x = 640;
        f.y = 420;
        f.vx = 0;
        f.vy = -120;
      }
      eng.handlePointerDown(560, 420);
      eng.handlePointerMove(720, 420, 0.016);
      eng.handlePointerUp();
      await new Promise((r) => setTimeout(r, 100));
      eng.triggerGameOver();
      if (performance.memory) {
        heapSamples.push(Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)));
      }
    }
    const startHeap = heapSamples[0] ?? null;
    const endHeap = heapSamples[heapSamples.length - 1] ?? null;
    return {
      sessions: 10,
      staleEntitiesOnRestart,
      startHeapMB: startHeap,
      endHeapMB: endHeap,
      deltaHeapMB: startHeap !== null && endHeap !== null ? Number((endHeap - startHeap).toFixed(2)) : null,
      heapSamples,
    };
  });

  // Verify Kids Mode toggle & Chrome Extension Publish Modal readiness
  const uiChecks = { kidsModeToggleOk: false, publishModalReadyOk: false, publishModalSnippet: '' };
  await perfPage.evaluate(() => {
    window.__FRUITWAVE_DEBUG__.quitToMenu();
  });
  await perfPage.waitForTimeout(250);

  const kidsBtn = perfPage.locator('button', { hasText: /儿童|Kids/i }).first();
  if ((await kidsBtn.count()) > 0) {
    const beforeKids = await perfPage.evaluate(() => window.__FRUITWAVE_DEBUG__.getDebugSnapshot().stats.kidsMode);
    await kidsBtn.click();
    await perfPage.waitForTimeout(150);
    const afterKids = await perfPage.evaluate(() => window.__FRUITWAVE_DEBUG__.getDebugSnapshot().stats.kidsMode);
    uiChecks.kidsModeToggleOk = beforeKids !== afterKids;
    await kidsBtn.click(); // restore default
  }

  const extBtn = perfPage.locator('button', { hasText: /Chrome Extension|Chrome 扩展/i }).first();
  if ((await extBtn.count()) > 0) {
    await extBtn.click();
    await perfPage.waitForTimeout(2200);
    const bodyText = await perfPage.evaluate(() => document.body.innerText);
    const hasStall = bodyText.includes('校验中 0%') || bodyText.includes('Verifying 0%');
    const hasReady =
      bodyText.includes('MB') ||
      bodyText.includes('Download') ||
      bodyText.includes('下载') ||
      bodyText.includes('.zip');
    uiChecks.publishModalReadyOk = !hasStall && hasReady;
    const idx = bodyText.search(/Chrome Web Store|Extension|扩展|Download|下载/i);
    uiChecks.publishModalSnippet = bodyText.slice(Math.max(0, idx), Math.max(0, idx) + 220).replace(/\s+/g, ' ');
    await perfPage.keyboard.press('Escape');
    await perfPage.waitForTimeout(200);
  }

  await perfCtx.close();

  // =========================================================================
  // PART 2: Visual After-Evidence Screenshots & Video Recording
  // =========================================================================
  const vidCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: EVIDENCE_DIR, size: { width: 1280, height: 800 } },
  });
  const vidPage = await vidCtx.newPage();
  const vidObj = vidPage.video();

  await vidPage.goto(URL, { waitUntil: 'networkidle' });
  await vidPage.waitForFunction(() => Boolean(window.__FRUITWAVE_DEBUG__), {
    timeout: 15000,
  });
  await vidPage.waitForTimeout(550);

  // 1) Start gameplay & spawn 4 guaranteed non-bomb fruits in a clean arc, then slice them live
  await vidPage.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resetTuning();
    eng.setSeed(7777);
    eng.start('classic');
    eng.fruits = [];
    const positions = [
      { x: 420, y: 420, vx: 30, vy: -220 },
      { x: 575, y: 390, vx: 10, vy: -240 },
      { x: 730, y: 400, vx: -15, vy: -230 },
      { x: 885, y: 430, vx: -35, vy: -210 },
    ];
    for (const p of positions) {
      eng.spawnDebugFruit({ forceFruit: true, xNorm: p.x / 1280, peakYNorm: 0.3 });
      const f = eng.fruits[eng.fruits.length - 1];
      if (f) {
        f.x = p.x;
        f.y = p.y;
        f.vx = p.vx;
        f.vy = p.vy;
      }
    }
    // Also spawn 2 intact fruits higher up so screenshot shows both sliced halves/particles AND live fruits
    eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.32, peakYNorm: 0.24 });
    const f5 = eng.fruits[eng.fruits.length - 1];
    if (f5) {
      f5.x = 310;
      f5.y = 260;
      f5.vx = 40;
      f5.vy = -120;
    }
    eng.spawnDebugFruit({ forceSpecial: 'golden', xNorm: 0.78, peakYNorm: 0.24 });
    const f6 = eng.fruits[eng.fruits.length - 1];
    if (f6) {
      f6.x = 990;
      f6.y = 280;
      f6.vx = -40;
      f6.vy = -110;
    }
  });
  await vidPage.waitForTimeout(80);

  // Real pointer drag across the 4 aligned fruits to trigger 4-Fruit Blitz + luminous zero-blur particles!
  await vidPage.mouse.move(340, 435);
  await vidPage.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await vidPage.mouse.move(340 + i * 62, 435 - i * 4);
    await vidPage.waitForTimeout(12);
  }
  await vidPage.mouse.up();
  await vidPage.waitForTimeout(45);
  await vidPage.screenshot({ path: path.join(EVIDENCE_DIR, 'after_gameplay_active.png') });
  await vidPage.waitForTimeout(550);

  // 2) Pause & Resume in video
  await vidPage.keyboard.press('Space');
  await vidPage.waitForTimeout(500);
  await vidPage.keyboard.press('Space');
  await vidPage.waitForTimeout(350);

  // 3) Toggle Debug Playground (`) + click Overlay ON button so UI & canvas overlay both show active
  await vidPage.keyboard.press('Backquote');
  await vidPage.waitForTimeout(250);
  const overlayBtn = vidPage.locator('button', { hasText: /Overlay:/i }).first();
  if ((await overlayBtn.count()) > 0) {
    await overlayBtn.click();
  }
  await vidPage.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.debugOverlayEnabled = true;
    eng.fruits = [];
    const items = [
      { x: 520, y: 470, vx: 65, vy: -420, forceFruit: true },
      { x: 740, y: 430, vx: -35, vy: -450, forceFruit: true },
      { x: 960, y: 490, vx: -55, vy: -400, forceBomb: true },
    ];
    for (const it of items) {
      eng.spawnDebugFruit(it.forceBomb ? { forceBomb: true } : { forceFruit: true });
      const f = eng.fruits[eng.fruits.length - 1];
      if (f) {
        f.x = it.x;
        f.y = it.y;
        f.vx = it.vx;
        f.vy = it.vy;
      }
    }
  });
  await vidPage.waitForTimeout(140);
  await vidPage.screenshot({ path: path.join(EVIDENCE_DIR, 'after_debug_playground.png') });
  await vidPage.keyboard.press('Backquote');
  await vidPage.evaluate(() => {
    window.__FRUITWAVE_DEBUG__.debugOverlayEnabled = false;
  });
  await vidPage.waitForTimeout(250);

  // 4) Trigger Game Over and capture screenshot (verifying bestSingleSlash consistency)
  const gameOverStats = await vidPage.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.triggerGameOver();
    return eng.getDebugSnapshot().stats;
  });
  await vidPage.waitForTimeout(450);
  await vidPage.screenshot({ path: path.join(EVIDENCE_DIR, 'after_gameover.png') });
  await vidPage.waitForTimeout(350);

  // 5) Restart cleanly in video
  const restartBtn = vidPage.locator('button', { hasText: /再来一局|再战|Play Again/i }).first();
  if ((await restartBtn.count()) > 0) {
    await restartBtn.click();
    await vidPage.waitForTimeout(500);
  }

  await vidCtx.close();
  const rawVideoPath = await vidObj.path();
  const targetVideoPath = path.join(EVIDENCE_DIR, 'after_session.webm');
  if (rawVideoPath && fs.existsSync(rawVideoPath)) {
    fs.renameSync(rawVideoPath, targetVideoPath);
  }

  // =========================================================================
  // PART 3: Portrait 390x844 responsive check + screenshot
  // =========================================================================
  const portCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const portPage = await portCtx.newPage();
  await portPage.goto(URL, { waitUntil: 'networkidle' });
  await portPage.waitForFunction(() => Boolean(window.__FRUITWAVE_DEBUG__), {
    timeout: 15000,
  });
  await portPage.waitForTimeout(350);

  const portraitLayout = await portPage.evaluate(() => {
    const header = document.querySelector('header');
    const docOverflowPx = document.documentElement.scrollWidth - window.innerWidth;
    const headerRect = header ? header.getBoundingClientRect() : null;
    let clippedButtons = 0;
    if (header) {
      for (const el of header.querySelectorAll('button')) {
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 || r.left < -1) clippedButtons++;
      }
    }
    return {
      innerWidth: window.innerWidth,
      docOverflowPx,
      headerHeight: headerRect ? Math.round(headerRect.height) : 0,
      clippedButtons,
    };
  });

  await portPage.evaluate(() => {
    const eng = window.__FRUITWAVE_DEBUG__;
    eng.resetTuning();
    eng.setSeed(5555);
    eng.start('classic');
    eng.fruits = [];
    eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.3, peakYNorm: 0.32 });
    const f1 = eng.fruits[eng.fruits.length - 1];
    if (f1) { f1.x = 115; f1.y = 440; f1.vx = 40; f1.vy = -320; }
    eng.spawnDebugFruit({ forceFruit: true, xNorm: 0.7, peakYNorm: 0.32 });
    const f2 = eng.fruits[eng.fruits.length - 1];
    if (f2) { f2.x = 275; f2.y = 410; f2.vx = -35; f2.vy = -330; }
  });
  await portPage.waitForTimeout(180);
  await portPage.screenshot({ path: path.join(EVIDENCE_DIR, 'after_portrait.png') });
  await portCtx.close();

  await browser.close();

  const report = {
    timestamp: new Date().toISOString(),
    startupMs,
    runtimeErrors: errors,
    realRafBenchmark: {
      baseline1x,
      baseline5x,
      optimized1x,
      optimized2x,
      optimized5x,
    },
    restartAudit,
    gameOverStats: {
      score: gameOverStats.score,
      fruitsSliced: gameOverStats.fruitsSliced,
      bestSingleSlash: gameOverStats.bestSingleSlash,
      grade: gameOverStats.grade,
    },
    portraitLayout,
    uiChecks,
    artifacts: {
      afterGameplay: '.game-optimization/evidence/after_gameplay_active.png',
      afterDebugPlayground: '.game-optimization/evidence/after_debug_playground.png',
      afterGameover: '.game-optimization/evidence/after_gameover.png',
      afterPortrait: '.game-optimization/evidence/after_portrait.png',
      afterVideo: '.game-optimization/evidence/after_session.webm',
    },
  };

  fs.writeFileSync(
    path.join(EVIDENCE_DIR, 'after_perf_raf.json'),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
