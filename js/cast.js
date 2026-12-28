/* cast.js: tokens, the die, the box, the candle, the weather. */
YT.cast = function (C, scene) {
  const { THREE, Build, COL, rr, rnd, pick } = C, PI = Math.PI;

  /* ---------- tokens ---------- */
  function token(col, o = {}) {
    const b = new Build(), S = [];
    for (let i = 0; i <= 12; i++) { const a = -PI / 2 + .55 + i / 12 * (PI - .55); S.push([Math.max(0, Math.cos(a) * .15), .665 + Math.sin(a) * .15]); }
    b.lathe([[0, 0], [.27, 0], [.288, .025], [.288, .06], [.262, .095], [.21, .115], [.17, .16], [.135, .25], [.108, .36], [.092, .46]], col, 0, 0, 0, { flat: 1, seg: 40 });
    b.lathe([[.092, .455], [.135, .475], [.142, .495], [.135, .515], [.075, .535]], o.band || '#f3dfae', 0, 0, 0, { flat: 1, seg: 32 });
    b.lathe(S, col, 0, 0, 0, { flat: 1, seg: 32 });
    b.torus(.284, .011, o.band || '#f3dfae', 0, .045, 0, { rx: PI / 2, flat: 1 });
    b.torus(.152, .009, o.band || '#f3dfae', 0, .205, 0, { rx: PI / 2, flat: 1 });
    if (o.dots) for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.ball(.016, o.dots, Math.cos(a) * .228, .115, Math.sin(a) * .228, { seg: 8, flat: 1 }); }
    if (o.drape) { // a sari end over the head
      b.lathe([[.315, .015], [.26, .13], [.205, .3], [.185, .46], [.192, .6], [.178, .73], [.12, .825], [0, .85]], o.drape, 0, 0, -.012, { ps: .62, pl: PI * 2 - 1.24, flat: 1, seg: 40 });
      for (const [r, y] of [[.317, .02], [.302, .055]]) b.add(new THREE.TorusGeometry(r, .01, 6, 40, PI * 2 - 1.24), '#f0c04a', 0, y, -.012, { rx: PI / 2, rz: PI / 2 + .62 + PI, order: 'XYZ', flat: 1 });
      b.ball(.018, '#c5281f', 0, .7, .143, { flat: 1, seg: 8 });
    }
    if (o.coat) { b.lathe([[.215, .12], [.178, .17], [.146, .26], [.118, .37], [.104, .455]], o.coat, 0, 0, 0, { flat: 1, seg: 32 }); for (let i = 0; i < 3; i++) b.ball(.014, '#f0c04a', 0, .2 + i * .075, .168 - i * .021, { flat: 1, seg: 8 }); b.lathe([[.158, .69], [.155, .75], [.12, .83], [.05, .845], [0, .845]], o.coat, 0, 0, 0, { flat: 1 }); }
    const mat = C.paper({ vc: 1, rough: .34, under: '#c99a63', bump: .5, side: THREE.DoubleSide, env: 1.25 });
    const m = b.mesh(mat), g = new THREE.Group(); g.add(m); g.size = o.size || 1; g.scale.setScalar(g.size); g.body = m; g.u = mat.userData.u; scene.add(g); return g;
  }
  const T = {
    me: token('#cf2318', { size: 1 }),
    mother: token('#8e2350', { size: 1.22, drape: '#d43d76', band: '#f0c04a' }),
    father: token('#a4551e', { size: 1.32, coat: '#f1e4c8', band: '#5c1420' }),
    friend: token('#1f57ac', { size: 1, dots: '#f3dfae' }),
    rival: token('#157347', { size: 1.04 }),
    partner: token('#eaa516', { size: .98, dots: '#c5281f', band: '#fff3d6' }),
    kid: token('#ee7420', { size: 1 }), // red's own family and friends
    lover: token('#7440b8', { size: .96, band: '#f0c04a', dots: '#fff3d6' }),
    fa: token('#49b8cf', { size: 1, band: '#fff3d6' }),
    young: token('#e6c795', { size: .8, band: '#f8ecd2' }) // bare wood: its colour is still to come
  };
  T.mother.u.uWear.value = .1; T.father.u.uWear.value = .14;

  /* ---------- the die: six is up when its rotation is identity ---------- */
  const DS = .82;
  const die = new THREE.Group(); {
    const body = new THREE.Mesh(new C.RoundedBox(DS, DS, DS, 5, .115), C.paper({ color: '#f7e8c6', rough: .3, wear: .2, under: '#b98f58', bump: .5, env: 1.2 }));
    const b = new Build(), h = DS / 2, q = .2, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
    const face = (n, f) => P[n].forEach(([u, v]) => { const [x, y, z] = f(u * q, v * q); const s = [Math.abs(x) > h - .02 ? .12 : 1, Math.abs(y) > h - .02 ? .12 : 1, Math.abs(z) > h - .02 ? .12 : 1]; b.ball(n === 1 ? .115 : .078, n === 1 ? '#c5281f' : '#26150f', x, y, z, { sx: s[0], sy: s[1], sz: s[2], flat: 1 }); });
    face(6, (u, v) => [u, h, v]); face(1, (u, v) => [u, -h, v]); face(5, (u, v) => [h, u, v]); face(2, (u, v) => [-h, u, v]); face(4, (u, v) => [u, v, h]); face(3, (u, v) => [u, v, -h]);
    const pips = b.mesh(C.paper({ vc: 1, rough: .5, bump: .3 }), false); for (const m of [body, pips]) { m.castShadow = m === body; m.receiveShadow = true; die.add(m); } die.size = DS; scene.add(die);
  }
  // rests a cube of any rotation on the ground
  const R = new THREE.Matrix4(); die.lift = q => { R.makeRotationFromQuaternion(q); const e = R.elements; return .42 * DS * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) + .08 * DS; };

  /* ---------- table, board, box ---------- */
  const wt = C.wood(); wt.repeat.set(7, 7);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), C.paper({ map: wt, rough: .42, under: '#3a1d10', scale: .5, bump: .6, env: .5 })); table.rotation.x = -PI / 2; table.position.y = -.34; table.receiveShadow = true; scene.add(table);
  // by day the room dissolves and the board floats in open light
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform vec3 c,c2;uniform float k;void main(){vec2 q=max(abs(p)-7.5,0.);gl_FragColor=vec4(mix(c2,c,smoothstep(1.,24.,length(q))),k*(.55+.45*smoothstep(0.,5.,length(q))));}' })); haze.position.y = -.325; haze.renderOrder = -1; scene.add(haze);
  const board = new THREE.Group(); scene.add(board); const TH = .3, maps = C.boardPanels(); // TL TR BR BL
  const backM = C.paper({ map: C.cloth(), rough: .9 }), edgeM = C.paper({ color: '#c9a575', rough: .95 });
  const panel = i => { const m = new THREE.Mesh(new THREE.BoxGeometry(7.5, TH, 7.5), [edgeM, edgeM, C.paper({ map: maps[i], rough: .7, wear: .1, under: '#dcc095', scale: 1.4 }), backM, edgeM, edgeM]); m.castShadow = m.receiveShadow = true; return m; };
  const tl = panel(0), tr = panel(1), br = panel(2), bl = panel(3); tl.position.set(-3.75, -TH / 2, -3.75); board.add(tl);
  const pr = new THREE.Group(), pbl = new THREE.Group(), pbr = new THREE.Group(); board.add(pr, pbl); tr.position.set(3.75, -TH / 2, -3.75); pr.add(tr, pbr); br.position.set(3.75, -TH / 2, 3.75); pbr.add(br); bl.position.set(-3.75, -TH / 2, 3.75); pbl.add(bl);
  function fold(a, b) { // a: right half opens, b: lower half opens (0 shut, 1 flat)
    pr.rotation.z = PI * (1 - a); pr.position.y = (1 - a) * TH * (b < .999 ? 1 : 0); pbl.rotation.x = -PI * (1 - b); pbr.rotation.x = -PI * (1 - b); }
  const box = new THREE.Group(); scene.add(box); const BW = 8.7, wall = C.paper({ color: '#5c1420', wear: .22, under: '#c7a273' }), inner = C.paper({ color: '#d9b98a', rough: .95 });
  { const f = new THREE.Mesh(new THREE.BoxGeometry(BW, .12, BW), inner); f.position.y = .06; box.add(f); for (const [w, d, x, z] of [[BW, .14, 0, BW / 2], [BW, .14, 0, -BW / 2], [.14, BW, BW / 2, 0], [.14, BW, -BW / 2, 0]]) { const m = new THREE.Mesh(new C.RoundedBox(w + .01, 1.7, d, 1, .03), wall); m.position.set(x, .85, z); box.add(m); } box.children.forEach(m => { m.castShadow = m.receiveShadow = true; }); }
  const lid = new THREE.Group(); scene.add(lid); {
    const L = BW + .34, t = new THREE.Mesh(new C.RoundedBox(L, .14, L, 2, .05), C.paper({ color: '#5c1420', wear: .3 })); t.position.y = 1.02; const face = new THREE.Mesh(new THREE.PlaneGeometry(L - .1, L - .1), C.paper({ map: C.lid(), rough: .38, wear: .16, under: '#cfae7e', scale: .8, env: 1.4 })); face.rotation.x = -PI / 2; face.position.y = 1.096; lid.add(t, face);
    const side = C.paper({ color: '#b3231c', wear: .26 }); for (const [w, d, x, z] of [[L, .1, 0, L / 2 - .05], [L, .1, 0, -L / 2 + .05], [.1, L, L / 2 - .05, 0], [.1, L, -L / 2 + .05, 0]]) { const m = new THREE.Mesh(new C.RoundedBox(w, 1, d, 1, .03), side); m.position.set(x, .5, z); lid.add(m); }
    const b = new Build(), cs = ['#eaa51d', '#1f7a4c', '#f3dfae', '#1f4f96']; for (let s = 0; s < 4; s++) { const m = new THREE.Matrix4().makeRotationY(s * PI / 2); for (let i = 0; i < 21; i++) { const h = new THREE.Shape(), x = -L / 2 + .24 + i * .425; h.moveTo(-.19, 0); h.lineTo(0, .5); h.lineTo(.19, 0); h.lineTo(0, -.18); b.shape(h, .012, cs[i % 4], x, .36, L / 2, { m }); } } lid.add(b.mesh(C.paper({ vc: 1, wear: .2 })));
    lid.children.forEach(m => { m.castShadow = m.receiveShadow = true; });
  }

  /* ---------- candle, marigolds ---------- */
  const candle = new THREE.Group(); candle.position.set(-10.2, -.34, -7.6); scene.add(candle); const wax = new THREE.Group(); {
    const b = new Build(); b.lathe([[0, 0], [1.5, 0], [1.62, .1], [1.9, .22], [1.94, .3], [1.86, .3], [1.5, .16], [.9, .14], [.8, .3], [.86, .5], [.7, .52], [.66, .4], [0, .4]], '#c9923a', 0, 0, 0, { flat: 1, seg: 48 }); b.torus(.42, .07, '#c9923a', 2.15, .36, 0, { flat: 1 }); const m = b.mesh(C.paper({ vc: 1, rough: .32, metal: .85, env: 1.6 })); candle.add(m);
    const w = new Build(); w.lathe([[.58, 0], [.55, 1], [.54, 3], [.55, 3.9], [.5, 4.02], [.36, 3.96], [0, 3.86]], '#f6e3bd', 0, 0, 0, { flat: 1 }); for (let i = 0; i < 9; i++) { const a = i * .8 + rnd(), h = rr(.7, 2.3); w.rod([Math.cos(a) * .54, 4 - h, Math.sin(a) * .54], [Math.cos(a) * .52, 3.96, Math.sin(a) * .52], .065, '#f8e8c8'); w.ball(.09, '#f8e8c8', Math.cos(a) * .54, 4 - h, Math.sin(a) * .54); } const wm = w.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: '#ff8a3a', emissiveIntensity: .12 })); wm.position.y = .4; wax.add(wm); candle.add(wax);
  }
  const flameM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: C.shared.uTime, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=vec2(position.x*2.2,position.y*3.4+.5);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;uniform float t,k;void main(){vec2 p=(v-.5)*vec2(2.2,3.4);p.x+=sin(t*5.+p.y*3.)*.05*(p.y+.6);float y=p.y+.55;float w=.27*sqrt(max(y,0.))*max(0.,1.-y*.62);float f=smoothstep(w,w*.35,abs(p.x))*step(0.,y);vec3 c=mix(vec3(1.,.38,.06),vec3(1.,.86,.5),smoothstep(w,0.,abs(p.x)));c=mix(vec3(.15,.25,1.)*.5,c,smoothstep(0.,.35,y));float g=exp(-dot(p*vec2(1.2,.75),p*vec2(1.2,.75))*2.6)*.32;gl_FragColor=vec4((c*f*7.+vec3(1.,.5,.16)*g)*k,1.);}' });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flameM); flame.frustumCulled = false; candle.add(flame);
  const fire = new THREE.PointLight('#ff9340', 0, 0, 1.6); candle.add(fire);
  { const b = new Build(); C.reseed(31); for (const [x, z, s, c] of [[-7.3, 6.9, .75, '#f08a1c'], [-8.7, 5.8, .6, '#f4b92a'], [-8.4, 7.6, .5, '#e8701f'], [8.6, -6.9, .7, '#f4b92a'], [9.6, 7.8, .66, '#f08a1c'], [8.7, 9.2, .55, '#f4b92a'], [-9.2, -2.6, .55, '#f08a1c']]) for (let i = 0; i < 90; i++) { const u = i / 90, a = i * 2.4, r = Math.sqrt(u) * s, y = Math.sqrt(Math.max(0, 1 - u * .9)) * s * .62; b.fold(s * .17, pick([c, c, '#ffcf52']), x + Math.cos(a) * r, -.34 + y + .05, z + Math.sin(a) * r, { sy: .7 }); } const flowers = b.mesh(C.paper({ vc: 1 })); scene.add(flowers); C.flowers = flowers; }

  /* ---------- rain ---------- */
  const rn = C.low ? 700 : 1500, rp = new Float32Array(rn * 6), rk = new Float32Array(rn * 2); for (let i = 0; i < rn; i++) { const x = rr(-11, 11), z = rr(-11, 11), y = rnd(); rp.set([x, y, z, x, y, z], i * 6); rk[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('k', new THREE.BufferAttribute(rk, 1));
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: C.shared.uTime, a: { value: 0 } }, vertexShader: 'attribute float k;uniform float t;varying float q;void main(){vec3 p=position;float y=fract(p.y-t*(1.1+fract(p.x*7.)*.4));p.y=y*11.+k*.55;p.x+=p.y*.07;q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying float q;void main(){gl_FragColor=vec4(.72,.82,.95,a*(.12+.5*(1.-q)));}' })); rain.frustumCulled = false; scene.add(rain);
  const sp = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); sp.index = p.index; sp.attributes.position = p.attributes.position; sp.attributes.uv = p.attributes.uv; const n = C.low ? 120 : 260, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([rr(-7.5, 7.5), rnd(), rr(-7.5, 7.5)], i * 3); sp.setAttribute('o', new THREE.InstancedBufferAttribute(a, 3)); sp.instanceCount = n; }
  const splash = new THREE.Mesh(sp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: C.shared.uTime, a: rain.material.uniforms.a }, vertexShader: 'attribute vec3 o;uniform float t;varying vec2 v;varying float f;void main(){v=uv-.5;f=fract(t*1.3+o.y*7.);float c=floor(t*1.3+o.y*7.);vec3 p=position*(.1+f*.55)+vec3(o.x,.03,o.z)+vec3(fract(sin(c*9.1+o.y*40.)*43.)-.5,0.,fract(sin(c*5.3+o.y*70.)*71.)-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying vec2 v;varying float f;void main(){float d=length(v)*2.;float r=smoothstep(.14,0.,abs(d-.82));gl_FragColor=vec4(.8,.9,1.,r*a*(1.-f)*.5);}' })); splash.frustumCulled = false; scene.add(splash);

  /* ---------- sky, glow at home, dust in the light ---------- */
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: 0 }, bk: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;uniform vec3 a,b;uniform float s,bk;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
    void main(){vec3 d=normalize(v);float y=d.y;vec3 c=mix(b,a,smoothstep(-.02,.55,y));c+=(h(floor(d.xz*240.))-.5)*.012;vec2 g=vec2(atan(d.x,d.z)*7.,y*9.);vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h(id);float l=smoothstep(.36,.3,length(f-(vec2(h(id+3.),h(id+7.))-.5)*.3))*step(.72,r)*step(0.,id.y)*step(id.y,3.);c+=l*bk*mix(vec3(1.,.45,.12),vec3(1.,.75,.35),h(id+9.))*.5;gl_FragColor=vec4(c,1.);}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), skyM); sky.frustumCulled = false; scene.add(sky);
  const glowT = C.tex(C.canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(.25, 'rgba(255,190,100,.5)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); glow.position.set(0, .7, 0); scene.add(glow); const hearth = new THREE.PointLight('#ffae55', 0, 14, 1.7); hearth.position.set(0, .9, 0); scene.add(hearth);
  const dn = C.low ? 120 : 260, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) dp.set([rr(-9, 9), rr(.2, 6), rr(-9, 9)], i * 3); const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: C.shared.uTime, a: { value: .3 }, px: { value: 1 } }, vertexShader: 'uniform float t,px;varying float f;void main(){vec3 p=position;p.x+=sin(t*.2+position.z*3.)*.5;p.y+=sin(t*.16+position.x*5.)*.4;f=.5+.5*sin(t+position.x*9.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=px*22./-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float a;varying float f;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.78,.45,smoothstep(.5,0.,d)*a*f*.6);}' })); dust.frustumCulled = false; scene.add(dust);

  /* mother's lap: a kantha quilt around the star square */
  const qg = new THREE.PlaneGeometry(1.7, 1.7, 30, 30).rotateX(-PI / 2), qp = qg.attributes.position; for (let i = 0; i < qp.count; i++) { const x = qp.getX(i), z = qp.getZ(i), r = Math.max(Math.abs(x), Math.abs(z)) / .85; qp.setY(i, .02 + Math.pow(r, 5) * .13 + Math.sin(x * 7 + z * 3) * .016 + Math.sin(z * 9) * .012 + (x < -.35 ? (-.35 - x) * .3 : 0)); } qg.computeVertexNormals();
  const quilt = new THREE.Mesh(qg, C.paper({ map: C.quilt(), side: THREE.DoubleSide, rough: .95 })); quilt.castShadow = quilt.receiveShadow = true; scene.add(quilt);

  return { T, die, table, haze, board, fold, box, lid, candle, wax, flame, flameM, fire, rain, splash, sky, skyM, glow, hearth, dust, quilt };
};
