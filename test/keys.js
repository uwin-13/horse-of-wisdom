// keys.js: keyboard and mouse handover, through real DOM events. Run on test/app.html via test/cap.mjs.
(async () => {
  const o = [], key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })), c = document.querySelector('#c'), mv = (x, y, dx = 0, dy = 0) => c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, movementX: dx, movementY: dy, pointerType: 'mouse', bubbles: true }));
  const ok = (name, cond, info = '') => o.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : ''));
  at(-1.2, -5, Math.PI, .6); await run(1); const y0 = L.yaw;
  key('KeyW', 1); await run(.6); ok('W starts leading', app.mode === 'lead'); ok('short press walks', ['walk', 'idle'].includes(H.clip.c) && H.sp < 2, H.clip.c + ' ' + H.sp.toFixed(2));
  await run(2.5); ok('holding on trots', H.clip.c === 'trot', H.clip.c + ' ' + H.sp.toFixed(2));
  const d = Math.cos(Math.atan2(Math.sin(H.yaw - y0), Math.cos(H.yaw - y0))); ok('W goes away from the camera', d > .9, d.toFixed(2));
  key('ShiftLeft', 1); await run(3); ok('Shift gallops', H.clip.c === 'run', H.clip.c + ' ' + H.sp.toFixed(2)); key('ShiftLeft', 0);
  const yA = H.yaw; key('KeyD', 1); await run(1.5); key('KeyD', 0); const turned = Math.atan2(Math.sin(H.yaw - yA), Math.cos(H.yaw - yA)); ok('D turns right', turned < -.4, turned.toFixed(2));
  key('KeyW', 0); await run(2.5); ok('release stops', H.sp < .3, H.sp.toFixed(2));
  mv(400, 300, 12, 8); mv(410, 305, 10, 5); await run(2); ok('a small nudge of the mouse does not take over', L.kd === true && H.sp < .3, 'kd ' + L.kd + ' sp ' + H.sp.toFixed(2));
  for (let i = 0; i < 10; i++) mv(400 + i * 25, 200, 25, 0); await run(1); ok('a clear movement hands over to the mouse', L.kd === false);
  key('KeyS', 1); await run(2.5); key('KeyS', 0); const fw = Math.cos(Math.atan2(Math.sin(H.yaw - L.yaw), Math.cos(H.yaw - L.yaw))); ok('keys take over again at once', L.kd === true, 'S heading vs camera ' + fw.toFixed(2));
  const ly = L.yaw; key('KeyW', 1); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: 300, clientY: 300, pointerType: 'mouse', pointerId: 1, bubbles: true })); for (let i = 0; i < 8; i++) c.dispatchEvent(new PointerEvent('pointermove', { clientX: 300 + i * 30, clientY: 300, pointerType: 'mouse', pointerId: 1, movementX: 30, bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { clientX: 540, clientY: 300, pointerType: 'mouse', pointerId: 1, bubbles: true })); await run(.3); ok('dragging while on the keys looks around', Math.abs(L.yaw - ly) > .2 && L.kd === true, 'yaw moved ' + (L.yaw - ly).toFixed(2)); key('KeyW', 0);
  key('Escape', 1); await run(1); ok('Esc lets it rest', app.mode === 'free');
  return o.join('\n')
})()
