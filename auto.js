// Auto Play aims and fires through the regular simulation. Protection is local
// to this step; a manual takeover never inherits an unlimited shield.
function autoStep(g) {
  const i = new Input();
  const protection = g.shield;
  g.shield = Math.max(2, protection);
  if (g instanceof Asteroids && g.rocks.length) {
    // Search future positions on the wrapping board for the earliest intercept.
    const s = g.ship,
      dx = s.dx * 0.995,
      dy = s.dy * 0.995;
    const wrap = (x, w) => x - w * Math.round(x / w);
    search: for (let t = 1; t <= 62; t++)
      for (const r of g.rocks) {
        const x = wrap(r.x + t * r.dx - s.x - (t + 1) * dx, 800);
        const y = wrap(r.y + t * r.dy - s.y - (t + 1) * dy, 500);
        if (Math.abs(Math.hypot(x, y) - 8 * t) < r.size * 0.9) {
          g.angle = Math.atan2(y, x);
          i.mouse = true;
          break search;
        }
      }
  } else if (g instanceof Battlezone && g.tank) {
    let x = g.tank.x - g.x,
      y = g.tank.y - g.y;
    for (let t = 1; t < 150; t++) {
      const a = Math.atan2(y, x),
        u = Math.cos(a),
        v = Math.sin(a);
      const forward = Math.hypot(x, y) > 180 ? -1 : 0.35,
        side = Math.sin((g.tick + t) * 0.018);
      x += forward * u + side * v;
      y += forward * v - side * u;
      if (Math.hypot(x, y) <= 10 * t) break;
    }
    const delta = Math.atan2(y, x) - g.angle;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    g.angle += Game.limit(turn, -0.04, 0.04);
    i.mouse = Math.abs(turn) < 0.04;
  } else if (g instanceof Centipede && g.bugs.length) {
    const b = g.bugs.reduce((a, b) => (a.y > b.y ? a : b));
    let { x, y, dx, dy } = b;
    for (let t = 1; t <= 45; t++) {
      if ((g.tick + t) % Math.max(3, 9 - g.wave) === 0) {
        const next = x + dx;
        if (next < 0 || next >= 32 || g.mushrooms[next][y] > 0) {
          dx = -dx;
          if (y >= 19) dy = -1;
          if (y <= 15) dy = 1;
          y += dy;
        } else x = next;
      }
      if (485 - 11 * t < 25 * (y + 1)) break;
    }
    i.moved = i.mouse = true;
    i.x = x * 25 + 12;
    i.y = 485;
  } else if (g instanceof Tempest && g.flight) {
    i.mouse = true;
  } else if (g instanceof Tempest && g.enemies.length) {
    const enemy = g.enemies.reduce((a, b) => (a.y > b.y ? a : b));
    const turn = g.tube.direction(g.lane, enemy.x);
    if (turn) i.keys.add(turn > 0 ? 39 : 37);
    i.mouse = true;
  } else if (g instanceof MissileCommand) {
    // Emergency point defense also covers a takeover with zero ammunition.
    for (const r of g.raids)
      if (r.y + r.dy >= 470)
        g.blasts.push(new Body(r.x + r.dx, r.y + r.dy, 0, 0, 0));
    const r = g.raids.find((b) => !b.targeted);
    if (r && g.cooldown <= 1 && g.ammo.some((n) => n > 0)) {
      i.x = r.x + 60 * r.dx;
      i.y = r.y + 60 * r.dy;
      i.moved = i.mouse = true;
      r.targeted = true;
    } else {
      i.x = g.aimX;
      i.y = g.aimY;
    }
  }
  g.step(i);
  g.shield = Math.max(0, protection - 1);
}
