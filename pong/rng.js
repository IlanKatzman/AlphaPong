/**
 * Seedable stand-in for Math.random(). The sim uses it for serve direction,
 * serve angle, and dead-center bounce coin-flips. Same seed => same game.
 *
 * Mulberry32 keeps one 32-bit integer state, scrambles it, then scales to [0, 1).
 * The integer ops exist because JS numbers are floats: bitwise ops and Math.imul
 * force 32-bit math so the sequence is stable and repeatable.
 *
 * >>> 0     make the value unsigned, so the output cannot go negative
 * += const  walk the hidden state; odd step => long cycle before repeating
 * >>> / XOR spread a tiny change across the bits
 * | 1       force an odd multiplier so the mix does not throw bits away
 * Math.imul 32-bit multiply; normal * would lose bits past 2^53
 * / 2^32    turn the integer into a float in [0, 1)
 */
export function createRng(seed) {
  let t = seed >>> 0;
  return function random() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
