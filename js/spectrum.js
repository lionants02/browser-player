// Spectrum วาดบน canvas พื้นหลัง: ล่างขาว -> บนฟ้า/น้ำเงิน
const FMIN = 20;
const FMAX = { 10: 20000, 20: 20000, 40: 22000, 80: 24000 };

// แบ่งช่วงความถี่แบบ log scale
export function bandEdges(bars) {
  const fmax = FMAX[bars] || 22000;
  const edges = [];
  for (let i = 0; i <= bars; i++) edges.push(FMIN * Math.pow(fmax / FMIN, i / bars));
  return edges;
}

export class Spectrum {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx2d = canvas.getContext('2d');
    this.bars = 40;
    this.enabled = false;
    this.ac = null;
    this.analyser = null;
    this.source = null;
    this.raf = 0;
  }

  setBars(n) { this.bars = n; }

  setEnabled(on) {
    this.enabled = on;
    this.canvas.style.display = on ? 'block' : 'none';
    if (on) this.start(); else this.stop();
  }

  // ต่อ media element (ต้องเป็นแหล่งที่ผ่าน CORS เท่านั้น ไม่งั้นเสียงจะเงียบ)
  attach(media) {
    if (!this.ac) {
      try { this.ac = new AudioContext({ sampleRate: 48000 }); }
      catch { this.ac = new AudioContext(); }
      this.analyser = this.ac.createAnalyser();
      this.analyser.fftSize = 8192;
      this.analyser.smoothingTimeConstant = 0.7;
      this.analyser.connect(this.ac.destination);
    }
    this.source = this.ac.createMediaElementSource(media);
    this.source.connect(this.analyser);
    if (this.ac.state === 'suspended') this.ac.resume();
  }

  resume() { if (this.ac && this.ac.state === 'suspended') this.ac.resume(); }

  start() { if (!this.raf) this.loop(); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.clear(); }

  clear() { this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height); }

  loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    this.draw();
  };

  draw() {
    const c = this.canvas, g = this.ctx2d;
    const w = (c.width = c.clientWidth), h = (c.height = c.clientHeight);
    g.clearRect(0, 0, w, h);
    if (!this.analyser || !this.source) return;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const binHz = this.ac.sampleRate / this.analyser.fftSize;
    const edges = bandEdges(this.bars);
    const grad = g.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#4aa8ff');
    grad.addColorStop(1, '#0a2a9c');
    g.fillStyle = grad;
    const bw = w / this.bars;
    for (let i = 0; i < this.bars; i++) {
      const lo = Math.min(data.length - 1, Math.floor(edges[i] / binHz));
      const hi = Math.min(data.length, Math.max(lo + 1, Math.ceil(edges[i + 1] / binHz)));
      let m = 0;
      for (let k = lo; k < hi; k++) if (data[k] > m) m = data[k];
      const bh = (m / 255) * h;
      g.fillRect(i * bw + 1, h - bh, bw - 2, bh);
    }
  }
}
