// Keys and mouse hand over cleanly: whichever was used last on purpose leads. Once the keys have been used, the mouse
// takes the horse back only with a click on the field or a clear sweep (about 60 px within half a second), never a
// nudge, and never while a key is held. Dragging to look around never takes over.
const M = { n: 0, t: 0, x: null, y: null };
export function mouseMay(L, e, firm, drag) {
  if (firm || e.pointerType !== 'mouse' || L.ctl !== 'keys') return true;
  const k = L.keys, held = k.up || k.down || k.left || k.right || L.kgo > 0, now = performance.now(), d = M.x === null ? 0 : Math.hypot(e.clientX - M.x, e.clientY - M.y);
  M.n = M.n * Math.exp(-(now - M.t) / 400) + d; M.t = now; M.x = e.clientX; M.y = e.clientY;
  if (held || drag) { M.n = 0; return false }
  if (M.n > 60) { M.n = 0; return true } return false;
}
export const sweep = () => M.n;
