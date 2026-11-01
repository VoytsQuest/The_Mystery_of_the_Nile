/**
 * Tiere der Spielwelt: Verteilung auf Lebensräume (einmalig, reproduzierbar)
 * und Verhalten zur Laufzeit (umherlaufen, flüchten, schwimmen, ruhen).
 * Tiere haben keine Kollision – sie blockieren nie einen Weg.
 */

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Startpositionen aller Tiere berechnen (im WorldBuilder aufgerufen) */
export function placeAnimals(data, { map, rivers, mask, placer, ferries }) {
  const rand = rng(777);
  const out = [];
  const nearFerry = (x, y, d) => ferries.some((f) => Math.abs(f.y - y) < d && x > f.west - d && x < f.east + d);
  // Erst streng (Abstand zu Wegen, Stationen, Objekten), dann etwas lockerer versuchen
  const tryPlace = (gen, accept, r) => {
    for (const relaxed of [false, true]) {
      for (let i = 0; i < 120; i++) {
        const p = gen(relaxed);
        if (p && accept(p, relaxed)) {
          placer.reserve(p.x, p.y, r);
          return p;
        }
      }
    }
    return null;
  };
  const onLand = (p, r, opts) => !mask.isBlocked(p.x, p.y) && placer.free(p.x, p.y, r, opts);
  const channels = rivers.channels;

  data.groups.forEach((g, gi) => {
    const sp = data.species.find((s) => s.id === g.species);
    if (!sp) return;
    const r = Math.max(26, sp.height * 0.45);
    for (let n = 0; n < g.count; n++) {
      let p = null;
      if (g.habitat === 'area') {
        const [ax, ay, aw, ah] = g.area;
        p = tryPlace(
          (relaxed) => {
            const k = relaxed ? 0.25 : 0;
            return { x: ax - aw * k + rand() * aw * (1 + 2 * k), y: ay - ah * k + rand() * ah * (1 + 2 * k) };
          },
          (q, relaxed) => onLand(q, relaxed ? r * 0.6 : r, relaxed ? { pathClear: 30, stationClear: 170 } : { pathClear: 70, stationClear: 300 }),
          r * 1.6,
        );
      } else if (g.habitat === 'bank') {
        p = tryPlace(
          () => {
            const c = channels[Math.floor(rand() * channels.length)];
            const s = c.pointAt(80 + rand() * (c.length - 160));
            const at = c.at(s.y);
            const hw = at ? at.hw : 120;
            const side = rand() > 0.5 ? 1 : -1;
            return { x: s.x + side * (hw + 4 + rand() * 30), y: s.y };
          },
          (q) => q.y > 450 && !nearFerry(q.x, q.y, 260) && onLand(q, r * 0.6, { pathClear: 60, stationClear: 300, water: 0 }),
          r * 2,
        );
      } else if (g.habitat === 'water') {
        p = tryPlace(
          () => {
            const c = channels[Math.floor(rand() * channels.length)];
            const s = c.pointAt(100 + rand() * (c.length - 200));
            const at = c.at(s.y);
            const hw = at ? at.hw : 120;
            return { x: s.x + (rand() > 0.5 ? 1 : -1) * hw * (0.35 + rand() * 0.2), y: s.y };
          },
          (q) => q.y > 500 && mask.isBlocked(q.x, q.y) && mask.isBlocked(q.x, q.y + 30) && !nearFerry(q.x, q.y, 300),
          140,
        );
      } else if (g.habitat === 'lake' || g.habitat === 'lakewater') {
        const l = rivers.lakes[g.lake];
        p = tryPlace(
          () => {
            const a = rand() * Math.PI * 2;
            const k = g.habitat === 'lake' ? 1.08 + rand() * 0.35 : rand() * 0.35;
            return { x: l.x + Math.cos(a) * l.rx * k, y: l.y + Math.sin(a) * l.ry * k };
          },
          (q) => (g.habitat === 'lake' ? onLand(q, r * 0.6, { pathClear: 40, stationClear: 200, water: 0 }) : mask.isBlocked(q.x, q.y)),
          r * 1.5,
        );
      }
      if (p) out.push({ id: `${g.species}-${gi}-${n}`, species: g.species, x: Math.round(p.x), y: Math.round(p.y), habitat: g.habitat });
    }
  });
  return out;
}

const SPEED = { wander: 32, shy: 38, swim: 14, still: 0 };

/** Ein Tier in der Welt */
export class Animal {
  constructor(scene, def, species, mask) {
    this.scene = scene;
    this.def = def;
    this.species = species;
    this.mask = mask;
    this.homeX = def.x;
    this.homeY = def.y;
    this.x = def.x;
    this.y = def.y;
    this.behavior = species.behavior;
    this.swim = this.behavior === 'swim';
    this.leash = this.swim ? 90 : def.habitat === 'area' ? 170 : 60;
    this.rand = rng(Math.abs(def.x * 31 + def.y * 17) % 2147483646 + 1);
    this.state = 'idle';
    this.timer = 500 + this.rand() * 3000;
    this.walk = 0;
    this.hopY = 0;

    const tex = `animal-${species.id}`;
    this.shadow = this.swim ? null : scene.add.image(this.x, this.y, 'soft-shadow').setAlpha(0.8);
    this.sprite = scene.add.image(this.x, this.y, tex).setOrigin(0.5, 1);
    this.h = this.sprite.height;
    if (this.shadow) this.shadow.setDisplaySize(Math.min(this.sprite.width * 0.9, 220), Math.max(12, this.h * 0.16));
    if (this.swim) {
      // Nur der obere Teil schaut aus dem Wasser
      this.sprite.setCrop(0, 0, this.sprite.width, this.h * 0.58);
      this.sprite.setOrigin(0.5, 0.58);
      this.ripple = scene.add.ellipse(this.x, this.y, this.sprite.width * 0.95, 22).setStrokeStyle(3, 0xeaf6ff, 0.6);
    }
    this.sprite.setFlipX(this.rand() > 0.5);
    this.sync(0);
  }

  get displayHeight() {
    return this.swim ? this.h * 0.58 : this.h;
  }

  canStand(x, y) {
    const blocked = this.mask.isBlocked(x, y);
    return this.swim ? blocked && this.mask.isBlocked(x, y + 26) : !blocked;
  }

  pickTarget(fromX, fromY, minD, maxD, awayFrom = null) {
    for (let i = 0; i < 12; i++) {
      let a = this.rand() * Math.PI * 2;
      if (awayFrom) a = Math.atan2(fromY - awayFrom.y, fromX - awayFrom.x) + (this.rand() - 0.5) * 1.6;
      const d = minD + this.rand() * (maxD - minD);
      const tx = fromX + Math.cos(a) * d;
      const ty = fromY + Math.sin(a) * d * 0.7;
      const leash = awayFrom ? this.leash * 1.8 : this.leash;
      if (Math.hypot(tx - this.homeX, ty - this.homeY) > leash) continue;
      if (!this.canStand(tx, ty)) continue;
      return { x: tx, y: ty };
    }
    return null;
  }

  update(dt, player) {
    const pd = Math.hypot(player.x - this.x, player.y - this.y);
    // Scheue Tiere laufen weg
    if (this.behavior === 'shy' && pd < 210 && this.state !== 'flee') {
      const t = this.pickTarget(this.x, this.y, 140, 220, player);
      if (t) {
        this.target = t;
        this.state = 'flee';
      }
    }
    if (this.state === 'idle') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (SPEED[this.behavior] > 0) {
          const t = this.pickTarget(this.x, this.y, 40, 140);
          if (t) {
            this.target = t;
            this.state = 'walk';
          }
        } else if (this.species.id === 'frosch' && this.rand() > 0.5) {
          this.hop();
        } else if (this.rand() > 0.6) {
          this.sprite.setFlipX(!this.sprite.flipX);
        }
        this.timer = 1500 + this.rand() * 4500;
      }
    } else {
      const speed = this.state === 'flee' ? 150 : SPEED[this.behavior];
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const d = Math.hypot(dx, dy);
      const step = (speed * dt) / 1000;
      if (d <= step) {
        this.x = this.target.x;
        this.y = this.target.y;
        this.state = 'idle';
        this.timer = 1200 + this.rand() * 4000;
      } else {
        const nx = this.x + (dx / d) * step;
        const ny = this.y + (dy / d) * step;
        if (this.canStand(nx, ny)) {
          this.x = nx;
          this.y = ny;
          if (Math.abs(dx) > 2) this.sprite.setFlipX(dx < 0);
          this.walk += dt * (this.state === 'flee' ? 0.025 : 0.012);
        } else {
          this.state = 'idle';
          this.timer = 600;
        }
      }
    }
    this.sync(dt);
  }

  hop() {
    this.scene.tweens.add({ targets: this, hopY: { from: 0, to: -14 }, duration: 180, yoyo: true, ease: 'Sine.Out' });
  }

  sync() {
    const moving = this.state !== 'idle';
    const t = this.scene.time.now / 1000;
    let bob = moving ? -Math.abs(Math.sin(this.walk)) * 3 : 0;
    if (this.swim) bob = Math.sin(t * 1.4 + this.homeX) * 2;
    bob += this.hopY || 0;
    this.sprite.setPosition(this.x, this.y + bob);
    this.sprite.setScale(1, moving ? 1 : 1 + Math.sin(t * 2 + this.homeY) * 0.012);
    this.sprite.setDepth(this.y);
    if (this.shadow) this.shadow.setPosition(this.x, this.y - 2).setDepth(this.y - 1);
    if (this.ripple) {
      this.ripple.setPosition(this.x, this.y + 2).setDepth(this.y - 1);
      this.ripple.setScale(1 + Math.sin(t * 2) * 0.06);
    }
  }
}
