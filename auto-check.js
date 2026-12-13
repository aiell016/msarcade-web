for (const T of [Asteroids, Battlezone, Centipede, MissileCommand, Tempest]) {
  let longest = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = new T(),
      i = new Input();
    g.rng.setSeed(seed);
    for (let n = 0; n < seed * 6; n++) g.step(i);
    if (T === MissileCommand) {
      g.ammo.fill(0);
      g.lost.fill(true);
      g.lost[0] = false;
    }
    g.lives = 1;
    g.shield = 0;
    for (let wave = 1; wave <= 4; wave++) {
      const start = g.tick;
      while (g.wave === wave && g.lives && g.tick - start < 20000) autoStep(g);
      if (g.lives !== 1 || g.wave !== wave + 1)
        throw Error(T.name + " seed " + seed + " wave " + wave);
      longest = Math.max(longest, g.tick - start);
    }
  }
  console.log(T.name, "160 waves cleared, longest", longest);
}
const t = new Tempest();
t.rng.setSeed(23);
const finite = (...args) => {
  if (args.some((n) => typeof n === "number" && !Number.isFinite(n)))
    throw Error("geometry");
};
const pen = Object.assign(new Pen(), {
  line: finite,
  circle: finite,
  text: finite,
});
for (let k = 1; k <= 101; k++) {
  const before = t.tick;
  while (t.landings < k && t.tick - before < 20000) {
    autoStep(t);
    if (t.tick % 25 === 0) t.draw(pen);
  }
  if (t.wave !== Math.min(99, k + 1) || t.landings !== k || t.lives !== 3)
    throw Error("landing " + k);
  console.log(k, t.tick, t.score);
}
console.log("Tempest 99 levels and two repeated landings passed");
