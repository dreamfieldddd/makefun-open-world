// Saltglass Atlas — renderer: painted terrain, roofed towns, a readable hero,
// landmarks that pull you forward, and HUD that proves the systems at a glance.
"use strict";

const VIEW = { w: 1280, h: 720 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.shadowColor = "rgba(10,25,35,.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = fill || "rgba(18,38,48,.88)"; ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,226,160,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
  ctx.font = (weight || 700) + " " + size + "px Verdana, Geneva, sans-serif";
  ctx.fillText(str, x, y);
}
function wrappedText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = "600 " + size + "px Verdana, Geneva, sans-serif";
  ctx.fillStyle = color; ctx.textAlign = "left";
  const words = str.split(" "); let line = "", yy = y;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { ctx.fillText(line, x, yy); yy += lineHeight; line = word; }
    else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// --- Terrain: big soft biome shapes over a meadow base, sea all around. ---
function drawTerrain(ctx, cam, t) {
  ctx.fillStyle = BIOME_COLORS.sea; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // animated sea sparkle
  ctx.fillStyle = "rgba(255,255,255,.20)";
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173 + t * 22) % 1400) - 60, sy = (i * 97) % VIEW.h;
    ctx.fillRect(sx, sy, 16, 2.5);
  }
  const ox = -cam.x, oy = -cam.y;
  const blob = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, 6.29); ctx.fill();
  };
  // island base with a sandy rim
  blob(1800, 1300, 1740, 1240, "#e8d29b");
  blob(1800, 1300, 1680, 1185, BIOME_COLORS.meadow);
  blob(1800, 2050, 1650, 430, BIOME_COLORS.coast);
  blob(620, 1400, 620, 700, BIOME_COLORS.pine);
  blob(700, 2280, 620, 330, BIOME_COLORS.marsh);
  blob(3020, 1050, 700, 760, BIOME_COLORS.dune);
  blob(1800, 330, 1720, 430, "#f2f7fa");
  blob(1800, 470, 1720, 300, BIOME_COLORS.snow);
  // dune ridges + snow sparkle + meadow patches (seeded once, cheap)
  ctx.strokeStyle = "rgba(190,150,80,.45)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(2720 + i * 95 + ox, 620 + (i % 3) * 260 + oy, 130, 0.25, 2.4); ctx.stroke();
  }
  ctx.fillStyle = "rgba(120,180,90,.35)";
  for (let i = 0; i < 46; i++) {
    const px = 500 + ((i * 389) % 2600) + ox, py = 700 + ((i * 271) % 1500) + oy;
    ctx.beginPath(); ctx.ellipse(px, py, 90, 34, i, 0, 6.29); ctx.fill();
  }
  // Mirror Lake with a bright rim and moving glints
  blob(1880, 1260, 575, 375, "#79c4de");
  blob(1880, 1260, 545, 348, BIOME_COLORS.lake);
  ctx.fillStyle = "rgba(255,255,255,.35)";
  for (let i = 0; i < 26; i++) {
    const lx = 1450 + ((i * 167 + t * 30) % 860) + ox, ly = 1010 + ((i * 113) % 500) + oy;
    ctx.fillRect(lx, ly, 22, 3);
  }
  // marsh pools
  for (let i = 0; i < 12; i++) blob(420 + (i * 173) % 760, 2080 + (i * 131) % 340, 85, 34, "rgba(90,160,170,.75)");
}

function drawRoadLine(ctx, points, cam, width, color, dash) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y));
  ctx.stroke(); ctx.restore();
}
function drawRoads(ctx, cam, litCount) {
  for (const line of [ROAD_POINTS, ...ROAD_SPURS]) {
    drawRoadLine(ctx, line, cam, 34, "rgba(120,90,55,.35)");
    drawRoadLine(ctx, line, cam, 27, "#e6cf9e");
    drawRoadLine(ctx, line, cam, 3, "rgba(150,115,70,.65)", [16, 20]);
  }
  // bridge over the lake narrows
  ctx.save(); ctx.translate(1880 - cam.x, 1260 - cam.y); ctx.rotate(-0.5);
  ctx.fillStyle = "#9a6b43"; ctx.fillRect(-190, -26, 380, 52);
  ctx.fillStyle = "#b98355";
  for (let i = -180; i < 190; i += 30) ctx.fillRect(i, -26, 20, 52);
  ctx.fillStyle = "#6e4a2c"; ctx.fillRect(-190, -32, 380, 8); ctx.fillRect(-190, 24, 380, 8);
  ctx.restore();
  if (litCount > 0) { // lit beacons make the road itself glow, a little more each time
    ctx.save(); ctx.globalAlpha = Math.min(0.5, litCount * 0.07);
    drawRoadLine(ctx, ROAD_POINTS, cam, 8, "#ffd97a");
    ctx.restore();
  }
}

// --- Props & buildings -------------------------------------------------------
function drawProp(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -90 || y < -110 || x > VIEW.w + 90 || y > VIEW.h + 90) return;
  const s = p.s, sway = Math.sin(t * 1.4 + p.sway) * 2.2;
  ctx.fillStyle = "rgba(30,60,40,.22)";
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 4, 24 * s, 8 * s, 0, 0, 6.29); ctx.fill();
  if (p.kind === "pine") {
    ctx.fillStyle = "#6e4a2c"; ctx.fillRect(x - 4 * s, y - 18 * s, 8 * s, 20 * s);
    const greens = ["#2f6b46", "#357a4f", "#3f8a58"];
    greens.forEach((g, i) => {
      ctx.fillStyle = g; ctx.beginPath();
      const w = (40 - i * 9) * s, top = y - (58 + i * 26) * s;
      ctx.moveTo(x + sway * (i + 1) * 0.4, top); ctx.lineTo(x - w, y - 14 * s - i * 20 * s);
      ctx.lineTo(x + w, y - 14 * s - i * 20 * s); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath(); ctx.moveTo(x + sway, y - 112 * s); ctx.lineTo(x - 9 * s, y - 92 * s); ctx.lineTo(x + 9 * s, y - 92 * s); ctx.fill();
  } else if (p.kind === "tree") {
    ctx.fillStyle = "#7a5230"; ctx.fillRect(x - 5 * s, y - 26 * s, 10 * s, 28 * s);
    const greens = p.tone > 0.8 ? ["#d97742", "#e08a4c", "#c8553d"] : ["#4d8f57", "#5da364", "#6fb573"];
    greens.forEach((g, i) => {
      ctx.fillStyle = g; ctx.beginPath();
      ctx.arc(x + sway + (i - 1) * 17 * s, y - (44 + (i % 2) * 14) * s, (27 - i * 3) * s, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,240,180,.8)";
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 20 * s + i * 13 * s, y - 58 * s + (i % 2) * 16 * s, 4, 4);
  } else if (p.kind === "palm") {
    ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 7 * s; ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10 * s, y - 34 * s, x + 22 * s, y - 58 * s); ctx.stroke();
    ctx.strokeStyle = "#3f9a5f"; ctx.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = -2.7 + i * 0.55;
      ctx.beginPath(); ctx.moveTo(x + 22 * s, y - 58 * s);
      ctx.quadraticCurveTo(x + 22 * s + Math.cos(a) * 34 * s, y - 58 * s + Math.sin(a) * 26 * s - 8,
        x + 22 * s + Math.cos(a) * 52 * s, y - 58 * s + Math.sin(a) * 40 * s + 12 * s); ctx.stroke();
    }
  } else if (p.kind === "cactus") {
    ctx.fillStyle = "#3e8a5a";
    roundRect(ctx, x - 8 * s, y - 52 * s, 16 * s, 54 * s, 8 * s); ctx.fill();
    roundRect(ctx, x - 24 * s, y - 38 * s, 10 * s, 24 * s, 5 * s); ctx.fill();
    roundRect(ctx, x + 14 * s, y - 44 * s, 10 * s, 28 * s, 5 * s); ctx.fill();
    ctx.fillStyle = "#e86a8a"; ctx.beginPath(); ctx.arc(x, y - 56 * s, 6 * s, 0, 6.29); ctx.fill();
  } else if (p.kind === "rock" || p.kind === "bones") {
    ctx.fillStyle = p.kind === "bones" ? "#f2ead8" : "#8d99a4";
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, y); ctx.lineTo(x - 10 * s, y - 24 * s); ctx.lineTo(x + 12 * s, y - 30 * s);
    ctx.lineTo(x + 24 * s, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 24 * s); ctx.lineTo(x + 12 * s, y - 30 * s); ctx.lineTo(x + 6 * s, y - 8 * s); ctx.fill();
  } else if (p.kind === "reed" || p.kind === "mushroom") {
    if (p.kind === "reed") {
      ctx.strokeStyle = "#4d8f6a"; ctx.lineWidth = 3.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 7 * s, y);
        ctx.quadraticCurveTo(x + i * 9 * s + sway, y - 26 * s, x + i * 11 * s + sway * 2, y - 44 * s); ctx.stroke();
      }
      ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 3, y - 50 * s, 6, 14 * s);
    } else {
      ctx.fillStyle = "#f4e3c2"; ctx.fillRect(x - 5 * s, y - 18 * s, 10 * s, 18 * s);
      ctx.fillStyle = "#7fd4c9"; ctx.beginPath(); ctx.arc(x, y - 18 * s, 17 * s, 3.14, 0); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(x - 9 * s, y - 28 * s, 5, 5); ctx.fillRect(x + 5 * s, y - 24 * s, 4, 4);
    }
  } else { // flowers / bush / stump
    ctx.fillStyle = "#5da364"; ctx.beginPath(); ctx.arc(x, y - 12 * s, 20 * s, 0, 6.29); ctx.fill();
    const cols = ["#ff8fab", "#ffd166", "#ffffff", "#c39bd3"];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.arc(x - 16 * s + (i * 11 % 34) * s, y - 8 * s - (i * 7 % 18) * s, 3.6, 0, 6.29); ctx.fill();
    }
  }
}

function drawHouse(ctx, h, cam, t) {
  const x = h.x - cam.x, y = h.y - cam.y;
  if (x < -180 || y < -180 || x > VIEW.w + 180 || y > VIEW.h + 180) return;
  ctx.fillStyle = "rgba(30,50,40,.25)";
  ctx.beginPath(); ctx.ellipse(x + 10, y + h.h / 2 + 8, h.w * 0.62, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = h.wall; ctx.fillRect(x - h.w / 2, y - h.h / 2, h.w, h.h);
  ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(x - h.w / 2, y + h.h / 2 - 12, h.w, 12);
  // roof: two slabs meeting at a ridge, so towns read as places, not boxes
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - h.w / 2 - 10, y - h.h / 2 + 4); ctx.lineTo(x, y - h.h / 2 - 34);
  ctx.lineTo(x + h.w / 2 + 10, y - h.h / 2 + 4); ctx.lineTo(x + h.w / 2 - 6, y - h.h / 2 + 20);
  ctx.lineTo(x - h.w / 2 + 6, y - h.h / 2 + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.22)";
  ctx.beginPath(); ctx.moveTo(x, y - h.h / 2 - 34); ctx.lineTo(x + h.w / 2 + 10, y - h.h / 2 + 4);
  ctx.lineTo(x + h.w / 2 - 6, y - h.h / 2 + 20); ctx.lineTo(x, y - h.h / 2 + 12); ctx.fill();
  if (h.chimney) {
    ctx.fillStyle = "#9a6b5a"; ctx.fillRect(x + h.w * 0.22, y - h.h / 2 - 30, 13, 26);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (let i = 0; i < 3; i++) {
      const puff = (t * 0.35 + i / 3) % 1;
      ctx.beginPath(); ctx.arc(x + h.w * 0.22 + 7 + puff * 16, y - h.h / 2 - 36 - puff * 34, 5 + puff * 8, 0, 6.29); ctx.fill();
    }
  }
  ctx.fillStyle = "#6e4a2c"; roundRect(ctx, x - 10, y + 2, 20, h.h / 2 - 2, 7); ctx.fill();
  ctx.fillStyle = "#ffd97a";
  ctx.fillRect(x - h.w / 2 + 12, y - 8, 15, 15); ctx.fillRect(x + h.w / 2 - 27, y - 8, 15, 15);
  ctx.strokeStyle = "#6e4a2c"; ctx.lineWidth = 2;
  ctx.strokeRect(x - h.w / 2 + 12, y - 8, 15, 15); ctx.strokeRect(x + h.w / 2 - 27, y - 8, 15, 15);
  if (h.awning) {
    ctx.fillStyle = h.roof;
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#fff3d6" : h.roof; ctx.fillRect(x - 34 + i * 14, y + 16, 14, 12); }
  }
}

// Signature structures: windmill, lighthouse, observatory, ruins, harbor.
function drawLandmarkStructure(ctx, l, cam, t) {
  const x = l.x - cam.x, y = l.y - cam.y;
  if (x < -320 || y < -340 || x > VIEW.w + 320 || y > VIEW.h + 340) return;
  ctx.fillStyle = "rgba(30,50,40,.25)";
  ctx.beginPath(); ctx.ellipse(x + 14, y + 46, 86, 18, 0, 0, 6.29); ctx.fill();
  if (l.kind === "windmill") {
    ctx.fillStyle = "#f4e3c2";
    ctx.beginPath(); ctx.moveTo(x - 42, y + 52); ctx.lineTo(x - 26, y - 78); ctx.lineTo(x + 26, y - 78); ctx.lineTo(x + 42, y + 52); ctx.fill();
    ctx.fillStyle = "#c8553d";
    ctx.beginPath(); ctx.moveTo(x - 36, y - 74); ctx.lineTo(x, y - 118); ctx.lineTo(x + 36, y - 74); ctx.fill();
    ctx.fillStyle = "#6e4a2c"; roundRect(ctx, x - 13, y + 12, 26, 40, 9); ctx.fill();
    ctx.fillStyle = "#ffd97a"; ctx.fillRect(x - 10, y - 58, 20, 20);
    ctx.save(); ctx.translate(x, y - 88); ctx.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fff3d6"; ctx.fillRect(6, -11, 86, 22);
      ctx.strokeStyle = "#9a6b43"; ctx.lineWidth = 3; ctx.strokeRect(6, -11, 86, 22);
    }
    ctx.restore();
    ctx.fillStyle = "#6e4a2c"; ctx.beginPath(); ctx.arc(x, y - 88, 10, 0, 6.29); ctx.fill();
  } else if (l.kind === "lighthouse") {
    const beam = Math.sin(t * 0.7) * 0.5;
    ctx.save(); ctx.translate(x, y - 150); ctx.rotate(beam);
    const grad = ctx.createLinearGradient(0, 0, 460, 0);
    grad.addColorStop(0, "rgba(255,236,160,.55)"); grad.addColorStop(1, "rgba(255,236,160,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(460, -58); ctx.lineTo(460, 58); ctx.fill(); ctx.restore();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#e4572e" : "#fff7e8";
      const w = 62 - i * 7;
      ctx.fillRect(x - w / 2, y + 52 - (i + 1) * 42, w, 42);
    }
    ctx.fillStyle = "#274c77"; ctx.fillRect(x - 30, y - 182, 60, 30);
    ctx.fillStyle = "#ffe89a"; ctx.beginPath(); ctx.arc(x, y - 167, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#b23a48";
    ctx.beginPath(); ctx.moveTo(x - 38, y - 182); ctx.lineTo(x, y - 222); ctx.lineTo(x + 38, y - 182); ctx.fill();
    ctx.fillStyle = "#6e4a2c"; roundRect(ctx, x - 12, y + 14, 24, 38, 8); ctx.fill();
  } else if (l.kind === "observatory") {
    ctx.fillStyle = "#d9e2ec"; ctx.fillRect(x - 78, y - 30, 156, 82);
    ctx.fillStyle = "#8fb8c9"; ctx.fillRect(x - 78, y - 30, 156, 16);
    ctx.fillStyle = "#4a4e8f";
    ctx.beginPath(); ctx.arc(x, y - 30, 74, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#6a6fc0";
    ctx.beginPath(); ctx.arc(x - 18, y - 44, 52, Math.PI, 0); ctx.fill();
    ctx.save(); ctx.translate(x + 18, y - 86); ctx.rotate(-0.62);
    ctx.fillStyle = "#e8b34b"; roundRect(ctx, 0, -13, 118, 26, 12); ctx.fill();
    ctx.fillStyle = "#274c77"; ctx.fillRect(104, -16, 18, 32); ctx.restore();
    ctx.fillStyle = "#ffd97a";
    [-52, -18, 22, 54].forEach((dx) => ctx.fillRect(x + dx, y + 2, 17, 24));
    ctx.fillStyle = "#274c77"; roundRect(ctx, x - 14, y + 8, 28, 44, 9); ctx.fill();
  } else if (l.kind === "ruins") {
    ctx.fillStyle = "#cbbfa5"; ctx.fillRect(x - 130, y + 26, 260, 26);
    ctx.fillStyle = "#b7a888"; ctx.fillRect(x - 108, y + 2, 216, 26);
    for (let i = 0; i < 6; i++) {
      const cx = x - 105 + i * 42, broken = i === 2 || i === 5;
      ctx.fillStyle = "#e2d6ba"; ctx.fillRect(cx, y - (broken ? 52 : 108), 24, broken ? 54 : 110);
      ctx.fillStyle = "#c9b995"; ctx.fillRect(cx - 4, y - (broken ? 60 : 118), 32, 12);
      ctx.fillStyle = "rgba(90,140,90,.7)"; ctx.fillRect(cx + 3, y - 40, 7, 38);
    }
    ctx.fillStyle = "#d8c9a8"; ctx.fillRect(x - 122, y - 132, 150, 18);
    ctx.save(); ctx.translate(x + 86, y + 18); ctx.rotate(0.5);
    ctx.fillStyle = "#e2d6ba"; ctx.fillRect(-52, -11, 104, 22); ctx.restore();
    ctx.fillStyle = "#7fd4c9"; ctx.beginPath(); ctx.arc(x, y - 66, 13, 0, 6.29); ctx.fill();
  } else if (l.kind === "harbor") {
    // dock, crates, barrels and two moored boats with striped sails
    ctx.fillStyle = "#9a6b43"; ctx.fillRect(x - 30, y + 88, 330, 30);
    ctx.fillStyle = "#7a5230";
    for (let i = 0; i < 9; i++) ctx.fillRect(x - 20 + i * 38, y + 88, 8, 44);
    [[-120, 30], [-84, 44], [150, 26]].forEach(([dx, dy]) => {
      ctx.fillStyle = "#c99a5b"; ctx.fillRect(x + dx, y + dy, 36, 36);
      ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 3; ctx.strokeRect(x + dx, y + dy, 36, 36);
      ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + 36, y + dy + 36); ctx.stroke();
    });
    drawBoat(ctx, x + 92, y + 158, 1.15, "#e4572e", t);
    drawBoat(ctx, x + 248, y + 176, 0.9, "#3f7f8c", t + 2);
    // market stalls with striped canopies
    [-190, -96, 196].forEach((dx, i) => {
      ctx.fillStyle = "#8a6238"; ctx.fillRect(x + dx, y + 6, 74, 42);
      for (let s = 0; s < 6; s++) { ctx.fillStyle = s % 2 ? "#fff3d6" : ROOFS[i * 2]; ctx.fillRect(x + dx - 6 + s * 15, y - 22, 15, 30); }
      ctx.fillStyle = ["#ffb703", "#e86a8a", "#7fd4c9"][i];
      for (let s = 0; s < 5; s++) { ctx.beginPath(); ctx.arc(x + dx + 12 + s * 14, y + 20, 7, 0, 6.29); ctx.fill(); }
    });
  } else if (l.kind === "village" || l.kind === "snowtown" || l.kind === "bazaar" || l.kind === "camp") {
    // a tall signpost-tower at each settlement heart so towns read from afar
    ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 7, y - 92, 14, 128);
    ctx.fillStyle = l.kind === "snowtown" ? "#3f7f8c" : l.kind === "bazaar" ? "#d97742" : "#5b8e7d";
    ctx.beginPath(); ctx.moveTo(x - 34, y - 88); ctx.lineTo(x, y - 132); ctx.lineTo(x + 34, y - 88); ctx.fill();
    ctx.fillStyle = "#ffe89a"; ctx.beginPath(); ctx.arc(x, y - 74, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#6e4a2c"; roundRect(ctx, x + 8, y - 62, 92, 24, 6); ctx.fill();
    text(ctx, l.name.split(" ")[0], x + 16, y - 45, 15, "#fff3d6");
    if (l.kind === "bazaar") {
      [-150, 130].forEach((dx) => {
        ctx.fillStyle = "#e8cfae";
        ctx.beginPath(); ctx.moveTo(x + dx - 58, y + 44); ctx.lineTo(x + dx, y - 44); ctx.lineTo(x + dx + 58, y + 44); ctx.fill();
        ctx.fillStyle = "#d97742";
        ctx.beginPath(); ctx.moveTo(x + dx - 20, y + 44); ctx.lineTo(x + dx, y - 6); ctx.lineTo(x + dx + 20, y + 44); ctx.fill();
      });
    }
  }
}

function drawBoat(ctx, x, y, s, sailColor, t) {
  const bob = Math.sin(t * 1.6 + x) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.ellipse(0, 26, 62, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8a5230";
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(38, 26); ctx.lineTo(-38, 26); ctx.fill();
  ctx.fillStyle = "#6e4023"; ctx.fillRect(-58, -8, 116, 10);
  ctx.strokeStyle = "#5a3a20"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -96); ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath(); ctx.moveTo(4, -94); ctx.quadraticCurveTo(52, -58, 6, -14); ctx.fill();
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath(); ctx.moveTo(-4, -88); ctx.quadraticCurveTo(-40, -56, -5, -16); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(26, -88); ctx.lineTo(0, -80); ctx.fill();
  ctx.restore();
}

function drawBeacon(ctx, b, lit, cam, t, isTarget) {
  const x = b.x - cam.x, y = b.y - cam.y;
  if (x < -140 || y < -220 || x > VIEW.w + 140 || y > VIEW.h + 140) return;
  if (lit || isTarget) {
    const pulse = 0.75 + Math.sin(t * 3) * 0.25;
    const grad = ctx.createRadialGradient(x, y - 74, 4, x, y - 74, lit ? 150 : 105);
    grad.addColorStop(0, lit ? "rgba(255,214,110,.75)" : "rgba(255,190,90,.45)");
    grad.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - 74, lit ? 150 : 105, 0, 6.29); ctx.fill();
    if (lit) { // a pillar of light other districts can see
      ctx.fillStyle = "rgba(255,226,150," + (0.20 * pulse) + ")";
      ctx.beginPath(); ctx.moveTo(x - 13, y - 84); ctx.lineTo(x + 13, y - 84);
      ctx.lineTo(x + 34, y - 330); ctx.lineTo(x - 34, y - 330); ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(30,50,40,.25)";
  ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 40, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8d99a4"; ctx.fillRect(x - 26, y - 12, 52, 18);
  ctx.fillStyle = "#aab6c0";
  ctx.beginPath(); ctx.moveTo(x - 17, y - 10); ctx.lineTo(x - 11, y - 66); ctx.lineTo(x + 11, y - 66); ctx.lineTo(x + 17, y - 10); ctx.fill();
  ctx.fillStyle = "#6e4a2c"; ctx.fillRect(x - 20, y - 72, 40, 9);
  const flame = lit ? 1 : 0.45;
  ctx.fillStyle = lit ? "#ffd166" : "#c9b995";
  ctx.beginPath();
  ctx.moveTo(x, y - 72 - 34 * flame - Math.sin(t * 7 + x) * 3);
  ctx.quadraticCurveTo(x + 15 * flame, y - 82, x + 9, y - 70);
  ctx.quadraticCurveTo(x, y - 62, x - 9, y - 70);
  ctx.quadraticCurveTo(x - 15 * flame, y - 82, x, y - 72 - 34 * flame);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(x, y - 80, 7, 0, 6.29); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = t * 1.8 + i * 1.05;
      ctx.fillRect(x + Math.cos(a) * 30 - 2, y - 86 + Math.sin(a) * 16, 4, 4);
    }
  }
  if (isTarget) {
    const bobY = y - 150 + Math.sin(t * 3.2) * 7;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.moveTo(x, bobY + 20); ctx.lineTo(x - 15, bobY); ctx.lineTo(x + 15, bobY); ctx.fill();
    panel(ctx, x - 92, bobY - 44, 184, 38, "rgba(90,52,16,.92)");
    text(ctx, "◆ " + b.name, x, bobY - 19, 16, "#ffe9b8", "center");
  }
}

// --- Characters --------------------------------------------------------------
function drawPerson(ctx, x, y, color, opts) {
  const o = opts || {};
  const step = o.moving ? Math.sin(o.t * 11) * 7 : 0;
  const bob = o.moving ? Math.abs(Math.sin(o.t * 11)) * -3 : Math.sin(o.t * 2 + x) * 1.2;
  const s = o.scale || 1;
  ctx.save(); ctx.translate(x, y); ctx.scale((o.face || 1) * s, s);
  ctx.fillStyle = "rgba(25,45,35,.30)";
  ctx.beginPath(); ctx.ellipse(2, 3, 17, 6, 0, 0, 6.29); ctx.fill();
  // legs + boots
  ctx.strokeStyle = "#3b4a5a"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -22 + bob); ctx.lineTo(-5 + step, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -22 + bob); ctx.lineTo(6 - step, -2); ctx.stroke();
  // cloak / tunic with a bright sash — the hero must pop against any biome
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-14, -18 + bob); ctx.quadraticCurveTo(-17, -48 + bob, -8, -56 + bob);
  ctx.lineTo(10, -56 + bob); ctx.quadraticCurveTo(17, -46 + bob, 14, -18 + bob);
  ctx.quadraticCurveTo(0, -11 + bob, -14, -18 + bob); ctx.fill();
  ctx.fillStyle = o.sash || "#ffd166"; ctx.fillRect(-13, -34 + bob, 27, 7);
  // scarf streaming behind
  ctx.fillStyle = o.scarf || "#e4572e";
  ctx.beginPath();
  ctx.moveTo(-8, -54 + bob);
  ctx.quadraticCurveTo(-30 - (o.moving ? 12 : 4), -48 + bob + Math.sin(o.t * 6) * 4, -34 - (o.moving ? 16 : 6), -34 + bob);
  ctx.quadraticCurveTo(-18, -38 + bob, -7, -42 + bob); ctx.fill();
  // arm + sword when swinging
  ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(10, -50 + bob); ctx.lineTo(19, -34 + bob - step * 0.5); ctx.stroke();
  if (o.swing > 0) {
    const a = -1.9 + (1 - o.swing) * 2.6;
    ctx.strokeStyle = "#e8f1f8"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(19, -36 + bob);
    ctx.lineTo(19 + Math.cos(a) * 44, -36 + bob + Math.sin(a) * 44); ctx.stroke();
    ctx.strokeStyle = "rgba(160,220,255,.65)"; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(8, -38 + bob, 46, a - 0.7, a + 0.15); ctx.stroke();
  } else if (o.hero) {
    ctx.strokeStyle = "#cfdce8"; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(19, -34 + bob); ctx.lineTo(30, -14 + bob); ctx.stroke();
  }
  // head, hair, face
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(1, -66 + bob, 13.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = o.hair || "#4a2f22";
  ctx.beginPath(); ctx.arc(-1, -71 + bob, 13.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-14, -72 + bob, 7, 22);
  if (o.hat) {
    ctx.fillStyle = o.hat; ctx.beginPath(); ctx.ellipse(1, -76 + bob, 20, 6, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(1, -78 + bob, 12, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = "#26313d";
  ctx.beginPath(); ctx.arc(7, -65 + bob, 2.1, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#a96a4a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(6, -59 + bob, 4.5, 0.25, 2.4); ctx.stroke();
  ctx.restore();
}

function drawHorse(ctx, x, y, face, moving, t, rider) {
  const gallop = moving ? Math.sin(t * 10) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle = "rgba(25,45,35,.30)";
  ctx.beginPath(); ctx.ellipse(0, 8, 52, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#6b4226"; ctx.lineWidth = 9; ctx.lineCap = "round";
  [[-34, gallop * 14], [-24, -gallop * 14], [30, -gallop * 14], [40, gallop * 14]].forEach(([lx, sw]) => {
    ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx + sw, 2); ctx.stroke();
  });
  // tail + body
  ctx.strokeStyle = "#3d2716"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-52, -58);
  ctx.quadraticCurveTo(-78, -44 + gallop * 6, -72, -8); ctx.stroke();
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(0, -50, 56, 27, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#a06a3c";
  ctx.beginPath(); ctx.ellipse(-6, -58, 44, 19, -0.08, 0, 6.29); ctx.fill();
  // neck, head, mane, ear, eye
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath();
  ctx.moveTo(34, -66); ctx.quadraticCurveTo(58, -92, 76, -96);
  ctx.lineTo(96, -78); ctx.quadraticCurveTo(80, -64, 62, -62);
  ctx.quadraticCurveTo(48, -44, 40, -36); ctx.fill();
  ctx.fillStyle = "#3d2716";
  ctx.beginPath();
  ctx.moveTo(30, -74); ctx.quadraticCurveTo(52, -102, 72, -104);
  ctx.quadraticCurveTo(52, -84, 44, -58); ctx.quadraticCurveTo(34, -62, 30, -74); fillPath(ctx);
  ctx.fillStyle = "#6b4226";
  ctx.beginPath(); ctx.moveTo(66, -100); ctx.lineTo(74, -118); ctx.lineTo(80, -98); ctx.fill();
  ctx.fillStyle = "#1d2733"; ctx.beginPath(); ctx.arc(78, -86, 3.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#5a3a20"; ctx.beginPath(); ctx.arc(93, -74, 3, 0, 6.29); ctx.fill();
  // saddle blanket + saddle + lantern (this horse carries light, literally)
  ctx.fillStyle = "#b23a48"; roundRect(ctx, -26, -76, 52, 34, 8); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-26, -48, 52, 6);
  ctx.fillStyle = "#6e4a2c"; roundRect(ctx, -16, -84, 34, 16, 7); ctx.fill();
  ctx.fillStyle = "#ffe89a"; ctx.beginPath(); ctx.arc(48, -34, 8, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#6e4a2c"; ctx.lineWidth = 3; ctx.strokeRect(41, -44, 14, 20);
  ctx.restore();
  if (rider) drawPerson(ctx, x - 2 * face, y - 62, "#2a9d8f",
    { t, moving, face, hero: true, scale: 1.02, scarf: "#e4572e", sash: "#ffd166" });
}
function fillPath(ctx) { ctx.fill(); }

function drawCreature(ctx, c, cam, t) {
  const x = c.x - cam.x, y = c.y - cam.y;
  if (x < -90 || y < -90 || x > VIEW.w + 90 || y > VIEW.h + 90 || !c.alive) return;
  const flash = c.hurt > 0;
  ctx.fillStyle = "rgba(25,45,35,.28)";
  ctx.beginPath(); ctx.ellipse(x, y + 4, 24, 8, 0, 0, 6.29); ctx.fill();
  if (c.kind === "sprite") {
    const hover = Math.sin(t * 3.4 + c.phase) * 7;
    const grad = ctx.createRadialGradient(x, y - 34 + hover, 3, x, y - 34 + hover, 42);
    grad.addColorStop(0, flash ? "rgba(255,120,120,.9)" : "rgba(150,240,220,.85)");
    grad.addColorStop(1, "rgba(80,200,190,0)");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - 34 + hover, 42, 0, 6.29); ctx.fill();
    ctx.fillStyle = flash ? "#ff8a8a" : "#b8f4e4";
    ctx.beginPath(); ctx.arc(x, y - 36 + hover, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(120,220,205,.8)";
    ctx.beginPath(); ctx.ellipse(x - 24, y - 44 + hover, 16, 7, -0.6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 24, y - 44 + hover, 16, 7, 0.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#173a3a";
    ctx.beginPath(); ctx.arc(x - 6, y - 38 + hover, 2.6, 0, 6.29); ctx.arc(x + 6, y - 38 + hover, 2.6, 0, 6.29); ctx.fill();
  } else if (c.kind === "scorpion") {
    ctx.strokeStyle = flash ? "#ff8a8a" : "#8a4a2a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - 12, y - 8 + i * 7); ctx.lineTo(x - 32, y + 4 + i * 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 12, y - 8 + i * 7); ctx.lineTo(x + 32, y + 4 + i * 6); ctx.stroke();
    }
    ctx.fillStyle = flash ? "#ff9a8a" : "#b35f33";
    ctx.beginPath(); ctx.ellipse(x, y - 12, 25, 15, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 30, y - 22, 11, 0, 6.29); ctx.arc(x + 30, y - 22, 11, 0, 6.29); ctx.fill();
    ctx.strokeStyle = flash ? "#ff8a8a" : "#8a4a2a"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x, y - 20);
    ctx.quadraticCurveTo(x + 34, y - 44, x + 18, y - 66 + Math.sin(t * 5 + c.phase) * 5); ctx.stroke();
    ctx.fillStyle = "#5a2f18"; ctx.beginPath(); ctx.arc(x + 18, y - 68 + Math.sin(t * 5 + c.phase) * 5, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#1d2733";
    ctx.beginPath(); ctx.arc(x - 6, y - 16, 2.6, 0, 6.29); ctx.arc(x + 6, y - 16, 2.6, 0, 6.29); ctx.fill();
  } else { // wolf
    const run = Math.sin(t * 9 + c.phase) * 9;
    ctx.strokeStyle = flash ? "#ff8a8a" : "#5a6672"; ctx.lineWidth = 8; ctx.lineCap = "round";
    [[-26, run], [-16, -run], [22, -run], [32, run]].forEach(([lx, sw]) => {
      ctx.beginPath(); ctx.moveTo(x + lx, y - 26); ctx.lineTo(x + lx + sw, y + 2); ctx.stroke();
    });
    ctx.fillStyle = flash ? "#ffb0a0" : "#7c8a96";
    ctx.beginPath(); ctx.ellipse(x, y - 40, 44, 21, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 46, y - 54, 17, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 58, y - 48); ctx.lineTo(x + 78, y - 42); ctx.lineTo(x + 58, y - 36); ctx.fill();
    ctx.fillStyle = "#5a6672";
    ctx.beginPath(); ctx.moveTo(x + 36, y - 66); ctx.lineTo(x + 42, y - 84); ctx.lineTo(x + 50, y - 66); ctx.fill();
    ctx.strokeStyle = "#5a6672"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x - 42, y - 48); ctx.quadraticCurveTo(x - 66, y - 40, x - 62, y - 16); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(x + 52, y - 56, 3, 0, 6.29); ctx.fill();
  }
  // hp pips only when hurt, so the wilds stay pretty until they are not
  if (c.hp < 4 && c.hurt > -2) {
    for (let i = 0; i < c.hp; i++) { ctx.fillStyle = "#ff6b6b"; ctx.fillRect(x - 18 + i * 13, y - 92, 10, 6); }
  }
}
