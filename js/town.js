/* town.js: the pop-up town that grows out of the board. World x = column - 7, z = row - 7. */
YT.town = function (C, scene) {
  const { THREE, Build, arch, star, COL, rr, pick, rnd } = C, PI = Math.PI;
  const mat = C.paper({ vc: 1, side: THREE.DoubleSide });
  const items = []; // everything that can rise and fold away
  const root = new THREE.Group(); scene.add(root);

  function put(obj, x, z, ry, o = {}) {
    const g = new THREE.Group(); g.add(obj); g.position.set(x, 0, z); g.rotation.y = ry || 0; root.add(g);
    const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(new THREE.Vector3());
    const it = { g, x, z, h: bb.max.y, r: Math.max(sz.x, sz.z) * .5, k: 0, duck: 0, d: Math.hypot(x + 4.6, z + 4.6), when: o.when || 'town', seed: rnd(), noDuck: o.noDuck };
    items.push(it); return it;
  }

  /* ---- parts ---- */
  function win(b, x, y, z, w, h, trim, o = {}) {
    const ry = o.ry || 0, m = new THREE.Matrix4().makeRotationY(ry), q = { m };
    const e = o.e || rr(.25, 1);
    b.shape(arch(w + .08, h + .07), .035, trim, x, y - .03, z, q);
    b.shape(arch(w, h), .045, '#3a2a35', x, y, z, { ...q, e });
    b.box(.018, h * .92, .02, trim, x, y, z + .05, q); b.box(w, .018, .02, trim, x, y + h * .5, z + .05, q);
    b.box(w + .16, .035, .1, trim, x, y - .055, z + .04, q);
    if (o.shut) for (const s of [-1, 1]) b.box(w * .5, h * .8, .02, o.shut, x + s * w * .74, y, z + .07, { m, ry: 0 });
    if (o.hood) b.box(w + .22, .03, .16, trim, x, y + h + .04, z + .07, { m, rx: .25 });
  }
  function door(b, x, z, w, h, c, trim, e) {
    b.shape(arch(w + .14, h + .1), .04, trim, x, .06, z); b.shape(arch(w, h), .06, c, x, .06, z, e ? { e } : {});
    b.box(.014, h * .75, .02, trim, x, .08, z + .06); b.ball(.018, '#e7b84a', x + .05, h * .45, z + .075);
    b.box(w + .3, .06, .18, '#c9b08a', x, 0, z + .08); b.box(w + .12, .05, .12, '#c9b08a', x, .06, z + .05);
    for (let i = 0; i < 7; i++) b.ball(.026, i % 2 ? '#f08a1c' : '#f4b92a', x - w / 2 + i * w / 6, h + .04 - Math.sin(i / 6 * PI) * .05, z + .08, { seg: 7 }); // marigold toran
  }
  function roofbits(b, w, d, h, kind) {
    const t = .05, ph = .14;
    for (const [bw, bd, x, z] of [[w, t, 0, d / 2 - t / 2], [w, t, 0, -d / 2 + t / 2], [t, d, w / 2 - t / 2, 0], [t, d, -w / 2 + t / 2, 0]]) b.box(bw, ph, bd, b.trim, x, h, z);
    const n = Math.round(w / .22); for (let i = 0; i < n; i++) b.add(new THREE.CylinderGeometry(.06, .06, .045, 10, 1, false, 0, PI), b.trim, -w / 2 + (i + .5) * w / n, h + ph, d / 2 - .022, { rx: PI / 2, rz: 0, ry: 0, order: 'XYZ' });
    if (kind & 1) { b.cyl(.15, .16, .26, '#23262b', w * .24, h + .1, -d * .18); b.cyl(.06, .16, .06, '#23262b', w * .24, h + .36, -d * .18); for (const s of [-.1, .1]) b.box(.03, .12, .03, '#8d8274', w * .24 + s, h, -d * .18 + s); }
    if (kind & 2) { // washing line
      b.rod([-w * .42, h, -d * .1], [-w * .42, h + .5, -d * .1], .012, '#7b5a3a'); b.rod([w * .12, h, -d * .1], [w * .12, h + .5, -d * .1], .012, '#7b5a3a'); b.rod([-w * .42, h + .47, -d * .1], [w * .12, h + .47, -d * .1], .005, '#efe3c8');
      for (let i = 0; i < 4; i++) b.box(w * .1, rr(.2, .34), .012, pick(['#d8487a', '#f4b92a', '#2f9b93', '#f2e6cc', '#e8701f', '#7a5aa8']), -w * .35 + i * w * .125, h + .14, -d * .1, { rz: rr(-.06, .06), rx: rr(-.15, .15) });
    }
    if (kind & 4) b.box(w * .36, .42, d * .4, b.wall, -w * .22, h, -d * .2).box(w * .42, .04, d * .46, b.trim, -w * .22, h + .42, -d * .2);
    if (kind & 8) for (let i = 0; i < 3; i++) { b.cyl(.06, .045, .09, '#b4532d', w * .1 + i * .15, h, d * .28); b.fold(.09, pick(['#4d8a45', '#6aa24a']), w * .1 + i * .15, h + .16, d * .28); }
  }
  function house(w, h, d, wall, trim, o = {}) {
    const b = new Build(); b.wall = wall; b.trim = trim; const fl = o.fl || Math.max(1, Math.round(h / .85)), fh = h / fl, shut = o.shut;
    b.box(w + .1, .07, d + .1, '#a88c68', 0, 0, 0); b.box(w, h, d, wall, 0, 0, 0);
    b.box(w + .015, .2, d + .015, new THREE.Color(wall).multiplyScalar(.72), 0, .05, 0);
    const n = o.n || Math.max(2, Math.round(w / .55));
    for (let f = 0; f < fl; f++) {
      if (f) b.box(w + .05, .045, d + .05, trim, 0, f * fh - .02, 0);
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * w / n - w / 2; if (!f && (o.door === undefined ? 0 : o.door) === i) { door(b, x, d / 2, .3, .56, o.dc || '#2f6f78', trim, 0); continue; }
        win(b, x, f * fh + fh * .32, d / 2, .23, fh * .44, trim, { shut: f && shut, hood: 1, e: o.first && f === 1 && i === (o.first - 1) ? .1 : 0 });
      }
      const sn = Math.max(1, Math.round(d / .7)); for (const s of [-1, 1]) for (let i = 0; i < sn; i++) win(b, (i + .5) * d / sn - d / 2, f * fh + fh * .32, w / 2, .2, fh * .42, trim, { ry: s * PI / 2 });
    }
    if (o.balcony && fl > 1) {
      b.box(w * .55, .05, .3, trim, 0, fh, d / 2 + .14); for (let i = 0; i < 9; i++) b.cyl(.012, .012, .2, trim, -w * .26 + i * w * .065, fh + .05, d / 2 + .27, { seg: 6 }); b.box(w * .55, .03, .03, trim, 0, fh + .25, d / 2 + .27);
      b.box(w * .5, .12, .012, pick(['#d8487a', '#2f9b93']), 0, fh + .1, d / 2 + .295);
    }
    if (o.awn) for (let i = 0; i < 8; i++) b.box(w * .9 / 8, .015, .42, i % 2 ? '#f2e6cc' : o.awn, -w * .45 + (i + .5) * w * .9 / 8, fh * .84, d / 2 + .18, { rx: .42 });
    roofbits(b, w, d, h, o.roof === undefined ? 1 + (rnd() * 15 | 0) : o.roof);
    return b.mesh(mat);
  }
  function tree(h, cols, bare) {
    const b = new Build(); b.rod([0, 0, 0], [.03, h * .55, .02], .06, '#6b452a');
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = rr(.2, .4) * h * .6; b.rod([.02, h * .4, 0], [Math.cos(a) * r, h * rr(.65, .95), Math.sin(a) * r], .022, '#6b452a'); }
    const n = bare ? 6 : 15; for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * h * .38; b.fold(rr(.13, .24) * h * (bare ? .4 : 1), pick(cols), Math.cos(a) * r, h * rr(.62, 1.02), Math.sin(a) * r, { sy: .75 }); }
    return b.mesh(mat);
  }
  const LEAF = ['#4f8b46', '#6ea44b', '#3d7547', '#8bb255'], FALL = ['#c9702c', '#d99a35', '#a84c2a', '#8b6a35'];
  function lamp() {
    const b = new Build(); b.cyl(.07, .09, .06, '#3b2c2a', 0, 0, 0); b.cyl(.018, .024, .95, '#3b2c2a', 0, .05, 0);
    b.cyl(.075, .045, .13, '#ffe0a0', 0, 1, 0, { seg: 6, e: .3 }); b.cyl(.01, .1, .07, '#3b2c2a', 0, 1.13, 0, { seg: 6 }); return b.mesh(mat);
  }
  function rick() { // auto-rickshaw
    const b = new Build(); b.box(.42, .2, .62, '#1f7a4c', 0, .1, 0); b.box(.42, .06, .66, '#f0b323', 0, .27, 0); b.box(.44, .05, .5, '#f0b323', 0, .58, -.06); b.box(.4, .24, .05, '#1f7a4c', 0, .32, -.27);
    for (const s of [-1, 1]) { b.rod([s * .19, .3, .2], [s * .19, .6, .14], .012, '#23262b'); b.add(new THREE.CylinderGeometry(.09, .09, .06, 12), '#23262b', s * .2, .09, -.2, { rz: PI / 2 }); }
    b.box(.3, .15, .06, '#1f7a4c', 0, .12, .33); b.ball(.04, '#ffe6a8', 0, .25, .37, { e: .3 }); b.add(new THREE.CylinderGeometry(.09, .09, .06, 12), '#23262b', 0, .09, .3, { rz: PI / 2 }); return b.mesh(mat);
  }
  function cow() {
    const b = new Build(), w = '#efe6d4'; b.box(.26, .24, .5, w, 0, .2, 0); b.box(.17, .18, .2, w, 0, .36, .32, { rx: .3 }); b.box(.12, .09, .08, '#d9a08a', 0, .36, .43);
    for (const s of [-1, 1]) { for (const z of [-.18, .18]) b.box(.065, .22, .065, w, s * .085, 0, z); b.rod([s * .06, .52, .3], [s * .13, .62, .32], .013, '#5a4632'); b.box(.1, .04, .05, '#c9b8a0', s * .13, .45, .27); }
    b.box(.27, .12, .16, '#9b5a35', 0, .33, -.08); b.torus(.12, .02, '#f08a1c', 0, .42, .2, { rx: .5 }); b.rod([0, .4, -.25], [.03, .14, -.3], .012, '#c9b8a0'); return b.mesh(mat);
  }
  function stall() {
    const b = new Build(); b.box(1, .4, .5, '#2f8f83', 0, 0, 0); b.box(1.08, .04, .58, '#e8c88a', 0, .4, 0); for (const x of [-.47, .47]) for (const z of [-.2, .2]) b.rod([x, .4, z], [x, 1.02, z], .015, '#7b5a3a');
    for (let i = 0; i < 8; i++) b.box(.145, .02, .82, i % 2 ? '#f2e6cc' : '#c93a2b', -.51 + i * .146, 1, .04, { rx: .16 });
    b.cyl(.1, .12, .15, '#b8b4aa', -.25, .44, 0); b.cyl(.03, .1, .05, '#b8b4aa', -.25, .59, 0); for (let i = 0; i < 5; i++) b.cyl(.028, .022, .06, '#b4532d', .05 + i * .08, .44, .12, { seg: 8 }); b.ball(.05, '#ffe6a8', .3, .9, .1, { e: .28 }); return b.mesh(mat);
  }
  function label(m, t, w, h, x, y, z) { const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, .04), [0, 0, 0, 0, C.paper({ map: t }), 0].map(v => v || C.paper({ color: '#5a3420' }))); s.position.set(x, y, z); s.castShadow = true; m.add(s); return s; }

  C.reseed(1234);
  /* ---- red yard: childhood ---- */
  const parents = house(2, 2, 1.3, '#e9a15c', '#fbeecb', { fl: 2, first: 2, n: 3, door: 1, balcony: 0, shut: '#2f8f83', roof: 2 | 8, dc: '#1f6f73' });
  put(parents, -4.7, -5.6, 0);
  put(house(1.3, 1.6, 1.2, '#7fb7ae', '#f5e6c0', { shut: '#c5582b', roof: 1 }), -6.75, -6.5, .3);
  put(house(1.5, 1.15, 1.15, '#d98aa0', '#fbeecb', { awn: '#c93a2b', roof: 8 }), -6.8, -4.3, PI / 2);
  put(house(1.0, 1.5, .9, '#e6c25a', '#a63d2f', { roof: 2 }), -6.75, -2.5, PI / 2);
  const school = (() => {
    const m = house(1.9, 1.15, .9, '#f0d27a', '#8e2f25', { fl: 1, n: 4, door: 1, roof: 0 }); const b = new Build();
    b.box(.5, .5, .4, '#f0d27a', 0, 1.15, 0); b.shape(arch(.3, .38), .42, '#5a2a22', 0, 1.18, -.21); b.add(new THREE.ConeGeometry(.42, .3, 4), '#8e2f25', 0, 1.8, 0, { ry: PI / 4 });
    m.add(b.mesh(mat)); const bell = new Build(); bell.lathe([[.11, -.16], [.085, -.08], [.06, 0], [0, .02]], '#d9a43a', 0, 0, 0); bell.ball(.03, '#8a5a1a', 0, -.16, 0); m.bell = bell.mesh(mat); m.bell.position.set(0, 1.48, .24); m.add(m.bell);
    label(m, C.sign('विद्यालय', '#8e2f25', '#fbeecb'), .95, .28, 0, 1.0, .5); return m;
  })();
  put(school, -2.55, -6.55, PI / 2);
  put(tree(1.5, LEAF), -3.55, -6.95, 0); put(tree(1.05, LEAF), -5.95, -5.0, 0); put(cow(), -5.9, -2.35, .9); put(lamp(), -1.75, -1.85, 0);
  /* ---- green yard: youth ---- */
  const cinema = (() => {
    const m = house(2.1, 1.7, 1.1, '#c94f6d', '#f6d98a', { fl: 2, n: 3, door: 1, roof: 0, dc: '#33205a' }); label(m, C.sign('सिनेमा  CINEMA', '#33205a', '#ffd25e', 768, 160, 78), 1.75, .37, 0, 1.92, .5);
    const b = new Build(); for (let i = 0; i < 16; i++) b.ball(.028, '#ffe6a8', -.87 + i * .116, 1.7, .55, { e: .22, seg: 7 }); m.add(b.mesh(mat)); return m;
  })();
  put(cinema, 4.7, -2.85, 0);
  put(stall(), 2.55, -2.25, 0); put(rick(), 6.55, -1.9, -PI / 2 + .1);
  put(house(1.3, 2.2, 1.2, '#6d9ec4', '#fbeecb', { shut: '#e8a33a', roof: 5 }), 6.8, -4.3, -PI / 2);
  put(house(1.6, 1.5, 1.1, '#e8b88a', '#7a2350', { awn: '#2f8f83', roof: 10 }), 2.7, -6.8, 0);
  put(tree(1.2, LEAF), 2.5, -4.1, 0, { when: 'before' });
  put(house(1.2, 1.7, 1, '#9cc08a', '#fbeecb', { roof: 3 }), 6.8, -6.8, -.4);
  const wheel = new THREE.Group(); {
    const b = new Build(); for (const z of [-.16, .16]) { b.torus(1.05, .025, '#d8487a', 0, 0, z); b.torus(.62, .016, '#f4b92a', 0, 0, z); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.rod([0, 0, z], [Math.cos(a) * 1.05, Math.sin(a) * 1.05, z], .014, '#fbeecb'); b.ball(.032, '#ffe6a8', Math.cos(a + .39) * 1.05, Math.sin(a + .39) * 1.05, z * 1.1, { e: .24, seg: 7 }); } }
    b.rod([0, 0, -.24], [0, 0, .24], .05, '#7a2350'); wheel.disc = b.mesh(mat); wheel.disc.position.y = 1.35; wheel.add(wheel.disc); wheel.cars = [];
    for (let i = 0; i < 8; i++) { const c = new Build(); c.box(.24, .14, .26, ['#c5281f', '#1f7a4c', '#eaa51d', '#1f4f96'][i % 4], 0, -.26, 0); c.box(.26, .02, .28, '#fbeecb', 0, -.02, 0); for (const x of [-.1, .1]) c.rod([x, -.14, 0], [x, 0, 0], .008, '#fbeecb'); const m = c.mesh(mat); wheel.cars.push(m); wheel.add(m); }
    const l = new Build(); for (const z of [-.3, .3]) for (const x of [-.55, .55]) l.rod([x, 0, z], [0, 1.35, z * .85], .032, '#7a2350'); l.box(1.4, .06, .8, '#a88c68', 0, 0, 0); wheel.add(l.mesh(mat));
  }
  put(wheel, 4.7, -5.5, -.25);
  /* the small house that waits for you both */
  const ours = house(1.45, 1.5, 1.15, '#f3d9a4', '#b5402c', { fl: 2, n: 2, door: 0, first: 1, shut: '#3a7f86', roof: 8 | 2, dc: '#b5402c' });
  put(ours, 2.6, -4.35, -PI / 2, { when: 'ours' });
  /* ---- yellow yard: work ---- */
  const clock = (() => {
    const b = new Build(); b.wall = '#d9b48a'; b.trim = '#7d3b2a'; b.box(1, .1, 1, '#a88c68', 0, 0, 0); b.box(.8, 2.5, .8, '#c96a48', 0, .05, 0); for (const y of [.8, 1.6, 2.4]) b.box(.9, .06, .9, '#fbeecb', 0, y, 0); b.box(.66, .7, .66, '#c96a48', 0, 2.5, 0); b.add(new THREE.ConeGeometry(.6, .55, 4), '#3a5f6b', 0, 3.45, 0, { ry: PI / 4 }); b.ball(.06, '#e7b84a', 0, 3.75, 0);
    for (let s = 0; s < 4; s++) { const m = new THREE.Matrix4().makeRotationY(s * PI / 2); b.add(new THREE.CylinderGeometry(.27, .27, .05, 24), '#fdf4d8', 0, 2.86, .33, { m, rx: PI / 2, e: .35 }); win(b, 0, .95, .4, .2, .45, '#fbeecb', { ry: s * PI / 2 }); win(b, 0, 1.75, .4, .2, .45, '#fbeecb', { ry: s * PI / 2 }); }
    const m = b.mesh(mat); m.hands = []; for (let s = 0; s < 4; s++) { const p = new THREE.Group(); p.rotation.y = s * PI / 2; m.add(p); for (const [l, w] of [[.21, .022], [.14, .034]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(w, l, .015).translate(0, l / 2, 0), C.paper({ color: '#2b1a14' })); h.position.set(0, 2.86, .372); p.add(h); m.hands.push([h, l > .2 ? 12 : 1]); } } return m;
  })();
  put(clock, 2.55, 2.6, 0);
  const cits = ['#8fa9b8', '#d7a77a', '#b7694f', '#7f9a8c', '#c9b08a', '#a87f98', '#6f88a5', '#d6c08a'];
  [[4.35, 2.75, 1.4, 2.5, 1.2, PI], [6.5, 2.7, 1.5, 3.1, 1.3, PI], [2.65, 4.6, 1.3, 2.9, 1.3, -PI / 2], [4.8, 4.8, 1.5, 3.7, 1.4, PI], [6.7, 5, 1.3, 2.6, 1.3, PI], [2.7, 6.6, 1.3, 2.2, 1.3, -PI / 2], [4.7, 6.8, 1.5, 3, 1.1, 0], [6.7, 6.9, 1.2, 3.5, 1.1, 0]].forEach((a, i) => put(house(a[2], a[3], a[4], cits[i], i % 2 ? '#fbeecb' : '#5a3a3a', { fl: Math.round(a[3] / .55), roof: 1 + i % 4 * 2, n: 3 }), a[0], a[1], a[5]));
  put(rick(), 1.95, 3.6, 0); put(lamp(), 5.4, 1.8, 0); put(lamp(), 1.8, 5.6, 0);
  /* ---- blue yard: evening ---- */
  const temple = (() => {
    const b = new Build(), w = '#efe0c4', o = '#d98a4a'; b.box(2, .14, 1.9, '#c9b08a', 0, 0, 0); b.box(1.7, .12, 1.6, '#d8c19a', 0, .14, 0); b.box(1.1, .9, 1, w, 0, .26, -.15); b.box(1.24, .08, 1.14, o, 0, 1.16, -.15);
    b.lathe([[.52, 0], [.56, .2], [.52, .5], [.42, .85], [.26, 1.2], [.16, 1.34], [.24, 1.4], [.24, 1.47], [.1, 1.54], [.05, 1.7], [0, 1.78]], w, 0, 1.24, -.15, { seg: 14 }); for (let i = 0; i < 4; i++) b.lathe([[.16, 0], [.18, .14], [.12, .4], [0, .56]], o, Math.cos(i * PI / 2 + PI / 4) * .56, 1.24, Math.sin(i * PI / 2 + PI / 4) * .56 - .15, { seg: 10 });
    b.shape(arch(.46, .72), .05, o, 0, .26, .35); b.shape(arch(.36, .62), .065, '#5a2a22', 0, .26, .35, { e: .2 }); b.rod([0, 2.95, -.15], [0, 3.4, -.15], .012, '#7b5a3a'); b.shape((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.36, .1); s.lineTo(0, .22); return s; })(), .01, '#e8701f', 0, 3.17, -.15); return b.mesh(mat);
  })();
  put(temple, -5.7, 6.1, PI * .75);
  put(house(1.3, 1.5, 1.2, '#93a8c4', '#fbeecb', { shut: '#7a2350', roof: 8 }), -6.8, 3.6, PI / 2); put(house(1.2, 1.25, 1, '#d8b0a0', '#5a3a4a', { roof: 2 }), -2.5, 6.9, PI / 2);
  put(tree(2, FALL), -3.9, 5.3, 0); put(tree(1.2, FALL, 1), -6.8, 2.1, 0); put(tree(1.2, FALL, 1), -6.2, 4.7, 0); put(lamp(), -5.4, 1.85, 0); put(lamp(), -1.75, 2.0, 0);
  { const b = new Build(); b.box(.8, .05, .26, '#8a5a35', 0, .24, 0); b.box(.8, .2, .04, '#8a5a35', 0, .34, -.13, { rx: -.15 }); for (const x of [-.32, .32]) b.box(.05, .24, .22, '#3b2c2a', x, 0, 0); put(b.mesh(mat), -4.6, 2.3, PI, { noDuck: 1 }); }

  /* ---- home: the pavilion in the middle ---- */
  const home = new THREE.Group(); {
    const b = new Build(), w = '#f6e7c6', g = '#dca13c';
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(.34, .1, .34, w, x, 0, z); b.lathe([[.12, 0], [.13, .08], [.085, .16], [.075, .8], [.11, .92], [.15, 1.0]], w, x, .1, z, { seg: 12 }); b.box(.32, .08, .32, g, x, 1.08, z); }
    for (let s = 0; s < 4; s++) { // cusped arches
      const m = new THREE.Matrix4().makeRotationY(s * PI / 2), sh = new THREE.Shape(); sh.moveTo(-1.02, 0); sh.lineTo(-1.02, .48); sh.lineTo(1.02, .48); sh.lineTo(1.02, 0); for (let i = 1; i <= 7; i++) { const a = i / 7 * PI, x = Math.cos(a) * 1.02, y = Math.sin(a) * .36, a0 = (i - .5) / 7 * PI; sh.quadraticCurveTo(Math.cos(a0) * .9, Math.sin(a0) * .22, x, y); } b.shape(sh, .1, w, 0, .95, .95, { m });
    }
    b.box(2.7, .09, 2.7, w, 0, 1.43, 0); b.box(2.5, .06, 2.5, g, 0, 1.52, 0);
    b.lathe([[1.06, 0], [1.1, .12], [1.14, .3], [1.08, .52], [.9, .78], [.6, 1], [.28, 1.16], [.12, 1.26], [.1, 1.34]], '#f0d9ac', 0, 1.58, 0, { seg: 24 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.rod([Math.cos(a) * 1.13, 1.85, Math.sin(a) * 1.13], [Math.cos(a) * .6, 2.6, Math.sin(a) * .6], .014, g); }
    b.ball(.13, g, 0, 2.98, 0); b.cyl(.004, .05, .3, g, 0, 3.05, 0); for (const x of [-1.08, 1.08]) for (const z of [-1.08, 1.08]) b.lathe([[.2, 0], [.22, .1], [.12, .26], [0, .36]], g, x, 1.56, z, { seg: 12 });
    const m = b.mesh(mat); home.add(m);
  } put(home, 0, 0, 0);

  /* ---- tiles: each square, one year ---- */
  const cells = []; const add = (c, r) => cells.push([c - 7, r - 7]);
  for (let i = 1; i < 6; i++) add(i, 6); for (let i = 5; i >= 0; i--) add(6, i); add(7, 0); for (let i = 0; i < 6; i++) add(8, i); for (let i = 9; i < 15; i++) add(i, 6); add(14, 7); for (let i = 14; i > 8; i--) add(i, 8); for (let i = 9; i < 15; i++) add(8, i); add(7, 14); for (let i = 14; i > 8; i--) add(6, i); for (let i = 5; i >= 0; i--) add(i, 8); add(0, 7);
  for (let i = 1; i < 6; i++) add(i, 7); cells.push([0, 0]); // 51..55 the red lane, 56 home
  const all = cells.slice(0, 56).map(c => [...c]); all.push([-7, -1]); for (let i = 1; i < 6; i++) { all.push([0, i - 7], [7 - i, 0], [0, 7 - i]); }
  const tint = {}; [[0, COL.red], [13, COL.green], [26, COL.yellow], [39, COL.blue]].forEach(([i, c]) => tint[i] = c); for (let i = 51; i < 56; i++) tint[i] = COL.red; for (let i = 0; i < 5; i++) { tint[57 + i * 3] = COL.green; tint[58 + i * 3] = COL.yellow; tint[59 + i * 3] = COL.blue; }
  const tiles = new THREE.InstancedMesh(new C.RoundedBox(.93, .1, .93, 2, .03), C.paper({ rough: .78 }), all.length); tiles.receiveShadow = tiles.castShadow = true;
  C.reseed(77); const tilt = all.map(() => [rr(-.012, .012), rr(-.025, .025), rr(-.012, .012), rr(.95, 1.05)]); all.forEach((_, i) => tiles.setColorAt(i, new THREE.Color(tint[i] || pick(['#e9d3a4', '#e3ca98', '#efdcb2'])).multiplyScalar(tilt[i][3]))); scene.add(tiles);
  const stars = new Build(); for (const [i, c] of [[8, COL.maroon], [21, COL.maroon], [34, COL.maroon], [47, COL.maroon], [0, COL.cream], [13, COL.cream], [26, COL.cream], [39, COL.cream]]) stars.shape(star(.3, .14), .012, c, cells[i][0], .028, cells[i][1], { rx: -PI / 2 }); const starM = stars.mesh(C.paper({ vc: 1 }), false); scene.add(starM);
  const dm = new THREE.Object3D();
  function setTiles(up, press, wave) { // press(i) -> 0..1, wave(i) -> height
    tiles.visible = starM.visible = up > .001; if (!tiles.visible) return;
    all.forEach((c, i) => { const p = press(i); dm.position.set(c[0], -.052 + .042 * up - p * .018 + (i < 57 ? wave(i) : 0), c[1]); dm.rotation.set(tilt[i][0], tilt[i][1], tilt[i][2]); dm.scale.set(1, 1, 1); dm.updateMatrix(); tiles.setMatrixAt(i, dm.matrix); }); tiles.instanceMatrix.needsUpdate = true; starM.position.y = .004 - .044 * (1 - up);
  }

  /* ---- sky things: kites, paper clouds, a paper sun ---- */
  const kites = []; C.reseed(8);
  [[-5.2, 4.6, -4.4, -4.9, -5.6, '#d8487a', '#f4b92a'], [-2.6, 5.1, -5.8, -6.6, -6.4, '#1e8b8b', '#fbeecb'], [-7.2, 5.4, -6.6, -6.7, -4.2, '#e8701f', '#5c1420'], [-3.4, 3.8, -7.2, -2.6, -6.5, '#1f4f96', '#eaa51d'], [.6, 5.6, -7.4, -4.4, -5.6, '#c5281f', '#fbeecb'], [-6, 3.9, -8.4, -6.8, -6.4, '#6a4a9c', '#f4b92a']].forEach(([x, y, z, ax, az, c1, c2], i) => {
    const g = new THREE.Group(), b = new Build(), s = .46, tri = (p, c) => { const h = new THREE.Shape(); h.moveTo(...p[0]); h.lineTo(...p[1]); h.lineTo(...p[2]); b.shape(h, .008, c, 0, 0, 0); };
    tri([[0, s], [-s, 0], [0, 0]], c1); tri([[0, s], [0, 0], [s, 0]], c2); tri([[0, -s], [0, 0], [-s, 0]], c2); tri([[0, -s], [s, 0], [0, 0]], c1); tri([[-.1, -s - .14], [.1, -s - .14], [0, -s + .04]], c1); b.rod([0, -s, .012], [0, s, .012], .007, '#7b5a3a'); b.rod([-s, 0, .012], [s, 0, .012], .006, '#7b5a3a');
    const m = b.mesh(mat); m.rotation.x = -.35; g.add(m); g.position.set(x, y, z); scene.add(g);
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)), new THREE.LineBasicMaterial({ color: '#fff3d8', transparent: true, opacity: .55 })); line.frustumCulled = false; scene.add(line); kites.push({ g, m, line, p: [x, y, z], a: [ax, 1.9, az], s: i * 1.7 });
  });
  const clouds = new THREE.Group(); scene.add(clouds); {
    const cm = C.paper({ vc: 1, color: '#ffffff' }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rr(-.2, .2), R = rr(12.5, 17), y = i % 3 ? rr(-.2, 1.1) : rr(2.6, 4.4), b = new Build(), n = 4, s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.absarc(1.25, .32, .34, -PI / 2, PI / 2 + .3, false); s.absarc(.5, .7, .55, -.1, PI - .4, false); s.absarc(-.45, .55, .46, .7, PI, false); s.absarc(-1.2, .3, .32, PI / 2, PI * 1.5, false); b.shape(s, .05, '#fff6e4', 0, 0, 0); b.shape(s, .05, '#f1dcc0', .35, -.12, -.12, { s: .8 }); b.rod([0, .9, 0], [0, 12, 0], .008, '#efe3c8'); const m = b.mesh(cm, false); m.position.set(Math.cos(a) * R, y, Math.sin(a) * R); m.lookAt(0, y, 0); m.scale.setScalar(rr(1.1, 2)); clouds.add(m); }
  }

  /* ---- motion ---- */
  const back = x => { x = Math.min(1, Math.max(0, x)); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function update(o) { // o: {rise, ours, time, dt, cam, tgt, life, bell, kite}
    const ax = o.cam.x, az = o.cam.z, bx = o.tgt.x, bz = o.tgt.z, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    for (const it of items) {
      let k = o.rise; if (it.when === 'ours') k = o.ours * 22; if (it.when === 'before') k = Math.min(k, 22 * (1 - o.ours));
      const e = back((k - it.d) / 2.6); it.k = e;
      // anything between the lens and the token politely folds down
      let duck = 0; if (!it.noDuck) { const s = Math.min(1, Math.max(0, ((it.x - ax) * dx + (it.z - az) * dz) / L2)), px = ax + dx * s, pz = az + dz * s, d = Math.hypot(it.x - px, it.z - pz), y = o.cam.y + (o.tgt.y - o.cam.y) * s; if (s < .93 && d < it.r + .55 && y < it.h + .7) duck = 1; if (o.me && !it.noDuck) { const mx = o.me.x - ax, mz = o.me.z - az, w = Math.min(1, Math.max(0, ((it.x - ax) * mx + (it.z - az) * mz) / (mx * mx + mz * mz || 1))); if (w < .95 && Math.hypot(it.x - ax - mx * w, it.z - az - mz * w) < it.r + .4 && o.cam.y + (.4 - o.cam.y) * w < it.h + .3) duck = 1; } const cx = it.x - ax, cz = it.z - az; if (Math.hypot(cx, cz) < it.r + 3.1 && o.cam.y < it.h + 2.6) duck = 1; }
      it.duck += (duck - it.duck) * (1 - Math.exp(-o.dt * 4)); const sc = Math.max(.0001, e * (1 - it.duck * .985));
      it.g.visible = sc > .01; it.g.scale.set(.6 + .4 * Math.min(1, e), sc, .6 + .4 * Math.min(1, e)); it.g.rotation.z = (1 - Math.min(1, e)) * .22 * (it.seed - .5);
    }
    wheel.disc.rotation.z = o.time * .22 * o.life; wheel.cars.forEach((c, i) => { const a = i * PI / 4 + wheel.disc.rotation.z; c.position.set(Math.cos(a) * 1.05, 1.35 + Math.sin(a) * 1.05, 0); c.rotation.z = Math.sin(o.time * 1.4 + i) * .08; });
    school.bell.rotation.z = Math.sin(o.time * 9) * .5 * o.bell; clock.hands.forEach(([h, s]) => h.rotation.z = -o.years * 1.6 * s);
    kites.forEach(k => {
      const s = o.kite; k.g.visible = k.line.visible = s > .02; if (s <= .02) return; const w = o.time * .8 + k.s;
      k.g.position.set(k.p[0] + Math.sin(w) * .35, k.p[1] * s + Math.sin(w * 1.7) * .16, k.p[2] + Math.cos(w * .8) * .22); k.g.rotation.set(0, Math.sin(w * .6) * .3 + .3, Math.sin(w * 1.3) * .22); k.g.scale.setScalar(Math.min(1, s));
      const P = k.line.geometry.attributes.position; for (let i = 0; i < 17; i++) { const f = i / 16, g = k.g.position; P.setXYZ(i, k.a[0] + (g.x - k.a[0]) * f, k.a[1] + (g.y - k.a[1]) * f - Math.sin(f * PI) * .5, k.a[2] + (g.z - k.a[2]) * f); } P.needsUpdate = true;
    });
    clouds.children.forEach((c, i) => { c.rotation.z = Math.sin(o.time * .5 + i * 2) * .035; c.visible = (c.position.x - ax) * dx + (c.position.z - az) * dz > L2 * 1.25; }); clouds.position.y = (1 - o.cloud) * 14; clouds.visible = o.cloud > .02;
  }
  return { cells, update, setTiles, mat, items, home, named: { parents, school, cinema, ours, wheel, clock }, make: { house, tree, lamp, stall, rick, cow, win, label, LEAF, FALL } };
};
