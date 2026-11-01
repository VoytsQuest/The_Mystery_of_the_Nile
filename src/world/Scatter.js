/**
 * Verteilt Palmen, Papyrus, Felsen und Gebirge automatisch und reproduzierbar
 * (fester Zufallswert). Hält Abstand zu Wegen, Stationen, Feldern, Fähren und Wasser,
 * damit kein Weg blockiert wird.
 */
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export class Placer {
  constructor(map, rivers, mask, resolvedPaths, stationPoints, ferryPoints) {
    this.map = map;
    this.rivers = rivers;
    this.mask = mask;
    this.paths = resolvedPaths;
    this.stations = stationPoints;
    this.ferries = ferryPoints;
    this.taken = [];
  }

  reserve(x, y, r) {
    this.taken.push({ x, y, r });
  }

  nearPath(x, y, clear) {
    for (const p of this.paths) {
      const pts = p.points;
      for (let i = 0; i < pts.length - 1; i++) {
        if (segDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < clear + p.width / 2) return true;
      }
    }
    return false;
  }

  /** Prüft, ob an (x,y) ein Objekt mit Radius r Platz hat */
  free(x, y, r, { pathClear = 40, stationClear = 300, water = 30 } = {}) {
    const m = this.map;
    if (x < 40 || y < 60 || x > m.width - 40 || y > m.height - 20) return false;
    if (this.mask.isBlocked(x, y) || this.mask.isBlocked(x - r * 0.6, y) || this.mask.isBlocked(x + r * 0.6, y)) return false;
    if (water && this.rivers.isWater(x, y, water)) return false;
    if (this.nearPath(x, y, pathClear + r * 0.3)) return false;
    for (const s of this.stations) if (Math.hypot(s.x - x, s.y - y) < stationClear) return false;
    for (const f of this.ferries) if (Math.hypot(f.x - x, f.y - y) < 170) return false;
    for (const fd of m.fields || []) {
      if (x > fd.x - r - 20 && x < fd.x + fd.w + r + 20 && y > fd.y - 30 && y < fd.y + fd.h + r + 40) return false;
    }
    for (const p of m.plazas || []) {
      if (((x - p.x) / (p.rx + r)) ** 2 + ((y - p.y) / (p.ry + r * 0.5)) ** 2 < 1) return false;
    }
    for (const t of this.taken) if (Math.hypot(t.x - x, t.y - y) < t.r + r) return false;
    return true;
  }

  /** Liefert die Liste der zu erzeugenden Objekte */
  generate() {
    const out = [];
    const rand = rng(4242);
    const add = (type, x, y, r, opts = {}) => {
      out.push({ type, x: Math.round(x), y: Math.round(y), ...opts });
      this.reserve(x, y, r);
    };

    // Bereits platzierte Objekte reservieren
    (this.map.objects || []).forEach((o) => this.reserve(o.x || 0, o.y, o.type.startsWith('pyramide') ? 300 : 120));

    // Palmen und Papyrus entlang der Ufer
    this.rivers.channels.forEach((c) => {
      for (let d = 60; d < c.length; d += 70) {
        const s = c.pointAt(d);
        const hw = c.at(s.y) ? c.at(s.y).hw : 120;
        [-1, 1].forEach((side) => {
          const r = rand();
          if (r < 0.5) {
            const off = hw + 80 + rand() * 120;
            const x = s.x + side * off;
            const y = s.y + (rand() - 0.5) * 40;
            if (this.free(x, y, 40, { pathClear: 30, stationClear: 230 })) add('palme', x, y, 70, { scale: 0.85 + rand() * 0.3 });
          } else if (r < 0.7) {
            const x = s.x + side * (hw + 14);
            const y = s.y + (rand() - 0.5) * 30;
            if (this.free(x, y, 30, { pathClear: 20, stationClear: 180, water: 0 })) add('papyrus', x, y, 50, { scale: 0.7 + rand() * 0.35 });
          }
        });
      }
    });

    // Seen und Oasen
    this.rivers.lakes.forEach((l) => {
      for (let a = 0; a < Math.PI * 2; a += 0.42) {
        const k = rand() > 0.5 ? 'palme' : 'papyrus';
        const pad = k === 'palme' ? 70 + rand() * 50 : 8;
        const x = l.x + Math.cos(a) * (l.rx + pad);
        const y = l.y + Math.sin(a) * (l.ry + pad * 0.7);
        if (this.free(x, y, 36, { pathClear: 20, stationClear: 160, water: k === 'palme' ? 20 : 0 })) add(k, x, y, 60, { scale: 0.8 + rand() * 0.3 });
      }
    });

    // Palmenhaine auf dem fruchtbaren Land
    for (let i = 0; i < 1400; i++) {
      const x = rand() * this.map.width;
      const y = 300 + rand() * (this.map.height - 300);
      if (this.rivers.distanceToRiver(x, y) > 760) continue;
      if (this.free(x, y, 45, { pathClear: 40, stationClear: 260 })) add('palme', x, y, 75, { scale: 0.8 + rand() * 0.35 });
    }

    // Gebirge am West- und Ostrand
    for (let y = 520; y < this.map.height - 100; y += 330 + rand() * 120) {
      [[70, 330], [3680, 3940]].forEach(([x1, x2]) => {
        const x = x1 + rand() * (x2 - x1);
        if (this.free(x, y, 120, { pathClear: 60, stationClear: 380 })) add('berg', x, y, 230, { scale: 0.7 + rand() * 0.5, flip: rand() > 0.5 });
      });
    }

    // Felsen in der Wüste
    for (let i = 0; i < 400; i++) {
      const x = rand() * this.map.width;
      const y = 400 + rand() * (this.map.height - 400);
      if (this.rivers.distanceToRiver(x, y) < 950) continue;
      if (this.free(x, y, 60, { pathClear: 50, stationClear: 320 })) add('felsen', x, y, 110, { scale: 0.6 + rand() * 0.6, flip: rand() > 0.5 });
    }
    return out;
  }
}
