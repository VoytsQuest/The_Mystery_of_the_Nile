import { RiverSystem } from './RiverSystem.js';
import { Ferry } from './Ferry.js';
import { buildWaterMask } from './CollisionMask.js';
import { paintTerrain } from './TerrainPainter.js';
import { Placer } from './Scatter.js';
import { placeAnimals } from './Animals.js';

/**
 * Bereitet die große Karte einmalig vor (während des Ladebildschirms):
 * Flusssystem, Wegpunkte, Kollisionsmaske, gemalter Boden und automatische Bepflanzung.
 * Das Ergebnis liegt in der Registry und wird von der WorldScene wiederverwendet.
 */
export function prepareWorld(scene, mapKey = 'map-aegypten') {
  const cacheKey = `world:${mapKey}`;
  if (scene.registry.has(cacheKey)) return scene.registry.get(cacheKey);

  const map = scene.cache.json.get(mapKey);
  const rivers = new RiverSystem(map.rivers);
  const ferries = (map.ferries || []).map((f) => new Ferry(null, f, rivers));
  const ferryById = Object.fromEntries(ferries.map((f) => [f.id, f]));
  const stationPos = Object.fromEntries(map.stations.map((s) => [s.id, { x: s.x, y: s.y }]));

  const resolve = (pt) => {
    if (Array.isArray(pt)) return pt;
    const [kind, id, side] = String(pt).split(':');
    if (kind === 'station') {
      const s = stationPos[Number(id)];
      return [s.x, s.y + 40];
    }
    if (kind === 'ferry') return ferryById[id].landing(side);
    throw new Error(`Unbekannter Wegpunkt: ${pt}`);
  };
  const paths = (map.paths || []).map((p) => ({ width: p.width, points: p.points.map(resolve) }));
  // Wege bis auf die Stege verlängern
  ferries.forEach((f) => {
    ['west', 'east'].forEach((side) => {
      const l = f.landing(side);
      const tip = f.tip(side);
      paths.push({ width: 44, points: [l, [side === 'west' ? f.west - 30 : f.east + 30, tip.y]] });
    });
  });

  const carve = ferries.flatMap((f) => f.carveRects());
  const mask = buildWaterMask(map, rivers, carve);
  const terrain = paintTerrain(scene, { ...map, paths }, rivers);

  const stationPoints = map.stations.map((s) => ({ x: s.x, y: s.y }));
  const ferryPoints = ferries.flatMap((f) => [{ x: f.west, y: f.y }, { x: f.east, y: f.y }]);
  const placer = new Placer(map, rivers, mask, paths, stationPoints, ferryPoints);
  const scattered = placer.generate();

  // Goldmünzen entlang der Wege (reproduzierbar, IDs bleiben gleich)
  const coins = [];
  const cfg = map.coins || { spacing: 360, start: 160, value: 1 };
  (map.paths || []).forEach((p, pi) => {
    const pts = p.points.map(resolve);
    let carry = cfg.start;
    let k = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      let d = carry;
      while (d < len) {
        const t = d / len;
        const side = k % 2 ? 1 : -1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const x = ax + (bx - ax) * t + nx * side * 14;
        const y = ay + (by - ay) * t + ny * side * 14;
        const nearStation = map.stations.some((st) => Math.hypot(st.x - x, st.y - y) < 150);
        if (!nearStation && !mask.isBlocked(x, y)) coins.push({ id: `m${pi}-${k}`, kind: 'coin', value: cfg.value, x: Math.round(x), y: Math.round(y) });
        k++;
        d += cfg.spacing;
      }
      carry = d - len;
    }
  });
  const pickups = [...coins, ...(map.pickups || []).map((p) => ({ ...p, kind: 'item' }))];

  // Fundstücke und Wege freihalten, dann die Tiere verteilen
  pickups.forEach((p) => placer.reserve(p.x, p.y, 40));
  const animalsData = scene.cache.json.get('animals');
  const animals = animalsData ? placeAnimals(animalsData, { map, rivers, mask, placer, ferries }) : [];

  const world = { map, rivers, ferries: ferries.map((f) => f), paths, mask, terrain, scattered, stationPos, pickups, animals };
  scene.registry.set(cacheKey, world);
  return world;
}
