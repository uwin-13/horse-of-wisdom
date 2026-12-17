// The opening: a slow glide from out over the cloud sea, past the waterfall and down over the edge, to the horse.
// Any click or key skips it; people who asked for less motion never see it; a return visit gets a short one.
import { U } from './shared.js';
import { LOOKOUTS, BROOK, COVE, rimR, height } from './glsl.js';
import { ISLES } from './island.js';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), KEY = 'darios-horse-seen';
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
export const GLIDE = { full: 9.4, short: 3.6 };

// time -> knot index, a smooth monotone curve through (K[i], i) that starts and ends at rest (Fritsch-Carlson slopes)
const pace = K => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push(1 / (K[i + 1] - K[i])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] * .8 : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return t => { t = Math.min(K[n - 1], Math.max(0, t)); let i = 0; while (i < n - 2 && t > K[i + 1]) i++; const h = K[i + 1] - K[i], u = (t - K[i]) / h, u2 = u * u, u3 = u2 * u; return i * (2 * u3 - 3 * u2 + 1) + h * m[i] * (u3 - 2 * u2 + u) + (i + 1) * (-2 * u3 + 3 * u2) + h * m[i + 1] * (u3 - u2) } };
// a shot that can be scrubbed: g.t is the time in seconds, g.shot() the camera at that time
export function glide(home, short) {
  const h = home(), P3 = h.p.clone(), L3 = h.l.clone(), f3 = h.f, Tm = short ? GLIDE.short : GLIDE.full;
  if (!short) {
    // out over the cloud, toward the waterfall; along the spit close enough to see roots and spray; up over the lip by the moon lookout,
    // the firs going by on either hand; low over the meadow past the pond; round to the horse
    const K = [0, 2.6, 3.9, 5.1, 6.4, 7.6, 8.6, 9.4], ix = pace(K);
    const cp = new T.CatmullRomCurve3([V(-200, 22, -318), V(-100, 1, -222), V(-78, 5, -180), V(-86, 15, -124), V(-42, 7.5, -76), V(-35, 5.5, -28), V(-14, 4.4, 10), P3], false, 'catmullrom', .5);
    const cl = new T.CatmullRomCurve3([V(-34, -48, -128), V(-46, -26, -178), V(-46, -6, -150), V(-30, -1, -70), V(-20, -1, -34), V(-8, 1.6, -10), L3.clone().add(V(-1, -.5, 0)), L3], false, 'catmullrom', .5);
    const g = { t: 0, T: Tm, sway: h.sway ?? .7, p: V(), l: V(), out: null };
    g.shot = () => { const k = ix(g.t) / (K.length - 1), u = g.t / Tm; cp.getPoint(k, g.p); cl.getPoint(k, g.l); const cur = home(); const w = sst(.86, 1, u); g.p.lerp(cur.p, w); g.l.lerp(cur.l, w); /* land exactly where the horse's own camera is */
      return g.out = { p: g.p, l: g.l, f: 50 + (cur.f - 50) * sst(.6, 1, u), sway: g.sway * sst(.85, 1, u) } };
    return g;
  }
  const pts = [V(-26, 20, 44), V(-14, 8, 18), P3.clone().add(V(-1.5, .9, 3)), P3];
  const curve = new T.CatmullRomCurve3(pts, false, 'centripetal', .5), L0 = L3.clone().add(V(4, -3, -14));
  const g = { t: 0, T: Tm, sway: h.sway ?? .7, p: V(), l: V(), out: null };
  g.shot = () => { const u = Math.min(1, Math.max(0, g.t / Tm)), s = (1 - Math.pow(1 - u, 1.8)) * sst(0, .12, u) * (1 - sst(.97, 1, u)) + sst(.97, 1, u);
    curve.getPointAt(Math.min(1, s), g.p); const cur = home(); if (u > .8) g.p.lerp(cur.p, sst(.8, 1, u));
    g.l.copy(L0).lerp(cur.l, sst(0, .7, u)); return g.out = { p: g.p, l: g.l, f: 50 + (cur.f - 50) * sst(.5, 1, u), sway: g.sway * sst(.85, 1, u) } };
  return g;
}

export function opening(S, home, calm, done) {
  if (calm) { setTimeout(done, 1500); return null }
  let seen = false; try { seen = localStorage.getItem(KEY) === '1'; localStorage.setItem(KEY, '1') } catch (e) { }
  const g = glide(home, seen); let over = false; const b = document.body;
  const end = skip => { if (over) return; over = true; removeEventListener('pointerdown', skp, true); removeEventListener('keydown', skp, true); delete b.dataset.g;
    // skipped from far out: a soft dip through dark rather than a long rush; from close by, a short glide
    const F = S.post.co && S.post.co.uniforms.uF, far = skip && F && g.out && g.out.p.distanceTo(home().p) > 25; if (far) { S.tween(.4, k => F.value = Math.max(F.value, k)).then(() => { S.shot(home, 0); S.tween(.9, k => F.value = 1 - k) }) } else S.shot(home, skip ? 1.4 : 0); done() };
  const skp = e => { if (e && e.type === "keydown") { e.stopImmediatePropagation(); e.preventDefault() } end(true) }; /* the key that skips does nothing else (Space would also have asked for Wisdom) */ addEventListener('pointerdown', skp, true); addEventListener('keydown', skp, true);
  S.shot(g.shot, 0); S.tween(g.T, k => { if (!over) g.t = k * g.T }, u => u).then(() => end(false)); if (!seen) S.wait(5.6).then(() => { if (!over) b.dataset.g = 'late' });
  return { g, end };
}

// test hooks (only with window.__DEV): scrub or play the glide, set the sky's mood, stand at a lookout
export function devHooks(S, app, H, L) {
  let g = null; const home = () => app.home();
  Object.assign(window, {
    LOOKOUTS, ISLES, BROOK, COVE, GLIDE,
    glideAt(t, short) { if (!g || g.short !== !!short) { g = glide(home, short); g.short = !!short } g.t = t; S.shot(g.shot, 0); return g.T },
    glidePlay(short) { try { localStorage.setItem(KEY, short ? '1' : '0') } catch (e) { } const was = app.state; app.state = 'intro'; return opening(S, home, false, () => { app.state = was === 'intro' ? 'on' : was }) },
    glideEnd() { S.shot(home, 0) },
    mood(m) { U.uMood.value = m; app.moodTo = app.moodAt = Math.round(m); app.paint(); return m },
    // the waterfall seen from the rim beside the spit (walkable: the shoulder between the spit and the arch)
    waterfallView() { const a = COVE.a - .22, R = rimR(Math.sin(a), Math.cos(a)) - 4.2, x = Math.sin(a) * R, z = Math.cos(a) * R, y = Math.atan2(COVE.x - x, COVE.z - z); H.p.set(x, height(x, z), z); H.yaw = y + 1.3; L.yaw = y - .06; L.pitch = .30; L.want = L.dist = 6; L.place(); L.on = false; app.mode = 'free'; app.tok = {}; L.setGait('idle', .01); S.shot(home, 0); return { x, z } },
    lookout(name, back) { const o = LOOKOUTS.find(l => l.name === name) || LOOKOUTS[name | 0]; back = back ?? (o.name === 'arch' ? 10 : 6.6); H.p.set(o.x, height(o.x, o.z), o.z); H.yaw = o.yaw; L.yaw = o.yaw; L.pitch = o.name === 'arch' ? .02 : .13; L.want = L.dist = back; L.place(); L.on = false; app.mode = 'free'; app.tok = {}; L.setGait('idle', .01); S.shot(home, 0); return o },
  });
}
