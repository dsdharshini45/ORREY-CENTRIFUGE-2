import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { PlayerPod, OrbitalEntity } from "./entities.js";

const GAME_STATE = {
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  GAME_OVER: "GAME_OVER",
};

export class Game {
  constructor({ canvas, hud, overlay }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hud = hud;
    this.overlay = overlay;

    this.input = new InputManager();
    this.player = new PlayerPod();
    this.entities = [];
    this.stars = [];

    this.state = GAME_STATE.TITLE;
    this.score = 0;
    this.corePulse = 0;
    this.orbTimer = 0;
    this.hazardTimer = 0;

    this._lastTime = 0;
    this._rafId = null;
    this._loop = this._loop.bind(this);
  }

  init() {
    this.canvas.width = CONFIG.WIDTH;
    this.canvas.height = CONFIG.HEIGHT;
    this.cx = CONFIG.WIDTH / 2;
    this.cy = CONFIG.HEIGHT / 2;

    this._generateStars(75);
    this.input.init();

    this.overlay.startBtn.addEventListener("click", () => this.startNewRun());

    this._syncUI();
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  startNewRun() {
    this.player.reset();
    this.entities = [];
    this.score = 0;
    this.orbTimer = 0.4;
    this.hazardTimer = 1.0;
    this.state = GAME_STATE.PLAYING;
    this._syncUI();
  }

  _generateStars(count) {
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * CONFIG.WIDTH,
      y: Math.random() * CONFIG.HEIGHT,
      size: Math.random() * 1.8 + 0.5,
    }));
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;

    this._update(dt);
    this._render();
    this.input.endFrame();

    this._rafId = requestAnimationFrame(this._loop);
  }

  _update(dt) {
    this.corePulse += dt * 2.5;

    if (this.state !== GAME_STATE.PLAYING) {
      if (this.input.wasPressed("Space")) {
        this.startNewRun();
      }
      return;
    }

    this.player.update(dt, this.input);

    // Spawn energy orbs
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.orbTimer = CONFIG.ORB_SPAWN_INTERVAL;
      const orbCount = this.entities.filter((e) => e.type === "orb").length;
      if (orbCount < CONFIG.MAX_ORBS) {
        this._spawnEntity("orb");
      }
    }

    // Spawn centrifuge hazards
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.hazardTimer = CONFIG.HAZARD_SPAWN_INTERVAL;
      const hazardCount = this.entities.filter((e) => e.type === "hazard").length;
      if (hazardCount < CONFIG.MAX_HAZARDS) {
        this._spawnEntity("hazard");
      }
    }

    // Update entities & check collisions
    const playerPos = this.player.getPosition(this.cx, this.cy);
    for (const entity of this.entities) {
      entity.update(dt);
      const pos = entity.getPosition(this.cx, this.cy);
      const dx = pos.x - playerPos.x;
      const dy = pos.y - playerPos.y;
      const hitDist = CONFIG.PLAYER_RADIUS + entity.radius;

      if (dx * dx + dy * dy <= hitDist * hitDist) {
        if (entity.type === "orb") {
          entity.alive = false;
          this.score += CONFIG.ORB_SCORE;
        } else if (entity.type === "hazard" && this.player.invulnTimer === 0) {
          entity.alive = false;
          this.player.integrity = Math.max(
            0,
            this.player.integrity - CONFIG.HAZARD_DAMAGE
          );
          this.player.invulnTimer = 1.0;
          if (this.player.integrity <= 0) {
            this.state = GAME_STATE.GAME_OVER;
          }
        }
      }
    }

    this.entities = this.entities.filter((e) => e.alive);
    this._syncUI();
  }

  _spawnEntity(type) {
    const ringIndex = Math.floor(Math.random() * CONFIG.RING_RADII.length);
    const angle = Math.random() * Math.PI * 2;
    const direction = ringIndex % 2 === 0 ? 1 : -1;
    const baseSpeed = type === "orb" ? 0.35 : 0.75 + ringIndex * 0.15;

    this.entities.push(
      new OrbitalEntity({
        ringIndex,
        angle,
        angularSpeed: direction * baseSpeed,
        radius: type === "orb" ? 8 : 10,
        type,
      })
    );
  }

  _render() {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.COLORS.bg;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Background stars
    ctx.fillStyle = CONFIG.COLORS.star;
    for (const star of this.stars) {
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Orbital centrifuge rings
    CONFIG.RING_RADII.forEach((radius, index) => {
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = index === this.player.ringIndex ? 2.5 : 1.25;
      ctx.strokeStyle =
        index === this.player.ringIndex && this.state === GAME_STATE.PLAYING
          ? CONFIG.COLORS.ringActive
          : CONFIG.COLORS.ring;
      ctx.stroke();
    });

    // Central centrifuge core
    const pulseRadius = CONFIG.CORE_RADIUS + Math.sin(this.corePulse) * 4;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, pulseRadius + 14, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.coreGlow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.cx, this.cy, pulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.core;
    ctx.fill();

    // Entities & player
    if (this.state !== GAME_STATE.TITLE) {
      for (const entity of this.entities) {
        entity.draw(ctx, this.cx, this.cy);
      }
      this.player.draw(ctx, this.cx, this.cy);
    }
  }

  _syncUI() {
    const isPlaying = this.state === GAME_STATE.PLAYING;
    this.hud.root.classList.toggle("hidden", !isPlaying);
    this.overlay.root.classList.toggle("hidden", isPlaying);

    this.hud.score.textContent = String(this.score);
    this.hud.ring.textContent = String(this.player.ringIndex + 1);
    this.hud.integrity.textContent = `${this.player.integrity}%`;

    if (this.state === GAME_STATE.GAME_OVER) {
      this.overlay.title.textContent = "CONTAINMENT LOST";
      this.overlay.subtitle.textContent =
        "The G1519 pod sustained critical centrifuge damage.";
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "REINITIALIZE";
    } else if (this.state === GAME_STATE.TITLE) {
      this.overlay.title.textContent = "G1519: ORREY CENTRIFUGE";
      this.overlay.subtitle.textContent =
        "Shift orbital rings to collect energy cores and avoid centrifuge debris.";
      this.overlay.stats.classList.add("hidden");
      this.overlay.startBtn.textContent = "INITIALIZE";
    }
  }
}
