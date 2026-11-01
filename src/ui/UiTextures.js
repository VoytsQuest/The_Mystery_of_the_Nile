// Erzeugt die ägyptisch gestalteten UI-Grafiken (Pergament, Holz, Gold) zur Laufzeit
// als Canvas-Texturen. So bleiben die Fenster in jeder Größe scharf und es werden
// keine zusätzlichen Bilddateien benötigt. Später können sie durch gemalte Assets ersetzt werden.

export const PANEL_PAD = 18; // Rand für den Schlagschatten

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Einfacher deterministischer Zufall, damit Texturen bei jedem Start gleich aussehen
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function makeCanvas(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h));
  const ctx = tex.getContext();
  draw(ctx);
  tex.refresh();
  return key;
}

function woodFill(ctx, x, y, w, h, r, seed = 7) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#7a4822');
  g.addColorStop(0.5, '#55301a');
  g.addColorStop(1, '#3b200d');
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  // Holzmaserung
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  const rand = rng(seed);
  ctx.lineWidth = 1.2;
  for (let i = 0; i < (w + h) / 6; i++) {
    const yy = y + rand() * h;
    ctx.strokeStyle = `rgba(${rand() > 0.5 ? '25,12,4' : '150,95,50'},${0.12 + rand() * 0.15})`;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.bezierCurveTo(x + w * 0.3, yy + (rand() - 0.5) * 8, x + w * 0.7, yy + (rand() - 0.5) * 8, x + w, yy + (rand() - 0.5) * 6);
    ctx.stroke();
  }
  ctx.restore();
}

function parchmentFill(ctx, x, y, w, h, r, seed = 3) {
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.1, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
  g.addColorStop(0, '#fbf1d6');
  g.addColorStop(0.65, '#f1dfb3');
  g.addColorStop(1, '#dcbd82');
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  const rand = rng(seed);
  for (let i = 0; i < (w * h) / 220; i++) {
    ctx.fillStyle = `rgba(110,70,30,${rand() * 0.07})`;
    ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  for (let i = 0; i < 5; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * h;
    const sr = 20 + rand() * Math.min(w, h) * 0.25;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, 'rgba(180,130,60,0.08)');
    sg.addColorStop(1, 'rgba(180,130,60,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  ctx.restore();
}

function goldStroke(ctx, x, y, w, h, r, width = 3) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#fbe08a');
  g.addColorStop(0.5, '#d9a53a');
  g.addColorStop(1, '#9a6a1c');
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.stroke();
}

function dropShadow(ctx, x, y, w, h, r) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = '#2e1a0b';
  ctx.fill();
  ctx.restore();
}

function diamond(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s, cy);
  ctx.lineTo(cx, cy + s);
  ctx.lineTo(cx - s, cy);
  ctx.closePath();
  ctx.fillStyle = '#f0c85a';
  ctx.fill();
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** Pergamentfenster mit Holzrahmen und Goldkante. Textur ist (w + 2*PANEL_PAD) groß. */
export function panelTexture(scene, w, h, frame = 14) {
  const key = `ui-panel-${w}x${h}-${frame}`;
  const P = PANEL_PAD;
  return makeCanvas(scene, key, w + P * 2, h + P * 2, (ctx) => {
    dropShadow(ctx, P, P, w, h, 18);
    woodFill(ctx, P, P, w, h, 18, w + h);
    goldStroke(ctx, P + 3, P + 3, w - 6, h - 6, 15, 2.5);
    parchmentFill(ctx, P + frame, P + frame, w - frame * 2, h - frame * 2, 8, w * 3 + h);
    goldStroke(ctx, P + frame - 1, P + frame - 1, w - frame * 2 + 2, h - frame * 2 + 2, 9, 3);
    // Innerer Schatten am Pergamentrand
    ctx.save();
    rr(ctx, P + frame, P + frame, w - frame * 2, h - frame * 2, 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(90,52,24,0.35)';
    ctx.lineWidth = 6;
    rr(ctx, P + frame - 2, P + frame - 2, w - frame * 2 + 4, h - frame * 2 + 4, 10);
    ctx.stroke();
    ctx.restore();
    const c = frame / 2 + 1;
    diamond(ctx, P + c, P + c, 5);
    diamond(ctx, P + w - c, P + c, 5);
    diamond(ctx, P + c, P + h - c, 5);
    diamond(ctx, P + w - c, P + h - c, 5);
  });
}

/** Schaltflächen: 'primary' (Holz/Braun mit Gold), 'secondary' (Pergament), 'blue' (Königsblau). */
export function buttonTexture(scene, w, h, style = 'primary') {
  const key = `ui-btn-${style}-${w}x${h}`;
  const P = 10;
  return makeCanvas(scene, key, w + P * 2, h + P * 2, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(20,10,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    rr(ctx, P, P, w, h, 12);
    ctx.fillStyle = '#2e1a0b';
    ctx.fill();
    ctx.restore();
    let g;
    if (style === 'secondary') {
      parchmentFill(ctx, P, P, w, h, 12, w * 7);
    } else {
      g = ctx.createLinearGradient(0, P, 0, P + h);
      if (style === 'blue') {
        g.addColorStop(0, '#2c4a7c');
        g.addColorStop(1, '#14223d');
      } else {
        g.addColorStop(0, '#a35d2c');
        g.addColorStop(0.55, '#7d4019');
        g.addColorStop(1, '#5a2c10');
      }
      rr(ctx, P, P, w, h, 12);
      ctx.fillStyle = g;
      ctx.fill();
      // Glanz oben
      const hl = ctx.createLinearGradient(0, P, 0, P + h * 0.5);
      hl.addColorStop(0, 'rgba(255,230,180,0.28)');
      hl.addColorStop(1, 'rgba(255,230,180,0)');
      rr(ctx, P + 3, P + 3, w - 6, h * 0.5, 10);
      ctx.fillStyle = hl;
      ctx.fill();
    }
    goldStroke(ctx, P + 1.5, P + 1.5, w - 3, h - 3, 11, 3);
    rr(ctx, P + 5, P + 5, w - 10, h - 10, 8);
    ctx.strokeStyle = style === 'secondary' ? 'rgba(120,80,30,0.35)' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
}

export function nameTagTexture(scene, w, h) {
  const key = `ui-nametag-${w}x${h}`;
  return makeCanvas(scene, key, w + 8, h + 8, (ctx) => {
    const g = ctx.createLinearGradient(0, 4, 0, 4 + h);
    g.addColorStop(0, '#26406b');
    g.addColorStop(1, '#14223d');
    rr(ctx, 4, 4, w, h, 10);
    ctx.fillStyle = g;
    ctx.fill();
    goldStroke(ctx, 5, 5, w - 2, h - 2, 9, 2.5);
  });
}

/** Rundes Stationssymbol (Königsblau mit Goldring) */
export function badgeTexture(scene, size, iconFn) {
  const key = `ui-badge-${size}-${iconFn.name}`;
  return makeCanvas(scene, key, size + 16, size + 16, (ctx) => {
    const c = size / 2 + 8;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(c, c, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#5a3418';
    ctx.fill();
    ctx.restore();
    const g = ctx.createLinearGradient(0, 8, 0, 8 + size);
    g.addColorStop(0, '#fbe08a');
    g.addColorStop(0.5, '#d9a53a');
    g.addColorStop(1, '#8a5c14');
    ctx.beginPath();
    ctx.arc(c, c, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    const b = ctx.createRadialGradient(c, c - size * 0.15, 2, c, c, size / 2);
    b.addColorStop(0, '#2c4a7c');
    b.addColorStop(1, '#101b33');
    ctx.beginPath();
    ctx.arc(c, c, size / 2 - 6, 0, Math.PI * 2);
    ctx.fillStyle = b;
    ctx.fill();
    ctx.strokeStyle = '#5a3418';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    iconFn(ctx, c, c, size * 0.32);
  });
}

/** Quadratische Holzschaltfläche mit Symbol (Inventar, Karte, Einstellungen) */
export function iconButtonTexture(scene, size, iconFn) {
  const key = `ui-iconbtn-${size}-${iconFn.name}`;
  const P = 8;
  return makeCanvas(scene, key, size + P * 2, size + P * 2, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    rr(ctx, P, P, size, size, 12);
    ctx.fillStyle = '#2e1a0b';
    ctx.fill();
    ctx.restore();
    woodFill(ctx, P, P, size, size, 12, size * 13);
    goldStroke(ctx, P + 2, P + 2, size - 4, size - 4, 10, 3);
    iconFn(ctx, P + size / 2, P + size / 2, size * 0.3);
  });
}

export function softGlowTexture(scene, key = 'ui-glow', size = 128, color = '255,214,120') {
  return makeCanvas(scene, key, size, size, (ctx) => {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, `rgba(${color},0.9)`);
    g.addColorStop(0.4, `rgba(${color},0.35)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  });
}

// ------------------------------------------------------------------ Symbole
const GOLD = '#f2c75c';
const INK = '#3d2412';

export function iconBackpack(ctx, x, y, s) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  rr(ctx, x - s * 0.9, y - s * 0.7, s * 1.8, s * 1.8, s * 0.35);
  ctx.fillStyle = '#b8743a';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y - s * 0.7);
  ctx.quadraticCurveTo(x, y - s * 1.5, x + s * 0.5, y - s * 0.7);
  ctx.stroke();
  rr(ctx, x - s * 0.95, y - s * 0.75, s * 1.9, s * 0.9, s * 0.3);
  ctx.fillStyle = '#d18b4a';
  ctx.fill();
  ctx.stroke();
  rr(ctx, x - s * 0.2, y - s * 0.05, s * 0.4, s * 0.35, 3);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.stroke();
}

export function iconMap(ctx, x, y, s) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.8);
  ctx.lineTo(x - s * 0.33, y - s);
  ctx.lineTo(x + s * 0.33, y - s * 0.8);
  ctx.lineTo(x + s, y - s);
  ctx.lineTo(x + s, y + s * 0.8);
  ctx.lineTo(x + s * 0.33, y + s);
  ctx.lineTo(x - s * 0.33, y + s * 0.8);
  ctx.lineTo(x - s, y + s);
  ctx.closePath();
  ctx.fillStyle = '#f1dfb3';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.33, y - s);
  ctx.lineTo(x - s * 0.33, y + s * 0.8);
  ctx.moveTo(x + s * 0.33, y - s * 0.8);
  ctx.lineTo(x + s * 0.33, y + s);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = '#b0302a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.7, y + s * 0.5);
  ctx.quadraticCurveTo(x, y + s * 0.1, x + s * 0.55, y - s * 0.45);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#2f6aa6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.1, y + s * 0.9);
  ctx.quadraticCurveTo(x - s * 0.2, y, x + s * 0.15, y - s * 0.9);
  ctx.stroke();
}

export function iconGear(ctx, x, y, s) {
  ctx.lineJoin = 'round';
  const teeth = 8;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? s * 1.05 : s * 0.78;
    const a1 = a - Math.PI / (teeth * 2) * 0.6;
    const a2 = a + Math.PI / (teeth * 2) * 0.6;
    ctx.lineTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r);
    ctx.lineTo(x + Math.cos(a2) * r, y + Math.sin(a2) * r);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y - s, 0, y + s);
  g.addColorStop(0, '#fbe08a');
  g.addColorStop(1, '#b07b22');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, s * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#5a3418';
  ctx.fill();
  ctx.stroke();
}

export function iconSpeech(ctx, x, y, s) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  rr(ctx, x - s * 1.1, y - s * 0.85, s * 2.2, s * 1.4, s * 0.4);
  ctx.fillStyle = '#fbf1d6';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y + s * 0.5);
  ctx.lineTo(x - s * 0.75, y + s * 1.05);
  ctx.lineTo(x - s * 0.05, y + s * 0.55);
  ctx.fillStyle = '#fbf1d6';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  [-0.5, 0, 0.5].forEach((d) => {
    ctx.beginPath();
    ctx.arc(x + d * s, y - s * 0.15, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function iconNile(ctx, x, y, s) {
  // Papyrusstaude über Wellen – Symbol für das Nilufer
  ctx.lineCap = 'round';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  [-0.55, 0, 0.55].forEach((d, i) => {
    ctx.beginPath();
    ctx.moveTo(x + d * s * 0.3, y + s * 0.5);
    ctx.quadraticCurveTo(x + d * s * 0.5, y - s * 0.2, x + d * s * 1.1, y - s * (i === 1 ? 1.1 : 0.85));
    ctx.stroke();
    const tx = x + d * s * 1.1;
    const ty = y - s * (i === 1 ? 1.1 : 0.85);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - s * 0.3, ty - s * 0.35);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx, ty - s * 0.42);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + s * 0.3, ty - s * 0.35);
    ctx.stroke();
  });
  ctx.strokeStyle = '#7fb6e8';
  ctx.lineWidth = 2.4;
  [0.75, 1.1].forEach((dy) => {
    ctx.beginPath();
    for (let i = -1; i <= 1; i += 0.05) {
      const px = x + i * s * 1.1;
      const py = y + dy * s + Math.sin(i * 7) * s * 0.08;
      if (i === -1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });
}
