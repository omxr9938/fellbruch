// Lädt Foto-Materialien und gescannte Modelle (CC0, Poly Haven) aus assets/ und macht daraus Texturen und Netze.
F.A = {};
F.TEXSETS = ['snow_01', 'snow_02', 'rocky_terrain_02', 'grass_path_2', 'concrete_floor_worn_001', 'concrete_wall_008', 'medieval_red_brick', 'weathered_plank_siding', 'old_planks_02', 'pine_bark', 'container_side', 'corrugated_iron_02', 'metal_plate', 'green_metal_rust', 'rough_linen', 'fabric_leather_02'];
F.MODELS = ['bolt_action_rifle_7_62', 'service_pistol', 'Barrel_02', 'barrel_03', 'concrete_road_barrier_02', 'old_military_crate', 'wooden_crate_02', 'namaqualand_boulder_03', 'tree_stump_01', 'portable_generator', 'metal_jerrycan_green', 'industrial_wall_lamp'];
(() => {
  const T = THREE, tx = {}, md = {};
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  async function texture(src, srgb, flip = true) { const im = new Image(); im.src = src; await im.decode(); const t = new T.Texture(im); t.flipY = flip; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
  const script = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/' + n + '.js'; s.onload = ok; s.onerror = () => no(new Error(n)); document.head.append(s); });
  F.load = async (tell, extra = []) => {
    const L = [...F.TEXSETS.map(t => 't_' + t), ...F.MODELS.map(m => 'm_' + m), 's_tag', 'trees', 'trees_g', ...(F.addHuman ? ['h_0', 'h_1', 'h_2', 'h_anim'] : []), ...extra]; let done = 0;
    await Promise.all(L.map(async n => {
      if (extra.includes(n) || !n.startsWith('trees') || !extra.length) await script(n); const a = F.A[n]; if (!a) return;
      if (n[0] === 'h') await F.addHuman(n, a); else if (n[0] === 't' && n[1] === '_') tx[n.slice(2)] = { map: await texture(a.d, true), normalMap: await texture(a.n), arm: await texture(a.r) };
      else if (n[0] === 'm') { const c = {}; md[n.slice(2)] = await Promise.all(a.map(async p => { const pq = new Uint16Array(bytes(p.p)), nq = new Int8Array(bytes(p.n)), P = new Float32Array(pq.length); for (let i = 0; i < P.length; i++) P[i] = p.mn[i % 3] + pq[i] / 65535 * (p.mx[i % 3] - p.mn[i % 3]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(nq, 3, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(bytes(p.u)), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(bytes(p.i)), 1)); const t = async (s, c1) => c[s.length + s.slice(-60)] ||= texture(s, c1, false), arm = await t(p.tex.r); return { g, mn: p.mn, mx: p.mx, node: p.node, mat: new T.MeshStandardMaterial({ map: await t(p.tex.d, true), normalMap: await t(p.tex.n), roughnessMap: arm, metalnessMap: arm, aoMap: arm, metalness: 1, roughness: 1 }) }; })); }
      else tx[n] = { map: await texture(a, n.startsWith('trees'), true) };
      delete F.A[n]; tell && tell(++done / L.length);
    }));
    { const t = tx.s_tag.map; t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
  };
  F.tex = n => tx[n]; F.model = n => md[n];
  F.pbr = (n, o = {}) => { const t = tx[n]; return new T.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.arm, metalnessMap: t.arm, aoMap: t.arm, roughness: 1, metalness: 1, ...o }); };
  F.prop = (n, x, y, z, ry = 0, s = 1) => { const g = new T.Group(); for (const p of md[n]) { const m = new T.Mesh(p.g, p.mat); m.castShadow = m.receiveShadow = true; m.userData.keep = true; g.add(m); } g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); return g; };
})();
