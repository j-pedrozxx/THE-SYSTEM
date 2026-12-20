class AudioEngine {
  constructor() {
    this.ctx = null;
    this.volume = 0.55;
    this.voiceEnabled = true;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val) { this.volume = Number(val); }

  playTone(freq, duration = 0.18, type = "sine", delay = 0, gainPeak = 0.16) {
    this.ensureContext();
    if (!this.ctx || this.volume <= 0) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak * this.volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  sfxAlert() {
    this.playTone(880, 0.12, "triangle", 0, 0.18);
    this.playTone(1320, 0.18, "sine", 0.09, 0.15);
  }

  sfxTick() { this.playTone(1046, 0.08, "sine", 0, 0.12); }

  sfxLevelUp() {
    this.playTone(110, 0.45, "sawtooth", 0, 0.14);
    this.playTone(523.25, 0.35, "triangle", 0.12, 0.16);
    this.playTone(659.25, 0.4, "triangle", 0.24, 0.16);
    this.playTone(1046.5, 0.65, "sine", 0.38, 0.18);
  }

  sfxPenalty() {
    this.playTone(140, 0.35, "sawtooth", 0, 0.22);
    this.playTone(98, 0.45, "square", 0.18, 0.16);
  }

  speak(text) {
    if (!this.voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "pt-BR";
    utter.rate = 1.03;
    utter.pitch = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const ptVoice = voices.find((v) => v.lang && v.lang.toLowerCase().includes("pt"));
    if (ptVoice) utter.voice = ptVoice;
    window.speechSynthesis.speak(utter);
  }
}
