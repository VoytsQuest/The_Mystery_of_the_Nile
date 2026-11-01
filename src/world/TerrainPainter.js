/**
 * Malt den Boden des Testgebiets (Wüste, fruchtbares Land, Felder, Wege, Nil)
 * einmalig in eine Canvas-Textur. Die Gestaltung folgt den Referenzbildern:
 * goldene Wüste, sattes Grün am Fluss, kräftiges Nilblau.
 */

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pathFrom(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

// Weiche Kante über den Schatten-Trick (funktioniert auch in Safari auf dem iPad)
function softFill(ctx, pts, color, blur) {
  const OFF = 20000;
  // Schatten-Werte gelten in Canvas-Pixeln, nicht in skalierten Koordinaten
  const scale = typeof ctx.getTransform === 'function' ? ctx.getTransform().a : 1;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * scale;
  ctx.shadowOffsetX = OFF * scale;
  ctx.translate(-OFF, 0);
  pathFrom(ctx, pts);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function blob(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function paintTerrain(scene, map, rivers) {
  const key = `terrain-${map.id}`;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const S = map.terrainScale || 0.5; // Boden wird in halber Auflösung gemalt (Speicher auf Tablets!)
  const W = map.width;
  const H = map.height;
  const tex = scene.textures.createCanvas(key, Math.round(W * S), Math.round(H * S));
  const ctx = tex.getContext();
  ctx.scale(S, S);
  const rand = rng(1234);
  const area = (W * H) / 1e6;

  // 1) Wüstensand mit Farbschwankungen und Dünenrippeln
  ctx.fillStyle = '#e2b468';
  ctx.fillRect(0, 0, W, H);
  const sandTones = ['rgba(240,204,140,0.45)', 'rgba(214,160,88,0.4)', 'rgba(246,214,156,0.4)', 'rgba(196,132,70,0.32)'];
  for (let i = 0; i < 20 * area; i++) blob(ctx, rand() * W, rand() * H, 90 + rand() * 260, sandTones[i % 4]);
  ctx.lineCap = 'round';
  for (let i = 0; i < 90 * area; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const len = 40 + rand() * 90;
    ctx.strokeStyle = `rgba(150,92,40,${0.12 + rand() * 0.12})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 10 - rand() * 8, x + len, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,238,200,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 4);
    ctx.quadraticCurveTo(x + len / 2, y - 14 - rand() * 8, x + len - 3, y - 4);
    ctx.stroke();
  }

  // 2) Fruchtbares Land (Kemet): Streifen entlang aller Nilarme, das Delta, Oasen
  const f = map.fertile;
  const greens = [];
  rivers.channels.forEach((c) => greens.push(c.outline({ pad: f[c.id] || f.default, noise: 70 })));
  if (f.delta) greens.push(f.delta.map(([x, y]) => ({ x, y })));
  rivers.lakes.forEach((l) => greens.push(ellipsePoly(l.x, l.y, l.rx + (l.green || 180), l.ry + (l.green || 180) * 0.8)));
  greens.forEach((poly) => softFill(ctx, poly, '#8aab48', 80));
  greens.forEach((poly) => softFill(ctx, poly, '#70993a', 34));
  ctx.save();
  ctx.beginPath();
  greens.forEach((poly) => addPath(ctx, poly));
  ctx.clip();
  for (let i = 0; i < 26 * area; i++) blob(ctx, rand() * W, rand() * H, 70 + rand() * 160, i % 2 ? 'rgba(66,116,38,0.35)' : 'rgba(156,186,84,0.32)');
  for (let i = 0; i < 1400 * area; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(46,92,28,0.5)' : 'rgba(176,206,104,0.5)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3 + rand() * 6, y - 7 - rand() * 6);
    ctx.stroke();
  }
  ctx.restore();

  // 3) Felder, Plätze, Wege
  (map.fields || []).forEach((fd, idx) => paintField(ctx, fd, rivers, rng(77 + idx)));
  (map.plazas || []).forEach((p) => paintPlaza(ctx, p));
  (map.paths || []).forEach((p) => paintPath(ctx, p, rand));

  // 4) Mittelmeer mit Strand
  const sea = rivers.seaPolygon(W);
  softFill(ctx, rivers.seaPolygon(W).map((p) => ({ x: p.x, y: p.y + (p.y > 0 ? 46 : 0) })), 'rgba(242,222,170,1)', 20);
  pathFrom(ctx, sea);
  const sg = ctx.createLinearGradient(0, 0, 0, 380);
  sg.addColorStop(0, '#1b5a96');
  sg.addColorStop(1, '#3fa0d6');
  ctx.fillStyle = sg;
  ctx.fill();

  // 5) Nil und Seen: nasses Ufer, Flachwasser, Tiefwasser
  const waters = rivers.channels.map((c) => c);
  waters.forEach((c) => softFill(ctx, c.outline({ pad: 34 }), 'rgba(92,72,38,0.9)', 20));
  rivers.lakes.forEach((l) => softFill(ctx, ellipsePoly(l.x, l.y, l.rx + 30, l.ry + 26), 'rgba(92,72,38,0.9)', 20));
  const fillAll = (pad, color, lakePad) => {
    ctx.beginPath();
    waters.forEach((c) => addPath(ctx, c.outline({ pad })));
    rivers.lakes.forEach((l) => addPath(ctx, ellipsePoly(l.x, l.y, l.rx + lakePad, l.ry + lakePad)));
    ctx.fillStyle = color;
    ctx.fill('nonzero');
  };
  fillAll(16, '#7a6036', 14);
  fillAll(5, '#5b8f8a', 4);
  fillAll(0, '#3f95cf', 0);
  ctx.save();
  ctx.beginPath();
  waters.forEach((c) => addPath(ctx, c.outline()));
  rivers.lakes.forEach((l) => addPath(ctx, ellipsePoly(l.x, l.y, l.rx, l.ry)));
  ctx.clip();
  waters.forEach((c) => softFill(ctx, c.outline({ factor: 0.6 }), '#2468a8', 50));
  waters.forEach((c) => softFill(ctx, c.outline({ factor: 0.28 }), '#1d5a97', 40));
  rivers.lakes.forEach((l) => softFill(ctx, ellipsePoly(l.x, l.y, l.rx * 0.6, l.ry * 0.6), '#2468a8', 40));
  ctx.restore();
  // Uferlinien
  ctx.strokeStyle = 'rgba(235,248,255,0.5)';
  ctx.lineWidth = 4;
  waters.forEach((c) => {
    const o = c.outline({ pad: -4 });
    const half = o.length / 2;
    [o.slice(0, half), o.slice(half)].forEach((edge) => {
      ctx.beginPath();
      edge.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.stroke();
    });
  });
  // Stromschnellen (Katarakt)
  (map.rapids || []).forEach((r) => {
    for (let i = 0; i < 70; i++) {
      const x = r.x + (rand() - 0.5) * r.w;
      const y = r.y + (rand() - 0.5) * r.h;
      if (!rivers.isWater(x, y, -10)) continue;
      ctx.strokeStyle = `rgba(255,255,255,${0.4 + rand() * 0.4})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 14, y);
      ctx.quadraticCurveTo(x, y - 7, x + 14, y);
      ctx.stroke();
    }
  });

  tex.refresh();
  return { key, scale: S, canvas: tex.getSourceImage() };
}

function addPath(ctx, pts) {
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

function ellipsePoly(cx, cy, rx, ry, n = 40) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + 0.06 * Math.sin(a * 3) + 0.04 * Math.cos(a * 5);
    out.push({ x: cx + Math.cos(a) * rx * wob, y: cy + Math.sin(a) * ry * wob });
  }
  return out;
}

function paintPlaza(ctx, p) {
  ctx.save();
  ctx.fillStyle = 'rgba(150,100,50,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 6, p.rx + 12, p.ry + 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.rx);
  g.addColorStop(0, '#f2d9a6');
  g.addColorStop(1, '#e2c088');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintField(ctx, f, rivers, rand) {
  const { x, y, w, h } = f;
  // Bewässerungsgraben vom Nil zum Feld
  if (f.canal) {
    const cy = y + h / 2;
    const b = rivers.banks(f.canal, cy);
    if (b) {
      const fromX = b.center < x ? x + 6 : x + w - 6;
      const toX = b.center < x ? b.east - 10 : b.west + 10;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#6b5430';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(fromX, cy);
      ctx.lineTo(toX, cy);
      ctx.stroke();
      ctx.strokeStyle = '#3f95cf';
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }

  // Damm
  ctx.fillStyle = '#9a7a46';
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 14);
  ctx.fill();
  // Dunkler, fruchtbarer Schlamm
  ctx.fillStyle = '#4b331b';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  if (f.type === 'getreide') {
    for (let r = y + 10; r < y + h; r += 18) {
      ctx.strokeStyle = '#a8b84a';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(x + 6, r);
      ctx.lineTo(x + w - 6, r);
      ctx.stroke();
      for (let k = x + 8; k < x + w - 6; k += 7) {
        ctx.strokeStyle = rand() > 0.5 ? '#d8c25a' : '#7fa53a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(k, r + 5);
        ctx.lineTo(k + rand() * 3 - 1.5, r - 7 - rand() * 4);
        ctx.stroke();
      }
    }
  } else if (f.type === 'jung') {
    for (let r = y + 14; r < y + h; r += 20) {
      ctx.strokeStyle = 'rgba(30,18,8,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, r + 6);
      ctx.lineTo(x + w, r + 6);
      ctx.stroke();
      for (let k = x + 10; k < x + w - 6; k += 14) {
        ctx.fillStyle = rand() > 0.3 ? '#7fbf45' : '#5c9a33';
        ctx.beginPath();
        ctx.ellipse(k, r, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // frisch gepflügter Acker
    for (let r = y + 8; r < y + h; r += 12) {
      ctx.strokeStyle = 'rgba(25,14,6,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, r);
      ctx.lineTo(x + w, r + 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(140,100,60,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, r + 4);
      ctx.lineTo(x + w, r + 6);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
}

function paintPath(ctx, p, rand) {
  const pts = p.points;
  const stroke = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  stroke('rgba(150,100,50,0.45)', p.width + 14);
  stroke('#d9b77c', p.width + 4);
  stroke('#ecd3a0', p.width - 10);
  // Steinchen
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    for (let k = 0; k < len / 12; k++) {
      const t = rand();
      const px = x1 + (x2 - x1) * t + (rand() - 0.5) * p.width * 0.8;
      const py = y1 + (y2 - y1) * t + (rand() - 0.5) * p.width * 0.8;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(170,120,70,0.5)' : 'rgba(255,240,210,0.5)';
      ctx.beginPath();
      ctx.ellipse(px, py, 1.5 + rand() * 2.5, 1 + rand() * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Textur für fließendes Wasser (wird als bewegte Ebene über den Nil gelegt) */
export function makeWaterTextures(scene) {
  if (!scene.textures.exists('water-ripples')) {
    const t = scene.textures.createCanvas('water-ripples', 256, 256);
    const ctx = t.getContext();
    const rand = rng(99);
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const len = 14 + rand() * 30;
      ctx.strokeStyle = `rgba(220,240,255,${0.18 + rand() * 0.25})`;
      ctx.lineWidth = 2;
      for (const ox of [0, -256, 256]) {
        for (const oy of [0, -256, 256]) {
          ctx.beginPath();
          ctx.moveTo(x + ox, y + oy);
          ctx.quadraticCurveTo(x + ox + len / 2, y + oy - 4, x + ox + len, y + oy);
          ctx.stroke();
        }
      }
    }
    t.refresh();
  }
  if (!scene.textures.exists('water-glints')) {
    const t = scene.textures.createCanvas('water-glints', 256, 256);
    const ctx = t.getContext();
    const rand = rng(7);
    for (let i = 0; i < 26; i++) {
      const x = 8 + rand() * 240;
      const y = 4 + rand() * 248;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + rand() * 5, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    t.refresh();
  }
}

/** Steg aus Holz, der vom Westufer in den Nil ragt */
export function makeDockTexture(scene, length) {
  const key = `dock-${length}`;
  if (scene.textures.exists(key)) return key;
  const w = length + 40;
  const h = 70;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  // Pfähle
  ctx.fillStyle = '#4a2a12';
  [20, w / 2, w - 16].forEach((px) => {
    ctx.fillRect(px - 5, 34, 10, 34);
  });
  ctx.fillStyle = 'rgba(30,60,90,0.35)';
  ctx.fillRect(0, 54, w, 12);
  // Planken
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = x % 32 ? '#a26b36' : '#b77c41';
    ctx.fillRect(x, 8, 15, 42);
    ctx.fillStyle = 'rgba(60,30,10,0.4)';
    ctx.fillRect(x + 14, 8, 2, 42);
  }
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 8, w - 3, 42);
  t.refresh();
  return key;
}
