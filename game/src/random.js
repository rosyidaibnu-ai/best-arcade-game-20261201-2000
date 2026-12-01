// A small seeded generator (mulberry32) so a fixed seed always replays the same
// field: the screenshot scenes and the autopilot depend on it.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + (max - min) * this.next();
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    angle() {
      return this.next() * Math.PI * 2;
    },
  };
}
