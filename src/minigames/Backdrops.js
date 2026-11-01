/**
 * Kulissen der Stationsszenen (1280 × 720), gemalt auf Canvas im Stil der Spielwelt.
 * Orientiert an den Referenzbildern: Thronsaal (Level 2), Schreibstube (Level 3), Militärlager (Level 4).
 */
import { drawGlyphColumn } from '../world/Hieroglyphs.js';

const W = 1280;
const H = 720;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function canvasTex(scene, key, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, W, H);
  const ctx = t.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  t.refresh();
  return key;
}

function sky(ctx, h = 260) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5aa6dc');
  g.addColorStop(0.7, '#a9d4ee');
  g.addColorStop(1, '#f3dcae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
}

function mountains(ctx, base, seed) {
  [[base, 80, '#d9a873'], [base + 18, 52, '#c88f58']].forEach(([b, amp, color], k) => {
    const r = rng(seed + k);
    ctx.beginPath();
    ctx.moveTo(0, b + 60);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, b - amp * (0.4 + 0.6 * Math.abs(Math.sin(x / 210 + seed + k))) - r() * amp * 0.25);
    ctx.lineTo(W, b + 60);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
}

/** Lotussäule mit bemaltem Kapitell */
function column(ctx, x, top, bottom, w, scene = null, seed = 1) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#c9a46a');
  g.addColorStop(0.45, '#f1dcb0');
  g.addColorStop(1, '#a8834e');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.fillRect(x - w / 2, top + 60, w, bottom - top - 60);
  ctx.strokeRect(x - w / 2, top + 60, w, bottom - top - 60);
  // Bänder
  [[top + 74, '#2f6aa6'], [top + 86, '#b0302a'], [top + 98, '#e0b043']].forEach(([y, c]) => {
    ctx.fillStyle = c;
    ctx.fillRect(x - w / 2, y, w, 8);
  });
  // Kapitell (offene Papyrusblüte)
  ctx.beginPath();
  ctx.moveTo(x - w / 2, top + 62);
  ctx.quadraticCurveTo(x - w * 0.95, top + 20, x - w * 0.85, top);
  ctx.lineTo(x + w * 0.85, top);
  ctx.quadraticCurveTo(x + w * 0.95, top + 20, x + w / 2, top + 62);
  ctx.closePath();
  const cg = ctx.createLinearGradient(0, top, 0, top + 62);
  cg.addColorStop(0, '#5e9a3a');
  cg.addColorStop(1, '#2f6aa6');
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,210,120,0.8)';
  ctx.lineWidth = 2;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * w * 0.11, top + 60);
    ctx.lineTo(x + k * w * 0.25, top + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8cf9a';
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.fillRect(x - w * 0.95, top - 16, w * 1.9, 16);
  ctx.strokeRect(x - w * 0.95, top - 16, w * 1.9, 16);
  // Hieroglyphen von oben nach unten (Thronsaal) oder einfache eingeritzte Zeichen
  if (scene) {
    drawGlyphColumn(scene, ctx, { x: x - w * 0.36, y: top + 112, w: w * 0.72, h: bottom - top - 130 }, { seed, face: x < W / 2 ? 'R' : 'L', alpha: 0.92 });
    return;
  }
  ctx.strokeStyle = 'rgba(120,80,40,0.55)';
  ctx.lineWidth = 2;
  for (let y = top + 120; y < bottom - 30; y += 34) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.moveTo(x - 8, y + 14);
    ctx.lineTo(x + 8, y + 14);
    ctx.stroke();
  }
}

function frieze(ctx, y, h) {
  const colors = ['#2f6aa6', '#b0302a', '#e0b043', '#3f7a26'];
  for (let x = 0; x < W; x += 24) {
    ctx.fillStyle = colors[(x / 24) % 4];
    ctx.fillRect(x, y, 22, h);
  }
  ctx.fillStyle = '#3d2412';
  ctx.fillRect(0, y - 3, W, 3);
  ctx.fillRect(0, y + h, W, 3);
}

function floorTiles(ctx, top, c1, c2) {
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);
  ctx.strokeStyle = 'rgba(90,60,30,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = top + Math.pow(i / 8, 1.6) * (H - top);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let i = -12; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 60, top);
    ctx.lineTo(640 + i * 150, H);
    ctx.stroke();
  }
}

/** Level 2: Thronsaal im Königspalast */
export function paintThroneRoom(scene) {
  return canvasTex(scene, 'bd-thronsaal', (ctx) => {
    // Rückwand
    const wall = ctx.createLinearGradient(0, 0, 0, 470);
    wall.addColorStop(0, '#e9cf9c');
    wall.addColorStop(1, '#cfa66a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, 480);
    // Wandbilder (Prozession) als Schattenrisse
    ctx.fillStyle = 'rgba(122,74,36,0.25)';
    for (let x = 30; x < W; x += 70) {
      ctx.beginPath();
      ctx.arc(x + 16, 200, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 8, 210, 16, 46);
      ctx.fillRect(x + 6, 256, 6, 30);
      ctx.fillRect(x + 20, 256, 6, 30);
    }
    frieze(ctx, 120, 16);
    frieze(ctx, 316, 12);
    // Fensteröffnungen mit Blick auf Himmel und Palmen
    [[360, 140], [920, 140]].forEach(([x, y]) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y + 20, 160, 150);
      ctx.clip();
      sky(ctx, 400);
      mountains(ctx, y + 150, 4);
      ctx.restore();
      ctx.strokeStyle = '#3d2412';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y + 20, 160, 150);
    });
    // Säulen
    [60, 290, 560, 790, 1040, 1250].forEach((x, i) => column(ctx, x, 70, 520, 64, scene, i + 1));
    // Boden mit rotem Teppich
    floorTiles(ctx, 480, '#e2c58f', '#c9a064');
    ctx.fillStyle = '#9c2a22';
    ctx.beginPath();
    ctx.moveTo(560, 520);
    ctx.lineTo(720, 520);
    ctx.lineTo(820, H);
    ctx.lineTo(460, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e0b043';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Podest mit Stufen
    for (let i = 0; i < 4; i++) {
      const y = 430 + i * 24;
      const w = 360 + i * 60;
      ctx.fillStyle = i % 2 ? '#e7cf9e' : '#d8b97f';
      ctx.fillRect(640 - w / 2, y, w, 24);
      ctx.strokeStyle = '#3d2412';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(640 - w / 2, y, w, 24);
    }
    ctx.fillStyle = '#9c2a22';
    ctx.fillRect(560, 430, 160, 96);
  });
}

/** Thron (eigene Textur, damit der Pharao davor stehen kann) */
export function paintThrone(scene) {
  if (scene.textures.exists('bd-thron')) return 'bd-thron';
  const t = scene.textures.createCanvas('bd-thron', 200, 230);
  const ctx = t.getContext();
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  const gold = ctx.createLinearGradient(0, 0, 0, 230);
  gold.addColorStop(0, '#fbe08a');
  gold.addColorStop(1, '#b07b22');
  // Rückenlehne
  ctx.fillStyle = gold;
  ctx.fillRect(40, 10, 120, 150);
  ctx.strokeRect(40, 10, 120, 150);
  ctx.fillStyle = '#1d2f4f';
  ctx.fillRect(54, 24, 92, 122);
  ctx.strokeStyle = '#e0b043';
  ctx.lineWidth = 3;
  for (let y = 36; y < 140; y += 18) {
    ctx.beginPath();
    ctx.moveTo(62, y);
    ctx.lineTo(138, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#3d2412';
  // Sitz und Beine (Löwenfüße)
  ctx.fillStyle = gold;
  ctx.fillRect(24, 150, 152, 26);
  ctx.strokeRect(24, 150, 152, 26);
  [36, 150].forEach((x) => {
    ctx.fillRect(x, 176, 16, 46);
    ctx.strokeRect(x, 176, 16, 46);
    ctx.beginPath();
    ctx.ellipse(x + 8, 222, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  // Armlehnen
  ctx.fillRect(14, 120, 24, 40);
  ctx.strokeRect(14, 120, 24, 40);
  ctx.fillRect(162, 120, 24, 40);
  ctx.strokeRect(162, 120, 24, 40);
  t.refresh();
  return 'bd-thron';
}

/** Federfächer auf einem Stab */
export function paintFan(scene) {
  if (scene.textures.exists('bd-faecher')) return 'bd-faecher';
  const t = scene.textures.createCanvas('bd-faecher', 120, 300);
  const ctx = t.getContext();
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#8a5a2c';
  ctx.fillRect(56, 70, 8, 228);
  ctx.strokeRect(56, 70, 8, 228);
  for (let i = -5; i <= 5; i++) {
    const a = -Math.PI / 2 + i * 0.22;
    ctx.save();
    ctx.translate(60, 84);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -40, 13, 42, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#f1ead8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#e0b043';
  ctx.beginPath();
  ctx.arc(60, 84, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  t.refresh();
  return 'bd-faecher';
}

/** Level 3: Schreibstube und Hof des Verwaltungshauses */
export function paintOffice(scene) {
  return canvasTex(scene, 'bd-verwaltung', (ctx) => {
    sky(ctx, 330);
    mountains(ctx, 240, 9);
    // Nil in der Ferne
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(560, 250, 720, 40);
    ctx.fillStyle = '#3f95cf';
    ctx.fillRect(560, 270, 720, 34);
    // Hof zwischen Nilufer und Schreibstube (sandiger Boden bis zum Fußboden)
    const yard = ctx.createLinearGradient(0, 300, 0, 482);
    yard.addColorStop(0, '#e2c088');
    yard.addColorStop(1, '#d2aa6c');
    ctx.fillStyle = yard;
    ctx.fillRect(560, 300, 720, 182);
    ctx.fillStyle = 'rgba(170,120,70,0.18)';
    for (let i = 0; i < 40; i++) ctx.fillRect(570 + ((i * 97) % 700), 320 + ((i * 53) % 150), 6, 3);
    // Gebäude links mit Regalen voller Schriftrollen
    ctx.fillStyle = '#d8b67e';
    ctx.fillRect(0, 60, 560, 440);
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.strokeRect(-2, 60, 562, 440);
    frieze(ctx, 74, 14);
    const r = rng(3);
    for (let sx = 24; sx < 520; sx += 120) {
      ctx.fillStyle = '#7a4a24';
      ctx.fillRect(sx, 120, 100, 300);
      ctx.strokeRect(sx, 120, 100, 300);
      for (let sy = 130; sy < 410; sy += 30) {
        ctx.fillStyle = '#5a3418';
        ctx.fillRect(sx + 4, sy, 92, 26);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = r() > 0.3 ? '#f1dfb3' : '#e4c890';
          ctx.beginPath();
          ctx.ellipse(sx + 16 + k * 22, sy + 13, 10, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#8a6a3a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#3d2412';
      ctx.lineWidth = 3;
    }
    column(ctx, 600, 110, 500, 56);
    column(ctx, 1200, 110, 500, 56);
    ctx.fillStyle = '#e2c38a';
    ctx.fillRect(560, 92, 720, 22);
    ctx.strokeRect(560, 92, 720, 22);
    frieze(ctx, 96, 12);
    floorTiles(ctx, 480, '#e7cd99', '#cfab70');
    // Schreibtisch mit Papyrus und Tintenpalette
    ctx.fillStyle = '#8a5a2c';
    ctx.fillRect(640, 470, 300, 22);
    ctx.strokeRect(640, 470, 300, 22);
    ctx.fillRect(656, 492, 14, 60);
    ctx.fillRect(910, 492, 14, 60);
    ctx.fillStyle = '#f1dfb3';
    ctx.fillRect(700, 456, 130, 16);
    ctx.strokeRect(700, 456, 130, 16);
    ctx.fillStyle = '#a9763c';
    ctx.fillRect(850, 460, 50, 10);
  });
}

/** Level 4: Militärlager vor einer Grenzfestung */
export function paintCamp(scene) {
  return canvasTex(scene, 'bd-lager', (ctx) => {
    sky(ctx, 300);
    mountains(ctx, 250, 14);
    // Festung mit Türmen und Zinnen (Buch S. 27)
    const wall = (x, y, w, h) => {
      ctx.fillStyle = '#d4a868';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#3d2412';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      for (let k = x; k < x + w - 10; k += 22) {
        ctx.fillStyle = '#d4a868';
        ctx.fillRect(k, y - 14, 14, 14);
        ctx.strokeRect(k, y - 14, 14, 14);
      }
      ctx.strokeStyle = 'rgba(122,74,36,0.35)';
      ctx.lineWidth = 2;
      for (let yy = y + 20; yy < y + h; yy += 22) {
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.lineTo(x + w, yy);
        ctx.stroke();
      }
    };
    wall(380, 190, 900, 160);
    [[420, 120, 110, 230], [760, 110, 120, 240], [1120, 120, 110, 230]].forEach(([x, y, w, h]) => wall(x, y, w, h));
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(795, 260, 50, 90);
    // Wüstenboden des Übungsplatzes
    const g = ctx.createLinearGradient(0, 340, 0, H);
    g.addColorStop(0, '#e6c287');
    g.addColorStop(1, '#d1a463');
    ctx.fillStyle = g;
    ctx.fillRect(0, 340, W, H - 340);
    const r = rng(8);
    for (let i = 0; i < 220; i++) {
      const x = r() * W;
      const y = 350 + r() * 370;
      ctx.strokeStyle = 'rgba(150,92,40,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20, y - 6, x + 40, y);
      ctx.stroke();
    }
    // Schießbahn
    ctx.fillStyle = 'rgba(240,215,165,0.9)';
    ctx.beginPath();
    ctx.moveTo(250, 640);
    ctx.lineTo(830, 640);
    ctx.lineTo(760, 410);
    ctx.lineTo(420, 410);
    ctx.closePath();
    ctx.fill();
    // Waffenständer
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#7a4a24';
    ctx.fillRect(40, 380, 200, 12);
    ctx.fillRect(40, 450, 200, 12);
    ctx.fillRect(50, 370, 10, 150);
    ctx.fillRect(220, 370, 10, 150);
    for (let x = 70; x < 220; x += 24) {
      ctx.strokeStyle = '#6b3f1d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, 520);
      ctx.lineTo(x + 6, 330);
      ctx.stroke();
      ctx.fillStyle = '#c9c2b4';
      ctx.beginPath();
      ctx.moveTo(x + 6, 316);
      ctx.lineTo(x + 12, 334);
      ctx.lineTo(x, 334);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** Zielscheibe aus Stroh mit Ringen */
export function paintTarget(scene) {
  if (scene.textures.exists('bd-ziel')) return 'bd-ziel';
  const t = scene.textures.createCanvas('bd-ziel', 110, 170);
  const ctx = t.getContext();
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#7a4a24';
  ctx.fillRect(22, 90, 10, 78);
  ctx.fillRect(78, 90, 10, 78);
  ctx.strokeRect(22, 90, 10, 78);
  ctx.strokeRect(78, 90, 10, 78);
  [[52, '#e8cf8a'], [40, '#b0302a'], [28, '#fbf1d8'], [16, '#2f6aa6'], [7, '#e0b043']].forEach(([r, c]) => {
    ctx.beginPath();
    ctx.arc(55, 55, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.stroke();
  });
  t.refresh();
  return 'bd-ziel';
}

/** Kronen des Pharaos (Buch S. 21) */
export function paintCrowns(scene) {
  const mk = (key, draw) => {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, 120, 120);
    const ctx = t.getContext();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    draw(ctx);
    t.refresh();
  };
  const white = (ctx, s = 1, ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(ox + 40 * s, oy + 108 * s);
    ctx.quadraticCurveTo(ox + 26 * s, oy + 60 * s, ox + 48 * s, oy + 26 * s);
    ctx.quadraticCurveTo(ox + 60 * s, oy + 6 * s, ox + 72 * s, oy + 26 * s);
    ctx.quadraticCurveTo(ox + 94 * s, oy + 60 * s, ox + 80 * s, oy + 108 * s);
    ctx.closePath();
    ctx.fillStyle = '#f7f3ea';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox + 60 * s, oy + 18 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  const red = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(20, 110);
    ctx.lineTo(20, 50);
    ctx.lineTo(70, 56);
    ctx.lineTo(70, 18);
    ctx.lineTo(94, 18);
    ctx.lineTo(96, 110);
    ctx.closePath();
    ctx.fillStyle = '#b0302a';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(56, 58);
    ctx.quadraticCurveTo(40, 30, 58, 20);
    ctx.quadraticCurveTo(66, 18, 64, 28);
    ctx.strokeStyle = '#e0b043';
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  mk('krone-weiss', (ctx) => white(ctx));
  mk('krone-rot', (ctx) => red(ctx));
  mk('krone-doppel', (ctx) => {
    red(ctx);
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    white(ctx, 0.72, 2, 4);
  });
  mk('krone-blau', (ctx) => {
    ctx.beginPath();
    ctx.moveTo(22, 104);
    ctx.quadraticCurveTo(10, 40, 50, 22);
    ctx.quadraticCurveTo(96, 6, 104, 60);
    ctx.lineTo(98, 104);
    ctx.closePath();
    ctx.fillStyle = '#2f5fa6';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c75c';
    for (let y = 36; y < 100; y += 12)
      for (let x = 30; x < 96; x += 12) {
        ctx.beginPath();
        ctx.arc(x + ((y / 12) % 2) * 6, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.strokeStyle = '#e0b043';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 70);
    ctx.quadraticCurveTo(24, 50, 34, 44);
    ctx.stroke();
  });
}

/** Level 5: Dorfplatz mit Lehmhäusern, Brunnen und Marktständen */
export function paintVillage(scene) {
  return canvasTex(scene, 'bd-dorf', (ctx) => {
    sky(ctx, 300);
    mountains(ctx, 250, 21);
    // Palmenhain am Horizont
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, 262, W, 40);
    const g = ctx.createLinearGradient(0, 300, 0, H);
    g.addColorStop(0, '#e7c88c');
    g.addColorStop(1, '#d2a866');
    ctx.fillStyle = g;
    ctx.fillRect(0, 296, W, H - 296);
    // Platz (hellerer Lehmboden)
    ctx.fillStyle = 'rgba(245,225,185,0.85)';
    ctx.beginPath();
    ctx.ellipse(600, 600, 520, 150, 0, 0, Math.PI * 2);
    ctx.fill();
    const r = rng(31);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(170,120,70,0.25)' : 'rgba(255,240,210,0.4)';
      ctx.beginPath();
      ctx.ellipse(r() * W, 320 + r() * 400, 2 + r() * 3, 1.5 + r() * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brunnen
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#b8936a';
    ctx.beginPath();
    ctx.ellipse(640, 520, 70, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(570, 478, 140, 42);
    ctx.strokeRect(570, 478, 140, 42);
    ctx.fillStyle = '#3f95cf';
    ctx.beginPath();
    ctx.ellipse(640, 478, 70, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

/** Level 7: Flussufer mit weitem Blick auf den Nil (Wasserfläche für das Bootsspiel) */
export function paintHarbor(scene) {
  return canvasTex(scene, 'bd-hafen', (ctx) => {
    sky(ctx, 230);
    mountains(ctx, 200, 33);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, 200, W, 34);
    // Nil
    const water = ctx.createLinearGradient(0, 230, 0, 650);
    water.addColorStop(0, '#5fb0e0');
    water.addColorStop(1, '#1f63a3');
    ctx.fillStyle = water;
    ctx.fillRect(0, 228, W, 430);
    const r = rng(41);
    ctx.lineCap = 'round';
    for (let i = 0; i < 160; i++) {
      const x = r() * W;
      const y = 240 + r() * 400;
      const t = (y - 230) / 420;
      ctx.strokeStyle = `rgba(230,246,255,${0.2 + r() * 0.3})`;
      ctx.lineWidth = 1.5 + t * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 10 + t * 14, y - 3, x + 20 + t * 28, y);
      ctx.stroke();
    }
    // Ufer vorne
    ctx.fillStyle = '#7a6036';
    ctx.fillRect(0, 648, W, 12);
    const bank = ctx.createLinearGradient(0, 656, 0, H);
    bank.addColorStop(0, '#c9a46a');
    bank.addColorStop(1, '#b88c52');
    ctx.fillStyle = bank;
    ctx.fillRect(0, 656, W, H - 656);
  });
}

/** Level 8: Weinberg mit Lauben und Kelterbecken */
export function paintVineyard(scene) {
  return canvasTex(scene, 'bd-weinberg', (ctx) => {
    sky(ctx, 300);
    mountains(ctx, 240, 51);
    const g = ctx.createLinearGradient(0, 280, 0, H);
    g.addColorStop(0, '#9bb85a');
    g.addColorStop(1, '#6f9a3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 280, W, H - 280);
    // Lehmmauer um den Weingarten
    ctx.fillStyle = '#d8b67e';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillRect(0, 300, W, 30);
    ctx.strokeRect(-2, 300, W + 4, 30);
    // Kelterbecken aus Stein
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.ellipse(700, 560, 150, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(550, 500, 300, 60);
    ctx.strokeRect(550, 500, 300, 60);
    ctx.fillStyle = '#6a2b6e';
    ctx.beginPath();
    ctx.ellipse(700, 500, 150, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(840, 560, 90, 40);
    ctx.strokeRect(840, 560, 90, 40);
    ctx.fillStyle = '#7a2a5e';
    ctx.fillRect(850, 566, 70, 14);
  });
}

/** Level 8: Papyrussumpf im Delta */
export function paintSwamp(scene) {
  return canvasTex(scene, 'bd-sumpf', (ctx) => {
    sky(ctx, 260);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, 230, W, 40);
    const water = ctx.createLinearGradient(0, 260, 0, H);
    water.addColorStop(0, '#6fb2c8');
    water.addColorStop(1, '#2f6f8a');
    ctx.fillStyle = water;
    ctx.fillRect(0, 262, W, H - 262);
    const r = rng(61);
    for (let i = 0; i < 120; i++) {
      const x = r() * W;
      const y = 280 + r() * 430;
      ctx.strokeStyle = `rgba(230,246,255,${0.15 + r() * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y - 3, x + 28, y);
      ctx.stroke();
    }
    // Lotusblätter
    for (let i = 0; i < 26; i++) {
      const x = r() * 900;
      const y = 380 + r() * 320;
      ctx.fillStyle = r() > 0.5 ? '#5e9a3a' : '#4f8d32';
      ctx.strokeStyle = '#2f5a1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 9, 0, 0.3, Math.PI * 2);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });
}

function sandGround(ctx, top, c1, c2, seed) {
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);
  const r = rng(seed);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(170,120,70,0.22)' : 'rgba(255,240,210,0.4)';
    ctx.beginPath();
    ctx.ellipse(r() * W, top + 20 + r() * (H - top), 2 + r() * 3, 1.5 + r() * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function awning(ctx, x, y, w, colors) {
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#8a5a2c';
  ctx.fillRect(x + 6, y, 8, 150);
  ctx.fillRect(x + w - 14, y, 8, 150);
  ctx.strokeRect(x + 6, y, 8, 150);
  ctx.strokeRect(x + w - 14, y, 8, 150);
  const n = 6;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x + (i * w) / n, y);
    ctx.lineTo(x + ((i + 1) * w) / n, y);
    ctx.lineTo(x + ((i + 1) * w) / n, y + 22);
    ctx.quadraticCurveTo(x + ((i + 0.5) * w) / n, y + 34, x + (i * w) / n, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#c9964e';
  ctx.fillRect(x - 6, y + 110, w + 12, 18);
  ctx.strokeRect(x - 6, y + 110, w + 12, 18);
}

/** Level 9: Marktplatz am Rand der Wüste */
export function paintMarket(scene) {
  return canvasTex(scene, 'bd-markt', (ctx) => {
    sky(ctx, 290);
    mountains(ctx, 240, 61);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, 258, W, 36);
    sandGround(ctx, 290, '#ecd29a', '#d6ae6c', 62);
    // Lehmmauer mit Toren hinten
    ctx.fillStyle = '#d8b67e';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillRect(0, 286, W, 40);
    ctx.strokeRect(-2, 286, W + 4, 40);
    awning(ctx, 40, 300, 200, ['#b0302a', '#f4ecd6']);
    awning(ctx, 860, 290, 190, ['#2f6aa6', '#f4ecd6']);
    awning(ctx, 300, 330, 160, ['#3f7a26', '#e0b043']);
    // Platz
    ctx.fillStyle = 'rgba(245,225,185,0.7)';
    ctx.beginPath();
    ctx.ellipse(560, 600, 520, 130, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Level 10: Innenhof eines Wohnhauses */
export function paintHome(scene) {
  return canvasTex(scene, 'bd-wohnhaus', (ctx) => {
    sky(ctx, 220);
    // Hauswände aus Lehmziegeln
    const wall = ctx.createLinearGradient(0, 120, 0, 460);
    wall.addColorStop(0, '#e6c891');
    wall.addColorStop(1, '#d2aa6c');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, W, 320);
    ctx.strokeStyle = 'rgba(120,80,40,0.25)';
    ctx.lineWidth = 2;
    for (let y = 170; y < 470; y += 22) {
      for (let x = (y / 22) % 2 ? 0 : 30; x < W; x += 60) ctx.strokeRect(x, y, 60, 22);
    }
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#c9a46a';
    ctx.fillRect(0, 140, W, 16);
    ctx.strokeRect(-2, 140, W + 4, 16);
    // Türen und Fenster
    ctx.fillStyle = '#5a3a1e';
    [[160, 300, 90, 170], [920, 300, 90, 170]].forEach(([x, y, w, h]) => {
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    });
    [[420, 220], [560, 220], [700, 220]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 60, 22);
      ctx.strokeRect(x, y, 60, 22);
    });
    // Treppe aufs Dach
    ctx.fillStyle = '#d8b67e';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(1100 + i * 22, 440 - i * 48, 180 - i * 22, 48);
      ctx.strokeRect(1100 + i * 22, 440 - i * 48, 180 - i * 22, 48);
    }
    // Hofboden
    sandGround(ctx, 466, '#e9cf98', '#d4ad6e', 71);
    ctx.fillStyle = '#3d2412';
    ctx.fillRect(0, 464, W, 4);
    // Lehmofen
    ctx.fillStyle = '#b8743f';
    ctx.beginPath();
    ctx.moveTo(560, 560);
    ctx.quadraticCurveTo(600, 470, 640, 560);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3d2412';
    ctx.beginPath();
    ctx.ellipse(600, 548, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Webrahmen
    ctx.fillStyle = '#8a5a2c';
    ctx.fillRect(760, 470, 10, 110);
    ctx.fillRect(900, 470, 10, 110);
    ctx.fillRect(760, 470, 150, 10);
    ctx.strokeRect(760, 470, 150, 110);
    ctx.fillStyle = '#f4ecd6';
    ctx.fillRect(772, 482, 126, 64);
    ctx.strokeRect(772, 482, 126, 64);
  });
}

/** Level 11: Spielplatz am Teich */
export function paintPlayground(scene) {
  return canvasTex(scene, 'bd-spielplatz', (ctx) => {
    sky(ctx, 280);
    mountains(ctx, 230, 81);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(0, 250, W, 40);
    sandGround(ctx, 286, '#ecd29a', '#d6ae6c', 82);
    // Teich
    const water = ctx.createLinearGradient(0, 300, 0, 380);
    water.addColorStop(0, '#5fb0e0');
    water.addColorStop(1, '#2f7ab3');
    ctx.fillStyle = water;
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(380, 340, 300, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Schattendach über dem Spieltisch
    ctx.fillStyle = '#8a5a2c';
    ctx.fillRect(470, 300, 10, 230);
    ctx.fillRect(800, 300, 10, 230);
    ctx.strokeRect(470, 300, 10, 230);
    ctx.strokeRect(800, 300, 10, 230);
    ctx.fillStyle = '#d9c08a';
    ctx.fillRect(450, 290, 380, 22);
    ctx.strokeRect(450, 290, 380, 22);
    ctx.strokeStyle = 'rgba(120,80,40,0.6)';
    for (let x = 460; x < 830; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 292);
      ctx.lineTo(x, 310);
      ctx.stroke();
    }
    // Matte
    ctx.fillStyle = 'rgba(220,190,120,0.9)';
    ctx.strokeStyle = '#3d2412';
    ctx.beginPath();
    ctx.ellipse(640, 610, 420, 90, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

/** Level 12: Hochebene von Giseh (Wüste, Pyramiden kommen als Bilder dazu) */
export function paintGiza(scene) {
  return canvasTex(scene, 'bd-giseh', (ctx) => {
    sky(ctx, 330);
    sandGround(ctx, 320, '#eed39a', '#d8a964', 91);
    // Dünenlinien
    ctx.strokeStyle = 'rgba(180,120,60,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 360 + i * 60);
      ctx.bezierCurveTo(300, 330 + i * 60, 700, 400 + i * 60, W, 350 + i * 62);
      ctx.stroke();
    }
  });
}

/** Level 12: Baustelle mit halbfertiger Pyramide und Rampe */
export const SITE = { rampX0: 380, rampY0: 650, rampX1: 792, rampY1: 340, topX0: 800, topY: 340 };
export function paintSite(scene) {
  return canvasTex(scene, 'bd-baustelle', (ctx) => {
    sky(ctx, 300);
    mountains(ctx, 250, 93);
    sandGround(ctx, 290, '#eed39a', '#d8a964', 94);
    // Halbfertige Pyramide (Stufen aus Steinlagen)
    const layers = 7;
    const base = 660;
    const lh = (base - SITE.topY) / layers;
    for (let i = 0; i < layers; i++) {
      const y = base - (i + 1) * lh;
      const inset = i * 38;
      const x0 = 560 + inset;
      const x1 = 1180 - inset * 0.4;
      ctx.fillStyle = i % 2 ? '#e0c48c' : '#d6b87e';
      ctx.strokeStyle = '#3d2412';
      ctx.lineWidth = 2.5;
      ctx.fillRect(x0, y, x1 - x0, lh);
      ctx.strokeRect(x0, y, x1 - x0, lh);
      ctx.strokeStyle = 'rgba(90,60,30,0.35)';
      for (let x = x0 + ((i % 2) * 24) + 24; x < x1; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + lh);
        ctx.stroke();
      }
    }
    // Rampe aus Lehmziegeln
    ctx.fillStyle = '#c8935a';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SITE.rampX0 - 40, SITE.rampY0 + 20);
    ctx.lineTo(SITE.rampX1, SITE.rampY1);
    ctx.lineTo(SITE.rampX1 + 10, SITE.rampY1 + 30);
    ctx.lineTo(SITE.rampX1 + 10, base);
    ctx.lineTo(SITE.rampX0 + 20, base + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,30,0.4)';
    ctx.lineWidth = 2;
    for (let t = 0.08; t < 1; t += 0.08) {
      const x = SITE.rampX0 - 40 + (SITE.rampX1 - SITE.rampX0 + 40) * t;
      const y = SITE.rampY0 + 20 + (SITE.rampY1 - SITE.rampY0 - 20) * t;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8, y + 26);
      ctx.stroke();
    }
    // Bauplatz oben: leere Felder für die neuen Blöcke
    ctx.fillStyle = 'rgba(255,240,200,0.6)';
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#7a4a24';
    for (let k = 0; k < 3; k++) {
      ctx.fillRect(SITE.topX0 + 14 + k * 58, SITE.topY - 40, 54, 40);
      ctx.strokeRect(SITE.topX0 + 14 + k * 58, SITE.topY - 40, 54, 40);
    }
    ctx.setLineDash([]);
  });
}

function stoneWall(ctx, top, bottom, c1 = '#ecd4a2', c2 = '#cfa66a') {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, bottom - top);
  ctx.strokeStyle = 'rgba(120,80,40,0.18)';
  ctx.lineWidth = 2;
  for (let y = top + 40; y < bottom; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    for (let x = (y / 40) % 2 ? 0 : 60; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, y - 40);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
}

/** Level 13: Tempelwand voller Hieroglyphen-Spalten */
export function paintTempleWall(scene) {
  return canvasTex(scene, 'bd-schrifttempel', (ctx) => {
    stoneWall(ctx, 0, 500);
    frieze(ctx, 30, 18);
    // Inschriftenfeld mit Spalten von oben nach unten
    for (let i = 0; i < 18; i++) {
      const x = 20 + i * 70;
      drawGlyphColumn(scene, ctx, { x, y: 64, w: 62, h: 400 }, { seed: 100 + i, face: 'R', frame: true, alpha: 0.95 });
    }
    frieze(ctx, 470, 12);
    floorTiles(ctx, 490, '#d8b884', '#b8925a');
  });
}

/** Level 14: Klassenraum der Schreiberschule (nach der Buchillustration) */
export function paintSchool(scene) {
  return canvasTex(scene, 'bd-schreiberschule', (ctx) => {
    stoneWall(ctx, 0, 470, '#f0dcae', '#d8b680');
    ctx.fillStyle = '#3f7a26';
    ctx.fillRect(0, 430, W, 16);
    ctx.fillStyle = '#b0302a';
    ctx.fillRect(0, 446, W, 8);
    // Tür mit Blick nach draußen
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#2f7a5a';
    ctx.fillRect(560, 120, 190, 330);
    const sky = ctx.createLinearGradient(0, 140, 0, 440);
    sky.addColorStop(0, '#9fd0ee');
    sky.addColorStop(1, '#f0d9a6');
    ctx.fillStyle = sky;
    ctx.fillRect(580, 140, 150, 310);
    ctx.strokeRect(560, 120, 190, 330);
    ctx.fillStyle = '#e8d6a8';
    ctx.fillRect(620, 300, 110, 150);
    // Lerntafel an der Wand
    ctx.fillStyle = '#f2e2b6';
    ctx.fillRect(110, 110, 300, 210);
    ctx.strokeRect(110, 110, 300, 210);
    ctx.fillStyle = '#8a5a2c';
    ctx.fillRect(98, 100, 324, 12);
    ctx.fillRect(98, 318, 324, 12);
    for (let i = 0; i < 6; i++) drawGlyphColumn(scene, ctx, { x: 124 + i * 48, y: 120, w: 40, h: 190 }, { seed: 300 + i, face: 'R', alpha: 0.85 });
    floorTiles(ctx, 470, '#e2c690', '#c7a066');
    // Matten
    ctx.fillStyle = 'rgba(176,130,60,0.85)';
    [[300, 600, 230], [980, 610, 220]].forEach(([x, y, w]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, w, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });
}

/** Level 15: Hof im Haus der Gelehrten (Tag) */
export function paintStudy(scene) {
  return canvasTex(scene, 'bd-gelehrte', (ctx) => {
    sky(ctx, 300);
    mountains(ctx, 250, 111);
    sandGround(ctx, 290, '#ecd29a', '#d6ae6c', 112);
    stoneWall(ctx, 150, 330, '#efdaa8', '#d8b680');
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.strokeRect(-2, 150, W + 4, 180);
    [120, 1160].forEach((x) => column(ctx, x, 100, 330, 50, scene, x));
    // Sonnenuhr (Querholz über einem Balken mit Skala)
    ctx.save();
    ctx.translate(-110, 0);
    ctx.fillStyle = '#8a5a2c';
    ctx.fillRect(380, 560, 300, 30);
    ctx.strokeRect(380, 560, 300, 30);
    ctx.fillRect(380, 500, 24, 60);
    ctx.strokeRect(380, 500, 24, 60);
    ctx.fillRect(360, 490, 64, 14);
    ctx.strokeRect(360, 490, 64, 14);
    for (let x = 420; x < 680; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 562);
      ctx.lineTo(x, 574);
      ctx.stroke();
    }
    ctx.restore();
    // Wasseruhr: zwei Gefäße
    ctx.save();
    ctx.translate(-230, 0);
    ctx.fillStyle = '#c2703a';
    ctx.beginPath();
    ctx.moveTo(760, 420);
    ctx.lineTo(860, 420);
    ctx.lineTo(845, 500);
    ctx.lineTo(775, 500);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(740, 500, 140, 60);
    ctx.strokeRect(740, 500, 140, 60);
    ctx.fillStyle = '#c2703a';
    ctx.beginPath();
    ctx.moveTo(880, 560);
    ctx.lineTo(980, 560);
    ctx.lineTo(965, 640);
    ctx.lineTo(895, 640);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5fb0e0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(845, 492);
    ctx.quadraticCurveTo(900, 520, 920, 566);
    ctx.stroke();
    ctx.restore();
  });
}

/** Level 15: Nachthimmel über der Wüste */
export function paintNightSky(scene) {
  return canvasTex(scene, 'bd-nacht', (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, '#070b24');
    g.addColorStop(1, '#1d2f5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 520);
    const r = rng(121);
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.7})`;
      ctx.beginPath();
      ctx.arc(r() * W, r() * 500, r() * 1.6 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const dune = ctx.createLinearGradient(0, 480, 0, H);
    dune.addColorStop(0, '#4a3a5a');
    dune.addColorStop(1, '#2a2036');
    ctx.fillStyle = dune;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.bezierCurveTo(300, 470, 700, 540, W, 490);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  });
}

/** Level 16: Behandlungsraum im Haus des Heilers */
export function paintHealer(scene) {
  return canvasTex(scene, 'bd-heiler', (ctx) => {
    stoneWall(ctx, 0, 470, '#eed8aa', '#d4b07a');
    ctx.fillStyle = '#3f7a26';
    ctx.fillRect(0, 440, W, 12);
    // Regal mit Gefäßen
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#8a5a2c';
    [200, 300].forEach((y) => {
      ctx.fillRect(560, y, 300, 12);
      ctx.strokeRect(560, y, 300, 12);
    });
    const jars = ['#c2703a', '#e8d6a8', '#3f8aa0', '#c9964e', '#b0302a'];
    [200, 300].forEach((y, row) => {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = jars[(i + row * 2) % jars.length];
        const x = 584 + i * 58;
        ctx.beginPath();
        ctx.moveTo(x - 14, y);
        ctx.quadraticCurveTo(x - 22, y - 40, x - 8, y - 56);
        ctx.lineTo(x + 8, y - 56);
        ctx.quadraticCurveTo(x + 22, y - 40, x + 14, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });
    // Türöffnung
    ctx.fillStyle = '#9fd0ee';
    ctx.fillRect(1000, 140, 160, 310);
    ctx.fillStyle = '#e8d6a8';
    ctx.fillRect(1000, 330, 160, 120);
    ctx.strokeRect(1000, 140, 160, 310);
    floorTiles(ctx, 470, '#e2c690', '#c7a066');
    ctx.fillStyle = 'rgba(176,60,40,0.75)';
    ctx.beginPath();
    ctx.ellipse(560, 620, 300, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

/** Finale: Grabkammer mit Sarkophag und Schätzen (warm beleuchtet, nicht gruselig) */
export function paintTomb(scene) {
  return canvasTex(scene, 'bd-grabkammer', (ctx) => {
    stoneWall(ctx, 0, 480, '#d9b77e', '#a8834e');
    frieze(ctx, 24, 16);
    for (let i = 0; i < 9; i++) {
      if (i === 4) continue;
      drawGlyphColumn(scene, ctx, { x: 30 + i * 140, y: 60, w: 64, h: 360 }, { seed: 500 + i, face: i < 4 ? 'R' : 'L', frame: true, alpha: 0.95 });
    }
    // Sternendecke über der Nische
    ctx.fillStyle = '#1d2f6f';
    ctx.fillRect(560, 50, 160, 120);
    ctx.fillStyle = '#f6d77a';
    for (let k = 0; k < 14; k++) {
      const x = 572 + (k % 5) * 32;
      const y = 66 + Math.floor(k / 5) * 34;
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const rr = j % 2 ? 2.5 : 6;
        const a = -Math.PI / 2 + (j * Math.PI) / 5;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
    frieze(ctx, 470, 12);
    floorTiles(ctx, 490, '#c9a46a', '#a8834e');
    // Sarkophag (golden, freundlich)
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#7a5530';
    ctx.fillRect(470, 470, 340, 40);
    ctx.strokeRect(470, 470, 340, 40);
    const gold = ctx.createLinearGradient(0, 200, 0, 470);
    gold.addColorStop(0, '#ffe08a');
    gold.addColorStop(1, '#c8901f');
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(560, 470);
    ctx.lineTo(560, 260);
    ctx.quadraticCurveTo(640, 170, 720, 260);
    ctx.lineTo(720, 470);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2f6aa6';
    [300, 340, 380, 420].forEach((y) => ctx.fillRect(566, y, 148, 10));
    ctx.fillStyle = '#c98652';
    ctx.beginPath();
    ctx.ellipse(640, 250, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Schatztruhen und Krüge
    [[400, 560], [880, 570]].forEach(([x, y]) => {
      ctx.fillStyle = '#8a5a2c';
      ctx.fillRect(x - 60, y - 50, 120, 60);
      ctx.strokeRect(x - 60, y - 50, 120, 60);
      ctx.fillStyle = '#e0b043';
      ctx.fillRect(x - 60, y - 54, 120, 10);
      ctx.strokeRect(x - 60, y - 54, 120, 10);
      ctx.fillStyle = '#ffe08a';
      [[-30, -64], [0, -70], [28, -62]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });
    // warmer Lichtschein
    const glow = ctx.createRadialGradient(640, 330, 40, 640, 330, 520);
    glow.addColorStop(0, 'rgba(255,220,140,0.28)');
    glow.addColorStop(1, 'rgba(60,30,10,0.25)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  });
}
