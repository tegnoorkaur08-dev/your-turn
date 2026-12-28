/* threads.js: a life drawn as one thread of light. Across is the board, upwards is time.
   Waiting is a straight climb, rushing is a long flat run, and nobody ever comes down. */
YT.threads = function (THREE, scene) {
  const group = new THREE.Group(); scene.add(group); group.visible = false; const ball = new THREE.IcosahedronGeometry(1, 2);
  const U = c => ({ S: { value: -1 }, K: { value: 0 }, I: { value: 0 }, c: { value: new THREE.Color(c) } });
  /* pts: [x, y, z, s] with s the moment it was lived; beads: the same, one for each square */
  function make(color, pts, beads) {
    const u = U(color), n = pts.length, P = new Float32Array(n * 6), T = new Float32Array(n * 6), D = new Float32Array(n * 4), I = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      for (let j = 0; j < 2; j++) { P.set([p[0], p[1], p[2]], i * 6 + j * 3); T.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], i * 6 + j * 3); D.set([j * 2 - 1, p[3]], i * 4 + j * 2); }
      if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('tn', new THREE.BufferAttribute(T, 3)); g.setAttribute('d', new THREE.BufferAttribute(D, 2)); g.setIndex(I);
    const line = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'attribute vec3 tn;attribute vec2 d;uniform float K;varying float s,e;void main(){s=d.y;e=d.x;vec4 m=modelViewMatrix*vec4(position.x,.17+position.y*K,position.z,1.);vec3 q=normalize((modelViewMatrix*vec4(tn.x+1e-5,tn.y*(K+.002),tn.z,0.)).xyz);vec3 w=cross(q,normalize(m.xyz));m.xyz+=w/max(length(w),.15)*d.x*max(.05,-m.z*.0021*min(1.,sqrt(projectionMatrix[1][1]/projectionMatrix[0][0]/1.5)));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float S,I;uniform vec3 c;varying float s,e;void main(){if(s>S||I<.004)discard;float h=exp((s-S)*.9)*step(S,900.);float core=1.-e*e;gl_FragColor=vec4((mix(c,vec3(1.),core*.05+h*.5)*(.6+core*.55)+h*c*2.4)*I,1.);}' }));
    const m = beads.length, bg = new THREE.InstancedBufferGeometry(), O = new Float32Array(m * 4); bg.index = ball.index; bg.setAttribute('position', ball.attributes.position); beads.forEach((b, i) => O.set(b, i * 4)); bg.setAttribute('o', new THREE.InstancedBufferAttribute(O, 4)); bg.instanceCount = m;
    const dots = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'attribute vec4 o;uniform float S,K;varying float f;varying vec3 v;void main(){float a=S-o.w;f=exp(-max(a,0.)*.8)*step(S,900.);float r=smoothstep(0.,.35,a)*(.085+.11*f);v=position;vec4 m=modelViewMatrix*vec4(o.x,.17+o.y*K,o.z,1.);m.xyz+=position*r*max(1.,-m.z*.022*min(1.,sqrt(projectionMatrix[1][1]/projectionMatrix[0][0]/1.5)));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float I;uniform vec3 c;varying float f;varying vec3 v;void main(){if(I<.004)discard;gl_FragColor=vec4(mix(c,vec3(1.),.22+.45*f)*(1.+3.*f+v.z*.5)*I,1.);}' }));
    line.frustumCulled = dots.frustumCulled = false; const o = new THREE.Group(); o.add(line, dots); group.add(o);
    return { o, u, beads, set(S, K, I) { u.S.value = S; u.K.value = K; u.I.value = I; o.visible = I > .004; }, drop() { group.remove(o); g.dispose(); bg.dispose(); line.material.dispose(); dots.material.dispose(); } };
  }
  // corners are rounded a little, so the thread looks pulled rather than bent
  function soften(pts, n = 5) { return pts.map((p, i) => { let x = 0, y = 0, z = 0, w = 0; for (let k = -n; k <= n; k++) { const q = pts[Math.min(pts.length - 1, Math.max(0, i + k))], g = n + 1 - Math.abs(k); x += q[0] * g; y += q[1] * g; z += q[2] * g; w += g; } return [x / w, y / w, z / w, p[3]]; }); }
  return { group, make, soften };
};
