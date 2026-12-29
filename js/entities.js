import { CONFIG } from "./config.js";

export function polarToCartesian(cx, cy, radius, angle) {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

export class PlayerPod {
  constructor() {
    this.reset();
  }

  reset() {
    this.ringIndex = CONFIG.PLAYER_START_RING;
    this.angle = -Math.PI / 2;
    this.radius = CONFIG.RING_RADII[this.ringIndex];
    this.integrity = CONFIG.PLAYER_START_INTEGRITY;
    this.switchCooldown = 0;
    this.invulnTimer = 0;
  }

  update(dt, input) {
    if (this.switchCooldown > 0) {
      this.switchCooldown = Math.max(0, this.switchCooldown - dt);
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Shift orbital rings inward / outward
    if (this.switchCooldown === 0) {
      if (input.wasPressed("KeyW") || input.wasPressed("ArrowUp")) {
        this.ringIndex = Math.min(
          CONFIG.RING_RADII.length - 1,
          this.ringIndex + 1
        );
        this.switchCooldown = CONFIG.RING_SWITCH_COOLDOWN;
      } else if (input.wasPressed("KeyS") || input.wasPressed("ArrowDown")) {
        this.ringIndex = Math.max(0, this.ringIndex - 1);
        this.switchCooldown = CONFIG.RING_SWITCH_COOLDOWN;
      }
    }

    // Smoothly interpolate radius toward target ring
    const targetRadius = CONFIG.RING_RADII[this.ringIndex];
    this.radius += (targetRadius - this.radius) * Math.min(1, dt * 14);

    // Angular velocity (base orbit + player thrust)
    let angularSpeed = CONFIG.PLAYER_BASE_SPEED;
    if (input.isDown("KeyD") || input.isDown("ArrowRight")) {
      angularSpeed += CONFIG.PLAYER_THRUST_BOOST;
    }
    if (input.isDown("KeyA") || input.isDown("ArrowLeft")) {
      angularSpeed -= CONFIG.PLAYER_THRUST_BOOST * 0.85;
    }

    this.angle = (this.angle + angularSpeed * dt) % (Math.PI * 2);
  }

  getPosition(cx, cy) {
    return polarToCartesian(cx, cy, this.radius, this.angle);
  }

  draw(ctx, cx, cy) {
    const pos = this.getPosition(cx, cy);
    const flicker =
      this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0;
    if (flicker) return;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(this.angle + Math.PI / 2);

    // Glow
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.playerGlow;
    ctx.fill();

    // Pod triangle
    ctx.beginPath();
    ctx.moveTo(0, -CONFIG.PLAYER_RADIUS);
    ctx.lineTo(CONFIG.PLAYER_RADIUS * 0.85, CONFIG.PLAYER_RADIUS * 0.85);
    ctx.lineTo(-CONFIG.PLAYER_RADIUS * 0.85, CONFIG.PLAYER_RADIUS * 0.85);
    ctx.closePath();
    ctx.fillStyle = CONFIG.COLORS.player;
    ctx.fill();

    ctx.restore();
  }
}

export class OrbitalEntity {
  constructor({ ringIndex, angle, angularSpeed, radius, type, ore = null }) {
    this.ringIndex = ringIndex;
    this.angle = angle;
    this.angularSpeed = angularSpeed;
    this.radius = radius;
    this.type = type; // "orb" | "hazard"
    this.ore = ore;
    this.pulse = Math.random() * Math.PI * 2;
    this.alive = true;
  }

  update(dt) {
    this.angle = (this.angle + this.angularSpeed * dt) % (Math.PI * 2);
    this.pulse += dt * 4;
  }

  getPosition(cx, cy) {
    const orbitRadius = CONFIG.RING_RADII[this.ringIndex];
    return polarToCartesian(cx, cy, orbitRadius, this.angle);
  }

  draw(ctx, cx, cy) {
    const pos = this.getPosition(cx, cy);
    ctx.save();
    ctx.translate(pos.x, pos.y);

    if (this.type === "orb") {
      const ore = this.ore || CONFIG.ORE_TYPES[0];
      const r = this.radius + Math.sin(this.pulse) * 1.2;

      ctx.fillStyle = ore.color;
      ctx.strokeStyle = ore.rim;
      ctx.lineWidth = 2;

      ctx.beginPath();
      if (ore.shape === "diamond") {
        ctx.moveTo(0, -r * 1.2);
        ctx.lineTo(r * 1.1, 0);
        ctx.lineTo(0, r * 1.2);
        ctx.lineTo(-r * 1.1, 0);
        ctx.closePath();
      } else if (ore.shape === "hexagon") {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * r * 1.1;
          const py = Math.sin(a) * r * 1.1;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      // Inner bright core for clear visibility
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = ore.rim;
      ctx.fill();
    } else {
      ctx.rotate(this.angle * 2);
      ctx.fillStyle = CONFIG.COLORS.hazard;
      ctx.fillRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
    }

    ctx.restore();
  }
}
