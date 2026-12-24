// Saltglass Atlas — world data: one dense island, five biomes, nine beacons.
// Everything is placed by a fixed seed so every visit (and every screenshot)
// shows the same island the player can learn, cross and remember.
"use strict";

const WORLD = { w: 3600, h: 2600, name: "Saltglass Isle" };

// Deterministic RNG (mulberry32) — no Math.random anywhere in world building.
function seededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = seededRandom(20261224);
const rand = (lo, hi) => lo + rng() * (hi - lo);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

// Named places the route, the map and the quest chain all agree on.
const LANDMARKS = [
  { id: "village", name: "Bramblewick Village", x: 1580, y: 1980, kind: "village", icon: "⌂", blurb: "Inn, market and the mapmaker's tower" },
  { id: "windmill", name: "Windmill Hill", x: 1210, y: 940, kind: "windmill", icon: "✦", blurb: "Grinds salt, flour and gossip" },
  { id: "pinewatch", name: "Pinewatch Camp", x: 620, y: 1420, kind: "camp", icon: "▲", blurb: "Woodcutters under the tall pines" },
  { id: "snowgate", name: "Snowgate", x: 880, y: 470, kind: "snowtown", icon: "❄", blurb: "The last warm door before the pass" },
  { id: "observatory", name: "Glass Observatory", x: 2140, y: 430, kind: "observatory", icon: "◎", blurb: "Charts tides by starlight" },
  { id: "bazaar", name: "Dune Bazaar", x: 3030, y: 1020, kind: "bazaar", icon: "◆", blurb: "Spice, sails and impossible maps" },
  { id: "ruins", name: "Sunken Court Ruins", x: 2440, y: 1620, kind: "ruins", icon: "♜", blurb: "A court the lake keeps borrowing" },
  { id: "harbor", name: "Port Saffron", x: 2920, y: 2240, kind: "harbor", icon: "⚓", blurb: "Boats, gulls and the lighthouse road" },
  { id: "lighthouse", name: "Saltglass Lighthouse", x: 3300, y: 1980, kind: "lighthouse", icon: "☀", blurb: "Its lens is ground from sea salt" },
  { id: "lake", name: "Mirror Lake", x: 1880, y: 1260, kind: "lake", icon: "≈", blurb: "Cross by bridge, boat or stubbornness" },
  { id: "marsh", name: "Firefly Marsh", x: 760, y: 2240, kind: "marsh", icon: "✧", blurb: "Lanterns grow wild here" },
  { id: "summit", name: "Beacon Summit", x: 1620, y: 300, kind: "summit", icon: "♨", blurb: "The ninth beacon waits unlit" },
];
const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// The lantern road: one loop linking every district, so choosing a route
// (clockwise by coast, or cut through the pines) is a real decision.
const ROAD_POINTS = [
  [2920, 2240], [2500, 2180], [2050, 2100], [1580, 1980], [1330, 1680],
  [1180, 1320], [1210, 940], [940, 700], [880, 470], [1300, 380],
  [1620, 300], [2140, 430], [2620, 640], [3030, 1020], [3100, 1500],
  [3300, 1980], [3120, 2180], [2920, 2240],
];
const ROAD_SPURS = [
  [[1580, 1980], [1880, 1680], [2140, 1500], [2440, 1620]],
  [[1180, 1320], [880, 1380], [620, 1420]],
  [[620, 1420], [680, 1850], [760, 2240], [1180, 2320], [1580, 1980]],
  [[2140, 1500], [1880, 1260]],
  [[3030, 1020], [2720, 1280], [2440, 1620]],
];

// Nine beacons to light, one per district — the spine of the whole game.
const BEACONS = [
  { id: "b-village", name: "Village Beacon", x: 1705, y: 1885, place: "Bramblewick" },
  { id: "b-windmill", name: "Windmill Beacon", x: 1285, y: 875, place: "Windmill Hill" },
  { id: "b-pine", name: "Pinewatch Beacon", x: 545, y: 1335, place: "Pinewatch" },
  { id: "b-snow", name: "Snowgate Beacon", x: 955, y: 405, place: "Snowgate" },
  { id: "b-observatory", name: "Observatory Beacon", x: 2235, y: 500, place: "Glass Observatory" },
  { id: "b-bazaar", name: "Bazaar Beacon", x: 3115, y: 945, place: "Dune Bazaar" },
  { id: "b-ruins", name: "Sunken Court Beacon", x: 2535, y: 1545, place: "Sunken Court" },
  { id: "b-harbor", name: "Harbor Beacon", x: 3225, y: 2075, place: "Port Saffron" },
  { id: "b-summit", name: "Summit Beacon", x: 1620, y: 300, place: "Beacon Summit" },
];

// Houses, stalls and tents per settlement — hand-placed rows, seeded roofs.
const ROOFS = ["#c8553d", "#d97742", "#8c5aa8", "#3f7f8c", "#b23a48", "#e0a458", "#5b8e7d"];
function settlementHouses(cx, cy, count, spreadX, spreadY, scale) {
  const houses = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand(-0.25, 0.25);
    const ring = 0.45 + rng() * 0.75;
    houses.push({
      x: cx + Math.cos(angle) * spreadX * ring + rand(-26, 26),
      y: cy + Math.sin(angle) * spreadY * ring + rand(-20, 20),
      w: rand(64, 104) * scale, h: rand(52, 82) * scale,
      roof: pick(ROOFS), wall: pick(["#f4e3c2", "#eed9b8", "#e8cfae", "#f7ecd4"]),
      chimney: rng() > 0.45, awning: rng() > 0.6,
    });
  }
  return houses;
}
const HOUSES = [
  ...settlementHouses(1580, 1980, 13, 300, 190, 1),
  ...settlementHouses(2920, 2240, 11, 280, 150, 1),
  ...settlementHouses(880, 470, 8, 220, 130, 0.92),
  ...settlementHouses(3030, 1020, 7, 230, 140, 0.9),
  ...settlementHouses(620, 1420, 5, 170, 120, 0.82),
  ...settlementHouses(2140, 430, 4, 180, 110, 0.85),
];

// Biome test used by terrain paint, prop scatter, footstep colour and speed.
function biomeAt(x, y) {
  const lakeDx = (x - 1880) / 560, lakeDy = (y - 1260) / 360;
  if (lakeDx * lakeDx + lakeDy * lakeDy < 1) return "lake";
  if (x > 3260 || y > 2420 || (x < 240 && y > 900)) return "sea";
  if (y < 560 + Math.sin(x / 420) * 70) return "snow";
  if (x > 2580 && y < 1760) return "dune";
  if (x < 980 && y > 760 && y < 1980) return "pine";
  if (x < 1250 && y > 1980) return "marsh";
  if (y > 2050) return "coast";
  return "meadow";
}
const BIOME_COLORS = {
  snow: "#eef4f8", dune: "#ecd29a", pine: "#5d8a5e", marsh: "#6f9a7d",
  meadow: "#8fbf72", coast: "#a9c97e", lake: "#4fa8c9", sea: "#2e7fa8",
};

// Distance from a point to the road network (sampled) for prop placement.
const ROAD_SAMPLES = [];
for (const line of [ROAD_POINTS, ...ROAD_SPURS]) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 40);
    for (let s = 0; s <= steps; s++) ROAD_SAMPLES.push([lerp(ax, bx, s / steps), lerp(ay, by, s / steps)]);
  }
}
function nearRoad(x, y, r) {
  for (const [rx, ry] of ROAD_SAMPLES) if (Math.abs(rx - x) < r && Math.abs(ry - y) < r && Math.hypot(rx - x, ry - y) < r) return true;
  return false;
}
function nearTown(x, y, r) {
  return LANDMARKS.some((l) => l.kind !== "lake" && Math.hypot(l.x - x, l.y - y) < r);
}

// Scattered nature: pines, round trees, palms, cacti, rocks, flowers, reeds.
function scatterProps() {
  const props = [];
  let guard = 0;
  while (props.length < 1150 && guard++ < 9000) {
    const x = rand(60, WORLD.w - 60), y = rand(60, WORLD.h - 60);
    const biome = biomeAt(x, y);
    if (biome === "lake" || biome === "sea") continue;
    if (nearRoad(x, y, 58) || nearTown(x, y, 120)) continue;
    let kind = "tree";
    if (biome === "pine" || biome === "snow") kind = rng() > 0.18 ? "pine" : "rock";
    else if (biome === "dune") kind = pick(["cactus", "rock", "palm", "bones"]);
    else if (biome === "marsh") kind = pick(["reed", "tree", "mushroom", "reed"]);
    else if (biome === "coast") kind = pick(["palm", "tree", "rock", "flowers"]);
    else kind = pick(["tree", "tree", "flowers", "rock", "bush", "stump"]);
    props.push({ x, y, kind, s: rand(0.75, 1.45), tone: rng(), sway: rand(0, 6.28) });
  }
  return props.sort((a, b) => a.y - b.y);
}
const PROPS = scatterProps();

// Star shards: 24 optional collectibles that reward leaving the road.
const SHARDS = [];
{
  let guard = 0;
  while (SHARDS.length < 24 && guard++ < 3000) {
    const x = rand(180, WORLD.w - 180), y = rand(160, WORLD.h - 160);
    if (biomeAt(x, y) === "sea" || nearRoad(x, y, 90)) continue;
    SHARDS.push({ x, y, taken: false, phase: rand(0, 6.28) });
  }
}

// People with names, jobs and one true thing to say about the road ahead.
const NPCS = [
  { name: "Mara the Mapmaker", role: "gives you the atlas", x: 1625, y: 1935, color: "#8c5aa8", home: [1625, 1935],
    line: "Nine beacons, one island. Light them and the salt roads glow again — start with ours, just east." },
  { name: "Old Fenwick", role: "windmill keeper", x: 1160, y: 985, color: "#3f7f8c", home: [1160, 985],
    line: "Wind's fair for Snowgate. Mind the pines — sprites nest where the road goes quiet." },
  { name: "Sister Alba", role: "Snowgate healer", x: 845, y: 520, color: "#b23a48", home: [845, 520],
    line: "Warm your hands, then climb. The summit beacon only answers a lit road behind you." },
  { name: "Captain Ilo", role: "harbor master", x: 2870, y: 2185, color: "#274c77", home: [2870, 2185],
    line: "Take my skiff when the lake is quicker than the road. F to board, mind the shallows." },
  { name: "Zafira", role: "bazaar spice-seller", x: 2990, y: 1065, color: "#d97742", home: [2990, 1065],
    line: "Scorpions guard the ruins road at dusk. A horse outruns them; a sword persuades them." },
  { name: "Pell", role: "pinewatch woodcutter", x: 665, y: 1475, color: "#5b8e7d", home: [665, 1475],
    line: "Firefly marsh glows after dark. Shards hide where the reeds grow tallest." },
  { name: "Dr. Vesper", role: "observatory astronomer", x: 2095, y: 480, color: "#4a4e8f", home: [2095, 480],
    line: "Each beacon you light bends the tide a little. The lighthouse notices. So do I." },
];

// Creatures that make the wilds between towns feel owned by someone else.
function spawnCreatures() {
  const spots = [
    ["sprite", 980, 1250], ["sprite", 760, 1680], ["sprite", 1050, 2150],
    ["scorpion", 2720, 1300], ["scorpion", 2820, 860], ["scorpion", 2580, 1450],
    ["sprite", 2260, 1720], ["wolf", 1180, 620], ["wolf", 1420, 520],
    ["sprite", 520, 2050], ["scorpion", 3180, 1320], ["wolf", 1960, 700],
  ];
  return spots.map(([kind, x, y], i) => ({
    kind, x, y, homeX: x, homeY: y, hp: kind === "wolf" ? 4 : 3,
    phase: i * 1.7, hurt: 0, alive: true, vx: 0, vy: 0,
  }));
}
