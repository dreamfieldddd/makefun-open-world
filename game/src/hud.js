// Saltglass Atlas — HUD, minimap, full atlas map and dialogue.
// The stills must prove map + route + task + landmarks without a caption,
// so these panels are part of the game, not decoration over it.
"use strict";

function drawRoute(ctx, state, cam, t) {
  const quest = QUESTS[state.questIndex];
  if (!quest || state.finished) return;
  const pts = routeWaypoints(state.player, quest.target);
  ctx.save();
  // dotted lantern route across the world itself
  ctx.fillStyle = "#ffe89a";
  for (let seg = 0; seg + 1 < pts.length; seg++) {
    const a = pts[seg], b = pts[seg + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.floor(len / 46);
    for (let i = 1; i < steps; i++) {
      const px = lerp(a.x, b.x, i / steps) - cam.x;
      const py = lerp(a.y, b.y, i / steps) - cam.y + Math.sin(t * 4 - i * 0.7) * 3;
      if (px < -20 || py < -20 || px > VIEW.w + 20 || py > VIEW.h + 20) continue;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 5 - i * 0.8);
      ctx.beginPath(); ctx.arc(px, py, 5.5, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(px, py, 12, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
  // edge arrow when the target is off-screen
  const tx = quest.target.x - cam.x, ty = quest.target.y - cam.y;
  if (tx < 40 || ty < 90 || tx > VIEW.w - 40 || ty > VIEW.h - 90) {
    const cx = clamp(tx, 64, VIEW.w - 64), cy = clamp(ty, 120, VIEW.h - 120);
    const ang = Math.atan2(ty - VIEW.h / 2, tx - VIEW.w / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -15); ctx.lineTo(-6, 0); ctx.lineTo(-12, 15); ctx.fill();
    ctx.restore();
    panel(ctx, cx - 86, cy + 22, 172, 34, "rgba(90,52,16,.9)");
    text(ctx, quest.place, cx, cy + 45, 15, "#ffe9b8", "center");
  }
}

function drawMinimap(ctx, state, x, y, w, h, t) {
  panel(ctx, x - 8, y - 30, w + 16, h + 42, "rgba(16,34,44,.90)");
  text(ctx, "✦ SALTGLASS ISLE MAP", x + 2, y - 10, 15, "#ffe9b8");
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  ctx.save();
  roundRect(ctx, x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = "#2e7fa8"; ctx.fillRect(x, y, w, h);
  const blob = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(sx(cx), sy(cy), (rx / WORLD.w) * w, (ry / WORLD.h) * h, 0, 0, 6.29); ctx.fill();
  };
  blob(1800, 1300, 1680, 1185, "#8fbf72");
  ctx.save(); ctx.beginPath();
  ctx.ellipse(sx(1800), sy(1300), (1680 / WORLD.w) * w, (1185 / WORLD.h) * h, 0, 0, 6.29); ctx.clip();
  blob(620, 1400, 620, 700, "#5d8a5e");
  blob(3020, 1050, 700, 760, "#ecd29a");
  blob(1800, 300, 1720, 300, "#eef4f8");
  blob(1880, 1260, 545, 348, "#4fa8c9");
  ctx.restore();
  ctx.strokeStyle = "#e6cf9e"; ctx.lineWidth = 3; ctx.lineJoin = "round";
  for (const line of [ROAD_POINTS, ...ROAD_SPURS]) {
    ctx.beginPath();
    line.forEach(([px, py], i) => i ? ctx.lineTo(sx(px), sy(py)) : ctx.moveTo(sx(px), sy(py)));
    ctx.stroke();
  }
  // quest route on the minimap too: player -> target, dashed gold
  const quest = QUESTS[state.questIndex];
  if (quest && !state.finished) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.lineTo(sx(quest.target.x), sy(quest.target.y)); ctx.stroke(); ctx.setLineDash([]);
    const pulse = 5 + Math.sin(t * 5) * 2;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(sx(quest.target.x), sy(quest.target.y), pulse + 3, 0, 6.29); ctx.fill();
    text(ctx, "◆", sx(quest.target.x), sy(quest.target.y) + 5, 15, "#7a4a12", "center");
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = "#fff7e8";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 3.2, 0, 6.29); ctx.fill();
  }
  BEACONS.forEach((b) => {
    ctx.fillStyle = state.lit.has(b.id) ? "#ffd166" : "rgba(255,255,255,.55)";
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), state.lit.has(b.id) ? 4.5 : 3, 0, 6.29); ctx.fill();
  });
  // player arrow
  ctx.save(); ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(Math.atan2(state.player.vy, state.player.vx) || -Math.PI / 2);
  ctx.fillStyle = "#ff5d5d"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-4, 0); ctx.lineTo(-7, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  text(ctx, "M — full atlas", x + w, y + h + 22, 13, "#cfe6ef", "right", 600);
}

function drawHud(ctx, state, t) {
  const p = state.player;
  // top-left: hero card
  panel(ctx, 18, 16, 362, 104);
  text(ctx, "SALTGLASS ATLAS", 36, 46, 24, "#ffe9b8");
  text(ctx, state.mounted === "horse" ? "Riding Miso the lantern horse"
    : state.mounted === "boat" ? "Sailing Captain Ilo's skiff"
    : "Wren, keeper of the lantern road", 36, 70, 14.5, "#cfe6ef", "left", 600);
  for (let i = 0; i < 5; i++) {
    text(ctx, i < Math.ceil(p.hp) ? "♥" : "♡", 36 + i * 26, 102, 24, i < Math.ceil(p.hp) ? "#ff6b7a" : "#7a8a94");
  }
  // stamina bar
  ctx.fillStyle = "rgba(255,255,255,.18)"; roundRect(ctx, 176, 86, 86, 12, 6); ctx.fill();
  ctx.fillStyle = "#7fd47f"; roundRect(ctx, 176, 86, 86 * clamp(p.stamina, 0, 1), 12, 6); ctx.fill();
  text(ctx, "✦ " + state.shards + "/24", 322, 100, 16, "#ffe89a", "right");
  // compass
  panel(ctx, VIEW.w / 2 - 150, 16, 300, 44, "rgba(16,34,44,.78)");
  const dirs = ["W", "NW", "N", "NE", "E", "SE", "S", "SW"];
  dirs.forEach((d, i) => {
    const xx = VIEW.w / 2 - 126 + i * 36;
    text(ctx, d, xx, 46, d.length === 1 ? 19 : 13, d === "N" ? "#ffd166" : "#cfe6ef", "center");
  });
  const quest = QUESTS[state.questIndex];
  if (quest && !state.finished) {
    const ang = Math.atan2(quest.target.x - p.x, -(quest.target.y - p.y));
    const cx = VIEW.w / 2 + Math.sin(ang) * 118;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.moveTo(cx, 24); ctx.lineTo(cx - 7, 38); ctx.lineTo(cx + 7, 38); ctx.fill();
  }
  // quest card, right side under the minimap
  if (state.finished) {
    panel(ctx, VIEW.w - 372, 268, 354, 150, "rgba(90,52,16,.94)");
    text(ctx, "♨ THE ROAD GLOWS AGAIN", VIEW.w - 348, 306, 21, "#ffe9b8");
    wrappedText(ctx, "All nine beacons lit. Saltglass Isle can find itself in the dark — thanks to you, Wren. Free-roam, hunt shards, or press R to walk it again.",
      VIEW.w - 348, 334, 306, 21, 15, "#fff3d6");
  } else if (quest) {
    panel(ctx, VIEW.w - 372, 268, 354, 168);
    text(ctx, "◆ QUEST " + (state.questIndex + 1) + "/" + QUESTS.length + " · " + quest.giver, VIEW.w - 348, 296, 13.5, "#ffd166");
    text(ctx, quest.title, VIEW.w - 348, 324, 21, "#ffffff");
    const endY = wrappedText(ctx, quest.text, VIEW.w - 348, 350, 306, 20, 15, "#e6f2f7");
    text(ctx, "➤ " + questDistanceText(p, quest), VIEW.w - 348, endY + 26, 15.5, "#ffe89a");
    text(ctx, "Beacons lit  " + state.lit.size + " / 9   " +
      BEACONS.map((b) => state.lit.has(b.id) ? "●" : "○").join(" "), VIEW.w - 348, endY + 50, 14.5, "#cfe6ef", "left", 600);
  }
  // bottom control bar — always visible, so a still explains how it plays
  panel(ctx, VIEW.w / 2 - 470, VIEW.h - 56, 940, 42, "rgba(16,34,44,.82)");
  text(ctx, "WASD move · SHIFT sprint · E talk / light beacon · F ride horse / sail · SPACE sword · M atlas map · Click set waypoint · P pause",
    VIEW.w / 2, VIEW.h - 29, 14.5, "#eaf4f8", "center", 600);
  // toast / dialogue
  if (state.toast && state.toast.until > t) {
    panel(ctx, VIEW.w / 2 - 360, VIEW.h - 168, 720, 92, "rgba(24,44,54,.94)");
    text(ctx, state.toast.title, VIEW.w / 2 - 332, VIEW.h - 136, 19, "#ffe9b8");
    wrappedText(ctx, state.toast.body, VIEW.w / 2 - 332, VIEW.h - 110, 664, 20, 15.5, "#ffffff");
  }
  if (state.paused) {
    ctx.fillStyle = "rgba(8,20,28,.55)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    panel(ctx, VIEW.w / 2 - 230, VIEW.h / 2 - 90, 460, 180);
    text(ctx, "Paused on the lantern road", VIEW.w / 2, VIEW.h / 2 - 34, 26, "#ffe9b8", "center");
    text(ctx, "P to resume · M for the atlas · R to restart", VIEW.w / 2, VIEW.h / 2 + 8, 16, "#e6f2f7", "center", 600);
    text(ctx, "Beacons " + state.lit.size + "/9 · Shards " + state.shards + "/24 · Quest " +
      Math.min(state.questIndex + 1, QUESTS.length) + "/" + QUESTS.length,
      VIEW.w / 2, VIEW.h / 2 + 44, 16, "#ffd166", "center");
  }
}

// Full atlas: parchment, named landmarks, road loop, quest route, legend.
function drawAtlasMap(ctx, state, t) {
  ctx.fillStyle = "rgba(8,20,28,.62)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 56, 34, VIEW.w - 112, VIEW.h - 68, "#f3e2ba");
  text(ctx, "✦  THE SALTGLASS ATLAS  ✦", VIEW.w / 2, 78, 30, "#5a3a16", "center");
  text(ctx, "Nine beacons · five biomes · one lantern road — dotted gold is your quest route",
    VIEW.w / 2, 104, 15.5, "#7a5a30", "center", 600);
  const x = 92, y = 122, w = 820, h = 520;
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  ctx.save(); roundRect(ctx, x, y, w, h, 16); ctx.clip();
  ctx.fillStyle = "#7fb8cc"; ctx.fillRect(x, y, w, h);
  const blob = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(sx(cx), sy(cy), (rx / WORLD.w) * w, (ry / WORLD.h) * h, 0, 0, 6.29); ctx.fill();
  };
  blob(1800, 1300, 1740, 1240, "#e8d29b");
  blob(1800, 1300, 1680, 1185, "#9cc97e");
  ctx.save(); ctx.beginPath();
  ctx.ellipse(sx(1800), sy(1300), (1680 / WORLD.w) * w, (1185 / WORLD.h) * h, 0, 0, 6.29); ctx.clip();
  blob(620, 1400, 620, 700, "#6f9a6a");
  blob(700, 2280, 620, 330, "#7fae8d");
  blob(3020, 1050, 700, 760, "#ecd29a");
  blob(1800, 290, 1720, 310, "#f4f8fb");
  blob(1880, 1260, 560, 360, "#5db3d6");
  ctx.restore();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 7; ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const line of [ROAD_POINTS, ...ROAD_SPURS]) {
    ctx.beginPath();
    line.forEach(([px, py], i) => i ? ctx.lineTo(sx(px), sy(py)) : ctx.moveTo(sx(px), sy(py)));
    ctx.stroke();
  }
  ctx.strokeStyle = "#b98a4e"; ctx.lineWidth = 2.5; ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ROAD_POINTS.forEach(([px, py], i) => i ? ctx.lineTo(sx(px), sy(py)) : ctx.moveTo(sx(px), sy(py)));
  ctx.stroke(); ctx.setLineDash([]);
  const quest = QUESTS[state.questIndex];
  if (quest && !state.finished) {
    ctx.strokeStyle = "#e08a00"; ctx.lineWidth = 4.5; ctx.setLineDash([3, 11]); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.quadraticCurveTo(sx((state.player.x + quest.target.x) / 2), sy(Math.min(state.player.y, quest.target.y) - 180),
      sx(quest.target.x), sy(quest.target.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  ctx.strokeStyle = "#a87f45"; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  // landmark labels — the map must be readable shrunk, so names are big
  for (const l of LANDMARKS) {
    const lx = sx(l.x), ly = sy(l.y);
    ctx.fillStyle = "#5a3a16"; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, 6.29); ctx.fill();
    text(ctx, l.icon, lx, ly - 12, 19, "#5a3a16", "center");
    const label = l.name.replace(" Village", "").replace(" Camp", "");
    ctx.font = "700 14.5px Verdana, sans-serif";
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(255,248,228,.88)";
    roundRect(ctx, lx - tw / 2 - 6, ly + 7, tw + 12, 21, 6); ctx.fill();
    text(ctx, label, lx, ly + 22, 14.5, "#4a2f12", "center");
  }
  BEACONS.forEach((b) => {
    ctx.fillStyle = state.lit.has(b.id) ? "#ff9d00" : "#ffffff";
    ctx.strokeStyle = "#7a4a12"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 7, 0, 6.29); ctx.fill(); ctx.stroke();
    text(ctx, "♨", sx(b.x), sy(b.y) + 5, 12, "#7a4a12", "center");
  });
  if (quest && !state.finished) {
    const qx = sx(quest.target.x), qy = sy(quest.target.y);
    ctx.fillStyle = "#e08a00";
    ctx.beginPath(); ctx.arc(qx, qy, 15 + Math.sin(t * 5) * 3, 0, 6.29);
    ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
    text(ctx, "◆ QUEST", qx, qy - 24, 16, "#a85e00", "center");
  }
  ctx.save(); ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.fillStyle = "#ff5d5d"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, "YOU · Wren", sx(state.player.x), sy(state.player.y) - 18, 14, "#c22f3d", "center");
  // legend column
  const lx = 946;
  text(ctx, "LEGEND", lx, 150, 19, "#5a3a16");
  const legend = [
    ["♨", "Beacon — lit " + state.lit.size + " of 9"],
    ["◆", "Quest target + gold route"],
    ["⌂ ⚓ ❄", "Village · Port · Snowgate"],
    ["▲ ✦ ◎", "Pinewatch · Windmill · Observatory"],
    ["◆ ♜ ☀", "Bazaar · Ruins · Lighthouse"],
    ["≈ ✧", "Mirror Lake · Firefly Marsh"],
  ];
  legend.forEach(([icon, label], i) => {
    text(ctx, icon, lx, 186 + i * 34, 16, "#a85e00");
    text(ctx, label, lx + 62, 186 + i * 34, 14.5, "#4a2f12", "left", 600);
  });
  const quest2 = QUESTS[state.questIndex];
  panel(ctx, lx - 10, 404, 252, 150, "rgba(255,248,228,.95)");
  if (state.finished) {
    text(ctx, "♨ Road relit!", lx + 6, 436, 18, "#7a4a12");
    wrappedText(ctx, "All nine beacons burn. The atlas is yours to wander.", lx + 6, 464, 220, 20, 14.5, "#4a2f12");
  } else if (quest2) {
    text(ctx, "◆ " + quest2.title, lx + 6, 436, 16.5, "#7a4a12");
    const ey = wrappedText(ctx, quest2.text, lx + 6, 462, 220, 19, 14, "#4a2f12");
    text(ctx, questDistanceText(state.player, quest2), lx + 6, ey + 24, 14, "#a85e00");
  }
  text(ctx, "M / ESC — close atlas · Click map to set a waypoint", VIEW.w / 2, VIEW.h - 52, 15, "#7a5a30", "center", 600);
  // compass rose
  ctx.save(); ctx.translate(1120, 640);
  ctx.fillStyle = "#a85e00";
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(8, 0); ctx.lineTo(-8, 0); ctx.fill();
  }
  text(ctx, "N", 0, -42, 17, "#5a3a16", "center");
  ctx.restore();
}

// Cover title banner — only in the opening / cover scene, big and proud.
function drawTitleBanner(ctx, state, t) {
  if (state.titleUntil < t) return;
  const fade = clamp((state.titleUntil - t) / 1.2, 0, 1);
  ctx.save(); ctx.globalAlpha = Math.min(1, fade + 0.25);
  panel(ctx, VIEW.w / 2 - 400, 88, 800, 132, "rgba(14,32,42,.86)");
  text(ctx, "✦  SALTGLASS ATLAS  ✦", VIEW.w / 2, 150, 50, "#ffe9b8", "center");
  text(ctx, "An open-world lantern road — walk it, ride it, sail it, light its nine beacons",
    VIEW.w / 2, 184, 18, "#eaf4f8", "center", 600);
  text(ctx, "Bramblewick → Windmill Hill → Pinewatch → Snowgate → Observatory → Bazaar → Ruins → Port Saffron → Summit",
    VIEW.w / 2, 208, 13.5, "#ffd166", "center", 600);
  ctx.restore();
}

function drawDayTint(ctx, state, t) {
  // gentle day cycle; dusk scenes get fireflies and warm windows
  const phase = state.dayPhase; // 0 dawn, .5 noon, 1 dusk/night edge
  if (phase > 0.62) {
    ctx.fillStyle = "rgba(38,32,84," + ((phase - 0.62) * 0.85) + ")";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "rgba(255,240,170,.9)";
    for (let i = 0; i < 42; i++) {
      const fx = (i * 211 + Math.sin(t * 0.9 + i) * 36 + VIEW.w) % VIEW.w;
      const fy = 120 + ((i * 137) % 520) + Math.cos(t * 1.3 + i * 2) * 18;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (phase < 0.18) {
    ctx.fillStyle = "rgba(255,170,90," + ((0.18 - phase) * 0.9) + ")";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  // drifting cloud shadows keep big fields alive
  ctx.fillStyle = "rgba(40,70,80,.10)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 431 + t * 26) % 1600) - 180, cy = 90 + (i * 173) % 560;
    ctx.beginPath(); ctx.ellipse(cx, cy, 190, 52, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 110, cy + 18, 130, 40, 0, 0, 6.29); ctx.fill();
  }
  // birds
  ctx.strokeStyle = "rgba(30,50,60,.65)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 317 + t * 58) % 1500) - 110;
    const by = 84 + (i * 61) % 190 + Math.sin(t * 2 + i) * 9;
    const flap = Math.sin(t * 9 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx, by + 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 8, by + 4, bx + 15, by - flap); ctx.stroke();
  }
}
