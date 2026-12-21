// Cheerful Christmas Web Audio Synthesizer & Sound Effects
// Zero external dependencies — works offline & double-clicking index.html!
(function () {
  class ChristmasAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.voiceEnabled = true;
      this.musicTimer = null;
      this.songMode = 'title'; // 'title', 'adventure', 'boss', 'victory'
      this.step = 0;
      this.starCombo = 0;
      this.lastStarTime = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMusic() {
      this.enabled = !this.enabled;
      if (!this.enabled) {
        this.stopMusic();
      } else {
        this.init();
        this.startMusic(this.songMode);
      }
      return this.enabled;
    }

    toggleVoice() {
      this.voiceEnabled = !this.voiceEnabled;
      if (!this.voiceEnabled && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
      return this.voiceEnabled;
    }

    speak(text, pitch = 1.15, rate = 1.02) {
      if (!this.voiceEnabled || !this.enabled) return;
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.pitch = pitch;
        u.rate = rate;
        u.volume = 0.85;
        window.speechSynthesis.speak(u);
      } catch (e) {
        // Ignore speech synthesis errors on restricted browsers
      }
    }

    noteFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    playTone(freq, duration, type = 'triangle', volume = 0.12, delay = 0, slideTo = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playSleighBell(delay = 0, volume = 0.03) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      // Shimmering tiny bell cluster
      const freqs = [2637, 3136, 3951, 4698];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + i * 17, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume * 0.45, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      });
    }

    startMusic(mode = 'adventure') {
      this.songMode = mode;
      this.stopMusic();
      if (!this.enabled) return;
      this.init();

      // Jingle Bells chorus + cheerful Christmas adventure melody (MIDI notes, 0 = rest)
      const adventureMelody = [
        // Jingle Bells (bright music-box style!)
        76, 76, 76, 0,  76, 76, 76, 0,  76, 79, 72, 74,  76, 0, 0, 0,
        77, 77, 77, 77, 77, 76, 76, 76, 76, 74, 74, 76,  74, 0, 79, 0,
        76, 76, 76, 0,  76, 76, 76, 0,  76, 79, 72, 74,  76, 0, 0, 0,
        77, 77, 77, 77, 77, 76, 76, 76, 79, 79, 77, 74,  72, 0, 0, 0,
        // Upbeat Winter Wonderland superhero bridge
        79, 0, 81, 79,  76, 0, 72, 0,   74, 76, 77, 79,  81, 0, 79, 0,
        84, 0, 83, 81,  79, 0, 76, 0,   74, 76, 79, 74,  72, 0, 0, 0
      ];
      const adventureBass = [
        48, 0, 55, 0,  48, 0, 55, 0,  48, 0, 55, 0,  48, 0, 55, 0,
        53, 0, 60, 0,  48, 0, 55, 0,  50, 0, 55, 0,  55, 0, 59, 0,
        48, 0, 55, 0,  48, 0, 55, 0,  48, 0, 55, 0,  48, 0, 55, 0,
        53, 0, 60, 0,  48, 0, 55, 0,  55, 0, 59, 0,  48, 0, 55, 0,
        48, 0, 55, 0,  57, 0, 64, 0,  53, 0, 60, 0,  55, 0, 62, 0,
        48, 0, 55, 0,  57, 0, 64, 0,  50, 0, 55, 0,  48, 0, 55, 0
      ];

      // Playful silly cartoon boss groove for George!
      const bossMelody = [
        72, 75, 79, 75,  72, 75, 78, 0,  77, 75, 72, 75,  79, 0, 78, 0,
        72, 75, 79, 82,  84, 0, 82, 79,  77, 75, 74, 72,  79, 0, 0, 0
      ];
      const bossBass = [
        48, 0, 55, 0,  48, 0, 54, 0,  53, 0, 48, 0,  55, 0, 50, 0,
        48, 0, 55, 0,  53, 0, 60, 0,  55, 0, 50, 0,  48, 0, 55, 0
      ];

      // We Wish You a Merry Christmas (Victory!)
      const victoryMelody = [
        67, 0,  72, 72, 74, 72, 71, 0,  69, 0, 69, 0,  69, 0,
        74, 74, 76, 74, 72, 0,  71, 0, 67, 0,  67, 0,
        76, 76, 77, 76, 74, 0,  72, 0, 69, 0,  67, 67,
        69, 0, 74, 0,  71, 0, 72, 0,  0, 0
      ];
      const victoryBass = [
        55, 0,  48, 0, 55, 0, 55, 0,  57, 0, 57, 0,  57, 0,
        50, 0, 55, 0, 57, 0,  55, 0, 55, 0,  55, 0,
        48, 0, 53, 0, 55, 0,  48, 0, 53, 0,  55, 0,
        53, 0, 55, 0,  55, 0, 48, 0,  0, 0
      ];

      const melody = mode === 'boss' ? bossMelody : (mode === 'victory' ? victoryMelody : adventureMelody);
      const bass = mode === 'boss' ? bossBass : (mode === 'victory' ? victoryBass : adventureBass);
      const tempoMs = mode === 'boss' ? 165 : (mode === 'victory' ? 190 : 185);

      this.step = 0;
      this.musicTimer = setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
        const idx = this.step % melody.length;
        const m = melody[idx];
        const b = bass[idx % bass.length];

        if (m > 0) {
          const wave = mode === 'boss' ? 'square' : 'triangle';
          const vol = mode === 'boss' ? 0.045 : 0.065;
          this.playTone(this.noteFreq(m), 0.22, wave, vol);
          // Sparkly music-box overtone
          if (mode !== 'boss') {
            this.playTone(this.noteFreq(m + 12), 0.14, 'sine', 0.028);
          }
        }
        if (b > 0) {
          this.playTone(this.noteFreq(b), 0.24, 'sine', 0.055);
        }
        if (idx % 4 === 2) {
          this.playSleighBell(0, mode === 'boss' ? 0.025 : 0.032);
        }
        this.step++;
      }, tempoMs);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    // ==================== FUN SOUND EFFECTS ====================
    sfxJump(isDouble = false) {
      if (isDouble) {
        this.playTone(460, 0.16, 'sine', 0.14, 0, 880);
        this.playTone(690, 0.14, 'triangle', 0.09, 0.04, 1180);
      } else {
        this.playTone(280, 0.16, 'sine', 0.14, 0, 590);
      }
    }

    sfxSpring() {
      this.playTone(240, 0.28, 'sine', 0.18, 0, 960);
      this.playTone(480, 0.22, 'triangle', 0.11, 0.05, 1280);
    }

    sfxStar() {
      const now = performance.now();
      if (now - this.lastStarTime < 1400) {
        this.starCombo = Math.min(7, this.starCombo + 1);
      } else {
        this.starCombo = 0;
      }
      this.lastStarTime = now;
      const scale = [72, 74, 76, 79, 81, 84, 86, 88];
      const n = scale[this.starCombo];
      this.playTone(this.noteFreq(n), 0.18, 'sine', 0.14);
      this.playTone(this.noteFreq(n + 12), 0.16, 'triangle', 0.07, 0.03);
    }

    sfxPresent() {
      [72, 76, 79, 84].forEach((n, i) => {
        this.playTone(this.noteFreq(n), 0.22, 'triangle', 0.14, i * 0.055);
      });
      this.playSleighBell(0.06, 0.05);
    }

    sfxDash() {
      // Sebby's electric lightning dash!
      this.playTone(720, 0.18, 'sawtooth', 0.08, 0, 1480);
      this.playTone(540, 0.22, 'triangle', 0.11, 0.03, 980);
    }

    sfxStarBounce() {
      // AJ's rainbow star-bounce shield!
      [67, 74, 79, 86].forEach((n, i) => {
        this.playTone(this.noteFreq(n), 0.22, 'sine', 0.12, i * 0.04);
      });
    }

    sfxBark(big = true) {
      // Friendly happy doggy woof!
      const base = big ? 260 : 380;
      this.playTone(base, 0.09, 'sawtooth', 0.09, 0, base * 1.45);
      this.playTone(base * 1.35, 0.11, 'triangle', 0.11, 0.05, base * 0.72);
    }

    sfxPopEnemy() {
      this.playTone(320, 0.12, 'triangle', 0.14, 0, 760);
      this.playTone(880, 0.14, 'sine', 0.1, 0.06, 1320);
    }

    sfxBossBonk() {
      // Hilarious cartoon bonk + dizzy slide!
      this.playTone(210, 0.14, 'square', 0.14, 0, 110);
      this.playTone(620, 0.22, 'sine', 0.14, 0.06, 280);
      this.playTone(880, 0.18, 'triangle', 0.12, 0.15, 1180);
      this.playSleighBell(0.1, 0.06);
    }

    sfxCocoaBoost() {
      [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => {
        this.playTone(this.noteFreq(n), 0.25, 'sine', 0.12, i * 0.05);
      });
    }

    sfxBubbleRescue() {
      this.playTone(420, 0.24, 'sine', 0.12, 0, 760);
      this.playTone(640, 0.25, 'sine', 0.1, 0.1, 960);
    }

    sfxChapterClear() {
      [72, 76, 79, 84, 79, 84].forEach((n, i) => {
        this.playTone(this.noteFreq(n), 0.28, 'triangle', 0.15, i * 0.085);
      });
      this.playSleighBell(0.15, 0.06);
    }

    sfxFirework() {
      this.playTone(340, 0.18, 'sine', 0.11, 0, 1080);
      [84, 88, 91, 96].forEach((n, i) => {
        this.playTone(this.noteFreq(n), 0.24, 'sine', 0.08, 0.16 + i * 0.03);
      });
    }
  }

  window.ChristmasAudio = new ChristmasAudio();
})();
