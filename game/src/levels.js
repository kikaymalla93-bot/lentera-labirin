// The three labyrinths of Lentera Labirin, each with its own palette,
// size, ghost count and target time, plus the difficulty modifiers.

export const LEVELS = [
  {
    name: "Taman Fajar",
    english: "Dawn Garden",
    cols: 23, rows: 19, ghosts: 2, gems: 10, targetSeconds: 100,
    theme: {
      sky: "#0b2030", floorA: "#2c5a4a", floorB: "#254e40",
      wall: "#63906e", wallTop: "#a3c9a8", wallDark: "#3d5f49",
      trim: "#c9a86a", accent: "#ffd97a", plant: "#57b06e",
      fog: "4, 18, 22", panel: "#0e2a2c",
    },
  },
  {
    name: "Kuil Batu",
    english: "Stone Temple",
    cols: 27, rows: 23, ghosts: 3, gems: 14, targetSeconds: 155,
    theme: {
      sky: "#241430", floorA: "#513d55", floorB: "#46344b",
      wall: "#9a7452", wallTop: "#cda878", wallDark: "#68492f",
      trim: "#e0b36a", accent: "#ffcf7d", plant: "#8a9a5b",
      fog: "20, 8, 28", panel: "#2a1836",
    },
  },
  {
    name: "Labirin Bulan",
    english: "Moon Labyrinth",
    cols: 31, rows: 25, ghosts: 4, gems: 18, targetSeconds: 215,
    theme: {
      sky: "#0a1030", floorA: "#33406e", floorB: "#2b3760",
      wall: "#5d6fae", wallTop: "#9db1e0", wallDark: "#3c4a7d",
      trim: "#c8d4ff", accent: "#ffe9a3", plant: "#6ea8c9",
      fog: "6, 8, 30", panel: "#141c40",
    },
  },
];

export const DIFFICULTIES = [
  { id: "mudah", label: "MUDAH", english: "Easy", ghostDelta: -1, timeScale: 1.4, heartBonus: 1 },
  { id: "normal", label: "NORMAL", english: "Normal", ghostDelta: 0, timeScale: 1.0, heartBonus: 0 },
  { id: "sulit", label: "SULIT", english: "Hard", ghostDelta: 2, timeScale: 0.75, heartBonus: 0 },
];

export function levelFor(index) {
  const base = LEVELS[index % LEVELS.length];
  const lap = Math.floor(index / LEVELS.length);
  if (lap === 0) return base;
  // After the third labyrinth the garden grows: bigger, more ghosts.
  return {
    ...base,
    name: base.name + " " + (lap + 1),
    cols: Math.min(35, base.cols + lap * 2),
    rows: Math.min(23, base.rows + lap * 2),
    ghosts: base.ghosts + lap,
    gems: base.gems + lap * 2,
    targetSeconds: Math.round(base.targetSeconds * (1 + lap * 0.25)),
  };
}
