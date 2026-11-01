// Symbole der 16 Lernstationen, gezeichnet auf Canvas (Gold auf Königsblau).
// Bewusst historisch passende Motive: z. B. Krummstab und Geißel statt einer europäischen Krone.

const GOLD = '#f2c75c';
const GOLD_D = '#b98a22';

function setup(ctx, w = 2.6) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = GOLD;
  ctx.fillStyle = GOLD;
  ctx.lineWidth = w;
}

export function papyrus(ctx, x, y, s) {
  setup(ctx);
  [-0.6, 0, 0.6].forEach((d, i) => {
    const tx = x + d * s;
    const ty = y - s * (i === 1 ? 0.9 : 0.6);
    ctx.beginPath();
    ctx.moveTo(x + d * s * 0.2, y + s);
    ctx.quadraticCurveTo(x + d * s * 0.4, y, tx, ty);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - s * 0.35, ty - s * 0.32);
    ctx.lineTo(tx + s * 0.35, ty - s * 0.32);
    ctx.closePath();
    ctx.fill();
  });
}

export function krummstab(ctx, x, y, s) {
  setup(ctx, 3.2);
  // Krummstab
  ctx.beginPath();
  ctx.moveTo(x - s * 0.55, y + s);
  ctx.lineTo(x - s * 0.15, y - s * 0.55);
  ctx.arc(x - s * 0.42, y - s * 0.62, s * 0.28, 0, Math.PI * 1.1, true);
  ctx.stroke();
  // Geißel
  ctx.beginPath();
  ctx.moveTo(x + s * 0.55, y + s);
  ctx.lineTo(x + s * 0.15, y - s * 0.5);
  ctx.stroke();
  ctx.lineWidth = 2;
  [0, 0.25, 0.5].forEach((o) => {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.15, y - s * 0.5);
    ctx.quadraticCurveTo(x + s * (0.55 + o), y - s * 0.6, x + s * (0.5 + o), y - s * (0.05 - o * 0.3));
    ctx.stroke();
  });
}

export function rolle(ctx, x, y, s) {
  setup(ctx);
  ctx.strokeRect(x - s * 0.7, y - s * 0.75, s * 1.4, s * 1.5);
  ctx.beginPath();
  ctx.ellipse(x - s * 0.7, y, s * 0.18, s * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + s * 0.7, y, s * 0.18, s * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  [-0.35, 0, 0.35].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.35, y + d * s);
    ctx.lineTo(x + s * 0.4, y + d * s);
    ctx.stroke();
  });
}

export function speer(ctx, x, y, s) {
  setup(ctx, 3);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.7, y + s);
  ctx.lineTo(x + s * 0.55, y - s * 0.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.85, y - s * 1.05);
  ctx.lineTo(x + s * 0.38, y - s * 0.75);
  ctx.lineTo(x + s * 0.6, y - s * 0.55);
  ctx.closePath();
  ctx.fill();
  // Schild (oben abgerundet, wie ägyptische Schilde)
  ctx.beginPath();
  ctx.moveTo(x - s * 0.55, y + s * 0.6);
  ctx.lineTo(x - s * 0.55, y - s * 0.3);
  ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.95, x + s * 0.35, y - s * 0.3);
  ctx.lineTo(x + s * 0.35, y + s * 0.6);
  ctx.closePath();
  ctx.fillStyle = '#1d2f4f';
  ctx.fill();
  ctx.stroke();
}

export function stufen(ctx, x, y, s) {
  setup(ctx, 2);
  const rows = 4;
  for (let i = 0; i < rows; i++) {
    const w = s * (0.45 + i * 0.42);
    const yy = y - s * 0.95 + i * s * 0.5;
    ctx.globalAlpha = 1 - i * 0.12;
    ctx.fillRect(x - w / 2, yy, w, s * 0.4);
  }
  ctx.globalAlpha = 1;
}

export function aehre(ctx, x, y, s) {
  setup(ctx, 2.4);
  [-0.4, 0, 0.4].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(x, y + s);
    ctx.quadraticCurveTo(x + d * s * 0.3, y, x + d * s, y - s * 0.4);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const ky = y - s * 0.4 - k * s * 0.22 + 0.2 * s;
      ctx.beginPath();
      ctx.ellipse(x + d * s - s * 0.1, ky, s * 0.1, s * 0.18, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + d * s + s * 0.1, ky, s * 0.1, s * 0.18, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function fisch(ctx, x, y, s) {
  setup(ctx);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.9, y);
  ctx.quadraticCurveTo(x - s * 0.1, y - s * 0.75, x + s * 0.55, y);
  ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.75, x - s * 0.9, y);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.45, y);
  ctx.lineTo(x + s * 1.0, y - s * 0.45);
  ctx.lineTo(x + s * 1.0, y + s * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d2f4f';
  ctx.beginPath();
  ctx.arc(x - s * 0.55, y - s * 0.08, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

export function traube(ctx, x, y, s) {
  setup(ctx, 2);
  const pts = [[0, -0.35], [-0.32, -0.35], [0.32, -0.35], [-0.16, 0], [0.16, 0], [0, 0.35], [-0.48, 0], [0.48, 0]];
  pts.forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s + s * 0.15, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.4);
  ctx.quadraticCurveTo(x + s * 0.1, y - s * 0.8, x + s * 0.4, y - s * 0.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - s * 0.35, y - s * 0.75, s * 0.32, s * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

export function waage(ctx, x, y, s) {
  setup(ctx, 2.6);
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.lineTo(x, y - s * 0.85);
  ctx.moveTo(x - s * 0.9, y - s * 0.55);
  ctx.lineTo(x + s * 0.9, y - s * 0.55);
  ctx.moveTo(x - s * 0.5, y + s);
  ctx.lineTo(x + s * 0.5, y + s);
  ctx.stroke();
  [-1, 1].forEach((side) => {
    const cx = x + side * s * 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, y - s * 0.55);
    ctx.lineTo(cx - s * 0.3, y + s * 0.1);
    ctx.moveTo(cx, y - s * 0.55);
    ctx.lineTo(cx + s * 0.3, y + s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, y + s * 0.1, s * 0.3, 0, Math.PI);
    ctx.fill();
  });
}

export function haus(ctx, x, y, s) {
  setup(ctx);
  ctx.fillRect(x - s * 0.85, y - s * 0.35, s * 1.7, s * 1.25);
  ctx.fillRect(x - s * 0.95, y - s * 0.5, s * 1.9, s * 0.2);
  ctx.fillRect(x + s * 0.2, y - s * 0.9, s * 0.55, s * 0.45);
  ctx.fillStyle = '#1d2f4f';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.25, y + s * 0.9);
  ctx.lineTo(x - s * 0.25, y + s * 0.25);
  ctx.quadraticCurveTo(x, y, x + s * 0.25, y + s * 0.25);
  ctx.lineTo(x + s * 0.25, y + s * 0.9);
  ctx.fill();
}

export function senet(ctx, x, y, s) {
  setup(ctx, 1.6);
  const w = s * 1.9;
  const h = s * 0.75;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = '#1d2f4f';
  for (let i = 1; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + (w / 10) * i, y - h / 2);
    ctx.lineTo(x - w / 2 + (w / 10) * i, y + h / 2);
    ctx.stroke();
  }
  for (let j = 1; j < 3; j++) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2 + (h / 3) * j);
    ctx.lineTo(x + w / 2, y - h / 2 + (h / 3) * j);
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  [[-0.5, -0.75], [0.1, -0.75], [0.6, -0.75]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * s - s * 0.13, y + dy * s + s * 0.2);
    ctx.quadraticCurveTo(x + dx * s, y + dy * s - s * 0.25, x + dx * s + s * 0.13, y + dy * s + s * 0.2);
    ctx.fill();
  });
}

export function pyramide(ctx, x, y, s) {
  setup(ctx);
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x - s * 1.05, y + s * 0.85);
  ctx.lineTo(x + s * 1.05, y + s * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = GOLD_D;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.1, y + s * 0.85);
  ctx.lineTo(x + s * 1.05, y + s * 0.85);
  ctx.closePath();
  ctx.fill();
}

export function anch(ctx, x, y, s) {
  setup(ctx, 3.4);
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.55, s * 0.32, s * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.75, y - s * 0.05);
  ctx.lineTo(x + s * 0.75, y - s * 0.05);
  ctx.moveTo(x, y - s * 0.12);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

export function palette(ctx, x, y, s) {
  setup(ctx, 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillRect(-s * 0.3, -s * 1.0, s * 0.6, s * 2.0);
  ctx.fillStyle = '#1d2f4f';
  ctx.beginPath();
  ctx.arc(-s * 0.1, -s * 0.72, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b0302a';
  ctx.beginPath();
  ctx.arc(s * 0.12, -s * 0.72, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d2f4f';
  ctx.fillRect(-s * 0.08, -s * 0.4, s * 0.16, s * 1.2);
  ctx.restore();
  setup(ctx, 2.4);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.3, y + s * 0.95);
  ctx.lineTo(x + s * 0.95, y - s * 0.6);
  ctx.stroke();
}

export function stern(ctx, x, y, s) {
  setup(ctx);
  const star = (cx, cy, r) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.42 : r;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  };
  star(x - s * 0.25, y + s * 0.15, s * 0.75);
  star(x + s * 0.65, y - s * 0.6, s * 0.3);
  ctx.beginPath();
  ctx.arc(x + s * 0.6, y + s * 0.55, s * 0.35, -1.9, 1.9);
  ctx.arc(x + s * 0.45, y + s * 0.55, s * 0.28, 1.6, -1.6, true);
  ctx.fill();
}

export function schale(ctx, x, y, s) {
  setup(ctx, 2.4);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.95, y);
  ctx.quadraticCurveTo(x, y + s * 1.25, x + s * 0.95, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - s * 0.3, y + s * 0.62, s * 0.6, s * 0.22);
  // Heilkraut
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.05);
  ctx.lineTo(x, y - s * 0.95);
  ctx.stroke();
  [[-1, 0.35], [1, 0.55], [-1, 0.75]].forEach(([side, t]) => {
    ctx.beginPath();
    ctx.ellipse(x + side * s * 0.25, y - s * t, s * 0.24, s * 0.1, side * -0.6, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function schloss(ctx, x, y, s) {
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#3d2412';
  ctx.fillStyle = '#c9c2b4';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.3, s * 0.5, Math.PI, 0);
  ctx.lineWidth = s * 0.22;
  ctx.strokeStyle = '#8f877a';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3d2412';
  ctx.fillRect(x - s * 0.75, y - s * 0.3, s * 1.5, s * 1.1);
  ctx.strokeRect(x - s * 0.75, y - s * 0.3, s * 1.5, s * 1.1);
  ctx.fillStyle = '#3d2412';
  ctx.beginPath();
  ctx.arc(x, y + s * 0.1, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - s * 0.06, y + s * 0.1, s * 0.12, s * 0.4);
}

export const STATION_ICONS = {
  papyrus, krummstab, rolle, speer, stufen, aehre, fisch, traube, waage, haus, senet, pyramide, anch, palette, stern, schale,
};

/** Rundes Stationsabzeichen mit Nummer, wie auf der Referenzkarte. state: open | locked | done */
export function stationBadgeTexture(scene, station, size = 84, state = 'open') {
  const key = `station-badge-${station.id}-${size}-${state}`;
  if (scene.textures.exists(key)) return key;
  const pad = 14;
  const W = size + pad * 2;
  const tex = scene.textures.createCanvas(key, W, W);
  const ctx = tex.getContext();
  const c = W / 2;
  const r = size / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = '#5a3418';
  ctx.fill();
  ctx.restore();
  const g = ctx.createLinearGradient(0, c - r, 0, c + r);
  g.addColorStop(0, '#fbe08a');
  g.addColorStop(0.5, '#d9a53a');
  g.addColorStop(1, '#8a5c14');
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  const b = ctx.createRadialGradient(c, c - r * 0.3, 2, c, c, r);
  b.addColorStop(0, '#2c4a7c');
  b.addColorStop(1, '#101b33');
  ctx.beginPath();
  ctx.arc(c, c, r - size * 0.075, 0, Math.PI * 2);
  ctx.fillStyle = b;
  ctx.fill();
  const icon = STATION_ICONS[station.icon] || papyrus;
  icon(ctx, c, c + 2, size * 0.24);

  // Nummer oben links (nicht beim Finale)
  if (typeof station.id === 'number') {
  const nr = size * 0.2;
  const nx = c - r * 0.78;
  const ny = c - r * 0.78;
  ctx.beginPath();
  ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fillStyle = '#14223d';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#f2c75c';
  ctx.stroke();
  ctx.fillStyle = '#fbf1d8';
  ctx.font = `700 ${Math.round(nr * 1.15)}px Cinzel, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(station.id), nx, ny + 1);
  }

  if (state === 'locked') {
    // Entsättigen und Schloss
    const img = ctx.getImageData(0, 0, W, W);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      d[i] = l * 0.85 + 20;
      d[i + 1] = l * 0.85 + 18;
      d[i + 2] = l * 0.85 + 16;
    }
    ctx.putImageData(img, 0, 0);
    schloss(ctx, c + r * 0.62, c + r * 0.55, size * 0.16);
  }
  if (state === 'done') {
    const hx = c + r * 0.7;
    const hy = c + r * 0.7;
    ctx.beginPath();
    ctx.arc(hx, hy, size * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = '#3f7a26';
    ctx.fill();
    ctx.strokeStyle = '#f2c75c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#fbf1d8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hx - size * 0.08, hy);
    ctx.lineTo(hx - size * 0.02, hy + size * 0.06);
    ctx.lineTo(hx + size * 0.09, hy - size * 0.07);
    ctx.stroke();
  }
  tex.refresh();
  return key;
}
