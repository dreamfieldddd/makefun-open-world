// Saltglass Atlas — the quest chain: a reason to cross the whole island,
// in an order that teaches foot, horse, boat, map and sword as you go.
"use strict";

const QUESTS = [
  { title: "The Mapmaker's Errand", giver: "Mara the Mapmaker",
    text: "Talk to Mara in Bramblewick and take the saltglass atlas.",
    target: { x: 1625, y: 1935 }, place: "Bramblewick Village", reward: "Atlas + route line" },
  { title: "First Light", giver: "Mara the Mapmaker",
    text: "Light the Village Beacon east of Bramblewick (press E).",
    target: { x: 1705, y: 1885 }, place: "Village Beacon", reward: "Beacon 1 of 9" },
  { title: "A Horse Named Miso", giver: "Old Fenwick",
    text: "Ride Miso (F) up the lantern road to Windmill Hill and light its beacon.",
    target: { x: 1285, y: 875 }, place: "Windmill Hill", reward: "Horse travel" },
  { title: "Pines and Sprites", giver: "Pell",
    text: "Cross the pinewood to Pinewatch. Sword (SPACE) keeps sprites honest.",
    target: { x: 545, y: 1335 }, place: "Pinewatch Camp", reward: "Beacon 3 of 9" },
  { title: "The Last Warm Door", giver: "Sister Alba",
    text: "Climb through Snowgate, heal at the inn, light the snow beacon.",
    target: { x: 955, y: 405 }, place: "Snowgate", reward: "Beacon 4 of 9" },
  { title: "Stars Over Salt", giver: "Dr. Vesper",
    text: "Follow the ridge east to the Glass Observatory beacon.",
    target: { x: 2235, y: 500 }, place: "Glass Observatory", reward: "Beacon 5 of 9" },
  { title: "Spice and Scorpions", giver: "Zafira",
    text: "Descend to the Dune Bazaar and light the bazaar beacon.",
    target: { x: 3115, y: 945 }, place: "Dune Bazaar", reward: "Beacon 6 of 9" },
  { title: "The Court the Lake Borrows", giver: "Captain Ilo",
    text: "Sail or ride to the Sunken Court ruins and light its beacon.",
    target: { x: 2535, y: 1545 }, place: "Sunken Court Ruins", reward: "Beacon 7 of 9" },
  { title: "Port Saffron Lights", giver: "Captain Ilo",
    text: "Light the Harbor Beacon below the Saltglass Lighthouse.",
    target: { x: 3225, y: 2075 }, place: "Port Saffron", reward: "Beacon 8 of 9" },
  { title: "The Ninth Beacon", giver: "The Atlas",
    text: "Return north and light the Summit Beacon. The whole road will glow.",
    target: { x: 1620, y: 300 }, place: "Beacon Summit", reward: "The island, relit" },
];

// Which beacon (if any) completes each quest step, by beacon id.
const QUEST_BEACON = [null, "b-village", "b-windmill", "b-pine", "b-snow",
  "b-observatory", "b-bazaar", "b-ruins", "b-harbor", "b-summit"];

function questDistanceText(player, quest) {
  const metres = Math.round(Math.hypot(player.x - quest.target.x, player.y - quest.target.y) / 10);
  const dx = quest.target.x - player.x, dy = quest.target.y - player.y;
  const compass = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : (dy > 0 ? "south" : "north");
  return metres + " m " + compass + " · " + quest.place;
}

// A short route preview: dotted lanterns from the player toward the target,
// bending through the nearest road point so it reads as a route, not a ruler.
function routeWaypoints(player, target) {
  let nearest = ROAD_SAMPLES[0], best = 1e18;
  for (const [rx, ry] of ROAD_SAMPLES) {
    const d = (rx - player.x) ** 2 + (ry - player.y) ** 2;
    if (d < best) { best = d; nearest = [rx, ry]; }
  }
  return [
    { x: player.x, y: player.y },
    { x: nearest[0], y: nearest[1] },
    { x: (nearest[0] + target.x) / 2, y: (nearest[1] + target.y) / 2 - 60 },
    { x: target.x, y: target.y },
  ];
}
