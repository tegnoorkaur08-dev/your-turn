/* craft.js: the handmade look. Paper/wood material, geometry builder, painted textures. */
window.YT = window.YT || {};
YT.craft = function (THREE, RoundedBoxGeometry, low) {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length)];

  /* ---------- shared 3D noise, cheap to sample on phones ---------- */
  const N = 32, nd = new Uint16Array(N * N * N);
  for (let i = 0; i < nd.length; i++) nd[i] = THREE.DataUtils.toHalfFloat(rnd());
  const noiseTex = new THREE.Data3DTexture(nd, N, N, N);
  noiseTex.format = THREE.RedFormat; noiseTex.type = THREE.HalfFloatType;
  noiseTex.minFilter = noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.needsUpdate = true;

  const shared = { uWet: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uHT: { value: null }, uHM: { value: new THREE.Matrix4() }, uHK: { value: 0 } };

  /* Paper, card and lacquered wood. Everything in the film wears this. */
  function paper(o = {}) {
    const u = {
      uN: { value: noiseTex }, uHT: shared.uHT, uHM: shared.uHM, uHK: shared.uHK, uWet: shared.uWet, uLit: o.lit || shared.uLit,
      uWear: { value: o.wear || 0 }, uFade: { value: o.fade || 0 },
      uUnder: { value: new THREE.Color(o.under || '#c7a273') },
      uScale: { value: o.scale || 1 }, uBump: { value: o.bump === undefined ? 1 : o.bump },
      uGlow: { value: new THREE.Color(o.glow || '#ff9a3c') }
    };
    const m = new THREE.MeshStandardMaterial({
      color: o.color || '#ffffff', map: o.map || null, vertexColors: !!o.vc,
      roughness: o.rough === undefined ? 0.86 : o.rough, metalness: o.metal || 0,
      side: o.side || THREE.FrontSide, envMapIntensity: o.env === undefined ? 1 : o.env
    });
    m.userData.u = u;
    m.customProgramCacheKey = () => 'paper';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aE; varying float vE; varying vec3 vOP; varying vec3 vWP; uniform float uScale;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          { vec4 wq=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            wq=instanceMatrix*wq;
          #endif
          vWP=(modelMatrix*wq).xyz; }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vE=aE; vOP=position*uScale;
          #ifdef USE_INSTANCING
            vOP+=instanceMatrix[3].xyz*3.17;
          #endif`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          precision highp sampler3D;
          uniform sampler3D uN; uniform float uWear,uFade,uWet,uLit,uBump; uniform vec3 uUnder,uGlow;
          varying float vE; varying vec3 vOP; varying vec3 vWP; float gW; uniform sampler2D uHT; uniform mat4 uHM; uniform float uHK;
          float n3(vec3 p){return texture(uN,p/32.).r;}
          float fb(vec3 p){return n3(p)*.55+n3(p*2.07+3.1)*.3+n3(p*4.3+7.7)*.15;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float bl=fb(vOP*2.2), sp=n3(vOP*34.), fi=n3(vOP*vec3(70.,9.,70.));
          diffuseColor.rgb*=.86+.28*bl; diffuseColor.rgb*=.93+.14*sp*fi*1.6;
          float g0=dot(diffuseColor.rgb,vec3(.33));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(g0),vec3(.74,.66,.56),.55),uFade);
          gW=0.; if(uWear>.001){ float ch=fb(vOP*6.5+11.)*.75+n3(vOP*22.)*.25;
          gW=smoothstep(0.,.035,uWear-ch); }
          diffuseColor.rgb=mix(diffuseColor.rgb,uUnder*(.72+.5*fi),gW);
          diffuseColor.rgb*=1.-.4*uWet;
          if(uHK>.002){ vec2 q=(uHM*vec4(vWP,1.)).xy*.5+.5; if(q.x>.0&&q.x<1.&&q.y>.0&&q.y<1.){ float s=0.; for(int i=0;i<8;i++){float a=float(i)*2.4; s+=texture2D(uHT,q+vec2(cos(a),sin(a))*.0011*float(i)).r;} diffuseColor.rgb*=1.-uHK*(1.-s/8.); } }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.9,gW); roughnessFactor*=.88+.24*sp;
          if(uWet>.001) roughnessFactor=mix(roughnessFactor,.16+.3*fb(vOP*1.4),uWet*.85);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float h=(sp*.35+fi*.4+bl*1.1-gW*1.4)*.012*uBump;
            vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
            float k=clamp(1.3-length(fwidth(vOP))*9.,0.,1.);
            vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1);
            vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*k;
            normal=normalize(abs(dt)*normal-gr); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if(vE>.001){ float on=smoothstep(vE-.08,vE,uLit);
            totalEmissiveRadiance+=uGlow*on*(1.5+1.1*bl);
            diffuseColor.rgb*=1.-.6*on; }`);
    };
    return m;
  }

  /* ---------- builder: many painted parts, one draw call ---------- */
  const cache = {};
  const geo = (k, f) => cache[k] || (cache[k] = f());
  const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), NM = new THREE.Matrix3();
  class Build {
    constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.i = []; }
    add(g, col, x = 0, y = 0, z = 0, o = {}) {
      E.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ'); Q.setFromEuler(E);
      const s = o.s || 1; S.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1));
      M.compose(V.set(x, y, z), Q, S); if (o.m) M.premultiply(o.m); NM.getNormalMatrix(M);
      const P = g.attributes.position, G = g.attributes.normal, off = this.p.length / 3, C = new THREE.Color(col);
      if (!o.flat) { const j = rr(.95, 1.05); C.multiplyScalar(j); }
      for (let k = 0; k < P.count; k++) {
        V.fromBufferAttribute(P, k).applyMatrix4(M); this.p.push(V.x, V.y, V.z);
        V.fromBufferAttribute(G, k).applyMatrix3(NM).normalize(); this.n.push(V.x, V.y, V.z);
        this.c.push(C.r, C.g, C.b); this.e.push(o.e || 0);
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(off + g.index.getX(k));
      else for (let k = 0; k < P.count; k++) this.i.push(off + k);
      return this;
    }
    box(w, h, d, col, x, y, z, o) { // y is the base of the box
      const r = Math.min(.03, w * .22, h * .22, d * .22);
      return this.add(geo(`b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`, () => new RoundedBoxGeometry(w, h, d, 1, r)), col, x, y + h / 2, z, o);
    }
    cyl(r1, r2, h, col, x, y, z, o = {}) {
      return this.add(geo(`c${r1},${r2},${h},${o.seg || 14}`, () => new THREE.CylinderGeometry(r1, r2, h, o.seg || 14)), col, x, y + h / 2, z, o);
    }
    ball(r, col, x, y, z, o = {}) { return this.add(geo('s' + (o.seg || 14), () => new THREE.SphereGeometry(1, o.seg || 14, 10)), col, x, y, z, { ...o, s: r }); }
    fold(r, col, x, y, z, o = {}) { return this.add(geo('ico', () => new THREE.IcosahedronGeometry(1, 1)), col, x, y, z, { rx: rnd() * 6, ry: rnd() * 6, ...o, s: r }); }
    lathe(pts, col, x, y, z, o = {}) {
      return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 28, o.ps || 0, o.pl || Math.PI * 2), col, x, y, z, o);
    }
    shape(sh, depth, col, x, y, z, o = {}) {
      return this.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 10 }), col, x, y, z, o);
    }
    torus(R, r, col, x, y, z, o = {}) { return this.add(geo(`t${R},${r}`, () => new THREE.TorusGeometry(R, r, 8, 30)), col, x, y, z, o); }
    rod(a, b, r, col, o = {}) {
      const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
      const m = new THREE.Matrix4().compose(A.addScaledVector(D, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(r, L, r));
      return this.add(geo('rod', () => new THREE.CylinderGeometry(1, 1, 1, 7)), col, 0, 0, 0, { ...o, m });
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 1));
      g.setIndex(this.i); return g;
    }
    mesh(mat, cast = true) {
      const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; return m;
    }
  }

  const arch = (w, h) => {
    const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r);
    s.quadraticCurveTo(r, h - r * .25, 0, h); s.quadraticCurveTo(-r, h - r * .25, -r, h - r); s.lineTo(-r, 0); return s;
  };
  const star = (R, r, n = 5) => {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    s.closePath(); return s;
  };

  /* ---------- painted canvases ---------- */
  const COL = { red: '#c5281f', green: '#1f7a4c', yellow: '#eaa51d', blue: '#1f4f96', cream: '#f0dfb8', ink: '#2b1a14', maroon: '#5c1420', pink: '#d8487a', orange: '#e8701f', teal: '#1e8b8b' };
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function tex(c, srgb = true) {
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 4 : 8; return t;
  }
  function age(g, w, h, n, dark = 'rgba(70,35,10,', light = 'rgba(255,240,205,') {
    for (let i = 0; i < n; i++) { // stains and rubs
      const x = rnd() * w, y = rnd() * h, r = rr(.004, .06) * w, a = rr(.02, .07);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rnd() < .6 ? dark : light;
      gr.addColorStop(0, c + a + ')'); gr.addColorStop(1, c + '0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.lineCap = 'round';
    for (let i = 0; i < n * 3; i++) { // scratches
      const x = rnd() * w, y = rnd() * h, l = rr(.004, .05) * w, a = rnd() * 6.3;
      g.strokeStyle = (rnd() < .65 ? light : dark) + rr(.05, .3) + ')'; g.lineWidth = rr(.0003, .0011) * w;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }
  const lotus = (g, x, y, r, n, c1, c2, c3) => {
    for (const [k, c, q] of [[1, c1, 0], [.72, c2, .5], [.42, c3, 0]]) for (let i = 0; i < n; i++) {
      g.save(); g.translate(x, y); g.rotate((i + q) / n * Math.PI * 2); g.fillStyle = c;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * k * .34, -r * k * .35, r * k * .2, -r * k * .75, 0, -r * k); g.bezierCurveTo(-r * k * .2, -r * k * .75, -r * k * .34, -r * k * .35, 0, 0); g.fill(); g.restore();
    }
    g.fillStyle = c2; g.beginPath(); g.arc(x, y, r * .13, 0, 7); g.fill();
  };
  const paisley = (g, x, y, r, rot, c1, c2) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(r, r);
    for (const [k, c] of [[1, c1], [.68, c2], [.38, c1]]) {
      g.save(); g.scale(k, k); g.fillStyle = c; g.beginPath(); g.moveTo(.1, -1.1);
      g.bezierCurveTo(-.2, -.8, .75, -.4, .7, .25); g.bezierCurveTo(.62, .95, -.6, .95, -.62, .2); g.bezierCurveTo(-.6, -.35, -.25, -.75, .1, -1.1); g.fill(); g.restore();
    }
    g.restore();
  };

  /* The Ludo board, drawn in board units: one unit is one square. */
  function drawBoard(g) {
    const sq = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    sq(0, 0, 15, 15, COL.cream);
    const yards = [[0, 0, COL.red, '#8f1712'], [9, 0, COL.green, '#0f5434'], [9, 9, COL.yellow, '#b9700c'], [0, 9, COL.blue, '#123566']];
    for (const [x, y, c, d] of yards) {
      sq(x, y, 6, 6, c);
      g.strokeStyle = COL.cream; g.lineWidth = .05; g.strokeRect(x + .22, y + .22, 5.56, 5.56);
      g.fillStyle = COL.cream; // temple-border teeth
      for (let i = 0; i < 18; i++) for (const s of [0, 1, 2, 3]) {
        g.save(); g.translate(x + 3, y + 3); g.rotate(s * Math.PI / 2); g.translate(-2.7 + i * .3, -2.72);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(.3, 0); g.lineTo(.15, .2); g.fill(); g.restore();
      }
      g.fillStyle = COL.cream; g.beginPath(); g.arc(x + 3, y + 3, 2.12, 0, 7); g.fill();
      g.fillStyle = d; g.beginPath(); g.arc(x + 3, y + 3, 2.02, 0, 7); g.fill();
      g.fillStyle = COL.cream; g.beginPath(); g.arc(x + 3, y + 3, 1.95, 0, 7); g.fill();
      for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; g.fillStyle = i % 2 ? c : d; g.beginPath(); g.arc(x + 3 + Math.cos(a) * 1.8, y + 3 + Math.sin(a) * 1.8, .06, 0, 7); g.fill(); }
      lotus(g, x + 3, y + 3, .85, 12, c, COL.cream, d);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2, px = x + 3 + Math.cos(a) * 1.22, py = y + 3 + Math.sin(a) * 1.22;
        g.fillStyle = d; g.beginPath(); g.arc(px, py, .44, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(px, py, .38, 0, 7); g.fill();
        g.strokeStyle = COL.cream; g.lineWidth = .025; g.beginPath(); g.arc(px, py, .3, 0, 7); g.stroke();
      }
      for (const [a, b] of [[.85, .85], [5.15, .85], [5.15, 5.15], [.85, 5.15]]) paisley(g, x + a, y + b, .36, Math.atan2(b - 3, a - 3) + Math.PI / 2, COL.cream, d);
    }
    const cell = (c, r, col) => { sq(c, r, 1, 1, col); g.strokeStyle = COL.ink; g.lineWidth = .022; g.strokeRect(c, r, 1, 1); };
    for (let i = 0; i < 6; i++) for (let k = 6; k < 9; k++) for (const [c, r] of [[i, k], [9 + i, k], [k, i], [k, 9 + i]]) cell(c, r, '#f4e6c4');
    for (let i = 1; i < 6; i++) { cell(i, 7, COL.red); cell(7, i, COL.green); cell(14 - i, 7, COL.yellow); cell(7, 14 - i, COL.blue); }
    cell(1, 6, COL.red); cell(8, 1, COL.green); cell(13, 8, COL.yellow); cell(6, 13, COL.blue);
    for (const [a, b, c] of [[[6, 6], [6, 9], COL.red], [[6, 6], [9, 6], COL.green], [[9, 6], [9, 9], COL.yellow], [[6, 9], [9, 9], COL.blue]]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(7.5, 7.5); g.fill(); g.strokeStyle = COL.cream; g.lineWidth = .05; g.stroke();
    }
    lotus(g, 7.5, 7.5, .62, 10, COL.cream, COL.orange, COL.cream);
    g.strokeStyle = COL.ink; g.lineWidth = .07; g.strokeRect(.04, .04, 14.92, 14.92);
    seed = 99; age(g, 15, 15, 240);
    for (const v of [0, 1]) { // fold lines, worn white
      for (let i = 0; i < 260; i++) {
        const p = rnd() * 15, q = 7.5 + (rnd() - .5) * .09, l = rr(.03, .3); g.strokeStyle = `rgba(250,236,205,${rr(.15, .6)})`; g.lineWidth = rr(.008, .03);
        g.beginPath(); v ? (g.moveTo(q, p), g.lineTo(q, p + l)) : (g.moveTo(p, q), g.lineTo(p + l, q)); g.stroke();
      }
    }
  }
  function boardPanels() {
    const px = low ? 1024 : 2048;
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => tex(canvas(px, px, g => { g.scale(px / 7.5, px / 7.5); g.translate(-7.5 * i, -7.5 * j); drawBoard(g); })));
  }

  /* Box lid: an old printed toy label. */
  function lid() {
    const px = low ? 1024 : 2048;
    return tex(canvas(px, px, g => {
      g.scale(px / 100, px / 100); seed = 41;
      g.fillStyle = COL.maroon; g.fillRect(0, 0, 100, 100);
      g.fillStyle = COL.yellow; g.fillRect(3, 3, 94, 94);
      const cs = [COL.red, COL.green, COL.blue, COL.orange];
      for (let s = 0; s < 4; s++) for (let i = 0; i < 22; i++) {
        g.save(); g.translate(50, 50); g.rotate(s * Math.PI / 2); g.translate(-46 + i * 4.18, -46);
        g.fillStyle = cs[(i + s) % 4]; g.beginPath(); g.moveTo(0, 0); g.lineTo(4.18, 0); g.lineTo(2.09, 5); g.fill(); g.restore();
      }
      g.fillStyle = COL.maroon; g.fillRect(9.6, 9.6, 80.8, 80.8);
      g.save(); g.beginPath(); g.rect(11, 11, 78, 78); g.clip();
      g.fillStyle = '#12355f'; g.fillRect(11, 11, 78, 78);
      for (let i = 0; i < 40; i++) { // sunburst
        g.fillStyle = i % 2 ? '#e9b43a' : '#d9482a'; g.beginPath(); g.moveTo(50, 63); const a = i / 40 * Math.PI * 2, b = (i + 1) / 40 * Math.PI * 2;
        g.lineTo(50 + Math.cos(a) * 90, 63 + Math.sin(a) * 90); g.lineTo(50 + Math.cos(b) * 90, 63 + Math.sin(b) * 90); g.fill();
      }
      g.restore();
      for (const [x, y, r] of [[17, 17, 0], [83, 17, 1.57], [83, 83, 3.14], [17, 83, 4.71]]) paisley(g, x, y, 4.6, r - .78, COL.cream, COL.maroon);
      g.fillStyle = COL.maroon; g.beginPath(); g.arc(50, 63, 21.6, 0, 7); g.fill(); g.fillStyle = COL.cream; g.beginPath(); g.arc(50, 63, 20.4, 0, 7); g.fill();
      for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; g.fillStyle = cs[i % 4]; g.beginPath(); g.arc(50 + Math.cos(a) * 18.4, 63 + Math.sin(a) * 18.4, .85, 0, 7); g.fill(); }
      const pawn = (x, y, s, c, d) => {
        g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = d; g.beginPath(); g.ellipse(0, 0, 4.6, 1.5, 0, 0, 7); g.fill();
        g.fillStyle = c; g.beginPath(); g.moveTo(-4.4, -.4); g.quadraticCurveTo(-1.6, -3, -1.3, -9); g.lineTo(1.3, -9); g.quadraticCurveTo(1.6, -3, 4.4, -.4); g.fill();
        g.beginPath(); g.arc(0, -11, 2.7, 0, 7); g.fill(); g.fillStyle = COL.cream; g.beginPath(); g.ellipse(-.9, -11.9, .7, .9, .5, 0, 7); g.fill(); g.fillRect(-1.5, -8.6, 3, .7); g.restore();
      };
      pawn(41, 73, 1.15, COL.red, '#7d120d'); pawn(59.5, 73, .78, COL.blue, '#0d2750');
      g.save(); g.translate(51, 68.8); g.rotate(-.14); g.fillStyle = '#fff7e2'; g.strokeStyle = COL.ink; g.lineWidth = .4; g.beginPath(); g.roundRect(-3.6, -3.6, 7.2, 7.2, 1.2); g.fill(); g.stroke();
      g.fillStyle = COL.ink; for (const x of [-1.6, 1.6]) for (const y of [-2, 0, 2]) { g.beginPath(); g.arc(x, y, .62, 0, 7); g.fill(); } g.restore();
      // title plate
      g.fillStyle = COL.maroon; g.beginPath(); g.roundRect(13.5, 16.5, 73, 23.5, 3); g.fill();
      g.strokeStyle = COL.yellow; g.lineWidth = .7; g.beginPath(); g.roundRect(15, 18, 70, 20.5, 2.2); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '13.6px "Yatra One", "Rozha One", Georgia, serif';
      g.fillStyle = COL.red; g.fillText('Your Turn', 50.6, 29.7); g.fillStyle = COL.cream; g.fillText('Your Turn', 50, 29);
      g.font = '4.3px "Yatra One", serif'; g.fillStyle = COL.maroon; g.fillText('आपकी बारी', 50, 77.4);
      age(g, 100, 100, 260);
      for (let i = 0; i < 700; i++) { // rubbed edges
        const s = Math.floor(rnd() * 4), p = rnd() * 100, d = Math.pow(rnd(), 3) * 3.4; const [x, y] = [[p, d], [100 - d, p], [p, 100 - d], [d, p]][s];
        g.fillStyle = `rgba(205,170,120,${rr(.2, .8)})`; g.beginPath(); g.ellipse(x, y, rr(.2, 1.3), rr(.1, .5), rnd() * 3, 0, 7); g.fill();
      }
    }));
  }

  function wood() {
    const c = canvas(1024, 1024, (g, w, h) => {
      seed = 5; const n = 4;
      for (let p = 0; p < n; p++) {
        const x0 = p * w / n, pw = w / n, b = rr(.85, 1.15);
        g.fillStyle = `rgb(${78 * b | 0},${40 * b | 0},${22 * b | 0})`; g.fillRect(x0, 0, pw, h);
        g.save(); g.beginPath(); g.rect(x0, 0, pw, h); g.clip(); const ph = rnd() * 9;
        for (let i = 0; i < 130; i++) {
          const x = x0 + rnd() * pw; g.strokeStyle = rnd() < .6 ? `rgba(25,9,3,${rr(.08, .35)})` : `rgba(180,105,55,${rr(.04, .16)})`; g.lineWidth = rr(.4, 2.6); g.beginPath();
          for (let y = 0; y <= h; y += 32) { const q = x + Math.sin(y / h * Math.PI * 2 + ph + x * .02) * 9; y ? g.lineTo(q, y) : g.moveTo(q, y); } g.stroke();
        }
        g.restore(); g.fillStyle = 'rgba(8,3,1,.9)'; g.fillRect(x0 - 2, 0, 4, h);
      }
    });
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  /* block-printed cloth on the back of the board */
  function cloth() {
    const t = tex(canvas(1024, 1024, (g, w) => {
      seed = 52; g.fillStyle = '#6e1a1c'; g.fillRect(0, 0, w, w); const n = 8, s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) * s + rr(-2, 2), y = (j + .5) * s + rr(-2, 2); g.globalAlpha = rr(.65, .95); if ((i + j) % 2) lotus(g, x, y, s * .3, 8, '#d9a441', '#6e1a1c', '#ecd9ac'); else paisley(g, x, y, s * .24, ((i * 3 + j) % 4) * 1.57, '#d9a441', '#8f2a24'); g.fillStyle = '#ecd9ac'; g.beginPath(); g.arc(x + s / 2, y + s / 2, 5, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = '#d9a441'; g.lineWidth = 7; g.strokeRect(18, 18, w - 36, w - 36); age(g, w, w, 160);
    })); return t;
  }
  /* Kantha quilt for mother's lap. */
  function quilt() {
    return tex(canvas(512, 512, (g, w) => {
      seed = 23; const cs = ['#c93a5e', '#e8a33a', '#2f8f83', '#f0dfb8', '#7a2350', '#e2713a'], n = 6, s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        g.fillStyle = cs[(i * 2 + j * 3 + (i * j) % 2) % 6]; g.fillRect(i * s, j * s, s, s);
        g.fillStyle = cs[(i + j * 2 + 3) % 6]; g.globalAlpha = .75;
        if ((i + j) % 3 == 0) lotus(g, i * s + s / 2, j * s + s / 2, s * .36, 8, cs[(i + 3) % 6], cs[3], cs[(j + 1) % 6]);
        else if ((i + j) % 3 == 1) for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(i * s + (k % 3 + .5) * s / 3, j * s + ((k / 3 | 0) + .5) * s / 3, 6, 0, 7); g.fill(); }
        else for (let k = 0; k < 4; k++) g.fillRect(i * s + k * s / 4, j * s, s / 10, s);
        g.globalAlpha = 1;
      }
      g.strokeStyle = 'rgba(255,246,222,.85)'; g.lineWidth = 2; g.setLineDash([8, 7]);
      for (let k = 0; k < 36; k++) { g.beginPath(); g.moveTo(0, k * 14.2 + 5); g.lineTo(w, k * 14.2 + 5); g.stroke(); }
    }));
  }
  function sign(text, bg, fg, w = 512, h = 160, font = 84) {
    return tex(canvas(w, h, g => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24);
      g.font = `${font}px "Yatra One", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillText(text, w / 2 + 5, h / 2 + 9); g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 4);
      seed = 61; age(g, w, h, 40);
    }));
  }
  return { THREE, low, rnd, rr, pick, paper, Build, arch, star, COL, shared, boardPanels, lid, wood, cloth, quilt, sign, canvas, tex, reseed: n => { seed = n; } };
};
