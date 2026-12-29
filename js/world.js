// Karten, Kollision, Strahlentest und Texturen.
(() => {
  const HALF = 32, CELL = 4, GN = HALF * 2 / CELL;
  F.HALF = HALF;
  // Material -> [Foto-Set, Meter pro Kachel, Optionen]
  const MAT = { snow: ['snow_02', 3.4], concrete: ['concrete_wall_008', 3.6], brick: ['medieval_red_brick', 2.6, { color: 0xe0d0ca }], wood: ['weathered_plank_siding', 2.3], floor: ['old_planks_02', 2], cont: ['container_side', 2.6], roof: ['corrugated_iron_02', 2.4], plate: ['metal_plate', 1.7], rust: ['green_metal_rust', 2.4], haz: [0, 1], farbe: [0, 1], panel: [0, 3], tan: [0, 3], glas: [0, 2.4] };
  const SUN = [-.62, .74, -.26], SV = `vec3(${SUN.map(v => v.toFixed(3))})`; // Sonne steht seitlich, damit kein Team ins Gegenlicht schaut
  const NOISE = `float gh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`;
  // Leichter Dunst mit Streulicht in Sonnenrichtung, gilt für alle Materialien
  const C = THREE.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vFW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z; vFW=mvPosition.xyz*mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; varying vec3 vFW; uniform float fogDensity;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG\nfloat fD=length(vFW),fY=cameraPosition.y+vFW.y; float fF=(1.-exp(-fogDensity*fogDensity*fD*fD))*mix(1.,.45,smoothstep(2.,26.,fY)); float fS=max(dot(vFW/max(fD,.001),${SV}),0.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(.92+.3*fS*fS*fS),fF);\n#endif`;
  const HELL = { wood: '2.1,1.95,1.75', concrete: '1.4,1.32,1.24', brick: '1.45,1.3,1.2', floor: '1.6,1.5,1.35', roof: '1.5,1.5,1.5', rust: '1.5,1.5,1.4' }; // Fotos sind für Mittagslicht zu dunkel aufgenommen
  let hazT; const hazTex = () => { if (hazT) return hazT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ffc400'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#15161a'; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 64); x.lineTo(o + 32, 64); x.lineTo(o + 96, 0); x.lineTo(o + 64, 0); x.fill(); } hazT = new THREE.CanvasTexture(c); hazT.wrapS = hazT.wrapT = THREE.RepeatWrapping; hazT.colorSpace = THREE.SRGBColorSpace; hazT.anisotropy = 8; return hazT; };
  // Selbst gemalte Oberflächen fürs Hochhausdach: Metallplatten, Technikhaus, Glasfelder
  const gem = {}; function gemalt(k) {
    if (gem[k]) return gem[k]; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), R = Math.random, box = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
    if (k === 'glas') { box(0, 0, N, N, '#d9e4e2'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = x.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128), v = R() * 18; g.addColorStop(0, `rgb(${190 + v},${214 + v},${176 + v})`); g.addColorStop(.5, `rgb(${128 + v},${166 + v},${112 + v})`); g.addColorStop(1, `rgb(${92 + v},${128 + v},${80 + v})`); x.fillStyle = g; x.fillRect(i * 128 + 7, j * 128 + 7, 114, 114); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(i * 128 + 14, j * 128 + 60); x.lineTo(i * 128 + 60, j * 128 + 14); x.lineTo(i * 128 + 84, j * 128 + 14); x.lineTo(i * 128 + 14, j * 128 + 84); x.fill(); } }
    else {
      const [A, B, L, H] = k === 'tan' ? ['#c98a4e', '#b87a42', '#5d3a1e', '#efc08c'] : ['#c3c8b4', '#b2b8a5', '#5a6054', '#eef0e2'], fug = (a, b, w, h, f) => { box(a, b, w, h, f); x.strokeStyle = L; x.lineWidth = 5; x.strokeRect(a, b, w, h); x.strokeStyle = H; x.lineWidth = 3; x.beginPath(); x.moveTo(a + 5, b + h - 5); x.lineTo(a + 5, b + 5); x.lineTo(a + w - 5, b + 5); x.stroke(); };
      fug(0, 0, 300, 330, A); fug(300, 0, 212, 160, B); fug(300, 160, 212, 170, A); fug(0, 330, 170, 182, B); fug(170, 330, 342, 182, A); for (let i = 0; i < 6; i++) box(332, 190 + i * 19, 148, 9, L); if (k === 'tan') { box(40, 60, 90, 130, '#3a2a1c'); box(48, 68, 74, 114, '#9fd6dc'); box(165, 60, 90, 130, '#3a2a1c'); box(173, 68, 74, 114, '#9fd6dc'); } else { x.strokeStyle = L; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 230); x.lineTo(90, 230); x.lineTo(150, 170); x.lineTo(300, 170); x.stroke(); }
      x.fillStyle = L; for (const [a, b] of [[14, 14], [286, 14], [14, 316], [286, 316], [184, 346], [498, 346], [184, 498], [498, 498], [314, 14], [498, 14]]) { x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); } for (let i = 0; i < 46; i++) { const a = R() * N, h = 30 + R() * 120, b = R() * N, g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, 'rgba(50,40,26,.2)'); g.addColorStop(1, 'rgba(50,40,26,0)'); x.fillStyle = g; x.fillRect(a, b, 2 + R() * 8, h); }
    }
    const t = gem[k] = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function worldMat(k, snow) { // Fotomaterial mit leichter großflächiger Verwitterung, auf der Winterkarte mit Reif
    if (k === 'haz' || k === 'farbe') return new THREE.MeshStandardMaterial({ map: k === 'haz' ? hazTex() : null, vertexColors: true, roughness: .55 });
    if (k === 'panel' || k === 'tan' || k === 'glas') return new THREE.MeshStandardMaterial({ map: gemalt(k), vertexColors: true, roughness: k === 'glas' ? .18 : .6, metalness: k === 'glas' ? .25 : .1 });
    const [n, , o] = MAT[k], m = F.pbr(n, { vertexColors: true, ...o }); m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;vWn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;\n' + NOISE).replace('#include <map_fragment>', '#include <map_fragment>\n' + (k === 'cont' ? 'diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.33)))*3.6;' : '') + `vec2 wq=abs(vWn.y)>.5?vWp.xz:vec2(vWp.x+vWp.z,vWp.y); float w1=gn(wq*.45)*.6+gn(wq*1.9)*.4,st=gn(vec2(wq.x*5.,wq.y*.35)); diffuseColor.rgb*=vec3(${HELL[k] || '1.,1.,1.'})*(.86+.3*w1); ` + (k === 'snow' ? '' : `if(abs(vWn.y)<.5){ diffuseColor.rgb*=mix(1.,.72,smoothstep(.55,.85,st)*.7); float wet=smoothstep(.9,.0,vWp.y+w1*.6-.25); diffuseColor.rgb*=1.-.28*wet; }`+(snow ? ` float fr=smoothstep(.62,.8,w1+vWn.y*.25)*smoothstep(-.2,.6,vWn.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.79,.85),fr*.55);` : ''))); }; m.customProgramCacheKey = () => 'w' + (k === 'cont' ? 1 : k === 'snow' ? 2 : 0) + k + (snow ? 's' : ''); return m;
  }

  // ---------- Kartenbau: alles punktsymmetrisch, damit beide Teams gleiche Wege haben ----------
  function builder(W) {
    const add = (x0, y0, z0, x1, y1, z1, mat, tint = 0xffffff) => W.boxes.push({ x0, y0, z0, x1, y1, z1, mat, tint });
    const sym = (x0, y0, z0, x1, y1, z1, mat, tint) => { add(x0, y0, z0, x1, y1, z1, mat, tint); add(-x1, y0, -z1, -x0, y1, -z0, mat, tint); };
    // Wand mit Öffnungen [von, bis, unten, oben] entlang der langen Seite
    const wall = (x0, z0, x1, z1, y0, y1, mat, ops = [], tint) => {
      const alongX = x1 - x0 > z1 - z0, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1;
      const put = (a, b, lo, hi) => { if (b > a && hi > lo) alongX ? sym(a, lo, z0, b, hi, z1, mat, tint) : sym(x0, lo, a, x1, hi, b, mat, tint); };
      let c = a0; for (const [a, b, lo, hi] of ops) { put(c, a, y0, y1); put(a, b, y0, lo); put(a, b, hi, y1); c = b; } put(c, a1, y0, y1);
    };
    const stairs = (x, z, dx, dz, w, n, top, mat) => { // steigt ab ab (x,z) in Richtung dx/dz
      for (let i = 0; i < n; i++) { const h = top - .5 * i; if (dx) { const a = dx > 0 ? x + i : x - i - 1; sym(a, 0, z, a + 1, h, z + w, mat); } else { const a = dz > 0 ? z + i : z - i - 1; sym(x, 0, a, x + w, h, a + 1, mat); } }
    };
    // Glatte Rampe: begehbar sind unsichtbare Stufen, gezeichnet wird eine schräge Fläche (siehe mesh)
    const ramp = (x, z, dx, w, n, top, mat, tint = 0xffffff) => { const r = top / n; for (let i = 0; i < n; i++) { const a = dx > 0 ? x + i : x - i - 1; sym(a, 0, z, a + 1, top - r * (i + .5), z + w, 'ramp'); } for (const s of [1, -1]) W.ramps.push({ x: x * s, e: (x + dx * n) * s, z0: s > 0 ? z : -z - w, z1: s > 0 ? z + w : -z, top, mat, tint }); };
    // Nur gemalt, ohne Kollision: Warnstreifen und Teamfarben. Rot liegt auf der Seite von Team 0, Blau gegenüber
    const deco = (x0, y0, z0, x1, y1, z1, tint) => { const [A, B] = tint === 'team' ? [0xe2331c, 0x1f6fe0] : [tint, tint], m = tint === 'haz' ? 'haz' : 'farbe', c = v => m === 'haz' ? 0xffffff : v; W.deco.push({ x0, y0, z0, x1, y1, z1, mat: m, tint: c(A) }, { x0: -x1, y0, z0: -z1, x1: -x0, y1, z1: -z0, mat: m, tint: c(B) }); };
    // Achteckiger Tank: drei unsichtbare Kästen halten auf, gezeichnet wird ein Achteck mit Haube
    const tank = (x, z, q, h) => { for (const [a, b] of [[1, .42], [.42, 1], [.76, .76]]) sym(x - q * a, 0, z - q * b, x + q * a, h, z + q * b, 'ramp'); for (const [i, s] of [[6, 1], [4, 1], [2, 1], [5, -1], [3, -1], [1, -1]]) W.boxes[W.boxes.length - i].mid = { x: x * s, z: z * s }; W.tanks.push([x, z, q, h], [-x, -z, q, h]); };
    return { add, sym, wall, stairs, ramp, deco, tank };
  }
  // Licht für alle Karten: klarer Himmel, warme Sonne, kaum Dunst
  const TAG = { fogD: .0021, fog: 0xa9c4e4, moon: 0xfff2dc, moonLight: 0xfff0d6, sun: 4.6, env: .7, hemi: [0xe2ecff, 0xb4a88a], amb: 1.7, expo: 1.35, ray: 0, gain: 1 };
  F.MAPS = {
    dachgarten: {
      name: 'Dachgarten', text: 'Verwilderter Garten über der Stadt. Brunnenhaus, Gewächshäuser und hölzerne Wassertürme.',
      ground: 'dach', ...TAG, sun: 4.2, hemi: [0xe6f0ff, 0xb9b6ac], fog: 0xa6d2f2,
      props: [['old_military_crate', -12.6, 0, 9.4, .5], ['portable_generator', -26.4, 0, 13.6, 1.57], ['Barrel_02', -9.2, 0, 23, 0], ['Barrel_02', -9.8, 0, 23.5, 2], ['barrel_03', -9.1, 0, 23.8, 1], ['metal_jerrycan_green', 13.2, 0, 22.4, .4], ['metal_jerrycan_green', 12.8, 0, 22.8, 2.2]],
      zones: [[-19, 16], [-21, -5], [0, 0], [21, 5], [19, -16]], cam: [-4, 23],
      build(b) {
        // Brunnenhaus in der Mitte: Durchgang unten, Terrasse oben, zwei Auffahrten
        b.wall(-5, -5, 5, -4, 0, 3, 'brick', [[-4, -3, 1.1, 2.1], [-1.5, 1.5, 0, 2.6], [3, 4, 1.1, 2.1]]); b.sym(-5, 0, -4, -4, 3, 4, 'brick'); b.sym(-5, 3, -5, 5, 3.3, 0, 'plate'); b.ramp(5, -2, 1, 4, 10, 3.3, 'brick');
        b.sym(-3.4, 3.3, -5, 3.4, 4.2, -4.6, 'brick'); b.sym(4.6, 3.3, -3.4, 5, 4.2, -2, 'brick'); b.sym(4.6, 3.3, 2, 5, 4.2, 3.4, 'brick'); b.tank(5, 5, 1.25, 4.9); b.tank(-5, 5, 1.25, 4.9); b.sym(-4, 0, -1, -3, 1, 0, 'crate');
        // Gärtnerhaus mit begehbarem Dach
        b.wall(-24, 12, -14, 13, 0, 2.7, 'wood', [[-22, -20, 1.1, 2], [-18, -16, 1.1, 2]]); b.wall(-24, 19, -14, 20, 0, 2.7, 'wood', [[-20, -18, 0, 2.4]]); b.wall(-24, 13, -23, 19, 0, 2.7, 'wood', [[15, 17, 0, 2.4]]); b.wall(-15, 13, -14, 19, 0, 2.7, 'wood', [[14, 16, 0, 2.4]]); b.sym(-24, 2.7, 12, -14, 3, 20, 'plate'); b.ramp(-14, 17, 1, 3, 9, 3, 'glas');
        b.sym(-24, 3, 12, -14, 3.9, 12.4, 'wood'); b.sym(-24, 3, 12.4, -23.6, 3.9, 20, 'wood'); b.sym(-20, 3, 15, -18, 4, 16, 'crate'); b.sym(-22.6, 3, 17.4, -20.8, 4.4, 19, 'brick');
        // Wassertürme
        for (const x of [18.9, 26.8]) for (const z of [11.5, 19.5]) b.tank(x, z, 2, 3.1);
        // Gewächshaus: Glasschräge, von unten her begehbar
        b.ramp(-21, 1, -1, 6, 8, 3.2, 'glas'); b.ramp(-12, -14, 1, 5, 7, 2.6, 'glas'); b.sym(-14, 0, -14, -12, 2.6, -9, 'brick');
        // Deckung
        b.sym(-3, 0, 9, 3, 1, 10, 'barrier'); b.sym(-13, 0, 6, -10, 1, 7, 'barrier'); b.sym(9, 0, 6, 11, 2, 8, 'crate'); b.sym(28, 0, 3, 30, 1, 5, 'crate'); b.sym(28, 1, 3, 29, 2, 5, 'crate'); b.sym(-28, 0, 8, -26, 1, 10, 'crate'); b.sym(17, 0, 25, 23, 2.6, 28, 'brick'); b.sym(-14, 0, 23, -13, 3, 28, 'brick'); b.sym(-22, 0, 25, -18, 1.4, 27, 'crate');
      },
      paint(b) {
        b.deco(-24.03, 2.7, 11.96, -13.97, 3, 12.02, 'team'); b.deco(-24.03, 2.7, 19.98, -13.97, 3, 20.04, 'team'); b.deco(-20.2, 0, 19.98, -20, 2.4, 20.03, 0x3f5f34); b.deco(-18, 0, 19.98, -17.8, 2.4, 20.03, 0x3f5f34); b.deco(-5.03, 3, -5.03, 5.03, 3.3, -4.98, 0x3f5f34); b.deco(-5.03, 3, -5, -4.98, 3.3, 0, 0x3f5f34); b.deco(4.98, 3, -5, 5.03, 3.3, -2, 0x3f5f34);
        b.deco(16.97, 1.9, 24.97, 23.03, 2.2, 28.03, 'team'); b.deco(-14.03, 2.2, 22.97, -12.97, 2.5, 28.03, 'team'); b.deco(-14.03, 2.2, -14.03, -11.97, 2.5, -8.97, 0x5f8f3a);
      },
      extra(G, T) {
        // Mondmosaik auf der Terrasse
        const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); for (let r = 250; r > 20; r -= 22) for (let i = 0, n = Math.max(8, r / 4 | 0); i < n; i++) { const v = Math.random() * 26; x.fillStyle = r > 206 ? `rgb(${70 + v},${92 + v},${66 + v})` : `rgb(${36 + v},${44 + v},${74 + v})`; x.beginPath(); x.arc(256, 256, r, i / n * 6.2832 + .01, (i + 1) / n * 6.2832 - .01); x.arc(256, 256, r - 19, (i + 1) / n * 6.2832 - .01, i / n * 6.2832 + .01, true); x.fill(); } x.fillStyle = '#efe6c4'; x.beginPath(); x.arc(246, 256, 128, .9, 5.38); x.arc(312, 256, 106, 4.75, 1.53, true); x.fill();
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.CircleGeometry(3.9, 40), new T.MeshStandardMaterial({ map: t, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 3.312; m.receiveShadow = true; G.add(m);
        // Leuchttafeln am Dachrand
        const d = document.createElement('canvas'); d.width = 1024; d.height = 256; const y = d.getContext('2d'), g = y.createLinearGradient(0, 0, 1024, 256); g.addColorStop(0, '#1a1410'); g.addColorStop(.5, '#6e2c14'); g.addColorStop(1, '#1a1410'); y.fillStyle = g; y.fillRect(0, 0, 1024, 256); y.strokeStyle = 'rgba(255,190,120,.3)'; y.lineWidth = 3; for (let i = 0; i < 9; i++) { y.beginPath(); y.arc(170, 128, 30 + i * 26, -.9, 1.1); y.stroke(); } y.fillStyle = '#fff0dc'; y.font = 'italic 900 150px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText('FELLBRUCH', 560, 136);
        const u = new T.CanvasTexture(d); u.colorSpace = T.SRGBColorSpace; u.anisotropy = 8; const st = new T.MeshStandardMaterial({ color: 0x59605c, metalness: .5, roughness: .5 }); for (const s of [1, -1]) { const q = new T.Group(), f = new T.Mesh(new T.BoxGeometry(12.4, 3.4, .3), st), n = new T.Mesh(new T.PlaneGeometry(12, 3), new T.MeshBasicMaterial({ map: u })), n2 = n.clone(); f.position.y = 3.6; n.position.set(0, 3.6, .16); n2.position.set(0, 3.6, -.16); n2.rotation.y = Math.PI; q.add(f, n, n2); for (const a of [-4.5, 4.5]) { const k = new T.Mesh(new T.BoxGeometry(.3, 2.2, .3), st); k.position.set(a, 1.1, 0); q.add(k); } q.position.set(-17 * s, 0, 32.9 * s); q.rotation.y = s > 0 ? Math.PI : 0; G.add(q); }
        // Antennen mit Warnlicht
        for (const s of [1, -1]) { const k = new T.Mesh(new T.CylinderGeometry(.05, .13, 9, 8), st); k.position.set(5 * s, 9, 5 * s); G.add(k); const b = new T.Sprite(new T.SpriteMaterial({ map: F.glowTex(), color: 0xff3020, blending: T.AdditiveBlending, depthWrite: false })); b.scale.setScalar(2); b.position.set(5 * s, 13.5, 5 * s); b.onBeforeRender = () => { b.material.opacity = .25 + .75 * Math.max(0, Math.sin(F.time.value * 2.4 + s)) ** 4; }; G.add(b); }
      },
      lamps: [[0, 2.7, -2.5, 0xffe2c0, 30], [0, 2.7, 2.5, 0xffe2c0, 30], [-19, 2.4, 16, 0xffe2c0, 26], [19, 2.4, -16, 0xffe2c0, 26]],
    },
    talsperre: {
      wall: 'concrete', name: 'Talsperre', text: 'Betonhof mit Turbinenhalle. Lange Sichtlinien, offenes Dach.',
      ground: 'schnee', ...TAG, sun: 3.4, amb: 1.3, hemi: [0xdbe8ff, 0xc8d0dc], props: [['portable_generator', -11.2, 0, -4.2, 1.6], ['Barrel_02', 8.6, 0, -8, 0], ['Barrel_02', 9.2, 0, -7.6, 2], ['barrel_03', 8.1, 0, -7.6, 1], ['metal_jerrycan_green', -10.5, 0, -8, .4], ['metal_jerrycan_green', -10.1, 0, -7.7, 2.4], ['old_military_crate', -13.2, 0, -14.8, .3], ['old_military_crate', -21.2, 0, -11.9, 1.9], ['barrel_03', -29, 0, -12, 0], ['Barrel_02', -29.5, 0, -11.4, 1], ['old_military_crate', -25, 0, 12, 1.2], ['namaqualand_boulder_03', 29.6, 0, -27, 1]],
      zones: [[-22, -3], [-17, -26], [0, 0], [17, 26], [22, 3]], cam: [-3, 21],
      build(b) {
        b.wall(-10, -7, 10, -6, 0, 6, 'brick', [[-8, -4, 3.9, 5.4], [-2, 2, 0, 2.7], [4, 8, 1.1, 2.6]]);
        b.wall(-10, -6, -9, 6, 0, 6, 'brick', [[-2, 2, 0, 2.7]]);
        b.sym(-10, 6, -7, 10, 6.4, -2, 'concrete'); b.sym(-10, 6, -2, -5, 6.4, 0, 'concrete'); b.sym(-10, 6, 0, -5, 6.4, 2, 'concrete');
        b.sym(-9, 2.7, -6, 3, 3, -4, 'plate'); b.stairs(3, -6, 1, 0, 2, 5, 2.5, 'plate');
        b.sym(-6, 0, -2, -4, 1.6, 0, 'rust', 0xffffff); b.sym(-5.7, 1.6, -1.7, -4.3, 2.2, -.3, 'rust', 0xffffff);
        b.sym(-28, 0, -16, -22, 2.6, -13, 'cont', 0xd23a1e); b.sym(-27, 2.6, -16, -21, 5.2, -13, 'cont', 0x2272c8);
        b.sym(-14, 0, -22, -11, 2.6, -16, 'cont', 0xf0a81c); b.sym(8, 0, -22, 11, 2.3, -17, 'rust', 0xffffff); b.sym(8, 0, -17, 11, 1.5, -15, 'rust', 0xffffff);
        b.sym(-6, 0, -14, -4, 1, -12, 'crate'); b.sym(-5, 1, -14, -4, 2, -13, 'crate'); b.sym(-3, 0, -18, 3, 1, -17, 'barrier');
        b.wall(-27, 8, -17, 9, 0, 3.2, 'concrete', [[-24, -21, 0, 2.6], [-20, -18, 1.1, 2.2]]);
        b.wall(-27, 16, -17, 17, 0, 3.2, 'concrete', [[-26, -24, 1.1, 2.2], [-22, -19, 0, 2.6]]);
        b.sym(-27, 0, 9, -26, 3.2, 16, 'concrete'); b.sym(-18, 0, 9, -17, 3.2, 16, 'concrete');
        b.sym(-27, 3.2, 8, -17, 3.5, 17, 'concrete'); b.stairs(-17, 8, 0, 1, 2, 6, 3, 'concrete');
        b.sym(-27, 3.5, 8, -26, 4.4, 17, 'brick'); b.sym(-23, 0, 12, -21, 1, 13, 'crate');
        b.sym(-27, 0, -7, -26, 1, -3, 'barrier'); b.sym(-18, 0, -4, -17, 1, 0, 'barrier'); b.sym(-23, 0, 2, -20, 1, 3, 'crate');
        b.sym(13, 0, -13, 15, 8, -11, 'concrete'); b.sym(-15, 0, -7, -14, 2.4, -2, 'brick'); b.sym(20, 0, -24, 24, 1, -23, 'barrier'); b.sym(-22, 0, -23, -20, 1, -21, 'crate'); b.sym(-21, 1, -23, -20, 2, -22, 'crate');
      },
      paint(b) { b.deco(-10.03, 5.4, -7.03, 10.03, 6.4, -6.98, 0xf0a81c); b.deco(-2.2, 0, -7.04, -2, 2.7, -6.98, 'haz'); b.deco(2, 0, -7.04, 2.2, 2.7, -6.98, 'haz'); b.deco(-2.2, 2.7, -7.04, 2.2, 2.95, -6.98, 'haz'); b.deco(-27.03, 3.2, 16.98, -17, 3.5, 17.04, 'team'); b.deco(-27.03, 3.2, 7.96, -17, 3.5, 8.02, 'team'); b.deco(12.97, 6.4, -13.03, 15.03, 7.2, -10.97, 0xe2331c); b.deco(12.97, 5.6, -13.03, 15.03, 6.4, -10.97, 0xf4f4f0); b.deco(12.97, 0, -13.03, 15.03, .6, -10.97, 'haz'); },
      lamps: [[-6, 5.2, 2, 0xffc690, 46], [6, 5.2, -2, 0xffc690, 46], [-16, 5, -10, 0xffcfa0, 62], [16, 5, 10, 0xffcfa0, 62], [-22, 2.8, 13, 0xffd6ac, 20], [22, 2.8, -13, 0xffd6ac, 20]],
    },
    saegewerk: {
      name: 'Sägewerk', text: 'Zwei Scheunen, Holzstapel, Verladerampe. Eng und bissig.',
      ground: 'weg', ...TAG, props: [['tree_stump_01', -29, .1, 24, 1], ['tree_stump_01', 9, .1, -26, 2.4], ['old_military_crate', -13.5, 0, -6.6, .3], ['Barrel_02', -14.4, 0, .4, 0], ['Barrel_02', -14.3, 0, 1.1, 2], ['barrel_03', -14.4, 0, -8.5, 1], ['metal_jerrycan_green', 4.2, 1.5, -2.4, .7], ['portable_generator', -7.2, 0, -2.5, 1.57], ['namaqualand_boulder_03', -30, 0, -26, 2]],
      zones: [[-18, -1], [-17, -26], [0, 0], [17, 26], [18, 1]], cam: [-4, 23],
      build(b) {
        b.sym(-6, 0, -4, 6, 1.5, 0, 'floor'); b.sym(-2, 0, -6, 2, .5, -5, 'wood'); b.sym(-2, 0, -5, 2, 1, -4, 'wood');
        b.sym(-6, 1.5, -4, -5, 5, -3, 'wood'); b.sym(5, 1.5, -4, 6, 5, -3, 'wood'); b.sym(-7, 5, -5, 7, 5.3, 0, 'roof', 0x4f8fc4);
        b.sym(-5, 1.5, -1, -3, 2.6, 1, 'rust', 0xffffff);
        b.wall(-27, -10, -15, -9, 0, 6, 'wood', [[-23, -20, 0, 2.7], [-18, -16, 1.1, 2.4]]);
        b.wall(-27, 3, -15, 4, 0, 6, 'wood', [[-25, -23, 3.9, 5.2], [-22, -19, 0, 2.7]]);
        b.wall(-16, -9, -15, 3, 0, 6, 'wood', [[-5, -1, 0, 2.7]]); b.sym(-27, 0, -9, -26, 6, 3, 'wood');
        b.sym(-28, 6, -11, -20, 6.3, 5, 'roof', 0xd8553a); b.sym(-17, 6, -11, -14, 6.3, 5, 'roof', 0xd8553a);
        b.sym(-26, 2.7, -9, -21, 3, 3, 'floor'); b.stairs(-21, -9, 1, 0, 2, 5, 2.5, 'wood');
        b.sym(-25, 0, -5, -23, 1, -3, 'logs');
        b.sym(-14, 0, -18, -8, 2.4, -16, 'logs'); b.sym(6, 0, -17, 12, 2.4, -15, 'logs'); b.sym(-3, 0, -13, 3, 1, -12, 'logs');
        b.sym(-28, 0, -20, -22, 2.4, -17, 'logs'); b.sym(-27, 2.4, -19.5, -23, 3.9, -17.5, 'logs');
        b.sym(-11, 0, 14, -8, 8, 17, 'cont', 0xe0641c); b.sym(-12, 0, 6, -11, 1, 11, 'wood'); b.sym(-24, 0, 10, -18, 2.4, 13, 'cont', 0x2f8f56);
        b.sym(-12, 0, -10, -10, 1, -8, 'crate'); b.sym(18, 0, -23, 20, 1, -21, 'crate'); b.sym(19, 1, -23, 20, 2, -22, 'crate'); b.sym(-2, 0, -21, 0, 2, -20, 'logs');
      },
      paint(b) { b.deco(-6.03, 1.2, -4.04, -2, 1.5, -3.98, 'haz'); b.deco(2, 1.2, -4.04, 6.03, 1.5, -3.98, 'haz'); b.deco(-6.04, 1.2, -4, -5.98, 1.5, 0, 'haz'); b.deco(5.98, 1.2, -4, 6.04, 1.5, 0, 'haz'); b.deco(-27.03, 5.5, 3.98, -14.98, 6, 4.04, 'team'); b.deco(-27.03, 5.5, -10.04, -14.98, 6, -9.98, 'team'); },
      lamps: [[0, 4.6, 0, 0xffbe78, 90], [-18, 5.2, -4, 0xffa862, 60], [18, 5.2, 4, 0xffa862, 60], [-6, 5, -20, 0xffc890, 60], [6, 5, 20, 0xffc890, 60]],
    },
  };

  F.World = class {
    constructor(id) {
      this.def = F.MAPS[id]; this.boxes = []; this.ramps = []; this.deco = []; this.tanks = []; this.group = new THREE.Group();
      const bd = builder(this); this.def.build(bd); if (this.def.paint) this.def.paint(bd);
      this.grid = Array.from({ length: GN * GN }, () => []);
      for (const b of this.boxes) for (let i = this.ci(b.x0); i <= this.ci(b.x1 - .001); i++) for (let k = this.ci(b.z0); k <= this.ci(b.z1 - .001); k++) this.grid[k * GN + i].push(b);
      this.mesh(); this.scenery(); this.nav = new F.Nav(this);
    }
    ci(v) { return F.clamp(Math.floor((v + HALF) / CELL), 0, GN - 1); }
    // Erste überlappende Box oder null
    hit(x, y, z, r, h) {
      const i0 = this.ci(x - r), i1 = this.ci(x + r), k0 = this.ci(z - r), k1 = this.ci(z + r);
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) for (const b of this.grid[k * GN + i])
        if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 && y < b.y1) return b;
      return null;
    }
    ray(o, d, max) {
      let t = max, n = null;
      if (d.y < -1e-6) { const g = -o.y / d.y; if (g < t && !(this.def.ground === 'dach' && Math.max(Math.abs(o.x + d.x * g), Math.abs(o.z + d.z * g)) > HALF + 1)) { t = g; n = [0, 1, 0]; } }
      for (const b of this.boxes) {
        let a = 0, z = t, ax = -1, s = 0;
        const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z], L = [b.x0, b.y0, b.z0], H = [b.x1, b.y1, b.z1]; let ok = true;
        for (let i = 0; i < 3; i++) {
          if (Math.abs(D[i]) < 1e-9) { if (O[i] < L[i] || O[i] > H[i]) { ok = false; break; } continue; }
          let p = (L[i] - O[i]) / D[i], q = (H[i] - O[i]) / D[i], sg = -1; if (p > q) { [p, q] = [q, p]; sg = 1; }
          if (p > a) { a = p; ax = i; s = sg; } if (q < z) z = q; if (a > z) { ok = false; break; }
        }
        if (ok && ax >= 0 && a < t) { t = a; n = [0, 0, 0]; n[ax] = s; }
      }
      return { t, n };
    }
    sees(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; return !this.ray(a, { x: dx / l, y: dy / l, z: dz / l }, l - .05).n; }

    mesh() {
      const by = {};
      const quad = (B, p, n, uv, col) => { const i = B.p.length / 3; p.forEach((v, k) => { B.p.push(...v); B.n.push(...n); B.u.push(...uv[k]); const s = v[1] < .05 ? .8 : 1; B.c.push(col.r * s, col.g * s, col.b * s); }); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      const box = (b) => {
        const B = by[b.mat] = by[b.mat] || { p: [], n: [], u: [], c: [], i: [] }, s = MAT[b.mat][1], c = new THREE.Color(b.tint), { x0, y0, z0, x1, y1, z1 } = b;
        const U = (a, v) => [a / s, v / s];
        quad(B, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [U(x0, y0), U(x1, y0), U(x1, y1), U(x0, y1)], c);
        quad(B, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [U(-x1, y0), U(-x0, y0), U(-x0, y1), U(-x1, y1)], c);
        quad(B, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [U(-z1, y0), U(-z0, y0), U(-z0, y1), U(-z1, y1)], c);
        quad(B, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [U(z0, y0), U(z1, y0), U(z1, y1), U(z0, y1)], c);
        quad(B, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [U(x0, -z1), U(x1, -z1), U(x1, -z0), U(x0, -z0)], c);
        if (y0 > 0) quad(B, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [U(x0, z0), U(x1, z0), U(x1, z1), U(x0, z1)], c);
      };
      const solid = this.boxes.filter(b => !['crate', 'barrier', 'logs', 'ramp'].includes(b.mat)); solid.forEach(box); this.deco.forEach(box); const snowy = this.def.ground === 'schnee';
      for (const r of this.ramps) { const B = by[r.mat] = by[r.mat] || { p: [], n: [], u: [], c: [], i: [] }, s = MAT[r.mat][1], c = new THREE.Color(r.tint), L = Math.abs(r.e - r.x), l = Math.hypot(L, r.top), q = Math.sign(r.e - r.x), a = Math.min(r.x, r.e), b = Math.max(r.x, r.e), ya = q > 0 ? r.top : 0, yb = q > 0 ? 0 : r.top, U = (x, y) => [x / s, y / s], nr = [q * r.top / l, L / l, 0];
        quad(B, [[a, ya, r.z1], [b, yb, r.z1], [b, yb, r.z0], [a, ya, r.z0]], nr, [U(a, -r.z1), U(b, -r.z1), U(b, -r.z0), U(a, -r.z0)], c); quad(B, [[a, 0, r.z1], [b, 0, r.z1], [b, yb, r.z1], [a, ya, r.z1]], [0, 0, 1], [U(a, 0), U(b, 0), U(b, yb), U(a, ya)], c); quad(B, [[b, 0, r.z0], [a, 0, r.z0], [a, ya, r.z0], [b, yb, r.z0]], [0, 0, -1], [U(-b, 0), U(-a, 0), U(-a, ya), U(-b, yb)], c); }
      // Weiche Schneehauben und angewehte Ränder (nur Optik)
      const sn = (snowy ? by : {}).snow = { p: [], n: [], u: [], c: [], i: [] }, ns = (x, z) => .5 + .25 * Math.sin(x * 2.1 + z * 1.3) + .25 * Math.sin(x * 5.3 - z * 3.7 + 1);
      const sheet = (nu, nv, f) => { const o = sn.p.length / 3, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv)); const W = nu + 1; P.forEach((p, q) => { const i = q % W, j = (q / W) | 0, a = P[j * W + Math.min(nu, i + 1)], b = P[j * W + Math.max(0, i - 1)], c = P[Math.min(nv, j + 1) * W + i], d = P[Math.max(0, j - 1) * W + i], n = new THREE.Vector3(...c).sub(new THREE.Vector3(...d)).cross(new THREE.Vector3(...a).sub(new THREE.Vector3(...b))).normalize(); if (n.y < 0) n.negate(); sn.p.push(...p); sn.n.push(n.x, n.y, n.z); sn.u.push(p[0] / 3.4, (p[2] - p[1]) / 3.4); sn.c.push(1, 1, 1); }); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * W + i; sn.i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); } };
      const open = (x, y, z) => !this.boxes.some(o => o.y0 >= y - .01 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
      if (snowy) for (const b of this.boxes) {
        if (b.mat === 'ramp') continue; const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, dx = b.x1 - b.x0, dz = b.z1 - b.z0; if (b.y1 > .4 && Math.min(dx, dz) > .5 && b.mat !== 'barrier' && open(cx, b.y1, cz) && open(b.x0 + .05, b.y1, b.z0 + .05) && open(b.x1 - .05, b.y1, b.z1 - .05)) { const h = b.mat === 'logs' ? .02 : Math.min(.16, .06 + Math.min(dx, dz) * .03), ro = .025; sheet(Math.max(4, Math.ceil(dx / .3)), Math.max(4, Math.ceil(dz / .3)), (u, v) => { const x = b.x0 - ro + (dx + ro * 2) * u, z = b.z0 - ro + (dz + ro * 2) * v, e = Math.min((x - b.x0 + ro) / .18, (b.x1 + ro - x) / .18, (z - b.z0 + ro) / .18, (b.z1 + ro - z) / .18, 1); return [x, b.y1 + (e < .02 ? -.012 - .035 * ns(x * 2, z * 2) : h * Math.sqrt(e) * (.7 + .6 * ns(x, z))), z]; }); }
        if (b.y0 > 0 || b.y1 < .9) continue; for (const [ax, az, bx, bz, nx, nz] of [[b.x0, b.z0, b.x1, b.z0, 0, -1], [b.x1, b.z1, b.x0, b.z1, 0, 1], [b.x0, b.z1, b.x0, b.z0, -1, 0], [b.x1, b.z0, b.x1, b.z1, 1, 0]]) { const L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2 + nx * .5, mz = (az + bz) / 2 + nz * .5; if (L < .9 || this.hit(mx, .1, mz, .2, .5) || !open(mx, .5, mz)) continue; sheet(Math.ceil(L / .35), 5, (u, v) => { const x = ax + (bx - ax) * u, z = az + (bz - az) * u, w = (.35 + .75 * ns(x * .8, z * .8)) * Math.min(1, Math.min(u, 1 - u) * L / .4 + .25), h = w * .38 * (1 - v) ** 2; return [x + nx * w * v, h + .004 - v * .012, z + nz * w * v]; }); }
      }
      const H = HALF, wm = this.def.wall || 'wood'; if (this.def.ground === 'dach') this.roof(box);
      else for (const [a, b, c, d] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) { box({ x0: a, z0: b, x1: c, z1: d, y0: 0, y1: 4.5, mat: wm, tint: 0xe8e4de }); box({ x0: a - .04, z0: b - .04, x1: c + .04, z1: d + .04, y0: 1.1, y1: 1.5, mat: 'farbe', tint: b < -H ? 0x1f6fe0 : b >= H ? 0xe2331c : 0xf4f0e6 }); box({ x0: a - .1, z0: b - .1, x1: c + .1, z1: d + .1, y0: 4.5, y1: 4.7, mat: snowy ? 'snow' : 'plate', tint: 0xffffff }); }
      this.instances();
      for (const k in by) {
        const B = by[k], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i);
        const m = new THREE.Mesh(g, worldMat(k, snowy)); m.castShadow = m.receiveShadow = true; this.group.add(m);
      }
    }
    roof(box) { // Brüstung am Dachrand und hölzerne Wassertürme
      const H = HALF, T = THREE, w = F.tex('weathered_plank_siding'), M = new T.MeshStandardMaterial({ map: w.map.clone(), normalMap: w.normalMap, roughness: .8, color: 0xffd9b0 }), D = new T.MeshStandardMaterial({ color: 0x3d5a4c, roughness: .6, metalness: .2, flatShading: true }), Z = new T.MeshStandardMaterial({ color: 0x4a4d50, roughness: .45, metalness: .7 }); M.map.repeat.set(5, 1.2); M.map.needsUpdate = true;
      for (const [a, b, c, d] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) { box({ x0: a, z0: b, x1: c, z1: d, y0: 0, y1: .95, mat: 'brick', tint: 0xffffff }); box({ x0: a - .06, z0: b - .06, x1: c + .06, z1: d + .06, y0: .95, y1: 1.1, mat: 'farbe', tint: b < -H ? 0x1f6fe0 : b >= H ? 0xe2331c : 0xd8d2c0 }); }
      const put = (g, m, x, y, z) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; this.group.add(q); };
      for (const [x, z, r, h] of this.tanks) { const e = r * 1.03, cy = (a, b, l, n = 24) => new T.CylinderGeometry(a, b, l, n); put(cy(e, e, h * .84), M, x, h * .42, z); for (const y of [.12, .4, .68]) put(cy(e * 1.015, e * 1.015, .09), Z, x, h * y, z); put(cy(e * .45, e * 1.06, h * .18, 12), D, x, h * .91, z); }
    }
    dachMat() { // Dachbelag: Platten und Rasenflächen mit Steinkante
      const N = F.touchOn ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), k = N / 66; x.fillStyle = '#8e9094'; x.fillRect(0, 0, N, N); for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const v = 134 + Math.random() * 20 | 0; x.fillStyle = `rgb(${v},${v + 2},${v + 6})`; x.fillRect(i * 4 * k + 1, j * 4 * k + 1, 4 * k - 3, 4 * k - 3); }
      const poly = (...p) => { for (const s of [1, -1]) { x.setTransform(k * s, 0, 0, k * s, N / 2, N / 2); x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = '#4a5a38'; x.fill(); x.save(); x.clip(); for (let i = 0; i < 5000; i++) { x.fillStyle = `hsl(${70 + Math.random() * 40},${14 + Math.random() * 16}%,${17 + Math.random() * 18}%)`; x.fillRect(Math.random() * 66 - 33, Math.random() * 66 - 33, .12, .5); } x.restore(); x.lineJoin = 'miter'; x.strokeStyle = '#b9ad94'; x.lineWidth = .45; x.stroke(); } };
      poly([-11, 22], [-6, 13], [6, 13], [11, 22], [11, 31], [-11, 31]); poly([-29, 21.5], [-16, 21.5], [-16, 30.5], [-29, 30.5]); poly([13, 9.6], [30, 9.6], [30, 21.4], [13, 21.4]); poly([-19, -2], [-13, -2], [-9, -7], [-19, -7]); poly([-31, -9], [-20, -9], [-16, -13], [-31, -13]);
      for (const s of [1, -1]) { x.setTransform(k * s, 0, 0, k * s, N / 2, N / 2); x.fillStyle = '#d9cfb4'; for (const [a, b, r, q] of [[0, 20, 1.7, 1.4], [-2, 17.6, .7, 1], [-.75, 16.7, .7, 1], [.75, 16.7, .7, 1], [2, 17.6, .7, 1]]) { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 7); x.fill(); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const b = F.tex('concrete_floor_worn_001'), m = new THREE.MeshStandardMaterial({ map: t, normalMap: b.normalMap, roughness: .8 });
      m.onBeforeCompile = s => { s.uniforms.m2 = { value: b.map }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(position.x,-position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform sampler2D m2;\n' + NOISE).replace('#include <map_fragment>', 'vec3 A=texture2D(map,vec2(vG.x,-vG.y)/66.+.5).rgb; float de=dot(texture2D(m2,vG/4.).rgb,vec3(.33))*3.2+.62; diffuseColor.rgb=A*clamp(de,.7,1.25)*(.82+.3*gn(vG*.4))*mix(1.,.8,smoothstep(.6,.8,gn(vG*1.7+7.)));').replace('#include <normal_fragment_maps>', 'normal=normalize(tbn*(texture2D(normalMap,vG/4.).xyz*2.-1.));'); }; m.customProgramCacheKey = () => 'dach'; return m;
    }
    stadt() { // Hochhaus unter dem Dach und die Stadt ringsum
      const T = THREE, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c9cfd2'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = Math.random() * 40; x.fillStyle = `rgb(${70 + v},${112 + v},${140 + v})`; x.fillRect(i * 32 + 4, j * 32 + 5, 24, 20); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      const g = new T.BoxGeometry(1, 1, 1), n = F.save.quality ? 340 : 200, L = [[0, -.06, 0, 66, 150, 66]]; while (L.length < n) { const a = Math.random() * 6.2832, r = 85 + 250 * Math.random() ** .8, q = 14 + Math.random() * 22, top = -28 - Math.random() * 62 + (r > 170 && Math.random() < .16 ? 55 : 0); L.push([Math.cos(a) * r, top, Math.sin(a) * r, q, 150, 14 + Math.random() * 22]); }
      const m = new T.MeshLambertMaterial({ map: t }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', 'vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vMapUv=abs(normal.y)>.5?vec2(.01):uv*vec2(abs(normal.x)>.5?sz.z:sz.x,sz.y)/26.;'); };
      const im = new T.InstancedMesh(g, m, L.length), o = new T.Object3D(), cl = new T.Color(); L.forEach(([a, y, b, w, h, d], i) => { o.position.set(a, y - h / 2, b); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cl.setHSL(F.rand(.04, .6), F.rand(.03, .22), F.rand(.6, .92))); }); im.frustumCulled = false; this.group.add(im);
      const s = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshLambertMaterial({ color: 0x7d8d8c })); s.rotation.x = -Math.PI / 2; s.position.y = -140; this.group.add(s);
    }
    instances() { // Kisten, Betonsperren und Baumstämme als gescannte Modelle
      const T = THREE, d = new T.Object3D(), put = (name, list) => { for (const p of F.model(name)) { const m = new T.InstancedMesh(p.g, p.mat, list.length); list.forEach((q, i) => { d.position.set(q[0], q[1], q[2]); d.rotation.set(0, q[3], 0); d.scale.set(q[4], q[5], q[6]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; m.userData.keep = true; m.frustumCulled = false; this.group.add(m); } };
      const cr = [], ba = [], lg = [];
      for (const b of this.boxes) { const X = b.x1 - b.x0, Y = b.y1 - b.y0, Z = b.z1 - b.z0;
        if (b.mat === 'crate') { const nx = Math.max(1, Math.round(X / .54)), ny = Math.max(1, Math.round(Y / .46)), nz = Math.max(1, Math.round(Z / 1.1)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) cr.push([b.x0 + (i + .5) * X / nx, b.y0 + j * Y / ny, b.z0 + (k + .5) * Z / nz, (i + j + k) % 2 ? Math.PI : 0, X / nx / .53, Y / ny / .445, Z / nz / 1.17]); }
        if (b.mat === 'barrier') { const al = X > Z, L = al ? X : Z, n = Math.round(L / 1.5); for (let i = 0; i < n; i++) { const c = (i + .5) * L / n; ba.push([al ? b.x0 + c : (b.x0 + b.x1) / 2, 0, al ? (b.z0 + b.z1) / 2 : b.z0 + c, (al ? 0 : Math.PI / 2) + (i % 2 ? Math.PI : 0), L / n / 1.6, 1.0 / 1.1, 1.9]); } }
        if (b.mat === 'logs') { const al = X > Z, L = al ? X : Z, D = al ? Z : X, ny = Math.max(2, Math.round(Y / .46)), nd = Math.max(2, Math.round(D / .5)), r = Y / ny / 2 * 1.06; for (let j = 0; j < ny; j++) for (let i = 0; i < nd - (j % 2 ? 1 : 0); i++) { const q = (i + .5 + (j % 2 ? .5 : 0)) * D / nd, k = 1 + Math.sin(i * 7 + j * 3) * .07; lg.push([al ? (b.x0 + b.x1) / 2 + Math.sin(i * 5 + j) * .06 : b.x0 + q, b.y0 + (j + .5) * Y / ny, al ? b.z0 + q : (b.z0 + b.z1) / 2 + Math.sin(i * 5 + j) * .06, al, r * k, L, i * 1.7 + j]); } }
      }
      if (cr.length) put('wooden_crate_02', cr); if (ba.length) put('concrete_road_barrier_02', ba);
      if (lg.length) { const g = new T.CylinderGeometry(1, 1, 1, 14, 1), t = F.tex('pine_bark'), bk = t.map.clone(), bn = t.normalMap.clone(); for (const q of [bk, bn]) { q.repeat.set(2, 5); q.needsUpdate = true; } const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#b48d5c'; x.fillRect(0, 0, 256, 256); for (let r = 124; r > 2; r -= 2 + Math.random() * 3) { x.strokeStyle = `rgba(${90 + Math.random() * 40},${55 + Math.random() * 25},28,${.25 + Math.random() * .4})`; x.lineWidth = .7 + Math.random() * 1.4; x.beginPath(); for (let a = 0; a < 6.3; a += .2) x.lineTo(130 + Math.cos(a) * r * (1 + .03 * Math.sin(a * 3)), 126 + Math.sin(a) * r * (1 + .03 * Math.cos(a * 2))); x.closePath(); x.stroke(); } x.strokeStyle = 'rgba(50,28,14,.7)'; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3; x.lineWidth = 1.2; x.beginPath(); x.moveTo(130, 126); x.lineTo(130 + Math.cos(a) * 100, 126 + Math.sin(a) * 100); x.stroke(); } x.strokeStyle = '#3a2618'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.stroke(); const cap = new T.CanvasTexture(c); cap.colorSpace = T.SRGBColorSpace;
        const e = new T.MeshStandardMaterial({ map: cap, roughness: .9 }), m = new T.InstancedMesh(g, [new T.MeshStandardMaterial({ map: bk, normalMap: bn, roughness: .95, color: 0x9a9da3 }), e, e], lg.length); lg.forEach((q, i) => { d.position.set(q[0], q[1], q[2]); d.rotation.set(0, 0, 0); if (q[3]) d.rotation.set(0, q[6], Math.PI / 2, 'ZXY'); else d.rotation.set(Math.PI / 2, q[6], 0, 'XYZ'); d.scale.set(q[4], q[5], q[4]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); }
    }
    snowMat() { // Pulverschnee, festgetretene Wege mit Fußspuren und gefrorene Pfützen
      const a = F.tex('snow_02'), b = F.tex('snow_01'), m = new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughness: .9, normalScale: new THREE.Vector2(1.5, 1.5) });
      m.onBeforeCompile = s => { s.uniforms.m2 = { value: b.map }; s.uniforms.n2 = { value: b.normalMap }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(position.x,-position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform sampler2D m2,n2; float ice,tr;\n' + NOISE).replace('#include <map_fragment>', `
        float g1=gn(vG*.13)*.55+gn(vG*.41)*.3+gn(vG*1.5)*.15, g2=gn(vG*.22+9.); tr=smoothstep(.45,.62,g2*.7+gn(vG*.9)*.3); ice=smoothstep(.665,.7,g1); vec3 A=mix(texture2D(map,vG/3.4).rgb,texture2D(map,vG.yx/7.9).rgb,.4),B=texture2D(m2,vG/2.6).rgb; vec3 S=mix(A,B*.9,tr); S*=.86+.24*gn(vG*.09+3.); vec3 I=vec3(.075,.095,.115)*(.6+.8*gn(vG*2.3))+smoothstep(.03,0.,abs(gn(vG*1.7+4.)-.5))*.09; diffuseColor.rgb=mix(S,I,ice);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.1+.25*gn(vG*3.1),ice);').replace('#include <normal_fragment_maps>', `vec3 mA=texture2D(normalMap,vG/3.4).xyz*2.-1.,mB=texture2D(n2,vG/2.6).xyz*2.-1.; vec3 mN=normalize(mix(mA*vec3(1.2,1.2,1.),mB*vec3(1.9,1.9,1.),tr)); mN=normalize(mix(mN,vec3(0.,0.,1.),ice*.94)); normal=normalize(tbn*mN);`); }; return m;
    }
    // Wegeplan der Karte als kleines Bild: weiß ist Schotter, schwarz ist Wiese. Boden und Grashalme lesen beide daraus.
    plan() {
      const c = document.createElement('canvas'), N = 160; c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), k = N / 80; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.setTransform(k, 0, 0, k, N / 2, N / 2); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
      const line = (w, ...p) => { for (const s of [1, -1]) { x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s)); x.stroke(); } }, rect = (a, b, w, h) => { x.fillRect(a, b, w, h); x.fillRect(-a - w, -b - h, w, h); };
      line(5, [0, 30], [-2, 22], [-7, 11], [-9, 3], [-10, -8], [-4, -10], [0, -9]); line(3.6, [-9, 3], [-14, 0], [-14, -12], [-19, -14], [-30, -14]); line(4, [-2, 22], [8, 23], [16, 26], [26, 24]); line(3, [-7, 11], [-15, 8], [-28, 8]); rect(-27, -9, 12, 12); rect(-6.5, -6, 13, 7);
      const d = x.getImageData(0, 0, N, N).data; this.path = (X, Z) => { const i = Math.floor((X + 40) * k), j = Math.floor((Z + 40) * k); return i < 0 || j < 0 || i >= N || j >= N ? 0 : d[(j * N + i) * 4] / 255; }; const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
    }
    groundMat() { // Wiese mit Wegen aus Schotter
      if (this.def.ground === 'schnee') return this.snowMat(); const a = F.tex('rocky_terrain_02'), b = F.tex('grass_path_2'), pl = this.plan(), m = new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normalMap, roughness: .95 });
      m.onBeforeCompile = s => { s.uniforms.m2 = { value: b.map }; s.uniforms.n2 = { value: b.normalMap }; s.uniforms.pl = { value: pl }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(position.x,-position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform sampler2D m2,n2,pl; float tr;\n' + NOISE).replace('#include <map_fragment>', `
        float w0=gn(vG*.13)*.6+gn(vG*.6)*.4, pm=max(abs(vG.x),abs(vG.y))<39.5?texture2D(pl,vG/80.+.5).r:0.; tr=smoothstep(.3,.7,pm+(gn(vG*1.6)-.5)*.5);
        vec3 A=mix(texture2D(map,vG/3.1).rgb,texture2D(map,vG.yx/8.3).rgb,.45); A=mix(A,vec3(dot(A,vec3(.33))),.12)*vec3(1.75,1.7,1.5)*(.72+.6*w0); vec3 B=texture2D(m2,vG/3.).rgb;
        B*=vec3(1.5,1.36,1.12)*(.8+.35*gn(vG*.35)); diffuseColor.rgb=mix(A,B,tr);`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.95,.95,tr);`).replace('#include <normal_fragment_maps>', `vec3 mA=texture2D(normalMap,vG/3.1).xyz*2.-1.,mB=texture2D(n2,vG/3.).xyz*2.-1.; normal=normalize(tbn*normalize(mix(mA,mB,tr)));`); }; m.customProgramCacheKey = () => 'wiese'; return m;
    }
    blades() { // Grasbüschel, im Vertexprogramm vom Wind bewegt
      const T = THREE, n = [1800, 7000, 14000][F.save.quality], P = [], C = [], c0 = new T.Color(0x3d5a16), c1 = new T.Color(0x9cc043); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .4, h = .6 + (i * 37 % 10) / 22, x = Math.cos(a) * .09, z = Math.sin(a) * .09, u = Math.cos(a + 1.3) * .022, w = Math.sin(a + 1.3) * .022; P.push(x - u, 0, z - w, x + u, 0, z + w, x * 2.6, h, z * 2.6); C.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
      const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = F.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed=position; { vec2 wp=instanceMatrix[3].xz; transformed.xz+=position.y*position.y*.22*vec2(sin(uT*1.7+wp.x*.5+wp.y*.3),cos(uT*1.3+wp.y*.6)); }').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
      const L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const x = F.rand(-33, 33), z = F.rand(-33, 33); if (Math.max(Math.abs(x), Math.abs(z)) > HALF - .15 || this.path(x, z) > .25 || this.hit(x, .02, z, .12, .3) || Math.sin(x * .7 + Math.sin(z * .5) * 2) + Math.sin(z * .9 + x * .2) < F.rand(-2.2, .8)) continue; L.push([x, z]); }
      const im = new T.InstancedMesh(g, m, L.length), o = new T.Object3D(), cl = new T.Color(); L.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = i * 2.4; o.scale.set(F.rand(.8, 1.4), F.rand(.16, .38), F.rand(.8, 1.4)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cl.setHSL(F.rand(.19, .25), .5, F.rand(.62, .9))); }); im.receiveShadow = true; im.frustumCulled = false; this.group.add(im);
    }
    scenery() {
      const d = this.def, G = this.group, T = THREE;
      const dach = d.ground === 'dach', gg = new T.PlaneGeometry(dach ? 66 : 500, dach ? 66 : 500), ground = new T.Mesh(gg, dach ? this.dachMat() : this.groundMat()); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; { const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 147, u.getY(i) * 147); } G.add(ground); if (dach) this.stadt(); else if (d.ground !== 'schnee') this.blades();
      const md = this.moonDir = new T.Vector3(...SUN).normalize(), st = F.tex('s_tag').map;
      const sky = this.sky = new T.Mesh(new T.SphereGeometry(380, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: st }, g: { value: d.gain }, az: { value: Math.atan2(md.z, md.x) }, grau: { value: 0 }, fc: { value: new T.Color(d.fog) } }, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 v; uniform sampler2D t; uniform float g,az,grau; uniform vec3 fc; void main(){ vec3 d=normalize(v); vec2 q=vec2((atan(d.z,d.x)-az)/6.28318+.594,asin(clamp(max(d.y,.004),-1.,1.))/3.14159+.5); vec3 c=textureLod(t,fract(q),0.).rgb; c=pow(c,vec3(2.2)); float l=max(c.r,max(c.g,c.b)); c*=1.2+2.2*pow(l,6.); c=mix(fc,c*g,smoothstep(-.02,.09,d.y)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.12,1.05,.98),grau); gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -1; G.add(sky);
      const snowy = d.ground === 'schnee'; if (!dach) { // Bergkette, im Winter verschneit, sonst bewaldet
        const R = 26, N = 220, p = [], ix = [], hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (hsh(i, j) * (1 - u) + hsh(i + 1, j) * u) * (1 - w) + (hsh(i, j + 1) * (1 - u) + hsh(i + 1, j + 1) * u) * w; }, hgt = (x, z, r) => { let h = 0, a = 1, f = .013; for (let o = 0; o < 6; o++) { h += a * (1 - Math.abs(2 * vn(x * f + 40, z * f + 40) - 1)); a *= .5; f *= 2.05; } return Math.max(0, (r - 118) / 170) ** .8 * (snowy ? 62 : 46) * h * .72; };
        for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const r = 115 + (j / R) * 205, a = i / N * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x, hgt(x, z, r) * (j === R ? .9 : 1) - .5, z); if (i < N && j < R) { const q = j * (N + 1) + i; ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;vWn=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vWn;\n' + NOISE).replace('#include <map_fragment>', 'float q=gn(vWp.xz*.35)*.5+gn(vWp.xy*.8)*.5; ' + (snowy ? 'float sn=smoothstep(.62,.8,abs(normalize(vWn).y)+q*.35-.1); vec3 fo=vec3(.04,.07,.055)*(.6+q); diffuseColor.rgb=mix(mix(vec3(.2,.2,.22)*(.5+q),fo,smoothstep(34.,12.,vWp.y+q*20.)),vec3(.82,.86,.92),sn);' : 'vec3 wa=vec3(.06,.125,.035)*(.55+q),wi=vec3(.2,.27,.08)*(.7+.5*q); diffuseColor.rgb=mix(mix(wa,wi,smoothstep(.52,.62,gn(vWp.xz*.03+3.))),vec3(.42,.39,.34)*(.6+.6*q),smoothstep(.72,.55,abs(normalize(vWn).y)+q*.2));')); }; G.add(new T.Mesh(g, m));
      }
      // Wald aus gerenderten Scans, dreht sich zur Kamera
      const tg = new T.PlaneGeometry(1, 1); tg.translate(0, .5, 0); const tm = new T.MeshLambertMaterial({ map: F.tex(snowy ? 'trees' : 'trees_g').map, alphaTest: .35, side: T.DoubleSide, color: snowy ? 0xffffff : 0xe6ffb8 }); tm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+cell)*.25,uv.y);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', 'vec3 transformed=position; vec2 bd=normalize(cameraPosition.xz-instanceMatrix[3].xz); transformed.xz=position.x*vec2(bd.y,-bd.x);'); };
      const pos = []; for (let i = 0; i < (dach ? 1 : 460); i++) { const a = Math.random() * 6.2832, r = 38 + 75 * Math.random() ** 1.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 36.5) continue; if (d.name.startsWith('Tal') && z > 30 && Math.abs(x) < 70 && r > 60) continue; pos.push([x, z, F.rand(8, 19) * (r < 45 ? .8 : 1)]); } const tr = new T.InstancedMesh(tg, tm, pos.length), cell = new Float32Array(pos.length), o = new T.Object3D(); pos.forEach(([x, z, h], i) => { const c = Math.random() * 4 | 0, w = h * (snowy ? F.TREE_R : F.TREE_G)[c] * F.rand(.85, 1.15); cell[i] = c; o.position.set(x, -.2, z); o.scale.set(w, h, w); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); }); tg.setAttribute('cell', new T.InstancedBufferAttribute(cell, 1)); tr.frustumCulled = false; if (!dach) G.add(tr);
      if (snowy) { const t = F.tex('concrete_wall_008'), mp = t.map.clone(), nm = t.normalMap.clone(); for (const q of [mp, nm]) { q.repeat.set(40, 9); q.needsUpdate = true; } const dam = new T.Mesh(new T.CylinderGeometry(95, 78, 42, 60, 1, true, -Math.PI * .28, Math.PI * .56), new T.MeshStandardMaterial({ map: mp, normalMap: nm, color: 0xd8dade, roughness: .95, side: T.DoubleSide })); dam.position.set(0, 18, 8); dam.rotation.y = 0; G.add(dam); }
      for (const p of F.model('namaqualand_boulder_03')) p.mat.color.set(0xb8b4ac); for (const [n, x, y, z, r] of d.props) for (const s of [1, -1]) G.add(F.prop(n, x * s, y, z * s, r + (s < 0 ? Math.PI : 0), n.startsWith('nama') ? .9 : 1));
      for (const [x, y, z, col, int] of d.lamps) {
        const l = new T.PointLight(col, int * .3, 14, 1.8); l.position.set(x, y, z); G.add(l);
        const s = new T.Sprite(new T.SpriteMaterial({ map: F.glowTex(), color: col, blending: T.AdditiveBlending, depthWrite: false, opacity: .16 })); s.scale.setScalar(1.8); s.position.copy(l.position); G.add(s);
        const bulb = new T.Mesh(new T.SphereGeometry(.13, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(0xffe0b0).multiplyScalar(2.2) })); bulb.position.copy(l.position); G.add(bulb);
        const top = this.ray({ x, y: y + .1, z }, { x: 0, y: 1, z: 0 }, 6), h = top.n ? top.t : 0; // hängt an der Decke, sonst Mast
        const pole = new T.Mesh(new T.CylinderGeometry(.05, .08, h || y, 6), new T.MeshStandardMaterial({ roughness: .9, color: 0x2a2428 })); pole.position.set(x, h ? y + h / 2 : y / 2, z); G.add(pole);
      }
      if (d.extra) d.extra(G, T);
      G.add(new T.HemisphereLight(d.hemi[0], d.hemi[1], d.amb));
      const m = new T.DirectionalLight(d.moonLight, d.sun); m.position.copy(md).multiplyScalar(80); m.castShadow = F.save.quality > 0; m.shadow.mapSize.setScalar(F.save.quality > 1 ? 4096 : 2048); const S = m.shadow.camera; S.left = S.bottom = -46; S.right = S.top = 46; S.near = 5; S.far = 170; m.shadow.bias = -.0006; m.shadow.normalBias = .04; G.add(m);
    }
    dispose() { if (this.env) this.env.dispose(); this.group.traverse(o => { if (o.userData.keep) return; if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }
  };
  let glow; F.glowTex = () => { if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.3, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return glow = new THREE.CanvasTexture(c); };
})();
