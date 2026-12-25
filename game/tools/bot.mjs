// SPDX-License-Identifier: GPL-3.0-or-later
// Somebody who plays for the tests: builds the houses of a list one after the other, each when its boards are there.
import * as S from '../sim.js';

/** The nearest place for a house. */
export function place(s, kind, near) {
  let best = -1, most = -1e9;
  for (let c = 0; c < S.N; c++) {
    if (-S.dist(c, near) > most && S.fits(s, kind, c)) { most = -S.dist(c, near); best = c; }
  }
  return best;
}
/** plan: [[second, kind, point or 'wood']]; returns a function to call every tick. */
export function player(s, plan) {
  const rest = [...plan];
  return () => {
    if (!rest.length || s.tick < rest[0][0] * S.PER_SECOND) return;
    const [, kind, near] = rest[0];
    if (!S.affords(s, kind)) return;
    const c = place(s, kind, near);
    if (c >= 0 && S.build(s, kind, c)) rest.shift();
  };
}
/** What somebody does who reads the hints and thinks a little. */
export const at = (x, y) => y * S.W + x;
export const BEGINNER = [[25, 'sawmill', at(6, 18)], [60, 'forester', at(9, 11)], [95, 'woodcutter', at(13, 11)], [150, 'forester', at(5, 23)], [200, 'woodcutter', at(10, 22)]];
export const QUICK = [[8, 'sawmill', at(6, 18)], [10, 'woodcutter', at(13, 11)], [14, 'forester', at(9, 11)], [40, 'woodcutter', at(10, 22)], [100, 'forester', at(5, 23)]];
