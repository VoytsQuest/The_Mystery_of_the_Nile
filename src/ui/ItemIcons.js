// Symbole für Gegenstände, Goldmünzen, Punkte und das Aufgabenbuch (auf Canvas gezeichnet).
import { STATION_ICONS } from './StationIcons.js';

const INK = '#3d2412';

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  t.refresh();
  return key;
}

/** Goldmünze mit eingeprägtem Anch – eine Spielbelohnung (siehe Hinweis im README) */
export function coinTexture(scene, size = 40) {
  return tex(scene, `coin-${size}`, size + 4, size + 4, (ctx) => {
    const c = size / 2 + 2;
    const r = size / 2;
    const g = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(0.45, '#f2c44c');
    g.addColorStop(1, '#a8711a');
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.05);
    ctx.strokeStyle = '#6e4510';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, r * 0.76, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(110,69,16,0.55)';
    ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.stroke();
    // Anch
    ctx.strokeStyle = '#8a5a14';
    ctx.lineWidth = Math.max(1.6, size * 0.08);
    ctx.beginPath();
    ctx.ellipse(c, c - r * 0.25, r * 0.17, r * 0.22, 0, 0, Math.PI * 2);
    ctx.moveTo(c - r * 0.35, c + r * 0.02);
    ctx.lineTo(c + r * 0.35, c + r * 0.02);
    ctx.moveTo(c, c - r * 0.03);
    ctx.lineTo(c, c + r * 0.5);
    ctx.stroke();
  });
}

export function starTexture(scene, size = 36) {
  return tex(scene, `star-${size}`, size + 4, size + 4, (ctx) => {
    const c = size / 2 + 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? size * 0.22 : size * 0.5;
      ctx.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#9fd3ff');
    g.addColorStop(1, '#2f6aa6');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#14223d';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawPapyrus(ctx, x, y, s) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  const g = ctx.createLinearGradient(0, y - s * 0.5, 0, y + s * 0.5);
  g.addColorStop(0, '#f6e5bb');
  g.addColorStop(1, '#d9b97a');
  ctx.fillStyle = g;
  ctx.fillRect(x - s * 0.75, y - s * 0.42, s * 1.5, s * 0.84);
  ctx.strokeRect(x - s * 0.75, y - s * 0.42, s * 1.5, s * 0.84);
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.ellipse(x + side * s * 0.75, y, s * 0.16, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a46a';
    ctx.fill();
    ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(61,36,18,0.55)';
  ctx.lineWidth = 1.6;
  [-0.18, 0, 0.18].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.45, y + d * s);
    ctx.lineTo(x + s * 0.45, y + d * s);
    ctx.stroke();
  });
  ctx.fillStyle = '#b0302a';
  ctx.fillRect(x - s * 0.06, y - s * 0.44, s * 0.12, s * 0.88);
}

function drawUdjat(ctx, x, y, s) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#2f6aa6';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.85, s * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f2c75c';
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.55, y - s * 0.05);
  ctx.quadraticCurveTo(x, y - s * 0.45, x + s * 0.55, y - s * 0.05);
  ctx.quadraticCurveTo(x, y + s * 0.25, x - s * 0.55, y - s * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#f2c75c';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.07, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y - s * 0.45);
  ctx.quadraticCurveTo(x, y - s * 0.65, x + s * 0.55, y - s * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.1, y + s * 0.12);
  ctx.lineTo(x - s * 0.18, y + s * 0.55);
  ctx.moveTo(x + s * 0.18, y + s * 0.1);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.3, x + s * 0.3, y + s * 0.55);
  ctx.stroke();
}

function drawKey(ctx, x, y, s) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#c9893a';
  ctx.beginPath();
  ctx.arc(x - s * 0.45, y, s * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(x - s * 0.15, y - s * 0.08, s * 0.95, s * 0.16);
  ctx.strokeRect(x - s * 0.15, y - s * 0.08, s * 0.95, s * 0.16);
  ctx.fillRect(x + s * 0.5, y + s * 0.08, s * 0.12, s * 0.25);
  ctx.fillRect(x + s * 0.68, y + s * 0.08, s * 0.12, s * 0.18);
  ctx.beginPath();
  ctx.arc(x - s * 0.45, y, s * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#5a3418';
  ctx.fill();
}

/** Wissensfragment: abgerissenes Papyrusstück mit dem Stationssymbol */
function drawFragment(ctx, x, y, s, station, empty) {
  ctx.save();
  ctx.beginPath();
  const pts = [[-0.8, -0.7], [-0.3, -0.85], [0.1, -0.72], [0.55, -0.88], [0.82, -0.6], [0.72, -0.1], [0.86, 0.35], [0.7, 0.82], [0.2, 0.7], [-0.25, 0.86], [-0.78, 0.7], [-0.68, 0.2], [-0.86, -0.25]];
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * s, y + py * s) : ctx.moveTo(x + px * s, y + py * s)));
  ctx.closePath();
  if (empty) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(122,90,58,0.7)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(122,90,58,0.08)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(0, y - s, 0, y + s);
  g.addColorStop(0, '#f8e9c2');
  g.addColorStop(1, '#d6b574');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#b8862f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  // Symbol in Königsblau
  ctx.save();
  ctx.translate(0, 0);
  const icon = STATION_ICONS[station.icon];
  if (icon) {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = '#1d2f4f';
    ctx.fill();
    icon(ctx, x, y, s * 0.28);
  }
  ctx.restore();
}

export function itemTexture(scene, iconName, size = 64, station = null, empty = false) {
  const key = `item-${iconName}-${station ? station.id : ''}-${size}-${empty ? 'e' : 'f'}`;
  return tex(scene, key, size, size, (ctx) => {
    const c = size / 2;
    const s = size * 0.42;
    if (iconName === 'papyrus') drawPapyrus(ctx, c, c, s);
    else if (iconName === 'udjat') drawUdjat(ctx, c, c, s);
    else if (iconName === 'schluessel') drawKey(ctx, c, c, s);
    else if (iconName === 'fragment') drawFragment(ctx, c, c, s, station, empty);
  });
}

/** Buch-Symbol für das Aufgabenbuch (HUD-Knopf) */
export function iconBook(ctx, x, y, s) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#2f6aa6';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.7);
  ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.95, x - s * 1.05, y - s * 0.75);
  ctx.lineTo(x - s * 1.05, y + s * 0.8);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.85);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.6, x + s * 1.05, y + s * 0.8);
  ctx.lineTo(x + s * 1.05, y - s * 0.75);
  ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.95, x, y - s * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f6e5bb';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.6);
  ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.8, x - s * 0.9, y - s * 0.62);
  ctx.lineTo(x - s * 0.9, y + s * 0.62);
  ctx.quadraticCurveTo(x - s * 0.45, y + s * 0.45, x, y + s * 0.68);
  ctx.quadraticCurveTo(x + s * 0.45, y + s * 0.45, x + s * 0.9, y + s * 0.62);
  ctx.lineTo(x + s * 0.9, y - s * 0.62);
  ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.8, x, y - s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.6);
  ctx.lineTo(x, y + s * 0.68);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(61,36,18,0.5)';
  ctx.lineWidth = 1.5;
  [-0.3, 0, 0.3].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.72, y + d * s);
    ctx.lineTo(x - s * 0.18, y + d * s);
    ctx.moveTo(x + s * 0.18, y + d * s);
    ctx.lineTo(x + s * 0.72, y + d * s);
    ctx.stroke();
  });
  ctx.fillStyle = '#b0302a';
  ctx.fillRect(x + s * 0.45, y - s * 0.75, s * 0.18, s * 0.75);
}

/** Alle Gegenstände inklusive der 16 Wissensfragmente */
export function buildItemCatalog(itemsData, stationsData) {
  const map = {};
  itemsData.items.forEach((it) => (map[it.id] = { ...it, kind: 'item' }));
  stationsData.forEach((st) => {
    map[`fragment-${st.id}`] = {
      id: `fragment-${st.id}`,
      name: `Wissensfragment ${st.id}: ${st.short}`,
      icon: 'fragment',
      station: st,
      kind: 'fragment',
      text: `Ein Stück der verschwundenen Schriftrolle. Es enthält das Wissen von Station ${st.id}: „${st.title}“.`,
    };
  });
  return map;
}
