import React, { useEffect, useState } from 'react';
import { FruitWaveEngine } from '../game/engine';
import { BASELINE_TUNING, EngineTuning } from '../game/debugTypes';

interface Props {
  engine: FruitWaveEngine | null;
}

const PRESET_STORAGE_KEY = 'fruitwave_debug_presets_v1';

const BUILTIN_PRESETS: Record<string, { label: string; tuning: Partial<EngineTuning> }> = {
  baseline: {
    label: 'A: Baseline v3.0.0',
    tuning: { ...BASELINE_TUNING },
  },
  crisp: {
    label: 'B: Crisp Arcade (Optimized)',
    tuning: {
      ...BASELINE_TUNING,
      pointerSmoothing: 0.0,
      useVerletIntegration: true,
      useTimeBasedHitstop: true,
      useVelocityGate: true,
      useSimClockTimers: true,
      strictParticleCap: true,
    },
  },
  smooth: {
    label: 'C: Subtle Polish (0.25 Smooth)',
    tuning: {
      ...BASELINE_TUNING,
      pointerSmoothing: 0.25,
      useVerletIntegration: true,
      useTimeBasedHitstop: true,
      useVelocityGate: true,
      useSimClockTimers: true,
      strictParticleCap: true,
    },
  },
};

export const DebugPlayground: React.FC<Props> = ({ engine }) => {
  const [open, setOpen] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [tuning, setTuning] = useState<EngineTuning>(() => engine?.getTuning() || { ...BASELINE_TUNING });
  const [seedInput, setSeedInput] = useState('42');
  const [presetName, setPresetName] = useState('custom-1');
  const [savedNames, setSavedNames] = useState<string[]>([]);
  const [perfLine, setPerfLine] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRESET_STORAGE_KEY);
      if (raw) setSavedNames(Object.keys(JSON.parse(raw)));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Backquote') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open || !engine) return;
    setTuning(engine.getTuning());
    setOverlay(engine.debugOverlayEnabled);
    const id = window.setInterval(() => {
      const snap = engine.getDebugSnapshot();
      const ec = snap.performance.entityCounts;
      setPerfLine(
        `upd ${snap.performance.lastUpdateMs.toFixed(2)}ms · rnd ${snap.performance.lastRenderMs.toFixed(2)}ms · F:${ec.fruits} H:${ec.halves} P:${ec.particles}`
      );
    }, 200);
    return () => window.clearInterval(id);
  }, [open, engine]);

  if (!engine) return null;

  const patch = (partial: Partial<EngineTuning>) => {
    const next = engine.setTuning(partial);
    setTuning({ ...next });
  };

  const toggleOverlay = () => {
    const next = !overlay;
    engine.debugOverlayEnabled = next;
    setOverlay(next);
  };

  const replaySeed = () => {
    const parsed = parseInt(seedInput, 10);
    engine.setSeed(Number.isFinite(parsed) ? parsed : 42);
    engine.start(engine.mode);
  };

  const stepOneFrame = () => {
    if (engine.state === 'playing') {
      engine.pause();
    }
    engine.stepSingleFrameWhilePaused(1 / 60);
  };

  const savePreset = () => {
    const name = presetName.trim() || 'custom';
    try {
      const raw = localStorage.getItem(PRESET_STORAGE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[name] = tuning;
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(map));
      setSavedNames(Object.keys(map));
    } catch {
      // ignore
    }
  };

  const loadPreset = (name: string) => {
    try {
      const raw = localStorage.getItem(PRESET_STORAGE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw);
      if (map[name]) {
        patch(map[name]);
      }
    } catch {
      // ignore
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-9 left-3 z-50 px-2.5 py-1 rounded bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 font-mono text-[10px] font-bold shadow-lg"
        title="Open Dev Debug Playground (`)"
      >
        DEV LAB (`)
      </button>
    );
  }

  const slider = (
    label: string,
    key: keyof EngineTuning,
    min: number,
    max: number,
    step: number
  ) => (
    <label key={key} className="block space-y-0.5">
      <div className="flex justify-between text-[10px] text-cyan-100/90 font-mono">
        <span>{label}</span>
        <span className="text-amber-300">{Number(tuning[key]).toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Number(tuning[key])}
        onChange={(e) => patch({ [key]: parseFloat(e.target.value) } as Partial<EngineTuning>)}
        className="w-full accent-cyan-400 h-1.5"
      />
    </label>
  );

  return (
    <div className="fixed top-16 left-3 z-50 w-80 max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-xl bg-stone-950/95 border border-cyan-500/50 shadow-2xl p-3 text-xs text-stone-100 space-y-3 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
        <div>
          <div className="font-mono font-bold text-cyan-300 text-xs">DEBUG PLAYGROUND (DEV ONLY)</div>
          <div className="font-mono text-[10px] text-stone-400">{perfLine || 'Ready'}</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 font-mono text-[10px]"
        >
          ESC / `
        </button>
      </div>

      {/* Diagnostic Overlay & Playback */}
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <button
          type="button"
          onClick={toggleOverlay}
          className={`px-2 py-1.5 rounded border font-bold ${
            overlay
              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
              : 'bg-stone-900 border-stone-700 text-stone-300'
          }`}
        >
          Overlay: {overlay ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={stepOneFrame}
          className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-300 font-bold"
        >
          Step +1 Frame
        </button>
        <button
          type="button"
          onClick={() => patch({ timeScaleOverride: tuning.timeScaleOverride === 1 ? 0.25 : 1 })}
          className={`px-2 py-1.5 rounded border font-bold ${
            tuning.timeScaleOverride < 1
              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
              : 'bg-stone-900 border-stone-700 text-stone-300'
          }`}
        >
          Slow-Mo: {tuning.timeScaleOverride}x
        </button>
        <button
          type="button"
          onClick={() => {
            const reset = engine.resetTuning();
            setTuning({ ...reset });
          }}
          className="px-2 py-1.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-rose-300 font-bold"
        >
          Reset Default
        </button>
      </div>

      {/* Deterministic Seed Replay */}
      <div className="flex items-center gap-1.5 font-mono text-[10px]">
        <span className="text-stone-400">Seed:</span>
        <input
          type="text"
          value={seedInput}
          onChange={(e) => setSeedInput(e.target.value)}
          className="w-20 px-1.5 py-1 rounded bg-stone-900 border border-stone-700 text-amber-200"
        />
        <button
          type="button"
          onClick={replaySeed}
          className="flex-1 px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-200 font-bold"
        >
          Replay Seed
        </button>
      </div>

      {/* A/B/C Presets */}
      <div className="space-y-1">
        <div className="font-mono text-[10px] text-stone-400 uppercase">Interactive A/B/C Presets</div>
        <div className="flex flex-col gap-1">
          {Object.entries(BUILTIN_PRESETS).map(([k, p]) => (
            <button
              key={k}
              type="button"
              onClick={() => patch(p.tuning)}
              className="text-left px-2 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700/80 text-[10px] font-mono text-stone-200"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-2 border-t border-stone-800 pt-2">
        {slider('Gravity Factor', 'gravityFactor', 0.8, 3.0, 0.05)}
        {slider('Launch Velocity Scale', 'launchVelocityScale', 0.7, 1.4, 0.02)}
        {slider('Fruit Size Scale', 'fruitScale', 0.65, 1.5, 0.05)}
        {slider('Angular Velocity Scale', 'angularVelocityScale', 0.2, 2.5, 0.1)}
        {slider('Spawn Frequency Scale', 'spawnRateScale', 0.4, 2.5, 0.1)}
        {slider('Collision Tolerance', 'collisionTolerance', 0.85, 1.5, 0.02)}
        {slider('Pointer Smoothing (0=Raw, 1=1€)', 'pointerSmoothing', 0.0, 1.0, 0.05)}
        {slider('Particle Intensity', 'particleIntensity', 0.0, 2.0, 0.1)}
        {slider('Hitstop Scale', 'hitstopScale', 0.0, 2.0, 0.1)}
        {slider('Camera Zoom', 'cameraZoom', 0.85, 1.25, 0.02)}
        {slider('Camera Offset Y (px)', 'cameraOffsetY', -80, 80, 4)}
      </div>

      {/* Experiment Toggle Flags */}
      <div className="space-y-1 border-t border-stone-800 pt-2 font-mono text-[10px]">
        {(
          [
            ['useVerletIntegration', 'Verlet FPS-Independent Physics'],
            ['useTimeBasedHitstop', 'Time-Based Hitstop (s)'],
            ['useVelocityGate', 'Velocity-Based Slice Gate'],
            ['useSimClockTimers', 'Sim-Clock Timers (Pause Safe)'],
            ['strictParticleCap', 'Strict Particle Pool Cap'],
          ] as [keyof EngineTuning, string][]
        ).map(([k, lbl]) => (
          <label key={k} className="flex items-center gap-2 cursor-pointer text-stone-300">
            <input
              type="checkbox"
              checked={Boolean(tuning[k])}
              onChange={(e) => patch({ [k]: e.target.checked } as Partial<EngineTuning>)}
              className="accent-cyan-400"
            />
            <span>{lbl}</span>
          </label>
        ))}
      </div>

      {/* Save / Load Custom Preset */}
      <div className="space-y-1.5 border-t border-stone-800 pt-2 font-mono text-[10px]">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            className="flex-1 px-1.5 py-1 rounded bg-stone-900 border border-stone-700 text-stone-200"
            placeholder="Preset name"
          />
          <button
            type="button"
            onClick={savePreset}
            className="px-2 py-1 rounded bg-cyan-600/30 border border-cyan-500/50 text-cyan-200 font-bold"
          >
            Save
          </button>
        </div>
        {savedNames.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {savedNames.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => loadPreset(n)}
                className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-amber-200 border border-stone-700"
              >
                Load: {n}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
