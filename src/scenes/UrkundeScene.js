import * as Phaser from 'phaser';
import { FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { SaveManager } from '../systems/SaveManager.js';
import { Highscores } from '../systems/Highscores.js';
import { EventBus, EVENTS } from '../systems/EventBus.js';
import { AudioManager } from '../systems/AudioManager.js';
import { Button } from '../ui/Button.js';
import { coinTexture, starTexture } from '../ui/ItemIcons.js';
import { glyphKey, drawGlyphColumn } from '../world/Hieroglyphs.js';
import { I18n } from '../systems/I18n.js';
import { fadeOutThen } from '../ui/Fade.js';

const SHEET = { x: 640, y: 340, w: 1060, h: 600 };

/** Abschluss-Urkunde mit Name, Figur, Punkten und Ehrentitel. Kann als Bild gespeichert werden. */
export class UrkundeScene extends Phaser.Scene {
  constructor() {
    super('UrkundeScene');
  }

  init(data) {
    this.data0 = data || {};
  }

  create() {
    this.input.enabled = true;
    const cfg = this.cache.json.get('minigame-finale-urkunde');
    const s = SaveManager.load();
    const chars = this.cache.json.get('characters').characters;
    const ch = chars.find((c) => c.id === s.characterId) || chars[0];
    const girl = ch.group === 'maedchen';

    // Stimmung: dunkler, warmer Hintergrund mit Lichtstrahlen
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x2a180c).setOrigin(0);
    const rays = this.add.graphics().setPosition(640, 340);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      rays.fillStyle(0xe0b043, 0.06).fillTriangle(0, 0, Math.cos(a) * 900, Math.sin(a) * 900, Math.cos(a + 0.12) * 900, Math.sin(a + 0.12) * 900);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 120000, repeat: -1 });

    this.paintSheet();
    const L = SHEET.x - SHEET.w / 2;
    const T = SHEET.y - SHEET.h / 2;

    // Kopf
    this.add.text(SHEET.x, T + 70, cfg.title, { fontFamily: FONTS.title, fontSize: '50px', fontStyle: '700', color: '#7a4a14' }).setOrigin(0.5);
    this.add.text(SHEET.x, T + 114, cfg.subtitle, { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#9a6a1c' }).setOrigin(0.5);

    // Porträt
    this.add.image(L + 150, SHEET.y + 40, `char-card-${ch.id}`).setScale(1.15);
    this.add.text(L + 150, SHEET.y + 160, ch.name, { fontFamily: FONTS.body, fontSize: '17px', fontStyle: 'italic', color: '#5a3a1e', align: 'center', wordWrap: { width: 200 } }).setOrigin(0.5, 0);

    // Text
    const results = Object.values(s.stationResults || {});
    const first = results.reduce((a, r) => a + (r.firstTry || 0), 0);
    const total = results.reduce((a, r) => a + (r.total || 0), 0);
    const ratio = total ? first / total : 0;
    const rank = cfg.ranks.find((r) => ratio >= r.min) || cfg.ranks[cfg.ranks.length - 1];
    const title = girl ? rank.f : rank.m;
    const tx = SHEET.x + 70;
    this.add.text(tx, T + 150, cfg.intro, { fontFamily: FONTS.body, fontSize: '21px', color: '#3b2614' }).setOrigin(0.5, 0);
    this.add.text(tx, T + 180, s.playerName || cfg.noName, { fontFamily: FONTS.heading, fontSize: '46px', fontStyle: '700', color: '#2f4a7c' }).setOrigin(0.5, 0);
    this.add
      .text(tx, T + 242, cfg.body.replace('{figur}', I18n.lang !== 'de' ? ch.name.toLowerCase() : ch.name.replace(/^Junger? /, (m) => m.toLowerCase())), { fontFamily: FONTS.body, fontSize: '21px', color: '#3b2614', align: 'center', lineSpacing: 4, wordWrap: { width: 700 } })
      .setOrigin(0.5, 0);
    this.add.text(tx, T + 320, cfg.rankIntro, { fontFamily: FONTS.body, fontSize: '19px', fontStyle: 'italic', color: '#5a3a1e' }).setOrigin(0.5, 0);
    this.add.text(tx, T + 344, I18n.lang === 'uk' ? `«${title}»` : I18n.lang === 'en' ? `“${title}”` : `„${title}“`, { fontFamily: FONTS.heading, fontSize: '32px', fontStyle: '700', color: '#9a2a1a' }).setOrigin(0.5, 0);

    // Werte
    const rankNr = Highscores.rankOf(s.runId);
    const stats = [
      [starTexture(this, 30), `${s.score}`, cfg.points],
      [coinTexture(this, 30), `${s.coins}`, cfg.coins],
      [null, `${first} / ${total}`, cfg.firstTry],
      [null, `${(s.animals || []).length} / ${this.cache.json.get('animals').species.length}`, cfg.animals],
    ];
    if (rankNr) stats.push([null, `${rankNr}.`, cfg.rank]);
    const sw = 132;
    const sx = tx - 50 - ((stats.length - 1) * sw) / 2;
    stats.forEach(([icon, val, label], i) => {
      const x = sx + i * sw;
      const y = T + 420;
      const vt = this.add.text(icon ? x + 14 : x, y, val, { fontFamily: FONTS.heading, fontSize: '24px', fontStyle: '700', color: '#3b2614' }).setOrigin(0.5, 0);
      if (icon) this.add.image(vt.x - vt.width / 2 - 18, y + 14, icon);
      this.add.text(x, y + 34, label, { fontFamily: FONTS.body, fontSize: '15px', color: '#7a5a3a', align: 'center', wordWrap: { width: sw - 8 } }).setOrigin(0.5, 0);
    });

    // Fuß: Datum, Unterschrift, Siegel
    const date = new Date().toLocaleDateString(I18n.locale, { day: 'numeric', month: 'long', year: 'numeric' });
    this.add.text(L + 100, T + SHEET.h - 62, `${cfg.dateLabel} ${date}`, { fontFamily: FONTS.body, fontSize: '17px', color: '#5a3a1e' });
    this.add.text(SHEET.x + 200, T + SHEET.h - 74, cfg.signature, { fontFamily: FONTS.body, fontSize: '24px', fontStyle: 'italic', color: '#2f4a7c' }).setOrigin(0.5);
    this.add.text(SHEET.x + 200, T + SHEET.h - 46, cfg.signatureLabel, { fontFamily: FONTS.body, fontSize: '15px', color: '#7a5a3a' }).setOrigin(0.5);
    const seal = this.add.container(L + SHEET.w - 140, T + SHEET.h - 84);
    const sg = this.add.graphics();
    sg.fillStyle(0xb0302a, 1).fillCircle(0, 0, 46).lineStyle(4, 0xe0b043, 1).strokeCircle(0, 0, 40);
    seal.add([sg, this.add.image(0, 0, glyphKey('anch')).setDisplaySize(36, 52)]);
    seal.setScale(0);
    this.tweens.add({ targets: seal, scale: 1, angle: { from: -40, to: -8 }, duration: 600, delay: 700, ease: 'Back.Out' });

    // Knöpfe (werden beim Speichern ausgeblendet)
    this.buttons = this.add.container(0, 0).setDepth(100);
    const save = new Button(this, 470, GAME_HEIGHT - 36, cfg.saveImage, { width: 280, height: 52, fontSize: 20, style: 'secondary', onClick: () => this.saveImage() });
    const next = new Button(this, 810, GAME_HEIGHT - 36, cfg.continue, { width: 240, height: 52, fontSize: 22, onClick: () => this.close() });
    this.buttons.add([save, next]);
    this.input.keyboard.once('keydown-ENTER', () => this.close());
    AudioManager.sfx('erfolg');
    this.cameras.main.fadeIn(600, 27, 18, 11);
  }

  paintSheet() {
    const key = 'urkunde-blatt';
    if (!this.textures.exists(key)) {
      const t = this.textures.createCanvas(key, SHEET.w, SHEET.h);
      const ctx = t.getContext();
      const g = ctx.createLinearGradient(0, 0, 0, SHEET.h);
      g.addColorStop(0, '#f7ead0');
      g.addColorStop(1, '#ecd7aa');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SHEET.w, SHEET.h);
      // Papyrusfasern
      ctx.strokeStyle = 'rgba(160,120,60,0.12)';
      ctx.lineWidth = 2;
      for (let y = 6; y < SHEET.h; y += 9) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(SHEET.w, y + Math.sin(y) * 2);
        ctx.stroke();
      }
      // farbiger Rahmen
      const colors = ['#2f6aa6', '#b0302a', '#e0b043', '#3f7a26'];
      for (let x = 0; x < SHEET.w; x += 20) {
        ctx.fillStyle = colors[(x / 20) % 4];
        ctx.fillRect(x, 0, 18, 12);
        ctx.fillRect(x, SHEET.h - 12, 18, 12);
      }
      ctx.strokeStyle = '#7a4a14';
      ctx.lineWidth = 4;
      ctx.strokeRect(22, 22, SHEET.w - 44, SHEET.h - 44);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(30, 30, SHEET.w - 60, SHEET.h - 60);
      // Hieroglyphen-Spalten am Rand (von oben nach unten)
      drawGlyphColumn(this, ctx, { x: 38, y: 40, w: 44, h: SHEET.h - 80 }, { seed: 900, face: 'R', alpha: 0.85 });
      drawGlyphColumn(this, ctx, { x: SHEET.w - 82, y: 40, w: 44, h: SHEET.h - 80 }, { seed: 901, face: 'L', alpha: 0.85 });
      t.refresh();
    }
    const img = this.add.image(SHEET.x, SHEET.y, key);
    img.setScale(0.9);
    this.tweens.add({ targets: img, scale: 1, duration: 500, ease: 'Back.Out' });
  }

  /** Bildschirmfoto der Urkunde als PNG herunterladen */
  saveImage() {
    this.buttons.setVisible(false);
    this.time.delayedCall(60, () => {
      this.game.renderer.snapshotArea(SHEET.x - SHEET.w / 2 - 6, SHEET.y - SHEET.h / 2 - 6, SHEET.w + 12, SHEET.h + 12, (image) => {
        this.buttons.setVisible(true);
        try {
          const a = document.createElement('a');
          a.href = image.src;
          a.download = I18n.lang !== 'de' ? 'Certificate-Secret-of-the-Nile.png' : 'Urkunde-Geheimnis-des-Nils.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
        } catch (e) {
          console.warn('Speichern nicht möglich:', e);
        }
      });
    });
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    fadeOutThen(this, 400, () => {
      EventBus.emit(EVENTS.MINIGAME_DONE, { id: 'urkunde', aborted: false, result: {} });
      this.scene.stop();
    });
  }
}
