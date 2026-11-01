import * as Phaser from 'phaser';
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { FONTS } from '../config/constants.js';
import { Progress, POINTS, COINS } from '../systems/Progress.js';
import { AudioManager } from '../systems/AudioManager.js';

/**
 * Wissensprüfung ohne Zeitdruck. Bei falschen Antworten gibt es einen Tipp und
 * einen neuen Versuch. Punkte: 1. Versuch 100, 2. Versuch 50, danach 20.
 */
export function openQuiz(scene, step, { award = true, onDone, onAbort }) {
  const questions = step.questions;
  const result = { total: questions.length, firstTry: 0, points: 0, coins: 0 };
  let index = 0;
  let finished = false;

  const m = new Modal(scene, {
    title: step.title || 'Wissensprüfung',
    width: 960,
    height: 640,
    onClose: () => {
      if (!finished && onAbort) onAbort(result);
    },
  });

  const progress = m.addText(0, -226, '', { fontFamily: FONTS.heading, fontSize: '19px', fontStyle: '700', color: '#7d4019', wordWrap: null });
  const question = m.addText(0, -168, '', {
    fontFamily: FONTS.body,
    fontSize: '28px',
    fontStyle: '700',
    align: 'center',
    wordWrap: { width: 820, useAdvancedWrap: true },
  });
  const feedback = m.addText(0, 156, '', { fontSize: '22px', align: 'center', wordWrap: { width: 820, useAdvancedWrap: true } });
  const dots = scene.add.graphics();
  m.content.add(dots);
  let buttons = [];
  let nextBtn = null;
  let attempts = 0;
  let solved = false;
  const kb = scene.input.keyboard;
  const keyHandler = (e) => {
    if (m.closed) return;
    const n = Number(e.key);
    if (!solved && n >= 1 && n <= buttons.length && buttons[n - 1].enabled) buttons[n - 1].trigger();
    if (solved && (e.key === 'Enter' || e.key === ' ') && nextBtn) nextBtn.trigger();
  };
  kb.on('keydown', keyHandler);
  const cleanup = () => kb.off('keydown', keyHandler);
  m.root.once('destroy', cleanup);

  const drawDots = () => {
    dots.clear();
    const w = questions.length * 26;
    questions.forEach((_, i) => {
      const x = -w / 2 + i * 26 + 13;
      dots.fillStyle(i < index ? 0x3f7a26 : i === index ? 0xe0b043 : 0xc9b48a, 1).fillCircle(x, -186, 7);
    });
  };

  const floatText = (text, color) => {
    const t = scene.add.text(330, -214, text, { fontFamily: FONTS.heading, fontSize: '28px', fontStyle: '700', color, stroke: '#fbf1d8', strokeThickness: 5 }).setOrigin(0.5);
    m.content.add(t);
    scene.tweens.add({ targets: t, y: -250, alpha: 0, duration: 1400, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  };

  const show = () => {
    buttons.forEach((b) => b.destroy());
    buttons = [];
    if (nextBtn) nextBtn.destroy();
    nextBtn = null;
    attempts = 0;
    solved = false;
    const qd = questions[index];
    progress.setText(`Frage ${index + 1} von ${questions.length}`);
    question.setText(qd.q);
    feedback.setText('');
    drawDots();
    const top = Math.max(-90, question.y + question.height + 30 + 32);
    qd.options.forEach((opt, i) => {
      const b = new Button(scene, 0, top + i * 76, `${i + 1}   ${opt}`, {
        width: 760,
        height: 64,
        style: 'secondary',
        fontSize: 23,
        font: FONTS.body,
        onClick: () => answer(i, b),
      });
      b.setAlpha(0);
      scene.tweens.add({ targets: b, alpha: 1, duration: 200, delay: i * 70 });
      m.content.add(b);
      buttons.push(b);
    });
    feedback.y = top + qd.options.length * 76 - 10;
  };

  const answer = (i, btn) => {
    if (solved) return;
    const qd = questions[index];
    attempts++;
    if (i === qd.correct) {
      solved = true;
      AudioManager.sfx('richtig');
      btn.setLabel(`✓  ${qd.options[i]}`);
      buttons.forEach((b) => b !== btn && b.setEnabled(false));
      const pts = attempts === 1 ? POINTS.answerFirstTry : attempts === 2 ? POINTS.answerSecondTry : POINTS.answerLater;
      const coins = attempts === 1 ? COINS.answerFirstTry : 0;
      if (attempts === 1) result.firstTry++;
      if (award) {
        result.points += pts;
        result.coins += coins;
        Progress.addScore(pts);
        if (coins) Progress.addCoins(coins);
        floatText(`+${pts} Punkte`, '#2f6aa6');
      }
      feedback.setColor('#2e6a1e').setText(`Richtig! ${qd.explain}`);
      nextBtn = new Button(scene, 0, feedback.y + feedback.height + 44, index + 1 < questions.length ? 'Nächste Frage' : 'Fertig', {
        width: 280,
        height: 58,
        fontSize: 24,
        onClick: () => {
          index++;
          if (index < questions.length) show();
          else {
            finished = true;
            cleanup();
            m.onClose = null;
            m.close();
            onDone && onDone(result);
          }
        },
      });
      // Falls der Platz nicht reicht, Knopf nach oben schieben
      nextBtn.y = Math.min(nextBtn.y, 262);
      m.content.add(nextBtn);
    } else {
      AudioManager.sfx('falsch');
      btn.setEnabled(false);
      btn.setLabel(`✗  ${qd.options[i]}`);
      feedback.setColor('#8a3a1a').setText(`Noch nicht ganz. Tipp: ${qd.hint}`);
      scene.tweens.add({ targets: btn, x: { from: -8, to: 0 }, duration: 260, ease: Phaser.Math.Easing.Bounce.Out });
    }
  };

  show();
  return m;
}
