// Spielregeln, Bewegung, Kampf. Läuft auch ohne Bildausgabe (für Tests).
(() => {
  const V = THREE.Vector3, tmp = new V(), HB = F.HALF - .5;
  F.Game = class {
    constructor(o) { // {map, mode, level, size, player, weapon, beast}
      this.o = o; this.mode = F.MODES[o.mode]; this.modeId = o.mode; this.scene = new THREE.Scene(); this.world = new F.World(o.map); this.scene.add(this.world.group);
      this.scene.fog = new THREE.FogExp2(this.world.def.fog, this.world.def.fogD); this.fx = new F.FX(this.scene, this.world.def.ground === 'schnee'); this.t = 0; this.time = this.mode.time; this.score = [0, 0]; this.ents = []; this.nades = []; this.areas = []; this.spikes = []; this.over = null; this.feed = []; this.events = []; this.first = false;
      this.pact = o.mode === 'blutpakt'; this.hunt = this.pact || o.mode === 'treibjagd'; this.ice = o.mode === 'eisgrab'; this.storm = o.mode === 'rudelsturm'; this.wave = 0; this.pause = 0; this.wins = [0, 0]; this.round = 1; if (this.storm) this.time = 0;
      this.zones = o.mode === 'stellung' ? this.world.def.zones.map(([x, z], i) => this.mkZone(x, z, 'ABCDE'[i])) : [];
      const names = [...F.BOTNAMES].sort(() => Math.random() - .5), n = this.hunt ? 8 : this.storm ? 7 : o.size || 6;
      for (let i = 0; i < n * 2; i++) { const pl = i === 0 && o.player !== false; const e = this.add(pl ? 'Du' : names[i % names.length] + (i >= names.length ? ' II' : ''), this.storm ? (i < 4 ? 0 : 1) : i % 2, !pl); if (this.storm && e.team) e.name = 'Wolf'; }
      this.me = this.ents.find(e => !e.bot) || null;
      this.calm = this.hunt ? 10 : 0; if (this.hunt) for (const e of this.ents) e.team = 0;
      for (const e of this.ents) { e.ai = e.bot ? new F.Bot(this, e) : null; if (this.storm && e.team) { e.respawn = 1e9; continue; } this.spawn(e); }
    }
    mkZone(x, z, id) {
      const y = Math.max(0, ...this.world.boxes.filter(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 < 2).map(b => b.y1)), T = THREE;
      const ring = new T.Mesh(new T.RingGeometry(3.7, 3.95, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .06, z);
      const beam = new T.Mesh(new T.CylinderGeometry(3.95, 3.95, 2.2, 40, 1, true), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .07, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); beam.position.set(x, y + 1.1, z); this.scene.add(ring, beam);
      return { id, x, y, z, own: -1, p: 0, ring, beam, n: [0, 0] };
    }
    add(name, team, bot) {
      const o = this.o, W = F.PRIMARY, B = Object.keys(F.BEASTS), r = a => a[Math.random() * a.length | 0];
      const e = { id: this.ents.length, name, team, bot, pos: new V(), vel: new V(), yaw: 0, pitch: 0, hp: 100, alive: false, beast: false, kind: bot ? r(B) : o.beast, prim: bot ? r(W.filter(i => !['werfer', 'minigun'].includes(i))) : o.weapon, sec: bot ? r(F.SECOND) : o.second || 'spatz', nade: bot ? r(['splitter', 'splitter', 'rauch', 'brand']) : o.nade || 'splitter', slot: 0, ammo: {}, pulse: 40, kills: 0, deaths: 0, pts: 0, caps: 0, respawn: 0, model: null, input: { f: 0, s: 0 }, speed: 0, burn: 0, venom: 0, slow: 0, root: 0, phase: 0, atk: 0, side: 0, camY: 0, kick: 0, bloom: 0 };
      this.ents.push(e); return e;
    }
    maxHp(e) { return e.boss ? 2600 + this.wave * 120 : e.beast ? F.BEASTS[e.kind].hp * (this.hunt ? F.TUNE.hp : this.storm ? F.TUNE.wave + this.wave * .04 : 1) : 100; }
    noMorph() { return this.hunt || this.storm; }
    say(type, d) { this.events.push({ type, ...d }); }
    weapon(e) { return F.WEAPONS[this.wid(e)]; }
    wid(e) { return e.slot === 2 ? 'messer' : e.slot ? e.sec : e.prim; }
    eye(e, out = new V()) { return out.set(e.pos.x, e.pos.y + (e.beast ? 1.38 * F.BEASTS[e.kind].scale : 1.62), e.pos.z); }
    dir(yaw, pitch, out = new V()) { const c = Math.cos(pitch); return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); }
    foes(a, b) { return a !== b && a.team !== b.team; }

    spawn(e) {
      const foe = this.ents.filter(x => x.alive && this.foes(x, e)); let best = null, bs = -1e9;
      const side = e.team ? -1 : 1;
      for (let i = 0; i < 24; i++) {
        let x = F.rand(-12, 12), z = side * F.rand(25, 30); if (this.hunt || (this.storm && e.team)) { const n = this.world.nav.main[Math.random() * this.world.nav.main.length | 0]; if (n.y > 0) continue; x = n.x; z = n.z; }
        if (this.world.hit(x, .03, z, .5, 2.1)) continue; let s = F.rand(0, 3), d = 40; for (const f of foe) d = Math.min(d, Math.hypot(f.pos.x - x, f.pos.z - z)); s += Math.min(d, 25); for (const f of this.ents) if (f.alive && f !== e && Math.hypot(f.pos.x - x, f.pos.z - z) < 1.5) s -= 20;
        if (s > bs) { bs = s; best = [x, z]; }
      }
      best = best || [0, side * 27]; e.pos.set(best[0], 0, best[1]); e.vel.set(0, 0, 0); e.yaw = Math.atan2(best[0], best[1]); e.pitch = 0;
      Object.assign(e, { alive: true, speed: 0, burn: 0, venom: 0, slow: 0, root: 0, hp: 100, humanHp: 100, beast: false, slot: 0, reload: 0, cool: 0, cd: 0, cloak: 0, guard: 0, fuse: 0, wrun: 0, wrt: 0, safe: 1.8, roar: 0, roarCd: 0, heal: 0, nades: 2, lastHit: -9, atk: 0, kick: 0, bloom: 0, morph: 0, camY: 0, ads: 0, fireHeld: false, swing: null });
      e.ammo = { [e.prim]: F.WEAPONS[e.prim].mag, [e.sec]: F.WEAPONS[e.sec].mag }; if (e.ai) e.ai.reset();
      e.down = false; if (e.block) { this.scene.remove(e.block); e.block = null; } if ((this.hunt || this.storm) && e.team) this.toBeast(e, true); else this.setModel(e);
    }
    setModel(e) { if (e.model) F.freeModel(e.model); e.model = e.beast ? F.beast(e.team, e.kind) : F.human(e.team, this.wid(e), e.id); if (e.boss) e.model.s.scale.setScalar(1.9); this.scene.add(e.model.root); e.r = e.beast ? (e.boss ? .6 : .45) : .35; e.h = e.beast ? (e.boss ? 1.95 : 1.45) : 1.75; }
    canMorph(e) { return e.alive && !this.noMorph() && !e.morph && (e.beast || e.pulse >= F.PULSE_NEED); }
    morph(e) { if (!this.canMorph(e)) return; e.morph = e.beast ? .3 : .45; F.audio.at(e.beast ? 'unmorph' : 'morph', e.pos, 1.1); if (!e.beast) this.fx.spark(this.eye(e, tmp), 26, F.TEAMS[e.team].color, 4, .7, 2); }
    toBeast(e, quiet) { if (this.world.hit(e.pos.x, e.pos.y + .03, e.pos.z, .45, 1.95)) this.unstick(e); e.humanHp = e.hp; e.beast = true; e.hp = this.maxHp(e); e.reload = 0; e.ads = 0; e.cool = .15; e.cd = 0; this.setModel(e); for (let i = 0; i < 5; i++) this.fx.puff(new V(e.pos.x, e.pos.y + F.rand(.2, 1.8), e.pos.z), 2.6, .8, .4, 0x7a6a72); if (!quiet && Math.random() < .5) F.audio.at('howl', e.pos, .8); this.say('morph', { e }); }
    toHuman(e) { e.beast = false; e.guard = e.fuse = e.wrun = 0; e.hp = Math.max(50, e.humanHp); e.cloak = 0; e.cool = .25; e.swing = null; this.setModel(e); for (let i = 0; i < 4; i++) this.fx.puff(new V(e.pos.x, e.pos.y + F.rand(.2, 1.6), e.pos.z), 2.2, .7, .35); this.say('morph', { e }); }
    // Wer mit seiner Körpergröße in einem Hindernis steckt, rückt an die nächste freie Stelle.
    wedged(e, x = e.pos.x, z = e.pos.z) { return this.world.hit(x, e.pos.y + .06, z, e.r - .03, e.h - .1); }
    free(e, dt) { if (!this.wedged(e)) { e.wedge = 0; return; } e.wedge = (e.wedge || 0) + dt; if (e.wedge < .25) return; e.wedge = 0; for (let r = .15; r < 2.6; r += .15) for (let i = 0; i < 16; i++) { const x = e.pos.x + Math.cos(i * Math.PI / 8) * r, z = e.pos.z + Math.sin(i * Math.PI / 8) * r; if (Math.abs(x) < HB && Math.abs(z) < HB && !this.wedged(e, x, z)) { e.pos.x = x; e.pos.z = z; return; } } this.unstick(e); }
    unstick(e) { const n = this.world.nav.near(e.pos.x, e.pos.y, e.pos.z); e.pos.set(n.x, n.y, n.z); }

    // Bots treffen dich und andere Bots gleich hart
    hurt(e, dmg, by, how, head, from) {
      if (!e.alive || e.safe > 0 || this.over || this.pause > 0 && !this.storm) return; if (by && by !== e) { if (!this.foes(by, e)) return; if (by.bot) dmg *= this.hunt && !by.beast ? F.TUNE.gun : F.LEVELS[this.o.level].dmg * (this.hunt ? F.TUNE.dmg : this.storm && by.beast ? .7 : 1) * (by.boss ? 1.5 : 1); }
      const src = from || (by && by !== e && by.pos); if (e.guard > 0 && src && Math.abs(F.angDiff(Math.atan2(-(src.x - e.pos.x), -(src.z - e.pos.z)), e.yaw)) < 1.2) { dmg *= .2; this.fx.spark(this.eye(e), 5, 0xfff0c8, 4, .25); } // Eisenhaut schützt nur nach vorn
      e.hp -= dmg; e.lastHit = this.t; e.cloak = Math.min(e.cloak, .4);
      if (e === this.me) { this.say('hurt', { dmg, from: from || (by && by.pos.clone()) }); F.audio.play('hurt', Math.min(1, .4 + dmg / 60)); }
      if (by && by !== e) { by.pulse = Math.min(100, by.pulse + dmg * (by.beast ? .11 : .24)); if (by === this.me) { this.say('hit', { head, dmg: Math.round(dmg), pos: this.eye(e) }); F.audio.play(head ? 'head' : 'hit', .8); } if (e.ai) e.ai.alert(by); const claw = by.beast && how === F.BEASTS[by.kind].name; if (claw && by.kind === 'feuer') { e.burn = 3; e.burnBy = by; } if (claw && by.kind === 'gift') { e.venom = 6; e.venomBy = by; } if (claw && by.kind === 'eis') e.slow = 1.6; const K = claw && F.BEASTS[by.kind].leech; if (K) by.hp = Math.min(this.maxHp(by), by.hp + K); }
      if (e.hp <= 0) this.kill(e, by, how, head);
    }
    kill(e, by, how, head) {
      e.alive = false; e.deaths++; e.killer = by && by !== e ? by : null; if (this.hunt && !this.pact && e.team) e.lives--; e.respawn = this.hunt ? (e.team && !this.pact ? (e.lives > 0 ? (e.bot ? F.TUNE.again : 5) : 1e9) : e.bot ? F.TUNE.back : 4) : this.ice || this.storm ? 1e9 : 4; e.pulse = Math.max(e.pulse, 30); const p = this.eye(e); p.y -= .5;
      this.fx.spark(p, 34, e.beast ? F.TEAMS[e.team].color : 0xb02a30, 5, .8); for (let i = 0; i < 6; i++) this.fx.puff(p, 2.6, 1.1, .45, 0x54444c); F.audio.at('flesh', e.pos, 1);
      if (e.killer) { by.kills++; by.pts += e.beast ? 150 : 100; by.pulse = Math.min(100, by.pulse + 14); if (by === this.me) F.audio.play('kill', .9); if (this.modeId === 'gefecht') this.score[by.team]++; }
      this.say('kill', { by: e.killer, e, how, head, wasBeast: e.beast, torn: this.hunt && !e.team }); e.wasTeam = e.team;
      if ((this.ice || this.storm) && !(this.storm && e.team)) { e.down = true; e.rev = 0; this.freeze(e); } const m = e.down ? null : e.model; if (!e.down) e.model = null; if (m) { m.dead = 0; m.fall = Math.random() < .5 ? 1 : -1; (this.corpses = this.corpses || []).push(m); }
      if (this.hunt && !e.team) { this.torn = (this.torn || 0) + 1; e.team = 1; e.lives = F.TUNE.lives; e.beast = false; this.say('turned', { e }); } else if (this.pact && e.team) { e.team = 0; e.beast = false; this.say('healed', { e }); }
    }

    outbreak() { // Aus zufälligen Spielern wird das erste Rudel
      const pick = [...this.ents].filter(e => e.alive).sort(() => Math.random() - .5).slice(0, F.clamp(this.o.wolves || 4, 1, 8)); for (const e of pick) { e.team = 1; e.lives = F.TUNE.lives; this.toBeast(e, true); e.safe = 1.5; if (e.ai) e.ai.reset(); F.audio.at('howl', e.pos, 1); } for (const e of this.ents) if (e.ai) { e.ai.tgt = null; e.ai.goal = null; } this.say('outbreak', {});
    }
    freeze(e) { // Gefallene stehen in einem Eisblock
      const T = THREE, g = new T.Group(), m = this.iceM = this.iceM || new T.MeshPhysicalMaterial({ color: 0xa9d2e4, roughness: .12, transparent: true, opacity: .5, flatShading: true, clearcoat: 1 }); for (let i = 0; i < 9; i++) { const c = new T.Mesh(this.iceG = this.iceG || new T.ConeGeometry(.3, 1, 6), m), a = i * .7, h = i ? F.rand(.6, 1.7) : 2.5; c.scale.set(i ? 1 : 1.9, h, i ? 1 : 1.9); c.position.set(i ? Math.cos(a) * .42 : 0, h / 2 - .05, i ? Math.sin(a) * .42 : 0); c.rotation.set(Math.sin(a) * .25 * !!i, a, -Math.cos(a) * .25 * !!i); g.add(c); } g.position.copy(e.pos); this.scene.add(g); e.block = g; F.audio.at('ice', e.pos, .9);
    }
    thaw(dt) { // Auftauen durch Teammitglieder in der Nähe
      for (const e of this.ents) { if (!e.down) continue; const h = this.ents.find(x => x.alive && x.team === e.team && x.input.use && x.pos.distanceTo(e.pos) < 2.1); e.rev = F.clamp((e.rev || 0) + (h ? dt / 2.6 : -dt * .3), 0, 1); if (e.rev >= 1) { const p = e.pos.clone(), y = e.yaw; h.pts += 80; this.spawn(e); e.pos.copy(p); e.yaw = y; e.hp = 60; this.fx.spark(this.eye(e), 40, 0xbfe6ff, 5, .8); F.audio.at('ice', e.pos, 1); this.say('spawn', { e }); this.say('thaw', { e, by: h }); } }
    }
    nextWave() {
      this.wave++; const W = this.ents.filter(e => e.team), boss = this.wave % 5 === 0, n = Math.min(W.length, boss ? 1 + this.wave / 5 * 2 : 2 + this.wave), K = Object.keys(F.BEASTS); W.slice(0, n).forEach((e, i) => { e.boss = boss && !i; e.kind = e.boss ? 'stein' : K[Math.random() * Math.min(K.length, 2 + this.wave / 2) | 0]; e.name = e.boss ? 'Leitwolf' : F.BEASTS[e.kind].name; this.spawn(e); });
      for (const e of this.ents) if (!e.team && this.wave > 1) { if (e.down) { this.spawn(e); this.say('spawn', { e }); } else { e.hp = 100; e.nades = 2; e.ammo[e.prim] = F.WEAPONS[e.prim].mag; e.pts += 100; } } this.say('wave', { n: this.wave, boss }); F.audio.play('howl', 1);
    }
    move(e, dt) {
      const W = this.world, K = e.beast ? F.BEASTS[e.kind] : null, I = e.input, w = this.weapon(e); let sp = K ? K.speed : 5.7 * w.move * (I.sprint && I.f > 0 && !I.alt && !I.fire ? 1.32 : 1) * (e.ads > .5 ? .55 : 1); if (e.morph) sp *= .55; if (e.roar > 0) sp *= .4; if (e.guard > 0) sp *= .55; if (e.fuse > 0) sp *= .7; if (e.slow > 0) sp *= .6; if (e.root > 0) { sp = 0; I.jump = false; }
      const l = Math.hypot(I.f, I.s), n = l > 1 ? 1 / l : 1, f = I.f * n, s = I.s * n, sy = Math.sin(e.yaw), cy = Math.cos(e.yaw), wx = (-sy * f + cy * s) * sp, wz = (-cy * f - sy * s) * sp;
      const a = 1 - Math.exp(-(e.ground ? 13 : e.leap > 0 ? .4 : 3.2) * dt); e.vel.x += (wx - e.vel.x) * a; e.vel.z += (wz - e.vel.z) * a; e.leap = Math.max(0, (e.leap || 0) - dt);
      e.climb = false; if (I.jump && e.ground) { e.vel.y = K ? 8.8 : 6.7; e.ground = false; e.jt = .12; } e.jt = Math.max(0, (e.jt || 0) - dt);
      // b.mid: runde Hindernisse, daran gleitet man seitlich ab
      const step = (ax, d) => { const o = e.pos[ax]; e.pos[ax] = F.clamp(o + d, -HB, HB); const b = W.hit(e.pos.x, e.pos.y + .02, e.pos.z, e.r, e.h - .02); if (!b) return;
        const up = b.y1 - e.pos.y; if (up <= .56 && up > 0 && (e.ground || e.vel.y <= 1 || up < .3) && !W.hit(e.pos.x, b.y1 + .02, e.pos.z, e.r, e.h - .02)) { e.camY -= up; e.pos.y = b.y1 + .001; if (e.vel.y < 0) e.vel.y = 0; return; }
        e.pos[ax] = o; if (K && I.jump && l > .1 && !e.jt && Math.sign(ax === 'x' ? wx : wz) === Math.sign(d) && Math.abs(ax === 'x' ? wx : wz) > sp * .3) e.climb = true; else { e.vel[ax] = 0; if (b.mid) { const q = ax === 'x' ? 'z' : 'x', w = e.pos[q], r = w - b.mid[q]; e.pos[q] = F.clamp(w + (r < 0 ? -1 : 1) * Math.abs(d) * .7, -HB, HB); if (Math.abs(r) < .08 || W.hit(e.pos.x, e.pos.y + .02, e.pos.z, e.r, e.h - .02)) e.pos[q] = w; } } };
      step('x', e.vel.x * dt); step('z', e.vel.z * dt);
      this.wallrun(e, I, K, dt);
      if (e.wrun) e.vel.y += ((e.wrt > .7 ? 1.6 : -1.2) - e.vel.y) * (1 - Math.exp(-9 * dt)); else if (e.climb) { e.vel.y = 7.2; e.vel.x *= .7; e.vel.z *= .7; } else e.vel.y -= 19 * dt;
      const oy = e.pos.y, vy = e.vel.y; e.pos.y += vy * dt; const b = W.hit(e.pos.x, e.pos.y, e.pos.z, e.r, e.h), wasG = e.ground; e.ground = false;
      if (b) { if (vy <= 0) { e.pos.y = b.y1 <= oy + .3 ? b.y1 : oy; e.ground = true; } else e.pos.y = oy; e.vel.y = 0; }
      if (e.pos.y <= 0) { e.pos.y = 0; e.vel.y = 0; e.ground = true; }
      if (e.ground && !wasG && vy < -7) { F.audio.at(K ? 'paw' : 'step', e.pos, 1); if (e === this.me) this.say('land', { v: -vy }); } e.camY *= Math.exp(-14 * dt);
      e.speed = Math.hypot(e.vel.x, e.vel.z); const op = e.phase; e.phase += (e.climb ? 7 : e.speed * (K ? 1.15 : 2.1)) * dt; if ((e.ground || e.climb || e.wrun) && e.speed + (e.climb ? 9 : 0) > 2 && Math.floor(op / Math.PI) !== Math.floor(e.phase / Math.PI) && !(e.cloak > 0 && e !== this.me)) F.audio.at(K ? 'paw' : 'step', e.pos, e === this.me ? .35 : .9);
    }

    // Wandlauf: ein springender Wolf mit Schwung hält sich an einer Wand neben ihm. Loslassen stößt ihn ab.
    wallrun(e, I, K, dt) {
      if (e.ground) { e.wrun = 0; e.wrt = 1.5; } if (!K || e.bot || e.boss || e.climb || e.ground) { e.wrun = 0; return; }
      const sx = Math.cos(e.yaw), sz = -Math.sin(e.yaw), o = new V(e.pos.x, e.pos.y + .7, e.pos.z), side = q => { const h = this.world.ray(o, new V(sx * q, 0, sz * q), e.r + .5); return h.n && !h.n[1] ? h.n : null; };
      const was = e.wrun, n = was ? side(was) : null, off = () => { e.wrun = 0; e.wrt = Math.min(e.wrt, .5); };
      if (was && n && !I.jump) { e.vel.x += n[0] * 6; e.vel.z += n[2] * 6; e.vel.y = 7.6; e.leap = .35; F.audio.at('paw', e.pos, 1); return off(); }
      if (was && (!n || e.wrt <= 0 || e.speed < 3)) return off();
      if (was) { e.wrt -= dt; e.vel.x -= n[0] * 6 * dt; e.vel.z -= n[2] * 6 * dt; return; }
      if (I.jump && !e.jt && I.f > 0 && e.wrt > .6 && Math.hypot(e.vel.x, e.vel.z) > 4.5) for (const q of [1, -1]) if (side(q)) { e.wrun = q; return; }
    }

    knife(e, heavy) { // Messer: links schnell, rechts ein schwerer Stoß
      e.cool = heavy ? .95 : .46; e.kick = 1; e.stab = heavy ? 1 : 0; e.safe = 0; F.audio.at('swish', e.pos, .8); const o = this.eye(e), d = this.dir(e.yaw, e.pitch); let b = null, bl = 2.1;
      for (const x of this.ents) { if (!x.alive || !this.foes(e, x)) continue; const p = new V(x.pos.x, F.clamp(o.y - .2, x.pos.y + .3, x.pos.y + x.h), x.pos.z), v = p.clone().sub(o), l = v.length() - x.r; if (l < bl && v.normalize().dot(d) > .6 && this.world.sees(o, p)) { bl = l; b = [x, p]; } }
      if (b) { const back = Math.abs(F.angDiff(b[0].yaw, e.yaw)) < .8; this.fx.spark(b[1], 9, 0xb8323a, 3, .4); F.audio.at('flesh', e.pos, .9); this.hurt(b[0], (heavy ? 110 : 55) * (back ? 1.8 : 1), e, 'Messer', false, e.pos.clone()); } }
    flame(e, w, o, m) {
      const d = this.dir(e.yaw, e.pitch), wh = this.world.ray(o, d, w.far), q = d.clone().multiplyScalar(13); for (let i = 0; i < 4; i++) { const p = m.clone().addScaledVector(d, F.rand(0, 1.2)); this.fx.jet(p, q, wh.t / 13, i ? 0xff6a18 : 0xffc04a); } if (Math.random() < .3) this.fx.puff(m.clone().addScaledVector(d, Math.min(wh.t, F.rand(3, 7))), 1.8, .8, .22, 0x3a3030, 1.6);
      for (const x of this.ents) { if (!x.alive || !this.foes(x, e)) continue; const p = new V(x.pos.x, x.pos.y + 1, x.pos.z), v = p.sub(o), l = v.length(); if (l > w.far || v.normalize().dot(d) < (l < 2 ? .6 : .955) || !this.world.sees(o, new V(x.pos.x, x.pos.y + 1.2, x.pos.z))) continue; this.hurt(x, w.dmg, e, w.name, false, e.pos.clone()); x.burn = 2.5; x.burnBy = e; } this.fx.flash(m.clone().addScaledVector(d, 2), 26, 0xff7a28); }
    smoky(a, b) { if (!this.smokes || !this.smokes.length) return false; const d = new V().subVectors(b, a), l = d.length() || 1; d.divideScalar(l); for (const s of this.smokes) { const k = F.clamp(new V().subVectors(s.p, a).dot(d), 0, l); if (new V(a.x, a.y, a.z).addScaledVector(d, k).distanceTo(s.p) < s.r * .8) return true; } return false; }
    // Bots zielen auf den Körper: Streift ihr Schuss dabei einen Wolfskopf, zählt das meist als Körpertreffer (F.BOT_HEAD)
    shoot(e) {
      const id = this.wid(e), w = F.WEAPONS[id]; if (e.ammo[id] <= 0) { if (!e.fireHeld) F.audio.at('empty', e.pos, .6); this.reload(e); return; }
      e.ammo[id]--; e.cool = 60 / w.rpm; e.safe = 0; const o = this.eye(e), z = e.ads > .7, mv = Math.min(e.speed / 6, 1), air = e.ground ? 0 : 2; let sp = (z ? w.ads : w.spread) * (1 + e.bloom * .5) + (z ? .3 : 1.2) * mv + air * (z ? .6 : 1.5); if (e.ai) sp += F.LEVELS[this.o.level].aim * .7;
      const m = e.model ? (e.model.root.visible ? e.model.muzzle(new V()) : (e.vm || o.clone())) : o.clone(), hits = new Map();
      if (w.flame) this.flame(e, w, o, m); else if (w.launch) this.toss(e, 'werfer', m.distanceTo(o) < 2 ? m : o, this.dir(e.yaw, e.pitch + .05).multiplyScalar(32), 4); else for (let i = 0; i < w.pellets; i++) {
        const r = Math.sqrt(Math.random()) * sp * Math.PI / 180, q = Math.random() * 6.283, d = this.dir(e.yaw + Math.cos(q) * r, e.pitch + Math.sin(q) * r), wh = this.world.ray(o, d, 120); let bt = wh.t, tg = null, hd = false;
        for (const x of this.ents) { if (!x.alive || !this.foes(x, e)) continue; const h = this.hitEnt(o, d, x); if (h && h.t < bt) { bt = h.t; tg = x; hd = h.head; } } if (hd && e.ai && tg.beast && Math.random() > F.BOT_HEAD) hd = false;
        const p = o.clone().addScaledVector(d, bt); if (i < 5) this.fx.tracer(m, p);
        if (tg) { const fall = F.clamp(1 - (bt - w.near) / (w.far - w.near), 0, 1), dm = w.dmg * (w.min + (1 - w.min) * fall) * (hd ? (w.pellets > 1 ? 1.3 : 1.85) : 1), h = hits.get(tg) || { d: 0, hd: false }; h.d += dm; h.hd = h.hd || hd; hits.set(tg, h); this.fx.spark(p, 4, tg.beast ? F.TEAMS[tg.team].color : 0xb8323a, 2.5, .4); }
        else if (wh.n) { this.fx.mark(p, wh.n); this.fx.spark(p, 4, 0xffc890, 2.5, .3, 9, wh.n); if (i % 3 === 0) this.fx.puff(p, .7, .5, .35); }
      }
      hits.forEach((h, x) => this.hurt(x, h.d, e, w.name, h.hd, e.pos.clone())); if (!w.flame) this.fx.flash(m, 34); if (!w.flame) this.fx.spark(m, 3, 0xffc070, 1.6, .08, 0); F.audio.at(id, o, e === this.me ? .55 : 1);
      e.bloom = Math.min(3, e.bloom + (w.pellets > 1 ? 0 : .35)); if (e === this.me) { const k = w.kick * Math.PI / 180 * (z ? .7 : 1); e.pitch = F.clamp(e.pitch + k, -1.5, 1.5); e.yaw += F.rand(-.45, .45) * k; e.kick = 1; } else e.kick = 1;
      if (e.ammo[id] <= 0) this.reload(e);
    }
    // Wölfe richten sich im Stand auf und fallen beim Loslaufen auf alle viere, unter niedrigen Decken bleiben sie unten
    rise(e, dt) { const s = e.beast ? F.BEASTS[e.kind].scale : 1, up = e.beast && !e.boss && e.ground && !e.climb && (e.speed || 0) < 1.2 && !this.world.hit(e.pos.x, e.pos.y + .1, e.pos.z, .3, 2.15 * s); e.up = F.clamp((e.up || 0) + (up ? dt * 3.2 : -dt * 5), 0, 1); if (!e.beast) e.up = 0; }
    hitEnt(o, d, x) { // Kopf als Kugel, Körper als Quader
      const u = x.up || 0, s = x.beast ? F.BEASTS[x.kind].scale : 1, l = .5 - .36 * u, sn = Math.abs(Math.sin(x.yaw)), cs = Math.abs(Math.cos(x.yaw)), rx = x.beast ? (.3 + l * sn) * s : .34, rz = x.beast ? (.3 + l * cs) * s : .34, hh = x.beast ? (1.2 + .62 * u) * s : 1.42; const f = x.beast ? (.78 - .48 * u) * s : 0, cx = x.pos.x - Math.sin(x.yaw) * f - o.x, cy = x.pos.y + (x.beast ? (1.3 + .82 * u - .3 * F.clamp(((x.speed || 0) / s - 5) / 1.8, 0, 1)) * s : 1.66) - o.y, cz = x.pos.z - Math.cos(x.yaw) * f - o.z, hr = x.beast ? .27 * s : .19;
      const b = cx * d.x + cy * d.y + cz * d.z, q = cx * cx + cy * cy + cz * cz - b * b; let head = null; if (b > 0 && q < hr * hr) head = b - Math.sqrt(hr * hr - q);
      let a = 0, z = 1e9; for (const [O, D, L, H] of [[o.x, d.x, x.pos.x - rx, x.pos.x + rx], [o.y, d.y, x.pos.y, x.pos.y + hh], [o.z, d.z, x.pos.z - rz, x.pos.z + rz]]) { if (Math.abs(D) < 1e-9) { if (O < L || O > H) { a = 1; z = 0; } continue; } let p = (L - O) / D, u = (H - O) / D; if (p > u) [p, u] = [u, p]; a = Math.max(a, p); z = Math.min(z, u); }
      const body = a <= z; if (head !== null && (!body || head <= a + .3)) return { t: head, head: true }; return body ? { t: a, head: false } : null;
    }
    reload(e) { const w = this.weapon(e), id = this.wid(e); if (w.melee || e.reload > 0 || e.beast || e.ammo[id] >= w.mag) return; e.reload = w.reload; e.rid = id; F.audio.at('reload', e.pos, .7); }
    swap(e, s) { if (e.beast || e.slot === s) return; e.slot = s; e.reload = 0; e.cool = .28; e.model.setGun(this.wid(e)); this.say('swap', { e }); }
    claw(e) { const K = F.BEASTS[e.kind]; e.combo = this.t - (e.lastClaw || -9) < K.rate + .5 ? (e.combo + 1) % 3 : 0; e.lastClaw = this.t; e.cool = K.rate; e.side ^= 1; e.atk = 1; e.atkD = Math.min(.6, Math.max(.4, K.rate)); e.swing = e.atkD * .35; e.both = e.combo === 2 ? e.atkD : 0; e.safe = 0; if (e.ground && e.input.f > 0) { const d = this.near(e); if (d > 1.6 && d < 5) { e.vel.x -= Math.sin(e.yaw) * 3.5; e.vel.z -= Math.cos(e.yaw) * 3.5; } } F.audio.at('claw', e.pos, .8); }
    clawHit(e, mult = 1, range = 0) {
      const K = F.BEASTS[e.kind], o = this.eye(e), d = this.dir(e.yaw, e.pitch); let c = [];
      for (const x of this.ents) { if (!x.alive || !this.foes(e, x)) continue; const p = new V(x.pos.x, F.clamp(o.y, x.pos.y + .3, x.pos.y + x.h), x.pos.z), v = p.clone().sub(o), l = v.length(); if (l > (range || K.range) + x.r) continue; if (l > 1.1 && v.normalize().dot(d) < .55) continue; if (!this.world.sees(o, p)) continue; c.push([l, x, p]); }
      c.sort((a, b) => a[0] - b[0]); if (e.kind !== 'stein') c = c.slice(0, 1); for (const [, x, p] of c) { this.fx.spark(p, 12, x.beast ? F.TEAMS[x.team].color : 0xb8323a, 4, .5); F.audio.at('flesh', x.pos, .9); const s = e.both > 0 ? 0 : e.side ? -1 : 1, fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), sx = Math.cos(e.yaw) * s, sz = -Math.sin(e.yaw) * s; x.vel.x += fx * 3 + sx * 2.5; x.vel.z += fz * 3 + sz * 2.5; x.flinch = 1; x.flinchS = s || 1; for (let i = -1; i < 2; i++) this.fx.spark(p.clone().add(new V(0, i * .12, 0)), 3, 0x8c1a20, 1.2, .5, 9, [sx * 3, .6, sz * 3]); this.hurt(x, K.dmg * mult, e, K.name, false, e.pos.clone()); } if (c.length) { e.stop = .055; this.say('clawed', { e }); } else if (!range) { const w = this.world.ray(o, d, K.range); if (w.n) { const p = o.clone().addScaledVector(d, w.t); this.fx.spark(p, 10, 0xffc890, 3, .3, 9, w.n); this.fx.puff(p, .9, .5, .35); for (let i = -1.5; i < 2; i++) this.fx.mark(new V(p.x + Math.cos(e.yaw) * i * .07, p.y - i * .05, p.z - Math.sin(e.yaw) * i * .07), w.n); F.audio.at('flesh', p, .4); } } return c.length;
    }
    // Gebrüll: der Wolf wird kurz langsam, danach heilt er über einige Sekunden
    roar(e) { const R = F.ROAR; if (!e.beast || e.boss || e.morph || e.roarCd > 0) return; if (e.hp >= this.maxHp(e) - 1) { this.say('nohurt', { e }); return; } e.roarCd = R.cd; e.roar = R.dur; e.heal = R.t; e.swing = null; e.atk = 0; e.cloak = Math.min(e.cloak, .2); e.safe = 0; F.audio.at('roar', e.pos, 1.4); const o = this.eye(e), d = this.dir(e.yaw, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; this.fx.puff(new V(e.pos.x + Math.cos(a) * 1.4, e.pos.y + .25, e.pos.z + Math.sin(a) * 1.4), 1.8, .8, .35, 0xd8d0d8); } if (!(this.first && e === this.me)) for (let i = 0; i < 4; i++) this.fx.puff(o.clone().addScaledVector(d, .9 + i * .3), .9 + i * .3, .7, .25, 0xe6ecf0); this.say('roar', { e, p: e.pos.clone() }); }
    near(e) { return Math.min(...this.ents.filter(x => x.alive && x.team !== e.team).map(x => x.pos.distanceTo(e.pos)), 99); }
    skill(e) {
      const K = F.BEASTS[e.kind]; if (e.cd > 0 || e.morph) return; e.cd = K.cd; e.safe = 0;
      if (e.kind === 'feuer') { const d = this.dir(e.yaw, F.clamp(e.pitch, -.4, .7)); e.vel.set(d.x * 19, Math.max(4.4, d.y * 17 + 3), d.z * 19); e.ground = false; e.leap = .65; e.pounce = .65; e.trail = .7; e.atk = 1; e.atkD = .6; e.both = .6; F.audio.at('leap', e.pos, 1.1); }
      if (e.kind === 'stein') { e.atk = 1; e.atkD = .6; e.both = .6; F.audio.at('slam', e.pos, 1.3); this.say('quake', { p: e.pos.clone() }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; this.fx.puff(new V(e.pos.x + Math.cos(a) * 3, e.pos.y + .3, e.pos.z + Math.sin(a) * 3), 2.4, .9, .5, 0xd8d0d8); } this.fx.spark(new V(e.pos.x, e.pos.y + .3, e.pos.z), 50, F.TEAMS[e.team].color, 8, .7); const o = this.eye(e); for (const x of this.ents) { if (!x.alive || !this.foes(e, x)) continue; const v = x.pos.clone().sub(e.pos), l = v.length(); if (l > 6 || !this.world.sees(o, this.eye(x))) continue; v.y = 0; v.normalize(); x.vel.set(v.x * 11, 6, v.z * 11); x.ground = false; x.leap = .4; this.hurt(x, 60 * (1 - l / 12), e, K.skill, false, e.pos.clone()); } }
      if (e.kind === 'eis') { const d = this.dir(e.yaw, 0), o = e.pos.clone(); o.y += .4; const L = this.world.ray(o, d, 13).t; e.atk = 1; e.atkD = .6; e.both = .6; F.audio.at('ice', e.pos, 1.1); for (let i = 1; i < L; i++) this.spike(new V(e.pos.x + d.x * i + F.rand(-.4, .4), e.pos.y, e.pos.z + d.z * i + F.rand(-.4, .4)), i * .03); for (const x of this.ents) { if (!x.alive || !this.foes(e, x)) continue; const dx = x.pos.x - e.pos.x, dz = x.pos.z - e.pos.z, t = dx * d.x + dz * d.z; if (t < 0 || t > L + .5 || Math.abs(dx * d.z - dz * d.x) > 1.3 || Math.abs(x.pos.y - e.pos.y) > 1.6) continue; x.root = 1.4; x.slow = 3; this.hurt(x, 40, e, K.skill, false, e.pos.clone()); } }
      if (e.kind === 'sturm') { let from = this.eye(e), d = this.dir(e.yaw, e.pitch), done = new Set(), n = 0; e.atk = 1; e.atkD = .6; e.both = .6; F.audio.at('zap', e.pos, 1.2); for (; n < 3; n++) { let b = null, bd = n ? 8 : 15; for (const x of this.ents) { if (!x.alive || !this.foes(e, x) || done.has(x)) continue; const p = this.eye(x); p.y -= .5; const v = p.clone().sub(from), l = v.length(); if (l > bd || (!n && v.normalize().dot(d) < .8) || !this.world.sees(from, p)) continue; bd = l; b = [x, p]; } if (!b) break; this.fx.bolt(from, b[1], K.glow); done.add(b[0]); b[0].slow = 1.2; this.hurt(b[0], 52 - n * 12, e, K.skill, false, e.pos.clone()); from = b[1]; } if (!n) this.fx.bolt(from, from.clone().addScaledVector(d, Math.min(12, this.world.ray(from, d, 12).t)), K.glow); this.fx.flash(from, 160, K.glow); }
      if (e.kind === 'gift') { F.audio.at('fog', e.pos, 1); const d = this.dir(e.yaw, 0); this.area('gift', new V(e.pos.x + d.x * 2.5, e.pos.y, e.pos.z + d.z * 2.5), 3.6, 6, e); }
      if (e.kind === 'eisen') { e.guard = 4; F.audio.at('slam', e.pos, .8); this.fx.spark(this.eye(e), 40, 0xdfe8ee, 4, .5); this.fx.flash(this.eye(e), 60, 0xdfe8ee); }
      if (e.kind === 'asche') { e.fuse = 1.25; F.audio.at('roar', e.pos, .8); }
      if (e.kind === 'mond') { const d = this.dir(e.yaw, e.pitch), p = this.eye(e).addScaledVector(d, .8), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: F.glowTex(), color: K.glow, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(1.6); m.position.copy(p); this.scene.add(m); (this.orbs ||= []).push({ m, d, t: 1.1, pull: 0, e, seen: new Set() }); e.atk = 1; e.atkD = .6; e.both = .6; F.audio.at('zap', e.pos, .7); }
      if (e.kind === 'geist') { e.cloak = 5; F.audio.at('fog', e.pos, .8); for (let i = 0; i < 9; i++) this.fx.puff(new V(e.pos.x + F.rand(-1, 1), e.pos.y + F.rand(.2, 1.8), e.pos.z + F.rand(-1, 1)), 3.4, 1.4, .5, 0x9fb0b8); }
    }
    burst(e) { // Glutherz: trifft alle ringsum und kostet den Aschewolf selbst Leben
      const o = this.eye(e), K = F.BEASTS.asche; o.y -= .4; this.fx.boom(o); F.audio.at('boom', e.pos, 1.6); this.say('quake', { p: e.pos.clone() });
      for (const x of this.ents) { if (!x.alive || !this.foes(e, x)) continue; const l = this.eye(x).distanceTo(o); if (l > 6 || !this.world.sees(o, this.eye(x))) continue; const v = x.pos.clone().sub(e.pos).setY(0).normalize(); x.vel.set(v.x * 8, 5, v.z * 8); x.ground = false; this.hurt(x, 140 * (1 - l / 9), e, K.skill, false, e.pos.clone()); }
      if (e.alive) { e.safe = 0; this.hurt(e, this.maxHp(e) * .45, null, K.skill); }
    }
    stepOrbs(dt) { // Mondkugeln fliegen, bleiben am Ziel stehen und ziehen Gegner heran
      if (this.orbs) this.orbs = this.orbs.filter(o => { const p = o.m.position; o.t -= dt;
        if (!o.pull) { const h = this.world.ray(p, o.d, 15 * dt + .3), near = this.ents.some(x => x.alive && this.foes(o.e, x) && Math.hypot(x.pos.x - p.x, x.pos.y + 1 - p.y, x.pos.z - p.z) < 1.6); if (!h.n) p.addScaledVector(o.d, 15 * dt); if (h.n || near || o.t <= 0) { o.pull = 1; o.t = 1.5; F.audio.at('fog', p, 1.1); } }
        else { o.m.scale.setScalar(3 + Math.sin(this.t * 18) * .5); for (const x of this.ents) { if (!x.alive || !this.foes(o.e, x)) continue; const v = new V(p.x - x.pos.x, 0, p.z - x.pos.z), l = v.length(); if (l > 6.5 || Math.abs(x.pos.y + 1 - p.y) > 4 || !this.world.sees(p, this.eye(x))) continue; if (l > .6) { v.divideScalar(l); x.vel.x += v.x * 55 * dt; x.vel.z += v.z * 55 * dt; } x.slow = Math.max(x.slow, .8); if (!o.seen.has(x)) { o.seen.add(x); this.hurt(x, 30, o.e, F.BEASTS.mond.skill, false, p.clone()); } } }
        if (Math.random() < dt * 40) this.fx.spark(p, 1, 0xc070ff, 2, .5, 0); if (o.pull && o.t <= 0) { this.scene.remove(o.m); o.m.material.dispose(); return false; } return true; });
    }
    area(type, p, r, t, e) { if (this.areas.length > 24) this.areas.shift(); this.areas.push({ type, p, r, t, e, team: e.team, k: 0 }); }
    spike(p, delay) { const m = new THREE.Mesh(this.spG = this.spG || new THREE.ConeGeometry(.24, 1.9, 5), this.spM = this.spM || new THREE.MeshPhysicalMaterial({ color: 0xa8e8ff, roughness: .06, emissive: 0x1a78b0, emissiveIntensity: .8, flatShading: true })); m.position.copy(p); m.rotation.set(F.rand(-.4, .4), Math.random() * 6, F.rand(-.4, .4)); m.scale.setScalar(.01); m.castShadow = true; this.scene.add(m); this.spikes.push({ m, t: -delay, y: p.y, s: F.rand(.6, 1.25), lit: false }); }
    effects(dt) {
      this.areas = this.areas.filter(a => { a.t -= dt; a.k -= dt; const f = a.type === 'feuer'; if (Math.random() < dt * (f ? 34 : 9)) { const q = Math.random() * 6.3, r = Math.sqrt(Math.random()) * a.r, p = new V(a.p.x + Math.cos(q) * r, a.p.y + (f ? .1 : F.rand(.3, 1.5)), a.p.z + Math.sin(q) * r); if (f) this.fx.spark(p, 3, Math.random() < .5 ? 0xff6a1c : 0xffb040, .5, .7, -5); else this.fx.puff(p, 3.2, 1.8, .4, 0x86c02c, .3); } if (a.k <= 0) { a.k = .5; for (const x of this.ents) if (x.alive && x.team !== a.team && Math.hypot(x.pos.x - a.p.x, x.pos.z - a.p.z) < a.r && Math.abs(x.pos.y - a.p.y) < 2) this.hurt(x, f ? 11 : 9, a.e, F.BEASTS[a.type].skill, false, a.p.clone()); } return a.t > 0; });
      this.spikes = this.spikes.filter(s => { s.t += dt; const k = s.t < 0 ? .01 : s.t < .12 ? s.t / .12 : s.t > 1.6 ? Math.max(.01, 1 - (s.t - 1.6) / .5) : 1; s.m.scale.setScalar(k * s.s); s.m.position.y = s.y + k * .7 * s.s; if (s.t > 0 && !s.lit) { s.lit = true; this.fx.spark(s.m.position, 5, 0xa8e8ff, 3, .5); this.fx.puff(s.m.position, 1.6, .9, .35, 0xd8f2ff); } if (s.t > 2.1) { this.scene.remove(s.m); return false; } return true; });
      for (const e of this.ents) { if (!e.alive) continue; e.slow = Math.max(0, e.slow - dt); e.root = Math.max(0, e.root - dt); const p = new V(e.pos.x + F.rand(-.3, .3), e.pos.y + F.rand(.3, 1.6), e.pos.z + F.rand(-.3, .3));
        if (e.burn > 0) { const o = e.burn; e.burn -= dt; if (Math.random() < dt * 30) this.fx.spark(p, 2, 0xff7a24, .5, .5, -5); if (Math.floor(o * 2) !== Math.floor(e.burn * 2)) this.hurt(e, 4, e.burnBy, 'Verbrannt'); }
        if (e.alive && e.venom > 0) { const o = e.venom; e.venom -= dt; if (Math.random() < dt * 9) this.fx.spark(p, 1, 0x9cff2e, .3, .7, 3); if (Math.floor(o * 2) !== Math.floor(e.venom * 2)) this.hurt(e, 3.5, e.venomBy, 'Vergiftet'); }
        if (e.fuse > 0 && Math.random() < dt * 60) this.fx.spark(p, 3, Math.random() < .5 ? 0xff3a10 : 0xffb040, 1.6, .5, -4); if (e.guard > 0 && Math.random() < dt * 16) this.fx.spark(p, 1, 0xdfe8ee, .4, .4, 0);
        if (e.heal > 0 && !(this.first && e === this.me) && Math.random() < dt * 22) this.fx.spark(p, 1, 0x7dffa0, .4, .8, -3);
        if (e.root > 0 && Math.random() < dt * 20) this.fx.spark(p, 1, 0xa8e8ff, .6, .5, 2);
        if (e.trail > 0) { e.trail -= dt; e.tk = (e.tk || 0) - dt; if (e.tk <= 0 && e.ground) { e.tk = .16; this.area('feuer', e.pos.clone(), 1.7, 3.5, e); } }
        if (e.alive && e.beast && !(e.cloak > 0) && !(this.first && e === this.me)) { const K = e.kind, R = n => Math.random() < dt * n; if (K === 'feuer' && R(26)) this.fx.spark(p, 1, Math.random() < .4 ? 0xffc050 : 0xff5a14, .5, .8, -4); if (K === 'asche' && R(9)) this.fx.puff(p, 1, 1.1, .2, 0x3a3432, .6); if (K === 'mond' && R(10)) this.fx.spark(p, 1, 0xc070ff, .3, .8, -1); if (K === 'eis' && R(8)) this.fx.puff(p, 1.1, 1.2, .16, 0xcdeeff, -.4); if (K === 'geist' && R(12)) this.fx.puff(p, 1.3, 1, .15, 0xa8d8ec, .8); if (K === 'gift' && R(12)) this.fx.spark(p, 1, 0x9cff2e, .2, .8, 5); if (K === 'sturm' && R(5)) this.fx.bolt(p, p.clone().add(new V(F.rand(-.8, .8), F.rand(-.8, .8), F.rand(-.8, .8))), 0x8f8cff, 4); }
      }
    }
    throwNade(e) { if (e.beast || e.nades <= 0 || e.nadeCd > 0) return; e.nades--; e.nadeCd = 1; this.toss(e, e.nade, this.eye(e), this.dir(e.yaw, e.pitch + .16).multiplyScalar(17).add(e.vel), e.nade === 'brand' ? 6 : 2); }
    toss(e, kind, p, v, t) { const T = THREE, m = new T.Mesh(new T.CapsuleGeometry(kind === 'werfer' ? .03 : .036, .05, 4, 10), new T.MeshStandardMaterial({ color: kind === 'werfer' ? 0x9a7a30 : F.NADES[kind].col, roughness: .5, metalness: .4 })); m.position.copy(p); this.scene.add(m); this.nades.push({ m, v, t, e, kind, team: e.team }); }
    stepNades(dt) {
      this.smokes = (this.smokes || []).filter(s => { s.t -= dt; s.k -= dt; if (s.k <= 0 && s.t > 1) { s.k = .085; const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * s.r * .72; this.fx.puff(new V(s.p.x + Math.cos(a) * r, s.p.y + F.rand(-.9, 1.1), s.p.z + Math.sin(a) * r), 4.6, 2.6, .8, 0xaab0b6, .15); } return s.t > 0; });
      this.nades = this.nades.filter(n => { n.t -= dt; n.v.y -= (n.kind === 'werfer' ? 9 : 16) * dt; n.m.rotation.x += dt * 9; const l = n.v.length(), d = n.v.clone().divideScalar(l || 1), h = this.world.ray(n.m.position, d, l * dt + .1); let hit = !!h.n || n.m.position.y <= .09;
        if (n.kind === 'werfer') for (const x of this.ents) if (x.alive && this.foes(x, n.e) && Math.hypot(x.pos.x - n.m.position.x, x.pos.z - n.m.position.z) < x.r + .3 && n.m.position.y > x.pos.y && n.m.position.y < x.pos.y + x.h) hit = true;
        if (h.n) { const k = n.v.x * h.n[0] + n.v.y * h.n[1] + n.v.z * h.n[2]; n.v.x -= 1.5 * k * h.n[0]; n.v.y -= 1.5 * k * h.n[1]; n.v.z -= 1.5 * k * h.n[2]; n.v.multiplyScalar(.72); } else n.m.position.addScaledVector(n.v, dt); if (n.m.position.y < .09) { n.m.position.y = .09; n.v.y = Math.abs(n.v.y) * .3; n.v.x *= .8; n.v.z *= .8; }
        if (hit && (n.kind === 'werfer' || (n.kind === 'brand' && (!h.n || h.n[1] > .5)))) n.t = 0; if (n.t > 0) return true; const p = n.m.position;
        if (n.kind === 'rauch') { this.smokes.push({ p: new V(p.x, p.y + 1.3, p.z), r: 4.2, t: 12, k: 0 }); F.audio.at('hiss', p, 1); }
        else if (n.kind === 'brand') { this.fx.spark(p, 60, 0xff7a24, 6, .7); this.fx.flash(p, 160, 0xff7a28); F.audio.at('fog', p, 1.2); this.area('feuer', p.clone(), 3.2, 7, n.e); }
        else { const top = n.kind === 'werfer' ? 120 : 125, R = n.kind === 'werfer' ? 5 : 7; this.fx.boom(p); F.audio.at('boom', p, 1.8); this.say('quake', { p: p.clone() }); const o = p.clone(); o.y += .3; for (const x of this.ents) { if (!x.alive || !(x === n.e || x.team !== n.team)) continue; const q = this.eye(x), L = Math.min(q.distanceTo(o), x.pos.distanceTo(o)); if (L > R || !this.world.sees(o, q)) continue; this.hurt(x, top * (1 - L / (R + 1)), n.e, n.kind === 'werfer' ? 'Granatwerfer' : 'Granate', false, p.clone()); } }
        this.scene.remove(n.m); n.m.geometry.dispose(); n.m.material.dispose(); return false; });
    }

    act(e, dt) {
      const I = e.input; e.cool = Math.max(0, e.cool - dt); e.cd = Math.max(0, e.cd - dt); e.safe = Math.max(0, e.safe - dt); e.cloak = Math.max(0, e.cloak - dt); e.nadeCd = Math.max(0, (e.nadeCd || 0) - dt); e.bloom = Math.max(0, e.bloom - dt * 3.5); e.kick = Math.max(0, e.kick - dt * 8); if (e.stop > 0) e.stop -= dt; else e.atk = Math.max(0, e.atk - dt / (e.atkD || .5)); e.both = Math.max(0, (e.both || 0) - dt);
      if (I.morph) { this.morph(e); I.morph = false; } if (e.morph) { e.morph -= dt; if (e.morph <= 0) { e.morph = 0; e.beast ? this.toHuman(e) : this.toBeast(e); } return; }
      e.roarCd = Math.max(0, (e.roarCd || 0) - dt); if (!e.beast) e.roar = e.heal = 0;
      if (e.beast) {
        e.guard = Math.max(0, (e.guard || 0) - dt); if (e.fuse > 0) { e.fuse -= dt; I.fire = I.skill = I.alt = false; if (e.fuse <= 0) { e.fuse = 0; this.burst(e); if (!e.alive) return; } }
        if (I.roar || I.reload) { this.roar(e); I.roar = I.reload = false; } if (e.roar > 0) { e.roar -= dt; I.fire = I.alt = I.skill = false; } if (e.heal > 0) { e.heal -= dt; e.hp = Math.min(this.maxHp(e), e.hp + this.maxHp(e) * F.ROAR.heal / F.ROAR.t * dt); }
        if (!this.noMorph()) { e.pulse -= 4.3 * dt; if (e.pulse <= 0) { e.pulse = 0; this.toHuman(e); F.audio.at('unmorph', e.pos); return; } }
        if (this.hunt && this.t - e.lastHit > 4) e.hp = Math.min(this.maxHp(e), e.hp + 14 * dt);
        if (I.fire && !e.cool) this.claw(e); if (I.alt || I.skill) { if (e.boss) { const k = e.kind, d = this.near(e), q = d < 6 ? 'stein' : Math.random() < .5 ? 'eis' : 'sturm'; e.kind = q; if (!e.cd) { this.skill(e); e.cd = 3; } e.kind = k; } else this.skill(e); } I.skill = false; if (e.swing !== null) { e.swing -= dt; if (e.swing <= 0) { e.swing = null; this.clawHit(e, e.combo === 2 ? 1.2 : 1); } }
        if (e.pounce > 0) { e.pounce -= dt; if (this.clawHit(e, 1.4, 2)) { e.pounce = 0; e.vel.multiplyScalar(.25); } } return;
      }
      e.pulse = Math.min(100, e.pulse + 2.3 * dt); if (this.t - e.lastHit > 5) e.hp = Math.min(100, e.hp + 14 * dt);
      const w = this.weapon(e); e.ads = F.clamp(e.ads + (I.alt && !w.melee && !e.reload ? dt : -dt) * 7, 0, 1);
      if (e.reload > 0) { e.reload -= dt; if (e.reload <= 0) { e.reload = 0; e.ammo[e.rid] = F.WEAPONS[e.rid].mag; F.audio.at('reload', e.pos, .5); } }
      if (I.swap !== undefined && I.swap !== null) { this.swap(e, I.swap); I.swap = null; } if (I.reload) { this.reload(e); I.reload = false; } if (I.nade) { this.throwNade(e); I.nade = false; }
      const w2 = this.weapon(e); if (w2.melee) { if ((I.fire || I.alt) && !e.cool) this.knife(e, !I.fire); } else if (I.fire && !e.cool && !e.reload && w2 === w && (w.auto || !e.fireHeld)) { this.shoot(e); } e.fireHeld = I.fire;
    }

    step(dt) {
      this.t += dt; if (!this.over) { this.time += this.storm ? dt : -dt; if (this.ice || this.storm) this.thaw(dt); }
      for (const e of this.ents) {
        if (!e.alive) { if (this.over || this.pause > 0 && !this.storm) continue; e.respawn -= dt; if (e.respawn <= 0) { if (e === this.me && this.pending) { e.prim = this.pending.weapon; e.sec = this.pending.second || e.sec; e.kind = this.pending.beast; } this.spawn(e); this.say('spawn', { e }); } continue; }
        if (this.over) { e.input = { f: 0, s: 0 }; } else if (e.ai) e.ai.think(dt); this.act(e, dt); if (e.alive) { this.move(e, dt); this.free(e, dt); this.rise(e, dt); }
      }
      // Figuren schieben sich sanft auseinander
      for (let i = 0; i < this.ents.length; i++) for (let j = i + 1; j < this.ents.length; j++) { const a = this.ents[i], b = this.ents[j]; if (!a.alive || !b.alive || Math.abs(a.pos.y - b.pos.y) > 1.6) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), m = a.r + b.r; if (d < m && d > .001) { const p = (m - d) * 4; a.vel.x -= dx / d * p; a.vel.z -= dz / d * p; b.vel.x += dx / d * p; b.vel.z += dz / d * p; } }
      this.stepNades(dt); this.stepOrbs(dt); this.effects(dt); if (!this.over) this.rules(dt); this.models(dt);
    }
    rules(dt) {
      if (!this.storm && this.pause > 0) { this.pause -= dt; this.time += dt; if (this.pause <= 0) this.newRound(); return; }
      for (const z of this.zones) {
        z.n = [0, 0]; const inz = this.ents.filter(e => e.alive && Math.hypot(e.pos.x - z.x, e.pos.z - z.z) < 3.95 && Math.abs(e.pos.y - z.y) < 2.4); inz.forEach(e => z.n[e.team]++); const d = z.n[0] - z.n[1];
        if (d && !(z.n[0] && z.n[1] && Math.abs(d) < 1)) z.p = F.clamp(z.p + Math.sign(d) * Math.min(3, Math.abs(d)) * .17 * dt, -1, 1); // +1 = Rot, -1 = Blau
        const o = z.own; if (z.p >= 1) z.own = 0; else if (z.p <= -1) z.own = 1; else if ((z.own === 0 && z.p <= 0) || (z.own === 1 && z.p >= 0)) z.own = -1;
        if (z.own !== o) { if (z.own >= 0) { inz.filter(e => e.team === z.own).forEach(e => { e.pts += 120; e.caps++; }); this.say('zone', { z }); F.audio.play('zone', .7); } const c = z.own < 0 ? 0xffffff : F.TEAMS[z.own].color; z.ring.material.color.set(c); z.beam.material.color.set(c); }
        if (z.own >= 0) { this.score[z.own] += dt * .34; for (const e of this.ents) if (e.team === z.own && !e.beast) e.pulse = Math.min(100, e.pulse + dt * .5); }
      }
      if (this.calm > 0) { this.score = [this.ents.length, 0]; this.calm -= dt; this.time += dt; if (this.calm > 0) return; this.outbreak(); }
      if (this.hunt) { this.score = [this.ents.filter(e => e.alive && !e.team).length, this.ents.filter(e => e.team && (e.alive || e.respawn < 1e8)).length]; if (!this.ents.some(e => !e.team)) this.win(1); else if (!this.score[1]) this.win(0); else if (this.time <= 0) { this.ents.forEach(e => { if (!e.team) e.pts += 300; }); this.win(this.pact ? (this.ents.filter(e => !e.team).length >= 8 ? 0 : 1) : 0); } return; }
      if (this.ice) { const al = this.score = [0, 1].map(t => this.ents.filter(e => e.team === t && e.alive).length); if (!al[0] || !al[1] || this.time <= 0) this.win(al[0] === al[1] ? -1 : al[0] > al[1] ? 0 : 1); return; }
      if (this.storm) { const W = this.ents.filter(e => e.team && e.alive).length; this.score = [this.ents.filter(e => !e.team && e.alive).length, W]; if (!this.score[0]) return this.end(1); if (!W) { this.pause += dt; if (this.pause > (this.wave ? 5 : 2)) { this.pause = 0; this.nextWave(); } } return; }
      const w = this.score.findIndex(s => s >= this.mode.goal); if (w >= 0) this.win(w); else if (this.time <= 0) this.win(Math.floor(this.score[0]) === Math.floor(this.score[1]) ? -1 : this.score[0] > this.score[1] ? 0 : 1);
    }
    // Rundensieg (-1 = unentschieden). Erst wer genug Runden hat, gewinnt das Spiel.
    win(w) { if (w >= 0) this.wins[w]++; if (w >= 0 && this.wins[w] >= (this.o.rounds || F.ROUNDS)) return this.end(w); this.pause = 5; this.say('roundend', { win: w }); }
    newRound() {
      this.round++; this.torn = 0; this.orbs = []; this.pause = 0; this.blood = false; this.score = [0, 0]; this.time = this.mode.time; for (const z of this.zones) { z.p = 0; z.own = -1; z.ring.material.color.set(0xffffff); z.beam.material.color.set(0xffffff); }
      if (this.hunt) { this.calm = 10; for (const e of this.ents) e.team = 0; } for (const e of this.ents) { e.alive = false; e.pulse = 40; }
      for (const e of this.ents) { if (e === this.me && this.pending) { e.prim = this.pending.weapon; e.sec = this.pending.second || e.sec; e.kind = this.pending.beast; } this.spawn(e); this.say('spawn', { e }); } this.say('round', { n: this.round });
    }
    end(w) { this.over = { win: w }; this.time = Math.max(0, this.time); this.say('over', { win: w }); }
    models(dt) {
      for (const e of this.ents) { const m = e.model; if (!m || !e.alive) continue; m.root.position.copy(e.pos); m.root.position.y -= -e.camY; m.root.rotation.y = e.yaw; e.flinch = Math.max(0, (e.flinch || 0) - dt * 3.5); { const f = Math.sin(e.flinch * e.flinch * Math.PI) * (e.beast ? .1 : .2); m.root.rotation.x = f * .7; m.root.rotation.z = f * (e.flinchS || 1) + (e.lean = (e.lean || 0) + ((e.wrun || 0) * .6 - (e.lean || 0)) * Math.min(1, dt * 10)); } const fw = -Math.sin(e.yaw) * e.vel.x - Math.cos(e.yaw) * e.vel.z; F.pose(m, { speed: e.speed || 0, up: e.up || 0, dir: fw < -.5 ? -1 : 1, move: Math.atan2(Math.cos(e.yaw) * e.vel.x - Math.sin(e.yaw) * e.vel.z, fw), fire: !!e.input.fire || e.reload > 0, kick: e.kick, phase: e.phase, pitch: e.pitch, air: !e.ground && !e.climb && !e.wrun, climb: e.climb, atk: e.atk, side: e.side, both: e.both > 0, roar: e.roar > 0, reload: e.reload > 0, t: this.t + e.id }, dt);
        const see = e.cloak > 0 ? (this.me && e.team === this.me.team ? .4 : .05 + Math.min(.12, (e.speed || 0) * .008)) : 1, op = see; if (m.far && F.camera) m.far(F.camera.position.distanceTo(e.pos)); if (m.shell && F.camera) F.lod(m, F.camera.position.distanceTo(e.pos)); if (m.op !== op) { m.op = op; m.mats.forEach(x => { if (x.transparent !== op < 1) { x.transparent = op < 1; x.needsUpdate = true; } x.opacity = op; }); if (m.shell) { m.shell.visible = op > .5; m.skin.castShadow = op > .5; } }
        if (e.morph || e.fuse > 0) m.root.scale.setScalar(1 + Math.sin(this.t * 60) * .04); else m.root.scale.setScalar(1); m.root.visible = !(this.first && e === this.me); }
      if (this.corpses) this.corpses = this.corpses.filter(m => { m.dead += dt; const f = Math.min(1, m.dead * 2.6); if (m.far) { m.gone = m.dead; m.dead = m.dk || 0; F.poseHuman(m, { speed: 0, phase: 0, pitch: 0, t: 0, dead: true }, dt); m.dk = m.dead; m.dead = m.gone; } if (m.kind === 'beast') { m.root.rotation.order = 'YXZ'; m.root.rotation.z = f * f * 1.45 * m.fall; m.root.position.y += dt * .5 * (m.dead < .3 ? 1 : 0); } else m.root.rotation.x = f * f * 1.5 * m.fall; m.root.position.y += (m.dead > 2.4 ? -dt * .7 : 0); if (m.dead > 4.2) { F.freeModel(m); return false; } return true; });
    }
    dispose() { this.world.dispose(); this.ents.forEach(e => e.model && F.freeModel(e.model)); }
  };
})();
