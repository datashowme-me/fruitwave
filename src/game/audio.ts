/**
 * High-fidelity Web Audio Synthesizer Engine (v3.0 AAA Dojo Edition)
 * 100% algorithmically synthesized in real time.
 * Zero external audio files required -> Zero latency, works offline, zero network payload!
 */

// Japanese In Sen pentatonic scale (D, Eb, G, A, C) across octaves
const IN_SEN_LOW = [146.83, 155.56, 196.0, 220.0, 261.63];
const IN_SEN_MID = [293.66, 311.13, 392.0, 440.0, 523.25];
const IN_SEN_HIGH = [587.33, 622.25, 783.99, 880.0, 1046.5];

export class FruitAudioEngine {
  private ctx: AudioContext | null = null;
  public soundOn = true;
  public bgmOn = true;
  private lastWhooshT = 0;
  private lastTossT = 0;
  private bgmInterval: number | null = null;
  private bgmStep = 0;
  private musicIntensity = 0; // 0 = calm dojo, 1 = active, 2 = blitz/combo, 3 = giant boss fever

  init() {
    try {
      if (!this.ctx) {
        const AudioCtxClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtxClass();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch {
      // AudioContext unavailable or blocked
    }
  }

  ensureContext() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setMusicIntensity(level: number) {
    this.musicIntensity = Math.max(0, Math.min(3, Math.round(level)));
  }

  // 1. Blade whoosh / swoosh
  playWhoosh(speed = 800) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.lastWhooshT < 85) return;
    this.lastWhooshT = now;

    const t = ctx.currentTime;
    const dur = 0.12;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const k = i / data.length;
      data[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    const baseFreq = 500 + Math.min(speed, 2200) * 0.48;
    bp.frequency.setValueAtTime(baseFreq * 0.72, t);
    bp.frequency.exponentialRampToValueAtTime(baseFreq * 2.25, t + 0.04);
    bp.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, t + dur);

    const g = ctx.createGain();
    const vol = Math.min(0.28, 0.12 + (speed / 2400) * 0.16);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur);
  }

  // 2. Juicy slice composite sound:
  // ① Sharp metallic cut + ② Wet pulp burst + ③ Flesh thud + ④ Ascending semitone combo harmonic
  playJuicySlice(fruitIndex: number, comboCount = 0) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const semitones = Math.min(18, Math.max(0, comboCount - 1) * 1.5);
    const comboPitchMultiplier = Math.pow(2, semitones / 12);

    // ① Metallic sheen (crisp katana edge, 0.035s)
    const oEdge = ctx.createOscillator();
    const gEdge = ctx.createGain();
    oEdge.type = 'triangle';
    const edgeBase = (2250 + (Math.max(0, fruitIndex) % 5) * 230) * Math.min(1.45, comboPitchMultiplier);
    oEdge.frequency.setValueAtTime(edgeBase, t);
    oEdge.frequency.exponentialRampToValueAtTime(520, t + 0.035);
    gEdge.gain.setValueAtTime(0.22, t);
    gEdge.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    oEdge.connect(gEdge);
    gEdge.connect(ctx.destination);
    oEdge.start(t);
    oEdge.stop(t + 0.042);

    // ② Wet pulp squirt & burst
    const squishDur = 0.13;
    const sBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * squishDur), ctx.sampleRate);
    const sData = sBuf.getChannelData(0);
    for (let i = 0; i < sData.length; i++) {
      const k = i / sData.length;
      sData[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 1.55);
    }
    const sSrc = ctx.createBufferSource();
    sSrc.buffer = sBuf;
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    const centerF = (760 + Math.max(0, fruitIndex) * 55) * Math.min(1.3, comboPitchMultiplier * 0.9);
    sFilter.frequency.setValueAtTime(centerF * 1.55, t);
    sFilter.frequency.exponentialRampToValueAtTime(centerF * 0.58, t + squishDur);
    sFilter.Q.value = 1.85;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.48, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + squishDur);
    sSrc.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(ctx.destination);
    sSrc.start(t);
    sSrc.stop(t + squishDur);

    // ③ Flesh thud with warm bass impact
    const oThud = ctx.createOscillator();
    const gThud = ctx.createGain();
    oThud.type = 'sine';
    oThud.frequency.setValueAtTime(150, t);
    oThud.frequency.exponentialRampToValueAtTime(42, t + 0.085);
    const thudVol = Math.min(0.48, 0.3 + (comboCount > 2 ? 0.12 : 0));
    gThud.gain.setValueAtTime(thudVol, t);
    gThud.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    oThud.connect(gThud);
    gThud.connect(ctx.destination);
    oThud.start(t);
    oThud.stop(t + 0.09);

    // ④ Ascending semitone combo harmonic chime
    if (comboCount > 1) {
      const oCombo = ctx.createOscillator();
      const gCombo = ctx.createGain();
      const baseFreq = 523.25;
      const cFreq = baseFreq * comboPitchMultiplier;
      oCombo.type = 'sine';
      oCombo.frequency.setValueAtTime(cFreq, t + 0.014);
      oCombo.frequency.exponentialRampToValueAtTime(cFreq * 1.12, t + 0.14);
      gCombo.gain.setValueAtTime(0.001, t);
      gCombo.gain.linearRampToValueAtTime(Math.min(0.26, 0.13 + comboCount * 0.02), t + 0.028);
      gCombo.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      oCombo.connect(gCombo);
      gCombo.connect(ctx.destination);
      oCombo.start(t);
      oCombo.stop(t + 0.2);
    }
  }

  // 2b. Critical Hit crystalline blade ring + deep impact punch
  playCriticalHit() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Sub impact
    const oSub = ctx.createOscillator();
    const gSub = ctx.createGain();
    oSub.type = 'sine';
    oSub.frequency.setValueAtTime(190, t);
    oSub.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    gSub.gain.setValueAtTime(0.52, t);
    gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    oSub.connect(gSub);
    gSub.connect(ctx.destination);
    oSub.start(t);
    oSub.stop(t + 0.18);

    // Twin shimmering metallic harmonics (sword crit ring)
    [1318.5, 1975.5, 2637.0].forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(freq, t + idx * 0.015);
      o.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.34);
      g.gain.setValueAtTime(0.001, t + idx * 0.015);
      g.gain.linearRampToValueAtTime(0.2 - idx * 0.04, t + idx * 0.015 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + idx * 0.015);
      o.stop(t + 0.4);
    });
  }

  // 2c. Single-Stroke Combo Blitz Fanfare (scales with Blitz Level 1..5)
  playBlitzFanfare(level: number) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const lv = Math.max(1, Math.min(5, level));

    // Double Taiko strike
    [0, 0.08].forEach((delay, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(idx === 0 ? 125 : 150 + lv * 10, t + delay);
      o.frequency.exponentialRampToValueAtTime(34, t + delay + 0.26);
      g.gain.setValueAtTime(0.45, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.28);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + delay);
      o.stop(t + delay + 0.3);
    });

    // Ascending dojo gong / pentatonic arpeggio
    const baseShift = Math.pow(2, (lv - 1) * 2 / 12);
    const notes = [440, 587.33, 659.25, 880, 1174.66];
    const count = Math.min(notes.length, 2 + lv);
    for (let i = 0; i < count; i++) {
      const nt = t + 0.045 * i;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === count - 1 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(notes[i] * baseShift, nt);
      g.gain.setValueAtTime(0.001, nt);
      g.gain.linearRampToValueAtTime(0.22, nt + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, nt + 0.36);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(nt);
      o.stop(nt + 0.38);
    }
  }

  // 2d. Giant Boss Multi-Slice rapid escalating clash
  playGiantHit(hitCount: number) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const pitch = Math.pow(2, Math.min(20, hitCount) / 12);
    // Sharp katana steel clash
    const oSteel = ctx.createOscillator();
    const gSteel = ctx.createGain();
    oSteel.type = 'sawtooth';
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 * pitch, t);
    bp.Q.value = 3.0;
    oSteel.frequency.setValueAtTime(420 * pitch, t);
    oSteel.frequency.exponentialRampToValueAtTime(210 * pitch, t + 0.065);
    gSteel.gain.setValueAtTime(0.26, t);
    gSteel.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    oSteel.connect(bp);
    bp.connect(gSteel);
    gSteel.connect(ctx.destination);
    oSteel.start(t);
    oSteel.stop(t + 0.08);

    // Punchy low drum thump
    const oThump = ctx.createOscillator();
    const gThump = ctx.createGain();
    oThump.type = 'sine';
    oThump.frequency.setValueAtTime(175 + Math.min(hitCount, 15) * 8, t);
    oThump.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    gThump.gain.setValueAtTime(0.42, t);
    gThump.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    oThump.connect(gThump);
    gThump.connect(ctx.destination);
    oThump.start(t);
    oThump.stop(t + 0.11);
  }

  // 2e. Giant Boss Finale Burst Explosion
  playGiantExplode() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Dramatic sub-bass drop
    const oSub = ctx.createOscillator();
    const gSub = ctx.createGain();
    oSub.type = 'sine';
    oSub.frequency.setValueAtTime(140, t);
    oSub.frequency.exponentialRampToValueAtTime(26, t + 0.55);
    gSub.gain.setValueAtTime(0.7, t);
    gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    oSub.connect(gSub);
    gSub.connect(ctx.destination);
    oSub.start(t);
    oSub.stop(t + 0.6);

    // Celebratory dojo brass/bell chord burst
    [293.66, 440.0, 587.33, 880.0, 1174.66].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i % 2 === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(freq, t + i * 0.03);
      g.gain.setValueAtTime(0.001, t + i * 0.03);
      g.gain.linearRampToValueAtTime(0.24 - i * 0.025, t + i * 0.03 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + i * 0.03);
      o.stop(t + 0.7);
    });
  }

  // 2f. Classic Mode missed fruit life lost warning
  playMissLife() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Hollow wooden clack + descending sad shamisen bend
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(92, t + 0.24);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.28);
  }

  // 2g. Life restored milestone chime (+100 pts in Classic)
  playLifeRestore() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t + idx * 0.055);
      g.gain.setValueAtTime(0.001, t + idx * 0.055);
      g.gain.linearRampToValueAtTime(0.18, t + idx * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.28);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + idx * 0.055);
      o.stop(t + idx * 0.055 + 0.3);
    });
  }

  // 2h. Slice-to-Start Dojo Gong + Katana Draw
  playMenuSlice() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Crisp slice
    this.playJuicySlice(0, 2);

    // Resonant warm temple gong
    [196.0, 293.66, 587.33].forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(freq, t + 0.02);
      o.frequency.exponentialRampToValueAtTime(freq * 0.992, t + 0.65);
      g.gain.setValueAtTime(0.001, t + 0.02);
      g.gain.linearRampToValueAtTime(0.22 - idx * 0.05, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + 0.02);
      o.stop(t + 0.72);
    });
  }

  // 3. Fruit toss into air
  playFruitToss() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.lastTossT < 180) return;
    this.lastTossT = now;
    const t = ctx.currentTime;
    const dur = 0.14;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(170, t);
    o.frequency.exponentialRampToValueAtTime(72, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  // 4. Combo fanfare (Taiko drum + Japanese dojo chimes)
  playComboFanfare(comboCount: number) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const drumDur = 0.26;
    const oDrum = ctx.createOscillator();
    const gDrum = ctx.createGain();
    oDrum.type = 'sine';
    oDrum.frequency.setValueAtTime(115, t);
    oDrum.frequency.exponentialRampToValueAtTime(32, t + drumDur);
    gDrum.gain.setValueAtTime(0.48, t);
    gDrum.gain.exponentialRampToValueAtTime(0.001, t + drumDur);
    oDrum.connect(gDrum);
    gDrum.connect(ctx.destination);
    oDrum.start(t);
    oDrum.stop(t + drumDur);

    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const notes = Math.min(3 + Math.floor(comboCount / 2), 5);
    for (let i = 0; i < notes; i++) {
      const noteT = t + 0.04 * i;
      const freq = scale[(comboCount + i) % scale.length];
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, noteT);
      g.gain.setValueAtTime(0.001, noteT);
      g.gain.linearRampToValueAtTime(0.18, noteT + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, noteT + 0.24);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(noteT);
      o.stop(noteT + 0.26);
    }
  }

  // 5. Bomb explosion boom
  playBombExplosion() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.72;

    const oSub = ctx.createOscillator();
    const gSub = ctx.createGain();
    oSub.type = 'triangle';
    oSub.frequency.setValueAtTime(92, t);
    oSub.frequency.exponentialRampToValueAtTime(20, t + dur);
    gSub.gain.setValueAtTime(0.75, t);
    gSub.gain.exponentialRampToValueAtTime(0.001, t + dur);
    oSub.connect(gSub);
    gSub.connect(ctx.destination);
    oSub.start(t);
    oSub.stop(t + dur);

    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.16));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(840, t);
    lp.frequency.exponentialRampToValueAtTime(95, t + dur);
    const gNoise = ctx.createGain();
    gNoise.gain.setValueAtTime(0.85, t);
    gNoise.gain.exponentialRampToValueAtTime(0.001, t + dur);
    noise.connect(lp);
    lp.connect(gNoise);
    gNoise.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + dur);
  }

  // 5b. Gentle balloon pop (Kids Mode bomb replacement)
  playBalloonPop() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.22;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);

    const twinkle = ctx.createOscillator();
    const gTwinkle = ctx.createGain();
    twinkle.type = 'triangle';
    twinkle.frequency.setValueAtTime(1046.5, t + 0.04);
    twinkle.frequency.exponentialRampToValueAtTime(1318.5, t + 0.16);
    gTwinkle.gain.setValueAtTime(0.18, t + 0.04);
    gTwinkle.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    twinkle.connect(gTwinkle);
    gTwinkle.connect(ctx.destination);
    twinkle.start(t + 0.04);
    twinkle.stop(t + 0.23);
  }

  // 6. Clap sonic blast shockwave
  playClapSonicBlast() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(450, t);
    o.frequency.exponentialRampToValueAtTime(65, t + 0.35);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(1200, t);

    o.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.36);
  }

  // 7. Freeze time crystal sound
  playFreeze() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = [1200, 1600, 2400];
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t + idx * 0.05);
      g.gain.setValueAtTime(0.2, t + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.4);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + idx * 0.05);
      o.stop(t + idx * 0.05 + 0.42);
    });
  }

  // 8. Frenzy fanfare
  playFrenzyBell() {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = [659.25, 880.0, 1046.5, 1318.5];
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t + i * 0.06);
      g.gain.setValueAtTime(0.25, t + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.3);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t + i * 0.06);
      o.stop(t + i * 0.06 + 0.32);
    });
  }

  // 9. Countdown tick
  playTick(sec: number) {
    if (!this.soundOn) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(sec <= 3 ? 880 : 440, t);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.09);
  }

  // 10. Adaptive Japanese Dojo In-Sen Pentatonic Step Sequencer (~118 BPM, 16-step bar)
  startDojoAmbient() {
    if (this.bgmInterval) return;
    this.bgmStep = 0;

    // 16th-note groove pattern
    const shamisenPattern = [0, -1, 2, -1, 3, -1, 2, 1, 0, -1, 4, -1, 3, 2, 1, -1];
    const taikoMainSteps = new Set([0, 6, 8, 12]);
    const taikoHighSteps = new Set([3, 10, 14, 15]);

    // 118 BPM -> 16th note = 127ms, run 8th-note steps (~254ms) for clean CPU efficiency
    this.bgmInterval = window.setInterval(() => {
      if (!this.bgmOn || !this.soundOn) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const t = ctx.currentTime;
      const step = this.bgmStep % 16;
      this.bgmStep++;

      const intensity = this.musicIntensity;

      // A. Deep Taiko pulse (active at intensity >= 1, subtle downbeat at 0)
      if ((intensity === 0 && step === 0) || (intensity >= 1 && taikoMainSteps.has(step)) || (intensity >= 3 && taikoHighSteps.has(step))) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        const isAccent = step === 0 || step === 8;
        o.frequency.setValueAtTime(isAccent ? 105 : 88, t);
        o.frequency.exponentialRampToValueAtTime(36, t + 0.18);
        const vol = intensity === 0 ? 0.045 : isAccent ? 0.11 + intensity * 0.02 : 0.065 + intensity * 0.015;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.21);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.22);
      }

      // B. Plucked Shamisen / Koto In-Sen riff
      const noteIdx = shamisenPattern[step];
      if (noteIdx >= 0 && (intensity >= 1 || step % 4 === 0)) {
        const scale = intensity >= 2 ? IN_SEN_MID : IN_SEN_LOW;
        const freq = scale[noteIdx % scale.length];
        const o = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1800, t);
        lp.frequency.exponentialRampToValueAtTime(420, t + 0.22);
        const vol = intensity === 0 ? 0.032 : 0.052 + intensity * 0.01;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.24);
        o.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.26);
      }

      // C. High-energy Shakuhachi harmonic chime when Combo/Blitz or Giant Boss active
      if (intensity >= 2 && (step === 2 || step === 10 || (intensity >= 3 && step === 6))) {
        const freq = IN_SEN_HIGH[(step + intensity) % IN_SEN_HIGH.length];
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq * 0.985, t);
        o.frequency.linearRampToValueAtTime(freq, t + 0.06);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.038 + (intensity - 2) * 0.014, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.45);
      }
    }, 255);
  }

  stopDojoAmbient() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.musicIntensity = 0;
  }
}

export const soundEngine = new FruitAudioEngine();
