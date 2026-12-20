const frequency = note => 440 * 2 ** ((note - 69) / 12);
const floor = 0.0001;

// Original melodies, expressed as MIDI note numbers. A null is a rest.
const music = {
  title: {
    bpm: 68, beats: 3,
    melody: [64, null, 59, 60, null, 55, 57, null, 59, 62, null, 54, 55, 59, null, 60, 64, null, 62, 59, null, 54, null, 59],
    bass: [40, 36, 45, 35, 40, 36, 43, 35],
  },
  mystery_town: {
    bpm: 102, beats: 3,
    melody: [76, 71, 72, 67, 69, 71, 74, 69, 71, 66, 67, null, 72, 76, 79, 78, 74, 69, 71, 67, 66, 64, null, 71],
    bass: [40, 48, 45, 47, 48, 50, 47, 40],
  },
  puzzle: {
    bpm: 118, beats: 4,
    melody: [71, null, 67, 66, 69, null, 65, 64, 67, 71, 72, 76, 75, null, 71, 66],
    bass: [40, 38, 36, 35],
  },
  deduction: {
    bpm: 142, beats: 4,
    melody: [64, 67, 71, 67, 65, 69, 72, 69, 62, 66, 69, 74, 63, 66, 71, null, 67, 71, 76, 71, 69, 72, 77, 72, 71, 74, 78, 74, 75, 71, 66, null],
    bass: [40, 41, 38, 39, 40, 41, 47, 47],
  },
};

class SoundEngine {
  volume = 0.55;
  muted = false;
  bgmEnabled = true;
  mood = 'title';
  timer = null;

  async unlock(gesture = true) {
    try {
      if (!this.context) {
        const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioContext) return false;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.scoreBus = this.context.createGain();
        if (this.towerShot) {
          this.towerShot.score = this.scoreBus.gain;
          this.scoreBus.gain.value = 0;
        }
        this.scoreBus.connect(this.master);
        const compressor = this.context.createDynamicsCompressor();
        this.master.connect(compressor).connect(this.context.destination);
      }
      if (this.mood === 'intro' && !this.intro) {
        const audio = new Audio();
        audio.loop = true;
        audio.preload = 'auto';
        this.introBus = this.context.createGain();
        this.introBus.gain.value = 0.42;
        this.context.createMediaElementSource(audio).connect(this.introBus).connect(this.scoreBus);
        this.intro = audio;
        audio.onerror = () => {
          this.introFailed = true;
          if (this.mood === 'intro') this.startMusic();
        };
        audio.src = import.meta.env.BASE_URL + 'assets/audio/bgm_intro.mp3';
      }
      if (!gesture && this.context.state !== 'running') return false;
      // Request playback inside the gesture, before awaiting resume on mobile.
      if (this.mood === 'intro' && !this.introFailed && this.bgmEnabled) {
        const playing = this.playIntro();
        await Promise.all([this.context.resume(), playing]);
        return this.context.state === 'running' && (this.mood !== 'intro' || !this.intro.paused);
      }
      if (this.context.state !== 'running') await this.context.resume();
      this.startMusic();
      return this.context.state === 'running';
    } catch {
      return false;
    }
  }

  async playIntro() {
    if (!this.intro || !this.intro.paused) return;
    try {
      await this.intro.play();
    } catch (error) {
      if (error.name === 'AbortError' || error.name === 'NotAllowedError') return;
      this.introFailed = true;
      this.startMusic();
    }
  }

  stopIntro(seconds = 0) {
    if (!this.intro) return;
    clearTimeout(this.introTimeout);
    const gain = this.introBus.gain;
    const now = this.context.currentTime;
    gain.cancelScheduledValues(now);
    if (seconds && !this.intro.paused) {
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(0, now + seconds);
      this.introTimeout = setTimeout(() => this.stopIntro(), seconds * 1000 + 50);
    } else {
      this.intro.pause();
      gain.setValueAtTime(0.42, now);
    }
  }

  setVolume(value) {
    if (Number.isFinite(value)) this.volume = Math.min(1, Math.max(0, value));
    this.updateGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.updateGain();
  }

  updateGain() {
    this.master?.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.context.currentTime, 0.025);
  }

  toggleBgm(enabled = !this.bgmEnabled) {
    this.bgmEnabled = Boolean(enabled);
    if (this.bgmEnabled) this.startMusic();
    else {
      this.stopIntro();
      this.stopMusic();
    }
    return this.bgmEnabled;
  }

  // Scope the ticks and bell to the shot, leaving the accusation bell independent.
  beginTowerShot() {
    const shot = {};
    this.towerShot = shot;
    try {
      if (this.master && this.scoreBus) {
        shot.out = this.context.createGain();
        shot.out.connect(this.master);
      }
    } catch { shot.out = null; }
    return () => {
      if (this.towerShot !== shot) return;
      this.towerShot = null;
      try {
        const now = this.context?.currentTime;
        if (shot.score) {
          shot.score.cancelScheduledValues(now);
          shot.score.setTargetAtTime(1, now, .16);
        }
        if (shot.out && this.context.state === 'running') {
          shot.out.gain.setTargetAtTime(0, now, .012);
          setTimeout(() => shot.out.disconnect(), 90);
        } else shot.out?.disconnect();
      } catch { /* The audio context may already be gone. */ }
    };
  }

  silenceScore(seconds) {
    if (!this.scoreBus) return;
    const shot = this.towerShot;
    try {
      const gain = this.scoreBus.gain;
      const now = this.context.currentTime;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(0, now + .07);
      if (!shot) {
        gain.setValueAtTime(0, now + seconds);
        gain.linearRampToValueAtTime(1, now + seconds + .45);
        return;
      }
      shot.score = gain;
      if (!shot.out || this.muted || this.context.state !== 'running') return;
      for (const [offset, hz] of [[.12, 1540], [1.12, 1220]]) {
        const at = now + offset;
        this.tone(hz, at, .038, .105, { out:shot.out, attack:.002, wave:'triangle', end:680 });
        this.tone(410, at + .009, .066, .06, { out:shot.out, attack:.003, end:260 });
      }
    } catch { /* Audio is optional. App must still schedule the rupture. */ }
  }

  setBgmMood(mood, fadeIn) {
    if ((!['intro', 'prologue'].includes(mood) && !Object.hasOwn(music, mood)) || this.mood === mood) return;
    const fade = this.mood === 'intro' && this.intro && !this.intro.paused && !this.introFailed ?
      (mood === 'prologue' ? .85 : 2.5) : 0;
    this.stopIntro(fade);
    this.mood = mood;
    this.stopMusic(mood === 'prologue' ? .85 : .25);
    this.startMusic(fadeIn ?? fade);
  }

  tone(hz, at, duration, level, { wave = 'sine', cutoff = 4200, end, out = this.master, attack = 0.009 } = {}) {
    const oscillator = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(hz, at);
    if (end) oscillator.frequency.exponentialRampToValueAtTime(end, at + duration * 0.75);
    filter.frequency.value = cutoff;
    envelope.gain.setValueAtTime(floor, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(floor, at + duration);
    oscillator.connect(filter).connect(envelope).connect(out);
    oscillator.onended = () => {
      oscillator.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    oscillator.start(at);
    oscillator.stop(at + duration);
  }

  bell(note, at, length, level, out = this.master) {
    const hz = frequency(note);
    this.tone(hz, at, length, level, { out });
    this.tone(hz * 2.76, at, length * 0.46, level * 0.27, { out });
    this.tone(hz * 4.04, at, length * 0.24, level * 0.12, { out });
  }

  paper(at) {
    const context = this.context;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.18), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, at);
    filter.frequency.exponentialRampToValueAtTime(650, at + 0.17);
    envelope.gain.setValueAtTime(floor, at);
    envelope.gain.exponentialRampToValueAtTime(0.16, at + 0.025);
    envelope.gain.exponentialRampToValueAtTime(floor, at + 0.18);
    source.connect(filter).connect(envelope).connect(this.master);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    source.start(at);
  }

  playMusicBox(notes) {
    if (this.muted || this.context?.state !== 'running') return;
    this.silenceScore(2.25);
    const start = this.context.currentTime + .1;
    notes.forEach(({ pitch }, i) => this.bell(pitch, start + i * .52, .85, .17));
  }

  playSfx(type) {
    if (this.context?.state !== 'running' || this.muted) return;
    if (this.towerShot && (type !== 'belfry' || !this.towerShot.out)) return;
    const at = this.context.currentTime + 0.004;
    switch (type) {
      case 'typewriter': {
        const pitch = 680 + Math.random() * 270;
        this.tone(pitch, at, 0.035, 0.075, { wave: 'triangle', end: pitch * 0.52, attack: 0.002 });
        this.tone(pitch * 1.77, at, 0.018, 0.023, { attack: 0.002 });
        break;
      }
      case 'puzzle_start':
        [57, 64, 69, 72, 76].forEach((note, i) => this.bell(note, at + i * 0.074, 0.48, 0.11));
        [81, 84].forEach(note => this.bell(note, at + 0.38, 0.7, 0.065));
        break;
      case 'hint_open':
        [76, 83, 88].forEach((note, i) => this.bell(note, at + i * 0.065, 0.46, 0.09));
        break;
      case 'correct':
        [60, 64, 67, 72, 76].forEach((note, i) => {
          this.tone(frequency(note), at + i * 0.09, 0.42, 0.12, { wave: 'triangle' });
          this.bell(note + 12, at + i * 0.09, 0.5, 0.07);
        });
        [48, 55, 60].forEach(note => this.tone(frequency(note), at + 0.36, 0.6, 0.1, { wave: 'triangle' }));
        break;
      case 'wrong':
        this.tone(164, at, 0.22, 0.19, { wave: 'square', cutoff: 440, end: 123 });
        this.tone(116, at + 0.12, 0.29, 0.11, { wave: 'triangle', cutoff: 370 });
        break;
      case 'shock':
        this.tone(106, at, 0.5, 0.26, { wave: 'triangle', end: 37, attack: 0.003 });
        this.tone(190, at, 0.27, 0.12, { wave: 'sawtooth', cutoff: 680, end: 49 });
        break;
      case 'belfry': {
        const out = this.towerShot?.out ?? this.master;
        try {
          [
            [98, 4.8, .24], [196, 4.1, .15], [231, 3.2, .092], [293.7, 2.7, .07],
            [406, 1.55, .07], [608, 1.1, .032], [911, .76, .02],
          ].forEach(([hz, duration, level]) => this.tone(hz, at, duration, level, { attack: .027, out }));
        } catch { /* A failed bell must not block the witness dialogue. */ }
        break;
      }
      case 'clue_get':
        this.paper(at);
        [79, 86].forEach((note, i) => this.bell(note, at + 0.066 + i * 0.08, 0.54, 0.085));
        break;
    }
  }

  startMusic(fade = 0) {
    if (this.mood === 'prologue') return; // Opening conducts its own score on the shared master.
    if (!this.bgmEnabled || this.timer !== null || this.context?.state !== 'running') return;
    if (this.mood === 'intro' && !this.introFailed) {
      void this.playIntro();
      return;
    }
    const theme = music[this.mood] ?? music.mystery_town;
    const step = 60 / theme.bpm;
    const bus = this.context.createGain();
    const now = this.context.currentTime;
    bus.gain.setValueAtTime(fade ? 0 : 0.32, now);
    if (fade) bus.gain.linearRampToValueAtTime(0.32, now + fade);
    bus.connect(this.scoreBus);
    this.musicBus = bus;
    let index = 0;
    let next = this.context.currentTime + 0.03;
    const schedule = () => {
      if (next < this.context.currentTime) next = this.context.currentTime + 0.03;
      while (next < this.context.currentTime + 0.16) {
        const note = theme.melody[index];
        const beat = index % theme.beats;
        if (theme === music.puzzle) this.tone(beat % 2 ? 800 : 1230, next, .055, .14, {
          wave: 'triangle', end: 380, out: bus, attack: .002,
        });
        const bass = theme.bass[Math.floor(index / theme.beats)];
        if (note !== null) this.bell(note, next, step * 1.42, 0.115, bus);
        if (beat === 0) this.tone(frequency(bass), next, step * 0.92, 0.16, { wave: 'triangle', out: bus });
        else this.tone(frequency(bass + (beat % 2 ? 12 : 7)), next, step * 0.76, 0.083, {
          wave: 'sawtooth', cutoff: 510, out: bus, attack: 0.055,
        });
        if (theme.beats === 4) this.bell(bass + 24, next + step / 2, step * 0.46, 0.045, bus);
        next += step;
        index = (index + 1) % theme.melody.length;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 65);
  }

  stopMusic(seconds = .25) {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
    const bus = this.musicBus;
    const now = this.context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, seconds / 7);
    setTimeout(() => bus.disconnect(), seconds * 1000);
  }
}

export const soundEngine = new SoundEngine();
export default soundEngine;
