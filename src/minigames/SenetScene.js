import { StationScene, PANEL } from './StationScene.js';
import { selectGrid, trueFalse } from './Parts.js';
import { paintPlayground } from './Backdrops.js';
import { prepareIcons } from './Icons.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

/*
 * Vereinfachtes Senet. Die echten Regeln sind nicht überliefert (Buchvorlage S. 70);
 * diese Spielregeln sind für das Lernspiel festgelegt und werden im Spiel so benannt.
 */
const SQ = 54;
const BOARD = { x: 272, y: 318 }; // linke obere Ecke
const LUCKY = [14, 25]; // Feld 15 und 26: noch einmal werfen
const WATER = 26; // Feld 27: zurück auf Feld 15
const PIECES = 3;

function squarePos(i) {
  const row = Math.floor(i / 10);
  const k = i % 10;
  const col = row === 1 ? 9 - k : k;
  return { x: BOARD.x + col * SQ + SQ / 2, y: BOARD.y + row * SQ + SQ / 2 };
}

/** Level 11 – Spiel und Spaß für Groß und Klein (Spielplatz, Minispiel „Senet“) */
export class SenetScene extends StationScene {
  constructor() {
    super('SenetScene', { stationId: 11, minigameId: 'senet', subtitle: 'Minispiel: Senet' });
  }

  buildBackdrop() {
    prepareIcons(this, ['ball', 'kreisel', 'holztier', 'puppe', 'fahrrad', 'konsole']);
    this.add.image(0, 0, paintPlayground(this)).setOrigin(0).setDepth(0).setInteractive();
    [[90, 290, 0.7], [1190, 290, 0.75], [980, 300, 0.55]].forEach(([x, y, s]) => this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(2));
    this.add.image(250, 350, 'papyrus').setOrigin(0.5, 1).setScale(0.8).setDepth(3);
    this.add.image(640, 350, 'papyrus').setOrigin(0.5, 1).setScale(0.7).setDepth(3);
    this.makePieceTextures();
    this.boardBox = this.add.container(0, 0).setDepth(40).setVisible(false);
  }

  makePieceTextures() {
    if (this.textures.exists('senet-kegel')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf4ecd6, 1).lineStyle(3, 0x3d2412, 1);
    g.beginPath();
    g.moveTo(20, 4);
    g.lineTo(34, 40);
    g.lineTo(6, 40);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillStyle(0xe0b043, 1).fillCircle(20, 8, 6).strokeCircle(20, 8, 6);
    g.generateTexture('senet-kegel', 40, 44);
    g.clear();
    g.fillStyle(0x2f6aa6, 1).lineStyle(3, 0x1b120b, 1);
    g.fillRoundedRect(8, 4, 24, 10, 4).strokeRoundedRect(8, 4, 24, 10, 4);
    g.fillRect(13, 13, 14, 16).strokeRect(13, 13, 14, 16);
    g.fillRoundedRect(8, 28, 24, 12, 4).strokeRoundedRect(8, 28, 24, 12, 4);
    g.generateTexture('senet-spule', 40, 44);
    g.destroy();
  }

  async run() {
    this.awarded = false;
    this.pending = null;
    this.busy = false;
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.toys, cols: 3, tileW: 118, tileH: 128 });
    await this.say(this.cfg.senetIntro);
    let again = true;
    while (again) again = await this.playSenet();
    this.boardBox.setVisible(false);
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  // ------------------------------------------------------------------ Spielbrett
  drawBoard() {
    this.boardBox.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(0x7a4a24, 1).lineStyle(4, 0x3d2412, 1);
    g.fillRoundedRect(BOARD.x - 16, BOARD.y - 16, SQ * 10 + 32, SQ * 3 + 32, 12).strokeRoundedRect(BOARD.x - 16, BOARD.y - 16, SQ * 10 + 32, SQ * 3 + 32, 12);
    for (let i = 0; i < 30; i++) {
      const p = squarePos(i);
      const special = LUCKY.includes(i) || i === WATER;
      g.fillStyle(special ? 0xf6d77a : i % 2 ? 0xe8cf9a : 0xf2e2b6, 1).lineStyle(2, 0x3d2412, 1);
      g.fillRect(p.x - SQ / 2 + 2, p.y - SQ / 2 + 2, SQ - 4, SQ - 4).strokeRect(p.x - SQ / 2 + 2, p.y - SQ / 2 + 2, SQ - 4, SQ - 4);
    }
    this.boardBox.add(g);
    // Feldnummern und Symbole
    for (let i = 0; i < 30; i++) {
      const p = squarePos(i);
      this.boardBox.add(this.add.text(p.x - SQ / 2 + 5, p.y - SQ / 2 + 3, String(i + 1), { fontFamily: FONTS.body, fontSize: '11px', fontStyle: '700', color: '#9a7a4a' }));
    }
    const sym = this.add.graphics();
    this.drawAnkh(sym, squarePos(LUCKY[0]));
    this.drawStar(sym, squarePos(LUCKY[1]));
    this.drawWater(sym, squarePos(WATER));
    this.boardBox.add(sym);
    // Pfeile für die Laufrichtung
    const arrows = this.add.graphics().lineStyle(3, 0xe0b043, 1);
    [[BOARD.x + SQ * 10 + 6, BOARD.y + SQ / 2, BOARD.y + SQ * 1.5], [BOARD.x - 6, BOARD.y + SQ * 1.5, BOARD.y + SQ * 2.5]].forEach(([x, y1, y2]) => {
      arrows.beginPath();
      arrows.arc(x, (y1 + y2) / 2, (y2 - y1) / 2, -Math.PI / 2, Math.PI / 2, x < BOARD.x);
      arrows.strokePath();
    });
    this.boardBox.add(arrows);
    // Legende unter dem Brett
    const lg = this.add.graphics().fillStyle(0xfbf1d8, 0.92).lineStyle(2, 0x9a6a1c, 1);
    const ly = BOARD.y + SQ * 3 + 40;
    lg.fillRoundedRect(BOARD.x - 16, ly, SQ * 10 + 32, 62, 10).strokeRoundedRect(BOARD.x - 16, ly, SQ * 10 + 32, 62, 10);
    this.boardBox.add(lg);
    this.boardBox.add(
      this.add.text(BOARD.x, ly + 8, this.cfg.legend, { fontFamily: FONTS.body, fontSize: '16px', fontStyle: '700', color: '#3b2614', lineSpacing: 2, wordWrap: { width: SQ * 10 } }),
    );
    // Start und Ziel
    const lab = { fontFamily: FONTS.heading, fontSize: '17px', fontStyle: '700', color: '#fbf1d8', stroke: '#3d2412', strokeThickness: 5 };
    const s0 = squarePos(0);
    const s29 = squarePos(29);
    this.boardBox.add(this.add.text(s0.x, BOARD.y - 18, 'Start', lab).setOrigin(0.5, 1));
    this.boardBox.add(this.add.text(s29.x, BOARD.y + SQ * 3 + 16, 'Ziel', lab).setOrigin(0.5, 0));
  }

  drawAnkh(g, p) {
    g.lineStyle(4, 0x7a4a24, 1);
    g.strokeEllipse(p.x, p.y - 9, 12, 14);
    g.lineBetween(p.x, p.y - 2, p.x, p.y + 18);
    g.lineBetween(p.x - 10, p.y + 2, p.x + 10, p.y + 2);
  }

  drawStar(g, p) {
    g.fillStyle(0xc0503a, 1);
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 6 : 15;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      pts.push({ x: p.x + Math.cos(a) * r, y: p.y + 4 + Math.sin(a) * r });
    }
    g.fillPoints(pts, true);
  }

  drawWater(g, p) {
    g.lineStyle(3, 0x2f6aa6, 1);
    [-8, 2, 12].forEach((dy) => {
      g.beginPath();
      g.moveTo(p.x - 16, p.y + dy);
      for (let k = 1; k <= 4; k++) g.lineTo(p.x - 16 + k * 8, p.y + dy + (k % 2 ? -5 : 0));
      g.strokePath();
    });
  }

  // ------------------------------------------------------------------ Spiel
  /** Ein Spiel Senet. Liefert true, wenn noch einmal gespielt werden soll. */
  playSenet() {
    const c = this.cfg.game;
    this.drawBoard();
    this.boardBox.setVisible(true);
    this.showPanel(c.title, c.step, c.text);
    this.pieces = [];
    [0, 2, 4].forEach((sq) => this.addPiece('me', sq));
    [1, 3, 5].forEach((sq) => this.addPiece('npc', sq));
    const top = this.textBottom() + 10;
    this.stickG = this.add.graphics();
    this.statusText = this.add
      .text(0, top + 104, '', { fontFamily: FONTS.body, fontSize: '19px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: 350 } })
      .setOrigin(0.5, 0);
    this.scoreLine = this.add.text(0, top + 4, '', { fontFamily: FONTS.heading, fontSize: '16px', fontStyle: '700', color: '#9a6a1c', align: 'center' }).setOrigin(0.5, 0);
    this.pBody.add([this.stickG, this.statusText, this.scoreLine]);
    this.stickTop = top + 30;
    this.drawSticks(null);
    this.updateScoreLine();
    return new Promise((resolve) => {
      this.gameResolve = resolve;
      this.throwBtn = new Button(this, 0, PANEL.h / 2 - 40, 'Stäbe werfen', { width: 240, height: 56, fontSize: 22, onClick: () => this.playerThrow() });
      this.pBody.add(this.throwBtn);
      this.turn = 'me';
      this.busy = false;
      this.setStatus(c.yourTurn);
    });
  }

  addPiece(side, sq) {
    const p = squarePos(sq);
    const img = this.add.image(p.x, p.y + 4, side === 'me' ? 'senet-kegel' : 'senet-spule').setDepth(45);
    const piece = { side, sq, img, off: false };
    img.setInteractive({ useHandCursor: true });
    img.on('pointerup', () => this.pieceTapped(piece));
    this.pieces.push(piece);
    this.boardBox.add(img);
  }

  at(sq) {
    return this.pieces.find((p) => !p.off && p.sq === sq);
  }

  updateScoreLine() {
    const mine = this.pieces.filter((p) => p.side === 'me' && p.off).length;
    const his = this.pieces.filter((p) => p.side === 'npc' && p.off).length;
    this.scoreLine.setText(`Im Ziel – du: ${mine} von ${PIECES} · Bata: ${his} von ${PIECES}`);
  }

  setStatus(t) {
    this.statusText.setText(t);
  }

  /** Vier Wurfstäbe: helle Seiten zählen, keine helle Seite = 5 */
  throwSticks() {
    const sides = [0, 1, 2, 3].map(() => Math.random() < 0.5);
    const light = sides.filter(Boolean).length;
    return { sides, value: light === 0 ? 5 : light };
  }

  drawSticks(sides) {
    const g = this.stickG.clear();
    for (let k = 0; k < 4; k++) {
      const x = -96 + k * 52;
      const lightSide = sides ? sides[k] : k % 2 === 0;
      g.fillStyle(lightSide ? 0xf4ecd6 : 0x6b3f1d, 1).lineStyle(3, 0x3d2412, 1);
      g.fillRoundedRect(x, this.stickTop, 36, 64, 8).strokeRoundedRect(x, this.stickTop, 36, 64, 8);
      if (!sides) g.fillStyle(0x000000, 0.15).fillRoundedRect(x, this.stickTop, 36, 64, 8);
    }
  }

  async animateThrow() {
    this.sfx('klick', 0.4);
    for (let k = 0; k < 6; k++) {
      this.drawSticks([0, 1, 2, 3].map(() => Math.random() < 0.5));
      await this.wait(70);
    }
    const t = this.throwSticks();
    this.drawSticks(t.sides);
    return t.value;
  }

  /** Mögliche Züge einer Seite für eine Wurfzahl */
  movesFor(side, n) {
    return this.pieces
      .filter((p) => p.side === side && !p.off)
      .map((p) => ({ piece: p, to: p.sq + n }))
      .filter((m) => m.to > 29 || !(this.at(m.to) && this.at(m.to).side === side));
  }

  async playerThrow() {
    if (this.turn !== 'me' || this.busy || this.pending) return;
    this.busy = true;
    this.throwBtn.setEnabled(false);
    const n = await this.animateThrow();
    const moves = this.movesFor('me', n);
    if (!moves.length) {
      this.setStatus(this.cfg.game.noMove.replace('{n}', n));
      await this.wait(1600);
      this.busy = false;
      return this.npcTurn();
    }
    this.pending = { n, moves };
    this.setStatus(this.cfg.game.pick.replace('{n}', n));
    moves.forEach((m) => this.tweens.add({ targets: m.piece.img, scale: 1.25, duration: 380, yoyo: true, repeat: -1 }));
    this.busy = false;
  }

  async pieceTapped(piece) {
    if (this.turn !== 'me' || !this.pending || this.busy) return;
    const m = this.pending.moves.find((mv) => mv.piece === piece);
    if (!m) {
      if (piece.side === 'npc') this.bubble(this.cfg.game.notYours, 'info');
      else this.bubble(this.cfg.game.blocked, 'info');
      return;
    }
    this.pending.moves.forEach((mv) => {
      this.tweens.killTweensOf(mv.piece.img);
      mv.piece.img.setScale(1);
    });
    this.pending = null;
    this.hideBubble();
    this.busy = true;
    const extra = await this.doMove(m);
    this.busy = false;
    if (this.checkWin()) return;
    if (extra) {
      this.setStatus(this.cfg.game.extraMe);
      this.throwBtn.setEnabled(true);
      return;
    }
    this.npcTurn();
  }

  /** Führt einen Zug aus. Liefert true, wenn noch einmal geworfen werden darf. */
  async doMove({ piece, to }) {
    const from = piece.sq;
    for (let s = from + 1; s <= Math.min(to, 29); s++) {
      const p = squarePos(s);
      await this.tween({ targets: piece.img, x: p.x, y: p.y + 4, duration: 110 });
    }
    if (to > 29) {
      piece.off = true;
      piece.sq = 99;
      this.sfx('fund', 0.5);
      await this.tween({ targets: piece.img, x: BOARD.x + SQ * 10 + 60, alpha: 0, duration: 300 });
      this.updateScoreLine();
      this.setStatus(piece.side === 'me' ? this.cfg.game.offMe : this.cfg.game.offNpc);
      await this.wait(700);
      return false;
    }
    const other = this.pieces.find((p) => p !== piece && !p.off && p.sq === to);
    if (other) {
      // Tauschen: die getroffene Figur springt auf das Startfeld des Zuges
      other.sq = from;
      const p = squarePos(from);
      this.tween({ targets: other.img, x: p.x, y: p.y + 4, duration: 260 });
      this.setStatus(piece.side === 'me' ? this.cfg.game.swapMe : this.cfg.game.swapNpc);
      await this.wait(600);
    }
    piece.sq = to;
    if (to === WATER) {
      let back = LUCKY[0];
      while (this.at(back) && back > 0) back--;
      this.sfx('falsch', 0.4);
      this.setStatus(piece.side === 'me' ? this.cfg.game.waterMe : this.cfg.game.waterNpc);
      await this.wait(500);
      piece.sq = back;
      const p = squarePos(back);
      await this.tween({ targets: piece.img, x: p.x, y: p.y + 4, duration: 500, ease: 'Sine.InOut' });
      return false;
    }
    if (LUCKY.includes(to)) {
      this.sfx('richtig', 0.4);
      return true;
    }
    return false;
  }

  /** Bata zieht: bevorzugt Ziel, Glücksfelder und Tauschen, meidet das Wasser */
  async npcTurn() {
    this.turn = 'npc';
    this.throwBtn.setEnabled(false);
    await this.wait(600);
    let extra = true;
    while (extra) {
      this.setStatus(this.cfg.game.npcThrows);
      await this.wait(500);
      const n = await this.animateThrow();
      const moves = this.movesFor('npc', n);
      if (!moves.length) {
        this.setStatus(this.cfg.game.npcNoMove.replace('{n}', n));
        await this.wait(1300);
        break;
      }
      const score = (m) => {
        let s = m.piece.sq * 0.1 + Math.random() * 3;
        if (m.to > 29) s += 40;
        else {
          if (LUCKY.includes(m.to)) s += 20;
          if (m.to === WATER) s -= 30;
          const o = this.at(m.to);
          if (o && o.side === 'me') s += 8;
        }
        return s;
      };
      const best = moves.reduce((a, b) => (score(b) > score(a) ? b : a));
      this.setStatus(this.cfg.game.npcMoves.replace('{n}', n));
      await this.wait(500);
      extra = await this.doMove(best);
      if (this.checkWin()) return;
      if (extra) {
        this.setStatus(this.cfg.game.extraNpc);
        await this.wait(900);
      }
    }
    this.turn = 'me';
    this.drawSticks(null);
    this.setStatus(this.cfg.game.yourTurn);
    this.throwBtn.setEnabled(true);
  }

  checkWin() {
    const done = (side) => this.pieces.filter((p) => p.side === side && p.off).length === PIECES;
    const winner = done('me') ? 'me' : done('npc') ? 'npc' : null;
    if (!winner) return false;
    this.turn = 'over';
    this.throwBtn.destroy();
    this.endGame(winner === 'me');
    return true;
  }

  async endGame(won) {
    const c = this.cfg.game;
    if (won) {
      this.sfx('erfolg');
      this.npcNod();
    }
    if (!this.awarded) {
      this.awarded = true;
      this.award(won ? 1 : 2);
    }
    this.setStatus('');
    this.bubble(won ? c.won : c.lost, won ? 'good' : 'info');
    const again = await new Promise((resolve) => {
      const a = new Button(this, 0, PANEL.h / 2 - 104, 'Noch einmal spielen', { width: 260, height: 52, fontSize: 20, style: 'secondary', onClick: () => resolve(true) });
      const b = new Button(this, 0, PANEL.h / 2 - 40, 'Weiter', { width: 220, height: 56, fontSize: 22, onClick: () => resolve(false) });
      this.pBody.add([a, b]);
    });
    this.hideBubble();
    this.gameResolve(again);
  }
}
