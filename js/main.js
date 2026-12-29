import { Game } from "./game.js";

document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");

  const hud = {
    root: document.getElementById("hud"),
    level: document.getElementById("hud-level"),
    score: document.getElementById("hud-score"),
    current: document.getElementById("hud-current"),
    time: document.getElementById("hud-time"),
    ores: document.getElementById("hud-ores"),
    integrity: document.getElementById("hud-integrity"),
    soundBtn: document.getElementById("sound-btn"),
    hint: document.getElementById("level-hint"),
  };

  const overlay = {
    root: document.getElementById("overlay"),
    title: document.getElementById("overlay-title"),
    subtitle: document.getElementById("overlay-subtitle"),
    stats: document.getElementById("overlay-stats"),
    finalScore: document.getElementById("final-score"),
    startBtn: document.getElementById("start-btn"),
  };

  const game = new Game({ canvas, hud, overlay });
  game.init();
});
