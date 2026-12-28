/* dice.js: a real rigid cube. It is thrown, bounces, hits walls and settles by physics.
   The story then only decides which number is painted on the face that landed up. */
YT.dice = function (THREE, S) {
  const h = S / 2, G = 27, DT = 1 / 420, IN = S * S / 6, V3 = THREE.Vector3, corners = [];
  for (const x of [-h, h]) for (const y of [-h, h]) for (const z of [-h, h]) corners.push(new V3(x, y, z));
  const r = new V3(), n = new V3(), vr = new V3(), t = new V3(), a = new V3(), dq = new THREE.Quaternion();

  function throwOnce(start, v0, w0, q0, y0, walls) {
    const p = start.clone(), v = v0.clone(), w = w0.clone(), q = q0.clone(), F = [], hits = []; let still = 0, wallHits = 0, lastHit = -1;
    const contact = (rx, nn, pen, wall, time) => {
      vr.copy(w).cross(rx).add(v); const vn = vr.dot(nn); p.addScaledVector(nn, pen * .22); if (vn >= 0) return;
      const e = vn < -1 ? .5 : 0; a.copy(rx).cross(nn); const jn = -(1 + e) * vn / (1 + a.lengthSq() / IN);
      v.addScaledVector(nn, jn); w.addScaledVector(a, jn / IN);
      vr.copy(w).cross(rx).add(v); t.copy(vr).addScaledVector(nn, -vr.dot(nn)); const vt = t.length();
      if (vt > 1e-4) { t.multiplyScalar(1 / vt); a.copy(rx).cross(t); const jt = Math.min((wall ? .15 : .34) * jn, vt / (1 + a.lengthSq() / IN)); v.addScaledVector(t, -jt); w.addScaledVector(a, -jt / IN); }
      if (vn < -1.1 && time - lastHit > .055) { hits.push([time, Math.min(1, -vn / 9), wall]); lastHit = time; if (wall) wallHits++; }
    };
    for (let i = 0; i < 420 * 3.6; i++) {
      const time = i * DT; v.y -= G * DT; p.addScaledVector(v, DT); w.multiplyScalar(.9994);
      dq.set(w.x * DT / 2, w.y * DT / 2, w.z * DT / 2, 0).multiply(q); q.set(q.x + dq.x, q.y + dq.y, q.z + dq.z, q.w + dq.w).normalize();
      for (const c of corners) {
        r.copy(c).applyQuaternion(q); const X = p.x + r.x, Y = p.y + r.y, Z = p.z + r.z;
        if (Y < y0) contact(r, n.set(0, 1, 0), y0 - Y, 0, time);
        for (const b of walls) if (X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && Y < y0 + b[4]) { const d = [X - b[0], b[1] - X, Z - b[2], b[3] - Z], m = Math.min(...d), k = d.indexOf(m); contact(r, n.set(k === 0 ? -1 : k === 1 ? 1 : 0, 0, k === 2 ? -1 : k === 3 ? 1 : 0), m, 1, time); }
      }
      if (i % 7 === 0) F.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w]);
      if (v.lengthSq() < .03 && w.lengthSq() < .12 && p.y < y0 + h * 1.06) { if (++still > 30) break; } else still = 0;
    }
    return { F, hits, wallHits, T: F.length / 60, ok: still > 30, end: p, q };
  }

  /* the 24 ways a cube can sit on itself */
  const syms = []; { const X = new THREE.Quaternion(), Y = new THREE.Quaternion(); for (const u of [[1, 0, 0, 0], [1, 0, 0, 1], [1, 0, 0, 2], [1, 0, 0, 3], [0, 0, 1, 1], [0, 0, 1, 3]]) for (let k = 0; k < 4; k++) { X.setFromAxisAngle(new V3(u[0], u[1], u[2]), u[3] * Math.PI / 2); Y.setFromAxisAngle(new V3(0, 1, 0), k * Math.PI / 2); syms.push(X.clone().multiply(Y)); } }
  const face = { 6: [0, 1, 0], 1: [0, -1, 0], 5: [1, 0, 0], 2: [-1, 0, 0], 4: [0, 0, 1], 3: [0, 0, -1] };

  /* o: {p:[x,z], y, n, from (deg), th (rad, where the wrist is), walls, seed} -> a finished throw */
  function plan(o) {
    let sd = o.seed || 11; const rnd = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; }, D2 = Math.PI / 180;
    const R = o.reach || 2.9, start = new V3(o.p[0] + Math.sin(o.from * D2) * R, o.y + 1.75, o.p[1] + Math.cos(o.from * D2) * R); let best = null, bs = 1e9;
    for (let i = 0; i < 420; i++) {
      const ang = Math.atan2(o.p[0] - start.x, o.p[1] - start.z) + (rnd() - .5) * 1.1, sp = 4.2 + rnd() * 6.4, v = new V3(Math.sin(ang) * sp, 1 + rnd() * 2.6, Math.cos(ang) * sp), w = new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(9 + rnd() * 12);
      const q = new THREE.Quaternion(rnd() - .5, rnd() - .5, rnd() - .5, rnd() - .5).normalize(), s = throwOnce(start, v, w, q, o.y, o.walls || []); if (!s.ok) continue;
      const sc = Math.hypot(s.end.x - o.p[0], s.end.z - o.p[1]) + (o.walls && !s.wallHits ? 1.6 : 0) + Math.abs(s.T - 1.9) * 1.1 + (s.hits.length < 5 ? .5 : 0); if (sc < bs) { bs = sc; best = s; } if (bs < .34) break;
    }
    const s = best, last = s.F[s.F.length - 1], q = new THREE.Quaternion(last[3], last[4], last[5], last[6]), up = new V3(0, 1, 0);
    let ax = null, bd = -2; for (const f of Object.values(face)) { const d = new V3(...f).applyQuaternion(q); if (d.y > bd) { bd = d.y; ax = d; } } const flat = new THREE.Quaternion().setFromUnitVectors(ax, up).multiply(q).normalize();
    const wrist = new V3(Math.sin(o.th || 0), 0, Math.cos(o.th || 0)); let side = null; bd = -2; for (const f of Object.values(face)) { const d = new V3(...f).applyQuaternion(flat); if (Math.abs(d.y) < .5 && d.dot(wrist) > bd) { bd = d.dot(wrist); side = d.clone().setY(0).normalize(); } }
    const want = up; let rel = syms[0]; bd = -2; for (const y of syms) { const d = new V3(...face[o.n]).applyQuaternion(y).applyQuaternion(flat).dot(want); if (d > bd + 1e-4) { bd = d; rel = y; } }
    return { start, F: s.F, hits: s.hits, T: s.T, flat: flat.clone().multiply(rel), rel, end: new V3(last[0], o.y + h, last[2]), push: side.clone().negate(), th: Math.atan2(side.x, side.z) };
  }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  /* where the die is, `time` seconds into the throw */
  function sample(pl, time, pos, quat) {
    const k = Math.min(pl.F.length - 1.001, Math.max(0, time * 60)), i = Math.floor(k), f = k - i, A = pl.F[i], B = pl.F[Math.min(i + 1, pl.F.length - 1)]; pos.set(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f);
    qa.set(A[3], A[4], A[5], A[6]).slerp(qb.set(B[3], B[4], B[5], B[6]), f); quat.copy(qa).multiply(pl.rel); const e = Math.max(0, 1 - (pl.T - time) / .16); if (e > 0) { quat.slerp(pl.flat, Math.min(1, e)); pos.lerp(pl.end, Math.min(1, e)); }
  }
  return { plan, sample, S };
};
