// Wegfindung: 1-m-Raster mit mehreren Ebenen. Kanten: gehen, springen, fallen, klettern (nur Wölfe).
F.Nav = class {
  constructor(W) {
    this.W = W; const H = F.HALF, N = this.N = H * 2; this.nodes = []; this.cells = Array.from({ length: N * N }, () => []);
    for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) {
      const x = i - H + .5, z = k - H + .5, ys = new Set([0]);
      for (const b of W.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) ys.add(b.y1);
      for (const y of ys) if (!W.hit(x, y + .03, z, .38, 1.85)) { const n = { id: this.nodes.length, x, y, z, i, k, e: [] }; this.nodes.push(n); this.cells[k * N + i].push(n); }
    }
    for (const n of this.nodes) for (let dk = -1; dk < 2; dk++) for (let di = -1; di < 2; di++) {
      const i = n.i + di, k = n.k + dk; if ((!di && !dk) || i < 0 || k < 0 || i >= N || k >= N) continue;
      for (const m of this.cells[k * N + i]) {
        const dh = m.y - n.y, diag = di && dk;
        if (Math.abs(dh) <= .56) { if (!diag) n.e.push([m.id, 1, 0]); else if (Math.abs(dh) < .05 && this.at(i, n.k, n.y) && this.at(n.i, k, n.y)) n.e.push([m.id, 1.42, 0]); continue; }
        if (diag || Math.abs(dh) > 9) continue;
        const lo = dh > 0 ? n : m, hi = dh > 0 ? m : n; if (W.hit(lo.x, lo.y + .03, lo.z, .38, hi.y - lo.y + 1.85)) continue;
        if (dh < 0) n.e.push([m.id, 1.3 - dh * .1, 0]); else if (dh <= 1.12) n.e.push([m.id, 2.2, 1]); else n.e.push([m.id, 2 + dh * 1.1, 2]);
      }
    }
    const L = this.nodes.length; this.g = new Float32Array(L); this.f = new Float32Array(L); this.from = new Int32Array(L); this.kind = new Uint8Array(L); this.seen = new Int32Array(L); this.done = new Int32Array(L); this.stamp = 0;
    // Hauptfläche: was vom Spawn aus zu Fuß erreichbar ist
    const q = [this.near(0, 0, 28).id], ok = new Uint8Array(L); ok[q[0]] = 1; while (q.length) for (const [m, , t] of this.nodes[q.pop()].e) if (t < 2 && !ok[m]) { ok[m] = 1; q.push(m); } this.main = this.nodes.filter(n => ok[n.id]);
  }
  at(i, k, y) { return this.cells[k * this.N + i].find(n => Math.abs(n.y - y) < .05); }
  near(x, y, z) {
    const H = F.HALF, N = this.N, ci = F.clamp(Math.floor(x + H), 0, N - 1), ck = F.clamp(Math.floor(z + H), 0, N - 1); let best = null, bd = 1e9;
    for (let r = 0; r < 5 && !best; r++) for (let k = Math.max(0, ck - r); k <= Math.min(N - 1, ck + r); k++) for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) for (const n of this.cells[k * N + i]) { const d = (n.x - x) ** 2 + (n.z - z) ** 2 + (n.y - y) ** 2 * 3 + (n.y > y + .7 ? 30 : 0); if (d < bd) { bd = d; best = n; } }
    return best || this.nodes[0];
  }
  path(a, b, beast) {
    const s = this.near(a.x, a.y, a.z), t = this.near(b.x, b.y, b.z), S = ++this.stamp, { g, f, from, seen, done, kind, nodes } = this, heap = [s.id];
    const h = n => Math.hypot(n.x - t.x, n.z - t.z) + Math.abs(n.y - t.y) * .5; g[s.id] = 0; f[s.id] = h(s); from[s.id] = -1; seen[s.id] = S; let last = -1;
    while (heap.length) {
      const c = heap[0], e = heap.pop(); if (heap.length) { let i = 0; heap[0] = e; for (;;) { let l = i * 2 + 1; if (l >= heap.length) break; if (l + 1 < heap.length && f[heap[l + 1]] < f[heap[l]]) l++; if (f[heap[l]] >= f[heap[i]]) break; [heap[i], heap[l]] = [heap[l], heap[i]]; i = l; } }
      if (done[c] === S) continue; done[c] = S; if (c === t.id) { last = c; break; }
      for (const [m, w, k] of nodes[c].e) { if (k === 2 && !beast) continue; const ng = g[c] + w; if (seen[m] === S && ng >= g[m]) continue; seen[m] = S; g[m] = ng; f[m] = ng + h(nodes[m]); from[m] = c; kind[m] = k; heap.push(m); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } }
    }
    if (last < 0) return null; const out = []; for (let c = last; c >= 0; c = from[c]) out.push({ x: nodes[c].x, y: nodes[c].y, z: nodes[c].z, k: from[c] < 0 ? 0 : kind[c] }); return out.reverse();
  }
  straight(a, b) { // freie, ebene Luftlinie?
    if (Math.abs(a.y - b.y) > .1) return false; const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .4), H = F.HALF;
    for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (this.W.hit(x, b.y + .05, z, .48, 1.8)) return false; const q = this.cells[F.clamp(Math.floor(z + H), 0, this.N - 1) * this.N + F.clamp(Math.floor(x + H), 0, this.N - 1)]; if (!q.some(m => Math.abs(m.y - b.y) < .1)) return false; }
    return true;
  }
};
