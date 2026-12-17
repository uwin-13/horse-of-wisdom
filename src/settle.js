// After a transformation: let the fades it started finish, then put the shared values back exactly, so the meadow
// is the same one you left (a tint with no strength still carried its colour; a fade left a rounding speck in the sky).
import { U } from './shared.js';
export async function settle(S, before, cap = 4) {
  const left = () => [...S.tasks].some(k => !before.has(k) && !k.c && k.d <= 12 && k.t < k.d); let t0 = S.t; await S.until(() => !left() || S.t - t0 > cap);
  const tn = U.uTint.value; if (tn.w < 1e-4) tn.set(1, 1, 1, 0); S.skyV = .0065; if (S.drift && S.drift.uRise && Math.abs(S.drift.uRise.value) < .02) S.drift.uRise.value = 0;
}
