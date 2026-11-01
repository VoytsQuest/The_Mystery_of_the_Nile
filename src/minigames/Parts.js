import * as Phaser from 'phaser';
import { FONTS } from '../config/constants.js';
import { Button } from '../ui/Button.js';
import { PANEL } from './StationScene.js';

/*
 * Wiederverwendbare Minispiel-Bausteine für alle Stationen.
 * Jede Funktion läuft im Pergamentfenster einer StationScene und liefert ein Promise,
 * das nach dem Lösen (und „Weiter“) erfüllt wird. Bei Fehlern gibt es Hinweise statt Strafen.
 */

function tileFrame(scene, w, h, state) {
  const g = scene.add.graphics();
  const colors = { idle: [0xfbf1d8, 0.75, 0xc9a86a, 2], selected: [0xf6d77a, 0.85, 0x9a6a1c, 4], good: [0xcfe8b0, 0.9, 0x3f7a26, 4], bad: [0xf2c4b0, 0.9, 0xa0402a, 4] };
  const [fill, alpha, line, lw] = colors[state];
  g.fillStyle(fill, alpha).fillRoundedRect(-w / 2, -h / 2, w, h, 10);
  g.lineStyle(lw, line, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
  return g;
}

/** Bildkarte mit Beschriftung, die ihren Zustand wechseln kann */
export class Tile extends Phaser.GameObjects.Container {
  constructor(scene, x, y, { w, h, key, label, iconH }) {
    super(scene, x, y);
    this.w = w;
    this.h = h;
    this.frame = tileFrame(scene, w, h, 'idle');
    this.add(this.frame);
    if (key) {
      const img = scene.add.image(0, -10, key);
      // Bilder mit viel Rand (z. B. Kronen) dürfen etwas größer werden
      img.setScale(Math.min((w - 12) / img.width, (iconH || h - 34) / img.height) * (key.startsWith('krone') ? 1.25 : 1));
      img.y = -h / 2 + 6 + img.displayHeight / 2;
      this.add(img);
      this.img = img;
    }
    this.label = scene.add
      .text(0, h / 2 - 15, label, { fontFamily: FONTS.body, fontSize: '15px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: w - 8 } })
      .setOrigin(0.5);
    if (this.label.width > w - 8 && !label.includes(' ')) this.label.setScale((w - 8) / this.label.width);
    this.add(this.label);
    this.setSize(w, h);
    this.setInteractive({ useHandCursor: true });
    this.state = 'idle';
  }

  setState(state) {
    if (!this.scene || !this.active) return this; // Karte wurde inzwischen entfernt
    this.state = state;
    const i = this.getIndex(this.frame);
    this.frame.destroy();
    this.frame = tileFrame(this.scene, this.w, this.h, state);
    this.addAt(this.frame, i);
    return this;
  }

  shake() {
    this.scene.tweens.add({ targets: this, x: { from: this.x - 7, to: this.x }, duration: 280, ease: 'Bounce.Out' });
  }
}

/**
 * Auswahl: aus mehreren Bildkarten die richtigen auswählen und „Überprüfen“.
 * cfg: { title, step, text, need, cols, tileW, tileH, items: [{ key, label, correct, why }], done }
 */
export function selectGrid(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const cols = cfg.cols || 3;
  const tw = cfg.tileW || 112;
  const gap = 8;
  const rows = Math.ceil(cfg.items.length / cols);
  const top = scene.textBottom() + 12;
  const avail = PANEL.h / 2 - 76 - top; // Platz bis über den Knopf
  const th = Math.min(cfg.tileH || 112, Math.floor((avail - (rows - 1) * gap) / rows));
  const x0 = -((cols - 1) * (tw + gap)) / 2;
  const tiles = cfg.items.map((it, i) => {
    const t = new Tile(scene, x0 + (i % cols) * (tw + gap), top + th / 2 + Math.floor(i / cols) * (th + gap), { w: tw, h: th, key: it.key, label: it.label });
    t.item = it;
    t.on('pointerup', () => {
      if (t.state === 'good' || locked) return;
      scene.sfx('klick', 0.3);
      t.setState(t.state === 'selected' || t.state === 'bad' ? 'idle' : 'selected');
    });
    scene.pBody.add(t);
    return t;
  });
  let locked = false;
  let attempts = 0;
  const btnY = PANEL.h / 2 - 40;
  return new Promise((resolve) => {
    const btn = new Button(scene, 0, btnY, 'Überprüfen', {
      width: 220,
      height: 54,
      fontSize: 22,
      onClick: async () => {
        if (locked) return;
        const chosen = tiles.filter((t) => t.state === 'selected' || t.state === 'good');
        if (chosen.length !== cfg.need) {
          scene.bubble(`Wähle genau ${cfg.need} Karten aus. Du hast ${chosen.length} gewählt.`, 'info');
          return;
        }
        attempts++;
        const wrong = chosen.filter((t) => !t.item.correct);
        if (!wrong.length) {
          locked = true;
          tiles.forEach((t) => (t.item.correct ? t.setState('good') : t.setAlpha(0.45)));
          scene.sfx('richtig');
          scene.npcNod();
          scene.award(attempts);
          scene.bubble(cfg.done, 'good');
          btn.destroy();
          await scene.continueButton(btnY);
          scene.hideBubble();
          resolve(attempts);
          return;
        }
        // Richtige Treffer bleiben grün, falsche werden erklärt und abgewählt
        scene.sfx('falsch');
        scene.npcShake();
        chosen.filter((t) => t.item.correct).forEach((t) => t.setState('good'));
        wrong.forEach((t) => {
          t.setState('bad');
          t.shake();
          scene.time.delayedCall(1200, () => t.state === 'bad' && t.setState('idle'));
        });
        const right = chosen.length - wrong.length;
        scene.bubble(`${right} von ${cfg.need} richtig. ${wrong[0].item.label}: ${wrong[0].item.why}`, 'bad');
      },
    });
    scene.pBody.add(btn);
  });
}

/**
 * Paare finden: links antippen, dann rechts die passende Bedeutung.
 * cfg: { title, step, text, left: [{ key, label }], right: [text], hints: [text], done }
 * left[i] gehört zu right[i]; die rechte Spalte wird gemischt angezeigt.
 */
export function pairMatch(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const n = cfg.left.length;
  const top = scene.textBottom() + 12;
  const rowH = Math.min(96, (PANEL.h / 2 - 76 - top) / n);
  const order = cfg.shuffle || [...Array(n).keys()].reverse();
  const lines = scene.add.graphics();
  scene.pBody.add(lines);
  let selected = null;
  let solved = 0;
  let mistakes = 0;
  const lefts = cfg.left.map((it, i) => {
    const t = new Tile(scene, -128, top + rowH / 2 + i * rowH, { w: 120, h: rowH - 6, key: it.key, label: it.label, iconH: rowH - 28 });
    t.idx = i;
    scene.pBody.add(t);
    return t;
  });
  return new Promise((resolve) => {
    const rights = order.map((idx, pos) => {
      const b = new Button(scene, 66, top + rowH / 2 + pos * rowH, cfg.right[idx], { width: 236, height: rowH - 12, style: 'secondary', fontSize: 16, font: FONTS.body });
      b.idx = idx;
      b.onClick = async () => {
        if (b.done) return;
        if (!selected) {
          scene.bubble(cfg.pickFirst || 'Tippe zuerst links auf ein Bild.', 'info');
          return;
        }
        if (b.idx === selected.idx) {
          scene.sfx('richtig');
          b.done = true;
          b.setLabel(`✓ ${cfg.right[idx]}`);
          selected.setState('good');
          lines.lineStyle(3, 0x3f7a26, 0.8).lineBetween(selected.x + 60, selected.y, b.x - 118, b.y);
          selected.matched = true;
          selected = null;
          solved++;
          if (solved === n) {
            scene.npcNod();
            scene.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
            scene.bubble(cfg.done, 'good');
            await scene.continueButton(PANEL.h / 2 - 36);
            scene.hideBubble();
            resolve();
          } else scene.hideBubble();
        } else {
          mistakes++;
          scene.sfx('falsch');
          scene.npcShake();
          selected.shake();
          scene.bubble(`Das passt nicht. Tipp: ${cfg.hints[selected.idx]}`, 'bad');
        }
      };
      scene.pBody.add(b);
      return b;
    });
    lefts.forEach((t) =>
      t.on('pointerup', () => {
        if (t.matched) return;
        scene.sfx('klick', 0.3);
        lefts.forEach((o) => !o.matched && o.setState('idle'));
        t.setState('selected');
        selected = t;
      }),
    );
    void rights;
  });
}

/**
 * Zuordnen per Ziehen (oder Antippen): Aufgabenkarten auf Personen ziehen.
 * cfg: { title, step, text, targets: [{ key, label }], cards: [{ text, target, hint }], done }
 */
export function dragAssign(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const top = scene.textBottom() + 8;
  const tw = 84;
  const th = 112;
  // Personen in einer Reihe, darunter die Aufgabenkarten im 2×2-Raster
  const targets = cfg.targets.map((tg, i) => {
    const t = new Tile(scene, -((cfg.targets.length - 1) * 92) / 2 + i * 92, top + th / 2, { w: tw, h: th, key: tg.key, label: tg.label, iconH: th - 32 });
    t.idx = i;
    t.count = 0;
    scene.pBody.add(t);
    return t;
  });
  const cardsTop = top + th + 14;
  const cardH = 78;
  const cardW = 172;
  let remaining = cfg.cards.length;
  let mistakes = 0;
  let selected = null;
  return new Promise((resolve) => {
    const check = async (card, target) => {
      if (card.item.target === target.idx) {
        scene.sfx('richtig');
        card.done = true;
        target.count++;
        target.setState('good');
        scene.time.delayedCall(500, () => target.setState('idle'));
        const mark = scene.add.text(target.x + tw / 2 - 10, target.y - th / 2 + 12 + (target.count - 1) * 20, '✓', { fontFamily: 'Arial', fontSize: '20px', fontStyle: '700', color: '#2e6a1e' }).setOrigin(0.5);
        scene.pBody.add(mark);
        scene.tweens.add({ targets: card, x: target.x, y: target.y, scale: 0.2, alpha: 0, duration: 300, onComplete: () => card.destroy() });
        scene.bubble(`Richtig: ${card.item.text} – ${cfg.targets[target.idx].label}.`, 'good');
        remaining--;
        if (remaining === 0) {
          scene.npcNod();
          scene.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
          scene.bubble(cfg.done, 'good');
          await scene.continueButton(PANEL.h / 2 - 36);
          scene.hideBubble();
          resolve();
        }
      } else {
        mistakes++;
        scene.sfx('falsch');
        scene.npcShake();
        target.setState('bad');
        scene.time.delayedCall(700, () => target.setState('idle'));
        scene.tweens.add({ targets: card, x: card.homeX, y: card.homeY, duration: 250, ease: 'Back.Out' });
        scene.bubble(`Nicht ganz. Tipp: ${card.item.hint}`, 'bad');
      }
    };
    const order = cfg.order || cfg.cards.map((_, i) => i);
    order.forEach((ci, pos) => {
      const item = cfg.cards[ci];
      const x = (pos % 2 ? 1 : -1) * (cardW / 2 + 4);
      const y = cardsTop + cardH / 2 + Math.floor(pos / 2) * (cardH + 8);
      const card = scene.add.container(x, y);
      const g = scene.add.graphics();
      g.fillStyle(0xfbf1d8, 1).fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
      g.lineStyle(2, 0x9a6a1c, 1).strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
      const grip = scene.add.text(-cardW / 2 + 8, -cardH / 2 + 4, '⠿', { fontFamily: 'Arial', fontSize: '16px', color: '#9a6a1c' });
      const txt = scene.add.text(4, 0, item.text, { fontFamily: FONTS.body, fontSize: '16px', fontStyle: '700', color: '#3b2614', align: 'center', lineSpacing: 1, wordWrap: { width: cardW - 26 } }).setOrigin(0.5);
      card.add([g, grip, txt]);
      card.setSize(cardW, cardH);
      card.item = item;
      card.homeX = x;
      card.homeY = y;
      card.setInteractive({ useHandCursor: true, draggable: true });
      scene.input.setDraggable(card);
      card.on('dragstart', () => {
        card.setDepth(10);
        scene.pBody.bringToTop(card);
        card.dragged = false;
      });
      card.on('drag', (p, dx, dy) => {
        card.dragged = true;
        card.x = dx;
        card.y = dy;
      });
      card.on('dragend', () => {
        if (!card.dragged) return;
        const hit = targets.find((t) => Math.abs(card.x - t.x) < tw / 2 + 6 && Math.abs(card.y - t.y) < th / 2 + 16);
        if (hit) check(card, hit);
        else scene.tweens.add({ targets: card, x: card.homeX, y: card.homeY, duration: 220 });
      });
      card.on('pointerup', () => {
        if (card.dragged || card.done) return;
        // Antippen als Alternative zum Ziehen
        selected = card;
        scene.sfx('klick', 0.3);
        scene.bubble(`„${item.text}“ – tippe jetzt auf die passende Person.`, 'info');
      });
      scene.pBody.add(card);
    });
    targets.forEach((t) =>
      t.on('pointerup', () => {
        if (selected && !selected.done) {
          const c = selected;
          selected = null;
          check(c, t);
        }
      }),
    );
  });
}

/**
 * Reihenfolge: Karten in der richtigen Reihenfolge antippen.
 * cfg: { title, step, text, items: [{ text, hint }] (in richtiger Reihenfolge), shuffle: [Indizes], done }
 */
export function orderCards(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const n = cfg.items.length;
  const top = scene.textBottom() + 16;
  const slotH = 46;
  // Reicht der Platz für Ablage und Karten nicht, wird die kompakte Liste benutzt
  if (n > 4 || top + 2 * n * (slotH + 6) + 18 > PANEL.h / 2 - 20) return orderList(scene, cfg);
  const slots = cfg.items.map((_, i) => {
    const g = scene.add.graphics();
    g.lineStyle(2, 0xb8862f, 0.9).fillStyle(0x7a5a3a, 0.1);
    g.fillRoundedRect(-170, top + i * (slotH + 6), 340, slotH, 10).strokeRoundedRect(-170, top + i * (slotH + 6), 340, slotH, 10);
    const num = scene.add.text(-150, top + i * (slotH + 6) + slotH / 2, String(i + 1), { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#c9b48a' }).setOrigin(0.5);
    scene.pBody.add([g, num]);
    return top + i * (slotH + 6) + slotH / 2;
  });
  const cardsTop = top + n * (slotH + 6) + 18;
  let next = 0;
  let mistakes = 0;
  return new Promise((resolve) => {
    (cfg.shuffle || [...Array(n).keys()].reverse()).forEach((idx, pos) => {
      const b = new Button(scene, 0, cardsTop + slotH / 2 + pos * (slotH + 6), cfg.items[idx].text, { width: 340, height: slotH, style: 'secondary', fontSize: 17, font: FONTS.body });
      b.onClick = async () => {
        if (b.placed) return;
        if (idx !== next) {
          mistakes++;
          scene.sfx('falsch');
          scene.npcShake();
          scene.bubble(`Noch nicht. Tipp: ${cfg.items[next].hint}`, 'bad');
          return;
        }
        b.placed = true;
        scene.sfx('richtig');
        scene.hideBubble();
        scene.tweens.add({ targets: b, y: slots[next], x: 12, scaleX: 0.93, duration: 300, ease: 'Cubic.Out' });
        next++;
        if (next === n) {
          scene.npcNod();
          scene.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
          scene.bubble(cfg.done, 'good');
          await scene.continueButton(PANEL.h / 2 - 36);
          scene.hideBubble();
          resolve();
        }
      };
      scene.pBody.add(b);
    });
  });
}

/**
 * Reihenfolge für viele Schritte (5–7): Liste antippen; richtige Karten bekommen ihre Nummer
 * und wandern an ihren Platz. Alles bleibt sichtbar, nichts verschwindet.
 */
function orderList(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const n = cfg.items.length;
  const top = scene.textBottom() + 10;
  const avail = PANEL.h / 2 - 78 - top;
  const h = Math.min(50, Math.floor(avail / n) - 6);
  const gap = Math.floor((avail - n * h) / Math.max(1, n - 1));
  const slotY = (i) => top + h / 2 + i * (h + gap);
  let next = 0;
  let mistakes = 0;
  return new Promise((resolve) => {
    const buttons = (cfg.shuffle || [...Array(n).keys()].reverse()).map((idx, pos) => {
      const b = new Button(scene, 14, slotY(pos), cfg.items[idx].text, { width: 330, height: h, style: 'secondary', fontSize: 16, font: FONTS.body });
      b.idx = idx;
      b.onClick = async () => {
        if (b.placed) return;
        if (idx !== next) {
          mistakes++;
          scene.sfx('falsch');
          scene.npcShake();
          b.shakeOnce = scene.tweens.add({ targets: b, x: { from: 6, to: 14 }, duration: 260, ease: 'Bounce.Out' });
          scene.bubble(`Noch nicht. Tipp: ${cfg.items[next].hint}`, 'bad');
          return;
        }
        b.placed = true;
        scene.sfx('richtig');
        scene.hideBubble();
        // Platz tauschen: die richtige Karte rückt an Position "next"
        const other = buttons.find((o) => !o.placed && Math.abs(o.y - slotY(next)) < 2);
        if (other) scene.tweens.add({ targets: other, y: b.y, duration: 280, ease: 'Cubic.Out' });
        scene.tweens.add({ targets: b, y: slotY(next), duration: 280, ease: 'Cubic.Out' });
        const num = scene.add
          .text(-176, slotY(next), String(next + 1), { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#2e6a1e' })
          .setOrigin(0.5)
          .setAlpha(0);
        scene.pBody.add(num);
        scene.tweens.add({ targets: num, alpha: 1, duration: 280 });
        b.bg.setTint(0xd6efc0);
        b.setHover = () => {};
        next++;
        if (next === n) {
          scene.npcNod();
          scene.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
          scene.bubble(cfg.done, 'good');
          await scene.continueButton(PANEL.h / 2 - 36);
          scene.hideBubble();
          resolve();
        }
      };
      scene.pBody.add(b);
      return b;
    });
  });
}

/**
 * Stimmt das? Aussagen nacheinander mit „Stimmt“ / „Stimmt nicht“ bewerten.
 * cfg: { title, step, text, statements: [{ text, true: bool, explain }], done }
 */
export function trueFalse(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const top = scene.textBottom() + 16;
  let i = 0;
  let mistakes = 0;
  const counter = scene.add.text(0, top, '', { fontFamily: FONTS.heading, fontSize: '15px', fontStyle: '700', color: '#9a6a1c' }).setOrigin(0.5, 0);
  const card = scene.add.graphics();
  const txt = scene.add
    .text(0, top + 86, '', { fontFamily: FONTS.body, fontSize: '22px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: 320, useAdvancedWrap: true } })
    .setOrigin(0.5);
  scene.pBody.add([counter, card, txt]);
  const drawCard = (state) => {
    const col = { idle: [0xfbf1d8, 0xb8862f], good: [0xd6efc0, 0x3f7a26], bad: [0xf2c4b0, 0xa0402a] }[state];
    card.clear().fillStyle(col[0], 1).fillRoundedRect(-176, top + 24, 352, 124, 14).lineStyle(3, col[1], 1).strokeRoundedRect(-176, top + 24, 352, 124, 14);
  };
  return new Promise((resolve) => {
    let yes;
    let no;
    let nextBtn = null;
    const show = () => {
      const st = cfg.statements[i];
      counter.setText(`Aussage ${i + 1} von ${cfg.statements.length}`);
      txt.setText(`„${st.text}“`);
      drawCard('idle');
      yes.setEnabled(true).setVisible(true);
      no.setEnabled(true).setVisible(true);
      scene.hideBubble();
    };
    const answer = (val) => {
      const st = cfg.statements[i];
      if (val === st.true) {
        scene.sfx('richtig');
        drawCard('good');
        scene.bubble(`Richtig! ${st.explain}`, 'good');
      } else {
        mistakes++;
        scene.sfx('falsch');
        scene.npcShake();
        drawCard('bad');
        scene.bubble(`${st.true ? 'Doch, das stimmt.' : 'Nein, das stimmt nicht.'} ${st.explain}`, 'bad');
      }
      yes.setVisible(false);
      no.setVisible(false);
      const last = i === cfg.statements.length - 1;
      nextBtn = new Button(scene, 0, top + 200, last ? 'Fertig' : 'Nächste Aussage', {
        width: 240,
        height: 54,
        fontSize: 21,
        onClick: async () => {
          nextBtn.destroy();
          i++;
          if (i < cfg.statements.length) return show();
          scene.npcNod();
          scene.award(mistakes === 0 ? 1 : mistakes === 1 ? 2 : 3);
          counter.setText('');
          txt.setText('');
          card.clear();
          scene.bubble(cfg.done, 'good');
          await scene.continueButton(PANEL.h / 2 - 36);
          scene.hideBubble();
          resolve();
        },
      });
      scene.pBody.add(nextBtn);
    };
    yes = new Button(scene, -88, top + 200, 'Stimmt', { width: 160, height: 56, fontSize: 22, onClick: () => answer(true) });
    no = new Button(scene, 88, top + 200, 'Stimmt nicht', { width: 160, height: 56, fontSize: 20, style: 'secondary', onClick: () => answer(false) });
    scene.pBody.add([yes, no]);
    show();
  });
}

/**
 * Einsortieren: Textkarten per Ziehen oder Antippen in Bereiche sortieren.
 * zones: [{ x, y, w, h, label, draw(g, state) }] (Koordinaten im Fenster)
 * cards: [{ text, zone, hint }]; cardLayout: { top, cols, w, h, gap }
 */
export function dropSort(scene, cfg) {
  scene.showPanel(cfg.title, cfg.step, cfg.text);
  const zoneG = scene.add.graphics();
  scene.pBody.add(zoneG);
  const counts = cfg.zones.map(() => 0);
  const zoneState = cfg.zones.map(() => 'idle');
  const drawZones = () => {
    zoneG.clear();
    cfg.zones.forEach((z, i) => z.draw(zoneG, zoneState[i], z));
  };
  drawZones();
  cfg.zones.forEach((z) => {
    scene.pBody.add(
      scene.add.text(z.labelX ?? z.x, z.labelY ?? z.y - z.h / 2 + 12, z.label, { fontFamily: FONTS.heading, fontSize: z.fontSize || '15px', fontStyle: '700', color: z.labelColor || '#fbf1d8', align: 'center' }).setOrigin(0.5, 0),
    );
  });
  drawZones();
  const flash = (i, state) => {
    zoneState[i] = state;
    drawZones();
    scene.time.delayedCall(600, () => {
      if (!scene.pBody.active) return;
      zoneState[i] = 'idle';
      drawZones();
    });
  };
  const L = cfg.cardLayout;
  let remaining = cfg.cards.length;
  let mistakes = 0;
  let selected = null;
  return new Promise((resolve) => {
    const place = async (card, zi) => {
      const z = cfg.zones[zi];
      if (card.item.zone !== zi) {
        mistakes++;
        scene.sfx('falsch');
        scene.npcShake();
        flash(zi, 'bad');
        scene.tweens.add({ targets: card, x: card.homeX, y: card.homeY, duration: 250, ease: 'Back.Out' });
        scene.bubble(`Nicht ganz. Tipp: ${card.item.hint}`, 'bad');
        return;
      }
      scene.sfx('richtig');
      flash(zi, 'good');
      card.done = true;
      card.disableInteractive();
      const slot = counts[zi]++;
      const per = z.perRow || 2;
      const sx = z.x + ((slot % per) - (per - 1) / 2) * (z.chipW || 96);
      const sy = (z.chipTop ?? z.y) + Math.floor(slot / per) * (z.chipRowH || 24);
      scene.tweens.add({ targets: card, x: sx, y: sy, scale: z.chipScale || 0.5, duration: 280, ease: 'Cubic.Out' });
      scene.hideBubble();
      remaining--;
      if (remaining === 0) {
        scene.npcNod();
        scene.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
        scene.bubble(cfg.done, 'good');
        await scene.continueButton(PANEL.h / 2 - 36);
        scene.hideBubble();
        resolve();
      }
    };
    const order = cfg.order || cfg.cards.map((_, i) => i);
    order.forEach((ci, pos) => {
      const item = cfg.cards[ci];
      const x = (pos % L.cols - (L.cols - 1) / 2) * (L.w + L.gap);
      const y = L.top + L.h / 2 + Math.floor(pos / L.cols) * (L.h + L.gap);
      const card = scene.add.container(x, y);
      const g = scene.add.graphics();
      g.fillStyle(0xfbf1d8, 1).fillRoundedRect(-L.w / 2, -L.h / 2, L.w, L.h, 10);
      g.lineStyle(2, 0x9a6a1c, 1).strokeRoundedRect(-L.w / 2, -L.h / 2, L.w, L.h, 10);
      const t = scene.add.text(0, 0, item.text, { fontFamily: FONTS.body, fontSize: '17px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: L.w - 10 } }).setOrigin(0.5);
      card.add([g, t]);
      card.setSize(L.w, L.h);
      card.item = item;
      card.homeX = x;
      card.homeY = y;
      card.setInteractive({ useHandCursor: true, draggable: true });
      scene.input.setDraggable(card);
      card.on('dragstart', () => {
        card.dragged = false;
        scene.pBody.bringToTop(card);
      });
      card.on('drag', (p, dx, dy) => {
        card.dragged = true;
        card.x = dx;
        card.y = dy;
      });
      card.on('dragend', () => {
        if (!card.dragged) return;
        const zi = cfg.zones.findIndex((z) => Math.abs(card.x - z.x) < z.w / 2 && Math.abs(card.y - z.y) < z.h / 2);
        if (zi >= 0) place(card, zi);
        else scene.tweens.add({ targets: card, x: card.homeX, y: card.homeY, duration: 220 });
      });
      card.on('pointerup', () => {
        if (card.dragged || card.done) return;
        selected = card;
        scene.sfx('klick', 0.3);
        scene.bubble(`„${item.text}“ – tippe jetzt auf den passenden Bereich.`, 'info');
      });
      scene.pBody.add(card);
    });
    cfg.zones.forEach((z, zi) => {
      const hit = scene.add.zone(z.x, z.y, z.w, z.h).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        if (selected && !selected.done) {
          const c = selected;
          selected = null;
          place(c, zi);
        }
      });
      scene.pBody.addAt(hit, 1);
    });
  });
}

/** Antwortkarte mit Zeilenumbruch (für längere Entscheidungen) */
function optionCard(scene, x, y, w, h, text) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (state) => {
    const col = { idle: [0xfbf1d8, 0x9a6a1c, 2], good: [0xd6efc0, 0x3f7a26, 4], bad: [0xf2c4b0, 0xa0402a, 3], off: [0xe8dcc0, 0xc9b48a, 2] }[state];
    g.clear().fillStyle(col[0], 1).fillRoundedRect(-w / 2, -h / 2, w, h, 12).lineStyle(col[2], col[1], 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
  };
  draw('idle');
  const t = scene.add
    .text(0, 0, text, { fontFamily: FONTS.body, fontSize: '18px', fontStyle: '700', color: '#3b2614', align: 'center', lineSpacing: 1, wordWrap: { width: w - 24, useAdvancedWrap: true } })
    .setOrigin(0.5);
  if (t.height > h - 8) t.setScale((h - 8) / t.height);
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.draw = draw;
  c.label = t;
  c.on('pointerover', () => !c.locked && c.setScale(1.02));
  c.on('pointerout', () => c.setScale(1));
  return c;
}

/**
 * Entscheidungen / Rechenfragen nacheinander: Frage im Fenster, Antworten als Karten.
 * Falsche Antworten werden mit Hinweis ausgegraut, ohne Zeitdruck.
 * cfg: { title, questions: [{ step, q, options, correct, hint, explain }], onQuestion(i), done }
 */
export function choiceSeries(scene, cfg) {
  const n = cfg.questions.length;
  return new Promise((resolve) => {
    const ask = (i) => {
      const qu = cfg.questions[i];
      if (cfg.onQuestion) cfg.onQuestion(i, qu);
      scene.hideBubble();
      scene.showPanel(cfg.title, qu.step || `Frage ${i + 1} von ${n}`, qu.q);
      const top = scene.textBottom() + 14;
      const avail = PANEL.h / 2 - 84 - top;
      const k = qu.options.length;
      const h = Math.min(74, Math.floor((avail - (k - 1) * 10) / k));
      let attempts = 0;
      let locked = false;
      const cards = qu.options.map((o, j) => {
        const c = optionCard(scene, 0, top + h / 2 + j * (h + 10), 340, h, o);
        c.on('pointerup', async () => {
          if (locked || c.locked) return;
          attempts++;
          if (j === qu.correct) {
            locked = true;
            c.draw('good');
            cards.forEach((o2) => o2 !== c && o2.setAlpha(0.45));
            scene.sfx('richtig');
            scene.npcNod();
            scene.award(attempts);
            scene.bubble(qu.explain, 'good');
            if (cfg.onAnswered) await cfg.onAnswered(i, attempts, qu);
            await scene.continueButton(PANEL.h / 2 - 36, i < n - 1 ? 'Weiter' : 'Fertig');
            if (i < n - 1) ask(i + 1);
            else {
              if (cfg.done) {
                scene.bubble(cfg.done, 'good');
                scene.pBody.removeAll(true);
                await scene.continueButton(PANEL.h / 2 - 36);
              }
              scene.hideBubble();
              resolve();
            }
          } else {
            c.locked = true;
            c.draw('bad');
            scene.tweens.add({ targets: c, x: { from: -7, to: 0 }, duration: 280, ease: 'Bounce.Out' });
            scene.time.delayedCall(700, () => c.active && c.draw('off'));
            scene.sfx('falsch');
            scene.npcShake();
            scene.bubble(`Noch nicht. Tipp: ${qu.hint}`, 'bad');
          }
        });
        scene.pBody.add(c);
        return c;
      });
      // Tastatur: Ziffern 1–4 wählen eine Antwort (wie in der Wissensprüfung)
      const onKey = (e) => {
        const idx = Number(e.key) - 1;
        if (locked || !cards[idx] || !cards[idx].active) return;
        cards[idx].emit('pointerup');
      };
      scene.input.keyboard.on('keydown', onKey);
      cards[0].once('destroy', () => scene.input.keyboard.off('keydown', onKey));
    };
    ask(0);
  });
}
