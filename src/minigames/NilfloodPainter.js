/**
 * Zeichnet die Landschaft des Minispiels „Die Nilflut“ (Station 1):
 * Himmel, Wüstenberge, Nil, Ufer, ein Becken mit sechs Feldern und deren
 * Zustände (trocken, überflutet, Schlamm, grün, reif, abgeerntet).
 * Gestaltung angelehnt an die Referenzszene von Level 1.
 */

export const W = 1280;
export const H = 720;

// Feldbecken in leichter Perspektive (oben schmaler, unten breiter)
export const BASIN = {
  top: 392,
  bottom: 716,
  mid: 548,
  colsTop: [300, 483, 666, 850],
  colsBottom: [250, 468, 686, 905],
};
export const FIELD_BOX = { x: 236, y: 380, w: 684, h: 340 };
export const GATE = { x: 575, y: 386 };

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function colX(i, y) {
  const t = (y - BASIN.top) / (BASIN.bottom - BASIN.top);
  return BASIN.colsTop[i] + (BASIN.colsBottom[i] - BASIN.colsTop[i]) * t;
}

function basinPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(colX(0, BASIN.top), BASIN.top);
  ctx.lineTo(colX(3, BASIN.top), BASIN.top);
  ctx.lineTo(colX(3, BASIN.bottom), BASIN.bottom);
  ctx.lineTo(colX(0, BASIN.bottom), BASIN.bottom);
  ctx.closePath();
}

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  draw(ctx);
  t.refresh();
  return key;
}

/** Hintergrund ohne Wasser und ohne Felder */
export function paintBackground(scene) {
  return canvasTex(scene, 'nf-bg', W, H, (ctx) => {
    const rand = rng(11);
    // Himmel
    const sky = ctx.createLinearGradient(0, 0, 0, 240);
    sky.addColorStop(0, '#5aa6dc');
    sky.addColorStop(0.65, '#a9d4ee');
    sky.addColorStop(1, '#f3dcae');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 260);
    // Berge der Wüste (zwei Ebenen)
    const ridge = (base, amp, color, seed) => {
      const r = rng(seed);
      ctx.beginPath();
      ctx.moveTo(0, 260);
      for (let x = 0; x <= W; x += 40) {
        const y = base - amp * (0.4 + 0.6 * Math.abs(Math.sin(x / 210 + seed))) - r() * amp * 0.25;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, 260);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    ridge(215, 80, '#d9a873', 3);
    ridge(232, 55, '#c88f58', 7);
    ctx.fillStyle = 'rgba(255,240,210,0.25)';
    ctx.fillRect(0, 200, W, 40);
    // Gegenüberliegendes Ufer
    const g = ctx.createLinearGradient(0, 220, 0, 262);
    g.addColorStop(0, '#9bb85a');
    g.addColorStop(1, '#6f9a3a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 236);
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, 228 + Math.sin(x / 90) * 4);
    ctx.lineTo(W, 262);
    ctx.lineTo(0, 262);
    ctx.closePath();
    ctx.fill();
    // Ufer nah (Sand und Schlamm), Weg links unten
    const bank = ctx.createLinearGradient(0, 330, 0, 400);
    bank.addColorStop(0, '#9c7a46');
    bank.addColorStop(1, '#d4b07a');
    ctx.fillStyle = bank;
    ctx.fillRect(0, 330, W, 80);
    const ground = ctx.createLinearGradient(0, 380, 0, H);
    ground.addColorStop(0, '#dcbb84');
    ground.addColorStop(1, '#c9a064');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 384, W, H - 384);
    // Gras am Rand
    for (let i = 0; i < 700; i++) {
      const x = rand() * W;
      const y = 384 + rand() * (H - 384);
      if (x > 236 && x < 920) continue;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(70,120,40,0.55)' : 'rgba(150,180,80,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2 + rand() * 4, y - 6 - rand() * 6);
      ctx.stroke();
    }
    // Sandweg für die Figuren
    ctx.fillStyle = 'rgba(240,215,165,0.9)';
    ctx.beginPath();
    ctx.ellipse(130, 690, 200, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kanal entlang des Beckens (Bewässerungsgraben)
    ctx.strokeStyle = '#6b5430';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(BASIN.colsTop[0] - 30, 380);
    ctx.lineTo(BASIN.colsBottom[0] - 34, H);
    ctx.stroke();
    ctx.strokeStyle = '#3f95cf';
    ctx.lineWidth = 12;
    ctx.stroke();
  });
}

/** Feldzustände als eigene Texturen (nur der Bereich des Beckens) */
export function paintFieldStates(scene) {
  const keys = {};
  const { x: ox, y: oy, w, h } = FIELD_BOX;
  const make = (name, fn, seed) => {
    keys[name] = canvasTex(scene, `nf-${name}`, w, h, (ctx) => {
      ctx.translate(-ox, -oy);
      ctx.save();
      basinPath(ctx);
      ctx.clip();
      fn(ctx, rng(seed));
      ctx.restore();
    });
  };

  const rows = (fn) => {
    // Reihen in Perspektive: Abstand und Größe wachsen nach unten
    for (let y = BASIN.top + 6; y < BASIN.bottom; ) {
      const t = (y - BASIN.top) / (BASIN.bottom - BASIN.top);
      fn(y, t);
      y += 8 + t * 10;
    }
  };

  make('trocken', (ctx, r) => {
    ctx.fillStyle = '#c9a266';
    ctx.fillRect(200, 380, 760, 340);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '150,110,60' : '226,196,140'},0.25)`;
      ctx.beginPath();
      ctx.ellipse(250 + r() * 660, 395 + r() * 320, 30 + r() * 60, 10 + r() * 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Risse im trockenen Boden
    ctx.strokeStyle = 'rgba(92,60,28,0.75)';
    for (let i = 0; i < 170; i++) {
      let x = 240 + r() * 680;
      let y = 390 + r() * 330;
      const t = (y - BASIN.top) / (BASIN.bottom - BASIN.top);
      ctx.lineWidth = 1 + t * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * (30 + t * 30);
        y += (r() - 0.5) * (12 + t * 14);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, 21);

  make('flut', (ctx, r) => {
    const g = ctx.createLinearGradient(0, 390, 0, 720);
    g.addColorStop(0, '#5fb0e0');
    g.addColorStop(1, '#2a72b5');
    ctx.fillStyle = g;
    ctx.fillRect(200, 380, 760, 340);
    ctx.strokeStyle = 'rgba(230,246,255,0.55)';
    for (let i = 0; i < 120; i++) {
      const x = 240 + r() * 680;
      const y = 395 + r() * 320;
      const t = (y - BASIN.top) / (BASIN.bottom - BASIN.top);
      const len = 12 + t * 26;
      ctx.lineWidth = 1.5 + t * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 3 - t * 3, x + len, y);
      ctx.stroke();
    }
    // Spiegelung des Himmels
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(560, 470, 260, 40, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }, 22);

  make('schlamm', (ctx, r) => {
    ctx.fillStyle = '#4a3019';
    ctx.fillRect(200, 380, 760, 340);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '30,18,8' : '110,78,44'},0.35)`;
      ctx.beginPath();
      ctx.ellipse(240 + r() * 680, 395 + r() * 320, 20 + r() * 50, 6 + r() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pfützen und Glanzlichter: der Schlamm ist noch feucht
    for (let i = 0; i < 26; i++) {
      const x = 250 + r() * 660;
      const y = 400 + r() * 300;
      ctx.fillStyle = 'rgba(90,160,200,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + r() * 22, 3 + r() * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 160; i++) ctx.fillRect(240 + r() * 680, 395 + r() * 320, 2 + r() * 4, 1.5);
  }, 23);

  const soil = (ctx, r, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(200, 380, 760, 340);
    rows((y, t) => {
      ctx.strokeStyle = 'rgba(25,14,6,0.5)';
      ctx.lineWidth = 1.5 + t * 2;
      ctx.beginPath();
      ctx.moveTo(colX(0, y) - 10, y + 4);
      ctx.lineTo(colX(3, y) + 10, y + 4);
      ctx.stroke();
    });
  };

  make('gruen', (ctx, r) => {
    soil(ctx, r, '#5a3b1f');
    rows((y, t) => {
      const step = 7 + t * 8;
      for (let x = colX(0, y); x < colX(3, y); x += step) {
        const hgt = 5 + t * 9 + r() * 3;
        ctx.strokeStyle = r() > 0.4 ? '#7fc046' : '#5a9a30';
        ctx.lineWidth = 1.4 + t * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - hgt * 0.35, y - hgt);
        ctx.moveTo(x, y);
        ctx.lineTo(x + hgt * 0.35, y - hgt * 0.9);
        ctx.stroke();
      }
    });
  }, 24);

  make('reif', (ctx, r) => {
    soil(ctx, r, '#6b4a24');
    rows((y, t) => {
      const step = 4 + t * 5;
      for (let x = colX(0, y) - 6; x < colX(3, y) + 6; x += step) {
        const hgt = 14 + t * 24 + r() * 5;
        const lean = (r() - 0.5) * 4;
        ctx.strokeStyle = r() > 0.5 ? '#d8b04a' : '#c49a34';
        ctx.lineWidth = 1 + t * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y - hgt);
        ctx.stroke();
        ctx.fillStyle = r() > 0.5 ? '#f0cf6a' : '#e2b850';
        ctx.beginPath();
        ctx.ellipse(x + lean, y - hgt - 2, 1.6 + t * 1.8, 3.5 + t * 4, lean * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }, 25);

  make('stoppeln', (ctx, r) => {
    soil(ctx, r, '#b8925a');
    rows((y, t) => {
      const step = 6 + t * 7;
      for (let x = colX(0, y); x < colX(3, y); x += step) {
        ctx.strokeStyle = '#e8cf8a';
        ctx.lineWidth = 1 + t;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 2, y - 3 - t * 4);
        ctx.stroke();
      }
    });
    // Garben
    for (let i = 0; i < 9; i++) {
      const y = 420 + r() * 270;
      const t = (y - BASIN.top) / (BASIN.bottom - BASIN.top);
      const x = colX(0, y) + 30 + r() * (colX(3, y) - colX(0, y) - 60);
      const s = 0.6 + t * 0.9;
      ctx.fillStyle = '#e2b850';
      ctx.strokeStyle = '#7a5418';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 9 * s, y);
      ctx.lineTo(x - 4 * s, y - 26 * s);
      ctx.lineTo(x + 4 * s, y - 26 * s);
      ctx.lineTo(x + 9 * s, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9a6a1c';
      ctx.fillRect(x - 5 * s, y - 14 * s, 10 * s, 3 * s);
    }
  }, 26);
  return keys;
}

/** Dämme zwischen den Feldern (liegen über den Zuständen) */
export function paintDikes(scene) {
  const { x: ox, y: oy, w, h } = FIELD_BOX;
  return canvasTex(scene, 'nf-dikes', w, h, (ctx) => {
    ctx.translate(-ox, -oy);
    const stroke = (pts, width) => {
      const line = (color, wd, dy) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = wd;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)));
        ctx.stroke();
      };
      line('rgba(60,36,14,0.55)', width + 4, 3);
      line('#a9844e', width, 0);
      line('#d2b07a', width * 0.45, -width * 0.2);
    };
    const T = BASIN.top;
    const B = BASIN.bottom;
    const M = BASIN.mid;
    // Querdämme
    [T, M, B].forEach((y) => {
      const t = (y - T) / (B - T);
      stroke([[colX(0, y) - 6, y], [colX(3, y) + 6, y]], 12 + t * 8);
    });
    // Längsdämme
    for (let i = 0; i < 4; i++) {
      const pts = [];
      for (let y = T; y <= B; y += 20) pts.push([colX(i, y), y]);
      stroke(pts, 10 + (i === 0 || i === 3 ? 4 : 0));
    }
    // Grasbüschel auf den Dämmen
    const r = rng(5);
    for (let k = 0; k < 120; k++) {
      const i = Math.floor(r() * 4);
      const y = T + r() * (B - T);
      const x = colX(i, y) + (r() - 0.5) * 8;
      ctx.strokeStyle = r() > 0.5 ? '#5e9a3a' : '#7fb342';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y - 7);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 6);
      ctx.stroke();
    }
  });
}

/** Schleuse im oberen Damm (wird zum Öffnen angehoben) */
export function paintGate(scene) {
  canvasTex(scene, 'nf-gate-posts', 70, 60, (ctx) => {
    ctx.fillStyle = '#6b3f1d';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 2.5;
    [[6, 0], [52, 0]].forEach(([x]) => {
      ctx.fillRect(x, 2, 12, 56);
      ctx.strokeRect(x, 2, 12, 56);
    });
    ctx.fillRect(4, 0, 62, 8);
    ctx.strokeRect(4, 0, 62, 8);
  });
  canvasTex(scene, 'nf-gate-plank', 40, 34, (ctx) => {
    ctx.fillStyle = '#a26b36';
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 2.5;
    ctx.fillRect(2, 2, 36, 30);
    ctx.strokeRect(2, 2, 36, 30);
    ctx.strokeStyle = 'rgba(61,36,18,0.5)';
    ctx.beginPath();
    ctx.moveTo(2, 12);
    ctx.lineTo(38, 12);
    ctx.moveTo(2, 22);
    ctx.lineTo(38, 22);
    ctx.stroke();
  });
}
