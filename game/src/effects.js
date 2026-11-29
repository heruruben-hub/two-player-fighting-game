// Ember Clash — hit sparks, dust, floating damage numbers and screen shake.

export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shake = 0;
  }

  burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.2,
        life: life * (0.6 + Math.random() * 0.6),
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        gravity: 0.25,
        shape: Math.random() < 0.5 ? 'spark' : 'dot',
      });
    }
  }

  hitSpark(x, y, heavy) {
    this.burst(x, y, '#ffd76a', heavy ? 26 : 16, heavy ? 7.5 : 5.5, heavy ? 26 : 18, heavy ? 6.5 : 5);
    this.burst(x, y, '#ff7a3d', heavy ? 12 : 8, heavy ? 5.5 : 4, 20, 4);
    this.burst(x, y, '#ffffff', 6, 3, 10, 2.5);
    if (heavy) this.shake = Math.max(this.shake, 7);
    else this.shake = Math.max(this.shake, 3);
  }

  blockSpark(x, y) {
    this.burst(x, y, '#7fe7ff', 10, 4, 16, 3);
    this.burst(x, y, '#ffffff', 5, 3, 12, 2);
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -Math.random() * 1.4,
        life: 22 + Math.random() * 10,
        maxLife: 30,
        size: 4 + Math.random() * 4,
        color: '#c9a37a',
        gravity: -0.02,
        shape: 'dot',
      });
    }
  }

  damageNumber(x, y, amount, blocked) {
    this.texts.push({
      x, y,
      vy: -1.6,
      life: 34,
      text: blocked ? 'BLOCK' : String(amount),
      color: blocked ? '#7fe7ff' : '#ffffff',
      size: blocked ? 15 : 20,
    });
  }

  update() {
    this.particles = this.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life--;
      return p.life > 0;
    });
    this.texts = this.texts.filter((t) => {
      t.y += t.vy;
      t.life--;
      return t.life > 0;
    });
    if (this.shake > 0) this.shake *= 0.82;
    if (this.shake < 0.3) this.shake = 0;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 14);
      ctx.font = `bold ${t.size}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,8,20,0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  shakeOffset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake,
    };
  }
}
