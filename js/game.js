import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { PlayerPod, OrbitalEntity } from "./entities.js";
import { SoundManager } from "./audio.js";

const GAME_STATE = {
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  VICTORY: "VICTORY",
  GAME_OVER: "GAME_OVER",
};

export class Game {
  constructor({ canvas, hud, overlay }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hud = hud;
    this.overlay = overlay;

    this.input = new InputManager(canvas);
    this.sound = new SoundManager();
    this.player = new PlayerPod();
    this.entities = [];
    this.effects = [];
    this.stars = [];

    this.state = GAME_STATE.TITLE;
    this.score = 0;
    this.level = 1;
    this.maxUnlockedLevel = Math.min(
      5,
      Math.max(1, Number(localStorage.getItem("g1519_max_level")) || 1)
    );
    this.levelTimer = CONFIG.LEVEL_DURATION;
    this.collectedOres = 0;
    this.targetOres = CONFIG.LEVEL_TARGET_ORES;
    this.levelDamageTaken = 0;
    this.lastBonus = 0;
    this.corePulse = 0;
    this.armAngle = 0;
    this.armVelocity = 0;
    this.currentMode = "EBB";
    this.modeTimer = CONFIG.CURRENT_MODE_INTERVAL;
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

    const syncSoundLabel = () => {
      const label = this.sound.muted ? "SOUND: OFF" : "SOUND: ON";
      if (this.hud.soundBtn) this.hud.soundBtn.textContent = label;
      if (this.overlay.btnSettingsSound) this.overlay.btnSettingsSound.textContent = label;
    };

    if (this.hud.soundBtn) {
      this.hud.soundBtn.addEventListener("click", () => {
        this.sound.toggleMute();
        syncSoundLabel();
      });
    }
    if (this.overlay.btnSettingsSound) {
      this.overlay.btnSettingsSound.addEventListener("click", () => {
        this.sound.toggleMute();
        syncSoundLabel();
      });
    }
    if (this.hud.pauseBtn) {
      this.hud.pauseBtn.addEventListener("click", () => this.togglePause());
    }
    if (this.hud.btnRingIn) {
      this.hud.btnRingIn.addEventListener("click", () => {
        this.player.ringIndex = Math.max(0, this.player.ringIndex - 1);
      });
    }
    if (this.hud.btnRingOut) {
      this.hud.btnRingOut.addEventListener("click", () => {
        this.player.ringIndex = Math.min(
          CONFIG.RING_RADII.length - 1,
          this.player.ringIndex + 1
        );
      });
    }

    this.overlay.btnLevels.addEventListener("click", () => this._showMenuPanel("levels"));
    this.overlay.btnInstructions.addEventListener("click", () => this._showMenuPanel("instructions"));
    this.overlay.btnSettings.addEventListener("click", () => this._showMenuPanel("settings"));
    this.overlay.btnLevelsBack.addEventListener("click", () => this._showMenuPanel("main"));
    this.overlay.btnInstructionsBack.addEventListener("click", () => this._showMenuPanel("main"));
    this.overlay.btnSettingsBack.addEventListener("click", () => this._showMenuPanel("main"));

    this.overlay.levelPicks.forEach((btn) => {
      btn.addEventListener("click", () => {
        const lvl = Number(btn.dataset.level) || 1;
        this.startNewRun(lvl);
      });
    });

    this.overlay.btnResume.addEventListener("click", () => this.togglePause());
    this.overlay.btnRestart.addEventListener("click", () => this.startNewRun(this.level));
    this.overlay.btnMainMenu.addEventListener("click", () => {
      this.state = GAME_STATE.TITLE;
      this._showMenuPanel("main");
      this._syncUI();
    });

    this.overlay.startBtn.addEventListener("click", () => {
      if (this.state === GAME_STATE.VICTORY) {
      this.overlay.title.textContent = "ORREY MASTERED — VICTORY!";
      this.overlay.subtitle.textContent =
        "You separated all ores across all 5 levels of G1519: Orrey Centrifuge.";
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "PLAY AGAIN";
    } else if (this.state === GAME_STATE.LEVEL_COMPLETE) {
        this.startNextLevel();
      } else {
        this.startNewRun();
      }
    });

    this._syncUI();
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  _showMenuPanel(panel) {
    this.overlay.menuMain.classList.toggle("hidden", panel !== "main");
    this.overlay.menuLevels.classList.toggle("hidden", panel !== "levels");
    this.overlay.menuInstructions.classList.toggle("hidden", panel !== "instructions");
    this.overlay.menuSettings.classList.toggle("hidden", panel !== "settings");
    this.overlay.menuPause.classList.toggle("hidden", panel !== "pause");
  }

  togglePause() {
    if (this.state === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PAUSED;
      this._syncUI();
    } else if (this.state === GAME_STATE.PAUSED) {
      this.state = GAME_STATE.PLAYING;
      this._syncUI();
    }
  }

  startNewRun(startLevel = 1) {
    this.player.reset();
    this.entities = [];
    this.effects = [];
    this.score = 0;
    this.level = startLevel;
    this.levelTimer = CONFIG.LEVEL_DURATION;
    this.collectedOres = 0;
    this.targetOres = CONFIG.LEVEL_TARGET_ORES + (this.level - 1) * 2;
    this.levelDamageTaken = 0;
    this.lastBonus = 0;
    this.levelDamageTaken = 0;
    this.lastBonus = 0;
    this.currentMode = "EBB";
    this.modeTimer = CONFIG.CURRENT_MODE_INTERVAL;
    this.orbTimer = 0.4;
    this.hazardTimer = 1.0;
    this.state = GAME_STATE.PLAYING;
    this._syncUI();
  }

  startNextLevel() {
    this.player.reset();
    this.entities = [];
    this.effects = [];
    this.level += 1;
    this.levelTimer = CONFIG.LEVEL_DURATION;
    this.collectedOres = 0;
    this.targetOres = CONFIG.LEVEL_TARGET_ORES + (this.level - 1) * 2;
    this.levelDamageTaken = 0;
    this.lastBonus = 0;
    this.currentMode = "EBB";
    this.modeTimer = CONFIG.CURRENT_MODE_INTERVAL;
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

    if (this.input.wasPressed("Escape") || this.input.wasPressed("KeyP")) {
      if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.PAUSED) {
        this.togglePause();
        return;
      }
    }

    if (this.state !== GAME_STATE.PLAYING) {
      if (this.state === GAME_STATE.VICTORY) {
        if (Math.random() < 0.25) {
          const ore =
            CONFIG.ORE_TYPES[Math.floor(Math.random() * CONFIG.ORE_TYPES.length)];
          const a = Math.random() * Math.PI * 2;
          const r = 60 + Math.random() * 220;
          this.effects.push({
            x: this.cx + Math.cos(a) * r,
            y: this.cy + Math.sin(a) * r,
            color: ore.color,
            life: 0.9,
            maxLife: 0.9,
          });
        }
        for (const fx of this.effects) fx.life -= dt;
        this.effects = this.effects.filter((fx) => fx.life > 0);
      }
      if (this.input.wasPressed("Space")) {
        if (this.state === GAME_STATE.VICTORY) {
      this.overlay.title.textContent = "ORREY MASTERED — VICTORY!";
      this.overlay.subtitle.textContent =
        "You separated all ores across all 5 levels of G1519: Orrey Centrifuge.";
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "PLAY AGAIN";
    } else if (this.state === GAME_STATE.LEVEL_COMPLETE) {
          this.startNextLevel();
        } else {
          this.startNewRun();
        }
      }
      return;
    }

    // Level countdown timer
    this.levelTimer = Math.max(0, this.levelTimer - dt);
    if (this.levelTimer <= 0) {
      this.state = GAME_STATE.GAME_OVER;
      this._syncUI();
      return;
    }

    this.player.update(dt, this.input);
    const armDelta = this._updateCentrifugeArms(dt);

    // Update EBB / FLOOD current mode (faster cycle on Level 4+)
    const modeInterval = this.level >= 4 ? 7.0 : CONFIG.CURRENT_MODE_INTERVAL;
    this.modeTimer -= dt;
    if (this.modeTimer <= 0) {
      this.modeTimer = modeInterval;
      this.currentMode = this.currentMode === "EBB" ? "FLOOD" : "EBB";
      const dir = this.currentMode === "EBB" ? 1 : -1;
      for (const entity of this.entities) {
        if (entity.type === "orb") {
          entity.angularSpeed = Math.abs(entity.angularSpeed) * dir;
        }
      }
    }

    // Spawn energy orbs
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.orbTimer = CONFIG.ORB_SPAWN_INTERVAL;
      const orbCount = this.entities.filter((e) => e.type === "orb").length;
      if (orbCount < CONFIG.MAX_ORBS) {
        this._spawnEntity("orb");
      }
    }

    // Spawn centrifuge hazards (skip on Level 1; keep manageable on Level 2)
    if (this.level > 1) {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        this.hazardTimer = CONFIG.HAZARD_SPAWN_INTERVAL;
        const maxHazards = this.level === 2 ? 3 : 5;
        const hazardCount = this.entities.filter((e) => e.type === "hazard").length;
        if (hazardCount < maxHazards) {
          this._spawnEntity("hazard");
        }
      }
    }

    // Update entities & check collisions
    const playerPos = this.player.getPosition(this.cx, this.cy);
    const outerRingIndex = CONFIG.RING_RADII.length - 1;

    for (const entity of this.entities) {
      if (!entity.alive) continue;
      entity.update(dt);
      if (entity.type === "orb") {
        // Ores respond smoothly to the centrifuge's rotation
        entity.angle = (entity.angle + armDelta * 0.65) % (Math.PI * 2);
      }

      // Check if an ore on the outermost ring reaches its matching outer collector
      if (entity.type === "orb" && entity.ore && entity.ringIndex === outerRingIndex) {
        const activeOres = this._getActiveOreTypes();
        const oreIndex = activeOres.findIndex((o) => o.id === entity.ore.id);
        if (oreIndex !== -1) {
          const collectorAngle = (oreIndex * Math.PI * 2) / activeOres.length;
          let diff = entity.angle - collectorAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= CONFIG.COLLECTOR_ARC_HALF) {
            entity.alive = false;
            this.score += entity.ore.score * 2;
            this.collectedOres += 1;
            const cx = this.cx + Math.cos(collectorAngle) * CONFIG.COLLECTOR_RADIUS;
            const cy = this.cy + Math.sin(collectorAngle) * CONFIG.COLLECTOR_RADIUS;
            this.effects.push({ x: cx, y: cy, color: entity.ore.color, life: 0.55, maxLife: 0.55 });
            this.sound.playCollect();
            if (this.collectedOres >= this.targetOres) {
              const timeBonus = Math.round(this.levelTimer) * 20;
              const accuracyBonus = this.levelDamageTaken === 0 ? 500 : 0;
              this.lastBonus = timeBonus + accuracyBonus;
              this.score += this.lastBonus;
              this.sound.playLevelComplete();
              if (this.level < 5 && this.level + 1 > this.maxUnlockedLevel) {
                this.maxUnlockedLevel = this.level + 1;
                localStorage.setItem(
                  "g1519_max_level",
                  String(this.maxUnlockedLevel)
                );
              }
              this.state =
                this.level >= 5 ? GAME_STATE.VICTORY : GAME_STATE.LEVEL_COMPLETE;
            }
            continue;
          }
        }
      }

      const pos = entity.getPosition(this.cx, this.cy);
      const dx = pos.x - playerPos.x;
      const dy = pos.y - playerPos.y;
      const hitDist = CONFIG.PLAYER_RADIUS + entity.radius;

      if (dx * dx + dy * dy <= hitDist * hitDist) {
        if (entity.type === "orb") {
          entity.alive = false;
          this.score += entity.ore ? entity.ore.score : CONFIG.ORB_SCORE;
        } else if (entity.type === "hazard" && this.player.invulnTimer === 0) {
          entity.alive = false;
          this.levelDamageTaken += 1;
          this.sound.playMistake();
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
    for (const fx of this.effects) {
      fx.life -= dt;
    }
    this.effects = this.effects.filter((fx) => fx.life > 0);
    this._syncUI();
  }

  _updateCentrifugeArms(dt) {
    // Keyboard arrow / A-D rotation control
    let accel = 0;
    if (this.input.isDown("ArrowRight") || this.input.isDown("KeyD")) {
      accel += CONFIG.ARM_ACCEL;
    }
    if (this.input.isDown("ArrowLeft") || this.input.isDown("KeyA")) {
      accel -= CONFIG.ARM_ACCEL;
    }

    if (accel !== 0) {
      this.armVelocity += accel * dt;
    } else {
      // Smooth mechanical damping when no key is held
      this.armVelocity *= Math.max(0, 1 - CONFIG.ARM_DAMPING * dt);
    }

    // Clamp angular velocity to prevent uncontrolled spinning
    this.armVelocity = Math.max(
      -CONFIG.ARM_MAX_SPEED,
      Math.min(CONFIG.ARM_MAX_SPEED, this.armVelocity)
    );
    const autoDrift = this.level >= 3 ? 0.28 * dt : 0;
    let armDelta = this.armVelocity * dt + autoDrift;

    // Mouse drag control around the center
    if (this.input.pointerDown) {
      const prevA = Math.atan2(
        this.input.prevPointerY - this.cy,
        this.input.prevPointerX - this.cx
      );
      const currA = Math.atan2(
        this.input.pointerY - this.cy,
        this.input.pointerX - this.cx
      );
      let delta = currA - prevA;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;

      delta = Math.max(
        -CONFIG.ARM_MOUSE_MAX_STEP,
        Math.min(CONFIG.ARM_MOUSE_MAX_STEP, delta)
      );
      armDelta += delta;
    }

    this.armAngle = (this.armAngle + armDelta) % (Math.PI * 2);
    return armDelta;
  }

  _getActiveOreTypes() {
    if (this.level === 2) return CONFIG.ORE_TYPES.slice(0, 2);
    return CONFIG.ORE_TYPES;
  }

  _spawnEntity(type) {
    const ringIndex = Math.floor(Math.random() * CONFIG.RING_RADII.length);
    const angle = Math.random() * Math.PI * 2;
    const direction =
      type === "orb"
        ? this.currentMode === "EBB"
          ? 1
          : -1
        : ringIndex % 2 === 0
        ? 1
        : -1;
    const baseSpeed =
      type === "orb"
        ? 0.35 + (this.level - 1) * 0.12
        : 0.75 + ringIndex * 0.15;

    const activeOres = this._getActiveOreTypes();
    const ore =
      type === "orb"
        ? activeOres[Math.floor(Math.random() * activeOres.length)]
        : null;

    this.entities.push(
      new OrbitalEntity({
        ringIndex,
        angle,
        angularSpeed: direction * baseSpeed,
        radius: type === "orb" ? 8 : 10,
        type,
        ore,
      })
    );
  }

  _render() {
    const ctx = this.ctx;

    // 1. Deep celestial backdrop gradient
    const bgGrad = ctx.createRadialGradient(
      this.cx,
      this.cy,
      30,
      this.cx,
      this.cy,
      CONFIG.WIDTH * 0.65
    );
    bgGrad.addColorStop(0, CONFIG.COLORS.bgInner);
    bgGrad.addColorStop(1, CONFIG.COLORS.bgOuter);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // 2. Subtle starfield
    ctx.fillStyle = CONFIG.COLORS.star;
    for (const star of this.stars) {
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // 3. Decorative background brass gears & celestial planets (kept low-contrast)
    this._drawPlanetaryDecor(ctx);
    this._drawGear(ctx, 92, 92, 54, 12, this.corePulse * 0.12, 0.16);
    this._drawGear(ctx, CONFIG.WIDTH - 96, CONFIG.HEIGHT - 96, 62, 14, -this.corePulse * 0.1, 0.16);
    this._drawGear(ctx, CONFIG.WIDTH - 84, 108, 36, 10, this.corePulse * 0.18, 0.14);

    // 4. Brass orrery rings
    CONFIG.RING_RADII.forEach((radius, index) => {
      const isActive =
        index === this.player.ringIndex && this.state === GAME_STATE.PLAYING;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      ctx.strokeStyle = isActive
        ? CONFIG.COLORS.ringActive
        : CONFIG.COLORS.ring;
      ctx.stroke();
    });

    // 4.5 Outer collector rings for separated ores
    this._drawOuterCollectors(ctx);

    // 5. Central mechanical centrifuge
    this._drawCentralCentrifuge(ctx);

    // 6. Gameplay entities & player (high contrast)
    if (this.state !== GAME_STATE.TITLE) {
      for (const entity of this.entities) {
        entity.draw(ctx, this.cx, this.cy);
      }
      this.player.draw(ctx, this.cx, this.cy);
      this._drawSuccessEffects(ctx);
    }
  }

  _drawOuterCollectors(ctx) {
    const activeOres = this._getActiveOreTypes();
    activeOres.forEach((ore, index) => {
      const angle = (index * Math.PI * 2) / activeOres.length;
      const startA = angle - CONFIG.COLLECTOR_ARC_HALF;
      const endA = angle + CONFIG.COLLECTOR_ARC_HALF;

      ctx.save();
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, CONFIG.COLLECTOR_RADIUS, startA, endA);
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.strokeStyle = ore.color;
      ctx.stroke();

      // Collector node indicator
      const nx = this.cx + Math.cos(angle) * CONFIG.COLLECTOR_RADIUS;
      const ny = this.cy + Math.sin(angle) * CONFIG.COLLECTOR_RADIUS;
      ctx.beginPath();
      ctx.arc(nx, ny, 7, 0, Math.PI * 2);
      ctx.fillStyle = ore.rim;
      ctx.fill();
      ctx.restore();
    });
  }

  _drawSuccessEffects(ctx) {
    for (const fx of this.effects) {
      const t = 1 - fx.life / fx.maxLife;
      const radius = 12 + t * 34;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = fx.color;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPlanetaryDecor(ctx) {
    // Ringed brass-copper planet in bottom-left
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.translate(105, CONFIG.HEIGHT - 105);

    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.copper;
    ctx.fill();

    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 11, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = CONFIG.COLORS.brassLight;
    ctx.stroke();
    ctx.restore();

    // Small moonlet in top-right
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(CONFIG.WIDTH - 140, 82, 13, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.brassLight;
    ctx.fill();
    ctx.restore();
  }

  _drawGear(ctx, x, y, radius, teeth, angle, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);

    const innerR = radius * 0.78;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = CONFIG.COLORS.brass;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.bgOuter;
    ctx.fill();
    ctx.restore();
  }

  _drawCentralCentrifuge(ctx) {
    const pulseRadius = CONFIG.CORE_RADIUS + Math.sin(this.corePulse) * 3;
    const armCount = this.level === 1 ? 1 : this.level === 2 ? 3 : 4;
    const armAngleOffset = this.armAngle;
    const outerArmRadius = CONFIG.RING_RADII[1];

    // Rotating planetary arms & mechanical connections
    ctx.save();
    for (let i = 0; i < armCount; i++) {
      const angle = armAngleOffset + (i * Math.PI * 2) / armCount;
      const midX = this.cx + Math.cos(angle) * CONFIG.RING_RADII[0];
      const midY = this.cy + Math.sin(angle) * CONFIG.RING_RADII[0];
      const endX = this.cx + Math.cos(angle) * outerArmRadius;
      const endY = this.cy + Math.sin(angle) * outerArmRadius;

      // Mechanical arm strut
      ctx.beginPath();
      ctx.moveTo(this.cx, this.cy);
      ctx.lineTo(endX, endY);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(122, 83, 32, 0.7)";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.cx, this.cy);
      ctx.lineTo(endX, endY);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(241, 207, 138, 0.55)";
      ctx.stroke();

      // Clearly visible rotation/pivot points on the arm
      this._drawPivotPoint(ctx, midX, midY, 5.5);
      this._drawPivotPoint(ctx, endX, endY, 7);
    }
    ctx.restore();

    // Outer rotating brass gear
    this._drawGear(
      ctx,
      this.cx,
      this.cy,
      CONFIG.CORE_RADIUS + 20,
      16,
      this.corePulse * 0.25,
      0.6
    );

    // Warm aether glow
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, pulseRadius + 14, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.coreGlow;
    ctx.fill();

    // Brass bezel
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, pulseRadius + 4, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.brassDark;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = CONFIG.COLORS.brassLight;
    ctx.stroke();

    // Glowing core
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, pulseRadius - 4, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.core;
    ctx.fill();

    // Central rotation pivot pin
    this._drawPivotPoint(ctx, this.cx, this.cy, 6);
  }

  _drawPivotPoint(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.brass;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = CONFIG.COLORS.brassLight;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.bgOuter;
    ctx.fill();
  }

  _syncUI() {
    const isPlaying = this.state === GAME_STATE.PLAYING;
    this.hud.root.classList.toggle("hidden", !isPlaying);
    this.overlay.root.classList.toggle("hidden", isPlaying);
    if (this.hud.touchControls) {
      this.hud.touchControls.classList.toggle("hidden", !isPlaying);
    }

    if (this.overlay.levelPicks) {
      this.overlay.levelPicks.forEach((btn) => {
        const lvl = Number(btn.dataset.level) || 1;
        btn.disabled = lvl > this.maxUnlockedLevel;
      });
    }
    if (this.hud.hint) {
      const isWarning = isPlaying && this.modeTimer <= 2.5;
      const showHint = isWarning || (isPlaying && this.level >= 1 && this.level <= 4);
      this.hud.hint.classList.toggle("hidden", !showHint);
      this.hud.hint.classList.toggle("warning", isWarning);

      if (isWarning) {
        const nextMode = this.currentMode === "EBB" ? "FLOOD" : "EBB";
        this.hud.hint.textContent = `WARNING: CURRENT REVERSING TO ${nextMode} IN ${Math.ceil(
          this.modeTimer
        )}s!`;
      } else if (this.level === 4) {
        this.hud.hint.textContent =
          "LEVEL 4: Alternating Ebb & Flood currents — adjust centrifuge alignment on each shift!";
      } else if (this.level === 3) {
        this.hud.hint.textContent =
          "LEVEL 3: Adjust alignment as the 4-arm centrifuge drifts and avoid mechanical obstacles!";
      } else if (this.level === 2) {
        this.hud.hint.textContent =
          "LEVEL 2: Guide each ore type (Aether & Solar) to its matching collector ring!";
      } else if (this.level === 1) {
        this.hud.hint.innerHTML =
          "LEVEL 1: Use <kbd>←</kbd>/<kbd>→</kbd> or drag to rotate the arm. Guide ores into matching outer collector rings!";
      }
    }

    this.hud.level.textContent = String(this.level);
    this.hud.score.textContent = String(this.score);
    this.hud.current.textContent = this.currentMode;
    this.hud.current.classList.toggle("mode-flood", this.currentMode === "FLOOD");
    this.hud.time.textContent = `${Math.ceil(this.levelTimer)}s`;
    this.hud.ores.textContent = `${this.collectedOres}/${this.targetOres}`;
    this.hud.integrity.textContent = `${this.player.integrity}%`;

    if (this.state === GAME_STATE.PAUSED) {
      this.overlay.title.textContent = "PAUSED";
      this.overlay.subtitle.textContent = `Level ${this.level} — Centrifuge halted.`;
      this.overlay.stats.classList.add("hidden");
      this._showMenuPanel("pause");
    } else if (this.state === GAME_STATE.VICTORY) {
      this._showMenuPanel("main");
      this.overlay.title.textContent = "ORREY MASTERED — VICTORY!";
      this.overlay.subtitle.textContent =
        "You separated all ores across all 5 levels of G1519: Orrey Centrifuge.";
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "PLAY AGAIN";
    } else if (this.state === GAME_STATE.LEVEL_COMPLETE) {
      this._showMenuPanel("main");
      this.overlay.title.textContent = `LEVEL ${this.level} COMPLETE`;
      this.overlay.subtitle.textContent =
        `All required ores separated! Speed & accuracy bonus: +${this.lastBonus} pts.`;
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "NEXT LEVEL";
    } else if (this.state === GAME_STATE.GAME_OVER) {
      this._showMenuPanel("main");
      this.overlay.title.textContent =
        this.levelTimer <= 0 ? "TIME EXPIRED" : "CONTAINMENT LOST";
      this.overlay.subtitle.textContent =
        this.levelTimer <= 0
          ? "The centrifuge cycle ended before all required ores were collected."
          : "The G1519 pod sustained critical centrifuge damage.";
      this.overlay.stats.classList.remove("hidden");
      this.overlay.finalScore.textContent = String(this.score);
      this.overlay.startBtn.textContent = "REINITIALIZE";
    } else if (this.state === GAME_STATE.TITLE) {
      this.overlay.title.textContent = "G1519: ORREY CENTRIFUGE";
      this.overlay.subtitle.textContent =
        "Shift orbital rings to collect energy cores and avoid centrifuge debris.";
      this.overlay.stats.classList.add("hidden");
      this.overlay.startBtn.textContent = "PLAY";
    }
  }
}
