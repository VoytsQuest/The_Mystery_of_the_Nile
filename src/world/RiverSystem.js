/**
 * Gewässer der Spielwelt: Nil (Hauptstrom + Delta-Arme), Mittelmeer und Seen.
 * Die Flussläufe werden als weiche Kurven (Catmull-Rom) aus wenigen Stützpunkten
 * berechnet. Alle Ufer-, Gelände- und Kollisionsberechnungen nutzen diese Klasse.
 */

function catmullRom(points, step = 14) {
  const pts = [points[0], ...points, points[points.length - 1]];
  const out = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  const last = points[points.length - 1];
  out.push({ x: last[0], y: last[1] });
  return out;
}

class Channel {
  constructor(def) {
    this.id = def.id;
    this.samples = catmullRom(def.points);
    const [hw0, hw1] = Array.isArray(def.halfWidth) ? def.halfWidth : [def.halfWidth, def.halfWidth];
    // Länge entlang des Flusses, für Breitenverlauf und leichtes „Atmen“ der Ufer
    let dist = 0;
    this.samples.forEach((s, i) => {
      if (i) dist += Math.hypot(s.x - this.samples[i - 1].x, s.y - this.samples[i - 1].y);
      s.d = dist;
    });
    this.length = dist;
    this.samples.forEach((s, i) => {
      const t = s.d / dist;
      s.hw = (hw0 + (hw1 - hw0) * t) * (1 + 0.07 * Math.sin(s.d / 170) + 0.04 * Math.sin(s.d / 61));
      const a = this.samples[Math.max(0, i - 1)];
      const b = this.samples[Math.min(this.samples.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      // Normale (zeigt nach rechts, bezogen auf die Fließrichtung)
      s.nx = -(b.y - a.y) / len;
      s.ny = (b.x - a.x) / len;
    });
  }

  /** Umriss als Polygon. pad verbreitert, factor skaliert die Breite. */
  outline({ pad = 0, factor = 1, noise = 0 } = {}) {
    const left = [];
    const right = [];
    this.samples.forEach((s) => {
      const w = s.hw * factor + pad + (noise ? noise * (Math.sin(s.d / 140) * 0.6 + Math.sin(s.d / 47) * 0.4) : 0);
      left.push({ x: s.x - s.nx * w, y: s.y - s.ny * w });
      right.push({ x: s.x + s.nx * w, y: s.y + s.ny * w });
    });
    return left.concat(right.reverse());
  }

  /** Mittelpunkt und Halbbreite auf Höhe y (Fluss läuft überwiegend nord-südlich) */
  at(y) {
    const s = this.samples;
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i];
      const b = s[i + 1];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
        const t = (y - a.y) / (b.y - a.y);
        const x = a.x + (b.x - a.x) * t;
        const hw = a.hw + (b.hw - a.hw) * t;
        // horizontale Breite bei schräg verlaufendem Fluss
        const slope = Math.abs(a.ny) > 0.05 ? 1 / Math.abs(a.nx || 1) : 1;
        return { x, hw: hw * Math.min(slope, 2.2) };
      }
    }
    return null;
  }

  /** Abstand eines Punktes zur Flussmitte (grob, über die Stützpunkte) */
  distance(x, y) {
    let best = Infinity;
    for (let i = 0; i < this.samples.length; i += 3) {
      const s = this.samples[i];
      const d = Math.hypot(s.x - x, s.y - y) - s.hw;
      if (d < best) best = d;
    }
    return best;
  }

  pointAt(d) {
    const s = this.samples;
    const dd = ((d % this.length) + this.length) % this.length;
    for (let i = 0; i < s.length - 1; i++) {
      if (s[i + 1].d >= dd) {
        const t = (dd - s[i].d) / (s[i + 1].d - s[i].d || 1);
        return { x: s[i].x + (s[i + 1].x - s[i].x) * t, y: s[i].y + (s[i + 1].y - s[i].y) * t, nx: s[i].nx, ny: s[i].ny };
      }
    }
    return { x: s[s.length - 1].x, y: s[s.length - 1].y, nx: 0, ny: 0 };
  }
}

export class RiverSystem {
  constructor(def) {
    this.channels = def.channels.map((c) => new Channel(c));
    this.byId = Object.fromEntries(this.channels.map((c) => [c.id, c]));
    this.sea = def.sea; // { coast: [[x,y],...] } – alles nördlich der Küstenlinie ist Meer
    this.lakes = def.lakes || []; // { x, y, rx, ry }
  }

  channel(id) {
    return this.byId[id];
  }

  /** Westufer / Ostufer eines Flussarms auf Höhe y */
  banks(channelId, y) {
    const c = this.byId[channelId].at(y);
    if (!c) return null;
    return { center: c.x, west: c.x - c.hw, east: c.x + c.hw, hw: c.hw };
  }

  seaPolygon(width) {
    const coast = this.sea.coast.map(([x, y]) => ({ x, y }));
    return [{ x: -50, y: -50 }, { x: width + 50, y: -50 }, ...coast.slice().reverse()];
  }

  coastY(x) {
    const c = this.sea.coast;
    for (let i = 0; i < c.length - 1; i++) {
      if (x >= c[i][0] && x <= c[i + 1][0]) {
        const t = (x - c[i][0]) / (c[i + 1][0] - c[i][0] || 1);
        return c[i][1] + (c[i + 1][1] - c[i][1]) * t;
      }
    }
    return c[c.length - 1][1];
  }

  /** Abstand zum nächsten Flusslauf (negativ = im Wasser) */
  distanceToRiver(x, y) {
    return Math.min(...this.channels.map((c) => c.distance(x, y)));
  }

  isLake(x, y, pad = 0) {
    return this.lakes.some((l) => ((x - l.x) / (l.rx + pad)) ** 2 + ((y - l.y) / (l.ry + pad)) ** 2 <= 1);
  }

  /** Grobe Prüfung: liegt der Punkt im Wasser? */
  isWater(x, y, pad = 0) {
    if (y < this.coastY(x) + pad) return true;
    if (this.isLake(x, y, pad)) return true;
    return this.distanceToRiver(x, y) < pad;
  }
}
