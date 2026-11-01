import * as Phaser from 'phaser';
import { SCENES, PLAYER, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { makeShadowTexture } from '../world/WorldObjects.js';
import { prepareWorld } from '../world/WorldBuilder.js';
import { I18n, T } from '../systems/I18n.js';
import { loadFonts } from '../systems/Fonts.js';
import { loadGlyphs, decorateBuildings } from '../world/Hieroglyphs.js';


// Weltobjekte als SVG; Größenfaktor = Darstellungsgröße im Spiel
const WORLD_SVGS = [
  ['palme', 'assets/world/palme.svg', 1.0],
  ['haus-a', 'assets/world/haus-a.svg', 1.0],
  ['haus-b', 'assets/world/haus-b.svg', 1.0],
  ['tempel', 'assets/world/tempel.svg', 1.0],
  ['obelisk', 'assets/world/obelisk.svg', 0.9],
  ['felsen', 'assets/world/felsen.svg', 1.0],
  ['papyrus', 'assets/world/papyrus.svg', 0.85],
  ['kruege', 'assets/world/kruege.svg', 0.85],
  ['wegweiser', 'assets/world/wegweiser.svg', 0.75],
  ['boot', 'assets/world/boot.svg', 1.0],
  ['npc-schreiber', 'assets/npc/alter-schreiber.svg', 0.43],
  ['pyramide', 'assets/world/pyramide.svg', 1.0],
  ['pyramide-2', 'assets/world/pyramide-2.svg', 1.0],
  ['sphinx', 'assets/world/sphinx.svg', 1.0],
  ['palast', 'assets/world/palast.svg', 1.0],
  ['saeulenhaus', 'assets/world/saeulenhaus.svg', 1.0],
  ['speicher', 'assets/world/speicher.svg', 0.9],
  ['zelt', 'assets/world/zelt.svg', 1.0],
  ['standarte', 'assets/world/standarte.svg', 0.8],
  ['marktstand', 'assets/world/marktstand.svg', 0.9],
  ['weinlaube', 'assets/world/weinlaube.svg', 0.9],
  ['rind', 'assets/world/rind.svg', 0.8],
  ['berg', 'assets/world/berg.svg', 1.0],
  ['schaduf', 'assets/world/schaduf.svg', 1.0],
  ['npc-bauer', 'assets/npc/bauer.svg', 0.43],
  ['bauer-gross', 'assets/npc/bauer.svg', 0.95],
  ['npc-wesir', 'assets/npc/wesir.svg', 0.43],
  ['npc-wesir-gross', 'assets/npc/wesir.svg', 0.95],
  ['npc-pharao-gross', 'assets/npc/pharao.svg', 0.95],
  ['npc-hori', 'assets/npc/hori.svg', 0.43],
  ['npc-hori-gross', 'assets/npc/hori.svg', 0.95],
  ['npc-hauptmann', 'assets/npc/hauptmann.svg', 0.43],
  ['npc-hauptmann-gross', 'assets/npc/hauptmann.svg', 0.95],
  ['npc-priester', 'assets/npc/priester.svg', 0.43],
  ['npc-priester-gross', 'assets/npc/priester.svg', 0.95],
  ['npc-baeuerin', 'assets/npc/baeuerin.svg', 0.43],
  ['npc-baeuerin-gross', 'assets/npc/baeuerin.svg', 0.95],
  ['npc-fischer', 'assets/npc/fischer.svg', 0.43],
  ['npc-fischer-gross', 'assets/npc/fischer.svg', 0.95],
  ['npc-weinbaeuerin', 'assets/npc/weinbaeuerin.svg', 0.43],
  ['npc-weinbaeuerin-gross', 'assets/npc/weinbaeuerin.svg', 0.95],
  ['npc-haendlerin', 'assets/npc/haendlerin.svg', 0.43],
  ['npc-haendlerin-gross', 'assets/npc/haendlerin.svg', 0.95],
  ['npc-mutter', 'assets/npc/mutter.svg', 0.43],
  ['npc-mutter-gross', 'assets/npc/mutter.svg', 0.95],
  ['npc-spielkind', 'assets/npc/spielkind.svg', 0.43],
  ['npc-spielkind-gross', 'assets/npc/spielkind.svg', 0.95],
  ['npc-baumeister', 'assets/npc/baumeister.svg', 0.43],
  ['npc-baumeister-gross', 'assets/npc/baumeister.svg', 0.95],
  ['npc-tempelschreiber', 'assets/npc/tempelschreiber.svg', 0.43],
  ['npc-tempelschreiber-gross', 'assets/npc/tempelschreiber.svg', 0.95],
  ['npc-lehrer', 'assets/npc/lehrer.svg', 0.43],
  ['npc-lehrer-gross', 'assets/npc/lehrer.svg', 0.95],
  ['npc-gelehrter', 'assets/npc/gelehrter.svg', 0.43],
  ['npc-gelehrter-gross', 'assets/npc/gelehrter.svg', 0.95],
  ['npc-heiler', 'assets/npc/heiler.svg', 0.43],
  ['npc-heiler-gross', 'assets/npc/heiler.svg', 0.95],
  ['npc-mumie-gross', 'assets/npc/mumie.svg', 0.95],
  ['npc-schreiber-gross', 'assets/npc/alter-schreiber.svg', 0.95],
  ['pyramiden-tor', 'assets/world/pyramiden-tor.svg', 1.0],
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload() {
    this.createLoadingBar();
    this.load.json('characters', 'data/characters.json');
    this.load.json('dialogues-nilufer', 'data/dialogues/nilufer.json');
    this.load.json('map-aegypten', 'data/maps/aegypten.json');
    this.load.json('stations', 'data/stations.json');
    this.load.json('items', 'data/items.json');
    this.load.json('station-content', 'data/station-content.json');
    this.load.image('menu-map', 'assets/ui/karte-referenz.jpg');
    WORLD_SVGS.forEach(([key, path, scale]) => this.load.svg(key, path, { scale }));
    loadGlyphs(this);
    this.load.json('animals', 'data/animals.json');
    this.load.json('minigame-nilflut', 'data/minigames/nilflut.json');
    ['pharao', 'verwaltung', 'armee', 'gesellschaft', 'ackerbau', 'fischfang', 'wein', 'markt', 'familie', 'senet', 'pyramiden', 'hieroglyphen', 'schreiber', 'wissenschaft', 'medizin', 'finale-labyrinth', 'finale-mumie', 'finale-urkunde'].forEach((m) => this.load.json(`minigame-${m}`, `data/minigames/${m}.json`));
    ['nemes', 'krummstab', 'schreibtafel', 'thron', 'waage', 'faecher', 'pyramide', 'schwert', 'krokodil'].forEach((k) => this.load.image(`s2-${k}`, `assets/station2/${k}.png`));
    ['pharao', 'wesir', 'schreiber', 'soldat'].forEach((k) => this.load.image(`s3-${k}`, `assets/station3/${k}.png`));
    ['speer', 'bogen', 'schild', 'schwert', 'helm', 'streitwagen', 'pferd', 'trompete'].forEach((k) => this.load.image(`s4-${k}`, `assets/station4/${k}.png`));
    ['steinbloecke', 'schlitten', 'seile', 'saege', 'kupfernaegel', 'rampe', 'lot', 'sklaven'].forEach((k) => this.load.image(`s12-${k}`, `assets/station12/${k}.png`));
    ['zustand-trocken', 'zustand-flut', 'zustand-fruchtbar'].forEach((k) => this.load.image(k, `assets/station1/${k}.png`));
    this.load.on('filecomplete-json-animals', (key, type, data) => {
      data.species.forEach((s) => this.load.image(`animal-src-${s.id}`, `assets/animals/${s.id}.png`));
    });
    this.load.on('filecomplete-json-characters', (key, type, data) => {
      data.characters.forEach((c) => this.load.image(`char-src-${c.id}`, c.image));
    });
  }

  createLoadingBar() {
    const w = 420;
    const x = GAME_WIDTH / 2 - w / 2;
    const y = GAME_HEIGHT / 2 + 40;
    const bg = this.add.graphics();
    bg.fillStyle(0x2e1a0b, 1).fillRoundedRect(x - 4, y - 4, w + 8, 26, 12);
    bg.lineStyle(2, 0xe0b043, 1).strokeRoundedRect(x - 4, y - 4, w + 8, 26, 12);
    const bar = this.add.graphics();
    this.loadingText = this.add
      .text(GAME_WIDTH / 2, y + 50, 'Lade Bilder und Daten …', { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#e8d6b0' })
      .setOrigin(0.5);
    this.load.on('progress', (p) => {
      bar.clear();
      bar.fillStyle(0xe0b043, 1).fillRoundedRect(x, y, Math.max(18, w * p), 18, 9);
    });
  }

  async create() {
    // Warten, bis die Sprache gewählt ist (Sprachauswahl beim Start), dann alle Texte einmal übersetzen
    await I18n.ready;
    if (I18n.lang !== 'de') this.cache.json.entries.each((key, data) => I18n.translateJson(data));
    await loadFonts();
    this.prepareCharacterTextures();
    makeShadowTexture(this);
    decorateBuildings(this);
    this.cache.json.get('animals').species.forEach((sp) => {
      const src = this.textures.get(`animal-src-${sp.id}`).getSourceImage();
      makeScaled(this, src, `animal-${sp.id}`, sp.height);
      makeScaled(this, src, `animal-card-${sp.id}`, Math.min(220, Math.max(120, sp.height * 1.6)));
      makeSilhouette(this, `animal-card-${sp.id}`, `animal-shadow-${sp.id}`);
    });
    // Große Karte einmalig vorbereiten (Boden malen, Kollision, Bepflanzung)
    this.loadingText.setText('Die Welt wird gezeichnet …');
    const sub = document.querySelector('.boot-sub');
    if (sub) sub.textContent = T('Die Welt wird gezeichnet …');
    await new Promise((r) => setTimeout(r, 30));
    const t0 = performance.now();
    prepareWorld(this, 'map-aegypten');
    console.info(`Welt vorbereitet in ${Math.round(performance.now() - t0)} ms`);
    const boot = document.getElementById('boot-screen');
    if (boot) boot.classList.add('hidden');
    this.scene.launch(SCENES.AUDIO);
    this.scene.start(SCENES.MENU);
  }

  /**
   * Erzeugt aus den großen Figurenbildern hochwertig verkleinerte Fassungen
   * (Welt, Auswahlkarte, große Vorschau). Das vermeidet unscharfe Kanten beim Skalieren.
   */
  prepareCharacterTextures() {
    const chars = this.cache.json.get('characters').characters;
    chars.forEach((c) => {
      const src = this.textures.get(`char-src-${c.id}`).getSourceImage();
      makeScaled(this, src, `char-world-${c.id}`, PLAYER.displayHeight);
      makeScaled(this, src, `char-card-${c.id}`, 168);
      makeScaled(this, src, `char-big-${c.id}`, 300);
    });
  }
}

function makeScaled(scene, img, key, height) {
  if (scene.textures.exists(key)) return;
  const scale = height / img.height;
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.round(height);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // In zwei Schritten verkleinern -> weichere Kanten
  if (scale < 0.5) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.round(img.width * 0.5);
    tmp.height = Math.round(img.height * 0.5);
    const tctx = tmp.getContext('2d');
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
    ctx.drawImage(tmp, 0, 0, w, h);
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }
  tex.refresh();
}

/** Schattenbild (für noch nicht entdeckte Tiere) – funktioniert auch ohne WebGL */
function makeSilhouette(scene, srcKey, key) {
  if (scene.textures.exists(key)) return;
  const src = scene.textures.get(srcKey).getSourceImage();
  const tex = scene.textures.createCanvas(key, src.width, src.height);
  const ctx = tex.getContext();
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = 'rgba(90,65,40,0.45)';
  ctx.fillRect(0, 0, src.width, src.height);
  tex.refresh();
}

