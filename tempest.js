// Default rail records from the supplied Microsoft executable, Real48 coordinates.
// Geometry and palette order come from that program. Combat is a teaching model.
const tubeColors = [
  "#567dff",
  "#ff5664",
  "#ffdf55",
  "#45e6ed",
  null,
  "#42ec84",
];
const tubeIndex = (level, score) =>
  level === 99 ? score % 16 : (level - 1) % 16;
const palette = (level) => Math.floor(((level - 1) % 96) / 16);
class Tube {
  constructor(level, score) {
    this.shape = shapes[tubeIndex(level, score)];
    this.color = tubeColors[palette(level)];
    this.n = this.shape.closed ? 16 : 15;
    this.cy = 500 * this.shape.meta[1];
    this.scale = Math.min(
      ...this.shape.points.flatMap(([x, y]) => [
        350 / Math.abs(x),
        (y < 0 ? this.cy - 47 : 477 - this.cy) / Math.abs(y),
      ]),
    );
  }
  lane(n) {
    return this.shape.closed ? (n + 16) % 16 : Game.limit(n, 0, 14);
  }
  direction(a, b) {
    let diff = b - a;
    if (this.shape.closed && Math.abs(diff) > 8) diff -= Math.sign(diff) * 16;
    return Math.sign(diff);
  }
  // Interpolate across a lane and project toward the off-center vanishing point.
  at(lane, r) {
    let j = Math.floor(lane),
      f = lane - j;
    let a = this.shape.points[j % 16],
      b = this.shape.points[(j + 1) % 16];
    return [
      400 + (a[0] + f * (b[0] - a[0])) * this.scale * r,
      this.cy + (a[1] + f * (b[1] - a[1])) * this.scale * r,
    ];
  }
  draw(p, near, far, lane) {
    for (let j = 0; j < 16; j++) {
      const c = j === lane || j === (lane + 1) % 16 ? Game.gold : this.color;
      if (c) p.line(c, ...this.at(j, near), ...this.at(j, far));
      if (j < this.n && this.color)
        for (const r of [near, far])
          p.line(this.color, ...this.at(j, r), ...this.at(j + 1, r));
    }
  }
  blaster(p, lane, r, c) {
    let a = this.at(lane, r),
      b = this.at(lane + 1, r),
      m = this.at(lane + 0.5, r);
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      s = (16 * r) / (Math.hypot(dx, dy) || 1);
    if (dy * (m[0] - 400) - dx * (m[1] - this.cy) < 0) s = -s;
    p.path(
      c,
      ...a,
      m[0] + dy * s,
      m[1] - dx * s,
      ...b,
      m[0] + dy * s * 0.42,
      m[1] - dx * s * 0.42,
      ...a,
    );
  }
}
class Tempest extends Game {
  lane = 0;
  tube = new Tube(1, 0);
  remaining = 16;
  zap = true;
  enemies = [];
  shots = [];
  spikes = Array(16).fill(0);
  incoming = [];
  flight = 0;
  landings = 0;
  queued = [];
  serial = 0;
  prepare() {
    this.queued = Array.from({ length: this.remaining }, () =>
      this.rng.nextInt(this.tube.n),
    );
  }
  start(level) {
    this.wave = level;
    this.tube = new Tube(level, this.score);
    this.lane = this.tube.lane(this.lane);
    this.remaining = level === 1 ? 16 : 16 + Math.min(level, 15) * 2;
    this.serial = 0;
    this.spikes.fill(0);
    this.incoming = [];
    this.shots = [];
    this.zap = true;
    this.prepare();
  }
  steer(i) {
    const oldLane = this.lane;
    if (i.moved) {
      let best = Infinity;
      for (let j = 0; j < this.tube.n; j++) {
        const [x, y] = this.tube.at(j + 0.5, 1);
        const distance = Math.hypot(i.x - x, i.y - y);
        if (distance < best) {
          best = distance;
          this.lane = j;
        }
      }
    }
    if (this.tick % 5 === 0) this.lane = this.tube.lane(this.lane + i.turn());
    if (oldLane != this.lane) this.cues.add("TM1");
  }
  spawn(lane, r, kind) {
    const e = new Body(
      lane,
      r,
      0,
      0.75 * (0.72 + Math.min(this.wave, 14) * 0.1),
      0,
    );
    e.kind = kind;
    this.enemies.push(e);
  }
  update(i) {
    if (this.flight) {
      if (this.flight <= 110) {
        this.steer(i);
        if (this.shoot(i.mouse || i.down(90) || i.down(-1), 8))
          this.spikes[this.lane] = Math.max(0, this.spikes[this.lane] - 32);
        if (this.spikes[this.lane] > 222 - (190 * this.flight) / 110) {
          this.damage();
          this.spikes[this.lane] = 0;
        }
      }
      if (++this.flight > 264) {
        this.flight = 0;
        this.landings++;
        this.start(Math.min(99, this.wave + 1));
      }
      return;
    }
    this.steer(i);
    if (!this.queued.length && this.remaining) this.prepare();
    if (
      this.remaining > 0 &&
      this.tick % Math.max(16, 44 - this.wave * 2) === 1
    ) {
      this.cues.add("TM2");
      const k = ++this.serial;
      const kind =
        this.wave >= 17 && k % 11 === 0
          ? "pulsar"
          : this.wave >= 11 && k % 9 === 0
            ? "fuseball"
            : this.wave >= 4 && k % 5 === 0
              ? "spiker"
              : this.wave >= 3 && k % 4 === 0
                ? "tanker"
                : "flipper";
      this.spawn(this.queued.shift(), 32, kind);
      this.remaining--;
    }
    if (this.shoot(i.mouse || i.down(-1) || i.down(90), 8))
      this.shots.push(new Body(this.lane, 220, 0, -8, 0));
    if (this.zap && i.pressed.has(32) && this.enemies.length) {
      this.cues.add("TM5");
      this.zap = false;
      this.award(this.enemies.length * 100);
      this.enemies = [];
    }
    for (const shot of this.shots) shot.move();
    for (const e of [...this.enemies]) {
      e.move();
      if (e.kind === "spiker" && e.y < 168) this.spikes[e.x] = e.y;
      if (e.age % 121 === 0 && e.y < 175 && e.kind !== "fuseball")
        this.incoming.push(new Body(e.x, e.y, 0, 1.85, 0));
      if (e.kind === "pulsar" && e.age % 100 === 0 && e.x === this.lane)
        this.damage();
      if (e.y >= 218) {
        e.y = 218;
        if (e.age % 22 === 0)
          e.x = this.tube.lane(e.x + this.tube.direction(e.x, this.lane));
      } else if (e.kind === "fuseball" && e.age % 40 === 0)
        e.x = this.tube.lane(e.x + this.tube.direction(e.x, this.lane));
      const shot = this.shots.find(
        (s) => s.x === e.x && Math.abs(e.y - s.y) < 13,
      );
      if (shot || (e.y >= 218 && (e.x === this.lane || e.kind === "tanker"))) {
        if (shot) {
          this.shots.splice(this.shots.indexOf(shot), 1);
          this.cues.add("TM5");
          this.award(
            {
              flipper: 150,
              tanker: 100,
              spiker: 50,
              fuseball: 250,
              pulsar: 200,
            }[e.kind],
          );
        } else if (e.kind !== "tanker") this.damage();
        this.enemies.splice(this.enemies.indexOf(e), 1);
        if (e.kind === "tanker")
          for (const d of [-1, 1])
            this.spawn(this.tube.lane(e.x + d), e.y, "flipper");
      }
    }
    this.shots = this.shots.filter((s) => {
      if (s.y <= this.spikes[s.x]) {
        this.spikes[s.x] = Math.max(0, this.spikes[s.x] - 28);
        this.score += 2;
        return false;
      }
      return s.y >= 22;
    });
    this.incoming = this.incoming.filter((s) => {
      s.move();
      if (s.y < 218) return true;
      if (s.x === this.lane) this.damage();
      return false;
    });
    if (!this.remaining && !this.enemies.length) {
      this.flight = 1;
      this.next = new Tube(Math.min(99, this.wave + 1), this.score);
      this.shots = [];
      this.incoming = [];
    }
  }
  drawFlight(p) {
    const t = this.flight,
      old = this.tube,
      next = this.next;
    if (t <= 110) {
      const progress = t / 110,
        scale = 1 / (1 - 0.91 * progress * progress);
      old.draw(p, scale, 0.15 * scale, this.lane);
      this.drawSpikes(p, scale);
      old.blaster(p, this.lane, 1, Game.gold);
      if (this.spikes.some((r) => r > 32))
        p.text(Game.white, 22, 318, 210, "AVOID SPIKES");
    }
    if (t > 75 && t < 210) {
      const f = Game.limit((t - 105) / 60, 0, 1),
        cy = old.cy + (next.cy - old.cy) * f;
      for (let j = 0; j < 90; j++) {
        const a = j * 2.39996,
          r = 5 + 540 * ((j * 0.618 + (t - 75) / 105) % 1) ** 3;
        if (t < 110 && r > 45) continue;
        p.line(
          [Game.blue, Game.gold, Game.mint, Game.pink][j % 4],
          400 + r * Math.cos(a),
          cy + r * Math.sin(a),
          400 + 1.025 * r * Math.cos(a),
          cy + 1.025 * r * Math.sin(a),
        );
      }
    }
    if (t >= 146) {
      const u = (t - 146) / 118,
        scale = 0.025 + 0.975 * u ** 2;
      const lane = next.lane(this.lane);
      next.draw(p, scale, 0.15 * scale, lane);
      next.blaster(p, lane, scale, Game.gold);
    }
    if (t > 110) {
      p.text(Game.blue, 17, 355, 28, "LEVEL " + Math.min(99, this.wave + 1));
      p.text(Game.gold, 16, 287, 487, "SUPERZAPPER RECHARGE");
    }
  }
  drawSpikes(p, scale) {
    this.spikes.forEach((r, j) => {
      if (r > 32)
        p.line(
          Game.mint,
          ...this.tube.at(j + 0.5, 0.15 * scale),
          ...this.tube.at(j + 0.5, (r / 222) * scale),
        );
    });
  }
  draw(p) {
    if (this.flight) {
      this.drawFlight(p);
      return;
    }
    const tube = this.tube;
    tube.draw(p, 1, 0.15, this.lane);
    this.drawSpikes(p, 1);
    const counts = Array(16).fill(0);
    for (const lane of this.queued) {
      const n = counts[lane]++;
      p.circle(
        Game.pink,
        ...tube.at(lane + 0.5, 0.13 - 0.017 * (n % 6)),
        1.45,
        true,
      );
    }
    for (const e of this.enemies) {
      const r = e.y / 222,
        lane = e.x;
      const at = (a, b) => tube.at(lane + a, r + b);
      if (e.kind === "flipper")
        p.path(
          Game.pink,
          ...at(0.06, -0.035),
          ...at(0.94, 0.035),
          ...at(0.94, -0.035),
          ...at(0.06, 0.035),
          ...at(0.06, -0.035),
        );
      else if (e.kind === "tanker")
        p.path(
          "#fd78f4",
          ...at(0.08, 0),
          ...at(0.5, -0.06),
          ...at(0.92, 0),
          ...at(0.5, 0.06),
          ...at(0.08, 0),
        );
      else if (e.kind === "spiker")
        p.path(
          Game.mint,
          ...at(0.1, -0.04),
          ...at(0.5, 0.055),
          ...at(0.9, -0.04),
          ...at(0.1, -0.04),
        );
      else if (e.kind === "fuseball")
        p.circle(Game.gold, ...at(0.5, 0), 7, true);
      else {
        p.path(
          Game.white,
          ...at(0.1, 0),
          ...at(0.4, 0.045),
          ...at(0.6, -0.045),
          ...at(0.9, 0),
        );
        if (e.age % 100 > 75)
          p.line(Game.pink, ...at(0.5, 0), ...tube.at(lane + 0.5, 1));
      }
    }
    for (const s of this.shots)
      p.circle(Game.gold, ...tube.at(s.x + 0.5, s.y / 222), 3, true);
    for (const s of this.incoming)
      p.circle(Game.pink, ...tube.at(s.x + 0.5, s.y / 222), 4, true);
    tube.blaster(
      p,
      this.lane,
      1,
      this.shield > 0 && this.tick % 16 < 8 ? Game.white : Game.gold,
    );
    p.text(
      this.zap ? Game.gold : Game.blue,
      16,
      24,
      30,
      this.zap ? "ZAP READY" : "ZAP SPENT",
    );
    p.text(Game.pink, 16, 624, 30, "INCOMING  " + this.remaining);
  }
}
