import * as Phaser from 'phaser';
import { SCENES, FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { EventBus, EVENTS } from '../systems/EventBus.js';
import { DialogueManager } from '../systems/DialogueManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { DialogBox } from '../ui/DialogBox.js';
import { VirtualJoystick } from '../ui/VirtualJoystick.js';
import { Modal } from '../ui/Modal.js';
import { openHelpModal, openSettingsModal } from '../ui/CommonModals.js';
import { showToast } from '../ui/Toast.js';
import { openWorldMap, openStationInfo } from '../ui/WorldMapModal.js';
import { stationBadgeTexture } from '../ui/StationIcons.js';
import { openQuiz } from '../ui/QuizModal.js';
import { openReward } from '../ui/RewardModal.js';
import { openTaskBook } from '../ui/TaskBook.js';
import { openInventory as openInventoryModal } from '../ui/InventoryModal.js';
import { openHighscores } from '../ui/HighscoreModal.js';
import { coinTexture, starTexture, iconBook, buildItemCatalog } from '../ui/ItemIcons.js';
import { Progress, POINTS, COINS } from '../systems/Progress.js';
import { Highscores } from '../systems/Highscores.js';
import { downloadSave } from '../ui/SaveSlotsModal.js';
import { AudioManager } from '../systems/AudioManager.js';
import { openAnimalCard, openAnimalBook } from '../ui/AnimalModals.js';
import { I18n } from '../systems/I18n.js';
import {
  panelTexture,
  badgeTexture,
  iconButtonTexture,
  iconBackpack,
  iconMap,
  iconGear,
  iconSpeech,
  iconNile,
  softGlowTexture,
} from '../ui/UiTextures.js';

/**
 * Oberfläche über der Spielwelt: Stationsanzeige, Zielhinweis, Schaltflächen,
 * Dialogfenster, Pause-Menü und Touch-Steuerung.
 */
export class UIScene extends Phaser.Scene {
  constructor() {
    super(SCENES.UI);
  }

  init(data) {
    this.map = data.map;
    this.playerName = data.playerName;
  }

  create() {
    this.input.enabled = true;
    this.modalOpen = false;
    this.dialogActive = false;
    this.touch = this.sys.game.device.input.touch;
    this.input.addPointer(2);
    this.stationsData = this.cache.json.get('stations').stations;
    this.stationContent = this.cache.json.get('station-content') || {};
    this.catalog = buildItemCatalog(this.cache.json.get('items'), this.stationsData);

    this.createStationBadge();
    this.createTopButtons();
    this.createScorePanel();
    this.createObjective();
    this.createDialog();
    this.createTouchControls();
    this.setupKeys();
    this.setupEvents();

    this.setObjective(this.currentObjective());
    this.createGuideArrow();
    const world = this.scene.get(SCENES.WORLD);
    if (world && world.region) this.setRegion(world.region);
  }

  // ------------------------------------------------------------------ Zielpfeil
  createGuideArrow() {
    this.guide = this.add.container(0, 0).setDepth(600).setVisible(false);
    const g = this.add.graphics();
    g.fillStyle(0x2e1a0b, 0.55).fillCircle(0, 0, 30);
    g.lineStyle(3, 0xe0b043, 1).strokeCircle(0, 0, 30);
    g.fillStyle(0xf6d77a, 1).fillTriangle(24, 0, -10, -15, -10, 15);
    g.lineStyle(2, 0x3d2412, 1).strokeTriangle(24, 0, -10, -15, -10, 15);
    this.guideArrow = g;
    this.guideLabel = this.add
      .text(0, 46, '', { fontFamily: FONTS.heading, fontSize: '17px', fontStyle: '700', color: '#fbf1d8', stroke: '#1b120b', strokeThickness: 4 })
      .setOrigin(0.5);
    this.guide.add([g, this.guideLabel]);
  }

  update() {
    const world = this.scene.get(SCENES.WORLD);
    if (!world || !world.player || !world.getGuideTarget || this.dialogActive) {
      if (this.guide) this.guide.setVisible(false);
      return;
    }
    const target = world.getGuideTarget();
    if (!target) {
      this.guide.setVisible(false);
      return;
    }
    const view = world.cameras.main.worldView;
    const sx = target.x - view.x;
    const sy = target.y - view.y;
    const margin = 40;
    if (sx > margin && sx < GAME_WIDTH - margin && sy > margin && sy < GAME_HEIGHT - margin) {
      this.guide.setVisible(false);
      return;
    }
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    // Pfeil am Bildschirmrand platzieren (oben Platz für die Anzeige lassen)
    const minX = 70;
    const maxX = GAME_WIDTH - 70;
    const minY = 190;
    const maxY = GAME_HEIGHT - 80;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const tx = dx > 0 ? (maxX - cx) / dx : dx < 0 ? (minX - cx) / dx : Infinity;
    const ty = dy > 0 ? (maxY - cy) / dy : dy < 0 ? (minY - cy) / dy : Infinity;
    const t = Math.min(tx, ty);
    this.guide.setVisible(true);
    this.guide.setPosition(cx + dx * t, cy + dy * t);
    this.guideArrow.setRotation(ang);
    this.guideLabel.setText(target.label);
    this.guide.setScale(1 + Math.sin(this.time.now / 250) * 0.05);
  }

  // ------------------------------------------------------------------ HUD
  createStationBadge() {
    this.hudBanner = this.add.image(66, 58, panelTexture(this, 360, 84, 9)).setOrigin(0, 0.5);
    this.hudTitle = this.add
      .text(130, 44, '', { fontFamily: FONTS.heading, fontSize: '25px', fontStyle: '700', color: '#3b2614' })
      .setOrigin(0, 0.5);
    this.hudSub = this.add
      .text(131, 74, '', { fontFamily: FONTS.body, fontSize: '18px', fontStyle: 'italic', color: '#7a5a3a' })
      .setOrigin(0, 0.5);
    this.hudBadge = this.add.image(62, 58, badgeTexture(this, 92, iconNile));
  }

  setRegion(region) {
    this.hudTitle.setText(region.title);
    this.hudSub.setText(region.subtitle);
    // Breite des Banners an den Text anpassen
    const w = Math.max(300, Math.ceil(Math.max(this.hudTitle.width, this.hudSub.width) + 100));
    this.hudBanner.setTexture(panelTexture(this, w, 84, 9));
    if (region.station) {
      this.hudBadge.setTexture(stationBadgeTexture(this, region.station, 84, SaveManager.stationState(region.station.id)));
      this.hudBadge.setScale(1);
    } else {
      this.hudBadge.setTexture(badgeTexture(this, 92, iconNile)).setScale(1);
    }
    this.tweens.add({ targets: [this.hudTitle, this.hudSub], alpha: { from: 0, to: 1 }, duration: 300 });
  }

  createTopButtons() {
    const size = 66;
    const defs = [
      { icon: iconBook, label: 'Aufgabenbuch (B)', action: () => this.openTaskBook() },
      { icon: iconBackpack, label: 'Inventar (I)', action: () => this.openInventory() },
      { icon: iconMap, label: 'Karte (M)', action: () => this.openMap() },
      { icon: iconGear, label: 'Pause (ESC)', action: () => this.openPause() },
    ];
    defs.forEach((d, i) => {
      const x = GAME_WIDTH - 52 - (defs.length - 1 - i) * (size + 14);
      const img = this.add.image(x, 52, iconButtonTexture(this, size, d.icon)).setInteractive({ useHandCursor: true });
      const tip = this.add
        .text(x, 100, d.label, {
          fontFamily: FONTS.body,
          fontSize: '16px',
          color: '#fbf1d8',
          backgroundColor: 'rgba(30,18,8,0.8)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5, 0)
        .setVisible(false);
      img.on('pointerover', () => {
        img.setScale(1.06);
        if (!this.touch) tip.setVisible(true);
      });
      img.on('pointerout', () => {
        img.setScale(1);
        tip.setVisible(false);
      });
      img.on('pointerdown', () => img.setScale(0.94));
      img.on('pointerup', () => {
        img.setScale(1);
        tip.setVisible(false);
        AudioManager.sfx('klick', 0.35);
        d.action();
      });
    });
  }

  // ------------------------------------------------------------------ Münzen & Punkte
  createScorePanel() {
    const right = GAME_WIDTH - 18;
    const y = 116;
    this.scoreBg = this.add.graphics();
    this.coinIcon = this.add.image(0, y, coinTexture(this, 30));
    this.coinText = this.add.text(0, y, '0', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0, 0.5);
    this.starIcon = this.add.image(0, y, starTexture(this, 28));
    this.scoreText = this.add.text(0, y, '0', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0, 0.5);
    this.scoreRight = right;
    this.scoreY = y;
    const s = SaveManager.load();
    this.shownCoins = s.coins;
    this.shownScore = s.score;
    if (s.mode === 'explore') {
      // Im Erkundungsmodus gibt es keine Punkte: Abzeichen statt Zähler
      [this.coinIcon, this.coinText, this.starIcon, this.scoreText].forEach((o) => o.setVisible(false));
      this.exploreBadge = this.add.text(right - 16, y, 'Erkundungsmodus', { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#f6d77a' }).setOrigin(1, 0.5);
      const w = this.exploreBadge.width + 32;
      this.scoreBg.fillStyle(0x1b120b, 0.72).fillRoundedRect(right - w, y - 22, w, 44, 22);
      this.scoreBg.lineStyle(2, 0xe0b043, 0.7).strokeRoundedRect(right - w, y - 22, w, 44, 22);
      return;
    }
    this.layoutScore();
  }

  layoutScore() {
    if (this.exploreBadge) return;
    this.coinText.setText(String(Math.round(this.shownCoins)));
    this.scoreText.setText(String(Math.round(this.shownScore)));
    const w2 = this.scoreText.width;
    const w1 = this.coinText.width;
    const total = 16 + 30 + 8 + w1 + 22 + 28 + 8 + w2 + 16;
    const x0 = this.scoreRight - total;
    this.scoreBg.clear();
    this.scoreBg.fillStyle(0x1b120b, 0.72).fillRoundedRect(x0, this.scoreY - 22, total, 44, 22);
    this.scoreBg.lineStyle(2, 0xe0b043, 0.7).strokeRoundedRect(x0, this.scoreY - 22, total, 44, 22);
    let x = x0 + 16;
    this.coinIcon.setX(x + 15);
    x += 38;
    this.coinText.setX(x);
    x += w1 + 22;
    this.starIcon.setX(x + 14);
    x += 36;
    this.scoreText.setX(x);
  }

  animateCounter(field, target, icon) {
    this.tweens.add({
      targets: this,
      [field]: target,
      duration: 600,
      ease: 'Cubic.Out',
      onUpdate: () => this.layoutScore(),
    });
    this.tweens.add({ targets: icon, scale: { from: 1.5, to: 1 }, duration: 350, ease: 'Back.Out' });
  }

  currentObjective() {
    if (!SaveManager.getFlag('metScribe')) return this.map.objective;
    const s = SaveManager.load();
    if (s.mode === 'explore') {
      const left = 16 - s.completedStations.length;
      return left > 0
        ? `Erkundungsmodus: Alle Stationen sind offen – such dir eine aus! (${s.completedStations.length} von 16 gelöst)`
        : 'Erkundungsmodus: Alle 16 Stationen gelöst! Das Steintor der großen Pyramide ist offen.';
    }
    const open = s.unlockedStations.filter((id) => !s.completedStations.includes(id)).sort((a, b) => a - b);
    if (!open.length) {
      if (SaveManager.getFlag('finaleDone')) return 'Du hast das Geheimnis des Nils gelüftet! Erkunde die Welt oder wiederhole Stationen.';
      return 'Alle 16 Wissensfragmente gesammelt! Geh zur großen Pyramide von Giseh und tritt durch das Steintor.';
    }
    const st = this.stationsData.find((x) => x.id === open[0]);
    if (st.objective && this.stationContent[st.id]) return st.objective;
    const extra = this.stationContent[st.id] ? '' : ` (Aufgaben folgen in Phase ${st.phase})`;
    return `Gehe zu Station ${st.id}: ${st.title}.${extra}`;
  }

  createObjective() {
    this.objectiveRoot = this.add.container(24, 112);
    this.objectiveBg = this.add.graphics();
    this.objectiveIcon = this.add.graphics();
    this.objectiveIcon.fillStyle(0xe0b043, 1);
    this.objectiveIcon.fillTriangle(16, 20, 26, 14, 26, 26);
    this.objectiveIcon.fillTriangle(36, 20, 26, 14, 26, 26);
    this.objectiveLabel = this.add.text(46, 8, 'Ziel', {
      fontFamily: FONTS.heading,
      fontSize: '15px',
      fontStyle: '700',
      color: '#e0b043',
    });
    this.objectiveText = this.add.text(46, 26, '', {
      fontFamily: FONTS.body,
      fontSize: '21px',
      color: '#fbf1d8',
      wordWrap: { width: 380 },
    });
    this.objectiveRoot.add([this.objectiveBg, this.objectiveIcon, this.objectiveLabel, this.objectiveText]);
  }

  setObjective(text) {
    if (!text) return;
    this.objectiveText.setText(text);
    const h = this.objectiveText.height + 40;
    const w = Math.max(this.objectiveText.width, 80) + 66;
    this.objectiveBg.clear();
    this.objectiveBg.fillStyle(0x1b120b, 0.72).fillRoundedRect(0, 0, w, h, 12);
    this.objectiveBg.lineStyle(2, 0xe0b043, 0.7).strokeRoundedRect(0, 0, w, h, 12);
    this.objectiveRoot.setAlpha(0);
    this.tweens.add({ targets: this.objectiveRoot, alpha: 1, duration: 400 });
  }

  // ------------------------------------------------------------------ Dialog
  createDialog() {
    this.dialogBox = new DialogBox(this, {
      onAdvance: () => this.showNode(this.dialogue.advance()),
      onChoice: (i) => this.showNode(this.dialogue.choose(i)),
    });
  }

  startDialog({ dialogueId, source }, onEnd = null) {
    this.dialogCallback = onEnd;
    const data = this.cache.json.get(source);
    this.dialogue = new DialogueManager(data, { name: this.playerName });
    const node = this.dialogue.start(dialogueId);
    if (!node) {
      EventBus.emit(EVENTS.DIALOG_END, { id: dialogueId, flags: [] });
      return;
    }
    this.dialogActive = true;
    this.setTouchControlsVisible(false);
    this.dialogBox.show(node);
  }

  showNode(node) {
    if (!node) {
      this.dialogBox.hide();
      this.dialogActive = false;
      this.setTouchControlsVisible(true);
      const flags = this.dialogue.flags || [];
      flags.forEach((f) => SaveManager.setFlag(f));
      const actions = this.dialogue.actions || [];
      if (this.dialogCallback) {
        const cb = this.dialogCallback;
        this.dialogCallback = null;
        this.setTouchControlsVisible(false);
        cb(flags);
      } else {
        EventBus.emit(EVENTS.DIALOG_END, { flags });
        actions.forEach((a) => {
          const [kind, arg] = a.split(':');
          if (kind === 'startStation') this.time.delayedCall(320, () => this.startStationById(Number(arg)));
          if (kind === 'startFinale') this.time.delayedCall(320, () => this.startFinale());
          if (kind === 'showCertificate') this.time.delayedCall(320, () => this.showCertificate());
        });
      }
      return;
    }
    this.dialogBox.show(node);
  }

  // ------------------------------------------------------------------ Touch
  createTouchControls() {
    this.joystick = new VirtualJoystick(this, {
      x: 150,
      y: GAME_HEIGHT - 150,
      onChange: (x, y) => EventBus.emit('joystick', x, y),
    });

    const ax = GAME_WIDTH - 120;
    const ay = GAME_HEIGHT - 130;
    this.actionGlow = this.add.image(ax, ay, softGlowTexture(this)).setDisplaySize(220, 220).setAlpha(0);
    this.actionBtn = this.add.image(ax, ay, iconButtonTexture(this, 104, iconSpeech)).setInteractive({ useHandCursor: true });
    this.actionLabel = this.add
      .text(ax, ay + 70, '', { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#fbf1d8', stroke: '#1b120b', strokeThickness: 4 })
      .setOrigin(0.5);
    this.actionBtn.on('pointerdown', () => this.actionBtn.setScale(0.92));
    this.actionBtn.on('pointerup', () => {
      this.actionBtn.setScale(1);
      EventBus.emit(EVENTS.INTERACT_PRESSED);
    });
    this.actionBtn.on('pointerout', () => this.actionBtn.setScale(1));
    this.setActionAvailable(null);

    // Touch-Steuerung nur auf Touch-Geräten zeigen – oder sobald jemand tippt
    this.touchControlsEnabled = this.touch;
    this.setTouchControlsVisible(true);
    this.input.on('pointerdown', (p) => {
      if (p.wasTouch && !this.touchControlsEnabled) {
        this.touchControlsEnabled = true;
        this.setTouchControlsVisible(!this.dialogActive);
      }
    });
  }

  setTouchControlsVisible(visible) {
    const v = visible && this.touchControlsEnabled;
    this.joystick.setVisible(v);
    this.joystick.setEnabled(v);
    this.actionBtn.setVisible(v);
    this.actionLabel.setVisible(v);
    this.actionGlow.setVisible(v);
  }

  setActionAvailable(prompt) {
    this.actionBtn.setAlpha(prompt ? 1 : 0.45);
    this.actionLabel.setText(prompt || '');
    this.tweens.killTweensOf(this.actionGlow);
    this.actionGlow.setAlpha(0);
    if (prompt) this.tweens.add({ targets: this.actionGlow, alpha: 0.8, duration: 600, yoyo: true, repeat: -1 });
  }

  // ------------------------------------------------------------------ Menüs
  openModalWith(factory) {
    if (this.modalOpen || this.dialogActive) return;
    this.modalOpen = true;
    this.scene.pause(SCENES.WORLD);
    this.joystick.release();
    factory(() => {
      this.scene.resume(SCENES.WORLD);
      this.time.delayedCall(60, () => (this.modalOpen = false));
    });
  }

  openPause() {
    this.openModalWith((done) => {
      const m = new Modal(this, { title: 'Pause', width: 540, height: 720, onClose: done });
      const opt = { width: 340, style: 'secondary' };
      m.addButton(0, -206, 'Weiterspielen', () => m.close(), { width: 340 });
      m.addButton(0, -134, 'Spiel speichern', () => {
        m.close();
        this.saveGame();
      }, opt);
      m.addButton(0, -62, 'Als Datei sichern', () => {
        m.close();
        this.saveGame(true);
        downloadSave(this);
      }, opt);
      m.addButton(0, 10, 'Bestenliste', () => {
        m.onClose = null;
        m.close();
        openHighscores(this, { currentRunId: SaveManager.load().runId, characters: this.cache.json.get('characters').characters, onClose: done });
      }, opt);
      m.addButton(0, 82, 'Anleitung', () => {
        m.onClose = null;
        m.close();
        openHelpModal(this, done);
      }, opt);
      m.addButton(0, 154, 'Einstellungen', () => {
        m.onClose = null;
        m.close();
        openSettingsModal(this, { onClose: done, allowDelete: false });
      }, opt);
      m.addButton(0, 226, 'Hauptmenü', () => {
        m.onClose = null;
        m.close();
        this.backToMenu();
      }, opt);
      m.addText(0, 276, `Speicherplatz ${SaveManager.slot} · Dein Fortschritt wird auch automatisch gespeichert.`, { fontSize: '17px', fontStyle: 'italic', color: '#7a5a3a', align: 'center' });
    });
  }

  /** Spielstand jetzt speichern (Position und Fortschritt) und kurz bestätigen */
  saveGame(silent = false) {
    const world = this.scene.get(SCENES.WORLD);
    if (world && world.saveNow) world.saveNow(true);
    const ok = SaveManager.write();
    Highscores.submit(SaveManager.load());
    if (silent) return ok;
    AudioManager.sfx('fund', 0.4);
    const time = new Date().toLocaleTimeString(I18n.locale, { hour: '2-digit', minute: '2-digit' });
    showToast(
      this,
      ok
        ? `Gespeichert auf Platz ${SaveManager.slot} (${time} Uhr) ✓`
        : 'Achtung: Dieser Browser kann nicht dauerhaft speichern. Sichere deinen Spielstand lieber „Als Datei“.',
      ok ? 2200 : 4200,
    );
    return ok;
  }

  openMap() {
    const world = this.scene.get(SCENES.WORLD);
    if (!world || !world.player || world.busy || world.player.riding) return;
    this.openModalWith((done) =>
      openWorldMap(this, world, {
        onClose: done,
        onTravel: (id) => {
          EventBus.emit(EVENTS.TRAVEL_TO, id);
          showToast(this, `Reise zu Station ${id} …`, 1400);
        },
      }),
    );
  }

  openStation(info) {
    const hasContent = !!this.stationContent[info.station.id];
    this.openModalWith((done) =>
      openStationInfo(this, info, done, {
        hasContent,
        // Die Station läuft weiter im Modal-Zustand; done() wird erst am Ende aufgerufen
        onStart: () => this.runStation(info.station, done),
      }),
    );
  }

  startStationById(id) {
    const st = this.stationsData.find((s) => s.id === id);
    if (!st || !this.stationContent[id] || SaveManager.stationState(id) === 'locked') return;
    SaveManager.discover(id);
    this.openModalWith((done) => this.runStation(st, done));
  }

  /**
   * Ablauf einer Station: Schritte aus station-content.json nacheinander ausführen
   * (Dialog → Wissensprüfung → Belohnung). Ab Phase 4 kommen Minispiele hinzu.
   */
  runStation(station, done) {
    const content = this.stationContent[station.id];
    const replay = SaveManager.stationState(station.id) === 'done';
    const noPoints = replay || SaveManager.isExplore();
    const steps = replay ? [{ type: 'dialogue', id: 'station_wiederholen' }, ...content.steps.filter((st) => st.type !== 'dialogue')] : [...content.steps];
    const result = { total: 0, firstTry: 0, points: 0, coins: 0 };
    let i = 0;
    const finish = () => {
      this.setTouchControlsVisible(true);
      const world = this.scene.get(SCENES.WORLD);
      if (world && world.refreshStations) world.refreshStations();
      this.setObjective(this.currentObjective());
      done();
    };
    const next = () => {
      const step = steps[i++];
      if (!step) return finish();
      if (step.type === 'dialogue') {
        this.startDialog({ dialogueId: step.id, source: 'dialogues-nilufer' }, () => next());
      } else if (step.type === 'quiz') {
        openQuiz(this, step, {
          award: !noPoints,
          onDone: (r) => {
            result.total += r.total;
            result.firstTry += r.firstTry;
            result.points += r.points;
            result.coins += r.coins;
            next();
          },
          onAbort: () => {
            showToast(this, 'Station abgebrochen – du kannst sie jederzeit neu beginnen.', 2600);
            finish();
          },
        });
      } else if (step.type === 'minigame') {
        const world = this.scene.get(SCENES.WORLD);
        const sceneKey = { nilflut: SCENES.NILFLUT, pharao: 'PharaoScene', verwaltung: 'VerwaltungScene', armee: 'ArmeeScene', gesellschaft: 'GesellschaftScene', ackerbau: 'AckerbauScene', fischfang: 'FischfangScene', wein: 'WeinScene', markt: 'MarktScene', familie: 'FamilieScene', senet: 'SenetScene', pyramiden: 'PyramidenScene', hieroglyphen: 'HieroglyphenScene', schreiber: 'SchreiberScene', wissenschaft: 'WissenschaftScene', medizin: 'MedizinScene' }[step.id];
        const onDone = (d) => {
          if (d.aborted) {
            showToast(this, 'Station abgebrochen – du kannst sie jederzeit neu beginnen.', 2600);
            finish();
            return;
          }
          const r = d.result;
          result.total += r.total;
          result.firstTry += r.firstTry;
          result.points += r.points;
          result.coins += r.coins;
          // Anzeige mit den im Minispiel verdienten Münzen/Punkten abgleichen
          const s = SaveManager.load();
          this.shownCoins = s.coins;
          this.shownScore = s.score;
          this.layoutScore();
          next();
        };
        EventBus.once(EVENTS.MINIGAME_DONE, onDone);
        this.scene.launch(sceneKey, { replay: noPoints, playerName: this.playerName, characterId: world && world.save ? world.save.characterId : SaveManager.load().characterId });
        this.scene.bringToTop(sceneKey);
      } else if (step.type === 'reward') {
        const reward = replay ? { first: false } : Progress.completeStation(station.id, result);
        openReward(this, station, reward, result, this.stationsData, () => next());
      } else {
        next();
      }
    };
    this.setTouchControlsVisible(false);
    next();
  }

  // ------------------------------------------------------------------ Finale
  /** Startet eine Minispielszene und ruft cb(Ergebnis) auf, wenn sie fertig ist */
  launchScene(sceneKey, cb) {
    const world = this.scene.get(SCENES.WORLD);
    EventBus.once(EVENTS.MINIGAME_DONE, cb);
    const replay = SaveManager.getFlag('finaleDone') || SaveManager.isExplore();
    this.scene.launch(sceneKey, { replay, playerName: this.playerName, characterId: world && world.save ? world.save.characterId : SaveManager.load().characterId });
    this.scene.bringToTop(sceneKey);
  }

  /** Finale: Labyrinth → Wissensduell mit Imi → Urkunde */
  startFinale() {
    const explore = SaveManager.isExplore();
    if (!explore && SaveManager.load().completedStations.length < 16) return;
    this.openModalWith((done) => {
      this.setTouchControlsVisible(false);
      const end = (msg) => {
        if (msg) showToast(this, msg, 2600);
        this.setTouchControlsVisible(true);
        this.setObjective(this.currentObjective());
        const world = this.scene.get(SCENES.WORLD);
        if (world && world.refreshStations) world.refreshStations();
        done();
      };
      this.launchScene('LabyrinthScene', (d1) => {
        if (d1.aborted) return end('Du hast die Pyramide verlassen – das Tor bleibt offen.');
        this.launchScene('MumienScene', (d2) => {
          if (d2.aborted) return end('Du hast die Pyramide verlassen – das Tor bleibt offen.');
          // Erkundungsmodus: keine Punkte und keine Urkunde
          if (explore) SaveManager.setFlag('exploreFinale', true);
          if (explore) return end('Geschafft! Im Erkundungsmodus gibt es keine Urkunde – die gibt es nur im Abenteuer-Modus.');
          if (!SaveManager.getFlag('finaleDone')) {
            Progress.addScore(POINTS.finale);
            Progress.addCoins(COINS.finale);
            SaveManager.setFlag('finaleDone', true);
            Highscores.submit(SaveManager.load());
          }
          const s = SaveManager.load();
          this.shownCoins = s.coins;
          this.shownScore = s.score;
          this.layoutScore();
          this.launchScene('UrkundeScene', () => end());
        });
      });
    });
  }

  showCertificate() {
    if (SaveManager.isExplore()) return;
    this.openModalWith((done) => {
      this.setTouchControlsVisible(false);
      this.launchScene('UrkundeScene', () => {
        this.setTouchControlsVisible(true);
        done();
      });
    });
  }

  openInventory() {
    AudioManager.sfx('seite', 0.5);
    this.openModalWith((done) => openInventoryModal(this, this.catalog, done));
  }

  openTaskBook() {
    const world = this.scene.get(SCENES.WORLD);
    const goal = world && world.getGoalStation ? world.getGoalStation() : null;
    AudioManager.sfx('seite', 0.5);
    this.openModalWith((done) =>
      openTaskBook(this, {
        stations: this.stationsData,
        goal,
        objectiveText: this.currentObjective(),
        onClose: done,
        onAnimalBook: () => openAnimalBook(this, this.cache.json.get('animals').species, done),
      }),
    );
  }

  openAnimalBook() {
    AudioManager.sfx('seite', 0.5);
    this.openModalWith((done) => openAnimalBook(this, this.cache.json.get('animals').species, done));
  }

  backToMenu() {
    const world = this.scene.get(SCENES.WORLD);
    if (world && world.saveNow) world.saveNow(true);
    this.scene.stop(SCENES.WORLD);
    this.scene.start(SCENES.MENU);
  }

  // ------------------------------------------------------------------ Tastatur & Ereignisse
  setupKeys() {
    const kb = this.input.keyboard;
    kb.on('keydown-ESC', () => {
      if (this.modalOpen || this.dialogActive) return;
      this.openPause();
    });
    kb.on('keydown-I', () => this.openInventory());
    kb.on('keydown-B', () => this.openTaskBook());
    kb.on('keydown-T', () => this.openAnimalBook());
    kb.on('keydown-M', () => this.openMap());
  }

  setupEvents() {
    const handlers = {
      [EVENTS.DIALOG_START]: (d) => this.startDialog(d),
      [EVENTS.PROMPT_CHANGED]: (p) => this.setActionAvailable(p),
      [EVENTS.OBJECTIVE]: (t) => {
        this.setObjective(t || this.currentObjective());
        showToast(this, 'Neues Ziel!');
      },
      [EVENTS.TOAST]: (t) => showToast(this, t),
      [EVENTS.REGION_CHANGED]: (r) => this.setRegion(r),
      [EVENTS.STATION_INFO]: (info) => this.openStation(info),
      [EVENTS.STATION_DISCOVERED]: (st) => showToast(this, `Neu entdeckt: Station ${st.id} · ${st.short}`, 2600),
      [EVENTS.COINS_CHANGED]: ({ coins }) => this.animateCounter('shownCoins', coins, this.coinIcon),
      [EVENTS.SCORE_CHANGED]: ({ score }) => this.animateCounter('shownScore', score, this.starIcon),
      [EVENTS.ANIMAL_INFO]: (info) => this.openModalWith((done) => openAnimalCard(this, info, done)),
    };
    Object.entries(handlers).forEach(([ev, fn]) => EventBus.on(ev, fn, this));
    this.events.once('shutdown', () => {
      Object.entries(handlers).forEach(([ev, fn]) => EventBus.off(ev, fn, this));
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
      this.joystick.destroy();
    });
  }
}
