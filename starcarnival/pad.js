/* Pad tandatangan ringkas (jari / stylus / tetikus) */
class SigPad {
  constructor(canvas, { color = '#ffffff', width = 5, glow = 'rgba(120,210,255,.9)' } = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.color = color; this.width = width; this.glow = glow;
    this.strokes = []; this.cur = null;
    this.onchange = null;
    const p = (e) => { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      this.cur = [p(e)]; this.strokes.push(this.cur); this.redraw(); this.onchange && this.onchange();
    });
    canvas.addEventListener('pointermove', e => {
      if (!this.cur) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      evs.forEach(ev => this.cur.push(p(ev)));
      this.redraw();
    });
    const end = () => { if (!this.cur) return; this.cur = null; this.onchange && this.onchange(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    this.cv.width = Math.max(1, r.width * d); this.cv.height = Math.max(1, r.height * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0); this.redraw();
  }
  static drawStrokes(g, strokes, lw, color, ox = 0, oy = 0, s = 1) {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = lw;
    for (const st of strokes) {
      const P = st.map(q => ({ x: (q.x - ox) * s, y: (q.y - oy) * s }));
      if (P.length === 1) { g.beginPath(); g.arc(P[0].x, P[0].y, lw / 2, 0, 7); g.fill(); continue; }
      g.beginPath(); g.moveTo(P[0].x, P[0].y);
      for (let i = 1; i < P.length - 1; i++) {
        const mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2;
        g.quadraticCurveTo(P[i].x, P[i].y, mx, my);
      }
      const L = P[P.length - 1]; g.lineTo(L.x, L.y); g.stroke();
    }
  }
  redraw() {
    const g = this.ctx, r = this.cv.getBoundingClientRect();
    g.clearRect(0, 0, r.width, r.height);
    g.save(); g.shadowColor = this.glow; g.shadowBlur = 10;
    SigPad.drawStrokes(g, this.strokes, this.width, this.color);
    g.restore();
  }
  isEmpty() { return !this.strokes.some(s => s.length > 0) || this.strokes.reduce((n, s) => n + s.length, 0) < 4; }
  clear() { this.strokes = []; this.redraw(); this.onchange && this.onchange(); }
  undo() { this.strokes.pop(); this.redraw(); this.onchange && this.onchange(); }
  // PNG putih, latar lutsinar, dipotong ketat
  toPNG(maxW = 520, maxH = 200) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    this.strokes.flat().forEach(q => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    const bw = Math.max(20, x1 - x0), bh = Math.max(20, y1 - y0);
    const s = Math.min(maxW / bw, maxH / bh, 1.6);
    const lw = Math.max(3, this.width * s), pad = lw + 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(bw * s + pad * 2); c.height = Math.ceil(bh * s + pad * 2);
    const g = c.getContext('2d'); g.translate(pad, pad);
    SigPad.drawStrokes(g, this.strokes, lw, '#ffffff', x0, y0, s);
    return c.toDataURL('image/png');
  }
}
