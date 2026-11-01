/**
 * Gezeichnete Bildkarten-Symbole (120 × 120) für die Minispiele der Stationen 5–8:
 * Pflanzen, Fanggeräte, Werkzeuge. Einheitlicher Stil: dunkle Kontur, warme Farben.
 */
const S = 120;
const INK = '#3d2412';

function make(scene, key, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, S, S);
  const c = t.getContext();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 3;
  draw(c);
  t.refresh();
  return key;
}

function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.stroke();
}

function stalk(c, x, y, h, lean, color, grain) {
  c.strokeStyle = '#7a8a2a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const t = 0.55 + i * 0.075;
    const px = x + lean * t;
    const py = y - h * t;
    ellipse(c, px - 4, py, 3.4, 6, grain, -0.5);
    ellipse(c, px + 4, py, 3.4, 6, grain, 0.5);
  }
}

const DRAW = {
  gerste: (c) => {
    [-24, 0, 24].forEach((dx, i) => stalk(c, 60 + dx * 0.4, 112, 92, dx, '#d8b04a', '#e8c35a'));
    c.strokeStyle = '#d8b04a';
    c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.moveTo(40 + i * 4, 30 + (i % 3) * 6);
      c.lineTo(36 + i * 4, 10 + (i % 3) * 6);
      c.stroke();
    }
  },
  weizen: (c) => [-18, 0, 18].forEach((dx) => stalk(c, 60 + dx * 0.3, 112, 96, dx, '#d8a640', '#e2b04a')),
  zwiebel: (c) => {
    c.strokeStyle = '#5e9a3a';
    c.lineWidth = 4;
    [[-8, 10], [0, 4], [8, 12]].forEach(([dx, top]) => {
      c.beginPath();
      c.moveTo(60, 50);
      c.quadraticCurveTo(60 + dx, 30, 60 + dx * 2, top);
      c.stroke();
    });
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(60, 46);
    c.bezierCurveTo(100, 60, 100, 108, 60, 110);
    c.bezierCurveTo(20, 108, 20, 60, 60, 46);
    c.fillStyle = '#c96a3a';
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(61,36,18,0.45)';
    c.lineWidth = 2;
    [[-14], [0], [14]].forEach(([dx]) => {
      c.beginPath();
      c.moveTo(60, 50);
      c.quadraticCurveTo(60 + dx * 1.8, 80, 60 + dx * 0.5, 108);
      c.stroke();
    });
  },
  knoblauch: (c) => {
    c.beginPath();
    c.moveTo(60, 24);
    c.bezierCurveTo(108, 50, 104, 108, 60, 110);
    c.bezierCurveTo(16, 108, 12, 50, 60, 24);
    c.fillStyle = '#f4eee0';
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(61,36,18,0.4)';
    [-16, 0, 16].forEach((dx) => {
      c.beginPath();
      c.moveTo(60, 28);
      c.quadraticCurveTo(60 + dx * 2, 70, 60 + dx, 108);
      c.stroke();
    });
  },
  melone: (c) => {
    ellipse(c, 60, 66, 46, 38, '#5e9a3a');
    c.strokeStyle = '#3a6a22';
    c.lineWidth = 5;
    [-28, -10, 10, 28].forEach((dx) => {
      c.beginPath();
      c.moveTo(60 + dx * 0.4, 30);
      c.quadraticCurveTo(60 + dx * 1.4, 66, 60 + dx * 0.4, 102);
      c.stroke();
    });
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(60, 30);
    c.quadraticCurveTo(66, 18, 74, 16);
    c.stroke();
  },
  trauben: (c) => {
    [[48, 40], [64, 40], [80, 40], [40, 56], [56, 56], [72, 56], [88, 56], [48, 72], [64, 72], [80, 72], [56, 88], [72, 88], [64, 102]].forEach(([x, y]) =>
      ellipse(c, x, y, 9, 9, '#6a2b6e'),
    );
    c.beginPath();
    c.moveTo(64, 30);
    c.quadraticCurveTo(64, 14, 76, 10);
    c.stroke();
    ellipse(c, 44, 20, 16, 9, '#5e9a3a', -0.3);
  },
  datteln: (c) => {
    c.strokeStyle = '#c47a2a';
    c.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(60, 14);
      c.quadraticCurveTo(30 + i * 8, 40, 28 + i * 8, 60);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 2;
    [[30, 66], [44, 72], [58, 70], [72, 74], [86, 66], [38, 88], [54, 92], [70, 92], [84, 86], [62, 106]].forEach(([x, y]) => ellipse(c, x, y, 7, 11, '#8a3a1a'));
  },
  feigen: (c) => {
    [[42, 70], [78, 70], [60, 92]].forEach(([x, y]) => {
      c.beginPath();
      c.moveTo(x, y - 30);
      c.bezierCurveTo(x + 26, y - 10, x + 24, y + 20, x, y + 20);
      c.bezierCurveTo(x - 24, y + 20, x - 26, y - 10, x, y - 30);
      c.fillStyle = '#7a3a6a';
      c.fill();
      c.stroke();
    });
    ellipse(c, 60, 22, 22, 10, '#5e9a3a');
  },
  kartoffel: (c) => {
    c.beginPath();
    c.moveTo(24, 66);
    c.bezierCurveTo(24, 30, 98, 28, 100, 62);
    c.bezierCurveTo(102, 96, 30, 104, 24, 66);
    c.fillStyle = '#c99a5a';
    c.fill();
    c.stroke();
    c.fillStyle = '#8a5a2c';
    [[44, 54], [70, 50], [80, 74], [52, 80]].forEach(([x, y]) => {
      c.beginPath();
      c.arc(x, y, 3, 0, Math.PI * 2);
      c.fill();
    });
  },
  mais: (c) => {
    c.beginPath();
    c.moveTo(60, 12);
    c.bezierCurveTo(82, 30, 82, 90, 60, 110);
    c.bezierCurveTo(38, 90, 38, 30, 60, 12);
    c.fillStyle = '#f2c42c';
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(122,74,10,0.6)';
    c.lineWidth = 1.5;
    for (let y = 24; y < 104; y += 8) {
      c.beginPath();
      c.moveTo(46, y);
      c.lineTo(74, y);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(60, 110);
    c.quadraticCurveTo(24, 90, 20, 40);
    c.quadraticCurveTo(40, 70, 54, 104);
    c.closePath();
    c.fillStyle = '#7fb342';
    c.fill();
    c.stroke();
  },
  tomate: (c) => {
    ellipse(c, 60, 70, 42, 36, '#d0352a');
    c.fillStyle = '#5e9a3a';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 ? 7 : 20;
      c.lineTo(60 + Math.cos(a) * r, 38 + Math.sin(a) * r * 0.5);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.ellipse(44, 58, 8, 12, -0.4, 0, Math.PI * 2);
    c.fill();
  },
  kakao: (c) => {
    c.beginPath();
    c.moveTo(60, 12);
    c.bezierCurveTo(98, 34, 98, 90, 60, 110);
    c.bezierCurveTo(22, 90, 22, 34, 60, 12);
    c.fillStyle = '#b8642a';
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(61,36,18,0.5)';
    [-20, -8, 8, 20].forEach((dx) => {
      c.beginPath();
      c.moveTo(60, 14);
      c.quadraticCurveTo(60 + dx * 1.6, 60, 60, 108);
      c.stroke();
    });
  },
  netz: (c) => {
    c.beginPath();
    c.moveTo(14, 20);
    c.lineTo(106, 20);
    c.quadraticCurveTo(100, 100, 60, 108);
    c.quadraticCurveTo(20, 100, 14, 20);
    c.fillStyle = 'rgba(217,196,154,0.5)';
    c.fill();
    c.stroke();
    c.save();
    c.clip();
    c.strokeStyle = '#8a6a3a';
    c.lineWidth = 2;
    for (let k = -120; k < 240; k += 12) {
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k + 120, 120);
      c.moveTo(k + 120, 0);
      c.lineTo(k, 120);
      c.stroke();
    }
    c.restore();
    c.lineWidth = 5;
    c.strokeStyle = '#6b3f1d';
    c.beginPath();
    c.moveTo(10, 20);
    c.lineTo(110, 20);
    c.stroke();
    [[30, 22], [60, 22], [90, 22]].forEach(([x, y]) => ellipse(c, x, y, 5, 5, '#b8853f'));
  },
  harpune: (c) => {
    c.lineWidth = 6;
    c.strokeStyle = '#6b3f1d';
    c.beginPath();
    c.moveTo(18, 104);
    c.lineTo(96, 26);
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.fillStyle = '#c9c2b4';
    c.beginPath();
    c.moveTo(110, 12);
    c.lineTo(86, 26);
    c.lineTo(92, 32);
    c.lineTo(80, 40);
    c.lineTo(98, 34);
    c.lineTo(94, 28);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#d9c49a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(40, 82);
    c.bezierCurveTo(20, 60, 60, 50, 30, 30);
    c.stroke();
  },
  angel: (c) => {
    c.lineWidth = 5;
    c.strokeStyle = '#8a5a2c';
    c.beginPath();
    c.moveTo(14, 108);
    c.quadraticCurveTo(50, 40, 100, 14);
    c.stroke();
    c.lineWidth = 1.6;
    c.strokeStyle = '#3d2412';
    c.beginPath();
    c.moveTo(100, 14);
    c.lineTo(100, 84);
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(100, 84);
    c.lineTo(100, 96);
    c.quadraticCurveTo(100, 104, 92, 102);
    c.lineTo(90, 96);
    c.stroke();
  },
  reuse: (c) => {
    c.beginPath();
    c.moveTo(14, 40);
    c.lineTo(94, 52);
    c.lineTo(110, 66);
    c.lineTo(94, 80);
    c.lineTo(14, 92);
    c.closePath();
    c.fillStyle = '#c9a060';
    c.fill();
    c.stroke();
    c.strokeStyle = '#7a5418';
    c.lineWidth = 2;
    for (let x = 26; x < 100; x += 12) {
      c.beginPath();
      c.moveTo(x, 42 + (x - 14) * 0.15);
      c.lineTo(x, 90 - (x - 14) * 0.15);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 3;
    ellipse(c, 14, 66, 8, 26, '#e0c088');
  },
  sichel: (c) => {
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(28, 104);
    c.lineTo(40, 70);
    c.stroke();
    c.fillStyle = '#8a5a2c';
    c.fillRect(24, 72, 18, 34);
    c.strokeRect(24, 72, 18, 34);
    c.beginPath();
    c.moveTo(40, 72);
    c.bezierCurveTo(40, 20, 104, 10, 106, 50);
    c.bezierCurveTo(90, 30, 56, 34, 48, 76);
    c.closePath();
    c.fillStyle = '#c9a46a';
    c.fill();
    c.stroke();
  },
  // ---------------------------------------------------------------- Station 9: Waren auf dem Markt
  tuch: (c) => {
    c.fillStyle = '#f4ecd6';
    c.beginPath();
    c.moveTo(18, 40);
    c.lineTo(96, 30);
    c.lineTo(104, 86);
    c.lineTo(24, 96);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#2f6aa6';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(22, 84);
    c.lineTo(102, 74);
    c.stroke();
    c.strokeStyle = '#b0302a';
    c.beginPath();
    c.moveTo(20, 52);
    c.lineTo(98, 42);
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(26 + i * 13, 96 - i * 1.6);
      c.lineTo(26 + i * 13, 106 - i * 1.6);
      c.stroke();
    }
  },
  bett: (c) => {
    c.fillStyle = '#b8853f';
    c.fillRect(14, 54, 92, 16);
    c.strokeRect(14, 54, 92, 16);
    c.fillStyle = '#f2e2b6';
    c.fillRect(18, 46, 84, 10);
    c.strokeRect(18, 46, 84, 10);
    // Löwenfüße
    [[20, 70], [96, 70]].forEach(([x, y]) => {
      c.fillStyle = '#8a5a2c';
      c.beginPath();
      c.moveTo(x - 4, y);
      c.lineTo(x + 4, y);
      c.lineTo(x + 6, y + 28);
      c.lineTo(x - 8, y + 30);
      c.closePath();
      c.fill();
      c.stroke();
    });
    c.fillStyle = '#8a5a2c';
    c.fillRect(92, 30, 12, 26);
    c.strokeRect(92, 30, 12, 26);
  },
  sandalen: (c) => {
    [[44, 0.15], [78, -0.1]].forEach(([x, r]) => {
      c.save();
      c.translate(x, 62);
      c.rotate(r);
      c.fillStyle = '#c9a46a';
      c.beginPath();
      c.ellipse(0, 0, 15, 40, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#7a4a24';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-13, 6);
      c.quadraticCurveTo(0, -24, 13, 6);
      c.moveTo(0, -22);
      c.lineTo(0, -34);
      c.stroke();
      c.restore();
    });
  },
  oelkrug: (c) => {
    c.fillStyle = '#c2703a';
    c.beginPath();
    c.moveTo(48, 22);
    c.lineTo(72, 22);
    c.lineTo(70, 34);
    c.bezierCurveTo(100, 44, 100, 92, 60, 108);
    c.bezierCurveTo(20, 92, 20, 44, 50, 34);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#e0b043';
    c.fillRect(44, 14, 32, 10);
    c.strokeRect(44, 14, 32, 10);
    c.strokeStyle = '#7a3a1a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(34, 62);
    c.quadraticCurveTo(60, 70, 86, 62);
    c.stroke();
  },
  getreidesack: (c) => {
    c.fillStyle = '#d9c08a';
    c.beginPath();
    c.moveTo(42, 34);
    c.bezierCurveTo(14, 60, 18, 108, 60, 108);
    c.bezierCurveTo(102, 108, 106, 60, 78, 34);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#e8c35a';
    c.beginPath();
    c.ellipse(60, 30, 20, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#7a4a24';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(42, 40);
    c.lineTo(78, 40);
    c.stroke();
  },
  fischkorb: (c) => {
    ['#7fa6b8', '#5f8aa0', '#8fb6c8'].forEach((f, i) => {
      c.save();
      c.translate(40 + i * 20, 48 - (i % 2) * 8);
      c.rotate(-0.5 + i * 0.4);
      ellipse(c, 0, 0, 22, 9, f);
      c.beginPath();
      c.moveTo(20, 0);
      c.lineTo(30, -8);
      c.lineTo(30, 8);
      c.closePath();
      c.fillStyle = f;
      c.fill();
      c.stroke();
      c.restore();
    });
    c.fillStyle = '#b8853f';
    c.beginPath();
    c.moveTo(14, 56);
    c.lineTo(106, 56);
    c.lineTo(94, 106);
    c.lineTo(26, 106);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#7a5418';
    c.lineWidth = 2;
    [70, 84, 98].forEach((y) => {
      c.beginPath();
      c.moveTo(20, y);
      c.lineTo(100, y);
      c.stroke();
    });
  },
  haus: (c) => {
    c.fillStyle = '#e2c48a';
    c.fillRect(20, 44, 80, 62);
    c.strokeRect(20, 44, 80, 62);
    c.fillStyle = '#d2a866';
    c.fillRect(14, 36, 92, 10);
    c.strokeRect(14, 36, 92, 10);
    c.fillStyle = '#5a3a1e';
    c.fillRect(50, 72, 20, 34);
    c.strokeRect(50, 72, 20, 34);
    c.fillRect(30, 56, 12, 10);
    c.fillRect(78, 56, 12, 10);
    c.fillStyle = '#e8d6a8';
    c.fillRect(74, 18, 20, 18);
    c.strokeRect(74, 18, 20, 18);
  },
  armreif: (c) => {
    c.lineWidth = 3;
    c.fillStyle = '#e0b043';
    c.beginPath();
    c.ellipse(60, 62, 40, 26, 0, 0, Math.PI * 2);
    c.ellipse(60, 62, 28, 15, 0, 0, Math.PI * 2, true);
    c.fill('evenodd');
    c.stroke();
    ['#2f6aa6', '#b0302a', '#2f6aa6'].forEach((f, i) => ellipse(c, 38 + i * 22, 86 - (i === 1 ? 4 : 0), 5, 5, f));
  },
  // ---------------------------------------------------------------- Station 11: Spielzeug
  ball: (c) => {
    ellipse(c, 60, 62, 38, 38, '#c08a4a');
    c.strokeStyle = '#7a4a24';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(24, 50);
    c.bezierCurveTo(50, 70, 70, 70, 96, 50);
    c.moveTo(30, 86);
    c.bezierCurveTo(50, 66, 70, 66, 90, 86);
    c.stroke();
    c.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.moveTo(34 + i * 7, 60 + Math.sin(i) * 2);
      c.lineTo(36 + i * 7, 66 + Math.sin(i) * 2);
      c.stroke();
    }
  },
  kreisel: (c) => {
    c.fillStyle = '#c9964e';
    c.beginPath();
    c.moveTo(20, 46);
    c.quadraticCurveTo(60, 30, 100, 46);
    c.lineTo(62, 106);
    c.lineTo(58, 106);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#2f6aa6';
    c.beginPath();
    c.moveTo(30, 58);
    c.quadraticCurveTo(60, 48, 90, 58);
    c.lineTo(84, 66);
    c.quadraticCurveTo(60, 58, 36, 66);
    c.closePath();
    c.fill();
    c.fillStyle = '#8a5a2c';
    c.fillRect(55, 16, 10, 26);
    c.strokeRect(55, 16, 10, 26);
  },
  holztier: (c) => {
    // Krokodil aus Holz auf Rädern (Buchvorlage S. 70)
    c.fillStyle = '#b8853f';
    c.beginPath();
    c.moveTo(8, 62);
    c.lineTo(36, 48);
    c.lineTo(84, 46);
    c.lineTo(112, 56);
    c.lineTo(84, 70);
    c.lineTo(30, 72);
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 2;
    for (let x = 40; x < 84; x += 10) {
      c.beginPath();
      c.moveTo(x, 48);
      c.lineTo(x + 4, 42);
      c.lineTo(x + 8, 48);
      c.stroke();
    }
    ellipse(c, 24, 58, 3, 3, INK);
    c.lineWidth = 3;
    c.fillStyle = '#8a5a2c';
    c.fillRect(30, 72, 60, 8);
    c.strokeRect(30, 72, 60, 8);
    [38, 82].forEach((x) => ellipse(c, x, 90, 12, 12, '#7a4a24'));
    c.strokeStyle = '#7a4a24';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(108, 58);
    c.quadraticCurveTo(116, 90, 98, 108);
    c.stroke();
  },
  puppe: (c) => {
    c.fillStyle = '#b8853f';
    c.beginPath();
    c.moveTo(40, 34);
    c.lineTo(80, 34);
    c.lineTo(72, 108);
    c.lineTo(48, 108);
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = '#2f6aa6';
    [50, 62, 74, 86].forEach((y) => {
      c.beginPath();
      c.moveTo(46, y);
      c.lineTo(74, y);
      c.stroke();
    });
    c.strokeStyle = INK;
    c.lineWidth = 3;
    ellipse(c, 60, 22, 14, 14, '#c98652');
    c.fillStyle = '#1b120b';
    [44, 52, 68, 76].forEach((x) => {
      c.beginPath();
      c.arc(x, 14, 3.5, 0, Math.PI * 2);
      c.fill();
    });
    c.beginPath();
    c.moveTo(40, 40);
    c.lineTo(24, 60);
    c.moveTo(80, 40);
    c.lineTo(96, 60);
    c.stroke();
  },
  fahrrad: (c) => {
    c.lineWidth = 4;
    ellipse(c, 30, 78, 22, 22, 'rgba(0,0,0,0)');
    ellipse(c, 90, 78, 22, 22, 'rgba(0,0,0,0)');
    c.strokeStyle = '#b0302a';
    c.beginPath();
    c.moveTo(30, 78);
    c.lineTo(52, 48);
    c.lineTo(84, 48);
    c.lineTo(90, 78);
    c.moveTo(52, 48);
    c.lineTo(62, 78);
    c.lineTo(84, 48);
    c.moveTo(30, 78);
    c.lineTo(62, 78);
    c.moveTo(80, 36);
    c.lineTo(84, 48);
    c.stroke();
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(44, 40);
    c.lineTo(60, 40);
    c.moveTo(74, 34);
    c.lineTo(88, 34);
    c.stroke();
  },
  konsole: (c) => {
    c.fillStyle = '#4a4f5a';
    c.beginPath();
    c.moveTo(20, 44);
    c.quadraticCurveTo(60, 36, 100, 44);
    c.quadraticCurveTo(116, 84, 96, 92);
    c.quadraticCurveTo(80, 96, 72, 80);
    c.lineTo(48, 80);
    c.quadraticCurveTo(40, 96, 24, 92);
    c.quadraticCurveTo(4, 84, 20, 44);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#d8dde6';
    c.fillRect(30, 56, 16, 5);
    c.fillRect(35.5, 50.5, 5, 16);
    ['#b0302a', '#3f7a26', '#2f6aa6', '#e0b043'].forEach((f, i) => ellipse(c, 80 + [0, 8, 0, -8][i], 50 + [0, 8, 16, 8][i], 4, 4, f));
  },
  // ---------------------------------------------------------------- Station 14: Schreibzeug
  binse: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.7);
    c.fillStyle = '#c9a46a';
    c.fillRect(-4, -50, 8, 96);
    c.strokeRect(-4, -50, 8, 96);
    // zerkautes Ende
    c.strokeStyle = '#7a5418';
    c.lineWidth = 1.5;
    [-3, -1, 1, 3].forEach((d) => {
      c.beginPath();
      c.moveTo(d, -50);
      c.lineTo(d * 1.8, -58);
      c.stroke();
    });
    c.restore();
  },
  palette: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.6);
    c.fillStyle = '#d9b072';
    c.fillRect(-14, -52, 28, 104);
    c.strokeRect(-14, -52, 28, 104);
    ellipse(c, 0, -38, 6, 6, '#1b120b');
    ellipse(c, 0, -22, 6, 6, '#b0302a');
    c.fillStyle = '#8a5a2c';
    c.fillRect(-5, -6, 10, 48);
    c.strokeRect(-5, -6, 10, 48);
    c.restore();
  },
  papyrusrolle: (c) => {
    c.fillStyle = '#f2e2b6';
    c.fillRect(20, 34, 74, 56);
    c.strokeRect(20, 34, 74, 56);
    ellipse(c, 96, 62, 10, 30, '#e8d29c');
    ellipse(c, 96, 62, 4, 12, '#c9a46a');
    c.strokeStyle = '#7a5418';
    c.lineWidth = 2;
    [46, 58, 70, 82].forEach((y) => {
      c.beginPath();
      c.moveTo(28, y);
      c.lineTo(80, y);
      c.stroke();
    });
  },
  tonscherbe: (c) => {
    c.fillStyle = '#c2703a';
    c.beginPath();
    c.moveTo(18, 40);
    c.lineTo(70, 20);
    c.lineTo(104, 48);
    c.lineTo(92, 96);
    c.lineTo(40, 104);
    c.lineTo(14, 76);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#1b120b';
    c.lineWidth = 2.5;
    [[34, 52], [52, 46], [70, 44], [36, 70], [58, 66], [78, 64], [44, 86], [66, 84]].forEach(([x, y]) => {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 10, y - 2);
      c.stroke();
    });
  },
  pinsel: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(0.7);
    c.fillStyle = '#8a5a2c';
    c.fillRect(-4, -20, 8, 70);
    c.strokeRect(-4, -20, 8, 70);
    c.fillStyle = '#d9c08a';
    c.beginPath();
    c.moveTo(-8, -20);
    c.lineTo(8, -20);
    c.lineTo(3, -50);
    c.lineTo(-3, -50);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#7a5418';
    c.lineWidth = 1.5;
    for (let i = -6; i <= 6; i += 3) {
      c.beginPath();
      c.moveTo(i, -22);
      c.lineTo(i * 0.4, -48);
      c.stroke();
    }
    c.restore();
  },
  fueller: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.7);
    c.fillStyle = '#1d2f6f';
    c.fillRect(-8, -30, 16, 70);
    c.strokeRect(-8, -30, 16, 70);
    c.fillStyle = '#d8dde6';
    c.beginPath();
    c.moveTo(-8, -30);
    c.lineTo(8, -30);
    c.lineTo(0, -54);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#e0b043';
    c.fillRect(-9, 10, 18, 5);
    c.restore();
  },
  bleistift: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(0.7);
    c.fillStyle = '#e0b043';
    c.fillRect(-7, -34, 14, 76);
    c.strokeRect(-7, -34, 14, 76);
    c.fillStyle = '#f2d6a8';
    c.beginPath();
    c.moveTo(-7, -34);
    c.lineTo(7, -34);
    c.lineTo(0, -54);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#3d3d3d';
    c.beginPath();
    c.moveTo(-2.5, -47);
    c.lineTo(2.5, -47);
    c.lineTo(0, -54);
    c.closePath();
    c.fill();
    c.fillStyle = '#e88a9a';
    c.fillRect(-7, 42, 14, 10);
    c.strokeRect(-7, 42, 14, 10);
    c.restore();
  },
  radierer: (c) => {
    c.save();
    c.translate(60, 62);
    c.rotate(-0.25);
    c.fillStyle = '#f2f2f2';
    c.fillRect(-40, -18, 46, 36);
    c.strokeRect(-40, -18, 46, 36);
    c.fillStyle = '#2f6aa6';
    c.fillRect(6, -18, 34, 36);
    c.strokeRect(6, -18, 34, 36);
    c.restore();
  },
  // ---------------------------------------------------------------- Station 15: Zahlzeichen (nach der Buchvorlage S. 112)
  'zahl-1': (c) => {
    c.fillStyle = '#3d2412';
    c.fillRect(54, 22, 12, 78);
  },
  'zahl-10': (c) => {
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(34, 102);
    c.lineTo(34, 54);
    c.quadraticCurveTo(34, 22, 60, 22);
    c.quadraticCurveTo(86, 22, 86, 54);
    c.lineTo(86, 102);
    c.stroke();
  },
  'zahl-100': (c) => {
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(60, 104);
    c.lineTo(60, 52);
    c.bezierCurveTo(60, 18, 98, 22, 92, 48);
    c.bezierCurveTo(88, 66, 66, 62, 70, 44);
    c.stroke();
  },
  'zahl-1000': (c) => {
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(60, 108);
    c.lineTo(60, 52);
    c.stroke();
    c.fillStyle = '#3d2412';
    c.beginPath();
    c.ellipse(60, 108, 22, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(60, 56);
    c.quadraticCurveTo(36, 40, 44, 14);
    c.quadraticCurveTo(60, 34, 60, 18);
    c.quadraticCurveTo(60, 34, 76, 14);
    c.quadraticCurveTo(84, 40, 60, 56);
    c.fill();
  },
  // ---------------------------------------------------------------- Station 16: Medizin
  knochen: (c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.6);
    c.fillStyle = '#f4ecd6';
    c.fillRect(-36, -8, 72, 16);
    c.strokeRect(-36, -8, 72, 16);
    [[-40, -10], [-40, 10], [40, -10], [40, 10]].forEach(([x, y]) => ellipse(c, x, y, 12, 12, '#f4ecd6'));
    c.fillRect(-36, -7, 72, 14);
    c.restore();
  },
  zahn: (c) => {
    c.fillStyle = '#fbf8ee';
    c.beginPath();
    c.moveTo(30, 36);
    c.bezierCurveTo(30, 14, 54, 16, 60, 26);
    c.bezierCurveTo(66, 16, 90, 14, 90, 36);
    c.bezierCurveTo(90, 60, 84, 70, 80, 104);
    c.quadraticCurveTo(72, 108, 68, 80);
    c.quadraticCurveTo(60, 70, 52, 80);
    c.quadraticCurveTo(48, 108, 40, 104);
    c.bezierCurveTo(36, 70, 30, 60, 30, 36);
    c.closePath();
    c.fill();
    c.stroke();
    ellipse(c, 74, 38, 7, 5, '#6b3f1d');
  },
  auge: (c) => {
    c.fillStyle = '#fbf8ee';
    c.beginPath();
    c.moveTo(12, 60);
    c.quadraticCurveTo(60, 20, 108, 60);
    c.quadraticCurveTo(60, 100, 12, 60);
    c.closePath();
    c.fill();
    c.stroke();
    ellipse(c, 60, 60, 18, 18, '#3f8aa0');
    ellipse(c, 60, 60, 8, 8, '#1b120b');
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(16, 40);
    c.quadraticCurveTo(60, 8, 104, 40);
    c.stroke();
  },
  mohn: (c) => {
    c.strokeStyle = '#3f7a26';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(60, 112);
    c.quadraticCurveTo(54, 80, 60, 58);
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    [[-18, -4], [18, -4], [0, -20], [-10, 10], [10, 10]].forEach(([dx, dy]) => ellipse(c, 60 + dx, 40 + dy, 17, 15, '#c0392b'));
    ellipse(c, 60, 40, 9, 9, '#1b120b');
  },
  honig: (c) => {
    c.fillStyle = '#c2703a';
    c.beginPath();
    c.moveTo(30, 40);
    c.lineTo(90, 40);
    c.bezierCurveTo(100, 70, 92, 104, 60, 106);
    c.bezierCurveTo(28, 104, 20, 70, 30, 40);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#f0b42a';
    c.beginPath();
    c.moveTo(28, 40);
    c.lineTo(92, 40);
    c.lineTo(92, 48);
    c.quadraticCurveTo(70, 46, 66, 64);
    c.quadraticCurveTo(62, 48, 28, 48);
    c.closePath();
    c.fill();
    c.stroke();
    ellipse(c, 60, 40, 32, 8, '#e0a52c');
  },
  skarabaeus: (c) => {
    c.lineWidth = 3;
    [-1, 1].forEach((s) => {
      [32, 54, 76].forEach((y, i) => {
        c.beginPath();
        c.moveTo(60 + s * 26, y);
        c.lineTo(60 + s * (40 + i * 2), y + (i - 1) * 10);
        c.stroke();
      });
    });
    ellipse(c, 60, 24, 14, 10, '#2f8a7a');
    ellipse(c, 60, 64, 28, 38, '#2f8a7a');
    c.beginPath();
    c.moveTo(60, 30);
    c.lineTo(60, 100);
    c.moveTo(34, 48);
    c.lineTo(86, 48);
    c.stroke();
  },
};

/** Textur eines Symbols anlegen (Schlüssel: ic-<name>) */
export function icon(scene, name) {
  return make(scene, `ic-${name}`, DRAW[name]);
}

export function prepareIcons(scene, names) {
  names.forEach((n) => icon(scene, n));
}
