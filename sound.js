/**
 * 轻量级 Web Audio API 圣诞风铃/八音盒交互音效引擎（零外部音频文件）
 */
(function (global) {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      // 柔和的五声音阶高音（C大调八音盒听感）
      this.notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
    }

    // 播放单个柔和风铃音
    playChime(freq, duration = 0.42, volume = 0.11, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      harmGain.gain.setValueAtTime(0.0001, now);
      harmGain.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.01);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);

      osc.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + duration + 0.03);
      harmonic.stop(now + duration + 0.03);
    }

    // 戳戳音效
    playPoke() {
      const freq = this.notes[Math.floor(Math.random() * this.notes.length)];
      this.playChime(freq, 0.36, 0.12);
    }

    // 长按放大聚焦音效
    playZoom() {
      this.playChime(659.25, 0.35, 0.09, 0);
      this.playChime(987.77, 0.5, 0.1, 0.06);
    }

    // 切换配色音效
    playColorShift() {
      this.playChime(587.33, 0.28, 0.08, 0);
      this.playChime(880.0, 0.36, 0.09, 0.05);
      this.playChime(1174.66, 0.45, 0.08, 0.1);
    }

    // 散开星云音效
    playScatter() {
      const seq = [1046.5, 880.0, 783.99, 659.25, 523.25];
      seq.forEach((f, i) => this.playChime(f, 0.45, 0.075, i * 0.045));
    }

    // 聚合成树音效
    playAssemble() {
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      seq.forEach((f, i) => this.playChime(f, 0.55, 0.085, i * 0.045));
    }

    // 生成圣诞树成功和弦
    playSuccess() {
      this.playChime(523.25, 0.65, 0.09, 0);
      this.playChime(659.25, 0.65, 0.09, 0.06);
      this.playChime(783.99, 0.7, 0.09, 0.12);
      this.playChime(1046.5, 0.85, 0.11, 0.18);
    }
  }

  global.ChristmasSound = new SoundEngine();
})(window);
