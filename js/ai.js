// Bots: Ziele wählen, laufen, zielen, zur richtigen Zeit verwandeln.
F.Bot = class {
  constructor(g, e) { this.g = g; this.e = e; this.brave = Math.random(); this.reset(); }
  reset() { this.path = null; this.pi = 0; this.tgt = null; this.next = Math.random() * .3; this.repath = 0; this.seenT = 0; this.goal = null; this.stuck = 0; this.last = null; this.strafe = 1; this.stT = 0; this.err = { x: 0, y: 0, t: 0 }; this.memory = null; this.want = Math.random() * 6; }
  // Ungefährer Ort: Bots kennen nie die genaue Stelle eines Gegners, den sie nicht sehen
  rough(p, r) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, H = F.HALF - 1.5, n = this.g.world.nav.near(F.clamp(p.x + Math.cos(a) * q, -H, H), p.y, F.clamp(p.z + Math.sin(a) * q, -H, H)); return { x: n.x, y: n.y, z: n.z, t: this.g.t }; }
  // Schüsse und Gebrüll in der Nähe hört man, aber nur grob
  listen() { const g = this.g, e = this.e; if (this.tgt || (this.memory && g.t - this.memory.t < 4)) return; for (const x of g.ents) { if (!x.alive || !g.foes(e, x)) continue; const d = x.pos.distanceTo(e.pos), loud = x.roar > 0 ? 24 : !x.beast && x.kick > .2 && x.slot < 2 ? 20 : 0; if (d < loud && Math.random() < .25) { this.memory = this.rough(x.pos, 2 + d * .35); this.goal = null; this.repath = 0; this.look = g.t + 1; return; } } }
  alert(by) { if (!this.tgt && by.alive) { this.memory = this.rough(by.pos, 1 + by.pos.distanceTo(this.e.pos) * .2); this.goal = null; this.repath = 0; this.look = this.g.t + 1; } }
  scan() {
    const g = this.g, e = this.e, o = g.eye(e); let best = null, bs = 1e9; for (const x of g.ents) { if (!x.alive || !g.foes(e, x)) continue; const dx = x.pos.x - e.pos.x, dz = x.pos.z - e.pos.z, d = Math.hypot(dx, dz, x.pos.y - e.pos.y); if (x.cloak > 0 && d > 6) continue; const a = Math.abs(F.angDiff(Math.atan2(-dx, -dz), e.yaw)); if (a > 1.15 && d > (x === this.tgt ? 14 : (x.speed || 0) > 3 ? 5 : 2.5)) continue; if (x !== this.tgt && d > 9 && !(x.kick > .2) && Math.random() > F.clamp(1 - d / 30, .05, 1) * ((x.speed || 0) > 2 ? .8 : .25)) continue; const crowd = x === this.tgt || d < 6 ? 0 : g.ents.reduce((n, y) => n + (y !== e && y.alive && y.ai && y.team === e.team && y.ai.tgt === x), 0); if (crowd >= F.CROWD) continue; const s = d * (1 + crowd * .5) * (x === this.tgt ? .7 : 1) * (x.beast && d < 14 ? .7 : 1); if (s < bs && g.world.sees(o, { x: x.pos.x, y: x.pos.y + 1.3, z: x.pos.z }) && !(d > 2.5 && g.smoky(o, { x: x.pos.x, y: x.pos.y + 1.3, z: x.pos.z }))) { bs = s; best = x; } }
    if (best !== this.tgt) { if (best) this.seenT = g.t; else if (this.tgt && this.tgt.alive) this.memory = { x: this.tgt.pos.x, y: this.tgt.pos.y, z: this.tgt.pos.z, t: g.t }; this.tgt = best; this.repath = 0; }
  }
  chooseGoal() {
    const g = this.g, e = this.e, N = g.world.nav; if (g.ice || g.storm) { const dn = g.ents.filter(x => x.down && x.team === e.team).sort((a, b) => a.pos.distanceTo(e.pos) - b.pos.distanceTo(e.pos))[0]; if (dn) return { x: dn.pos.x, y: dn.pos.y, z: dn.pos.z }; } if (this.memory && g.t - this.memory.t < 5 && (e.beast || this.brave > .35)) return this.memory;
    if (g.zones.length) { const o = g.zones.map(z => ({ z, s: Math.hypot(z.x - e.pos.x, z.z - e.pos.z) * .6 + (z.own === e.team ? 28 : 0) + z.n[e.team] * 7 + Math.random() * 14 })).sort((a, b) => a.s - b.s)[0].z; const a = Math.random() * 6.3, r = Math.random() * 2.8; return { x: o.x + Math.cos(a) * r, y: o.y, z: o.z + Math.sin(a) * r, zone: o }; }
    const f = g.ents.filter(x => x.alive && g.foes(e, x)); if (f.length && Math.random() < (e.boss || g.storm ? 1 : e.beast ? .5 : .2)) return this.rough(f[Math.random() * f.length | 0].pos, e.boss || g.storm ? 5 : 15); // nur eine grobe Fährte
    const n = (e.beast ? N.nodes : N.main)[Math.random() * (e.beast ? N.nodes : N.main).length | 0]; return { x: n.x, y: n.y, z: n.z };
  }
  think(dt) {
    const g = this.g, e = this.e, I = e.input = { f: 0, s: 0 }, L = F.LEVELS[g.o.level]; this.next -= dt; this.repath -= dt; if (this.next <= 0) { this.next = F.rand(.12, .22); this.scan(); this.listen(); } if (this.tgt && !this.tgt.alive) this.tgt = null;
    I.use = (g.ice || g.storm) && g.ents.some(x => x.down && x.team === e.team && x.pos.distanceTo(e.pos) < 2); if (I.use && !this.helped) { this.path = null; } this.helped = I.use; const T = this.tgt, d = T ? T.pos.distanceTo(e.pos) : 99;
    if (e.beast && !e.boss && !(e.roarCd > 0) && e.hp < g.maxHp(e) * .55 && (!T || d > 6) && Math.random() < 2 * dt) I.roar = true;
    // Verwandlung: Nahkampf suchen, in Bedrängnis fliehen oder flanken
    if (!g.noMorph() && !e.morph) { if (!e.beast && e.pulse >= F.PULSE_NEED + 5) { this.want -= dt * (T ? (d < 13 ? 3 : 1) : .35); if (this.want <= 0 || (T && e.hp < 40 && d < 16)) { I.morph = true; this.want = F.rand(3, 14); } } else if (e.beast && !T && e.pulse < 18 && this.brave > .5) I.morph = true; }
    // Laufziel
    let to = null; const melee = e.beast && T;
    if (this.repath <= 0 || !this.path) { const gl = melee ? T.pos : (this.goal && !this.reached ? this.goal : this.goal = this.chooseGoal()); this.reached = false; this.repath = melee ? F.rand(.35, .6) : F.rand(2.2, 3.6); this.path = g.world.nav.path(e.pos, gl, e.beast); this.pi = 1; if (!this.path) this.goal = null; }
    if (this.path) {
      const P = this.path; while (this.pi < P.length) { const p = P[this.pi], q = Math.hypot(p.x - e.pos.x, p.z - e.pos.z); if (q < (P[this.pi + 1] && P[this.pi + 1].k ? .28 : .5) && Math.abs(p.y - e.pos.y) < .7) this.pi++; else break; }
      if (this.pi >= P.length) { if (!melee) { const z = this.goal && this.goal.zone; if (!(z && (z.own !== e.team || Math.random() < .995))) { this.reached = true; this.path = null; } else if (this.repath < .2) { this.goal = null; } } }
      else { let i = this.pi; if (!P[i].k && e.ground) for (let j = Math.min(P.length - 1, i + 7); j > i; j--) { let ok = true; for (let q = i; q <= j; q++) if (P[q].k || Math.abs(P[q].y - e.pos.y) > .1) { ok = false; break; } if (ok && g.world.nav.straight(e.pos, P[j])) { i = this.pi = j; break; } } to = P[i]; if (to.k === 2 || (to.k === 1 && Math.hypot(to.x - e.pos.x, to.z - e.pos.z) < 1.25)) I.jump = true; if (to.y < e.pos.y - .6) I.jump = false; }
    }
    if (melee && Math.abs(T.pos.y - e.pos.y) < .5 && d < 9 && g.world.nav.straight(e.pos, T.pos)) to = d > 1.3 ? T.pos : null;
    let mx = 0, mz = 0; if (to) { mx = to.x - e.pos.x; mz = to.z - e.pos.z; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; }
    // Mensch im Feuergefecht: seitlich ausweichen, Abstand zu Wölfen halten
    if (T && !e.beast) { this.stT -= dt; if (this.stT <= 0) { this.stT = F.rand(.5, 1.3); this.strafe = Math.random() < .5 ? -1 : 1; } const vx = (T.pos.x - e.pos.x) / Math.max(d, .01), vz = (T.pos.z - e.pos.z) / Math.max(d, .01), back = T.beast ? (d < 13 ? -1 : 0) : d < 6 ? -.6 : F.WEAPONS[e.prim].far < 26 && d > F.WEAPONS[e.prim].near ? .8 : 0, hold = this.goal && this.goal.zone && to; const k = hold && !T.beast ? .75 : .1; mx = mx * k + vx * back - vz * this.strafe * .8; mz = mz * k + vz * back + vx * this.strafe * .8; const nx = e.pos.x + mx * .9, nz = e.pos.z + mz * .9; if (g.world.hit(nx, e.pos.y + .6, nz, .4, 1)) this.strafe *= -1; if (to && to.k) I.jump = I.jump && false; }
    // Zielen. L.near: Wölfe aus der Nähe machen hektisch, sonst träfe fast alles
    let yaw = e.yaw, pitch = 0; if (T) {
      this.err.t -= dt; const hold = g.t - this.seenT; if (this.err.t <= 0) { this.err.t = F.rand(.2, .5); const s = L.aim * (T.cloak > 0 ? 3 : 1) * (1 + Math.min(T.beast ? 1.6 : 1, T.speed / (T.beast ? 6 : 9))) * Math.max(.45, 1.5 - hold * .5) * .028 + (T.beast && !e.beast ? L.near * F.clamp((13 - d) / 8, 0, 1) : 0); this.err.x = F.rand(-s, s); this.err.y = F.rand(-s, s) * .6; }
      const o = g.eye(e), ty = T.pos.y + (T.beast ? .85 : e.beast ? 1.2 : 1.15) - o.y, dx = T.pos.x - o.x, dz = T.pos.z - o.z; yaw = Math.atan2(-dx, -dz) + this.err.x; pitch = Math.atan2(ty, Math.hypot(dx, dz)) + this.err.y;
    } else if (this.look > g.t && this.memory) yaw = Math.atan2(-(this.memory.x - e.pos.x), -(this.memory.z - e.pos.z)); else if (to) yaw = Math.atan2(-mx, -mz);
    const ya = F.angDiff(yaw, e.yaw), ts = (e.beast ? 11 : 7.5) * dt; e.yaw += F.clamp(ya * Math.min(1, 12 * dt), -ts, ts); e.pitch += F.clamp(pitch - e.pitch, -4 * dt, 4 * dt);
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw); if (I.use && !e.beast && d > 7) mx = mz = 0; I.f = -mx * s - mz * c; I.s = mx * c - mz * s; I.sprint = !T;
    if (T && !e.morph && g.t - this.seenT > L.react + Math.min(.5, d * .012)) {
      if (e.beast) { const K = F.BEASTS[e.kind], al = Math.abs(ya) < .5; I.fire = d < K.range + .5 && al; if (e.boss) I.skill = d < 16 && al; else if (!e.cd) { if (e.kind === 'feuer') I.skill = d > 4 && d < 10 && al && Math.random() < 3 * dt; if (e.kind === 'stein') I.skill = d < 4.2 && Math.random() < 3 * dt; if (e.kind === 'eis' || e.kind === 'sturm') I.skill = d < 11 && Math.abs(ya) < .15 && Math.random() < 2 * dt; if (e.kind === 'gift') I.skill = d < 6 && Math.random() < 2 * dt; if (e.kind === 'eisen') I.skill = d > 4 && d < 20 && g.t - e.lastHit < .5; if (e.kind === 'asche') I.skill = d < 4 && e.hp > 260 && Math.random() < 1.5 * dt; if (e.kind === 'mond') I.skill = d < 14 && d > 3 && Math.abs(ya) < .15 && Math.random() < 2 * dt; if (e.kind === 'geist') I.skill = d < 18 && d > 5 && Math.random() < 2 * dt; } }
      else { const w = g.weapon(e); I.alt = d > 18; const near = Math.abs(ya) < .09 + .6 / Math.max(d, .01); if (near && d < (w.flame ? w.far : w.far + 12)) { I.fire = w.auto || Math.random() < 9 * dt; if (w.auto && !w.flame && d > 22 && Math.sin(g.t * 5 + e.id) > .45) I.fire = false; } if (e.reload > 0 && d < 22 && e.slot === 0 && e.reload > .8 && e.ammo[e.sec] > 0) I.swap = 1; if (e.nades && d > 9 && d < 22 && Math.random() < .07 * dt) I.nade = true; }
    } else if (!T && !e.beast) { if (e.slot) I.swap = 0; else if (e.ammo[e.prim] < F.WEAPONS[e.prim].mag * .5) I.reload = true; }
    // Festgelaufen?
    this.stuck += dt; if (this.stuck > .9) { if (this.last && to && !T && Math.hypot(e.pos.x - this.last.x, e.pos.z - this.last.z, e.pos.y - this.last.y) < .35) { this.path = null; this.repath = 0; if (Math.random() < .5) this.goal = null; I.jump = true; this.jam = (this.jam || 0) + 1; } this.last = { x: e.pos.x, y: e.pos.y, z: e.pos.z }; this.stuck = 0; }
  }
};
