// Unified Web Audio API sound engine for the Christmas Cabin:
// - Fireplace crackle + lowpass rumble + gentle winter wind (volume linked to flame slider)
// - Celesta / Music-box Christmas melodies (Silent Night + Jingle Bells)
// - Interactive chimes (sparkle tree toggle, brass window bells, cat purr, candle/cookie puffs)

const SILENT_NIGHT = [
  [392.0, 0.75], [440.0, 0.25], [392.0, 0.5], [329.63, 1.3],
  [392.0, 0.75], [440.0, 0.25], [392.0, 0.5], [329.63, 1.3],
  [587.33, 0.9], [587.33, 0.45], [493.88, 1.3],
  [523.25, 0.9], [523.25, 0.45], [392.0, 1.3],
  [440.0, 0.9], [440.0, 0.45], [523.25, 0.7], [493.88, 0.25], [440.0, 0.5],
  [392.0, 0.75], [440.0, 0.25], [392.0, 0.5], [329.63, 1.5], [0, 0.8],
  [392.0, 0.42], [523.25, 0.42], [523.25, 0.22], [587.33, 0.22], [523.25, 0.22], [493.88, 0.22], [440.0, 0.42],
  [440.0, 0.42], [440.0, 0.42], [587.33, 0.42], [587.33, 0.22], [659.25, 0.22], [587.33, 0.22], [523.25, 0.22],
  [493.88, 0.42], [392.0, 0.42], [392.0, 0.42], [659.25, 0.42], [659.25, 0.22], [698.46, 0.22],
  [659.25, 0.22], [587.33, 0.22], [523.25, 0.42], [440.0, 0.42],
  [392.0, 0.22], [392.0, 0.22], [440.0, 0.42], [587.33, 0.42], [493.88, 0.42], [523.25, 1.2], [0, 1.2]
];

const OPENING_BEAT_MS = 320;
const OPENING_CHORDS = {
  C:  [261.63, 329.63, 392.00],
  F:  [261.63, 349.23, 440.00],
  G:  [246.94, 293.66, 392.00],
  G7: [246.94, 293.66, 349.23, 392.00],
  Dm: [293.66, 349.23, 440.00]
};
// Format: [melodyHz, beats, strong, bassHz, midChord]
const OPENING_SCORE = [
  // ---- CHORUS (Part 1) ----
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [659.25, 2, 1, 98.00, OPENING_CHORDS.C],
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [659.25, 2, 1, 98.00, OPENING_CHORDS.C],
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [783.99, 1, 0, 0, null], [523.25, 1.5, 1, 130.81, OPENING_CHORDS.C], [587.33, 0.5, 0, 0, null], [659.25, 4, 1, 98.00, OPENING_CHORDS.C],
  [698.46, 1, 1, 174.61, OPENING_CHORDS.F],  [698.46, 1, 0, 0, null], [698.46, 1.5, 1, 130.81, OPENING_CHORDS.F], [698.46, 0.5, 0, 0, null],
  [698.46, 1, 1, 174.61, OPENING_CHORDS.F],  [659.25, 1, 0, 0, null], [659.25, 1, 1, 130.81, OPENING_CHORDS.C], [659.25, 0.5, 0, 0, null], [659.25, 0.5, 0, 0, null],
  [659.25, 1, 1, 146.83, OPENING_CHORDS.Dm], [587.33, 1, 0, 0, null], [587.33, 1, 1, 110.00, OPENING_CHORDS.Dm], [659.25, 1, 0, 0, null], [587.33, 2, 1, 98.00, OPENING_CHORDS.G], [783.99, 2, 1, 98.00, OPENING_CHORDS.G7],
  // ---- CHORUS (Part 2) ----
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [659.25, 2, 1, 98.00, OPENING_CHORDS.C],
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [659.25, 2, 1, 98.00, OPENING_CHORDS.C],
  [659.25, 1, 1, 130.81, OPENING_CHORDS.C],  [783.99, 1, 0, 0, null], [523.25, 1.5, 1, 130.81, OPENING_CHORDS.C], [587.33, 0.5, 0, 0, null], [659.25, 4, 1, 98.00, OPENING_CHORDS.C],
  [698.46, 1, 1, 174.61, OPENING_CHORDS.F],  [698.46, 1, 0, 0, null], [698.46, 1.5, 1, 130.81, OPENING_CHORDS.F], [698.46, 0.5, 0, 0, null],
  [698.46, 1, 1, 174.61, OPENING_CHORDS.F],  [659.25, 1, 0, 0, null], [659.25, 1, 1, 130.81, OPENING_CHORDS.C], [659.25, 0.5, 0, 0, null], [659.25, 0.5, 0, 0, null],
  [783.99, 1, 1, 98.00, OPENING_CHORDS.G],   [783.99, 1, 0, 0, null], [698.46, 1, 1, 146.83, OPENING_CHORDS.G7], [587.33, 1, 0, 0, null], [523.25, 3, 1, 130.81, OPENING_CHORDS.C],
  [0, 1, 0, 98.00, OPENING_CHORDS.C],
  // ---- FULL VERSE ("Dashing through the snow...") ----
  [392.00, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [587.33, 1, 1, 98.00, OPENING_CHORDS.C], [523.25, 1, 0, 0, null], [392.00, 3, 1, 130.81, OPENING_CHORDS.C], [392.00, 0.5, 0, 0, null], [392.00, 0.5, 0, 0, null],
  [392.00, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [587.33, 1, 1, 98.00, OPENING_CHORDS.C], [523.25, 1, 0, 0, null], [440.00, 3, 1, 174.61, OPENING_CHORDS.F], [0, 1, 0, 130.81, OPENING_CHORDS.F],
  [440.00, 1, 1, 174.61, OPENING_CHORDS.F],  [698.46, 1, 0, 0, null], [659.25, 1, 1, 174.61, OPENING_CHORDS.F], [587.33, 1, 0, 0, null], [493.88, 3, 1, 98.00, OPENING_CHORDS.G], [0, 1, 0, 146.83, OPENING_CHORDS.G7],
  [783.99, 1, 1, 98.00, OPENING_CHORDS.G],   [783.99, 1, 0, 0, null], [698.46, 1, 1, 146.83, OPENING_CHORDS.G7], [587.33, 1, 0, 0, null], [659.25, 3, 1, 130.81, OPENING_CHORDS.C], [0, 1, 0, 98.00, OPENING_CHORDS.C],
  [392.00, 1, 1, 130.81, OPENING_CHORDS.C],  [659.25, 1, 0, 0, null], [587.33, 1, 1, 98.00, OPENING_CHORDS.C], [523.25, 1, 0, 0, null], [440.00, 3, 1, 174.61, OPENING_CHORDS.F], [440.00, 1, 0, 130.81, OPENING_CHORDS.F],
  [440.00, 1, 1, 174.61, OPENING_CHORDS.F],  [698.46, 1, 0, 0, null], [659.25, 1, 1, 130.81, OPENING_CHORDS.C], [587.33, 1, 0, 0, null], [783.99, 1, 1, 98.00, OPENING_CHORDS.G], [783.99, 1, 0, 0, null], [783.99, 1, 1, 146.83, OPENING_CHORDS.G], [783.99, 1, 0, 0, null],
  [880.00, 1, 1, 174.61, OPENING_CHORDS.F],  [783.99, 1, 0, 0, null], [698.46, 1, 1, 146.83, OPENING_CHORDS.G7], [587.33, 1, 0, 0, null], [523.25, 2, 1, 130.81, OPENING_CHORDS.C], [783.99, 2, 1, 98.00, OPENING_CHORDS.G],
  [0, 1, 0, 130.81, OPENING_CHORDS.C]
];

export class CabinAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.fireGain = null;
    this.windGain = null;
    this.musicGain = null;
    this.bgmGain = null;
    this.openingGain = null;
    this.openingReverb = null;
    this.openingComp = null;
    this.openingWet = null;
    this.openingDry = null;
    this.ambienceOn = false;
    this.musicOn = false;
    this.bgmOn = false;
    this.bgmTimer = null;
    this.bgmChordIdx = 0;
    this.openingTimer = null;
    this.openingStep = 0;
    this.openingActive = false;
    this.onOpeningNote = null;
    this.onStateChange = null;
    this.customAudio = null;
    this.customTrackName = '';
    this.bgmPlaylist = []; // [{ name, url, isBlob, size }]
    this.bgmTrackIdx = 0;
    this.bgmTargetVol = 0.78;
    this.bgmFadeRaf = 0;
    this.manifestPromise = null;
    this.onBgmChange = null;
    this.flameIntensity = 0.72;
    this.crackleTimer = null;
    this.musicTimer = null;
    this.noteIdx = 0;
    this.windowBellVoice = null;
  }

  ensureAudioSession() {
    try {
      if ('audioSession' in navigator && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {}
  }

  primeOutput() {
    if (!this.ctx) return;
    try {
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {}
  }

  init() {
    this.ensureAudioSession();
    if (this.ctx) {
      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.ctx.onstatechange = () => {
        if (this.onStateChange) this.onStateChange(this.ctx ? this.ctx.state : 'closed');
      };
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      // Brown noise buffer for cozy low fireplace rumble & distant winter breeze
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 3;
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const ch = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        ch[i] = (last + 0.03 * white) / 1.03;
        last = ch[i];
        ch[i] *= 3.2;
      }

      const fireSrc = this.ctx.createBufferSource();
      fireSrc.buffer = buf;
      fireSrc.loop = true;
      const fireFilt = this.ctx.createBiquadFilter();
      fireFilt.type = 'lowpass';
      fireFilt.frequency.value = 185;
      this.fireGain = this.ctx.createGain();
      this.fireGain.gain.value = 0;
      fireSrc.connect(fireFilt);
      fireFilt.connect(this.fireGain);
      this.fireGain.connect(this.masterGain);
      fireSrc.start();

      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const windFilt = this.ctx.createBiquadFilter();
      windFilt.type = 'bandpass';
      windFilt.frequency.value = 420;
      windFilt.Q.value = 3.2;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(windFilt);
      windFilt.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.22;
      this.bgmGain.connect(this.masterGain);

      this.openingGain = this.ctx.createGain();
      this.openingGain.gain.value = 0.42;
      this.openingDry = this.ctx.createGain();
      this.openingDry.gain.value = 0.86;
      this.openingWet = this.ctx.createGain();
      this.openingWet.gain.value = 0.28;
      this.openingReverbHP = this.ctx.createBiquadFilter();
      this.openingReverbHP.type = 'highpass';
      this.openingReverbHP.frequency.value = 340; // keeps hall tail cool, clear & mud-free!
      this.openingReverb = this.buildHallReverb(1.85, 2.8);
      this.openingComp = this.ctx.createDynamicsCompressor();
      this.openingComp.threshold.value = -15;
      this.openingComp.knee.value = 20;
      this.openingComp.ratio.value = 2.8;
      this.openingGain.connect(this.openingDry);
      this.openingGain.connect(this.openingReverbHP);
      this.openingReverbHP.connect(this.openingReverb);
      this.openingReverb.connect(this.openingWet);
      this.openingDry.connect(this.openingComp);
      this.openingWet.connect(this.openingComp);
      this.openingComp.connect(this.masterGain);

      // Stereo grand-piano keyboard placement (bass left, mid center, treble right, cool tail wide)
      this.stageBuses = {
        bass: this.createStagePan(-0.26),
        mid: this.createStagePan(0.0),
        treble: this.createStagePan(0.18),
        tail: this.createStagePan(0.32)
      };

      this.scheduleCrackle();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  setAmbienceEnabled(on) {
    this.ambienceOn = on;
    if (on) {
      if (!this.init()) return;
      this.updateFlameVolume();
      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0.035, this.ctx.currentTime, 0.4);
      }
    } else if (this.ctx) {
      this.fireGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    }
  }

  setMusicEnabled(on) {
    this.musicOn = on;
    if (on) {
      if (!this.init()) return;
      if (!this.musicTimer) this.stepMusic();
    } else if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  // ---- Background Music Playlist (Multi-Track Prev/Next + Slow Fade-In + Built-in Winter Pad Fallback) ----
  async loadBgmManifest() {
    if (this.manifestPromise) return this.manifestPromise;
    this.manifestPromise = (async () => {
      try {
        const res = await fetch('./audio/bgm/playlist.json', { cache: 'no-store' });
        if (!res.ok) return;
        const list = await res.json();
        if (!Array.isArray(list)) return;
        list.forEach((item) => {
          const file = typeof item === 'string' ? item : item?.file;
          if (!file) return;
          const name = (typeof item === 'object' && item?.name) ? item.name : file.replace(/\.[^.]+$/, '');
          const url = `./audio/bgm/${encodeURIComponent(file)}`;
          if (!this.bgmPlaylist.some((t) => t.url === url)) {
            this.bgmPlaylist.push({ name, url, isBlob: false, size: 0 });
          }
        });
        if (this.bgmPlaylist.length && !this.customTrackName) {
          this.customTrackName = this.bgmPlaylist[0].name;
        }
        if (this.onBgmChange) this.onBgmChange();
      } catch (err) {
        console.warn('[BGM] Failed to load playlist.json:', err);
      }
    })();
    return this.manifestPromise;
  }

  cancelBgmFade() {
    if (this.bgmFadeRaf) {
      cancelAnimationFrame(this.bgmFadeRaf);
      this.bgmFadeRaf = 0;
    }
  }

  fadeAudioElVolume(audioEl, fromVol, toVol, durMs = 3600, onDone = null) {
    this.cancelBgmFade();
    if (!audioEl) return;
    audioEl.volume = Math.max(0, Math.min(1, fromVol));
    const t0 = performance.now();
    const tick = (now) => {
      if (this.customAudio !== audioEl) { this.bgmFadeRaf = 0; return; }
      const p = Math.min(1, (now - t0) / Math.max(1, durMs));
      // Brisk, immediately audible smooth ramp (completes cleanly within 5s!)
      const eased = toVol > fromVol ? Math.pow(p, 0.85) : p;
      audioEl.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));
      if (p < 1) {
        this.bgmFadeRaf = requestAnimationFrame(tick);
      } else {
        this.bgmFadeRaf = 0;
        if (onDone) onDone();
      }
    };
    this.bgmFadeRaf = requestAnimationFrame(tick);
  }

  addCustomBgmFiles(fileList, autoPlay = true) {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('audio/'));
    if (!files.length) return [];
    const added = [];
    let firstIdx = -1;
    files.forEach((f) => {
      const name = f.name.replace(/\.[^.]+$/, '');
      const existing = this.bgmPlaylist.findIndex((t) => t.name === name && t.size === f.size);
      if (existing >= 0) {
        if (firstIdx < 0) firstIdx = existing;
        return;
      }
      const url = URL.createObjectURL(f);
      this.bgmPlaylist.push({ name, url, isBlob: true, size: f.size });
      if (firstIdx < 0) firstIdx = this.bgmPlaylist.length - 1;
      added.push(name);
    });
    if (autoPlay && firstIdx >= 0) {
      this.playBgmTrack(firstIdx, 1400);
    } else if (this.onBgmChange) {
      this.onBgmChange();
    }
    return added;
  }

  playBgmTrack(idx, fadeMs = 1200) {
    if (!this.bgmPlaylist.length) return '';
    const len = this.bgmPlaylist.length;
    this.bgmTrackIdx = ((idx % len) + len) % len;
    const track = this.bgmPlaylist[this.bgmTrackIdx];
    this.customTrackName = track.name;
    this.stopSynthBgm();
    this.cancelBgmFade();
    if (this.customAudio) {
      try { this.customAudio.pause(); this.customAudio.onended = null; } catch {}
    }
    const audioEl = new Audio(track.url);
    audioEl.preload = 'auto';
    audioEl.loop = len === 1;
    const startVol = Math.min(0.10, this.bgmTargetVol * 0.14);
    audioEl.volume = startVol;
    audioEl.onended = () => {
      if (this.bgmOn && this.bgmPlaylist.length > 1) this.nextBgmTrack();
    };
    this.customAudio = audioEl;
    this.bgmOn = true;
    const p = audioEl.play();
    this.fadeAudioElVolume(audioEl, startVol, this.bgmTargetVol, fadeMs);
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        console.warn('[BGM] Playback blocked or failed:', track.url, err);
      });
    }
    if (this.onBgmChange) this.onBgmChange();
    return track.name;
  }

  nextBgmTrack() {
    if (!this.bgmPlaylist.length) return '';
    return this.playBgmTrack(this.bgmTrackIdx + 1, 900);
  }

  prevBgmTrack() {
    if (!this.bgmPlaylist.length) return '';
    return this.playBgmTrack(this.bgmTrackIdx - 1, 900);
  }

  // Triggered seamlessly on entering the Christmas cabin: gently ramps from soft -> full volume within 5s!
  enterCabinBgm(fadeMs = 3600) {
    this.init();
    const go = () => {
      if (this.bgmPlaylist.length) {
        this.playBgmTrack(this.bgmTrackIdx, fadeMs);
        return;
      }
      this.bgmOn = true;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.bgmGain.gain.setValueAtTime(0.02, this.ctx.currentTime);
        this.bgmGain.gain.linearRampToValueAtTime(0.24, this.ctx.currentTime + fadeMs / 1000);
      }
      if (!this.bgmTimer) this.stepSynthBgm();
      if (this.onBgmChange) this.onBgmChange();
    };
    if (!this.bgmPlaylist.length && this.manifestPromise) {
      this.manifestPromise.then(go);
    } else {
      go();
    }
  }

  fadeOutBgm(fadeSec = 0.65) {
    this.bgmOn = false;
    this.stopSynthBgm();
    if (this.customAudio) {
      const el = this.customAudio;
      this.fadeAudioElVolume(el, el.volume, 0, Math.round(fadeSec * 1000), () => {
        try { el.pause(); } catch {}
      });
    } else if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, Math.max(0.05, fadeSec * 0.35));
    }
    if (this.onBgmChange) this.onBgmChange();
  }

  setBgmEnabled(on) {
    this.bgmOn = on;
    if (this.customAudio) {
      if (on) {
        this.customAudio.play().then(() => {
          this.fadeAudioElVolume(this.customAudio, Math.min(this.customAudio.volume, 0.05), this.bgmTargetVol, 1200);
        }).catch(() => {});
      } else {
        const el = this.customAudio;
        this.fadeAudioElVolume(el, el.volume, 0, 500, () => {
          try { el.pause(); } catch {}
        });
      }
      if (this.onBgmChange) this.onBgmChange();
      return;
    }
    if (this.bgmPlaylist.length && on) {
      this.playBgmTrack(this.bgmTrackIdx, 1400);
      return;
    }
    if (on) {
      if (!this.init()) return;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.bgmGain.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.6);
      }
      if (!this.bgmTimer) this.stepSynthBgm();
    } else {
      this.stopSynthBgm();
    }
    if (this.onBgmChange) this.onBgmChange();
  }

  stopSynthBgm() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  stepSynthBgm() {
    if (!this.bgmOn || this.customAudio || !this.ctx) {
      this.bgmTimer = null;
      return;
    }
    // Cozy warm winter ambient chord progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C7sus4
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 174.61, 220.0, 261.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 174.61, 233.08, 293.66]
    ];
    const chord = chords[this.bgmChordIdx % chords.length];
    this.bgmChordIdx++;
    const now = this.ctx.currentTime;
    const dur = 4.6;
    chord.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.085, now + 0.9);
      env.gain.setValueAtTime(i === 0 ? 0.12 : 0.072, now + 2.8);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(lp);
      lp.connect(env);
      env.connect(this.bgmGain || this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    });
    this.bgmTimer = setTimeout(() => this.stepSynthBgm(), 3900);
  }

  // Synthesize a warm stereo concert-hall impulse response for the opening chamber orchestra
  buildHallReverb(durationSec = 1.85, decay = 2.7) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const ir = this.ctx.createBuffer(2, len, sr);
    const preDelay = Math.floor(sr * 0.014);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        if (i < preDelay) {
          data[i] = 0;
          continue;
        }
        const t = (i - preDelay) / (len - preDelay);
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // Soft warm hall damping
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env * 0.65;
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = ir;
    return conv;
  }

  createStagePan(pan = 0) {
    if (this.ctx && typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(this.openingGain || this.masterGain);
      return p;
    }
    return this.openingGain || this.masterGain;
  }

  // ---- Opening Screen: "Jingle Bells" (《铃儿响叮当》) Heavy Grand Piano + Cool Wintry Tail ----
  startOpeningJingleBells(onNote) {
    this.onOpeningNote = onNote || null;
    if (this.openingActive) return;
    this.openingActive = true;
    this.openingStep = 0;
    if (this.openingGain && this.ctx) {
      this.openingGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.openingGain.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.12);
    }
    this.openingTimer = setTimeout(() => this.stepOpeningJingle(), 80);
  }

  unlockOpeningAudio() {
    this.ensureAudioSession();
    this.init();
    if (!this.ctx) return;
    const wasLocked = this.ctx.state !== 'running';
    this.primeOutput();
    const restartBeatIfNeeded = () => {
      if (this.openingActive && this.openingGain && this.ctx) {
        this.openingGain.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.08);
        if (wasLocked) {
          if (this.openingTimer) clearTimeout(this.openingTimer);
          this.openingTimer = setTimeout(() => this.stepOpeningJingle(), 24);
        }
      }
      if (this.onStateChange) this.onStateChange(this.ctx ? this.ctx.state : 'closed');
    };
    if (wasLocked) {
      try {
        const res = this.ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(restartBeatIfNeeded).catch(() => {});
        }
      } catch {}
    } else {
      restartBeatIfNeeded();
    }
  }

  stopOpeningJingleBells(fadeSec = 0.9) {
    this.openingActive = false;
    if (this.openingTimer) {
      clearTimeout(this.openingTimer);
      this.openingTimer = null;
    }
    if (this.openingGain && this.ctx) {
      this.openingGain.gain.setTargetAtTime(0, this.ctx.currentTime, Math.max(0.05, fadeSec * 0.35));
    }
  }

  // Weighted acoustic grand-piano voice: pure stretched partials + felt hammer transient + warm filter roll-off
  playPianoNote(freq, durSec = 0.9, velocity = 0.7, register = 'mid', startTime = null) {
    if (!this.ctx || this.ctx.state !== 'running' || !freq) return;
    const t0 = startTime === null ? this.ctx.currentTime : startTime;
    const isBass = register === 'bass';
    const isHigh = register === 'treble';
    const decay = isBass ? Math.max(1.15, durSec * 2.2) : isHigh ? Math.max(0.62, durSec * 1.65) : Math.max(0.82, durSec * 1.85);
    const out = this.stageBuses?.[register] || this.openingGain;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const startCut = isBass ? 620 + velocity * 340 : isHigh ? 2400 + velocity * 1400 : 1200 + velocity * 680;
    const endCut = isBass ? 175 : isHigh ? 920 : 390;
    lp.frequency.setValueAtTime(startCut, t0);
    lp.frequency.exponentialRampToValueAtTime(endCut, t0 + decay * 0.78);

    const env = this.ctx.createGain();
    const peak = (isBass ? 0.28 : isHigh ? 0.24 : 0.125) * velocity;
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + 0.007);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, t0 + decay * 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    lp.connect(env);
    env.connect(out);

    // Real grand piano harmonic partials with gentle inharmonic stretch (NO harsh sawtooth!)
    const partials = isBass
      ? [[1.0, 1.0, 0], [2.0006, 0.56, 1.2], [3.0018, 0.24, -1.0], [4.0034, 0.08, 0]]
      : isHigh
        ? [[1.0, 1.0, -1.5], [1.0, 0.55, 1.5], [2.0008, 0.30, 0], [3.0022, 0.11, 0]]
        : [[1.0, 1.0, -1.0], [2.0006, 0.28, 1.2], [3.0018, 0.09, 0]];

    partials.forEach(([ratio, amp, detune]) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq * ratio, t0);
      if (detune) o.detune.value = detune;
      g.gain.value = amp;
      o.connect(g);
      g.connect(lp);
      o.start(t0);
      o.stop(t0 + decay + 0.04);
    });

    // Subtle wooden felt-hammer strike transient
    const hLen = Math.floor(this.ctx.sampleRate * 0.015);
    const hBuf = this.ctx.createBuffer(1, hLen, this.ctx.sampleRate);
    const hData = hBuf.getChannelData(0);
    for (let i = 0; i < hLen; i++) hData[i] = (Math.random() * 2 - 1) * (1 - i / hLen);
    const hSrc = this.ctx.createBufferSource();
    hSrc.buffer = hBuf;
    const hBp = this.ctx.createBiquadFilter();
    hBp.type = 'bandpass';
    hBp.frequency.value = isBass ? 340 : isHigh ? 1450 : 780;
    hBp.Q.value = 1.1;
    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.032 * velocity, t0);
    hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.016);
    hSrc.connect(hBp); hBp.connect(hGain); hGain.connect(out);
    hSrc.start(t0);
  }

  // Cool-toned wintry tail beat: crisp glassy frost chime + delicate airy snow shimmer
  playCoolTailBeat(chord, delaySec, intensity = 1.0, phraseEnd = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !chord || !chord.length) return;
    const t0 = this.ctx.currentTime + delaySec;
    const out = this.stageBuses?.tail || this.openingGain;
    // Choose a high pure crystalline tone from the current chord (2 octaves up -> cool blue-silver sparkle)
    const chimeFreq = (phraseEnd ? chord[0] : chord[chord.length - 1]) * 4.0;
    const dur = phraseEnd ? 1.15 : 0.62;

    const c1 = this.ctx.createOscillator();
    const c2 = this.ctx.createOscillator();
    const cG2 = this.ctx.createGain();
    const cEnv = this.ctx.createGain();
    c1.type = 'sine';
    c1.frequency.setValueAtTime(chimeFreq, t0);
    c2.type = 'sine';
    c2.frequency.setValueAtTime(chimeFreq * 1.5, t0); // airy cool crystalline 5th shimmer
    cG2.gain.value = phraseEnd ? 0.22 : 0.14;
    cEnv.gain.setValueAtTime(0.0001, t0);
    cEnv.gain.linearRampToValueAtTime((phraseEnd ? 0.052 : 0.034) * intensity, t0 + 0.008);
    cEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    c1.connect(cEnv);
    c2.connect(cG2); cG2.connect(cEnv);
    cEnv.connect(out);
    c1.start(t0); c2.start(t0);
    c1.stop(t0 + dur + 0.05); c2.stop(t0 + dur + 0.05);

    // Subtle crisp frost brush (high-passed gentle snow glint)
    const len = Math.floor(this.ctx.sampleRate * (phraseEnd ? 0.10 : 0.048));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const ns = this.ctx.createBufferSource();
    ns.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = phraseEnd ? 7800 : 8800;
    bp.Q.value = 2.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime((phraseEnd ? 0.032 : 0.018) * intensity, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + (phraseEnd ? 0.10 : 0.048));
    ns.connect(bp); bp.connect(ng); ng.connect(out);
    ns.start(t0);
  }

  stepOpeningJingle() {
    if (!this.openingActive) return;
    const idx = this.openingStep % OPENING_SCORE.length;
    const [freq, beats, strong, bassHz, chord] = OPENING_SCORE[idx];
    this.openingStep++;
    const durMs = beats * OPENING_BEAT_MS;
    const durSec = durMs / 1000;
    const isChorus = idx < 52;
    const isPhraseEnd = beats >= 2.0;
    const velBase = isChorus ? 1.0 : 0.90;
    const now = this.ctx ? this.ctx.currentTime : 0;

    // 1) 低声部 (Heavy Grand Piano Left-Hand Bass + lower octave weight on strong beats)
    if (bassHz > 0) {
      this.playPianoNote(bassHz, durSec * 1.4, (strong ? 0.96 : 0.72) * velBase, 'bass', now);
      if (strong) {
        this.playPianoNote(bassHz * 0.5, durSec * 1.6, 0.56 * velBase, 'bass', now); // rich sub-octave piano weight
      }
    }

    // 2) 中声部 (Clean open-voiced inner piano chord — gentle rolled attack on phrase starts)
    if (chord && strong) {
      chord.forEach((f, i) => {
        const stagger = isPhraseEnd ? i * 0.028 : i * 0.012;
        this.playPianoNote(f, durSec * 1.25, (i === 0 ? 0.74 : 0.62) * velBase, 'mid', now + stagger);
      });
    } else if (chord && beats >= 1 && !freq) {
      // Soft mid-voice breath filling phrase pauses cleanly
      this.playPianoNote(chord[1], durSec * 1.1, 0.44 * velBase, 'mid', now);
    }

    // 3) 高声部 (Clear singing Grand Piano treble + crisp upper octave doubling on Chorus climaxes)
    if (freq > 0) {
      const melVel = (strong ? 0.98 : 0.76) * velBase;
      this.playPianoNote(freq, durSec * 1.25, melVel, 'treble', now);
      if ((freq >= 780 && isChorus) || (isPhraseEnd && strong && isChorus)) {
        this.playPianoNote(freq * 2, durSec * 1.1, 0.24 * velBase, 'treble', now + 0.008);
      }
      if (this.onOpeningNote) this.onOpeningNote(freq, durMs, !!strong, idx);
    }

    // 4) 冷色调尾拍 (Cool crystalline winter tail chime & airy snow glint on offbeats / phrase endings)
    if (chord && (isPhraseEnd || (strong && durSec >= 0.48))) {
      const tailDelay = isPhraseEnd ? durSec * 0.48 : durSec * 0.52;
      this.playCoolTailBeat(chord, tailDelay, velBase, isPhraseEnd);
    }

    this.openingTimer = setTimeout(() => this.stepOpeningJingle(), durMs);
  }

  setFlameIntensity(v) {
    this.flameIntensity = Math.max(0, Math.min(1, v));
    this.updateFlameVolume();
  }

  updateFlameVolume() {
    if (!this.ctx || !this.fireGain) return;
    const target = this.ambienceOn ? (0.02 + this.flameIntensity * 0.28) : 0;
    this.fireGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  scheduleCrackle() {
    const tick = () => {
      if (this.ambienceOn && this.ctx && this.flameIntensity > 0.06) {
        this.playWoodPop();
      }
      const delay = Math.max(85, 580 - this.flameIntensity * 430) * (0.4 + Math.random() * 1.4);
      this.crackleTimer = setTimeout(tick, delay);
    };
    tick();
  }

  playWoodPop() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const hp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = 900 + Math.random() * 2600;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.025);
    hp.type = 'highpass';
    hp.frequency.value = 600;
    const amp = (0.015 + Math.random() * 0.055) * (0.25 + this.flameIntensity * 0.85);
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  stepMusic() {
    if (!this.musicOn || !this.ctx) {
      this.musicTimer = null;
      return;
    }
    const [freq, dur] = SILENT_NIGHT[this.noteIdx % SILENT_NIGHT.length];
    this.noteIdx++;
    if (freq > 0) {
      this.playCelestaNote(freq * 2, dur * 1.55, 0.16);
      this.playCelestaNote(freq, dur * 1.35, 0.08);
    }
    this.musicTimer = setTimeout(() => this.stepMusic(), dur * 680);
  }

  playCelestaNote(freq, dur = 1.1, amp = 0.14) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const env = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.value = 0.12;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(this.musicGain || this.masterGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  playSparkleChime(ascending = true) {
    if (!this.init() || !this.ctx) return;
    const seq = ascending
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [1046.5, 783.99, 659.25, 523.25];
    seq.forEach((f, i) => setTimeout(() => this.playCelestaNote(f, 0.85, 0.10), i * 65));
  }

  playBellJingle() {
    if (!this.init() || !this.ctx) return;
    [1396.9, 1760.0, 2093.0].forEach((f, i) => setTimeout(() => this.playCelestaNote(f, 0.55, 0.085), i * 45));
  }

  playWindowBell() {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.windowBellVoice) {
      this.windowBellVoice.gain.cancelScheduledValues(now);
      this.windowBellVoice.gain.setTargetAtTime(0.0001, now, 0.035);
    }
    const voice = this.ctx.createGain();
    voice.connect(this.masterGain);
    this.windowBellVoice = voice;
    const partials = [
      [220, 0.075, 2.4], [440, 0.12, 1.85], [523.5, 0.058, 1.45],
      [656, 0.042, 1.05], [883, 0.038, 0.78], [1214, 0.02, 0.35]
    ];
    const third = Math.pow(2, 4 / 12);
    const hits = [
      { delay: 0.08, pitch: 1, level: 0.88, sustain: 1.0 },
      { delay: 0.21, pitch: third, level: 0.7, sustain: 0.78 },
      { delay: 0.46, pitch: 1, level: 0.22, sustain: 0.68 },
      { delay: 0.56, pitch: third, level: 0.16, sustain: 0.6 }
    ];
    let left = partials.length * hits.length;
    for (const h of hits) {
      const t0 = now + h.delay;
      for (const [f, a, d] of partials) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.frequency.value = f * h.pitch;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(a * h.level, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d * h.sustain);
        osc.connect(g);
        g.connect(voice);
        osc.onended = () => {
          osc.disconnect();
          g.disconnect();
          if (--left === 0) {
            voice.disconnect();
            if (this.windowBellVoice === voice) this.windowBellVoice = null;
          }
        };
        osc.start(t0);
        osc.stop(t0 + d * h.sustain + 0.02);
      }
    }
  }

  playCatPurr(dur = 1.9) {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(38, now);
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    lfo.type = 'sine';
    lfo.frequency.value = 22;
    lfoG.gain.value = 0.028;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085, now + 0.25);
    env.gain.linearRampToValueAtTime(0.068, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    lfo.connect(lfoG);
    lfoG.connect(env.gain);
    osc.connect(lp);
    lp.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  playSoftPuff() {
    if (!this.init() || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.20);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.20);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  // Real recorded Public-Domain acoustic paper page-turn foley (./audio/envelope_open.ogg, 3.37s, single clean layer)
  playEnvelopeOpen() {
    this.init();
    try {
      const el = new Audio('./audio/envelope_open.ogg');
      el.volume = 0.92;
      el.play().catch(() => {});
    } catch {}
  }
}
