const cases = [Asteroids, Battlezone, Centipede, MissileCommand, Tempest];
for (let j = 0; j < 5; j++) {
  const g = new cases[j](),
    i = new Input(),
    r = new Random(42);
  g.rng.setSeed(10);
  for (let n = 0; n < 12000; n++) {
    i.mouse = i.moved = true;
    i.x = r.nextInt(800);
    i.y = r.nextInt(500);
    i.pressed.add(n % 200 < 100 ? 37 : 39);
    if (n % 8 === 0) i.pressed.add(38);
    if (j === 3) i.pressed.clear();
    if (j === 1 && g.tank) {
      i.pressed.clear();
      let a = g.bearing(g.tank);
      a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
      if (Math.abs(a) > 0.015) i.pressed.add(a > 0 ? 39 : 37);
    }
    g.step(i);
    i.finish();
    if (n % 100 === 0)
      g.draw(
        Object.assign(new Pen(), {
          line() {},
          box() {},
          text() {},
          circle() {},
        }),
      );
  }
  console.log(
    (j === 3 ? "Missile Command" : cases[j].name) +
      " tick=" +
      g.tick +
      " score=" +
      g.score +
      " lives=" +
      g.lives +
      " wave=" +
      g.wave,
  );
}
