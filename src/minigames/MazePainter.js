import { drawGlyphColumn, glyphKey } from '../world/Hieroglyphs.js';

/*
 * Labyrinth im Inneren der großen Pyramide (Finale).
 * Ein „perfektes“ Labyrinth (genau ein Weg von Start zu Ziel) wird aus einem festen Startwert
 * erzeugt – so ist es für alle Kinder gleich und die vier Rätseltore liegen sicher auf dem Weg.
 */

export const TILE = 96;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Erzeugt das Labyrinth: grid[y][x] = '#' (Wand) oder '.' (Gang) */
export function generateMaze(cw = 9, ch = 6, seed = 31) {
  const W = cw * 2 + 1;
  const H = ch * 2 + 1;
  const grid = [...Array(H)].map(() => Array(W).fill('#'));
  const r = rng(seed);
  const vis = new Set(['0,0']);
  const stack = [[0, 0]];
  grid[1][1] = '.';
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const nb = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]
      .map(([dx, dy]) => [cx + dx, cy + dy, dx, dy])
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < cw && ny < ch && !vis.has(`${nx},${ny}`));
    if (!nb.length) {
      stack.pop();
      continue;
    }
    const [nx, ny, dx, dy] = nb[Math.floor(r() * nb.length)];
    grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = '.';
    grid[ny * 2 + 1][nx * 2 + 1] = '.';
    vis.add(`${nx},${ny}`);
    stack.push([nx, ny]);
  }
  const start = { x: 1, y: 1 };
  const exit = { x: W - 2, y: H - 2 };
  const path = findPath(grid, start, exit);
  // Rätseltore bei 20, 40, 60 und 80 Prozent des Weges
  const gates = [0.2, 0.4, 0.6, 0.8].map((f) => {
    const p = path[Math.floor(path.length * f)];
    return { x: p.x, y: p.y };
  });
  // Münzen in Sackgassen abseits des Weges
  const onPath = new Set(path.map((p) => `${p.x},${p.y}`));
  const coins = [];
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (grid[y][x] !== '.' || onPath.has(`${x},${y}`)) continue;
      const open = [grid[y][x + 1], grid[y][x - 1], grid[y + 1][x], grid[y - 1][x]].filter((c) => c === '.').length;
      if (open === 1) coins.push({ x, y });
    }
  return { grid, W, H, start, exit, path, gates, coins };
}

/** Kürzester Weg im Gitter (Breitensuche); blocked: Menge gesperrter Zellen "x,y" */
export function findPath(grid, from, to, blocked = new Set()) {
  const key = (p) => `${p.x},${p.y}`;
  const prev = new Map([[key(from), null]]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c.x === to.x && c.y === to.y) break;
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach(([dx, dy]) => {
      const n = { x: c.x + dx, y: c.y + dy };
      const k = key(n);
      if (grid[n.y] && grid[n.y][n.x] === '.' && !prev.has(k) && !blocked.has(k)) {
        prev.set(k, c);
        q.push(n);
      }
    });
  }
  if (!prev.has(key(to))) return [];
  const out = [];
  let c = to;
  while (c) {
    out.push(c);
    c = prev.get(key(c));
  }
  return out.reverse();
}

/** Malt Boden, Wände (mit Hieroglyphen-Fries) und den Ausgang zur Grabkammer */
export function paintMaze(scene, maze) {
  const key = 'finale-maze';
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const { grid, W, H } = maze;
  const t = scene.textures.createCanvas(key, W * TILE, H * TILE);
  const ctx = t.getContext();
  const r = rng(77);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const px = x * TILE;
      const py = y * TILE;
      if (grid[y][x] === '.') {
        // Sandsteinplatten
        ctx.fillStyle = (x + y) % 2 ? '#c9a46a' : '#d2ae74';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = 'rgba(90,60,30,0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE / 2 - 2, TILE / 2 - 2);
        ctx.strokeRect(px + TILE / 2 + 1, py + TILE / 2 + 1, TILE / 2 - 2, TILE / 2 - 2);
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(120,80,40,0.18)' : 'rgba(255,240,210,0.2)';
          ctx.beginPath();
          ctx.arc(px + r() * TILE, py + r() * TILE, 1.5 + r() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Wandkrone (Draufsicht)
        ctx.fillStyle = '#5e4126';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(255,220,160,0.08)';
        ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
        ctx.strokeStyle = 'rgba(30,18,8,0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
      }
    }
  // Vorderseiten der Wände (dort, wo darunter ein Gang liegt) mit Hieroglyphen-Fries
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#' || grid[y + 1][x] !== '.') continue;
      const px = x * TILE;
      const py = y * TILE + TILE * 0.45;
      const g = ctx.createLinearGradient(0, py, 0, py + TILE * 0.55);
      g.addColorStop(0, '#e6c891');
      g.addColorStop(1, '#c79c62');
      ctx.fillStyle = g;
      ctx.fillRect(px, py, TILE, TILE * 0.55);
      ctx.fillStyle = '#2f6aa6';
      ctx.fillRect(px, py, TILE, 5);
      ctx.fillStyle = '#b0302a';
      ctx.fillRect(px, py + 5, TILE, 3);
      // zwei kurze Spalten von oben nach unten
      [0, 1].forEach((k) =>
        drawGlyphColumn(scene, ctx, { x: px + 10 + k * 40, y: py + 10, w: 34, h: TILE * 0.55 - 12 }, { seed: x * 13 + y * 7 + k, face: 'R', alpha: 0.9 }),
      );
    }
  // Tor zur Grabkammer am Ausgang
  const ex = maze.exit.x * TILE;
  const ey = maze.exit.y * TILE;
  ctx.fillStyle = 'rgba(255,214,120,0.35)';
  ctx.fillRect(ex, ey, TILE, TILE);
  t.refresh();
  return key;
}

/** Rätseltor: Steintür mit einem großen Zeichen */
export function gateTexture(scene, i, glyph) {
  const key = `finale-gate-${i}`;
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, TILE, TILE);
  const ctx = t.getContext();
  const g = ctx.createLinearGradient(0, 0, 0, TILE);
  g.addColorStop(0, '#9a8466');
  g.addColorStop(1, '#6e5a42');
  ctx.fillStyle = g;
  ctx.fillRect(4, 4, TILE - 8, TILE - 8);
  ctx.strokeStyle = '#e0b043';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, TILE - 12, TILE - 12);
  ctx.fillStyle = '#f2e2b6';
  ctx.beginPath();
  ctx.arc(TILE / 2, TILE / 2, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d2412';
  ctx.lineWidth = 3;
  ctx.stroke();
  const img = scene.textures.get(glyphKey(glyph)).getSourceImage();
  const s = Math.min(44 / img.width, 44 / img.height);
  ctx.drawImage(img, TILE / 2 - (img.width * s) / 2, TILE / 2 - (img.height * s) / 2, img.width * s, img.height * s);
  t.refresh();
  return key;
}

/** Warmes Licht um die Spielfigur, außen dunkel (nicht schwarz – es soll nicht gruselig sein) */
export const LIGHT = { size: 1100, edge: 0.72 };
export function lightTexture(scene) {
  const key = 'finale-light';
  if (scene.textures.exists(key)) return key;
  const S = LIGHT.size;
  const t = scene.textures.createCanvas(key, S, S);
  const ctx = t.getContext();
  const g = ctx.createRadialGradient(S / 2, S / 2, 120, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(18,10,4,0)');
  g.addColorStop(0.45, 'rgba(18,10,4,0.4)');
  g.addColorStop(1, `rgba(18,10,4,${LIGHT.edge})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  t.refresh();
  return key;
}
