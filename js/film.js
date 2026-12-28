/* film.js: one life, told as one game of Ludo. The picture is a function of t, the distance scrolled; only thrown dice keep a clock. */
YT.film = async function (THREE, RoundedBoxGeometry, RoomEnvironment, say) {
  const $ = id => document.getElementById(id), PI = Math.PI, D2R = PI / 180;
  const coarse = matchMedia('(pointer:coarse)').matches, low = coarse || Math.min(innerWidth, innerHeight) < 560;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const tick = () => new Promise(r => setTimeout(r, 0));

  { const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], n = c.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))([\s\S]*?)(#elif defined\( SHADOWMAP_TYPE_VSM \))/, (_, a, b, d) => a + '\nvec2 hp=1.6/shadowMapSize;float hs=texture2DCompare(shadowMap,shadowCoord.xy,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+hp,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-hp,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+vec2(hp.x,-hp.y),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+vec2(-hp.x,hp.y),shadowCoord.z);if(hs<.5)shadow=0.;else if(hs>4.5)shadow=1.;else{' + b + '}\n' + d); THREE = { ...THREE }; YT.softOK = n !== c; if (YT.softOK) THREE.ShaderChunk[k] = n; } // only the edge of a shadow pays for softness
  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .3, 160);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .05).texture; scene.fog = new THREE.Fog('#000', 20, 60);
  const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 1536); { const c = sun.shadow.camera, r = low ? 8 : 9.5; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 50; } sun.shadow.bias = -.0006; sun.shadow.normalBias = .025; sun.shadow.radius = 3.2; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#fff', '#000', 1); scene.add(hemi);

  say(.15); await tick();
  const C = YT.craft(THREE, RoundedBoxGeometry, low); C.RoundedBox = RoundedBoxGeometry; say(.25); await tick();
  const town = YT.town(C, scene); say(.5); await tick();
  const K = YT.cast(C, scene); say(.7); await tick();
  const G = YT.game(town.cells), { track, one, MOVES } = G, TH = YT.threads(THREE, scene), snd = YT.sound(), T = K.T, D = YT.dice(THREE, K.die.size);
  const own = new THREE.PointLight('#ffb25e', 0, 6, 1.7); scene.add(own); K.sky.scale.setScalar(2);
  { const b = new C.Build(); b.box(1.7, .5, 1, '#c5281f', 0, 0, 0); b.box(1.72, .4, .8, '#f3dfae', 0, .05, 0); b.box(1.2, .012, .7, '#f4b92a', 0, .5, 0); b.shape(C.star(.26, .12), .01, '#c5281f', 0, .515, 0, { rx: -PI / 2 }); b.box(1.4, .05, .05, '#d8b98a', .4, 0, .95, { ry: .5 }); b.ball(.06, '#3a1b12', 1.02, .03, .6); const m = b.mesh(C.paper({ vc: 1 })); m.position.set(-3, 0, -4.35); m.rotation.y = .06; K.match = m; } // the matchbox that lit the candle
  scene.add(K.match); K.quilt.visible = false;

  /* ================= time ================= */
  const END = 120, DAWN = 109.5, YARD = G.yards[0], PAV = [-1.3, 1.3, -1.3, 1.3, 2], inYard = [-4.95, -4.25, -3.65, -2.95, .8], matchbox = [-3.9, -2.1, -4.9, -3.8, .5];
  const aim = { // where each of your throws lands, what it may hit, and how it is seen
    10.5: { p: [-2.9, -2.2], y: 0, from: 24, cam: [16, 36, 7.9], walls: [matchbox, inYard], seed: 7 }, 13.5: { p: [-2.7, -2.4], y: 0, from: 30, cam: [10, 34, 7.6], walls: [matchbox, inYard], seed: 11 },
    26.5: { p: [-3.2, .3], y: .04, from: -62, cam: [-26, 36, 7.4], walls: [PAV, [-2.35, -1.6, -1.35, -.65, .8]], seed: 31 }, 35: { p: [3, .2], dx: .8, y: .04, from: 78, cam: [58, 36, 7.4], walls: [PAV, [4.65, 5.35, -1.35, -.65, .8]], seed: 21 },
    45: { p: [-2.9, -2.3], y: 0, from: 20, cam: [20, 34, 7.4], walls: [inYard], seed: 5 }, 81: { p: [-4.4, 1], y: .04, from: -66, cam: [-44, 35, 7], walls: [[-3.35, -2.65, -.35, .35, .8]], seed: 13 }, 111: { p: [-2.9, -2.2], y: 0, from: 24, cam: [16, 36, 7.9], walls: [inYard], seed: 19 }
  };
  const ROLLS = MOVES.filter(m => m.you).map(m => ({ t: m.t, n: m.n, ...aim[m.t], c: -1, hi: 0, hover: new THREE.Quaternion() }));
  for (const r of ROLLS) { r.pl = D.plan({ ...r, th: 0 }); r.fin = r.pl.end; r.dur = r.pl.T + (r.n === 6 ? 1.15 : 1.25); }
  const GATES = [{ t: 0, k: 'open' }, ...ROLLS.map(r => ({ t: r.t, k: 'roll', r }))];
  say(.85); await tick();

  /* the dice red's other years bring: they tumble in ahead of it as you scroll */
  const UP = new THREE.Vector3(0, 1, 0), FACE = { 6: [0, 1, 0], 1: [0, -1, 0], 5: [1, 0, 0], 2: [-1, 0, 0], 4: [0, 0, 1], 3: [0, 0, -1] };
  const THROWS = MOVES.filter(m => !m.you).map((m, i) => { const a = m.p || G.on(0, Math.min(54.6, m.u + m.n + 1.75)), b = G.on(0, Math.min(54, m.u + m.n + .5)), dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz) || 1, dir = m.p ? [.8, .6] : [dx / l, dz / l]; return { ...m, x: a[0], z: a[1], dir, ax: new THREE.Vector3(dir[1], 0, -dir[0]), q: new THREE.Quaternion().setFromAxisAngle(UP, .35 + i * 1.3 % .7).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACE[m.n]), UP)) }; });

  const wear = one([[14, 0], [31, .16], [37.2, .22], [38.8, .36], [56, .38], [68, .42], [84, .5]]), fade = one([[14, 0], [38, .05], [60, .1], [72, .26], [84, .42]]), grow = one([[14, .62], [17, .68], [25, .78], [30, 1], [138, 1]]), old = one([[64, 0], [74, .6], [82, 1]]);
  const rise = one([[14.4, 0], [18.5, 22], [37.4, 22], [39.6, 0], [47, 0], [52, 22], [85.3, 22], [87.2, 0], [113.2, 0], [117, 22]]), ours = one([[52.4, 0], [54, 1], [85.3, 1], [86.6, 0], [113.2, 0], [116, 1]]);
  const cloud = one([[14.5, 0], [17.5, 1], [36, 1], [37.6, 0], [47.5, 0], [50, 1], [70, 1], [73, 0]]), rain = one([[38, 0], [39.4, 1], [44.6, 1], [46.2, .3], [47.6, 0]]), wet = one([[38, 0], [40, 1], [46, 1], [50, 0]]);
  const lit = one([[13.6, 0], [14.6, .16], [17, 0], [31, 0], [34, .5], [37, .4], [38.6, 0], [62, 0], [70, .6], [76, 1], [85.3, 1], [86.6, 0], [113, 0], [117, 1.1]]);
  const candleH = one([[0, 1], [84, .3], [100, .2], [120, .9]]), bokeh = one([[8, 1], [15, 0], [74, 0], [78, 1], [84.5, 1], [87, 0]]);
  const hearth = one([[70, 0], [76, 6], [81, 8], [83.4, 9], [84.4, 12], [85.4, 10], [86.5, 8], [88, 3], [96, 14], [109, 8], [116, 26], [120, 26]]), warm = one([[13.6, 0], [14.6, 7], [16.5, 0], [57.2, 0], [58, 9], [59.4, 6], [61, 0], [76, 0], [79, 3], [85.3, 5], [86, 0], [DAWN, 0], [111, 1], [112, 8], [116, 3], [120, 3]]);

  /* petals in the good years, dry leaves in the later ones: one draw, moved by the graphics chip alone */
  const LF = (() => {
    const n = low ? 60 : 110, g = new THREE.InstancedBufferGeometry(), O = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.3, 0, .5, -.3, 0, .62, .1, .12, 0, .42, .05, -.62, .1, .12], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]);
    let s = 5; for (let i = 0; i < n * 4; i++) { s = s * 16807 % 2147483647; O[i] = s / 2147483647; } g.setAttribute('o', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = n;
    const u = { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Vector3() }, l: { value: new THREE.Color() }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec4 o;uniform float t,k;uniform vec3 c;varying vec2 h;void main(){float w=t*(.5+o.w)+o.x*40.;vec3 q=vec3(o.x*11.+t*.35,o.y*5.-t*(.28+.22*o.w),o.z*11.+t*.12);q.x+=c.x*-1.;q.z+=c.z*-1.;q=vec3(mod(q.x,11.)-5.5+c.x,mod(q.y,5.),mod(q.z,11.)-5.5+c.z);q.x+=sin(w)*.3;q.z+=cos(w*.8)*.25;float s=(.055+.05*o.w)*smoothstep(1.6,3.4,distance(q,cameraPosition))*step(o.w*.98+.01,k)*smoothstep(0.,.25,q.y)*smoothstep(5.,4.2,q.y);float a=w*1.7,b=w*1.1;vec3 p=position*s;p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;h=vec2(o.z,.75+.35*sin(a));gl_Position=projectionMatrix*viewMatrix*vec4(q+p,1.);}', fragmentShader: 'uniform vec3 l,a,b;varying vec2 h;void main(){gl_FragColor=vec4(mix(a,b,h.x)*l*h.y,1.);}' }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return { m, u };
  })();
  const drift = one([[49.4, 0], [50.2, .55], [55.6, .5], [57, 0], [60.8, 0], [62.4, .8], [70, 1], [73, .5], [75, 0]]), PINK = [new THREE.Color('#f2a0b4'), new THREE.Color('#fbe3d0')], DRY = [new THREE.Color('#c9581c'), new THREE.Color('#e0a02c')];
  /* ---- how heavy the scroll is: slow years, fast years, the fall ---- */
  const weight = one([[0, 1], [9, .95], [15, 1], [17, 1.35], [25, 1.45], [26.6, .7], [31.5, .7], [33, 1.6], [36, 1.2], [38.5, 1.4], [44, 1.5], [46, 1.2], [49, 1], [49.8, 2.6], [50.6, 1.1], [53.4, 1], [54.2, 2.6], [55, 1], [56, .9], [58, 1.7], [59.4, 1], [60.6, 2], [61.4, 1], [66, .85], [73, 1.1], [78, 1.5], [83.8, 1.5], [84.6, 2.6], [85.4, 1.4], [86.4, .4], [111, .4], [114, .6], [120, .6]]);
  const CAPS = [[14.6, 16.6, .8], [31.9, 34.9, 1.1], [37, 40, 1.7], [49.4, 50.4, .42], [53.8, 54.7, .4], [57.7, 59.1, .8], [60.1, 61.4, .6], [64.1, 65.4, .5], [66.8, 68, .5], [70.2, 71.2, .45], [82.2, 83.8, .9], [83.8, 85.4, .45], [85.4, 87.6, 1.9], [87.6, 92.4, 1.5], [92.4, 96.6, 1.4], [96.6, 101.6, 1.9], [101.6, 107, 1.6], [107, 111, 2.8], [113.4, 121, 1.8]];
  const cap = t => { for (const c of CAPS) if (t >= c[0] && t < c[1]) return c[2]; return 4; }; // the last pictures take the time they need
  const TB = 8, table = [0]; for (let i = 1; i <= END * TB; i++) table.push(table[i - 1] + weight((i - .5) / TB) / TB);
  const toS = t => { const k = clamp(t, 0, END) * TB, i = Math.min(END * TB - 1, Math.floor(k)); return lerp(table[i], table[i + 1], k - i); };
  const toT = s => { let a = 0, b = END * TB; while (b - a > 1) { const m = a + b >> 1; table[m] <= s ? a = m : b = m; } return clamp((a + (s - table[a]) / (table[b] - table[a])) / TB, 0, END); };

  /* ================= the threads ================= */
  const RISE = .1, lifeOf = (k, a, b) => { const p = []; for (let t = a; t <= b; t += .06) { const w = G.where(k, t), s = G.side(k, Math.max(0, G.U[k](t)), k ? .13 * (k - 2.4) : 0); p.push([w[0] + s[0], (t - 8) * RISE, w[1] + s[1], t]); } return TH.soften(p); };
  const beadsOf = (k, pts, a, b) => G.steps(k, a, b).map(t => { const i = Math.min(pts.length - 1, Math.round((t - a) / .06)); return pts[i]; });
  const lives = [['#ff3a24', 0, G.BORN, G.HOME], ['#28d27c', 1, 8.2, 98], ['#ffb51f', 2, 8.9, 76], ['#3f86ff', 3, 8, 112]].map(([c, k, a, b]) => { const pts = lifeOf(k, a, b); return { ...TH.make(c, pts, beadsOf(k, pts, a, b)), a, b }; });
  /* yours: the real seconds you spent on every part of the way. No two people draw the same one. */
  const BIN = 4, P0 = 8, P1 = G.HOME, pace = new Float32Array((P1 - P0) * BIN); let yours = null;
  function weave() {
    if (yours) yours.drop(); const n = pace.length, acc = [0]; for (let i = 0; i < n; i++) acc.push(acc[i] + .05 + Math.min(12, pace[i])); const top = acc[n], pts = [], beads = [], M = 900; let last = -1;
    for (let i = 0; i <= M; i++) { const f = i / M * n, j = Math.min(n - 1, Math.floor(f)), u = i / M * 56, w = G.on(0, u), s = G.side(0, u, .3 * (1 - G.ss(52, 56, u))); pts.push([w[0] + s[0], .3 + G.lerp(acc[j], acc[j + 1], f - j) / top * 8.6, w[1] + s[1], i / M * 100]); if (Math.floor(u + .001) > last) { last++; beads.push(i); } }
    const sm = TH.soften(pts, 4); yours = TH.make('#fff0cf', sm, beads.map(i => sm[i]));
  }

  /* ================= the camera: t, target x, z, y, distance, azimuth, elevation, follow, lens, blur ================= */
  const CAM = track([
    [0, -.3, -.2, .7, 17.5, 16, 46, 0, 34, .55], [2.2, 0, 0, .8, 15.6, 4, 44, 0, 34, .7], [4.4, .4, 0, .9, 19, -14, 46, 0, 34, .5], [6.8, 0, 0, 0, 23.5, -2, 54, 0, 34, .45], [8.3, 0, 0, 0, 22, 4, 48, 0, 34, .45], [9.8, -3.3, -2.8, .3, 8, 18, 34, 0, 33, .9],
    [11.4, -3.6, -2.7, .4, 6.4, 30, 22, 0, 34, 1], [13, -3.4, -2.8, .35, 7, 20, 30, 0, 33, 1], [14.6, .5, .2, .5, 5, -8, 17, 1, 36, .9], [17, .9, .1, .4, 5.4, -34, 28, 1, 36, .9], [21, .7, .1, .4, 5.8, -46, 30, 1, 36, .9], [25, .5, 0, .4, 5.4, -38, 29, 1, 36, .9],
    [27.6, .3, -.5, .5, 7.2, 6, 26, 1, 40, .6], [29.6, 0, 0, .5, 7.8, 22, 25, 1, 44, .5], [31.4, 0, .1, .5, 6.6, 34, 22, 1, 38, .8], [33.4, .1, 0, .5, 5, 20, 18, 1, 36, 1], [36.2, -.2, .1, .4, 6, 54, 24, 1, 36, .9], [37.3, -.1, 0, .5, 6.6, 46, 26, 1, 38, .8],
    [38.7, 0, 0, .4, 7.4, 34, 33, 1, 38, .8], [41.6, 0, .1, .34, 5.2, 26, 15, 1, 36, 1], [44.2, .5, .3, .35, 6.4, 20, 28, 1, 34, 1], [46.4, .5, .2, .5, 5.2, -4, 16, 1, 36, .9], [49, .8, 0, .5, 6.6, -30, 28, 1, 38, .8], [51.8, .2, -.4, .6, 7.2, 4, 23, 1, 38, .7], [54, .25, -.2, .45, 5, -14, 21, 1, 37, .8], [56, 0, .1, .6, 6.8, 26, 22, 1, 38, .7],
    [58.2, 0, 0, .42, 4.7, 40, 15, 1, 36, 1], [60.7, -.3, 0, .42, 5, 6, 20, 1, 36, .9], [62, -.4, 0, .5, 6.6, 26, 24, 1, 37, .8], [64.4, 0, .1, .45, 5, 34, 17, 1, 36, .95], [65.4, 0, .1, .45, 5.2, 28, 17, 1, 36, .95], [67.4, -.7, -.3, .42, 6.4, 14, 21, 1, 36, .8], [68.6, -.3, -.2, .5, 6.8, -10, 22, 1, 37, .8], [70.2, 0, .35, .42, 5, -56, 17, 1, 36, .9], [71.1, 0, .3, .42, 5, -58, 17, 1, 36, .9], [72.6, 0, 0, .5, 6.3, -48, 21, 1, 36, .9], [74, .8, 0, .5, 6.4, -40, 20, 1, 36, .9],
    [77.4, .7, 0, .42, 5.2, -54, 26, 1, 35, 1], [80.4, .5, .1, .42, 5.2, -46, 26, 1, 35, 1], [82.4, .5, 0, .5, 5.2, -36, 15, 1, 35, .8], [83.9, 0, 0, .52, 4.9, -9, 7, 0, 35, .5], [85.4, 0, 0, .55, 5.3, 5, 8, 0, 35, .5], [87.4, 0, 0, 0, 50, 0, 87, 0, 20, .12], [92.6, 0, 0, 0, 50, 0, 87, 0, 20, .1],
    [96.4, 0, 0, 3.5, 27, 34, 13, 0, 34, .1], [98.4, 0, 0, 4, 27.5, 46, 10, 0, 34, .1], [102, 0, 0, 4.6, 28, 74, 12, 0, 34, .1], [106.8, 0, 0, 4, 26, 112, 16, 0, 34, .1], [DAWN, -3.4, -2.6, .4, 7.4, 24, 30, 0, 33, .8], [111.6, -3.7, -2.7, .4, 7, 18, 28, 0, 33, .9], [112.8, -5.6, -1.3, .4, 6, 6, 22, 0, 35, .9], [114.2, -5.5, -1, .4, 5.8, 2, 20, 0, 35, .9], [116.6, 0, 0, 3, 28, 16, 27, 0, 34, .25], [120, 0, 0, 3.2, 29.5, 30, 28, 0, 34, .2]]);

  /* light: t, sky, horizon, sun colour, sun power, azimuth, elevation, fill, fill colour, candle, exposure */
  const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const L = (t, a, b, s, p, az, el, f, fc, cd, ex) => [t, ...hex(a), ...hex(b), ...hex(s), p, az, el, f, ...hex(fc), cd, ex];
  const night = ['#0b0604', '#2a1109', '#ffa65c'], blue = ['#3f9fb5', '#a9d8c9', '#ffeac2'], noon = ['#3897ae', '#93d0c6', '#ffeecb'], deep = ['#05050d', '#0c0a18', '#8f9ce0'];
  const LIGHT = track([
    L(0, ...night, 3.3, -48, 44, .5, '#a06a48', 260, 1.3), L(8.9, ...night, 4.6, -38, 46, .4, '#9a6444', 90, 1.16), L(13.4, ...night, 4.6, -34, 46, .4, '#9a6444', 80, 1.14), L(15, '#e8a58c', '#ffcf98', '#ffc48a', 3, -62, 26, .9, '#ffd9bd', 0, .96),
    L(17.5, ...blue, 4.3, -58, 40, 1.3, '#d5ecee', 0, .85), L(26.4, ...blue, 4.6, -30, 52, 1.35, '#d5ecee', 0, .84), L(31.4, '#3a8fa8', '#ffc470', '#ffd98e', 4.4, 690, 40, 1.1, '#ffe6c4', 0, .88), L(33.4, '#7a4a78', '#ff9d62', '#ff9d58', 4, 662, 22, .8, '#ffb9a0', 0, .98), L(36.8, '#3a3a68', '#d0708a', '#ffa078', 3.2, 660, 26, .75, '#c0a0c8', 0, 1),
    L(37.9, '#2a313c', '#4c5764', '#a4bbd8', 1.5, 650, 42, .62, '#7f93ac', 0, 1.02), L(39.6, '#1d232c', '#323c48', '#a4bbd8', 1.2, 650, 50, .55, '#7f93ac', 0, 1.06), L(44.8, '#1f2732', '#3c4754', '#b0c4dc', 1.5, 650, 48, .58, '#8296b0', 0, 1.1), L(46.6, '#7f8fb0', '#ffc08c', '#ffd09c', 3.8, 658, 26, .95, '#e8d0c0', 0, .97),
    L(49.5, ...blue, 4.4, 662, 42, 1.3, '#dcecea', 0, .85), L(57, ...noon, 4.7, 690, 54, 1.4, '#dcecea', 0, .83), L(63, '#4c98a8', '#f4d6a0', '#ffe4ac', 4.6, 672, 38, 1.2, '#f0e6cc', 0, .87), L(68, '#8d5470', '#ff9f5e', '#ff9c56', 4.1, 660, 24, .82, '#f0b0a0', 0, .98), L(72.6, '#4a3058', '#d0684c', '#ff8d50', 3, 664, 22, .62, '#b08aa0', 10, 1.04), L(77, ...night, 3.4, 676, 40, .4, '#8a5a3c', 90, 1.16), L(85.3, ...night, 3, 682, 42, .42, '#8a5a3c', 95, 1.16),
    L(87, ...deep, .75, 690, 60, .3, '#5a62a0', 0, 1.1), L(95, ...deep, .6, 700, 50, .26, '#5a62a0', 0, 1.1), L(107, ...deep, .6, 720, 50, .26, '#5a62a0', 0, 1.1), L(DAWN, '#3a3a5c', '#c07858', '#ffb880', 2.2, 682, 24, .55, '#b8909c', 0, 1.06), L(112, '#e8a58c', '#ffcf98', '#ffc48a', 3.6, 664, 28, .9, '#ffd9bd', 0, .97), L(114.4, '#d98f80', '#ffc088', '#ffc080', 3.6, 662, 28, .8, '#ffccb0', 0, .98), L(118, '#33304e', '#c87450', '#ffae68', 2.6, 660, 34, .5, '#a08a98', 120, 1.06), L(120, '#33304e', '#c87450', '#ffae68', 2.6, 660, 34, .5, '#a08a98', 120, 1.06)]);

  const moodAt = (() => {
    const m = o => ({ hum: 0, father: 0, child: 0, pluck: 0, beat: 0, drone: 0, rain: 0, wind: 0, room: .5, crackle: 0, dark: 0, train: 0, tempo: 66, ...o });
    const Kf = [[0, m({ crackle: 1, drone: .35, room: 1 })], [8.6, m({ crackle: .7, drone: .5 })], [13.4, m({ crackle: .6, drone: .5 })], [15, m({ hum: .9, drone: .6, pluck: .3 })], [18, m({ hum: .5, pluck: .4, drone: .4, wind: .4, tempo: 58 })], [25.6, m({ pluck: .5, drone: .4, wind: .4, tempo: 58 })], [27, m({ beat: .8, pluck: .7, tempo: 128 })], [31.2, m({ beat: 1.1, pluck: .6, tempo: 164 })], [32.4, m({ pluck: 1, drone: .7, tempo: 78 })], [35.8, m({ pluck: .7, drone: .7, tempo: 72 })], [36.9, m({ dark: .5 })], [37.3, m({ room: .2 })], [39, m({ rain: .7, room: 1 })], [40, m({ rain: 1, dark: .8, room: 1 })], [44.6, m({ rain: 1, dark: .5, room: 1 })], [46.6, m({ rain: .3, pluck: .7, drone: .8, tempo: 72 })],
      [49, m({ pluck: 1, drone: .7, beat: .3, wind: .3, tempo: 92 })], [56, m({ pluck: 1, drone: .6, beat: .6, tempo: 112 })], [57.7, m({ pluck: .4, drone: .9, tempo: 80 })], [59.4, m({ pluck: 1, drone: .9, hum: .3, tempo: 96 })], [64, m({ pluck: 1, drone: .7, beat: .4, tempo: 104 })], [68, m({ pluck: 1, drone: .7, hum: .3, tempo: 80 })], [69.4, m({ pluck: .8, drone: .8, tempo: 92 })], [70.4, m({ beat: 1, pluck: .3, drone: 1, dark: .25, tempo: 124 })], [71.2, m({ beat: .9, pluck: .7, drone: .8, tempo: 124 })], [72.3, m({ pluck: 1, drone: .7, hum: .4, tempo: 84 })], [73, m({ pluck: .6, drone: .6, hum: .3, crackle: .4, tempo: 62 })], [78, m({ crackle: .8, hum: .25, tempo: 52 })], [82.6, m({ crackle: .7, drone: .5, hum: .4 })], [83.9, m({ hum: 1, father: .9, child: .9, pluck: 1.1, drone: .8, tempo: 92 })], [85.4, m({ hum: 1, father: .9, child: .9, pluck: 1.1, drone: .8, tempo: 92 })], [87, m({ drone: .6, wind: .3, room: .3 })], [92, m({ drone: .8, wind: .3, room: .3 })], [96, m({ drone: 1.3, hum: .3, tempo: 60 })], [99, m({ drone: 1.2, hum: .6, father: .5, child: .4, tempo: 62 })], [102, m({ drone: .9, hum: .2, tempo: 62 })], [107, m({ drone: 1, tempo: 62 })], [DAWN, m({ drone: .5, wind: .3 })], [111, m({ drone: .5, wind: .3 })], [113, m({ hum: .9, pluck: .6, drone: .7 })], [117, m({ hum: .9, father: .5, child: .5, pluck: 1, drone: .8, tempo: 70 })], [120, m({ hum: .6, father: .3, child: .3, pluck: .6, drone: .7, crackle: .4 })]];
    return t => { let i = 0; while (i < Kf.length - 2 && t > Kf[i + 1][0]) i++; const [a, A] = Kf[i], [b, B] = Kf[i + 1], k = clamp((t - a) / (b - a)), o = {}; for (const n in A) o[n] = lerp(A[n], B[n], k); return o; };
  })();

  /* the only words */
  const LINES = [[5.4, 8.4, 'One square. One year.'], [10.8, 13.1, 'Everyone waits to begin.'], [18.2, 23.4, 'Some years are slow.'], [27.4, 31.3, 'Some don’t wait for you.'], [32.1, 34.8, 'Some are for friends.'], [39.4, 43.8, 'Sometimes you go back to the start.'], [46.4, 49.2, 'You begin again.'], [49.8, 52.8, 'Some are for love.'], [54, 56.6, 'Some are for family.'], [60.3, 63, 'Some walk with you for a while.'], [63.2, 65.9, 'Some you meet again.'], [66.8, 69.2, 'Some begin late.'], [70.2, 72.6, 'You learn to keep going.'], [73.6, 77.4, 'Everyone gets home in their own time.'], [88, 92.2, 'From above, it looks like going in circles.'], [92.8, 96.6, 'But you never stopped climbing.'], [97.2, 101.4, 'Everyone has their own journey.'], [102, 107, 'This one is yours. Every pause, every rush.']];

  const v1c = new THREE.Color(), Y = UP, v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pos = new THREE.Vector3();
  function place(tk, x, z, h, o = {}) { // hop with squash, lean and weight
    const s = tk.size * (o.s === undefined ? 1 : o.s); tk.visible = s > .015; if (!tk.visible) return; const st = clamp(h * 1.6), sq = o.idle ? Math.sin(time * 2.1 + x * 3) * .012 : 0, H = o.H === undefined ? .42 : o.H;
    tk.position.set(x, (o.y === undefined ? .04 : o.y) + h * H + (o.lift || 0), z); tk.scale.set(s * (1.06 - .1 * st * H * 2 - sq), s * (.93 + .15 * st * H * 2 + sq), s * (1.06 - .1 * st * H * 2 - sq)); tk.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  }

  /* ================= post: miniature lens, bloom, print grain ================= */
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const main = rt({ depthBuffer: true, samples: 2 }); main.depthTexture = new THREE.DepthTexture(4, 4); main.depthTexture.type = THREE.UnsignedIntType; const half = rt(), dof = rt(), b1 = rt(), b2 = rt(), b3 = rt(), b4 = rt();
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), qs = new THREE.Scene().add(tri), qc = new THREE.Camera(); tri.frustumCulled = false;
  const pass = (fs, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fs });
  const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
  const COC = 'uniform sampler2D dep;uniform float nr,fr,foc,ap;float cz(vec2 p){float d=texture2D(dep,p).r;float z=nr*fr/(fr-d*(fr-nr));return clamp((z-foc)/z*ap*2.1,-1.,1.);}';
  const cu = { dep: main.depthTexture, nr: cam.near, fr: cam.far, foc: 6, ap: 1 };
  const mHalf = pass(COC + 'uniform sampler2D tx;uniform vec2 px;void main(){vec3 c=(texture2D(tx,v+px*vec2(.5,.5)).rgb+texture2D(tx,v+px*vec2(-.5,.5)).rgb+texture2D(tx,v+px*vec2(.5,-.5)).rgb+texture2D(tx,v+px*vec2(-.5,-.5)).rgb)*.25;gl_FragColor=vec4(min(c,vec3(12.)),abs(cz(v)));}', U({ tx: main.texture, px: new THREE.Vector2(), ...cu }));
  const TAP = low ? 18 : 26;
  const mDof = pass(`uniform sampler2D tx;uniform vec2 px;uniform float R;void main(){vec4 c=texture2D(tx,v);vec3 s=c.rgb;float w=1.,m=c.a;for(int i=1;i<${TAP};i++){float f=sqrt(float(i)/${TAP}.);float a=float(i)*2.39996;vec4 t=texture2D(tx,v+vec2(cos(a),sin(a))*f*R*px);float k=smoothstep(f-.25,f+.1,max(t.a,c.a*step(.0,t.a-c.a*.25)*c.a));k*=1.+dot(t.rgb,vec3(.2));s+=t.rgb*k;m+=t.a*k;w+=k;}gl_FragColor=vec4(s/w,m/w);}`, U({ tx: half.texture, px: new THREE.Vector2(), R: 12 }));
  const mBr = pass('uniform sampler2D tx;void main(){vec3 c=texture2D(tx,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.5,3.2,l),1.);}', U({ tx: half.texture }));
  const mBl = pass('uniform sampler2D tx;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=texture2D(tx,v+d*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}', U({ tx: null, d: new THREE.Vector2() }));
  const mOut = pass(COC + `uniform sampler2D tx,df,ba,bb;uniform float ex,ti,vg,dim,sepia;uniform vec2 res;
    vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec4 d=texture2D(df,v);vec3 c=texture2D(tx,v).rgb;float k=smoothstep(.07,.3,max(abs(cz(v)),d.a*.85));c=mix(c,d.rgb,k);c+=texture2D(ba,v).rgb*.32+texture2D(bb,v).rgb*.36;vec2 q=(v-.5)*vec2(min(1.,res.x/res.y),min(1.,res.y/res.x)*1.05);float vi=1.-vg*smoothstep(.18,.78,length(q)*1.25);c*=vi;c=aces(c*ex*1.18);float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*vec3(1.1,.93,.72),sepia);c=mix(vec3(g),c,1.1);c=c*(1.-dim);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*res+fract(ti)*61.)-.5)*.034;gl_FragColor=vec4(c,1.);}`, U({ tx: main.texture, df: dof.texture, ba: b2.texture, bb: b4.texture, ex: 1, ti: 0, vg: .6, dim: 0, sepia: 0, res: new THREE.Vector2(), ...cu }));
  const run = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
  const gpu = (() => { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
  const BUDGET = low ? 1.1e6 : /Intel|UHD|Iris|Vega|SwiftShader|Basic Render/i.test(gpu) ? 1.1e6 : 2.6e6; let soft = 1, dpr = 1, W = 0, Hh = 0; // how many dots this computer can paint sixty times a second
  function size() {
    W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight; dpr = Math.max(.7, Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75, Math.sqrt(BUDGET / (W * Hh))) * soft); renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false); const w = Math.max(8, W * dpr | 0), h = Math.max(8, Hh * dpr | 0); main.setSize(w, h); [half, dof].forEach(r => r.setSize(w >> 1, h >> 1)); [b1, b2].forEach(r => r.setSize(w >> 2, h >> 2)); [b3, b4].forEach(r => r.setSize(w >> 4, h >> 4));
    mHalf.uniforms.px.value.set(1 / w, 1 / h); mDof.uniforms.px.value.set(2 / w, 2 / h); mDof.uniforms.R.value = h / 2 * .021; mOut.uniforms.res.value.set(w, h); cam.aspect = W / Hh; K.dust.material.uniforms.px.value = dpr * Hh / 800; bounds();
  }
  let turn = 0, shP = 0, shEvery = 2;
  function post() {
    renderer.shadowMap.autoUpdate = false; if (turn++ % shEvery === 0 || Math.abs(p - shP) > .5) { renderer.shadowMap.needsUpdate = true; shP = p; } // shadows are redrawn every other picture
    renderer.setRenderTarget(main); renderer.render(scene, cam); run(mHalf, half); run(mDof, dof); run(mBr, b1);
    const bl = (a, b, sc) => { mBl.uniforms.tx.value = a.texture; mBl.uniforms.d.value.set(sc / b.width, 0); run(mBl, b); }, bv = (a, b, sc) => { mBl.uniforms.tx.value = a.texture; mBl.uniforms.d.value.set(0, sc / b.height); run(mBl, b); };
    bl(b1, b2, 1.2); bv(b2, b1, 1.2); bl(b1, b3, 1.2); bv(b3, b4, 1.4); bl(b1, b2, .6); run(mOut, null);
  }

  /* ================= one frame of the film ================= */
  let time = 0, townUp = 0, camAz = 0, p = 0, shake = 0, camShake = 0; const tgt = new THREE.Vector3(), skyC = new THREE.Color(), dieV = new THREE.Vector3(), eyes = { x: 0, y: 0, tx: 0, ty: 0 };
  const follow = t => { let x = 0, z = 0; for (let i = -4; i <= 4; i++) { const q = G.me(Math.max(8, t + i * .13)); x += q[0]; z += q[1]; } return [x / 9, z / 9]; };
  const bounce = e => e < .5 ? 1.5 * (1 - (e / .5) ** 2) + .1 * Math.sin(e / .5 * PI) : e < .8 ? .55 * 4 * ((e - .5) / .3) * (1 - (e - .5) / .3) : .14 * 4 * ((e - .8) / .2) * (1 - (e - .8) / .2);
  /* the people of red's life. One at a time: each has one short scene, then red walks on.
     Nobody goes the whole way with it. Only at the very end is anyone waiting. */
  const SLOT = { father: [-.66, -.42], mother: [-.04, -.86], kid: [.64, -.42] }; // round the middle of the board: home
  const cheer = (i, k) => calm ? 0 : Math.abs(Math.sin(time * (4.6 + i % 3 * .5) + i * 1.7)) * k;
  const FA = one([[21.2, 8], [22.8, 4], [24, 4], [24.6, 5], [26.9, 5], [28.3, 11], [29, 11], [29.8, 16], [30.5, 16], [31.4, 22], [33.7, 22], [35.2, 28]]), PAL = 34;
  const KID = one([[59, 21], [59.2, 21], [60.8, 30]]), kidS = one([[54, .5], [56, .58], [59.4, .84], [90, .9]]);
  function people(t, near, pair, drop) {
    const end = 1 - ss(85.4, 86.2, t), joy = ss(77.4, 78.4, t) * lerp(.2, .36, ss(82, 84, t)), at = (n, x, z, h, o) => { place(T[n], x, z, h, { H: .4, idle: 1, y: .04, ...o }); T[n].u.uFade.value = .16; };
    /* mother and father: there for the first step, and there again at the last one */
    [['mother', [-5.35, -4.25], 5], ['father', [-4.35, -4.6], 6]].forEach(([n, y, i]) => {
      if (t < 60) { const [s, high] = drop(7.4 + i * .08, 1), glad = ss(13.9, 14.4, t) * (1 - ss(17.2, 18, t)); at(n, y[0], y[1], cheer(i, glad * .8), { s: s * (1 - ss(37.4, 38.2, t)), y: 0, lift: high, H: .3 }); }
      else at(n, SLOT[n][0], SLOT[n][1], cheer(i, joy), { s: ss(66, 66.4, t) * end * .82 }); T[n].u.uWear.value = .1 + clamp(t / 84) * .3;
    });
    /* the friend: plays, races, watches one sunset, then runs on ahead */
    { const a = FA(t), q = G.on(0, a), sd = G.side(0, a, .2), play = t > 22.6 && t < 26.8 ? cheer(7, .45) : t > 32 && t < 33.6 ? cheer(7, .28) : 0; at('fa', q[0] + sd[0], q[1] + sd[1], Math.max(q[2], play), { s: ss(21.1, 21.7, t) * (1 - ss(34.7, 35.2, t)) * grow(t) * .88, ry: a * .3 }); }
    /* and, half a life later, the same friend on a star square: a hello, and on again */
    if (t > 40) { const q = G.on(0, PAL), sd = G.side(0, PAL, -.25), hi = ss(64.1, 64.3, t) * (1 - ss(65.3, 65.8, t)); at('fa', q[0] + sd[0], q[1] + sd[1], cheer(7, hi * .4), { s: ss(56, 56.4, t) * (1 - ss(70, 70.5, t)) * .9, rx: -.05 * Math.sin(t * 5) }); T.fa.u.uWear.value = .3; T.fa.u.uFade.value = .3; } else T.fa.u.uWear.value = .1;
    /* the partner: met on the fourth square of the second try, and stays behind on the twenty-fifth */
    { const lag = .9 * ss(.3, .9, near) * pair, a = t < 49.95 ? 5 - pair : Math.min(25, Math.max(4, G.U[0](t - .07) - lag)), q = G.on(0, a), sd = G.side(0, a, -.26 * pair), meet = ss(49.9, 50, t) * (1 - ss(50.1, 50.3, t)), bye = ss(60.9, 61.1, t) * (1 - ss(62, 62.4, t));
      at('lover', q[0] + sd[0], q[1] + sd[1], Math.max(q[2], cheer(9, Math.max(meet * .5, bye * .4))), { s: ss(46.9, 47.6, t) * (1 - ss(63.4, 64.2, t)) * .92, ry: a * .3 }); T.lover.u.uWear.value = clamp((t - 50) / 34) * .42; }
    /* the child: out of the front door, a square behind for a while, then faster than red; at home before it */
    { if (t < 65.8) { const a = t < 59 ? Math.max(16, G.U[0](t - .16) - 1) : KID(t), q = G.on(0, a), sd = G.side(0, a, .2), k = clamp((t - 53.95) / .55); let x = q[0] + sd[0], z = q[1] + sd[1], h = q[2]; if (k < 1) [x, z, h] = [lerp(1.85, x, k), lerp(-4.35, z, k), Math.abs(Math.sin(k * PI * 2))];
        at('kid', x, z, h, { s: ss(53.8, 54.1, t) * (1 - ss(60.1, 60.6, t)) * kidS(t), ry: a * .3, H: .5 }); }
      else at('kid', SLOT.kid[0], SLOT.kid[1], cheer(3, joy), { s: ss(66, 66.4, t) * end * .84 }); T.kid.u.uWear.value = clamp((t - 58) / 60) * .3; }
  }
  function pose(t, dt) {
    C.shared.uTime.value = time; C.shared.uHK.value = 0; const M = G.me(t), od = old(t), u = G.U[0](t), up = rise(t); townUp = ss(1, 9, up);
    /* box, lid, board */
    const lo = ss(1.1, 3.4, t), away = ss(3.2, 5.4, t); K.lid.visible = K.box.visible = t < 6.4; K.lid.position.set(-lo * 2 - lo * lo * 10, .72 + Math.sin(lo * PI * .62) * 6, -lo * 5); K.lid.rotation.set(-lo * .5, lo * .3, lo * .75); K.box.position.set(away * 24, -.34, away * 3);
    const lift = ss(2.4, 3.8, t) - ss(4.6, 5.6, t), op1 = ss(4.4, 5.6, t), op2 = ss(5.3, 6.6, t); K.fold(op1, op2); K.board.position.set(3.75 * (1 - op1), .12 * (1 - away) + lift * 3.1, 3.75 * (1 - op2));
    const mk = ss(6.6, 7.4, t) * (1 - ss(14.2, 14.9, t)); K.match.visible = mk > .01; K.match.scale.setScalar(Math.max(.001, mk));
    /* red */
    const drop = (a, x) => [ss(a, a + 1, t) * x, Math.pow(1 - clamp((t - a) / 1), 2) * 4]; let [s, high] = drop(6.7, grow(t)), rz = 0, rx = 0, hop = M[2], H = lerp(.46, .1, od);
    if (t > 11 && t < 12.6) { hop = Math.abs(Math.sin((t - 11) / .8 * PI)) * (1 - ss(11.9, 12.6, t)); H = .22; } // it tries, and has to wait
    if (M[4] > 0) { rz = -M[4] * 11; high = M[3]; } if (t >= G.FELL && t < 45.5) { rz = 1.38 * (1 - ss(43.2, 44.4, t)); high = .1 * (1 - ss(43.2, 44.4, t)); const up1 = ss(41, 41.9, t) * (1 - ss(42, 42.35, t)); rz -= up1 * .75; high += up1 * .06; } // it tries to rise, slips, and rises if (od > 0) rx = od * .07 * Math.sin(t * 5);
    const others = [['rival', 1], ['partner', 2], ['friend', 3]]; let near = 0;
    for (const [n, k] of others) {
      const ku = G.U[k](t), q = G.on(k, ku), hit = k === 2 ? ss(36.5, 37.1, t) * (1 - ss(38, 38.6, t)) : 0, sd = G.side(k, Math.max(0, ku), ku < 0 ? 0 : -.24 * (1 - hit) * (1 - ss(54.6, 56, ku))), [ks, kh] = drop(6.9 + k * .12, 1), gone = ss(55.4, 56, ku), end = ss(85.4, 86.2, t), hm = k === 2 ? gone : 0;
      place(T[n], q[0] + sd[0], q[1] + sd[1], q[2], { s: ks * (1 - gone) * (1 - end), y: ku < 0 ? 0 : .04, lift: kh, H: k === 1 ? .32 : .5, idle: 1, ry: ku * .2, rx: k === 3 && ku < 0 ? .08 * Math.sin(time * 1.3) : 0 }); T[n].u.uWear.value = .06 + clamp((t - 20) / 64) * (k === 3 ? .18 : .34); T[n].u.uFade.value = clamp((t - 50) / 40) * (k === 3 ? .1 : .3);
      if (T[n].visible && M[4] === 0 && u >= 0) near = Math.max(near, ss(1.15, .45, Math.hypot(q[0] - M[0], q[1] - M[1])) * (1 - hit) * (1 - hm));
    }
    const pair = ss(49.5, 49.95, t), ro = u >= 0 ? G.side(0, u, .25 * Math.max(near, t > 46 ? pair * (1 - ss(61, 61.4, t)) : 0, ss(63.8, 64.2, t) * (1 - ss(65.9, 66.3, t)))) : [0, 0], home = ss(85.4, 86, t), in56 = ss(55, 56, u); ro[0] = lerp(ro[0], 0, in56); ro[1] = lerp(ro[1], .24, in56); place(T.me, M[0] + ro[0], M[1] + ro[1], hop, { H, s: s * (1 - home), y: u < 0 ? 0 : .04, lift: high, rz, rx, ry: u * .3, idle: M[4] === 0 && rz === 0 }); T.me.u.uWear.value = wear(t); T.me.u.uFade.value = fade(t);
    people(t, near, pair, drop);
    /* the new one, not even painted yet */
    const ny = ss(108.4, 109.4, t); { let nu = clamp((t - 111.5) / 1.3) - 1; if (t > 113.6) nu = clamp((t - 114.2) * .8, 0, 3); const q = G.on(0, nu), c = time * .5 % 2.6, tryit = nu <= -1 && t > 109.4 && c < .8 ? Math.abs(Math.sin(c / .8 * PI * 2)) * .3 : 0; place(T.young, q[0], q[1], nu <= -1 ? tryit : q[2], { s: ny, y: nu < 0 ? 0 : .04, H: .5, idle: 1, ry: .4 }); }

    /* the dice */
    K.die.visible = false; K.die.scale.setScalar(1); let gc = 0, gr = null, rk = 0;
    for (const m of THROWS) { const e = clamp((t - m.t) / .8), out = m.b + .5; if (t < m.t || t > out) continue; const sz = ss(0, .22, e) * (1 - ss(out - .4, out, t)); if (sz < .01) continue; K.die.visible = true; K.die.scale.setScalar(sz); const g = 1 - (1 - e) * (1 - e), back = (1 - g) * 3.6; q1.setFromAxisAngle(m.ax, -(1 - g) * PI * 3.5).multiply(m.q); K.die.quaternion.copy(q1); K.die.position.set(m.x - m.dir[0] * back, (townUp > .5 ? .04 : 0) + K.die.lift(q1) + bounce(e) * .8, m.z - m.dir[1] * back); }
    for (const r of ROLLS) {
      if (Math.abs(t - r.t) > 1.2) continue; gr = r; gc = ss(r.t - .95, r.t - .12, t) * (1 - ss(r.t + .1, r.t + .85, t)); const sz = ss(r.t - .8, r.t - .2, t) * (1 - ss(r.t + .45, r.t + .85, t)); if (sz < .01) continue; K.die.visible = true; K.die.scale.setScalar(sz);
      if (r.c < 0) { const w = shake, st = r.pl.start; r.hover.setFromAxisAngle(v1.set(.35, 1, .2).normalize(), time * .55).multiply(q2.setFromAxisAngle(v1.set(1, .2, .4).normalize(), .9 + Math.sin(time * 31) * .45 * w)); K.die.quaternion.copy(r.hover); K.die.position.set(st.x + Math.sin(time * 47) * .1 * w, st.y - .35 + Math.sin(time * 1.7) * .06 + Math.sin(time * 53) * .1 * w, st.z + Math.cos(time * 43) * .1 * w); }
      else { rk = ss(0, .5, r.c) * (1 - ss(r.dur, r.dur + .9, r.c)); if (r.c < r.pl.T) { D.sample(r.pl, r.c, pos, q1); if (r.c < .14) q1.copy(q2.copy(r.hover).slerp(q1, r.c / .14)); K.die.quaternion.copy(q1); K.die.position.copy(pos); } else { K.die.quaternion.copy(r.pl.flat); K.die.position.copy(r.pl.end); } }
    }

    /* the threads: flat on the board first, then time lifts them */
    const tv = t > 86; TH.group.visible = tv; if (tv) {
      const Kt = .012 + .988 * ss(92.6, 96.2, t) - .42 * ss(110, 111, t), calmI = 1 - ss(107, DAWN - .4, t) + .6 * ss(114.4, 116.8, t), dimO = 1 - .8 * ss(101.8, 103, t) * (1 - ss(106.6, 107.6, t)), full = t > 108.2 ? 999 : 0;
      lives.forEach((l, i) => { const a = i ? 97.4 + i * .75 : 87, b = i ? a + 2 : 92, S = full || lerp(l.a, l.b + .5, i ? ss(a, b, t) : clamp((t - a) / (b - a))); l.set(t < a ? -1 : S, Kt, (t < a ? 0 : 1) * calmI * dimO * (i ? 1 : 1 - .3 * ss(97.4, 98.4, t))); });
      if (t > 101.4 && !yours) weave(); if (yours) yours.set(full || lerp(0, 101, clamp((t - 102) / 4.4)), Kt, (t < 102 ? 0 : 1.15) * calmI);
    }

    /* light */
    const l = LIGHT(t); K.skyM.uniforms.a.value.setRGB(l[0], l[1], l[2]); K.skyM.uniforms.b.value.setRGB(l[3], l[4], l[5]); K.skyM.uniforms.bk.value = bokeh(t); skyC.setRGB(l[3], l[4], l[5]); scene.fog.color.copy(skyC); const fl = calm ? 1 : .94 + Math.sin(time * 11) * .025 + Math.sin(time * 17.3) * .02 + Math.sin(time * 3.1) * .02, cd = l[16];
    sun.color.setRGB(l[6], l[7], l[8]); sun.intensity = l[9] * lerp(1, fl, clamp(cd / 100)); hemi.color.setRGB(l[13], l[14], l[15]); hemi.groundColor.setRGB(l[3] * .5 + .05, l[4] * .4 + .03, l[5] * .35 + .02); hemi.intensity = l[12]; scene.environmentIntensity = .1 + l[12] * .16;
    const ch = candleH(t), day = Math.max(ss(14.4, 17, t) * (1 - ss(73, 76, t)), ss(86, 88, t) * (1 - ss(115, 117, t))); K.candle.position.y = -.34 - day * 7; C.flowers.position.y = -day * 1.6; K.candle.visible = C.flowers.visible = day < .97; K.wax.scale.y = ch; K.flame.position.y = .4 + 4 * ch + .95; K.fire.intensity = cd * fl; K.fire.position.y = K.flame.position.y + .4; K.flameM.uniforms.k.value = .35 + clamp(cd / 120); K.flame.visible = cd > 4;
    K.haze.visible = day > .01; K.haze.material.uniforms.k.value = day; K.haze.material.uniforms.c.value.copy(skyC); K.haze.material.uniforms.c2.value.copy(skyC).lerp(K.skyM.uniforms.a.value, .75);
    const rn = rain(t); C.shared.uWet.value = wet(t); C.shared.uLit.value = lit(t); K.rain.material.uniforms.a.value = rn; K.rain.visible = K.splash.visible = rn > .01; const he = hearth(t) * lerp(1, fl, .5); K.hearth.intensity = he; K.glow.material.opacity = clamp(he / 40); K.glow.scale.setScalar(1.5 + he * .05); K.glow.visible = he > .1; K.dust.material.uniforms.a.value = .25 + clamp(cd / 200) * .7 + .5 * ss(93, 96, t) * (1 - ss(107, 109, t));
    const me = t > 100 ? T.young.position : T.me.position; own.position.set(me.x, .85, me.z + .7 * ss(83, 83.9, t) * (1 - ss(86, 87, t))); own.intensity = warm(t);
    { const dk = drift(t), dry = t > 58 ? DRY : PINK; LF.m.visible = dk > .02; if (LF.m.visible) { const lu = LF.u; lu.t.value = calm ? 3 : time; lu.k.value = dk; lu.c.value.copy(tgt); lu.a.value.copy(dry[0]); lu.b.value.copy(dry[1]); lu.l.value.copy(sun.color).multiplyScalar(sun.intensity * .22).add(v1c.copy(hemi.color).multiplyScalar(hemi.intensity * .3)); } }
    if (!calm) sun.intensity += 5 * (ss(40.3, 40.36, t) * (1 - ss(40.36, 40.7, t)) + .6 * ss(40.8, 40.85, t) * (1 - ss(40.85, 41.1, t))); // one flash in the rain
    /* camera */
    const asp = W / Hh, tall = clamp(Math.pow(1.3 / asp, .55), 1, 1.78), c = CAM(t), f = follow(t), th2 = a => Math.tan(a * D2R / 2) * asp; let fov = c[7], az = c[4], el = c[5], ds = c[3] * lerp(1, tall, c[6] * .8 + .2 * (1 - ss(85.4, 87, t))), blur = c[8]; tgt.set(c[0] + f[0] * c[6], c[2], c[1] + f[1] * c[6]);
    if (gr) { const r = gr, A = r.pl.start, E = r.fin, g = v1.set(lerp(E.x, A.x, .4), r.y + .55, lerp(E.z, A.z, .4)); g.x += r.dx || 0; let gd = Math.max(r.cam[2] * lerp(1, tall, .3), 2.7 / th2(36)), lean = ss(r.pl.T - .5, r.pl.T + .4, r.c) * rk; dieV.copy(K.die.position); dieV.y = lerp(dieV.y, r.y + .4, .5); if (r.c >= 0) g.lerp(dieV, rk * .75); gd *= 1 - .34 * lean; tgt.lerp(g, gc); az = lerp(az, r.cam[0], gc); el = lerp(el, r.cam[1] + (tall - 1) * 14, gc); ds = lerp(ds, gd, gc); fov = lerp(fov, 36, gc); blur = lerp(blur, .9, gc); }
    const hw = Math.max(t < 9.8 ? lerp(lerp(6.3, 8.9, ss(3.6, 6, t)), 0, ss(8.4, 9.6, t)) : 0, 8.5 * ss(85.6, 87.3, t) * (1 - ss(107.2, 108.6, t)), 11 * ss(114.2, 116.4, t), 1.5 * ss(31.6, 32.6, t) * (1 - ss(34.4, 35, t)), 1.6 * ss(82.8, 83.8, t) * (1 - ss(85.4, 86.2, t))); ds = Math.max(ds, hw / th2(fov)); // box, board, threads and town stay inside a phone
    camAz = az * D2R + eyes.x * .055; const e2 = clamp(el * D2R + eyes.y * .035, .05, 1.54); cam.position.set(tgt.x + Math.sin(camAz) * Math.cos(e2) * ds, tgt.y + Math.sin(e2) * ds, tgt.z + Math.cos(camAz) * Math.cos(e2) * ds);
    if (camShake > .001) cam.position.add(v1.set(Math.sin(time * 71), Math.sin(time * 83), Math.sin(time * 67)).multiplyScalar(camShake * .09)); cam.fov = fov; cam.lookAt(tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); K.sky.position.copy(cam.position); scene.fog.near = ds + 9; scene.fog.far = ds + 42;
    const sa = l[10] * D2R, se = l[11] * D2R, wide = t > 85.6 && t < 109 || t > 114.5, tx = wide ? 0 : Math.round(tgt.x * 4) / 4, tz = wide ? 0 : Math.round(tgt.z * 4) / 4; sun.target.position.set(tx, 0, tz); sun.position.set(tx + Math.sin(sa) * Math.cos(se) * 24, Math.sin(se) * 24, tz + Math.cos(sa) * Math.cos(se) * 24);
    K.rain.position.set(tgt.x, 0, tgt.z);
    /* town, and the squares that sink under whoever stands on them */
    town.update({ rise: up, ours: ours(t), time, dt, cam: cam.position, tgt, me: t > 100 ? T.young.position : T.me.position, life: ss(26, 28, t) * (1 - ss(74, 78, t)), bell: 0, years: t, kite: 0, cloud: cloud(t) });
    const act = [T.me, T.rival, T.partner, T.friend, T.young, T.lover, T.kid, T.fa, T.mother, T.father].filter(k => k.visible && k.position.y < .16), ring = (t - 83.9) * 5.5, ahead = (t > 14.5 && t < 36) || (t > 46 && t < 84) ? 1 - od : 0;
    town.setTiles(ss(8.4, 9.6, t), i => { const q = i < 57 ? G.paths[0][i] : null; if (q) for (const a of act) if (Math.abs(a.position.x - q[0]) < .5 && Math.abs(a.position.z - q[1]) < .5) return 1; return 0; }, i => { let y = 0; if (ring > 0 && ring < 14) { const d = Math.hypot(...G.paths[0][i]) - ring; y += .42 * Math.exp(-d * d * 1.1); } const d = i - Math.max(0, u); return y + (d > 1 && d < 7 ? ahead * .07 * Math.sin((d - 1) / 6 * PI) : 0); });
    /* lens */
    const fz = tgt.distanceTo(cam.position); for (const m of [mHalf, mOut]) { m.uniforms.foc.value = fz; m.uniforms.ap.value = blur * (low ? .85 : 1); } const o = mOut.uniforms; o.ex.value = l[17]; o.ti.value = calm ? 0 : time; o.vg.value = lerp(.26, .74, Math.max(clamp(cd / 120), ss(38, 40, t) * (1 - ss(45, 47, t)))); o.sepia.value = .3 * ss(37.6, 39, t) * (1 - ss(45, 46.6, t)); o.dim.value = 0;
  }

  /* ================= scroll, gates, prompts ================= */
  let open = 0, unit = 1, auto = 0, lastW = 0; const sc = $('scroll');
  const maxT = () => open < GATES.length ? GATES[open].t : END, yOf = t => toS(t) * unit;
  function bounds(force) { const h = t => { sc.style.height = yOf(maxT()) + innerHeight + (open ? 0 : 1) + 'px'; }; if (lastW !== innerWidth || force) { const keep = lastW ? toT(scrollY / unit) : 0; lastW = innerWidth; unit = Math.max(300, innerHeight * .58); h(); if (keep) scrollTo(0, yOf(keep)); } else h(); }
  const pass1 = (n = 1.7) => { open++; bounds(); auto = n; };
  const ui = { roll: $('roll'), die: $('die'), hint: $('hint'), age: $('age'), num: $('num'), fin: $('fin'), tap: $('tap'), line: $('line') }, on = (e, v) => e.classList.toggle('on', !!v);
  let holding = false, gate = null, rolling = false;
  const atGate = () => open < GATES.length && p > GATES[open].t - .05 ? GATES[open] : null, is = k => gate && gate.k === k;
  function press() { if (!is('roll') || rolling) return; holding = true; snd.init(); buzz(8); }
  function release() { if (!holding) return; holding = false; if (!is('roll') || rolling) return; rolling = true; gate.r.c = 0; gate.r.hi = 0; snd.whoosh(.16); }
  const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { } };
  ui.die.addEventListener('pointerdown', e => { try { ui.die.setPointerCapture(e.pointerId); } catch (_) { } press(); }); ui.roll.addEventListener('pointerdown', press); addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release);
  const keyRoll = e => { if (e.code !== 'Space' && e.code !== 'Enter' || e.target === sb || e.target === $('again')) return; const down = e.type === 'keydown'; if (is('open')) { if (down && !e.repeat) { e.preventDefault(); begin(); } } else if (is('roll')) { e.preventDefault(); if (down) { if (!e.repeat) press(); } else release(); } };
  addEventListener('keydown', keyRoll); addEventListener('keyup', keyRoll);
  const stopAuto = () => { auto = 0; }; addEventListener('wheel', e => { if (e.deltaY < -2) stopAuto(); }, { passive: true });
  const look = (x, y) => { eyes.tx = x / innerWidth * 2 - 1; eyes.ty = y / innerHeight * 2 - 1; }; addEventListener('pointermove', e => look(e.clientX, e.clientY), { passive: true }); addEventListener('touchmove', e => { stopAuto(); look(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  const sb = $('snd'); let want = true; const label = () => { const v = want && snd.ready; sb.setAttribute('aria-pressed', v); on(sb, v); };
  // opening the box is the first touch, so sound can begin with it
  function begin() { if (!is('open')) return; snd.init(); label(); snd.knock(.4); snd.whoosh(.22); buzz(12); pass1(2.6); }
  addEventListener('click', e => { if (!sb.contains(e.target)) begin(); });
  sb.addEventListener('click', () => { if (!snd.ready) { snd.init(); want = true; snd.set(true); } else { want = !want; snd.set(want); } label(); });
  document.addEventListener('visibilitychange', () => { if (snd.ready) snd.set(!document.hidden && want); });
  function reset() { open = 0; auto = 0; rolling = false; ROLLS.forEach(r => { r.c = -1; r.hi = 0; }); pace.fill(0); if (yours) { yours.drop(); yours = null; } scrollTo(0, 0); p = prev = 0; bounds(); }
  $('again').addEventListener('click', e => { e.stopPropagation(); reset(); }); addEventListener('resize', size);
  try { history.scrollRestoration = 'manual'; } catch (e) { }

  let still = 0, lastY = 0, lastAge = -1, prev = 0, lastHop = 0, rattleAt = 0, idle = 0, said = null, saidAt = 0, sung = 0;
  const crossed = x => prev < x && p >= x, CUE = [[1.3, () => snd.whoosh(.2)], [6.55, () => snd.knock(.5)], [7.6, () => snd.knock(.3)], [7.8, () => snd.knock(.25)], [7.95, () => snd.knock(.25)], [15.2, () => snd.home()], [31.5, () => snd.six()], [37.2, () => { snd.thud(); snd.whoosh(.5); camShake = 1; buzz(60); }], [38.8, () => { snd.thud(); camShake = .7; buzz(40); }], [46.7, () => snd.home()], [57.8, () => snd.home()], [64.2, () => snd.home()], [67.9, () => snd.six()], [70.5, () => { snd.low(); camShake = .25; }], [72.3, () => snd.home()], [40.4, () => snd.thud()], [84, () => { snd.home(); buzz(20); }], [92.8, () => snd.whoosh(.3)], [96.4, () => snd.home()], [106.6, () => snd.home()], [112.8, () => snd.six()], [116.4, () => snd.home()]];
  for (const m of THROWS) { CUE.push([m.t + .4, () => snd.knock(.28)], [m.t + .64, () => snd.knock(.16)]); }
  // while a thread is drawn, every square sings: higher and higher
  const SCALE = [0, 2, 4, 7, 9], sing = (l, v) => { if (!l || !l.o.visible || l.u.S.value > 900) return; const S = l.u.S.value, o = l.last === undefined ? S : l.last; if (S > o) { const b = l.beads.find(b => b[3] > o && b[3] <= S); if (b && time - sung > .045) { const k = Math.floor(b[1] * 1.9); snd.note(SCALE[k % 5] + 12 * Math.floor(k / 5) - 5, v); sung = time; } } l.last = S; };
  function cues(dt) {
    const M = G.me(p); if (snd.ready) { snd.mood(moodAt(p)); if (p > 13 && p < 84.2 && M[2] < .12 && lastHop >= .12) snd.tock(lerp(.8, .26, old(p)), lerp(1.5, .72, ss(14, 84, p))); sing(lives[0], .11); lives.slice(1).forEach(l => sing(l, .05)); sing(yours, .13); }
    lastHop = M[2]; for (const [t, f] of CUE) if (crossed(t)) f(); camShake *= Math.exp(-dt * 4); prev = p;
    const a = Math.floor(G.ageAt(p) + .05); if (a !== lastAge) { ui.num.textContent = a; ui.age.setAttribute('aria-label', 'Age ' + a); lastAge = a; } on(ui.age, p > 14.4 && p < 85.6);
    /* a line stays long enough to read, even for a fast scroller */
    const L = LINES.find(l => p >= l[0] && p < l[1]) || null; if (L && L !== said) { said = L; saidAt = time; ui.line.textContent = L[2]; } if (!L && said && (time - saidAt > 2.9 || p < said[0] || p > 113)) said = null; on(ui.line, !!said);
  }
  function frame(dt) {
    time += dt; const goal = clamp(toT(scrollY / unit), 0, maxT()), hv = weight(p);
    if (auto > 0 && !holding) { const s = Math.min(auto, dt * .62 * Math.min(1, auto * 2 + .15)); auto -= s; if (auto < .02) auto = 0; scrollTo(0, yOf(Math.min(maxT(), Math.max(p, goal) + s))); }
    still = scrollY === lastY ? still + dt : 0; lastY = scrollY; if (still > .16 && !auto && !holding) { const lead = Math.max(.35, Math.min(cap(p), 3) * .9); if (goal - p > lead + .15) { scrollTo(0, yOf(p + lead)); lastY = scrollY; } } // the film rests soon after the hand does
    const d = goal - p; p += clamp(d * (1 - Math.exp(-dt * 9 / Math.sqrt(hv))), -14 * dt, Math.min(cap(p), 4 / Math.pow(hv, .7)) * dt); if (Math.abs(goal - p) < .0008) p = goal;
    if (p > P0 && p < P1) pace[Math.min(pace.length - 1, Math.floor((p - P0) * BIN))] += dt; if (p < 86 && yours) { yours.drop(); yours = null; }
    eyes.x += (eyes.tx - eyes.x) * dt * 2; eyes.y += (eyes.ty - eyes.y) * dt * 2; gate = atGate();
    shake += ((holding ? 1 : 0) - shake) * (1 - Math.exp(-dt * 14)); if (holding && time > rattleAt) { snd.rattle(); rattleAt = time + .085; }
    if (rolling && is('roll')) { const r = gate.r, c0 = r.c; r.c += dt; while (r.hi < r.pl.hits.length && r.c >= r.pl.hits[r.hi][0]) { const v = r.pl.hits[r.hi++][1]; snd.knock(.12 + v * .5); buzz(6 + v * 10 | 0); } const say = r.pl.T + .2; if (c0 < say && r.c >= say) { r.n === 6 ? snd.six() : snd.low(); buzz(22); } if (r.c > r.dur) { rolling = false; pass1(r.n === 6 ? 1.6 : 1.2); } }
    else ROLLS.forEach(r => { if (r.c > 0 && r.c < 99) r.c += dt; });
    pose(p, dt); post(); cues(dt);
    idle += dt; if (Math.abs(d) > .01) idle = 0; const g = is('roll') && !rolling; on(ui.tap, is('open')); on(ui.roll, g); on(ui.hint, !gate && !rolling && !auto && p < maxT() - .3 && (p < 3 ? idle > .8 : idle > 3.2) && p < 114);
    ui.die.hidden = !g; if (g) { v1.copy(K.die.position).project(cam); ui.die.style.transform = `translate(${(v1.x * .5 + .5) * W}px,${(-v1.y * .5 + .5) * Hh}px) translate(-50%,-50%)`; }
    on(ui.fin, p > 116.8); $('again').disabled = p < 118.6; on($('again'), p > 118.8);
  }

  size(); pose(0, 1); say(.95); await tick();
  // draw every material once so the first scroll does not stutter
  const vis = []; scene.traverse(o => { vis.push([o, o.visible, o.frustumCulled]); if (!o.isLight) { o.visible = true; o.frustumCulled = false; } }); try { renderer.setRenderTarget(main); await renderer.compileAsync(scene, cam); post(); post(); } catch (e) { } vis.forEach(([o, v, c]) => { o.visible = v; o.frustumCulled = c; }); pose(0, 1); post();
  let last = performance.now(), dead = false, even = 1 / 60, sum = 0, cnt = 0, step = 0, first = 0; const STEPS = [[1, 2], [.86, 2], [.74, 3], [.64, 3]]; // sharpness, and how often shadows are redrawn
  /* pictures come at an even pace; if this computer cannot keep up, they get a little softer until it can */
  function loop(now) {
    if (!dead) requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; even += (Math.min(.15, Math.max(.001, raw)) - even) * (raw > .05 ? 1 : .3); frame(even);
    if (raw > .12 || document.hidden) { sum = cnt = 0; return; } sum += raw; if (++cnt < 30) return; const avg = sum / cnt; sum = cnt = 0;
    if (avg < .0195 || step > 3) return; if (!step) first = avg; step++; const s = step > 3 ? (avg > first * .9 ? STEPS[1] : STEPS[3]) : STEPS[step]; if (s[0] !== soft) { soft = s[0]; shEvery = s[1]; size(); } // when softer is no quicker, something else sets the pace: stay sharp
  }
  requestAnimationFrame(loop); say(1);
  YT.debug = { renderer, scene, main, setSoft(v) { soft = v; size(); }, jump(t) { open = GATES.filter(g => g.t < t).length; ROLLS.forEach(r => { r.c = r.t < t ? 99 : -1; }); auto = 0; rolling = false; p = t; bounds(true); scrollTo(0, yOf(t)); prev = t; for (let i = 0; i < 12; i++) pose(t, .2); frame(.0001); }, frame, press, release, begin, pose, post, G, ROLLS, GATES, K, cam, pace, get yours() { return yours; }, get p() { return p; }, get gate() { return gate; }, get dpr() { return dpr; }, set dead(v) { dead = v; } };
};
