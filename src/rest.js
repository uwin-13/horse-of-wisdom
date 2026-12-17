// Left alone for half a minute, the horse lies down; any movement or a question for the horse gets it up again.
// Mixed into the Director. Looking around with the camera does not count as asking it to move.
import { V, rnd } from './stage.js';
export const rest = {
  restInit() { this.quiet = 0; this.lying = null; this.lt = {} },
  // movement input or Wisdom: the quiet starts again, and a lying horse gets up
  poke() { this.quiet = 0; if (this.lying && this.lying !== 'up') this.rise() },
  restTick(dt) {
    const { H, L } = this; if (this.state !== 'on' || this.film || this.bfly) { this.quiet = 0; return }
    // the quote goes once you set the horse moving yourself, by touch or keys (the mouse has its own rule in main.js)
    if (this.qup && performance.now() - this.qup > 1500 && L.on && (this.held || L.kd) && L.wantV > .3 && H.sp > .6) this.hush();
    this.quiet += dt; const still = H.sp < .08 && !L.mv && !L.wet && !(L.rim > .1) && !(L.on && L.wantV > .05) && !H.lift;
    if (!this.lying && still && this.quiet > 30) this.lieDown();
    if (!this.lying) return; L.resting = Math.max(L.resting || 0, .15); H.yaw = this.lieYaw;
    if (this.lying !== 'up' && L.on && L.wantV > .3) this.rise();
    if (this.lying === 'down' && H.lie >= 1) this.lying = 'lying';
    if (this.lying === 'lying') H.droop = Math.max(0, Math.min(1, (H.droop || 0) + (H.lookW > .1 ? -dt * .9 : dt / 28)));
  },
  lieDown() {
    const { H, L, S } = this, tok = this.lt = {}; this.lying = 'down'; this.tok = {}; if (L.mv) { L.mv.r(false); L.mv = null } L.setGait('idle', .8); H.look = null; H.lookW = 0; this.lieYaw = H.yaw; H.lieUp = false; H.droop = 0; this.snd.breath(.25);
    const u0 = H.lie; S.tween(5.2 * (1 - u0), k => { if (this.lt === tok) H.lie = u0 + (1 - u0) * k }).then(() => { if (this.lt === tok) { H.lie = 1; this.drowse(tok) } });
  },
  // dozing: a slow breath, an ear now and then, sometimes a look round, and the head goes down a little further
  async drowse(tok) {
    const { H, S } = this, ok = () => this.lt === tok;
    while (ok()) { await S.wait(4 + rnd() * 7); if (!ok()) return; if (rnd() < .4) { const c = S.cam.position; H.look = rnd() < .35 ? V(c.x, c.y, c.z) : V(H.p.x + rnd() * 24 - 12, H.p.y + .6 + rnd() * 2, H.p.z + rnd() * 24 - 12); await S.tween(1.5, k => { if (ok()) H.lookW = k * .6 }); await S.wait(1.6 + rnd() * 2.4); if (!ok()) return; await S.tween(1.8, k => { if (ok()) H.lookW = .6 * (1 - k) }); if (ok()) H.look = null } else { H.flick = 1; H.flickL = rnd() < .5; if (rnd() < .3) { await S.wait(.5); if (ok()) { H.flick = 1; H.flickL = !H.flickL } } } }
  },
  // up again, front legs first, in under three seconds. Resolves when it stands.
  rise() {
    const { H, L, S } = this; if (!this.lying) return Promise.resolve(); if (this.lying === 'up') return this.up; const tok = this.lt = {}, was = this.lying, u0 = H.lie; this.lying = 'up'; H.droop = 0; H.lookW *= .5; H.look = null;
    if (was === 'lying' || u0 > .97) H.lieUp = true; const d = H.lieUp ? 2.2 * u0 : Math.max(.5, 2 * u0);
    return this.up = S.tween(d, k => { if (this.lt === tok) H.lie = u0 * (1 - k) }).then(() => { if (this.lt !== tok) return; H.lie = 0; H.lieUp = false; this.lying = null; this.quiet = 0; L.resting = .1; if (this.mode === 'free' && this.state === 'on') { const t2 = this.tok = {}; S.wait(1.2).then(() => this.tok === t2 && this.mode === 'free' && this.graze(t2)) } });
  },
};
