// Shared heartbeat: one "lub-dub" every PERIOD seconds. Read `heart` from any useFrame.
export const PERIOD = 1.7;
export const heart = { t: 0, since: 0, beat: 0 };

/** A "new commit" event: the repo's branch flares and a cascade fires from its root. */
export type Flare = { id: number; dir: [number, number, number]; t0: number; consumed: boolean };
export const flares: Flare[] = [];
export function pushFlare(id: number, startPos: number[]) {
  flares.push({ id, dir: [startPos[0], startPos[1], startPos[2]], t0: heart.t, consumed: false });
}
/** 0..1 flare strength for a repo right now (fast attack, ~3s decay). */
export function flareLevel(id: number) {
  let v = 0;
  for (const f of flares) if (f.id === id) v = Math.max(v, Math.exp(-(heart.t - f.t0) * 1.1));
  return v;
}

const g = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

export function tickHeart(dt: number) {
  heart.t += dt;
  while (flares.length && heart.t - flares[0].t0 > 8) flares.shift();
  const ph = heart.t % PERIOD;
  heart.since = ph;
  const lub = g(Math.min(ph, PERIOD - ph), 0, 0.07);
  const dub = 0.7 * g(ph, 0.24, 0.08);
  heart.beat = Math.min(1, lub + dub);
}
