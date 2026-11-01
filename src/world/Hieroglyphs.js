/**
 * Hieroglyphen als Schmuck auf Tempeln, Palästen, Obelisken und Säulen.
 * Die Zeichen stammen aus der bereitgestellten Hieroglyphen-Grafik (public/assets/hieroglyphen/).
 * Sie werden – wie in Ägypten üblich – in senkrechten Spalten von oben nach unten angeordnet.
 * Alle Zeichen einer Spalte schauen in dieselbe Richtung (zum Zeilenanfang hin).
 *
 * WICHTIG: Die Zeichenfolgen sind Schmuck und ergeben keinen echten ägyptischen Text.
 */

export const GLYPHS = [
  'falke', 'schilfblatt', 'geier-fluegel', 'mann', 'frau', 'mann-stab', 'schakal', 'udjat', 'geier', 'ibis',
  'falke-braun', 'vogel-gruen', 'kobra', 'rind', 'ka', 'loewe', 'flachs', 'schilf-doppel', 'schilfblatt-2', 'brot',
  'sonne', 'fuss', 'scheibe', 'eule', 'wasser', 'haus', 'federn', 'schlange', 'lotus', 'arm', 'stab', 'sichel',
  'tuch', 'pfahl', 'seil', 'schlinge', 'korb', 'anch', 'krug', 'sitz', 'schale', 'huegel', 'pflanze', 'riegel',
  'vase', 'tisch', 'flachs-2', 'hornviper', 'brote', 'teich', 'schilffeld',
];

/** Blickrichtung der Zeichen in der Vorlage (L = nach links, R = nach rechts) */
const FACING = {
  falke: 'L', geier: 'L', ibis: 'L', 'falke-braun': 'L', 'vogel-gruen': 'L', kobra: 'L', hornviper: 'L', arm: 'L', fuss: 'L',
  mann: 'R', frau: 'R', 'mann-stab': 'R', schakal: 'R', loewe: 'R', rind: 'R', schlange: 'R',
};

/** Schmale, gut lesbare Zeichen für Säulen und Spalten */
const POOL = [
  'falke', 'anch', 'schilfblatt', 'brot', 'wasser', 'eule', 'udjat', 'sonne', 'ibis', 'kobra', 'mann', 'lotus',
  'korb', 'flachs', 'arm', 'geier', 'schlinge', 'krug', 'fuss', 'federn', 'schakal', 'huegel', 'stab', 'frau',
  'vogel-gruen', 'teich', 'schale', 'seil', 'mann-stab', 'tuch', 'hornviper', 'pflanze',
];

export function glyphKey(name) {
  return `hg-${name}`;
}

export function loadGlyphs(scene) {
  GLYPHS.forEach((g) => scene.load.image(glyphKey(g), `assets/hieroglyphen/${g}.png`));
}

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Reproduzierbare Zeichenfolge für eine Spalte */
export function glyphSequence(seed, count) {
  const r = rng(seed * 7919 + 13);
  const out = [];
  for (let i = 0; i < count; i++) {
    let g;
    do g = POOL[Math.floor(r() * POOL.length)];
    while (out.length && g === out[out.length - 1]);
    out.push(g);
  }
  return out;
}

/**
 * Zeichnet eine senkrechte Hieroglyphen-Spalte auf einen Canvas.
 * rect: { x, y, w, h } · opts: { seed, face: 'L' | 'R', frame, ink, alpha, gap }
 */
export function drawGlyphColumn(scene, ctx, rect, opts = {}) {
  const { seed = 1, face = 'R', frame = false, alpha = 1, gap = 0.18, glyphs = null } = opts;
  const { x, y, w, h } = rect;
  ctx.save();
  if (frame) {
    ctx.fillStyle = 'rgba(250,236,200,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(90,55,25,0.75)';
    ctx.lineWidth = Math.max(1, w * 0.04);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  const pad = w * 0.1;
  const maxW = w - pad * 2;
  let cy = y + pad;
  const list = glyphs ? [...glyphs] : glyphSequence(seed, 40);
  let i = 0;
  while (i < list.length) {
    const name = list[i++];
    const tex = scene.textures.get(glyphKey(name));
    if (!tex || tex.key === '__MISSING') continue;
    const img = tex.getSourceImage();
    // Breite Zeichen werden schmaler, hohe Zeichen bekommen höchstens 1,3-fache Spaltenbreite
    let gw = maxW;
    let gh = (img.height / img.width) * gw;
    if (gh > maxW * 1.3) {
      gh = maxW * 1.3;
      gw = (img.width / img.height) * gh;
    }
    if (cy + gh > y + h - pad) {
      if (glyphs) break;
      continue;
    }
    const flip = FACING[name] && FACING[name] !== face;
    const gx = x + (w - gw) / 2;
    if (flip) {
      ctx.save();
      ctx.translate(gx + gw, cy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, gw, gh);
      ctx.restore();
    } else ctx.drawImage(img, gx, cy, gw, gh);
    cy += gh + maxW * gap;
    if (!glyphs && cy > y + h - pad - maxW * 0.3) break;
  }
  ctx.restore();
}

/**
 * Spalten auf den Gebäudegrafiken (Koordinaten in Texturpixeln).
 * Nur Tempel, Palast, Obelisk und Säulenhalle bekommen Hieroglyphen:
 * Laut Buchvorlage waren sie heilige Zeichen für religiöse Texte, Grab- und Tempelinschriften.
 */
const BUILDING_COLUMNS = {
  tempel: { frame: true, cols: [[40, 108, 30, 160], [78, 108, 30, 160], [116, 108, 30, 160], [234, 108, 30, 160], [272, 108, 30, 160], [310, 108, 30, 160]] },
  palast: { frame: false, cols: [[62, 160, 22, 160], [112, 160, 22, 160], [176, 160, 24, 160], [362, 160, 24, 160], [426, 160, 22, 160], [476, 160, 22, 160]] },
  obelisk: { frame: false, scale: 0.9, cols: [[34, 62, 22, 220]] },
  saeulenhaus: { frame: false, cols: [[50, 118, 20, 120], [106, 118, 20, 120], [193, 118, 20, 120], [250, 118, 20, 120]] },
};

/** Backt Hieroglyphen-Spalten fest in die Gebäudetexturen ein (einmalig beim Start). */
export function decorateBuildings(scene) {
  Object.entries(BUILDING_COLUMNS).forEach(([key, def], bi) => {
    if (!scene.textures.exists(key)) return;
    const src = scene.textures.get(key).getSourceImage();
    const tmp = `${key}-hg-tmp`;
    const t = scene.textures.createCanvas(tmp, src.width, src.height);
    const ctx = t.getContext();
    ctx.drawImage(src, 0, 0);
    const s = def.scale || 1;
    def.cols.forEach(([x, y, w, h], ci) => {
      // Spalten links der Mitte schauen nach rechts, rechts der Mitte nach links (symmetrisch zum Eingang)
      const face = x + w / 2 < src.width / (2 * s) ? 'R' : 'L';
      drawGlyphColumn(scene, ctx, { x: x * s, y: y * s, w: w * s, h: h * s }, { seed: bi * 31 + ci * 7 + 3, face, frame: def.frame });
    });
    t.refresh();
    scene.textures.remove(key);
    scene.textures.renameTexture(tmp, key);
  });
}
