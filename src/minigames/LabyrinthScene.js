import { StationScene } from './StationScene.js';
import { choiceSeries } from './Parts.js';
import { generateMaze, findPath, paintMaze, gateTexture, lightTexture, LIGHT, TILE } from './MazePainter.js';
import { InputController } from '../systems/InputController.js';
import { VirtualJoystick } from '../ui/VirtualJoystick.js';
import { Button } from '../ui/Button.js';
import { coinTexture } from '../ui/ItemIcons.js';
import { softGlowTexture } from '../ui/UiTextures.js';
import { FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';

const SPEED = 210;
const FOOT = { w: 30, h: 18 };

/**
 * Finale, Teil 1: Das Labyrinth in der großen Pyramide.
 * Nebi begleitet die Spielfigur. Vier Rätseltore öffnen sich nur mit einer richtigen Antwort
 * (Fragen aus allen 16 Stationen, ohne Zeitdruck, mit Tipps). Am Ende wartet die Grabkammer.
 */
export class LabyrinthScene extends StationScene {
  constructor() {
    super('LabyrinthScene', { stationId: null, minigameId: 'finale-labyrinth', subtitle: 'Finale: Das Labyrinth der Pyramide' });
  }

  /** Nebi und die Spielfigur erscheinen nur bei Gesprächen und Rätseln am Bildschirmrand */
  placeCharacters() {
    super.placeCharacters();
    this.portraits = [this.player, this.npc];
    this.showPortraits(false);
  }

  showPortraits(on) {
    this.portraits.forEach((p) => p.setVisible(on));
    if (this.portraitShade) this.portraitShade.setVisible(on);
  }

  buildBackdrop() {
    this.maze = generateMaze(9, 6, this.cfg.seed || 31);
    const m = this.maze;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1b120b).setOrigin(0).setDepth(-1);
    this.world = this.add.container(0, 0).setDepth(0);
    this.world.add(this.add.image(0, 0, paintMaze(this, m)).setOrigin(0));
    // Fackeln an einigen Wandvorderseiten
    let n = 0;
    for (let y = 0; y < m.H - 1; y++)
      for (let x = 0; x < m.W; x++) {
        if (m.grid[y][x] !== '#' || m.grid[y + 1][x] !== '.' || (x * 7 + y * 3) % 5 !== 0) continue;
        const tx = x * TILE + TILE / 2;
        const ty = y * TILE + TILE * 0.62;
        const glow = this.add.image(tx, ty - 6, softGlowTexture(this)).setDisplaySize(150, 150).setTint(0xffb050).setAlpha(0.55);
        const torch = this.add.graphics();
        torch.fillStyle(0x7a4a24, 1).fillRect(tx - 4, ty - 4, 8, 24);
        torch.fillStyle(0xffc040, 1).fillEllipse(tx, ty - 10, 14, 22);
        torch.fillStyle(0xfff0b0, 1).fillEllipse(tx, ty - 8, 6, 10);
        this.world.add([glow, torch]);
        this.tweens.add({ targets: glow, alpha: { from: 0.4, to: 0.7 }, scale: { from: glow.scale * 0.92, to: glow.scale * 1.05 }, duration: 380 + (n % 4) * 90, yoyo: true, repeat: -1 });
        n++;
      }
    // Münzen in Sackgassen
    this.coins = m.coins.map((c) => {
      const img = this.add.image(c.x * TILE + TILE / 2, c.y * TILE + TILE / 2, coinTexture(this, 34));
      this.tweens.add({ targets: img, y: img.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.world.add(img);
      return { ...c, img, taken: false };
    });
    // Rätseltore
    const glyphs = ['sonne', 'anch', 'udjat', 'falke'];
    this.gates = m.gates.map((g, i) => {
      const img = this.add.image(g.x * TILE + TILE / 2, g.y * TILE + TILE / 2, gateTexture(this, i, glyphs[i]));
      this.world.add(img);
      return { ...g, i, img, open: false };
    });
    // Ausgang zur Grabkammer
    const ex = m.exit.x * TILE + TILE / 2;
    const ey = m.exit.y * TILE + TILE / 2;
    const exitGlow = this.add.image(ex, ey, softGlowTexture(this)).setDisplaySize(200, 200).setTint(0xffd070).setAlpha(0.7);
    this.tweens.add({ targets: exitGlow, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
    this.world.add(exitGlow);
    this.world.add(this.add.text(ex, ey, this.cfg.exitLabel, { fontFamily: FONTS.heading, fontSize: '15px', fontStyle: '700', color: '#fbf1d8', stroke: '#3d2412', strokeThickness: 4, align: 'center' }).setOrigin(0.5));
    // Spielfigur
    this.hero = this.add.image(m.start.x * TILE + TILE / 2, m.start.y * TILE + TILE * 0.8, `char-world-${this.characterId}`).setOrigin(0.5, 1).setScale(0.72);
    this.world.add(this.hero);
    this.trail = this.add.container(0, 0);
    this.world.add(this.trail);
    // Lichtschein (bildschirmfest, folgt der Figur)
    this.light = this.add.image(0, 0, lightTexture(this)).setDepth(40);
    // vier dunkle Flächen rund um den Lichtkreis
    this.shade = [0, 1, 2, 3].map(() => this.add.rectangle(0, 0, 10, 10, 0x120a04, LIGHT.edge).setOrigin(0).setDepth(40));
    this.portraitShade = this.add.rectangle(0, GAME_HEIGHT - 300, 340, 300, 0x1b120b, 0.35).setOrigin(0).setDepth(99).setVisible(false);
    // Zustand bei jedem Start zurücksetzen (die Szene kann mehrmals gestartet werden)
    this.moving = false;
    this.asking = false;
    this.leaving = false;
  }

  async run() {
    this.controls = new InputController(this);
    this.joystick = new VirtualJoystick(this, { x: 150, y: GAME_HEIGHT - 150, onChange: (x, y) => this.controls.setJoystick(x, y) });
    this.joystick.base.setDepth(860);
    this.joystick.knob.setDepth(861);
    this.hintBtn = new Button(this, GAME_WIDTH - 110, GAME_HEIGHT - 70, this.cfg.hintButton, { width: 170, height: 56, fontSize: 20, style: 'secondary', onClick: () => this.showHint() });
    this.hintBtn.setDepth(870);
    this.counter = this.add
      .text(GAME_WIDTH - 40, 110, '', { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#fbf1d8', stroke: '#1b120b', strokeThickness: 5, align: 'right' })
      .setOrigin(1, 0)
      .setDepth(870);
    this.updateCounter();
    this.follow(true);
    this.setControls(false);
    await this.wait(400);
    this.showPortraits(true);
    await this.say(this.cfg.intro);
    this.showPortraits(false);
    this.setControls(true);
  }

  setControls(on) {
    this.moving = on;
    this.joystick.setEnabled(on);
    this.joystick.setVisible(on);
    this.hintBtn.setVisible(on);
    if (this.counter) this.counter.setVisible(on);
    if (!on) this.controls.reset();
  }

  updateCounter() {
    const open = this.gates.filter((g) => g.open).length;
    const coins = this.coins.filter((c) => c.taken).length;
    this.counter.setText(`${this.cfg.gatesLabel}: ${open} / ${this.gates.length}\n${this.cfg.coinsLabel}: ${coins} / ${this.coins.length}`);
  }

  // ------------------------------------------------------------------ Bewegung
  blocked(px, py) {
    const m = this.maze;
    const pts = [
      [px - FOOT.w / 2, py - FOOT.h],
      [px + FOOT.w / 2, py - FOOT.h],
      [px - FOOT.w / 2, py],
      [px + FOOT.w / 2, py],
    ];
    return pts.some(([x, y]) => {
      const cx = Math.floor(x / TILE);
      const cy = Math.floor(y / TILE);
      if (!m.grid[cy] || m.grid[cy][cx] !== '.') return true;
      return this.gates.some((g) => !g.open && g.x === cx && g.y === cy);
    });
  }

  update(time, delta) {
    if (!this.hero) return;
    if (this.moving && !this.finished) {
      const v = this.controls.getVector();
      if (v.lengthSq() > 0.01) {
        const d = (SPEED * delta) / 1000;
        const nx = this.hero.x + v.x * d;
        if (!this.blocked(nx, this.hero.y)) this.hero.x = nx;
        const ny = this.hero.y + v.y * d;
        if (!this.blocked(this.hero.x, ny)) this.hero.y = ny;
        if (v.x) this.hero.setFlipX(v.x < 0);
        this.hero.setAngle(Math.sin(time / 70) * 3);
        this.checkSurroundings();
      } else this.hero.setAngle(0);
    }
    this.follow(false);
  }

  /** Welt so verschieben, dass die Figur in der Mitte bleibt (Kamera ohne Kamera) */
  follow(instant) {
    const m = this.maze;
    const tx = Math.min(0, Math.max(GAME_WIDTH - m.W * TILE, GAME_WIDTH / 2 - this.hero.x));
    const ty = Math.min(40, Math.max(GAME_HEIGHT - m.H * TILE, GAME_HEIGHT / 2 + 40 - this.hero.y));
    const k = instant ? 1 : 0.15;
    this.world.x += (tx - this.world.x) * k;
    this.world.y += (ty - this.world.y) * k;
    const lx = this.world.x + this.hero.x;
    const ly = this.world.y + this.hero.y - 40;
    const h = LIGHT.size / 2;
    this.light.setPosition(lx, ly);
    const [top, bottom, left, right] = this.shade;
    top.setPosition(0, 0).setSize(GAME_WIDTH, Math.max(0, ly - h));
    bottom.setPosition(0, ly + h).setSize(GAME_WIDTH, Math.max(0, GAME_HEIGHT - ly - h));
    left.setPosition(0, ly - h).setSize(Math.max(0, lx - h), LIGHT.size);
    right.setPosition(lx + h, ly - h).setSize(Math.max(0, GAME_WIDTH - lx - h), LIGHT.size);
  }

  cellOf() {
    return { x: Math.floor(this.hero.x / TILE), y: Math.floor((this.hero.y - 6) / TILE) };
  }

  checkSurroundings() {
    const c = this.cellOf();
    this.coins.forEach((coin) => {
      if (coin.taken || coin.x !== c.x || coin.y !== c.y) return;
      coin.taken = true;
      this.sfx('muenze', 0.6);
      this.tweens.add({ targets: coin.img, y: coin.img.y - 40, alpha: 0, duration: 400 });
      this.bonus(10, 1);
      this.floatText('+1', '#e0b043', this.world.x + coin.img.x, this.world.y + coin.img.y - 40);
      this.updateCounter();
    });
    const gate = this.gates.find((g) => !g.open && Math.abs(g.x * TILE + TILE / 2 - this.hero.x) + Math.abs(g.y * TILE + TILE / 2 - (this.hero.y - 30)) < TILE * 1.05);
    if (gate && !this.asking) this.askGate(gate);
    const m = this.maze;
    if (c.x === m.exit.x && c.y === m.exit.y && !this.leaving) this.reachExit();
  }

  // ------------------------------------------------------------------ Rätseltore
  pickQuestion(gate) {
    const content = this.cache.json.get('station-content');
    const range = this.cfg.gates[gate.i].stations;
    const pool = [];
    range.forEach((id) => {
      const quiz = (content[id] || { steps: [] }).steps.find((s) => s.type === 'quiz');
      if (quiz) quiz.questions.forEach((q) => pool.push(q));
    });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  async askGate(gate) {
    this.asking = true;
    this.setControls(false);
    const g = this.cfg.gates[gate.i];
    this.showPortraits(true);
    await this.say([{ speaker: 'Nebi', text: g.intro }]);
    const q = this.pickQuestion(gate);
    await choiceSeries(this, { title: g.title, questions: [{ ...q, step: `Tor ${gate.i + 1} von 4 · ${g.topic}` }] });
    this.panel.setVisible(false);
    this.showPortraits(false);
    gate.open = true;
    this.sfx('erfolg', 0.6);
    await this.tween({ targets: gate.img, alpha: 0, scaleY: 0.2, y: gate.img.y - 30, duration: 600, ease: 'Cubic.In' });
    this.updateCounter();
    this.asking = false;
    this.setControls(true);
  }

  // ------------------------------------------------------------------ Tipp: leuchtende Fußspuren
  showHint() {
    const target = this.gates.find((g) => !g.open) || this.maze.exit;
    const path = findPath(this.maze.grid, this.cellOf(), { x: target.x, y: target.y });
    this.trail.removeAll(true);
    path.slice(1, 9).forEach((p, i) => {
      const dot = this.add.circle(p.x * TILE + TILE / 2, p.y * TILE + TILE / 2, 9, 0xffe08a, 0.9).setAlpha(0);
      this.trail.add(dot);
      this.tweens.add({ targets: dot, alpha: { from: 0, to: 0.95 }, delay: i * 120, duration: 250, yoyo: true, hold: 1600, onComplete: () => dot.destroy() });
    });
    this.sfx('klick', 0.4);
  }

  async reachExit() {
    if (this.gates.some((g) => !g.open)) return;
    this.leaving = true;
    this.setControls(false);
    this.hero.setAngle(0);
    this.showPortraits(true);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
