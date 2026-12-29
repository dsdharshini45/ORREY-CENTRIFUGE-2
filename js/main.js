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
    pauseBtn: document.getElementById("pause-btn"),
    hint: document.getElementById("level-hint"),
    touchControls: document.getElementById("touch-controls"),
    btnRingIn: document.getElementById("btn-ring-in"),
    btnRingOut: document.getElementById("btn-ring-out"),
  };

  const overlay = {
    root: document.getElementById("overlay"),
    title: document.getElementById("overlay-title"),
    subtitle: document.getElementById("overlay-subtitle"),
    stats: document.getElementById("overlay-stats"),
    finalScore: document.getElementById("final-score"),
    startBtn: document.getElementById("start-btn"),
    menuMain: document.getElementById("menu-main"),
    menuLevels: document.getElementById("menu-levels"),
    menuInstructions: document.getElementById("menu-instructions"),
    menuSettings: document.getElementById("menu-settings"),
    menuPause: document.getElementById("menu-pause"),
    btnLevels: document.getElementById("btn-levels"),
    btnInstructions: document.getElementById("btn-instructions"),
    btnSettings: document.getElementById("btn-settings"),
    btnLevelsBack: document.getElementById("btn-levels-back"),
    btnInstructionsBack: document.getElementById("btn-instructions-back"),
    btnSettingsBack: document.getElementById("btn-settings-back"),
    btnSettingsSound: document.getElementById("btn-settings-sound"),
    btnResume: document.getElementById("btn-resume"),
    btnRestart: document.getElementById("btn-restart"),
    btnMainMenu: document.getElementById("btn-main-menu"),
    levelPicks: document.querySelectorAll(".level-pick"),
  };

  const game = new Game({ canvas, hud, overlay });
  game.init();
});
