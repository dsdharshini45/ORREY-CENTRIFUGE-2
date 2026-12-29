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

  // Spawning & difficulty
  ORB_SPAWN_INTERVAL: 1.8,
  HAZARD_SPAWN_INTERVAL: 2.2,
  MAX_ORBS: 6,
  MAX_HAZARDS: 10,
  HAZARD_DAMAGE: 25,
  ORB_SCORE: 100,

  // Visual palette
  COLORS: {
    bg: "#050811",
    core: "#ffb74d",
    coreGlow: "rgba(255, 183, 77, 0.28)",
    ring: "rgba(77, 208, 225, 0.22)",
    ringActive: "rgba(77, 208, 225, 0.55)",
    player: "#4dd0e1",
    playerGlow: "rgba(77, 208, 225, 0.45)",
    orb: "#80cbc4",
    hazard: "#ef5350",
    star: "rgba(230, 241, 255, 0.45)",
  },
};
