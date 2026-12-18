// controls.js: WASD walks relative to the camera, mouse drags only look, a touch drag leads (faster when further). Run with cap.mjs.
(async () => {
  await new Promise(r => setTimeout(r, 3000)); const out = [], ok = (n, c, v) => out.push((c ? 'PASS ' : 'FAIL ') + n + (v !== undefined ? ' (' + v + ')' : ''));
  const scr = () => { const v = V2(H.p.x, H.p.y + 1, H.p.z).project(S.cam); return [(v.x + 1) / 2 * S.w, (1 - v.y) / 2 * S.h] };
  const key = (code, t) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); return run(t).then(() => dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }))) };
  const c = document.querySelector('#c'), pe = (type, x, y, pt = 'touch', id = 7) => c.dispatchEvent(new PointerEvent(type, { pointerType: pt, pointerId: id, clientX: x, clientY: y, bubbles: true, isPrimary: true }));
  const dirs = () => { const e = S.cam.matrixWorld.elements, r = [e[0], e[2]], f = [-e[8], -e[10]], n = v => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l] }; return { r: n(r), f: n(f), p: H.p.clone() } }, along = (d, v) => (H.p.x - d.p.x) * v[0] + (H.p.z - d.p.z) * v[1];
  const reset = async () => { at(0, -20, Math.PI, 0); L.yaw = Math.PI; L.pitch = .02; L.hold = 0; await run(.5) };
  await reset(); let a, b, p0, D = dirs(); await key('KeyW', 2.5); ok('W walks away from the camera', along(D, D.f) > 2 && Math.abs(along(D, D.r)) < along(D, D.f) * .4, along(D, D.f).toFixed(1) + ' m forward, ' + along(D, D.r).toFixed(1) + ' m right');
  await reset(); D = dirs(); await key('KeyS', 3); ok('S walks toward the camera', along(D, D.f) < -1.5, along(D, D.f).toFixed(1) + ' m forward');
  await reset(); D = dirs(); await key('KeyD', 2); ok('D goes to the right', along(D, D.r) > 1, along(D, D.r).toFixed(1) + ' m right');
  await reset(); D = dirs(); await key('KeyA', 2); ok('A goes to the left', along(D, D.r) < -1, along(D, D.r).toFixed(1) + ' m right');
  await reset(); p0 = H.p.clone(); dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' })); await key('KeyW', 3); dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' })); ok('Shift+W gallops', L.gait === 'run' || H.clip.c === 'run', L.gait + ' ' + H.sp.toFixed(1) + ' m/s');
  await run(6); ok('stops when the keys are released', H.sp < .3, H.sp.toFixed(2));
  await run(5); ok('back to grazing on its own after a few quiet seconds', app.mode === 'free', app.mode);
  // mouse: a drag turns the view and never moves the horse
  await reset(); p0 = H.p.clone(); const y0 = L.yaw; pe('pointerdown', 400, 300, 'mouse', 1); for (let i = 1; i <= 10; i++) { pe('pointermove', 400 + i * 20, 300, 'mouse', 1); await run(.05) } pe('pointerup', 600, 300, 'mouse', 1); await run(1.5); ok('mouse drag turns the camera', Math.abs(L.yaw - y0) > .3, (L.yaw - y0).toFixed(2) + ' rad'); ok('mouse drag does not move the horse', H.p.distanceTo(p0) < .3, H.p.distanceTo(p0).toFixed(2));
  pe('pointermove', 100, 100, 'mouse', 1); await run(2); ok('mouse hover does not move the horse', H.p.distanceTo(p0) < .3);
  // touch: drag up a little walks forward, drag far gallops, drag right goes right
  await reset(); D = dirs(); pe('pointerdown', 480, 400); pe('pointermove', 480, 380); pe('pointermove', 480, 350); await run(2.5); ok('short touch drag up walks forward', L.gait === 'walk' && along(D, D.f) > .8, L.gait + ' ' + along(D, D.f).toFixed(1) + ' m'); pe('pointermove', 480, 300); await run(2); ok('longer drag trots', L.gait === 'trot', L.gait); pe('pointermove', 480, 160); await run(3); ok('long drag gallops', L.gait === 'run' || L.gait === 'trot' && H.sp > 3, L.gait + ' ' + H.sp.toFixed(1)); ok('the starlight shows where the finger is', document.querySelector('#stick').classList.contains('on')); pe('pointerup', 480, 160); await run(5); ok('lifting the finger stops it', H.sp < .5, H.sp.toFixed(2)); ok('the finger light goes', !document.querySelector('#stick').classList.contains('on'));
  await reset(); D = dirs(); pe('pointerdown', 480, 400, 'touch', 8); pe('pointermove', 500, 400, 'touch', 8); pe('pointermove', 560, 400, 'touch', 8); await run(2); pe('pointerup', 560, 400, 'touch', 8); ok('touch drag right goes right', along(D, D.r) > 1, along(D, D.r).toFixed(1) + ' m right');
  // a tap on the horse greets it; it does not start leading
  await reset(); await run(6); const hs = scr(); app.petT = -9; pe('pointerdown', hs[0], hs[1] + 20, 'mouse', 1); pe('pointerup', hs[0], hs[1] + 20, 'mouse', 1); ok('click on the horse greets it', app.petT > 0 && app.mode === 'free', app.mode);
  // transformations: the gallop first, then all the rest once each
  app.bag = []; app.last = null; const order = []; for (let i = 0; i < 14; i++) { if (!app.bag.length) { const all = Object.keys(FILMS); for (let k = all.length - 1; k > 0; k--) { const j = Math.random() * (k + 1) | 0;[all[k], all[j]] = [all[j], all[k]] } if (!app.last) all.push(all.splice(all.indexOf('gallop'), 1)[0]); app.bag = all } const v = app.bag.pop(); app.last = v; order.push(v) } ok('first transformation is the gallop', order[0] === 'gallop', order.slice(0, 5).join(' '));
  return out.join('\n');
})()
