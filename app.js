const pages = [
  [
    "Asteroids",
    "Break every rock to advance. Large and medium rocks split in two. You coast after releasing thrust and wrap around the screen edges. A jump can land you in danger.",
    "Left / Right turn. Up thrusts. Space or left click fires. Shift jumps to a random spot.",
    "Large rocks score 20, medium 50, small 100. Rock collisions cost a life.",
  ],
  [
    "Battlezone",
    "Steer toward the red radar dot. Straight ahead is at the top. Lead the moving tank with the center sight. Move out of the path of incoming fire.",
    "Up / Down drive forward or reverse. Left / Right turn. Space or left click fires.",
    "Each tank scores 1,000. Four kills advance a wave. Enemy shots and collisions cost a life.",
  ],
  [
    "Centipede",
    "Clear every segment to advance. Bugs turn and descend at mushrooms and walls. Destroyed segments leave mushrooms. Dodge bugs in the lower band.",
    "Arrow keys or mouse move. Space or left click fires. Hold to keep firing.",
    "The gold segment scores 100, others 10. Clearing a mushroom takes three hits and scores 1. Contact costs a life.",
  ],
  [
    "Missile Command",
    "Defend six cities. Aim ahead of a descending trail so it enters an expanding blast. Explosions can chain. Each base has ten shots per wave. Losing all cities ends play.",
    "Arrows or mouse aim. Space or click fires the nearest stocked base. A, S and D fire the left, center and right bases. The center shot is faster.",
    "Each interception scores 25. At wave end, each surviving city adds 100 and unused shot adds 5. Multiply all awards by the wave number.",
  ],
  [
    "Tempest",
    "Dots mark incoming enemies. Shoot tankers and their flippers, dodge enemy shots and pulsing lanes, and fire to shorten green spikes. Steer clear of spikes during the descent. Open tubes stop at the ends. Level 99 repeats. G opens the map. Through level 99 stops after one clear of 99.",
    "Left / Right rotate. Point the mouse toward a lane. Hold Z or left click to fire. Space clears active enemies once per wave.",
    "Flippers score 150, tankers 100, spikers 50, fuseballs 250 and pulsars 200. Spike hits score 2. The zapper scores 100 per enemy. Contact at the rim costs a life.",
  ],
];
const common =
  "Auto Play (B) takes over the current run. Finish wave pauses at the next wave. Continuous keeps going. C switches duration. Take Control (B) returns to manual play. Assisted runs protect lives and add emergency city defense. Restart clears the assisted score label. 1-5 select games in menu order and reset the run. Enter, P, Esc or F3 starts, pauses or resumes. R or F2 restarts immediately. M toggles sound. F1 opens help. Enter closes help and leaves play paused. + / - or wheel zooms from 50% to 400%. 0 or Fit restores the full board. I J K L move the view up, left, down and right. Right-drag pans. Pinch with two fingers on the board. On touchscreens, use the buttons below it to move and fire. Three lives per run except in Missile Command. Blue flashes indicate temporary protection. After game over, press Enter to replay.";
const types = [Asteroids, Battlezone, Centipede, MissileCommand, Tempest];
const slugs = pages.map((p) => "teach-" + p[0].toLowerCase().replace(" ", "-"));
const $ = (s) => document.getElementById(s),
  canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d"),
  dialog = document.querySelector("dialog");
const online = location.pathname.endsWith("arcade-game.php");
$("back").hidden = !online;
let index,
  game,
  paused,
  sound = true,
  audio,
  point,
  drag;
const view = new View(),
  input = new Input(),
  touches = new Map();
class CanvasPen extends Pen {
  line(c, x, y, a, b) {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }
  circle(c, x, y, r, fill) {
    ctx.fillStyle = ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    fill ? ctx.fill() : ctx.stroke();
  }
  box(c, x, y, w, h) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  text(c, size, x, y, s) {
    ctx.fillStyle = c;
    ctx.font = "bold " + size + "px system-ui";
    ctx.fillText(s, x, y);
  }
}
const pen = new CanvasPen();
function set(id, s) {
  if ($(id).textContent !== s) $(id).textContent = s;
}
function stop() {
  paused = true;
  input.clear();
  drag = null;
  touches.clear();
}
let automatic = false,
  assisted = false,
  cleared = 0;
function reset(n) {
  $("map").hidden = $("all99").hidden = n !== 4;
  if (n !== 4 && $("scope").selectedIndex === 2) $("scope").selectedIndex = 0;
  automatic = assisted = false;
  cleared = 0;
  stop();
  index = n;
  point = null;
  input.x = 400;
  input.y = 250;
  game = new types[n]();
  game.step(input);
  view.fit();
  $("games").selectedIndex = n;
  set("name", pages[n][0]);
  set("hint", pages[n][2]);
  document.title = pages[n][0] + " · Teaching Edition | Still Matter Games";
  $("pad").replaceChildren();
  for (const [label, k] of [
    ["←", 37],
    ["↑", 38],
    ["↓", 40],
    ["→", 39],
    ["Fire", n === 4 ? 90 : 32],
    ...(n === 4
      ? [["Zap", 32]]
      : n === 0
        ? [["Jump", 16]]
        : n === 3
          ? [
              ["A", 65],
              ["S", 83],
              ["D", 68],
            ]
          : []),
  ]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      input.keys.add(k);
      input.pressed.add(k);
      e.preventDefault();
    };
    b.onlostpointercapture = () => input.keys.delete(k);
    $("pad").append(b);
  }
}
function choose(n) {
  if (online && n !== index) location.href = "arcade-game.php?game=" + slugs[n];
  else reset(n);
}
function unlock() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
function tone(hit) {
  if (!sound || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime,
    d = hit ? 0.2 : 0.09;
  o.type = hit ? "sawtooth" : "triangle";
  o.frequency.value = hit ? 165 : 720 + index * 65;
  o.frequency.exponentialRampToValueAtTime(hit ? 36 : 180, t + d);
  g.gain.value = 0.045;
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(audio.destination);
  o.start();
  o.stop(t + d);
}
function toggle() {
  cleared = 0;
  unlock();
  if (!game.lives) reset(index);
  if (paused) {
    input.clear();
    paused = false;
  } else stop();
}
function help() {
  stop();
  set("heading", pages[index][0] + " · How to play");
  $("rules").innerHTML = ["Objective", "Controls", "Scoring", "Shared controls"]
    .map(
      (h, j) =>
        "<p><b>" + h + "</b><br>" + (pages[index][j + 1] || common) + "</p>",
    )
    .join("");
  dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.onclose = () => canvas.focus({ preventScroll: true });
$("scope").onchange = () => canvas.focus();
function showMap() {
  if (index !== 4) return;
  stop();
  const atlas = $("atlas"),
    tiles = $("tiles");
  tiles.replaceChildren();
  for (let n = 1; n <= 99; n++) {
    const b = document.createElement("button"),
      tube = new Tube(n, 0);
    let paths = "";
    tube.color ??= "#7991ac";
    tube.draw(
      {
        line: (c, x, y, u, v) => {
          paths += "M" + x + " " + y + "L" + u + " " + v;
        },
      },
      1,
      0.15,
      -2,
    );
    b.innerHTML =
      '<svg viewBox="0 0 800 500" aria-hidden="true"><path stroke="' +
      tube.color +
      '" stroke-width="6" fill="none" d="' +
      paths +
      '"/></svg>' +
      n +
      (n === 99 ? " · Variable" : "");
    b.onclick = () => {
      atlas.close();
      reset(4);
      game = new Tempest();
      game.start(n);
      game.step(input);
      game.practice = true;
      canvas.focus();
    };
    tiles.append(b);
  }
  atlas.onclose = () => canvas.focus({ preventScroll: true });
  atlas.showModal();
  atlas.scrollTop = 0;
}
const actions = {
  map: showMap,
  auto: () => {
    if (!game.lives) return;
    automatic = !automatic;
    input.clear();
    cleared = 0;
    if (automatic) {
      assisted = true;
      paused = false;
      unlock();
    }
  },
  play: toggle,
  restart: () => {
    reset(index);
    toggle();
  },
  help,
  fit: () => view.fit(),
  minus: () => view.change(1 / 1.15, view.w / 2, view.h / 2),
  plus: () => view.change(1.15, view.w / 2, view.h / 2),
  audio: () => {
    sound = !sound;
    unlock();
    set("audio", sound ? "Sound on" : "Sound off");
  },
};
for (const id in actions)
  $(id).onclick = () => {
    canvas.focus({ preventScroll: true });
    actions[id]();
  };
pages.forEach((p, j) => $("games").add(new Option(j + 1 + " · " + p[0], j)));
$("games").onchange = (e) => {
  choose(+e.target.value);
  canvas.focus();
};
reset(
  Math.max(0, slugs.indexOf(new URLSearchParams(location.search).get("game"))),
);
const keys = {
  b: "auto",
  g: "map",
  Enter: "play",
  Escape: "play",
  p: "play",
  F3: "play",
  r: "restart",
  F2: "restart",
  F1: "help",
  m: "audio",
  0: "fit",
  "+": "plus",
  "=": "plus",
  "-": "minus",
};
addEventListener("keydown", (e) => {
  if (
    dialog.open ||
    $("atlas").open ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.closest?.("select,input,textarea,button,a,[role=dialog]")
  )
    return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === "c" && !e.repeat) {
    $("scope").selectedIndex =
      ($("scope").selectedIndex + 1) % (index === 4 ? 3 : 2);
    return;
  }
  if (Object.hasOwn(keys, key)) {
    e.preventDefault();
    if (!e.repeat) actions[keys[key]]();
    return;
  }
  if (/^[1-5]$/.test(key)) {
    if (!e.repeat) choose(+key - 1);
    return;
  }
  if (
    [16, 32, 37, 38, 39, 40, 65, 83, 68, 90, 73, 74, 75, 76].includes(e.keyCode)
  ) {
    e.preventDefault();
    input.keys.add(e.keyCode);
    if (!e.repeat) input.pressed.add(e.keyCode);
  }
});
addEventListener("keyup", (e) => input.keys.delete(e.keyCode));
addEventListener("blur", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
function pos(e) {
  let r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
function aim() {
  if (point) {
    input.x = Game.limit(view.worldX(point[0]), 0, 799);
    input.y = Game.limit(view.worldY(point[1]), 0, 499);
  }
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    point = pos(e);
    view.change(
      Math.exp(
        Game.limit(
          -e.deltaY * (e.ctrlKey ? 0.012 : e.deltaMode ? 0.035 : 0.0015),
          -0.5,
          0.5,
        ),
      ),
      ...point,
    );
  },
  { passive: false },
);
function pair() {
  let [a, b] = touches.values();
  return [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    Math.hypot(a[0] - b[0], a[1] - b[1]),
  ];
}
canvas.onpointerdown = (e) => {
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  let q = pos(e);
  if (e.pointerType === "touch") {
    touches.set(e.pointerId, q);
    if (touches.size > 1) {
      input.moved = false;
      return;
    }
  } else if (e.button !== 0) {
    drag = q;
    return;
  } else if (!paused) {
    input.mouse = true;
    input.pressed.add(-1);
  }
  point = q;
  input.moved = true;
};
canvas.onpointermove = (e) => {
  let q = pos(e);
  if (touches.has(e.pointerId)) {
    if (touches.size >= 2) {
      let [x, y, d] = pair();
      touches.set(e.pointerId, q);
      let [a, b, r] = pair();
      if (d > 1) view.change(r / d, x, y);
      view.pan(a - x, b - y);
      return;
    }
    touches.set(e.pointerId, q);
  }
  if (drag) {
    view.pan(q[0] - drag[0], q[1] - drag[1]);
    drag = q;
  } else input.moved = true;
  point = q;
};
canvas.onlostpointercapture = (e) => {
  touches.delete(e.pointerId);
  input.mouse = false;
  drag = null;
};
let last = performance.now(),
  elapsed = 0;
function frame(now) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = devicePixelRatio || 1;
  if (
    canvas.width !== Math.round(w * d) ||
    canvas.height !== Math.round(h * d)
  ) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  view.resize(w, h);
  elapsed += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (elapsed >= 1 / 60) {
    elapsed -= 1 / 60;
    view.pan(
      9 * (input.down(74) - input.down(76)),
      9 * (input.down(73) - input.down(75)),
    );
    aim();
    if (!paused && game.lives) {
      if (game.tick === 1) announce("start");
      const wave = game.wave,
        landings = game.landings;
      if (automatic) autoStep(game);
      else game.step(input);
      if (
        automatic &&
        (game.wave > wave || game.landings > landings) &&
        ($("scope").selectedIndex === 0 ||
          ($("scope").selectedIndex === 2 && wave === 99))
      ) {
        automatic = false;
        cleared = wave;
        stop();
      }
      if (!game.lives) announce("complete");
      if (game.impact || game.shot) tone(game.impact);
    }
    input.finish();
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(d, d);
  ctx.translate(w / 2, h / 2);
  ctx.scale(view.scale(), view.scale());
  ctx.translate(-view.cx, -view.cy);
  ctx.beginPath();
  ctx.rect(0, 0, 800, 500);
  ctx.clip();
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  pen.box(Game.ink, 0, 0, 800, 500);
  for (let n = 0; n < 90; n++)
    pen.circle(Game.grid, (n * 163) % 800, (n * n * 43) % 500, 1, true);
  if (
    index === 4 &&
    game.flight &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    game.tube.draw(pen, 1, 0.15, game.lane);
    game.drawSpikes(pen, 1);
    game.tube.blaster(pen, game.lane, 1, Game.gold);
    pen.text(
      Game.gold,
      18,
      280,
      30,
      game.flight <= 110 ? "DESCENDING · AVOID SPIKES" : "SUPERZAPPER RECHARGE",
    );
  } else game.draw(pen);
  ctx.restore();
  set("auto", automatic ? "Take Control" : "Auto Play");
  $("auto").disabled = !game.lives;
  $("auto").setAttribute("aria-pressed", String(automatic));
  set("fit", "Fit " + Math.round(view.zoom * 100) + "%");
  set(
    "score",
    (assisted ? "Assisted · " : game.practice ? "Practice · " : "") +
      "Score " +
      game.score +
      (index === 4 ? " · Level " : " · Wave ") +
      game.wave +
      " · " +
      (index === 3 ? "Cities " : "Lives ") +
      game.lives,
  );
  $("cover").hidden = !paused && !!game.lives;
  set("play", !game.lives ? "Replay" : paused ? "Play" : "Pause");
  set(
    "mode",
    !game.lives
      ? "GAME OVER"
      : game.tick === 1
        ? "CABINET 0" + (index + 1)
        : cleared
          ? (index === 4 ? "LEVEL " : "WAVE ") + cleared + " CLEARED"
          : "PAUSED",
  );
  set("call", "Enter or " + $("play").textContent + " · F1 for instructions");
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function announce(phase) {
  document.dispatchEvent(new CustomEvent("arcade:game", { detail: { phase } }));
}
