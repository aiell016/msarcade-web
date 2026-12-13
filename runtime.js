// Keep the seeded java.util.Random sequence for repeatable classroom exercises.
class Random {
  constructor(seed = Date.now()) {
    this.setSeed(seed);
  }
  setSeed(seed) {
    this.state = BigInt(seed) ^ 25214903917n;
  }
  bits(n) {
    this.state = (this.state * 25214903917n + 11n) & 281474976710655n;
    return Number(this.state >> BigInt(48 - n));
  }
  nextDouble() {
    return (this.bits(26) * 134217728 + this.bits(27)) / 9007199254740992;
  }
  nextInt(n) {
    if (!(n & (n - 1))) return Math.floor((n * this.bits(31)) / 2147483648);
    let b, v;
    do {
      b = this.bits(31);
      v = b % n;
    } while (b - v + n - 1 >= 2147483648);
    return v;
  }
}
function array(n, m) {
  return Array.from({ length: n }, () => (m ? array(m) : 0));
}
class Color {
  constructor(n) {
    this.css = "#" + n.toString(16).padStart(6, "0");
  }
  toString() {
    return this.css;
  }
}
class HashSet extends Set {
  contains(k) {
    return this.has(k);
  }
}
class ArrayList extends Array {
  constructor(other = []) {
    super();
    this.push(...other);
  }
  static get [Symbol.species]() {
    return Array;
  }
  add(x) {
    this.push(x);
  }
  get(n) {
    return this[n];
  }
  size() {
    return this.length;
  }
  isEmpty() {
    return !this.length;
  }
  contains(x) {
    return this.includes(x);
  }
  clear() {
    this.length = 0;
  }
  remove(x) {
    const i = this.indexOf(x);
    if (i >= 0) this.splice(i, 1);
  }
  removeIf(f) {
    for (let j = this.length - 1; j >= 0; j--)
      if (f(this[j])) this.splice(j, 1);
  }
}
