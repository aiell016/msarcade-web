class Game {
  constructor() {}
  static ink = new Color(594722);
  static white = new Color(15332863);
  static mint = new Color(5502407);
  static pink = new Color(16737668);
  static gold = new Color(16764775);
  static blue = new Color(7252735);
  static grid = new Color(2638698);
  rng = new Random();
  score = 0;
  wave = 1;
  lives = 3;
  tick = 0;
  shield = 100;
  cooldown = 0;
  shot = false;
  impact = false;
  step(i) {
    this.shot = this.impact = false;
    if (this.lives <= 0) return;
    this.tick++;
    if (this.shield > 0) this.shield--;
    if (this.cooldown > 0) this.cooldown--;
    this.update(i);
  }
  shoot(wanted, delay) {
    if (!wanted || this.cooldown > 0) return false;
    this.cooldown = delay;
    this.shot = true;
    return true;
  }
  damage() {
    if (this.shield == 0) {
      this.lives--;
      this.shield = 130;
      this.impact = true;
    }
  }
  player() {
    return this.shield > 0 && this.shield % 16 < 8 ? Game.blue : Game.mint;
  }
  award(points) {
    this.score += points;
    this.impact = true;
  }
  static limit(x, min, max) {
    return Math.max(min, Math.min(max, x));
  }
}

class Input {
  constructor() {}
  keys = new HashSet();
  pressed = new HashSet();
  x = 400;
  y = 450;
  mouse = false;
  moved = false;
  down(key) {
    return this.keys.contains(key) || this.pressed.contains(key);
  }
  fire() {
    return this.mouse || this.down(32) || this.down(-1);
  }
  turn() {
    return (this.down(39) ? 1 : 0) - (this.down(37) ? 1 : 0);
  }
  finish() {
    this.pressed.clear();
    this.moved = false;
  }
  clear() {
    this.keys.clear();
    this.mouse = false;
    this.finish();
  }
}

class Body {
  x = 0;
  y = 0;
  dx = 0;
  dy = 0;
  size = 0;
  age = 0;
  constructor(x, y, dx, dy, size) {
    this.x = x;
    this.y = y;
    this.dx = dx;
    this.dy = dy;
    this.size = size;
  }
  move() {
    this.x += this.dx;
    this.y += this.dy;
    this.age++;
  }
  distance(a, b) {
    return Math.hypot(this.x - a, this.y - b);
  }
}

class View {
  constructor() {}
  zoom = 1;
  cx = 400;
  cy = 250;
  w = 800;
  h = 500;
  scale() {
    return Math.min(this.w / 800, this.h / 500) * this.zoom;
  }
  worldX(x) {
    return this.cx + (x - this.w / 2) / this.scale();
  }
  worldY(y) {
    return this.cy + (y - this.h / 2) / this.scale();
  }
  resize(width, height) {
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.bound();
  }
  bound() {
    let a = Math.min(400, this.w / (2 * this.scale()));
    let b = Math.min(250, this.h / (2 * this.scale()));
    this.cx = Game.limit(this.cx, a, 800 - a);
    this.cy = Game.limit(this.cy, b, 500 - b);
  }
  change(factor, x, y) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    let a = this.worldX(x);
    let b = this.worldY(y);
    this.zoom = Game.limit(this.zoom * factor, 0.5, 4);
    this.cx += a - this.worldX(x);
    this.cy += b - this.worldY(y);
    this.bound();
  }
  pan(dx, dy) {
    this.cx -= dx / this.scale();
    this.cy -= dy / this.scale();
    this.bound();
  }
  fit() {
    this.zoom = 1;
    this.cx = 400;
    this.cy = 250;
  }
}

class Pen {
  constructor() {}
  scale = 0;
  left = 0;
  top = 0;
  path(c, ...points) {
    for (let i = 2; i < points.length; i += 2)
      this.line(c, points[i - 2], points[i - 1], points[i], points[i + 1]);
  }
  ship(c, x, y, angle) {
    let u = Math.cos(angle);
    let v = Math.sin(angle);
    this.path(
      c,
      x + 17 * u,
      y + 17 * v,
      x - 11 * u + 10 * v,
      y - 11 * v - 10 * u,
      x - 6 * u,
      y - 6 * v,
      x - 11 * u - 10 * v,
      y - 11 * v + 10 * u,
      x + 17 * u,
      y + 17 * v,
    );
  }
}

class Asteroids extends Game {
  constructor() {
    super();
  }
  ship = new Body(400, 250, 0, 0, 10);
  angle = -3.141592653589793 / 2;
  thrust = false;
  rocks = new ArrayList();
  bullets = new ArrayList();
  rock(x, y, size) {
    let a = this.rng.nextDouble() * 2 * 3.141592653589793;
    let speed = 1 + 18.0 / size + Math.min(this.wave, 10) * 0.09;
    return new Body(x, y, Math.cos(a) * speed, Math.sin(a) * speed, size);
  }
  wrap(b) {
    b.move();
    b.x = (800 + b.x) % 800;
    b.y = (500 + b.y) % 500;
  }
  update(i) {
    if (this.rocks.isEmpty()) {
      if (this.tick > 1) this.wave++;
      for (let j = 0; j < Math.min(this.wave + 3, 12); j++)
        this.rocks.add(
          this.rock((this.ship.x + 400) % 800, this.rng.nextInt(500), 36),
        );
    }
    this.angle += i.turn() * 0.08;
    this.thrust = i.down(38);
    let u = Math.cos(this.angle);
    let v = Math.sin(this.angle);
    this.ship.dx = Game.limit(
      this.ship.dx * 0.995 + (this.thrust ? 0.14 * u : 0),
      -5,
      5,
    );
    this.ship.dy = Game.limit(
      this.ship.dy * 0.995 + (this.thrust ? 0.14 * v : 0),
      -5,
      5,
    );
    this.wrap(this.ship);
    if (i.pressed.contains(16)) {
      this.ship.x = this.rng.nextInt(800);
      this.ship.y = this.rng.nextInt(500);
    }
    if (this.shoot(i.fire(), 10))
      this.bullets.add(
        new Body(
          this.ship.x,
          this.ship.y,
          this.ship.dx + 8 * u,
          this.ship.dy + 8 * v,
          2,
        ),
      );
    for (let r of this.rocks) {
      this.wrap(r);
      if (r.distance(this.ship.x, this.ship.y) < r.size + 8) this.damage();
    }
    for (let b of new ArrayList(this.bullets)) {
      this.wrap(b);
      if (b.age > 62) {
        this.bullets.remove(b);
        continue;
      }
      for (let r of this.rocks)
        if (b.distance(r.x, r.y) < r.size) {
          this.bullets.remove(b);
          this.rocks.remove(r);
          this.award(r.size == 36 ? 20 : r.size == 18 ? 50 : 100);
          if (r.size > 9)
            for (let j = 0; j < 2; j++)
              this.rocks.add(this.rock(r.x, r.y, Math.trunc(r.size / 2)));
          break;
        }
    }
  }
  draw(p) {
    for (let r of this.rocks) {
      let points = array(22);
      for (let j = 0; j <= 10; j++) {
        let a = (j * 3.141592653589793) / 5 + r.age * 0.008;
        let radius = r.size * (0.92 + 0.14 * Math.sin((j % 10) * 4 + r.dx));
        points[j * 2] = r.x + radius * Math.cos(a);
        points[j * 2 + 1] = r.y + radius * Math.sin(a);
      }
      p.path(Game.white, ...points);
    }
    for (let b of this.bullets) p.circle(Game.gold, b.x, b.y, 3, true);
    if (this.thrust)
      p.line(
        Game.gold,
        this.ship.x - 8 * Math.cos(this.angle),
        this.ship.y - 8 * Math.sin(this.angle),
        this.ship.x - 24 * Math.cos(this.angle),
        this.ship.y - 24 * Math.sin(this.angle),
      );
    p.ship(this.player(), this.ship.x, this.ship.y, this.angle);
  }
}

class Battlezone extends Game {
  constructor() {
    super();
  }
  x = 0;
  y = 0;
  angle = 0;
  tank = null;
  kills = 0;
  shells = new ArrayList();
  bearing(b) {
    return Math.atan2(b.y - this.y, b.x - this.x) - this.angle;
  }
  update(i) {
    this.angle += i.turn() * 0.027;
    let speed = (i.down(38) ? 2 : 0) - (i.down(40) ? 1.6 : 0);
    this.x += speed * Math.cos(this.angle);
    this.y += speed * Math.sin(this.angle);
    if (this.tank == null || this.tank.distance(this.x, this.y) > 1150) {
      let a = this.angle + this.rng.nextDouble() * 1.6 - 0.8;
      this.tank = new Body(
        this.x + 600 * Math.cos(a),
        this.y + 600 * Math.sin(a),
        0,
        0,
        0,
      );
    }
    let a = this.bearing(this.tank) + this.angle;
    let advance = this.tank.distance(this.x, this.y) > 180 ? -1 : 0.35;
    this.tank.x +=
      advance * Math.cos(a) + Math.sin(a) * Math.sin(this.tick * 0.018);
    this.tank.y +=
      advance * Math.sin(a) - Math.cos(a) * Math.sin(this.tick * 0.018);
    if (this.tank.distance(this.x, this.y) < 30) this.damage();
    if (this.shoot(i.fire(), 32))
      this.shells.add(
        new Body(
          this.x,
          this.y,
          10 * Math.cos(this.angle),
          10 * Math.sin(this.angle),
          1,
        ),
      );
    if (this.tick % Math.max(70, 190 - 10 * this.wave) == 0) {
      let velocity = -(3 + Math.min(10, this.wave) * 0.25);
      this.shells.add(
        new Body(
          this.tank.x,
          this.tank.y,
          velocity * Math.cos(a),
          velocity * Math.sin(a),
          0,
        ),
      );
    }
    for (let b of new ArrayList(this.shells)) {
      b.move();
      if (b.size == 0 && b.distance(this.x, this.y) < 19) {
        this.damage();
        this.shells.remove(b);
      }
      if (
        b.size == 1 &&
        this.tank != null &&
        this.tank.distance(b.x, b.y) < 25
      ) {
        this.award(1000);
        this.tank = null;
        this.shells.remove(b);
        this.wave = 1 + Math.trunc(++this.kills / 4);
      }
      if (b.age > 320) this.shells.remove(b);
    }
  }
  project(p, b) {
    let a = this.bearing(b);
    let depth = b.distance(this.x, this.y) * Math.cos(a);
    if (depth < 7 || Math.abs(Math.tan(a)) > 1.2) return;
    let cx = 400 + 440 * Math.tan(a);
    let s = Math.min(6, 440 / depth);
    if (b != this.tank) {
      p.circle(b.size == 1 ? Game.gold : Game.pink, cx, 250, 3 * s, true);
      return;
    }
    p.path(
      Game.mint,
      cx - 25 * s,
      250 + 10 * s,
      cx - 20 * s,
      250,
      cx + 20 * s,
      250,
      cx + 25 * s,
      250 + 10 * s,
      cx - 25 * s,
      250 + 10 * s,
    );
    p.path(
      Game.mint,
      cx - 14 * s,
      250,
      cx - 9 * s,
      250 - 9 * s,
      cx + 9 * s,
      250 - 9 * s,
      cx + 14 * s,
      250,
    );
    p.circle(Game.pink, cx, 250 - 4 * s, 2 * s, false);
  }
  draw(p) {
    for (let j = 0; j < 800; j += 10) {
      let a = this.angle + Math.atan((j - 400) / 440.0);
      let b = this.angle + Math.atan((j - 390) / 440.0);
      p.line(
        Game.blue,
        j,
        246 - Math.abs(48 * Math.sin(7 * a) + 17 * Math.sin(21 * a)),
        j + 10,
        246 - Math.abs(48 * Math.sin(7 * b) + 17 * Math.sin(21 * b)),
      );
    }
    p.line(Game.mint, 0, 250, 800, 250);
    for (let u = -7; u <= 7; u++)
      for (let v = -7; v <= 7; v++) {
        let dx = u * 80 - (this.x % 80);
        let dy = v * 80 - (this.y % 80);
        let d = dx * Math.cos(this.angle) + dy * Math.sin(this.angle);
        if (d > 24)
          p.circle(
            Game.grid,
            400 +
              (440 * (dy * Math.cos(this.angle) - dx * Math.sin(this.angle))) /
                d,
            250 + 5500 / d,
            2,
            true,
          );
      }
    p.circle(Game.mint, 400, 81, 59, false);
    p.path(Game.grid, 360, 38, 400, 81, 440, 38);
    if (this.tank != null) {
      this.project(p, this.tank);
      let r = Math.min(55, this.tank.distance(this.x, this.y) / 12);
      p.circle(
        Game.pink,
        400 + r * Math.sin(this.bearing(this.tank)),
        81 - r * Math.cos(this.bearing(this.tank)),
        4,
        true,
      );
    }
    for (let b of this.shells) this.project(p, b);
    p.path(this.player(), 375, 258, 375, 242, 390, 242);
    p.path(this.player(), 425, 258, 425, 242, 410, 242);
    p.circle(Game.white, 400, 250, 2, true);
  }
}

class Centipede extends Game {
  constructor() {
    super();
  }
  mushrooms = array(32, 20);
  bugs = new ArrayList();
  shots = new ArrayList();
  x = 400;
  y = 475;
  update(i) {
    if (this.bugs.isEmpty()) {
      if (this.tick > 1) this.wave++;
      for (let n = 0; n < (this.wave == 1 ? 48 : 8); n++)
        this.mushrooms[this.rng.nextInt(32)][2 + this.rng.nextInt(13)] = 3;
      for (let n = 0; n < Math.min(10 + this.wave, 22); n++)
        this.bugs.add(new Body(22 - n, 0, 1, 1, 0));
    }
    if (i.moved) {
      this.x = Game.limit(i.x, 12, 788);
      this.y = Game.limit(i.y, 395, 485);
    }
    this.x = Game.limit(this.x + i.turn() * 6, 12, 788);
    this.y = Game.limit(
      this.y + (i.down(40) ? 5 : 0) - (i.down(38) ? 5 : 0),
      395,
      485,
    );
    if (this.shoot(i.fire(), 9))
      this.shots.add(new Body(this.x, this.y, 0, -11, 0));
    for (let b of this.bugs) {
      if (this.tick % Math.max(3, 9 - this.wave) == 0) {
        let next = Math.trunc(b.x + b.dx);
        if (
          next < 0 ||
          next >= 32 ||
          this.mushrooms[next][Math.trunc(b.y)] > 0
        ) {
          b.dx = -b.dx;
          if (b.y >= 19) b.dy = -1;
          if (b.y <= 15) b.dy = 1;
          b.y += b.dy;
        } else b.x = next;
      }
      if (Math.hypot(25 * b.x + 12 - this.x, 25 * b.y + 12 - this.y) < 22)
        this.damage();
    }
    for (let s of new ArrayList(this.shots)) {
      s.move();
      if (s.y < 0) {
        this.shots.remove(s);
        continue;
      }
      let col = Math.trunc(Math.trunc(s.x) / 25);
      let row = Math.trunc(Math.trunc(s.y) / 25);
      for (let b of this.bugs)
        if (b.x == col && b.y == row) {
          this.award(b == this.bugs.get(0) ? 100 : 10);
          this.bugs.remove(b);
          this.shots.remove(s);
          this.mushrooms[col][row] = 3;
          break;
        }
      if (this.shots.contains(s) && this.mushrooms[col][row] > 0) {
        this.shots.remove(s);
        if (--this.mushrooms[col][row] == 0) this.score++;
      }
    }
  }
  draw(p) {
    for (let a = 0; a < 32; a++)
      for (let b = 0; b < 20; b++) {
        let hp = this.mushrooms[a][b];
        if (hp == 0) continue;
        let cx = 25 * a + 12;
        let cy = 25 * b + 12;
        p.box(Game.white, cx - 3, cy, 6, 9);
        p.circle(hp == 3 ? Game.pink : Game.gold, cx, cy - 2, hp + 5, true);
        p.circle(Game.white, cx - 2, cy - 5, 2, true);
      }
    for (let b of this.bugs) {
      let cx = 25 * b.x + 12;
      let cy = 25 * b.y + 12;
      p.circle(b == this.bugs.get(0) ? Game.gold : Game.mint, cx, cy, 11, true);
      p.circle(Game.ink, cx + 4 * b.dx, cy - 3, 3, true);
    }
    for (let s of this.shots) p.line(Game.gold, s.x, s.y, s.x, s.y + 12);
    p.ship(this.player(), this.x, this.y, -Math.PI / 2);
  }
}

class MissileCommand extends Game {
  cities = [130, 213, 296, 504, 587, 670];
  ammo = [10, 10, 10];
  lost = array(6);
  remaining = 12;
  raids = new ArrayList();
  interceptors = new ArrayList();
  blasts = new ArrayList();
  keyboard = false;
  aimX = 400;
  aimY = 260;
  constructor() {
    super();
    this.lives = 6;
  }
  base(j) {
    return 44 + 356 * j;
  }
  update(i) {
    if (i.moved) this.keyboard = false;
    if (i.turn() != 0 || i.down(38) || i.down(40)) this.keyboard = true;
    if (this.keyboard) {
      this.aimX = Game.limit(this.aimX + 5 * i.turn(), 2, 798);
      this.aimY = Game.limit(
        this.aimY + (i.down(40) ? 5 : 0) - (i.down(38) ? 5 : 0),
        10,
        448,
      );
    } else {
      this.aimX = Game.limit(i.x, 2, 798);
      this.aimY = Game.limit(i.y, 10, 448);
    }
    if (
      this.remaining > 0 &&
      this.tick % Math.max(20, 64 - this.wave * 3) == 1
    ) {
      let target = 0;
      do {
        target = this.rng.nextInt(6);
      } while (this.lost[target]);
      let x = this.rng.nextInt(800);
      let time =
        (280 + this.rng.nextInt(130)) / (1 + 0.09 * Math.min(this.wave, 15));
      this.raids.add(
        new Body(x, 0, (this.cities[target] - x) / time, 470 / time, target),
      );
      this.remaining--;
    }
    let chosen = i.down(65) ? 0 : i.down(83) ? 1 : i.down(68) ? 2 : -1;
    if (chosen < 0 && i.fire())
      for (let j = 0; j < 3; j++)
        if (
          this.ammo[j] > 0 &&
          (chosen < 0 ||
            Math.abs(this.base(j) - this.aimX) <
              Math.abs(this.base(chosen) - this.aimX))
        )
          chosen = j;
    if (chosen >= 0 && this.shoot(this.ammo[chosen] > 0, 9)) {
      this.ammo[chosen]--;
      let dx = this.aimX - this.base(chosen);
      let dy = this.aimY - 458;
      let time = Math.max(
        1,
        Math.trunc(Math.hypot(dx, dy) / (chosen == 1 ? 13 : 9)),
      );
      this.interceptors.add(
        new Body(this.base(chosen), 458, dx / time, dy / time, time),
      );
    }
    for (let b of new ArrayList(this.interceptors)) {
      b.move();
      if (b.age >= b.size) {
        this.blasts.add(new Body(b.x, b.y, 0, 0, 0));
        this.interceptors.remove(b);
      }
    }
    for (let b of this.blasts) b.size = 65 - Math.abs(65 - ++b.age);
    this.blasts.removeIf((b) => b.size <= 0);
    for (let r of new ArrayList(this.raids)) {
      r.move();
      if (this.blasts.some((b) => b.distance(r.x, r.y) <= b.size)) {
        this.award(25 * this.wave);
        this.raids.remove(r);
        this.blasts.add(new Body(r.x, r.y, 0, 0, 1));
      } else if (r.y >= 470) {
        this.raids.remove(r);
        if (!this.lost[r.size]) {
          this.lost[r.size] = true;
          this.lives--;
          this.impact = true;
        }
      }
    }
    if (this.lives > 0 && this.remaining == 0 && this.raids.isEmpty()) {
      this.score +=
        this.wave *
        (100 * this.lives + 5 * this.ammo.reduce((a, b) => a + b, 0));
      this.wave++;
      this.remaining = Math.min(12 + this.wave * 2, 38);
      this.ammo.fill(10);
      this.interceptors.clear();
      this.blasts.clear();
    }
  }
  draw(p) {
    p.box(Game.grid, 0, 470, 800, 30);
    for (let j = 0; j < 6; j++)
      if (!this.lost[j])
        for (let k = -2; k <= 2; k++) {
          let h = 10 + (((j + 6 + k) * 17) % 21);
          p.box(Game.blue, this.cities[j] + k * 10 - 4, 470 - h, 8, h);
        }
    for (let j = 0; j < 3; j++) {
      let x = this.base(j);
      p.path(Game.mint, x - 32, 470, x, 450, x + 32, 470);
      p.text(Game.white, 16, x - 20, 492, "ASD".charAt(j) + " " + this.ammo[j]);
    }
    for (let group of [this.raids, this.interceptors])
      for (let r of group) {
        p.line(
          group == this.raids ? Game.pink : Game.mint,
          r.x - r.dx * r.age,
          r.y - r.dy * r.age,
          r.x,
          r.y,
        );
        p.circle(Game.white, r.x, r.y, 3, true);
      }
    for (let b of this.blasts) {
      p.circle(Game.gold, b.x, b.y, b.size, false);
      p.circle(Game.pink, b.x, b.y, b.size * 0.8, false);
    }
    p.line(Game.white, this.aimX - 9, this.aimY, this.aimX + 9, this.aimY);
    p.line(Game.white, this.aimX, this.aimY - 9, this.aimX, this.aimY + 9);
  }
}

class Tempest extends Game {
  constructor() {
    super();
  }
  lane = 0;
  remaining = 16;
  zap = true;
  enemies = new ArrayList();
  shots = new ArrayList();
  angle(lane) {
    return (lane * 3.141592653589793) / 8;
  }
  x(lane, r) {
    return 400 + r * Math.cos(this.angle(lane));
  }
  y(lane, r) {
    return 250 + r * Math.sin(this.angle(lane));
  }
  update(i) {
    if (i.moved)
      this.lane =
        (Math.trunc(
          Math.round(
            (Math.atan2(i.y - 250, i.x - 400) * 8) / 3.141592653589793,
          ),
        ) +
          16) %
        16;
    if (this.tick % 5 == 0) this.lane = (this.lane + i.turn() + 16) % 16;
    if (
      this.remaining > 0 &&
      this.tick % Math.max(16, 44 - this.wave * 2) == 1
    ) {
      this.enemies.add(
        new Body(
          this.rng.nextInt(16),
          32,
          0,
          0.72 + Math.min(this.wave, 14) * 0.1,
          0,
        ),
      );
      this.remaining--;
    }
    if (this.shoot(i.mouse || i.down(-1) || i.down(90), 8))
      this.shots.add(new Body(this.lane, 220, 0, -8, 0));
    if (this.zap && i.pressed.contains(32) && !this.enemies.isEmpty()) {
      this.zap = false;
      this.award(this.enemies.size() * 100);
      this.enemies.clear();
    }
    for (let s of this.shots) s.move();
    this.shots.removeIf((s) => s.y < 22);
    for (let e of new ArrayList(this.enemies)) {
      e.move();
      if (e.y >= 218) {
        e.y = 218;
        if (e.x != this.lane && e.age % 22 == 0)
          e.x = (e.x + ((this.lane - e.x + 16) % 16 < 8 ? 1 : 15)) % 16;
      }
      for (let s of this.shots)
        if (s.x == e.x && Math.abs(e.y - s.y) < 13) {
          this.shots.remove(s);
          this.enemies.remove(e);
          this.award(150);
          break;
        }
      if (this.enemies.contains(e) && e.y >= 218 && e.x == this.lane) {
        this.damage();
        this.enemies.remove(e);
      }
    }
    if (this.remaining == 0 && this.enemies.isEmpty()) {
      this.wave++;
      this.remaining = 16 + Math.min(this.wave, 15) * 2;
      this.zap = true;
    }
  }
  draw(p) {
    for (let j = 0; j < 16; j++) {
      let a = j - 0.5;
      p.line(
        Game.blue,
        this.x(a, 32),
        this.y(a, 32),
        this.x(a, 222),
        this.y(a, 222),
      );
      for (let r of [32, 82, 145, 222])
        p.line(
          r == 222 ? Game.blue : Game.grid,
          this.x(a, r),
          this.y(a, r),
          this.x(a + 1, r),
          this.y(a + 1, r),
        );
    }
    for (let e of this.enemies) {
      let a = e.x;
      let r = e.y;
      p.path(
        Game.pink,
        this.x(a - 0.35, r - 8),
        this.y(a - 0.35, r - 8),
        this.x(a + 0.35, r + 8),
        this.y(a + 0.35, r + 8),
        this.x(a + 0.35, r - 8),
        this.y(a + 0.35, r - 8),
        this.x(a - 0.35, r + 8),
        this.y(a - 0.35, r + 8),
        this.x(a - 0.35, r - 8),
        this.y(a - 0.35, r - 8),
      );
    }
    for (let s of this.shots)
      p.circle(Game.white, this.x(s.x, s.y), this.y(s.x, s.y), 3, true);
    p.ship(
      this.player(),
      this.x(this.lane, 222),
      this.y(this.lane, 222),
      this.angle(this.lane) + 3.141592653589793,
    );
    p.text(
      this.zap ? Game.gold : Game.blue,
      16,
      28,
      45,
      this.zap ? "ZAP READY" : "ZAP SPENT",
    );
  }
}
