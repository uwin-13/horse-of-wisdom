// lie.js: the horse lies down after 30 s with no input, dozes, and gets up for a key, a tap or Wisdom.
// node test/cap.mjs test/app.html 480 270 "$(cat test/lie.js)" - "lieTest()" -
window.lieTest = async () => {
  const out = [], log = m => out.push(m), key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  at(-1.2, -5, 0, 0); app.quiet = 0; app.mode = 'free'; app.tok = {}; const t0 = S.t; let first = null;
  for (let i = 0; i < 80 && !app.lying; i++) await run(.5); first = S.t - t0; log('lay down after ' + first.toFixed(1) + ' s quiet (state ' + app.lying + ')');
  let dn = 0; while (app.lying === 'down' && dn < 10) { await run(.25); dn += .25 } log('down took ' + dn.toFixed(2) + ' s, now ' + app.lying + ' lie ' + H.lie.toFixed(2));
  // nothing goes through the ground while lying
  const lows = []; for (let i = 0; i < 20; i++) { await run(.5); lows.push(H.lieLo) } log('lowest point over 10 s: ' + Math.min(...lows).toFixed(3) + ' .. ' + Math.max(...lows).toFixed(3) + ' droop ' + (H.droop || 0).toFixed(2));
  // looking around with the camera does not wake it
  L.turn(.6, .1); await run(1); log('after a camera turn: ' + app.lying);
  // W gets it up, and then it walks
  key('KeyW', true); let up = 0; while (app.lying && up < 6) { await run(.1); up += .1 } log('W: up in ' + up.toFixed(1) + ' s'); await run(1.5); log('then speed ' + H.sp.toFixed(2) + ' mode ' + app.mode); key('KeyW', false); await run(1);
  // lie down again, and ask for wisdom
  app.rest(); app.quiet = 29; for (let i = 0; i < 40 && app.lying !== 'lying'; i++) await run(.5); log('second time: ' + app.lying);
  app.ask(); let w = 0; while (app.state === 'on' && w < 6) { await run(.1); w += .1 } log('Wisdom: vision began after ' + w.toFixed(1) + ' s, standing ' + (H.lie === 0)); for (let i = 0; i < 120 && app.state !== 'on'; i++) await run(.5); log('after the vision: state ' + app.state + ' lie ' + H.lie);
  return out.join('\n');
};
