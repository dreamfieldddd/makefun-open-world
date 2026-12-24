// Saltglass Atlas — game loop: movement with weight, horse & boat travel,
// sword, quest progression, synthesized sound, and screenshot scenes.
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function freshState() {
  return {
    player: { x: 1470, y: 2055, vx: 0, vy: 0, face: 1, hp: 5, stamina: 1, swing: 0, hurtCd: 0 },
    horse: { x: 1415, y: 2095, face: 1 },
    boat: { x: 3012, y: 2398 },
    mounted: null, // null | "horse" | "boat"
    questIndex: 0, lit: new Set(), shards: 0, finished: false,
    creatures: spawnCreatures(),
    npcs: NPCS.map((n) => ({ ...n, phase: Math.random() * 6 })),
    mapOpen: false, paused: false, toast: null, waypoint: null,
    titleUntil: 9, dayPhase: 0.34, startedAt: performance.now() / 1000,
    particles: [], muted: false,
  };
}
let state = freshState();
const keys = {};
let mouse = { x: VIEW.w / 2, y: VIEW.h / 2 };

// --- Tiny synthesized sound: chimes, hooves, sword, beacon flare. ----------
let audioCtx = null;
function beep(freq, dur, type, gain, slideTo) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || "sine"; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is a garnish, never a gate */ }
}
const soundBeacon = () => { beep(523, 0.5, "sine", 0.09); setTimeout(() => beep(784, 0.7, "sine", 0.09), 130); setTimeout(() => beep(1046, 0.9, "triangle", 0.07), 280); };
const soundQuest = () => { beep(659, 0.35, "triangle", 0.08); setTimeout(() => beep(988, 0.5, "triangle", 0.08), 140); };

function toast(title, body, seconds, t) {
  state.toast = { title, body, until: t + (seconds || 6) };
}
function burst(x, y, color, n) {
  for (let i = 0; i < (n || 22); i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 170;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, life: 1, color });
  }
}

function completeQuest(t) {
  const quest = QUESTS[state.questIndex];
  state.questIndex++;
  if (state.questIndex >= QUESTS.length) {
    state.finished = true;
    toast("♨ THE NINTH BEACON BURNS", "Every district can see the road home. Free-roam Saltglass Isle, or press R to walk it again.", 12, t);
    soundBeacon();
  } else {
    toast("◆ Quest complete — " + quest.title, "Next: " + QUESTS[state.questIndex].title + ". " + QUESTS[state.questIndex].text, 7, t);
    soundQuest();
  }
}

function lightBeacon(beacon, t) {
  if (state.lit.has(beacon.id)) { toast(beacon.name, "Already burning bright over " + beacon.place + ".", 3.5, t); return; }
  state.lit.add(beacon.id);
  burst(beacon.x, beacon.y - 80, "#ffd166", 36);
  soundBeacon();
  if (QUEST_BEACON[state.questIndex] === beacon.id) completeQuest(t);
  else toast("♨ " + beacon.name + " lit (" + state.lit.size + "/9)",
    "The lantern road glows a little further. " + (QUESTS[state.questIndex] ? QUESTS[state.questIndex].text : ""), 6, t);
}

function interact(t) {
  const p = state.player;
  for (const b of BEACONS) if (dist(p, b) < 95) return lightBeacon(b, t);
  for (const n of state.npcs) {
    if (dist(p, n) < 92) {
      toast(n.name + " · " + n.role, "“" + n.line + "”", 8, t);
      beep(740, 0.18, "triangle", 0.05);
      if (state.questIndex === 0 && n.name === "Mara the Mapmaker") completeQuest(t);
      if (n.name === "Sister Alba") { p.hp = 5; }
      return;
    }
  }
  toast("The lantern road", "Nothing to do here but enjoy the view. Follow the dotted gold route, or press M for the atlas.", 4, t);
}

function toggleMount(t) {
  const p = state.player;
  if (state.mounted) {
    if (state.mounted === "horse") { state.horse.x = p.x - 46 * p.face; state.horse.y = p.y + 16; }
    if (state.mounted === "boat") { state.boat.x = p.x; state.boat.y = p.y; p.y += 54; }
    toast(state.mounted === "horse" ? "You slip down from Miso" : "You step ashore",
      "On foot you can talk, light beacons and swing your sword.", 3.5, t);
    state.mounted = null;
    return;
  }
  if (dist(p, state.horse) < 105) {
    state.mounted = "horse";
    toast("🐴 Riding Miso", "Twice as fast, lantern swinging. F to dismount near beacons and people.", 4.5, t);
    beep(392, 0.25, "triangle", 0.06, 523);
  } else if (dist(p, state.boat) < 130) {
    state.mounted = "boat"; p.x = state.boat.x; p.y = state.boat.y;
    toast("⛵ Sailing the skiff", "Cross Mirror Lake or hug the coast to Port Saffron. F to step ashore.", 4.5, t);
    beep(440, 0.3, "sine", 0.06, 659);
  } else {
    toast("No mount nearby", "Miso waits by Bramblewick; Captain Ilo's skiff is moored at Port Saffron dock.", 4, t);
  }
}

function swingSword(t) {
  const p = state.player;
  if (p.swing > 0 || state.mounted) return;
  p.swing = 1;
  beep(880, 0.16, "sawtooth", 0.025, 320);
  for (const c of state.creatures) {
    if (c.alive && dist(p, c) < 105) {
      c.hp--; c.hurt = 0.35;
      c.vx += (c.x - p.x) * 4.2; c.vy += (c.y - p.y) * 4.2;
      burst(c.x, c.y - 34, "#aef0dd", 12);
      if (c.hp <= 0) {
        c.alive = false;
        burst(c.x, c.y - 30, "#ffd166", 26);
        toast("The wilds relent", "A " + c.kind + " dissolves into lantern sparks. The road is safer — for now.", 4, t);
        beep(1046, 0.4, "triangle", 0.07);
        setTimeout(() => { c.alive = true; c.hp = c.kind === "wolf" ? 4 : 3; c.x = c.homeX; c.y = c.homeY; }, 45000);
      }
    }
  }
}

// --- Input -------------------------------------------------------------------
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) e.preventDefault();
  if (keys[k]) return;
  keys[k] = true;
  const t = performance.now() / 1000 - state.startedAt;
  if (k === "m" || k === "tab") state.mapOpen = !state.mapOpen;
  if (k === "escape") state.mapOpen = false;
  if (k === "p") state.paused = !state.paused;
  if (k === "n") { state.muted = !state.muted; toast(state.muted ? "Sound off" : "Sound on", "N toggles the island's little orchestra.", 2.5, t); }
  if (k === "r") { const keepTitle = state.titleUntil; state = freshState(); state.titleUntil = Math.min(keepTitle, t + 4); toast("A new morning on Saltglass Isle", QUESTS[0].text, 6, t); }
  if (state.paused || state.mapOpen) return;
  if (k === "e") interact(t);
  if (k === "f") toggleMount(t);
  if (k === " ") swingSword(t);
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * VIEW.w;
  mouse.y = (e.clientY - r.top) / r.height * VIEW.h;
});
canvas.addEventListener("click", () => {
  const t = performance.now() / 1000 - state.startedAt;
  if (state.mapOpen) {
    // click on the atlas sets a waypoint in world space
    const wx = (mouse.x - 92) / 820 * WORLD.w, wy = (mouse.y - 122) / 520 * WORLD.h;
    if (wx > 0 && wy > 0 && wx < WORLD.w && wy < WORLD.h) {
      state.waypoint = { x: wx, y: wy };
      toast("Waypoint pinned", "A white lantern marks it in the world. M to close the atlas and walk.", 4, t);
    }
    return;
  }
  const cam = camera();
  state.waypoint = { x: mouse.x + cam.x, y: mouse.y + cam.y };
  beep(988, 0.15, "sine", 0.04);
});

function camera() {
  const p = state.player;
  return {
    x: clamp(p.x - VIEW.w / 2 + p.vx * 0.22, 0, WORLD.w - VIEW.w),
    y: clamp(p.y - VIEW.h / 2 + p.vy * 0.22, 0, WORLD.h - VIEW.h),
  };
}

// --- Simulation ---------------------------------------------------------------
function update(dt, t) {
  const p = state.player;
  if (state.paused || state.mapOpen) return;
  state.dayPhase = (state.dayPhase + dt / 240) % 1; // a slow four-minute day
  let ax = 0, ay = 0;
  if (keys["a"] || keys["arrowleft"]) ax -= 1;
  if (keys["d"] || keys["arrowright"]) ax += 1;
  if (keys["w"] || keys["arrowup"]) ay -= 1;
  if (keys["s"] || keys["arrowdown"]) ay += 1;
  const biome = biomeAt(p.x, p.y);
  const onWater = biome === "lake" || biome === "sea";
  const sprinting = (keys["shift"]) && p.stamina > 0.02 && !state.mounted;
  let speed = state.mounted === "horse" ? 430 : state.mounted === "boat" ? 390
    : sprinting ? 335 : 225;
  if (!state.mounted && biome === "snow") speed *= 0.82;
  if (!state.mounted && biome === "dune") speed *= 0.88;
  if (!state.mounted && biome === "marsh") speed *= 0.78;
  if (sprinting && (ax || ay)) p.stamina = Math.max(0, p.stamina - dt * 0.32);
  else p.stamina = Math.min(1, p.stamina + dt * 0.22);
  const len = Math.hypot(ax, ay) || 1;
  const accel = state.mounted ? 3.2 : 7.5; // mounts carry momentum; feet stop crisply
  p.vx = lerp(p.vx, (ax / len) * speed * (ax || ay ? 1 : 0), Math.min(1, dt * accel));
  p.vy = lerp(p.vy, (ay / len) * speed * (ax || ay ? 1 : 0), Math.min(1, dt * accel));
  let nx = clamp(p.x + p.vx * dt, 50, WORLD.w - 50);
  let ny = clamp(p.y + p.vy * dt, 50, WORLD.h - 50);
  const nextBiome = biomeAt(nx, ny);
  // feet and hooves stay dry; the skiff stays wet — geography you can feel
  if (state.mounted === "boat") {
    if (nextBiome !== "lake" && nextBiome !== "sea") { nx = p.x; ny = p.y; }
  } else if (nextBiome === "lake" || nextBiome === "sea") {
    const onBridge = Math.hypot(nx - 1880, ny - 1260) < 215;
    if (!onBridge) { nx = p.x; ny = p.y; }
  }
  p.x = nx; p.y = ny;
  if (Math.abs(p.vx) > 18) p.face = p.vx > 0 ? 1 : -1;
  if (state.mounted === "horse") { state.horse.x = p.x; state.horse.y = p.y; state.horse.face = p.face; }
  if (state.mounted === "boat") { state.boat.x = p.x; state.boat.y = p.y; }
  // horse ambles after you when left behind, so F is never a treasure hunt
  if (!state.mounted && dist(p, state.horse) > 340) {
    const d = dist(p, state.horse);
    state.horse.x += (p.x - state.horse.x) / d * dt * 265;
    state.horse.y += (p.y - state.horse.y) / d * dt * 265;
    state.horse.face = p.x > state.horse.x ? 1 : -1;
  }
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 4.4);
  if (p.hurtCd > 0) p.hurtCd -= dt;
  // dust / wake / sparkle trail
  const moving = Math.hypot(p.vx, p.vy) > 60;
  if (moving && Math.random() < 0.55) {
    state.particles.push({
      x: p.x - p.vx * 0.08 + (Math.random() - 0.5) * 22,
      y: p.y + 6 + (Math.random() - 0.5) * 8,
      vx: -p.vx * 0.12, vy: -14 - Math.random() * 22, life: 0.65,
      color: state.mounted === "boat" ? "#dff4ff" : biome === "snow" ? "#ffffff" : "#e8d9ae",
    });
  }
  // NPCs stroll around their posts
  for (const n of state.npcs) {
    n.x = n.home[0] + Math.sin(t * 0.24 + n.phase) * 52;
    n.y = n.home[1] + Math.cos(t * 0.19 + n.phase) * 30;
  }
  // creatures: wander, notice, chase, nip — then think better of it
  for (const c of state.creatures) {
    if (!c.alive) continue;
    if (c.hurt > 0) c.hurt -= dt;
    const d = dist(p, c);
    let tx = c.homeX + Math.sin(t * 0.5 + c.phase) * 90;
    let ty = c.homeY + Math.cos(t * 0.42 + c.phase) * 70;
    let sp = 52;
    if (d < 300 && !state.mounted) { tx = p.x; ty = p.y; sp = c.kind === "wolf" ? 168 : 138; }
    if (d < 46 && p.hurtCd <= 0 && !state.mounted) {
      p.hp = Math.max(0, p.hp - 0.5); p.hurtCd = 1.1;
      burst(p.x, p.y - 40, "#ff8a8a", 10);
      beep(220, 0.25, "sawtooth", 0.05, 140);
      if (p.hp <= 0) {
        p.hp = 5; p.x = 1580; p.y = 1980;
        toast("Bramblewick inn", "You wake by the fire, atlas intact. Sister Alba sends soup and advice: swing earlier.", 7, t);
      } else toast("Ouch!", "A " + c.kind + " nips you. SPACE to swing, SHIFT to sprint away, or ride Miso past it.", 3.5, t);
    }
    const cd = Math.hypot(tx - c.x, ty - c.y) || 1;
    c.x += ((tx - c.x) / cd * sp + c.vx) * dt;
    c.y += ((ty - c.y) / cd * sp + c.vy) * dt;
    c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt);
  }
  // shards
  for (const s of SHARDS) {
    if (!s.taken && dist(p, s) < 44) {
      s.taken = true; state.shards++;
      burst(s.x, s.y - 26, "#ffe89a", 18);
      beep(1318, 0.35, "sine", 0.06);
      toast("✦ Star shard " + state.shards + "/24", "Off-road treasure. The atlas keeps a tally in the top-left.", 3.5, t);
    }
  }
  // particles
  state.particles = state.particles.filter((pt) => (pt.life -= dt * 1.15) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; }
}

// --- Drawing the frame ---------------------------------------------------------
function drawWorld(t) {
  const cam = camera();
  const p = state.player;
  drawTerrain(ctx, cam, t);
  drawRoads(ctx, cam, state.lit.size);
  // shards twinkle above the grass
  for (const s of SHARDS) {
    if (s.taken) continue;
    const x = s.x - cam.x, y = s.y - cam.y - 24 + Math.sin(t * 3 + s.phase) * 6;
    if (x < -40 || y < -40 || x > VIEW.w + 40 || y > VIEW.h + 40) continue;
    ctx.fillStyle = "rgba(255,232,154,.35)";
    ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.29); ctx.fill();
    text(ctx, "✦", x, y + 10, 30, "#ffe89a", "center");
  }
  drawRoute(ctx, state, cam, t);
  if (state.waypoint) {
    const x = state.waypoint.x - cam.x, y = state.waypoint.y - cam.y;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(x, y - 34 + Math.sin(t * 4) * 4); ctx.lineTo(x - 11, y - 12); ctx.lineTo(x + 11, y - 12); ctx.fill();
    text(ctx, "waypoint", x, y + 14, 13, "#ffffff", "center");
  }
  // y-sorted actors & scenery so the world has depth
  const drawables = [];
  for (const prop of PROPS) drawables.push({ y: prop.y, fn: () => drawProp(ctx, prop, cam, t) });
  for (const h of HOUSES) drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, cam, t) });
  for (const l of LANDMARKS) {
    if (["windmill", "lighthouse", "observatory", "ruins", "harbor", "village", "snowtown", "bazaar", "camp"].includes(l.kind)) {
      drawables.push({ y: l.y + 54, fn: () => drawLandmarkStructure(ctx, l, cam, t) });
    }
  }
  const quest = QUESTS[state.questIndex];
  for (const b of BEACONS) {
    const isTarget = quest && QUEST_BEACON[state.questIndex] === b.id && !state.finished;
    drawables.push({ y: b.y, fn: () => drawBeacon(ctx, b, state.lit.has(b.id), cam, t, isTarget) });
  }
  for (const n of state.npcs) {
    drawables.push({ y: n.y, fn: () => {
      drawPerson(ctx, n.x - cam.x, n.y - cam.y, n.color,
        { t: t + n.phase, moving: false, face: p.x > n.x ? 1 : -1, hat: n.color, sash: "#fff3d6" });
      if (dist(p, n) < 190) {
        panel(ctx, n.x - cam.x - 96, n.y - cam.y - 128, 192, 40, "rgba(18,38,48,.88)");
        text(ctx, n.name, n.x - cam.x, n.y - cam.y - 102, 14.5, "#ffe9b8", "center");
      }
    } });
  }
  for (const c of state.creatures) drawables.push({ y: c.y, fn: () => drawCreature(ctx, c, cam, t) });
  if (state.mounted !== "boat") {
    drawables.push({ y: state.boat.y, fn: () => drawBoat(ctx, state.boat.x - cam.x, state.boat.y - cam.y, 1.05, "#e4572e", t) });
  }
  const moving = Math.hypot(p.vx, p.vy) > 40;
  if (state.mounted === "horse") {
    drawables.push({ y: p.y + 4, fn: () => drawHorse(ctx, p.x - cam.x, p.y - cam.y, p.face, moving, t, true) });
  } else if (state.mounted === "boat") {
    drawables.push({ y: p.y + 4, fn: () => {
      drawBoat(ctx, p.x - cam.x, p.y - cam.y, 1.12, "#e4572e", t);
      drawPerson(ctx, p.x - cam.x, p.y - cam.y - 26, "#2a9d8f", { t, moving: false, face: p.face, hero: true });
    } });
  } else {
    drawables.push({ y: state.horse.y, fn: () => drawHorse(ctx, state.horse.x - cam.x, state.horse.y - cam.y, state.horse.face, dist(p, state.horse) > 340, t, false) });
    drawables.push({ y: p.y, fn: () => drawPerson(ctx, p.x - cam.x, p.y - cam.y, "#2a9d8f",
      { t, moving, face: p.face, hero: true, scale: 1.12, swing: p.swing }) });
    if (dist(p, state.horse) < 120) {
      panel(ctx, p.x - cam.x - 92, p.y - cam.y - 148, 184, 36, "rgba(90,52,16,.9)");
      text(ctx, "F — ride Miso 🐴", p.x - cam.x, p.y - cam.y - 124, 16, "#ffe9b8", "center");
    }
  }
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn());
  // particles above everything
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, 4, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // place-name banner when entering a district (also labels screenshots)
  let nearest = null, nd = 1e18;
  for (const l of LANDMARKS) { const d = dist(p, l); if (d < nd) { nd = d; nearest = l; } }
  if (nearest && nd < 560 && !state.mapOpen && !(state.toast && state.toast.until > t)) {
    panel(ctx, 18, VIEW.h - 128, 372, 58, "rgba(18,38,48,.82)");
    text(ctx, nearest.icon + "  " + nearest.name, 36, VIEW.h - 96, 20, "#ffe9b8");
    text(ctx, nearest.blurb, 36, VIEW.h - 76, 13.5, "#cfe6ef", "left", 600);
  }
  drawDayTint(ctx, state, t);
  drawMinimap(ctx, state, VIEW.w - 264, 52, 238, 172, t);
  drawHud(ctx, state, t);
  drawTitleBanner(ctx, state, t);
  if (state.mapOpen) drawAtlasMap(ctx, state, t);
}

// --- Screenshot / demo scenes (?scene=cover|map|harbor|summit) ----------------
// Real game states, staged the way a player would reach them: same renderer,
// same HUD, no compositing. Used for the entry screenshots.
function stageScene(name) {
  const t = 2;
  if (name === "cover") {
    state.questIndex = 2; state.lit = new Set(["b-village"]); state.shards = 3;
    state.player.x = 1385; state.player.y = 1655; state.player.vx = 190; state.player.face = 1;
    state.mounted = "horse"; state.horse.x = state.player.x; state.horse.y = state.player.y;
    state.dayPhase = 0.3; state.titleUntil = 999;
  } else if (name === "map") {
    state.questIndex = 5; state.lit = new Set(["b-village", "b-windmill", "b-pine", "b-snow"]); state.shards = 9;
    state.player.x = 1560; state.player.y = 1940; state.mapOpen = true; state.titleUntil = -1;
  } else if (name === "harbor") {
    state.questIndex = 8;
    state.lit = new Set(["b-village", "b-windmill", "b-pine", "b-snow", "b-observatory", "b-bazaar", "b-ruins"]);
    state.shards = 14;
    state.player.x = 2845; state.player.y = 2335; state.player.face = 1;
    state.horse.x = 2735; state.horse.y = 2380;
    state.dayPhase = 0.42; state.titleUntil = -1;
    toast("Captain Ilo · harbor master", "“Take my skiff when the lake is quicker than the road. F to board, mind the shallows.”", 999, 0);
  } else if (name === "summit") {
    state.questIndex = 9;
    state.lit = new Set(BEACONS.filter((b) => b.id !== "b-summit").map((b) => b.id));
    state.shards = 19;
    state.player.x = 1480; state.player.y = 395; state.player.face = 1; state.player.swing = 0.55; state.player.hp = 5;
    state.horse.x = 1370; state.horse.y = 460;
    state.creatures.forEach((c) => { c.x = c.homeX + 700; c.y = c.homeY + 500; });
    state.dayPhase = 0.74; state.titleUntil = -1;
    toast("◆ The Ninth Beacon", "Eight districts glow behind you. Press E and finish the road.", 999, 0);
  }
  return t;
}

const params = new URLSearchParams(location.search);
const scene = params.get("scene");
let sceneTime = null;
if (scene) sceneTime = stageScene(scene);
else toast("◆ The Mapmaker's Errand", QUESTS[0].text + "  (M opens the atlas.)", 9, 0);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = sceneTime !== null ? sceneTime + (now / 1000 % 3) * 0.35
    : now / 1000 - state.startedAt;
  update(dt, t);
  drawWorld(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing in the console; harmless in the browser.
window.SaltglassAtlas = { get state() { return state; }, QUESTS, LANDMARKS, BEACONS, WORLD };
