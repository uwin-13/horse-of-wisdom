// Numbers and uniforms everything shares.
const T = THREE;
export const C = h => new T.Color(h);
export const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

export const U = { // uniforms shared by everything outdoors
  uT: { value: 0 }, uG0: { value: new T.Vector4(0, 8, 0, 1) }, uG1: { value: new T.Vector4(0, 8, 0, 5) },
  uDis: { value: new T.Vector4(0, 0, 0, 1) },
  uFog: { value: C('#1c3350') }, uFogW: { value: C('#6d5670') },
  uMoonDir: { value: new T.Vector3(-0.355, 0.262, -0.90).normalize() }, uMoonI: { value: 1 },
  uMoonR: { value: 0.034 }, uMoonQ: { value: 0 } /* the moon softly veiled behind a quote (section E) */, uSky: { value: new T.Matrix3() }, uNeb: { value: 0 }, uAur: { value: 0 }, uSpace: { value: 0 },
  uHorse: { value: new T.Vector4(0, 0, 0, 1) }, uRing: { value: new T.Vector4(0, 0, 0, 0) },
  uSink: { value: 0 }, uPlQ: { value: 1 }, uLow: { value: 0 }, uBloom: { value: 0 }, uTint: { value: new T.Vector4(1, 1, 1, 0) }, uSnow: { value: 0 }, uWisp: { value: new T.Vector4(0, -99, 0, 0) },
  uEclipse: { value: 0 }, uGiant: { value: 0 }, uGiantDir: { value: new T.Vector3(0, .2, -1).normalize() }, uTrail: { value: 0 }, uMood: { value: 0 }, uSM: { value: null }, uSMat: { value: new T.Matrix4() }, uSMon: { value: 0 }, uPx: { value: 1 }, uMW: { value: null }, uNB: { value: null },
};
// Added for the sky (see REPORT.md). Every feature uniform is 0 at rest and costs nothing at 0.
const NEW = {
  uMood: { value: 0 },                                   // 0 blue hour, 1 emerald, 2 violet and gold, 3 midnight, wraps at 4
  uEclipse: { value: 0 }, uTrail: { value: 0 },          // 0..1
  uGiant: { value: 0 }, uGiantDir: { value: new T.Vector3(.43, .20, -.88).normalize() }, // where its centre ends up
  uMoonT: { value: null },                               // painted moon
  uPal: { value: Array.from({ length: 16 }, () => new T.Vector3()) }, uGain: { value: new T.Vector4(1, 1, 1, 1) }, // filled from uMood
  uAirV: { value: new T.Vector4(.5, 0, 0, 0) },          // cloud cover, moon ring, nebula dissolve a, nebula dissolve b
  uN1: { value: new T.Matrix3() }, uN2: { value: new T.Matrix3() }, uN3: { value: new T.Matrix3() }, // nebula layers
  uPl: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -1, 0, .01)) }, // planets: direction, radius
  uGC: { value: new T.Vector4(0, -1, 0, .38) },          // the giant: where its centre is now, radius
};
for (const k in NEW) if (!U[k]) U[k] = NEW[k];
export const pick = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
