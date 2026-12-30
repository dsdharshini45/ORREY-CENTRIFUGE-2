export const CONFIG = {
  // Logical canvas dimensions
  WIDTH: 900,
  HEIGHT: 700,

  // Centrifuge rings (radii in pixels from center)
  RING_RADII: [95, 155, 215, 275],
  CORE_RADIUS: 42,

  // Player settings
  PLAYER_RADIUS: 11,
  PLAYER_BASE_SPEED: 1.55, // radians per second
  PLAYER_THRUST_BOOST: 1.25,
  PLAYER_START_RING: 1,
  PLAYER_START_INTEGRITY: 100,
  RING_SWITCH_COOLDOWN: 0.16, // seconds

  // Centrifuge arm controls
  ARM_ACCEL: 5.5,       // rad/s^2 from keyboard
  ARM_MAX_SPEED: 2.2,   // rad/s rotation limit
  ARM_DAMPING: 6.0,     // smoothing/friction factor
  ARM_MOUSE_MAX_STEP: 0.14, // max rad per frame when dragging

  // Spawning & difficulty
  ORB_SPAWN_INTERVAL: 1.8,
  HAZARD_SPAWN_INTERVAL: 2.2,
  MAX_ORBS: 6,
  MAX_HAZARDS: 10,
  HAZARD_DAMAGE: 25,
  ORB_SCORE: 100,

  ORE_TYPES: [
    { id: "aether", color: "#7ef2d4", rim: "#ffffff", shape: "diamond", score: 100 },
    { id: "solar", color: "#ffd54f", rim: "#fff8e1", shape: "hexagon", score: 150 },
    { id: "crimson", color: "#ff6ec7", rim: "#ffe3f4", shape: "circle", score: 200 },
  ],

  COLLECTOR_RADIUS: 303,
  COLLECTOR_ARC_HALF: 0.24, // radians half-width for matching
  CURRENT_MODE_INTERVAL: 10.0, // seconds per EBB / FLOOD cycle
  LEVEL_DURATION: 180, // seconds per level (3 minutes)
  LEVEL_TARGET_ORES: 5, // base ores required to complete level 1

  // Visual palette (Steampunk Celestial)
  COLORS: {
    bgInner: "#121a30",
    bgOuter: "#070a14",
    brassLight: "#f1cf8a",
    brass: "#c89648",
    brassDark: "#7a5320",
    copper: "#b86b43",
    core: "#ffcf70",
    coreGlow: "rgba(255, 196, 86, 0.26)",
    ring: "rgba(200, 150, 72, 0.28)",
    ringActive: "rgba(77, 208, 225, 0.7)",
    player: "#4dd0e1",
    playerGlow: "rgba(77, 208, 225, 0.45)",
    orb: "#7ef2d4",
    hazard: "#ff5c5c",
    star: "rgba(241, 228, 198, 0.55)",
  },
};
