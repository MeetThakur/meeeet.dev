/* Every knock is synthesised: a struck bar is a sine at the note plus two quick overtones and a click. */
export class Sound {
  on = false;
  private ac?: AudioContext;
  private out?: GainNode;
  private last = 0;

  enable(v: boolean) {
    this.on = v;
    if (v && !this.ac) {
      this.ac = new AudioContext();
      this.out = this.ac.createGain();
      this.out.gain.value = 0.5;
      // a short plaster-courtyard tail
      const len = this.ac.sampleRate * 1.1, ir = this.ac.createBuffer(2, len, this.ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
      }
      const rev = this.ac.createConvolver(), wet = this.ac.createGain();
      rev.buffer = ir;
      wet.gain.value = 0.16;
      this.out.connect(this.ac.destination);
      this.out.connect(rev).connect(wet).connect(this.ac.destination);
    }
    if (v) void this.ac?.resume();
    else void this.ac?.suspend();
  }

  private bar(freq: number, vol = 0.5, dec = 0.9, bright = 0.3) {
    if (!this.on || !this.ac || !this.out) return;
    const t = this.ac.currentTime;
    if (t - this.last < 0.012) return;
    this.last = t;
    for (const [mul, amp, d] of [[1, 1, dec], [3.93, bright, dec * 0.28], [9.2, bright * 0.3, 0.06]] as const) {
      const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.frequency.value = freq * mul;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + d + 0.02);
    }
  }

  // D major pentatonic keeps any order of hits in tune
  private static scale = [0, 2, 4, 7, 9];
  note(i: number) {
    const s = Sound.scale;
    return 293.66 * 2 ** ((s[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
  }
  letter(i: number) {
    this.bar(this.note([0, 2, 4, 5][i] ?? i), 0.55, 1.1);
  }
  step(i: number) {
    this.bar(this.note(i), 0.45, 0.8, 0.4);
  }
  pin(i: number) {
    this.bar(this.note(8 + (i % 9)), 0.12, 0.22, 0.7);
  }
  wood(i = 0) {
    this.bar(180 + i * 40, 0.5, 0.16, 0.5);
  }
  bell() {
    this.bar(1174.66, 0.5, 2.6, 0.55);
  }
  tick() {
    this.bar(900, 0.08, 0.05, 0.9);
  }
}
