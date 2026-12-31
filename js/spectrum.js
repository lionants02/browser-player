// Spectrum วาดบน canvas พื้นหลัง: ล่างขาว -> บนฟ้า/น้ำเงิน
const FMIN = 20;
const AXIS_H = 20;
const TICKS = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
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
    this.drawAxis(g, w, h);
    if (!this.analyser || !this.source) return;
    const top = h - AXIS_H;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const binHz = this.ac.sampleRate / this.analyser.fftSize;
    const edges = bandEdges(this.bars);
    const grad = g.createLinearGradient(0, top, 0, 0);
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
      const bh = (m / 255) * top;
      g.fillRect(i * bw + 1, top - bh, bw - 2, bh);
    }
  }

  // แกนความถี่ (Hz) ด้านล่าง ตำแหน่งตามช่วงแบ่งแบบ log เดียวกับแท่ง
  drawAxis(g, w, h) {
    const fmax = FMAX[this.bars] || 22000;
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(0, h - AXIS_H, w, AXIS_H);
    g.font = '12px sans-serif';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    let lastEnd = -Infinity;
    for (const f of TICKS) {
      if (f > fmax) break;
      const x = (Math.log(f / FMIN) / Math.log(fmax / FMIN)) * w;
      const label = f >= 1000 ? f / 1000 + 'k' : String(f);
      const tw = g.measureText(label).width;
      let lx = Math.min(Math.max(x - tw / 2, 2), w - tw - 2);
      if (lx < lastEnd + 6) continue;
      g.beginPath(); g.moveTo(x, h - AXIS_H); g.lineTo(x, h - AXIS_H + 4); g.stroke();
      g.fillText(label, lx, h - AXIS_H / 2 + 2);
      lastEnd = lx + tw;
    }
    const hz = 'Hz';
    g.fillText(hz, w - g.measureText(hz).width - 2, h - AXIS_H - 8);
  }
}
