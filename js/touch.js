// Bedienung für Handy und Tablet: Steuerknüppel links, Umsehen rechts, Knöpfe, Zielhilfe, automatisches Feuern.
F.Touch = function (C) { // C: { S, g(), mode(), turn(dx, dy), tap(name, wert), pause(an), pics }
  const S = C.S, $ = id => document.getElementById(id), el = F.hud.el, V = THREE.Vector3, box = $('touch'), T = { x: 0, y: 0, sprint: false, fire: false, alt: false, jump: false, auto: false };
  const I = (p, f) => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="${f ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    fire: I('<path d="M12 2c2.6 2.4 3.6 5 3.6 8.2V15H8.400V10.200C8.400 7 9.400 4.400 12 2Z M8.400 16.500h7.200V20H8.400Z M7.400 21h9.200v1.500H7.400Z"/>', 1), claw: I('<path d="M8 3c-.5 6-2 11-5 17M14 3c-.5 6-2 12-5 18M20 4c-.5 6-2 11-5 17"/>'), alt: I('<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'), skill: I('<path d="M13 2 4 14h6l-1 8 9-12h-6Z"/>', 1),
    jump: I('<path d="M6 12l6-6 6 6M6 19l6-6 6 6"/>'), reload: I('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5"/>'), nade: I('<path d="M12 10c-3.300 0-5 2.200-5 5.500S9 22 12 22s5-3.200 5-6.500-1.700-5.500-5-5.500ZM10 10V6h4v4M14 6l4 1.500V14M10 6 8 3.500M7.500 15h9"/>'), pause: I('<path d="M8 5v14M16 5v14"/>'), run: I('<path d="M7 14l5-5 5 5M7 19l5-5 5 5M7 9l5-5 5 5"/>'),
    roar: I('<path d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20ZM12 9.500v5M9.500 12h5"/>'),
    morph: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M50 80 42 66 30 60 24 44 27 20 41 33 59 33 73 20 76 44 70 60 58 66ZM36 46 46 51 38 53ZM64 46 54 51 62 53Z"/></svg>' };
  const B = {}, mkb = (k, name, icon) => { const b = el('button'); b.dataset.k = k; b.setAttribute('aria-label', name); b.innerHTML = icon; if (k !== 'pause') b.append(el('i', 'cd')); box.append(b); return B[k] = b; };
  box.innerHTML = '<div id="stick"><i></i></div>'; const stick = $('stick'), knob = stick.firstChild, lock = el('div', 'lock'); lock.innerHTML = IC.run; box.append(lock);
  mkb('fire', 'Feuern', IC.fire); mkb('fire2', 'Feuern', IC.fire); mkb('alt', 'Zielen', IC.alt); mkb('jump', 'Springen', IC.jump); mkb('reload', 'Nachladen', IC.reload); mkb('nade', 'Granate', IC.nade).append(el('b')); mkb('roar', 'Brüllen und heilen', IC.roar); mkb('morph', 'Verwandeln', IC.morph); mkb('pause', 'Pause', IC.pause);
  const bar = el('div', 'slots'), SL = [0, 1, 2].map(i => { const b = el('button'); b.dataset.k = 's' + i; b.append(el('img'), el('span')); b.firstChild.alt = ''; bar.append(b); return b; }); box.append(bar);

  // ---------- Finger ----------
  const P = new Map(), R = () => 52 * T.k, last = {}, set = (o, k, v) => { const n = (o.dataset ? o.dataset.k : '') + k; if (last[n] !== v) { last[n] = v; return true; } return false; }, buzz = n => { if (S.vib && navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  T.buzz = buzz; T.k = 1;
  function stop() { P.clear(); T.x = T.y = 0; T.sprint = T.fire = T.jump = T.auto = false; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; box.querySelectorAll('.down').forEach(b => b.classList.remove('down')); }
  T.reset = () => { stop(); T.alt = false; };
  const held = k => [...P.values()].some(p => p.k === k);
  box.addEventListener('pointerdown', e => {
    e.preventDefault(); const [x, y] = F.pt(e), b = e.target.closest('button'), k = b && b.dataset.k; if (T.edit) { if (k && b.parentNode === box) { const l = S.lay[k] || [0, 0]; P.set(e.pointerId, { edit: k, b, x, y, l: [...l] }); grab(e); } return; }
    if (C.mode() !== 'play') return; if (k === 'pause') { C.pause(true); return; } if (!b && y < 62 && Math.abs(x - F.W / 2) < 125) { T.board(); return; } grab(e);
    if (b) {
      b.classList.add('down'); const m = C.g().me; P.set(e.pointerId, { k, b, x, y, look: !k.startsWith('s') && k !== 'jump' }); buzz(8);
      if (k === 'fire' || k === 'fire2') T.fire = true; else if (k === 'jump') T.jump = true; else if (k === 'alt') { if (m.beast) C.tap('skill', true); else { T.alt = !T.alt; if (T.alt) T.snap = .22; } } else if (k[0] === 's') { const i = +k[1]; if (m.slot === i && !m.beast) C.tap('reload', true); else { C.tap('swap', i); T.alt = false; } } else { C.tap(k, true); if (k === 'morph') T.alt = false; }
    } else if (x < F.W * .4 && !held('stick')) { const r = R(), sx = F.clamp(x, r + 8, F.W * .4), sy = F.clamp(y, r + 40, F.H - r - 8); P.set(e.pointerId, { k: 'stick', x: sx, y: sy }); T.sprint = false; stick.classList.add('on'); stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; lock.style.left = sx + 'px'; lock.style.top = sy - r * 1.95 + 'px'; move(e); }
    else P.set(e.pointerId, { k: 'look', look: true, x, y });
  });
  function grab(e) { try { box.setPointerCapture(e.pointerId); } catch (q) {} }
  function move(e) {
    const p = P.get(e.pointerId); if (!p) return; const [x, y] = F.pt(e);
    if (p.edit) { const l = S.lay[p.edit] = [p.l[0] + (x - p.x) / T.k, p.l[1] + (y - p.y) / T.k]; p.b.style.translate = `${l[0] * T.k}px ${l[1] * T.k}px`; return; }
    if (p.k === 'stick') { const r = R(); let dx = (x - p.x) / r, dy = (y - p.y) / r; T.sprint = dy < -1.25 && Math.abs(dx) < 1.1; p.lock = dy < -1.7 && Math.abs(dx) < .9; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = `translate(${dx * r}px,${dy * r}px)`; const q = l < .14 ? 0 : 1; T.x = dx * q; T.y = dy * q; return; }
    if (p.look) { const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; T.lookT = .35; const f = Math.hypot(dx, dy), a = (2.5 + Math.min(1.6, f * .07)) * (T.near ? .6 : 1) * 390 / Math.max(300, F.H); C.turn(dx * a, dy * a * .85); }
  }
  function up(e) { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (p.edit) { F.store(); return; } if (p.b) p.b.classList.remove('down'); if (p.k === 'fire' || p.k === 'fire2') T.fire = held('fire') || held('fire2'); if (p.k === 'jump') T.jump = false; if (p.k === 'stick') { stick.classList.remove('on'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; if (p.lock) { T.x = 0; T.y = -1; T.sprint = true; } else { T.x = T.y = 0; T.sprint = false; } } }
  box.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, up); box.addEventListener('contextmenu', e => e.preventDefault()); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => { if (F.touchOn) e.preventDefault(); });
  for (const n of ['touchstart', 'touchmove']) box.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // verhindert Lupe, Wischgesten und Zoom auf iOS

  // ---------- Zielhilfe und automatisches Feuern ----------
  let see = 0, pulse = false; function aim(dt) {
    const g = C.g(), m = g.me; T.near = false; T.auto = false; T.lookT = Math.max(0, (T.lookT || 0) - dt); T.snap = Math.max(0, (T.snap || 0) - dt); T.keep = Math.max(0, (T.keep || 0) - dt); if (!m.alive || g.over || m.morph) { see = 0; return; }
    const o = g.eye(m), d = g.dir(m.yaw, m.pitch), w = g.weapon(m), K = F.BEASTS[m.kind], max = m.beast ? 6 : w.melee ? 4 : Math.min(60, w.far + 8); let best = null, ba = 9;
    for (const x of g.ents) { if (!x.alive || !g.foes(m, x) || x.cloak > 0) continue; const p = new V(x.pos.x, x.pos.y + (x.beast ? .8 : 1.2), x.pos.z), v = p.clone().sub(o), l = v.length(); if (l > max) continue; const a = Math.acos(F.clamp(v.dot(d) / l, -1, 1)), lim = .1 + .7 / l; if (a > lim || a > ba || !g.world.sees(o, p) || g.smoky(o, p) && l > 2.5) continue; ba = a; best = { x, v, l, a }; }
    if (best && S.assist) { const c = .045 + .45 / best.l; T.near = best.a < c; const act = T.fire || T.alt || T.x || T.y || T.lookT > 0 || T.keep > 0, rate = T.snap > 0 && !w.scope ? 13 : T.snap > 0 ? 9 : !act ? 0 : m.beast ? 3 : T.fire || T.keep > 0 ? 2.4 : T.near ? 1.3 : .6, k = 1 - Math.exp(-rate * dt); m.yaw += F.angDiff(Math.atan2(-best.v.x, -best.v.z), m.yaw) * k; m.pitch += (Math.atan2(best.v.y, Math.hypot(best.v.x, best.v.z)) - m.pitch) * k * .7; }
    let on = false; if (S.auto && best) { if (m.beast) on = best.l < K.range + best.x.r - .1; else if (w.melee) on = best.l < 1.9; else if (!w.launch && !(w.scope && m.ads < .85)) { const h = g.hitEnt(o, g.dir(m.yaw, m.pitch), best.x); on = !!h && best.l < (w.flame ? 8.5 : w.pellets > 1 ? w.far * .65 : w.far) && !(m.reload > 0); } }
    see = on ? see + dt : 0; T.autoOn = on; if (on) T.keep = .7; if (see > .07) { if (m.beast || w.auto || w.melee) T.auto = true; else { pulse = !pulse; T.auto = pulse; } }
  }

  // ---------- Anzeige der Knöpfe ----------
  function draw() {
    const g = C.g(), m = g.me, b = m.beast, cls = (o, c, v) => { v = !!v; if (set(o, c, v)) o.classList.toggle(c, v); }, vis = (o, v) => { v = !!v; if (set(o, 'vis', v)) o.hidden = !v; };
    if (set(box, 'form', b)) { B.fire.firstChild.outerHTML = B.fire2.firstChild.outerHTML = b ? IC.claw : IC.fire; B.fire2.firstChild.outerHTML = b ? IC.claw : IC.fire; B.alt.firstChild.outerHTML = b ? IC.skill : IC.alt; B.alt.setAttribute('aria-label', b ? 'Spezialangriff' : 'Zielen'); if (b) T.alt = false; }
    vis(box, m.alive || T.edit); vis(B.reload, !b && m.slot < 2); vis(B.nade, !b); vis(B.roar, b); vis(bar, !b); vis(B.morph, !g.noMorph()); cls(B.alt, 'act', T.alt && !b); cls(stick, 'run', T.sprint); cls(lock, 'act', T.sprint); if (set(lock, 'v', held('stick') || T.sprint)) lock.style.opacity = held('stick') || T.sprint ? 1 : 0;
    const ring = (o, v) => { v = Math.round(v * 40) / 40; if (set(o, 'ring', v)) o.style.setProperty('--p', v * 100 + '%'); }; ring(B.morph, m.pulse / 100); cls(B.morph, 'ready', b || m.pulse >= F.PULSE_NEED); ring(B.alt, b ? 1 - m.cd / F.BEASTS[m.kind].cd : 0); cls(B.alt, 'wait', b && m.cd > 0); ring(B.roar, 1 - (m.roarCd || 0) / F.ROAR.cd); cls(B.roar, 'wait', m.roarCd > 0); cls(B.roar, 'heal', m.heal > 0); ring(B.reload, m.reload > 0 ? 1 - m.reload / F.WEAPONS[m.rid].reload : 0); if (set(B.nade, 'n', m.nades)) { B.nade.lastChild.textContent = m.nades; B.nade.classList.toggle('wait', !m.nades); }
    [m.prim, m.sec, 'messer'].forEach((id, i) => { const s = SL[i]; cls(s, 'act', m.slot === i); if (set(s, 'id', id)) { if (C.pics[id]) s.firstChild.src = C.pics[id]; s.setAttribute('aria-label', F.WEAPONS[id].name); } const t = i > 1 ? '' : m.slot === i && m.reload > 0 ? '…' : m.ammo[id] + ' / ' + F.WEAPONS[id].mag; if (set(s, 't', t)) s.lastChild.textContent = t; cls(s, 'low', i < 2 && m.ammo[id] <= F.WEAPONS[id].mag * .2); });
  }
  T.frame = dt => { aim(dt); draw(); };
  T.layout = () => { T.k = S.tk * F.clamp(F.H / 370, .84, 1.5); document.documentElement.style.setProperty('--k', T.k); for (const k in B) { const l = S.lay[k] || [0, 0]; B[k].style.translate = `${l[0] * T.k}px ${l[1] * T.k}px`; } };
  T.fresh = () => { for (const k in last) delete last[k]; T.reset(); T.layout(); };
  T.editing = on => { T.edit = on; stop(); document.body.classList.toggle('tedit', on); $('editbar').hidden = !on; $('pause').hidden = on; if (on) { box.hidden = false; [...box.querySelectorAll('button')].forEach(b => { b.hidden = false; }); bar.hidden = false; } for (const k in last) delete last[k]; };
  $('layout').onclick = () => T.editing(true); $('editok').onclick = () => { T.editing(false); F.store(); }; $('editreset').onclick = () => { S.lay = {}; F.store(); T.layout(); };
  return T;
};
