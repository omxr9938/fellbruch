// Alle Klänge werden zur Laufzeit erzeugt, es gibt keine Audiodateien.
F.audio = (() => {
  let ctx, out, noise;
  function init() {
    if (ctx) { ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = F.save.vol;
    out.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Wind
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = .8; g.gain.value = .05;
    l.frequency.value = .09; lg.gain.value = 170; l.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); g.connect(out); s.start(); l.start();
  }
  function dest(vol, pan) { const g = ctx.createGain(), p = ctx.createStereoPanner(); g.gain.value = vol; p.pan.value = pan; g.connect(p); p.connect(out); return g; }
  function burst(o, t, len, freq, q, type, vol, to) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(o); s.start(t, Math.random()); s.stop(t + len);
  }
  function tone(o, t, len, a, b, type, vol, att = .004) {
    const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(g); g.connect(o); s.start(t); s.stop(t + len);
  }
  const S = {
    reload: (o, t) => { burst(o, t, .04, 2400, 4, 'bandpass', .5); burst(o, t + .22, .05, 1500, 4, 'bandpass', .6); },
    empty: (o, t) => burst(o, t, .03, 3200, 6, 'bandpass', .5),
    step: (o, t) => burst(o, t, .09, 850, .8, 'bandpass', .3, 300),
    paw: (o, t) => { burst(o, t, .1, 380, .8, 'lowpass', .55, 100); },
    claw: (o, t) => burst(o, t, .2, 700, 1.4, 'bandpass', .8, 3200),
    flesh: (o, t) => { burst(o, t, .14, 1300, .8, 'lowpass', .9, 180); tone(o, t, .1, 120, 45, 'triangle', .6); },
    hit: (o, t) => tone(o, t, .06, 1500, 1100, 'sine', .3),
    head: (o, t) => { tone(o, t, .09, 2100, 1700, 'sine', .35); tone(o, t + .04, .1, 2700, 2300, 'sine', .25); },
    kill: (o, t) => { tone(o, t, .12, 620, 610, 'triangle', .35); tone(o, t + .1, .22, 930, 920, 'triangle', .35); },
    hurt: (o, t) => { tone(o, t, .15, 170, 70, 'sawtooth', .35); burst(o, t, .1, 600, 1, 'lowpass', .5); },
    boom: (o, t) => { burst(o, t, 1, 1300, .4, 'lowpass', 1.6, 60); tone(o, t, .5, 95, 25, 'sine', 1.4); },
    slam: (o, t) => { burst(o, t, .6, 500, .5, 'lowpass', 1.5, 50); tone(o, t, .45, 80, 24, 'sine', 1.5); },
    morph: (o, t) => { for (const d of [1, 1.013, .5]) tone(o, t, 1, 75 * d, 185 * d, 'sawtooth', .28, .25); burst(o, t, .8, 260, 2, 'bandpass', 1.1, 1100); for (let i = 0; i < 5; i++) burst(o, t + .08 * i, .04, 1700, 5, 'bandpass', .6); },
    unmorph: (o, t) => { tone(o, t, .5, 190, 60, 'sawtooth', .25, .03); burst(o, t, .4, 1200, 1, 'lowpass', .4, 150); },
    ice: (o, t) => { for (let i = 0; i < 9; i++) { burst(o, t + i * .035, .12, 3500 + Math.random() * 3000, 7, 'bandpass', .8); tone(o, t + i * .035, .15, 1800 + Math.random() * 1500, 900, 'triangle', .1); } burst(o, t, .5, 500, .6, 'lowpass', .9, 90); },
    zap: (o, t) => { for (let i = 0; i < 6; i++) burst(o, t + i * .03, .05, 6000 - i * 500, 1, 'highpass', .8); tone(o, t, .25, 1400, 60, 'sawtooth', .5); burst(o, t + .05, 1.1, 700, .4, 'lowpass', 1.1, 50); },
    howl: (o, t) => { for (const d of [1, 1.006, 1.5]) { tone(o, t, .7, 210 * d, 430 * d, 'triangle', .2, .3); tone(o, t + .6, 1.5, 430 * d, 260 * d, 'triangle', .2, .08); } },
    roar: (o, t) => { for (const d of [1, 1.03, .51, 1.52]) { tone(o, t, .5, 80 * d, 165 * d, 'sawtooth', .3, .12); tone(o, t + .32, 1.1, 165 * d, 62 * d, 'sawtooth', .3, .06); } for (let i = 0; i < 16; i++) burst(o, t + .05 + i * .068, .09, 420 + Math.sin(i * .25) * 380, 1.6, 'bandpass', .75); burst(o, t + .1, 1.4, 900, .5, 'lowpass', .8, 140); },
    fog: (o, t) => burst(o, t, .8, 3000, .7, 'bandpass', .5, 350),
    leap: (o, t) => { tone(o, t, .35, 95, 210, 'sawtooth', .35, .03); burst(o, t, .3, 500, 1, 'bandpass', .5, 1700); },
    zone: (o, t) => { tone(o, t, .3, 392, 392, 'triangle', .25, .02); tone(o, t + .16, .5, 587, 587, 'triangle', .25, .02); },
    medal: (o, t) => { burst(o, t, .1, 2600, 2, 'bandpass', .5, 900); for (const [d, f] of [[0, 523], [.07, 659], [.14, 1046]]) { tone(o, t + d, .32, f, f, 'triangle', .3); tone(o, t + d, .2, f * 2, f * 2, 'sine', .12); } },
    ui: (o, t) => tone(o, t, .05, 420, 520, 'triangle', .15),
  };
  function shot([l, f, v, a, b, r], pump) { return (o, t) => { const k = .96 + Math.random() * .08; burst(o, t, .012, 5200, .5, 'highpass', v * .7); burst(o, t, l, f * k, .55, 'lowpass', v, f * .12); tone(o, t, l * .55 + .04, a * k, b, 'triangle', v * .85); burst(o, t + .03, .25 + r, f * .32, .4, 'lowpass', v * r * .5, 90); if (pump) { burst(o, t + .4, .05, 2500, 3, 'bandpass', .3); burst(o, t + .54, .05, 1900, 3, 'bandpass', .3); } }; }
  for (const [id, w] of Object.entries(F.WEAPONS)) if (w.snd) S[id] = shot(w.snd, w.pump || w.bolt);
  S.messer = S.swish = (o, t) => burst(o, t, .13, 1400, 1.2, 'bandpass', .5, 4200); S.hiss = (o, t) => burst(o, t, 1.6, 4200, .6, 'highpass', .35);
  function play(name, vol = 1, pan = 0) { if (!ctx || ctx.state !== 'running' || vol < .02) return; S[name](dest(vol, F.clamp(pan, -1, 1)), ctx.currentTime); }
  function at(name, p, vol = 1) { // räumlich, relativ zur Kamera
    const c = F.camera; if (!c || !ctx) return; const dx = p.x - c.position.x, dz = p.z - c.position.z, d = Math.hypot(dx, p.y - c.position.y, dz);
    const yaw = c.rotation.y, side = d > .5 ? (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d : 0;
    play(name, vol / (1 + d * d * .012), side * .8);
  }
  // Ansager: Stimme des Geräts, tief und knapp. Ohne passende Stimme bleibt es beim Klang.
  let stimme; function say(text) { const s = window.speechSynthesis; if (!s || !F.save.voice || !F.save.vol) return; if (!stimme) { const v = s.getVoices().filter(q => /^en/i.test(q.lang)); stimme = v.find(q => /daniel|david|guy|mark|male|alex|fred/i.test(q.name) && !/female/i.test(q.name)) || v[0]; if (!stimme) return; } const u = new SpeechSynthesisUtterance(text); u.voice = stimme; u.lang = stimme.lang; u.pitch = .55; u.rate = 1.1; u.volume = F.save.vol; s.cancel(); s.speak(u); }
  if (window.speechSynthesis) speechSynthesis.getVoices();
  return { init, play, at, say, volume: v => { if (out) out.gain.value = v; } };
})();
