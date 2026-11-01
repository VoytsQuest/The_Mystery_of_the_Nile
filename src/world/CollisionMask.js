/**
 * Erzeugt die Kollision für alle Gewässer: Die Wasserflächen werden in ein kleines
 * Raster gezeichnet (eine Zelle = CELL Pixel). Zusammenhängende Wasserzellen einer Zeile
 * werden zu einem Rechteck zusammengefasst. Stege und Brücken werden „ausgeschnitten“.
 */
export const CELL = 20;

export function buildWaterMask(map, rivers, carveRects = []) {
  const cols = Math.ceil(map.width / CELL);
  const rows = Math.ceil(map.height / CELL);
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(1 / CELL, 1 / CELL);
  ctx.fillStyle = '#000';
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  };
  // Ein schmaler Uferstreifen bleibt begehbar (nasser Sand)
  rivers.channels.forEach((c) => poly(c.outline({ pad: -16 })));
  poly(rivers.seaPolygon(map.width).map((p) => ({ x: p.x, y: p.y - 14 })));
  rivers.lakes.forEach((l) => {
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, Math.max(10, l.rx - 14), Math.max(10, l.ry - 12), 0, 0, Math.PI * 2);
    ctx.fill();
  });
  carveRects.forEach((r) => ctx.clearRect(r.x, r.y, r.w, r.h));
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const blocked = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) blocked[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  return { cols, rows, blocked, isBlocked: (x, y) => {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return true;
    return blocked[cy * cols + cx] === 1;
  } };
}

/** Wandelt die Maske in möglichst wenige statische Kollisionsrechtecke um. */
export function addMaskColliders(scene, mask, staticGroup) {
  const { cols, rows, blocked } = mask;
  let count = 0;
  // Zeilen mit identischen Abschnitten werden vertikal zusammengefasst
  let open = new Map(); // key "x1-x2" -> {y, h}
  const flush = (keep) => {
    open.forEach((r, k) => {
      if (!keep.has(k)) {
        const [x1, x2] = k.split('-').map(Number);
        const zone = scene.add.zone(((x1 + x2) / 2) * CELL, (r.y + r.h / 2) * CELL, (x2 - x1) * CELL, r.h * CELL);
        staticGroup.add(zone);
        count++;
        open.delete(k);
      }
    });
  };
  for (let y = 0; y <= rows; y++) {
    const runs = new Set();
    if (y < rows) {
      let x = 0;
      while (x < cols) {
        if (blocked[y * cols + x]) {
          const s = x;
          while (x < cols && blocked[y * cols + x]) x++;
          runs.add(`${s}-${x}`);
        } else x++;
      }
    }
    flush(runs);
    runs.forEach((k) => {
      if (open.has(k)) open.get(k).h++;
      else open.set(k, { y, h: 1 });
    });
  }
  return count;
}
