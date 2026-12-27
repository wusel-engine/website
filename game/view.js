// SPDX-License-Identifier: GPL-3.0-or-later
// Draws the little game on a canvas. Knows the rules only by looking at the state, and never changes it.
import * as S from './sim.js';
import { LAND } from './land.js';

/** One point is 30 units wide; seen from 42 degrees, as all pictures of the project's own art. */
export const POINT = 30, ROW = POINT * .8660254 * Math.sin(Math.PI * 42 / 180), RISE = Math.cos(Math.PI * 42 / 180);
export const X = new Float32Array(S.N), Y = new Float32Array(S.N);
for (let c = 0; c < S.N; c++) { X[c] = (c % S.W + ((c / S.W | 0) & 1) / 2) * POINT; Y[c] = (c / S.W | 0) * ROW; }
const WIDE = S.W * POINT, HIGH = S.H * ROW, TAU = Math.PI * 2, SKY = 78;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);

export class View {
  /** art: { image, frames: {name: [x, y, w, h, ax, ay, 1 = people]}, scale, folk, land: {image, x, y, w, h}, places }; edges: how many
      pixels are covered above, on the right, below and on the left. */
  constructor(canvas, art, calm, edges) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.art = art; this.calm = calm; this.edges = edges;
    this.trail = document.createElement('canvas'); this.trail.width = WIDE; this.trail.height = HIGH + 80;
    this.choice = null; this.cursor = -1; this.spots = null; this.spotsAt = 0;
    this.mark = document.createElement('canvas'); this.mark.width = 64; this.mark.height = 48;   // a green point: a house fits here
    const m = this.mark.getContext('2d');
    m.setTransform(4, 0, 0, 4, 32, 24);
    m.fillStyle = 'rgba(20,28,12,.6)'; m.beginPath(); m.ellipse(0, .6, 6.6, 4.9, 0, 0, TAU); m.fill();
    m.fillStyle = '#d8f56a'; m.beginPath(); m.ellipse(0, 0, 5.2, 3.7, 0, 0, TAU); m.fill();
    this.forget();
  }
  /** A new game begins. */
  forget() { this.items = []; this.bits = []; this.birds = []; this.strokes = new Map(); this.trailAt = -1e9; }

  /** The whole land between the edges, as large as it goes; what is left over in height stays below it. */
  resize() {
    const r = this.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5), [top, right, bottom, left] = this.edges();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    const high = HIGH + SKY + 58;                      // trees reach over the far edge, the near one is as thick as the ground
    const z = this.zoom = Math.max(.2, Math.min(1.5, (this.w - left - right) / (WIDE + 50), (this.h - top - bottom) / high));
    this.spare = this.h - top - bottom - high * z;     // so much is left over
    this.x = WIDE / 2 - 8 - (left - right) / 2 / z; this.y = this.h / 2 / z - SKY - top / z;
    this.back = getComputedStyle(this.canvas).getPropertyValue('--wg-back').trim() || '#b7c8b4'; this.spots = null;
  }
  world(px, py) { return [this.x + (px - this.w / 2) / this.zoom, this.y + (py - this.h / 2) / this.zoom]; }
  screen(c, s) { return [(X[c] - this.x) * this.zoom + this.w / 2, (Y[c] - s.height[c] * RISE - this.y) * this.zoom + this.h / 2]; }
  /** The point of the land under a place on the canvas. */
  point(s, px, py) {
    const [x, y] = this.world(px, py);
    let best = -1, far = 900;
    for (let c = 0; c < S.N; c++) {
      const dx = X[c] - x, dy = (Y[c] - s.height[c] * RISE - y) / .6, d = dx * dx + dy * dy;
      if (d < far) { far = d; best = c; }
    }
    return best;
  }
  // ---- a picture -----------------------------------------------------------------------------------------------------
  /** part: how far we are into the next tick, 0 … 1; dt: seconds since the last picture. */
  draw(s, part, dt, running) {
    const { g, art } = this, now = s.tick + (running ? part : 0);
    this.now = now;
    const hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom;
    const z = this.zoom * this.dpr, ox = Math.round(this.canvas.width / 2 - this.x * z), oy = Math.round(this.canvas.height / 2 - this.y * z);
    this.z = z; this.ox = ox; this.oy = oy;
    this.box = [this.x - hw - 90, this.y - hh - 40, this.x + hw + 90, this.y + hh + 130];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = z < 1.2 ? 'medium' : 'low';
    if (this.back === 'transparent') g.clearRect(0, 0, this.canvas.width, this.canvas.height); else { g.fillStyle = this.back; g.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    const l = art.land;
    g.setTransform(z, 0, 0, z, ox, oy);
    g.drawImage(l.image, l.x, l.y, l.w, l.h);
    if (Math.abs(now - this.trailAt) > 20) this.tread(s);
    g.drawImage(this.trail, 0, -80);
    this.water(s, now);
    this.items.length = 0;
    this.houses(s, now); this.trees(s, now); this.people(s, part, running);
    if (this.choice) this.fits(s);
    this.items.sort((a, b) => a.y - b.y);
    for (const i of this.items) i.f ? this.put(i.f, i.x, i.at, i.a, i.turn, i.flip, i.size) : i.draw();
    this.dust(dt, running);
    if (!this.calm) this.sky(dt);
    this.signs(s, now);
  }

  put(name, x, y, a = 1, turn = 0, flip = false, size = 1) {
    const f = this.art.frames[name];
    if (!f || x < this.box[0] || x > this.box[2] || y < this.box[1] || y > this.box[3]) return;
    const { g, z, ox, oy } = this, k = z * size / (f[6] ? this.art.folk : this.art.scale);   // people have a scale of their own
    if (a !== 1) g.globalAlpha = a;
    if (turn || flip) {
      g.setTransform(k * (flip ? -1 : 1), 0, 0, k, ox + x * z, oy + y * z); g.rotate(flip ? -turn : turn);
      g.drawImage(this.art.image, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
    } else {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(this.art.image, f[0], f[1], f[2], f[3], ox + x * z - f[4] * k, oy + y * z - f[5] * k, f[2] * k, f[3] * k);
    }
    if (a !== 1) g.globalAlpha = 1;
  }
  /** Something that stands on the land: sorted by how near it is. */
  add(f, x, at, y, a = 1, turn = 0, flip = false, size = 1) { this.items.push({ f, x, at, y, a, turn, flip, size }); }

  /** Worn ground: a picture of its own, made anew every two seconds. */
  tread(s) {
    this.trailAt = this.now;
    const t = this.trail.getContext('2d'), k = 1 / this.art.scale;
    t.clearRect(0, 0, WIDE, HIGH + 80);
    for (let c = 0; c < S.N; c++) {
      const w = s.wear[c];
      if (w < 18) continue;
      const f = this.art.frames[`worn/${(c * 7 + (c >> 4)) % 4}`];
      t.globalAlpha = Math.min(.9, (w - 10) / 110);
      t.drawImage(this.art.image, f[0], f[1], f[2], f[3], X[c] - f[4] * k, Y[c] - s.height[c] * RISE + 80 - f[5] * k, f[2] * k, f[3] * k);
    }
  }

  houses(s, now) {
    for (const h of s.houses) {
      const x = X[h.c], y0 = Y[h.c], at = y0 - s.height[h.c] * RISE;
      this.put(`ground/${h.kind}`, x, at, .25 + .75 * (h.st === 'dig' ? h.dug / h.dig : 1));
      if (h.st === 'dig') for (const d of [-1, 1]) this.add('peg', x + d * 58, at + 14, y0 + 14);
      else {
        const stage = h.st === 'ready' ? 3 : Math.min(2, Math.floor(h.built / S.HOUSES[h.kind].cost * 3));
        this.add(`house/${h.kind}/${stage}`, x, at, y0 + ROW * (h.kind === 'sawmill' ? -.5 : .45));   // the sawyer works in front of the mill
        if (h.st === 'ready') this.living(s, h, x, at, y0, now);
      }
      for (const p of h.piles) if (p.n) this.add(`pile/${p.k === S.LOG ? 'log' : 'board'}/${p.n}`, X[p.c], Y[p.c] - s.height[p.c] * RISE, Y[p.c]);
    }
  }
  living(s, h, x, at, y0, now) {
    const p = this.art.places[h.kind];
    if (p?.flag) this.add(`flag/${Math.floor(now * .8 + h.id * 3) % 8}`, x + p.flag[0], at + p.flag[1], y0 + ROW * (p.flag[2] ?? .5));
    if (h.kind === 'sawmill') {
      const w = h.worker && S.personOf(s, h.worker), saws = w?.st === 'saw';
      if (h.bench) this.add(`bench/${h.bench}`, x + p.bench[0], at + p.bench[1], y0 - 1);
      if (saws && Math.random() < .3) this.bit('dust', x + p.bench[0], at + p.bench[1] - 14, 0);
    }
    if (p?.smoke && h.worker && !this.calm && this.smokes(h, now)) this.bit('smoke', x + p.smoke[0], at + p.smoke[1], 0);
  }
  smokes(h, now) { const k = Math.floor(now / 7 + h.id * .37), was = this.strokes.get(-h.id); this.strokes.set(-h.id, k); return was !== undefined && was !== k; }

  trees(s, now) {
    for (const t of s.stumps) this.put('stump', X[t.c], Y[t.c] - s.height[t.c] * RISE, Math.min(1, t.left / 60));
    for (const t of s.trees) {
      const x = X[t.c], y = Y[t.c], at = y - s.height[t.c] * RISE;
      if (x < this.box[0] || x > this.box[2] || at < this.box[1] || at > this.box[3]) continue;
      const one = Math.imul(t.c + 7, 2654435761) >>> 8, size = .84 + one % 97 / 97 * .28, lean = (one % 31 / 31 - .5) * .1;   // no two are alike
      if (t.stage < S.GROWN) { this.put('shade/0', x, at, .5 + t.stage * .1, 0, false, .5 + t.stage * .35); this.add(`tree/${t.kind}/${t.stage}`, x, at, y, 1, lean, false, size); continue; }
      const p = t.by ? S.personOf(s, t.by) : null;
      if (t.fall && p) {
        const right = p.dir === S.E || p.dir === S.NE || p.dir === S.SE;
        if (p.st === 'fall') {
          const u = clamp(1 - (p.left - (now - s.tick)) / 14, 0, 1), turn = lean + (u * u * 1.45 - lean * u) * (right ? 1 : -1);
          this.put(`shade/${t.kind + 1}`, x, at, 1 - u, 0, false, size);
          this.add(`tree/${t.kind}/4`, x, at, y, 1, turn, false, size);
          if (u > .9 && !t.dust) { t.dust = 1; for (let i = 0; i < 9; i++) this.bit('leaf', x + (right ? 1 : -1) * (20 + i * 7), at - 6, t.kind); }
        } else { this.add('lying', x, at, y, 1, 0, !right); this.add(`crown/${t.kind}`, x, at, y - 1, clamp(p.left / 22, 0, 1), 0, !right); }
        continue;
      }
      this.put(`shade/${t.kind + 1}`, x, at, 1, 0, false, size);
      // the wind goes over the wood; a tree that is hit shakes
      const hit = p?.st === 'chop' && this.strokes.get(p.id + .5) > now - 2 ? Math.sin(now * 9) * .012 : 0;
      this.add(`tree/${t.kind}/4`, x, at, y, 1, lean + (this.calm ? 0 : Math.sin(now * .09 + x * .013 + y * .02) * .008 + hit), false, size);
    }
  }

  people(s, part, running) {
    for (const p of s.people) {
      if (p.st === 'in' || p.st === 'enter') {
        const total = 6, gone = this.since(p.id + .25);
        if (gone >= total) continue;
        const [x, y, at] = [X[p.at], Y[p.at], Y[p.at] - s.height[p.at] * RISE];
        this.add(this.frame(p, 'walk', S.NW, Math.floor(gone) % 8), x - gone * 1.2, at - gone * 1.6, y - 1, 1 - gone / total);
        continue;
      }
      this.strokes.delete(p.id + .25);
      const u = running ? part : 0;
      let x = X[p.at], y = Y[p.at], h = s.height[p.at], f = 0, walks = false;
      if (p.to >= 0) {
        const t = Math.min(1, (p.t + u) / p.T), dx = X[p.to] - x, dy = Y[p.to] - y;
        x += dx * t; y += dy * t; h += (s.height[p.to] - h) * t;
        if (p.swap) { const b = Math.sin(t * Math.PI) * 6; x -= dy / 30 * b; y += dx / 30 * b * .6; }   // they pass each other on the right
        f = Math.floor(t * 8 + (p.id * 3)) % 8; walks = true;
      }
      const at = y - h * RISE;
      const come = p.role === 'new' ? Math.min(1, (this.since(p.id + .125) + 1) / 8) : 1;     // he steps out of the storage
      this.put('shade/9', x, at, .8 * come);
      const [move, dir, frame] = this.doing(s, p, u, f, walks);
      this.add(this.frame(p, move, dir, frame), x, at, y + .5, come);
    }
  }
  since(k) { if (!this.strokes.has(k)) this.strokes.set(k, this.now); return this.now - this.strokes.get(k); }
  frame(p, move, dir, i) {
    const { frames } = this.art, role = p.role === 'new' ? 'carrier' : p.role;
    for (const n of [`${role}/${move}/${dir}/${i}`, `${role}/${move}/${dir}/0`, `${role}/walk/${dir}/${i}`]) if (frames[n]) return n;
    return `carrier/walk/${dir}/${i}`;
  }
  /** Which movement, heading and picture somebody shows. */
  doing(s, p, u, f, walks) {
    const load = p.carry === S.LOG ? 'log' : p.carry === S.BOARD ? 'board' : p.role === 'forester' && p.st === 'out' ? 'out' : 'walk';
    if (walks) return [load, p.dir, f];
    const side = p.dir === S.E || p.dir === S.NE || p.dir === S.SE ? S.E : S.Wt;
    const beat = (move, long, bits) => {         // a movement of `long` ticks; the stroke is at frame 5
      const t = ((s.tick + u + p.id * 3) % long) / long * 8, i = Math.floor(t);
      const was = this.strokes.get(p.id); this.strokes.set(p.id, i);
      if (i === 5 && was !== 5) {
        this.strokes.set(p.id + .5, this.now);
        const x = X[p.at] + (side === S.E ? 1 : -1) * 21, y = Y[p.at] - s.height[p.at] * RISE;
        if (bits) for (let n = 0; n < 4; n++) this.bit(bits, x, y - 12, side === S.E ? -1 : 1);
      }
      return [move, side, i];
    };
    switch (p.st) {
      case 'chop': return beat('chop', 9, 'chip');
      case 'trim': return beat('chop', 7, 'chip');
      case 'spade': case 'dig': return beat('dig', 11, 'earth');
      case 'hammer': return beat('hammer', 6);
      case 'pat': return ['pat', side, Math.floor(this.now * .7) % 8];
      case 'saw': return beat('saw', 8);
      case 'take': case 'lay': case 'lift': return p.role === 'sawyer' ? [load, side, 'stand'] : ['bend', p.dir, 0];
    }
    return [load, load === 'log' && p.role === 'sawyer' ? side : p.dir, 'stand'];
  }

  // ---- small things --------------------------------------------------------------------------------------------------
  bit(kind, x, y, k) {
    if (this.bits.length > 160 || (this.calm && kind !== 'chip')) return;
    const r = Math.random, b = { kind, x, y, k, z: 0, age: 0 };
    if (kind === 'chip') Object.assign(b, { vx: k * (15 + r() * 40), vy: r() * 14 - 4, vz: 40 + r() * 50, long: .7 });
    else if (kind === 'earth') Object.assign(b, { vx: k * (r() * 30 - 5), vy: r() * 10, vz: 25 + r() * 40, long: .6 });
    else if (kind === 'leaf') Object.assign(b, { vx: r() * 50 - 25, vy: r() * 20 - 10, vz: 30 + r() * 40, long: 1.4 });
    else if (kind === 'dust') Object.assign(b, { vx: r() * 16 - 8, vy: 4 + r() * 6, vz: 4, long: .8 });
    else Object.assign(b, { vx: 5 + r() * 4, vy: 0, vz: 17 + r() * 5, long: 4.5 });
    this.bits.push(b);
  }
  dust(dt, running) {
    const { g, z, ox, oy } = this;
    g.setTransform(z, 0, 0, z, ox, oy);
    for (let i = this.bits.length; i--;) {
      const b = this.bits[i];
      if (running) {
        b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.kind === 'chip' || b.kind === 'earth') { b.vz -= 260 * dt; if (b.z < -10) { b.vx = b.vy = b.vz = 0; } } else if (b.kind === 'leaf' || b.kind === 'dust') b.vz -= 60 * dt;
      }
      if (b.age > b.long) { this.bits[i] = this.bits[this.bits.length - 1]; this.bits.pop(); continue; }
      const t = b.age / b.long;
      if (b.kind === 'smoke') { this.put('puff', b.x, b.y - b.z, .5 * Math.min(1, t * 5) * (1 - t)); g.setTransform(z, 0, 0, z, ox, oy); continue; }
      g.globalAlpha = 1 - t * t;
      g.fillStyle = b.kind === 'chip' ? '#f0d09a' : b.kind === 'earth' ? '#6b4a2b' : b.kind === 'dust' ? '#e8c88c' : ['#3f6b35', '#5f8a34', '#8fa53a', '#7ba048'][b.k];
      const q = b.kind === 'leaf' ? 2.6 : b.kind === 'dust' ? 1.1 : 1.9;
      g.fillRect(b.x - q / 2, b.y - b.z - q / 2, q, q);
    }
    g.globalAlpha = 1;
  }
  /** Now and then a few birds. */
  sky(dt) {
    const t = performance.now() / 1000;
    if (this.birds.length === 0 && Math.random() < dt / 14) {
      const left = Math.random() < .5, y = 100 + Math.random() * (HIGH - 300);
      for (let i = 0; i < 3 + Math.random() * 3; i++) this.birds.push({ x: (left ? -60 : WIDE + 60) - (left ? 1 : -1) * i * 17, y: y + (i % 2 ? i : -i) * 9, v: (left ? 1 : -1) * 78, f: Math.random() * 6 });
    }
    const { g, z, ox, oy } = this;
    g.setTransform(z, 0, 0, z, ox, oy); g.lineCap = 'round';
    for (const b of this.birds) {
      b.x += b.v * dt; b.y += Math.sin(t + b.f) * 4 * dt;
      const wing = Math.sin(t * 11 + b.f) * (Math.sin(t * .9 + b.f) > -.3 ? 3.6 : .8);
      for (const [dy, c, a] of [[70, '#1c2a18', .16], [0, '#31323a', .9]]) {
        g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 1.7;
        g.beginPath(); g.moveTo(b.x - 5.5, b.y + dy - wing); g.quadraticCurveTo(b.x - 2, b.y + dy - 1.5, b.x, b.y + dy); g.quadraticCurveTo(b.x + 2, b.y + dy - 1.5, b.x + 5.5, b.y + dy - wing); g.stroke();
      }
    }
    g.globalAlpha = 1;
    this.birds = this.birds.filter(b => b.x > -160 && b.x < WIDE + 160);
  }
  water() {
    if (this.calm) return;
    const { g, z, ox, oy } = this, t = performance.now() / 1000;
    g.setTransform(z, 0, 0, z, ox, oy); g.strokeStyle = '#eaf6f4'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const c = this.ripples()[i * 11 % this.ripples().length], u = (t * .28 + i * .37) % 1;
      g.globalAlpha = .3 * Math.sin(u * Math.PI);
      const x = X[c] + Math.sin(i * 5 + Math.floor(t * .28 + i * .37) * 3) * 12, y = Y[c] - LAND.water * RISE;
      g.beginPath(); g.moveTo(x - 9 * u - 3, y); g.quadraticCurveTo(x, y - 2.4, x + 9 * u + 3, y); g.stroke();
    }
    g.globalAlpha = 1;
  }
  ripples() {
    return this.wet ||= Array.from({ length: S.N }, (_, c) => c).filter(c => LAND.closed[c] === 1 && S.around(c).every(n => LAND.closed[n] === 1));
  }

  // ---- what the player needs to see ----------------------------------------------------------------------------------
  /** Where the chosen house fits. */
  fits(s) {
    if (!this.spots || this.spots.kind !== this.choice || s.tick - this.spotsAt > 15 || s.tick < this.spotsAt) {
      this.spots = { kind: this.choice, at: Array.from({ length: S.N }, (_, c) => S.fits(s, this.choice, c)) }; this.spotsAt = s.tick;
    }
    const { g, z, ox, oy } = this;
    g.setTransform(z, 0, 0, z, ox, oy);
    for (let c = 0; c < S.N; c++) {
      if (this.spots.at[c]) g.drawImage(this.mark, X[c] - 8, Y[c] - s.height[c] * RISE - 6, 16, 12);
    }
    const c = this.cursor;
    if (c >= 0) {
      const q = this.spots.at[c], y = Y[c] - s.height[c] * RISE;
      if (q) { this.put(`ground/${this.choice}`, X[c], y, .5); this.add(`house/${this.choice}/3`, X[c], y, Y[c] + ROW * .45, .72); }
      g.setTransform(z, 0, 0, z, ox, oy);
      g.strokeStyle = q ? '#fffbe8' : '#d8402c'; g.lineWidth = 2; g.beginPath(); g.ellipse(X[c], y, 13, 9, 0, 0, TAU); g.stroke();
    }
  }
  /** The nearest point where the chosen house fits, or -1. */
  nearest(s, c, far = 2) {
    let best = -1;
    for (let q = 0; q < S.N; q++) if (S.dist(c, q) <= far && S.fits(s, this.choice, q)) { best = q; far = S.dist(c, q) - 1; }
    return best;
  }
  /** A sign over a woodcutter's who finds no tree. */
  signs(s) {
    const { g, z, ox, oy } = this;
    for (const h of s.houses) if (h.why === 'trees') {
      g.setTransform(z, 0, 0, z, ox + X[h.c] * z, oy + (Y[h.c] - s.height[h.c] * RISE - this.art.frames['house/woodcutter/3'][5] / this.art.scale - 6) * z);
      g.fillStyle = '#f3e3c0'; g.strokeStyle = '#4a3218'; g.lineWidth = 1.6; g.lineCap = 'round';
      g.beginPath(); g.roundRect(-12, -24, 24, 22, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-4, -2); g.lineTo(4, -2); g.lineTo(0, 4); g.closePath(); g.fill();
      g.fillStyle = '#4a3218'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -20); g.lineTo(5.5, -10); g.lineTo(-5.5, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -6.5); g.stroke();
      g.strokeStyle = '#c03a22'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-8, -20); g.lineTo(8, -6); g.stroke();
    }
  }
}
