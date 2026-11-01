import * as Phaser from 'phaser';
import { SCENES, FONTS, INTERACTION_RADIUS } from '../config/constants.js';
import { prepareWorld } from '../world/WorldBuilder.js';
import { addMaskColliders } from '../world/CollisionMask.js';
import { Ferry } from '../world/Ferry.js';
import { StationMarker } from '../world/StationMarker.js';
import { placeObjects, createObject, OBJECT_TYPES, updateOccluders, updateSway } from '../world/WorldObjects.js';
import { createWater, createBoats, createBirds } from '../world/Ambient.js';
import { Player } from '../entities/Player.js';
import { Npc } from '../entities/Npc.js';
import { InputController } from '../systems/InputController.js';
import { SaveManager } from '../systems/SaveManager.js';
import { EventBus, EVENTS } from '../systems/EventBus.js';
import { panelTexture, softGlowTexture } from '../ui/UiTextures.js';
import { coinTexture, itemTexture } from '../ui/ItemIcons.js';
import { Progress } from '../systems/Progress.js';
import { Animal } from '../world/Animals.js';
import { AudioManager } from '../systems/AudioManager.js';
import { fadeOutThen } from '../ui/Fade.js';

const MAP_KEY = 'map-aegypten';

/**
 * Die große, zusammenhängende Spielwelt des Alten Ägypten (Phase 2).
 * Boden, Kollision und Bepflanzung kommen aus dem WorldBuilder; hier werden
 * Objekte, Stationen, Fähren, Figuren und die Interaktion aufgebaut.
 */
export class WorldScene extends Phaser.Scene {
  constructor() {
    super(SCENES.WORLD);
  }

  init(data) {
    this.continueGame = !!(data && data.continue);
  }

  create() {
    this.input.enabled = true;
    this.save = SaveManager.load();
    if (!this.save || !this.save.characterId) {
      this.scene.start(SCENES.MENU);
      return;
    }
    const world = prepareWorld(this, MAP_KEY);
    this.world = world;
    this.map = world.map;
    this.rivers = world.rivers;
    this.stationsData = this.cache.json.get('stations').stations;
    this.dialogOpen = false;
    this.interactables = [];
    this.currentTarget = null;
    this.busy = false;

    this.physics.world.setBounds(0, 0, this.map.width, this.map.height);
    this.obstacles = this.physics.add.staticGroup();

    // Boden (in halber Auflösung gemalt und hochskaliert)
    this.add.image(0, 0, world.terrain.key).setOrigin(0).setScale(1 / world.terrain.scale).setDepth(-10);
    this.water = createWater(this, this.rivers, this.map);
    addMaskColliders(this, world.mask, this.obstacles);
    this.createLabels();

    // Fähren
    this.ferries = this.map.ferries.map((def) => {
      const f = new Ferry(this, def, this.rivers);
      f.create();
      ['west', 'east'].forEach((side) => {
        const tip = f.tip(side);
        this.interactables.push({
          id: `${f.id}-${side}`,
          x: tip.x,
          y: tip.y,
          top: tip.y - 150,
          radius: 90,
          prompt: 'Übersetzen',
          onInteract: () => this.rideFerry(f, side),
        });
      });
      return f;
    });

    // Gebäude, Pflanzen, Felsen
    this.worldObjects = placeObjects(this, this.map, this.rivers, this.obstacles);
    world.scattered.forEach((o) => {
      const def = OBJECT_TYPES[o.type];
      const img = createObject(this, def, o.x, o.y, (o.scale || 1) * (def.scale || 1), this.obstacles);
      if (o.flip) img.setFlipX(true);
      this.worldObjects.push(img);
    });

    this.createStations();
    this.createPickups();
    this.createAnimals();
    this.createNpcs();
    this.createInteractables();

    // Spielfigur
    const character = this.cache.json.get('characters').characters.find((c) => c.id === this.save.characterId);
    const start = this.getStartPosition();
    this.player = new Player(this, start.x, start.y, character);
    this.physics.add.collider(this.player.feet, this.obstacles);
    this.controls = new InputController(this);

    // Atmosphäre
    this.boats = createBoats(this, this.rivers, this.map, this.ferries);
    this.birds = createBirds(this, this.map);

    // Kamera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.map.width, this.map.height);
    cam.startFollow(this.player.feet, true, 0.12, 0.12, 0, 40);
    cam.setDeadzone(60, 40);
    cam.fadeIn(500, 27, 18, 11);

    this.createPrompt();
    this.setupInput();
    this.setupEvents();
    this.setupAutosave();
    this.refreshStations();
    this.lastRegionCheck = 0;

    if (new URLSearchParams(window.location.search).has('debug')) {
      this.physics.world.createDebugGraphic();
    }

    this.scene.launch(SCENES.UI, { map: this.map, playerName: this.save.playerName });
    this.scene.bringToTop(SCENES.UI);
  }

  getStartPosition() {
    const w = this.save.world;
    if (this.continueGame && w && w.map === this.map.id && Number.isFinite(w.x) && Number.isFinite(w.y)) {
      if (!this.world.mask.isBlocked(w.x, w.y)) return { x: w.x, y: w.y };
    }
    return { ...this.map.spawn };
  }

  // ------------------------------------------------------------------ Aufbau
  createLabels() {
    (this.map.labels || []).forEach((l) => {
      const t = this.add
        .text(l.x, l.y, l.text, {
          fontFamily: FONTS.heading,
          fontSize: `${l.size || 32}px`,
          fontStyle: '700',
          color: l.color || '#6b4421',
        })
        .setOrigin(0.5)
        .setDepth(-3)
        .setAlpha(l.color ? 0.75 : 0.5);
      if (t.setLetterSpacing) t.setLetterSpacing(Math.round((l.size || 32) * 0.18));
    });
  }

  createStations() {
    this.markers = this.map.stations.map((pos) => {
      const data = this.stationsData.find((s) => s.id === pos.id);
      const m = new StationMarker(this, data, pos);
      this.obstacles.add(this.add.zone(pos.x, pos.y - 12, 90, 24));
      const it = {
        id: `station-${pos.id}`,
        x: pos.x,
        y: pos.y + 10,
        top: pos.y - 230,
        radius: 130,
        prompt: 'Station ansehen',
        onInteract: () => this.openStation(pos.id),
      };
      m.badge.on('pointerup', () => {
        if (this.currentTarget === it) it.onInteract();
      });
      this.interactables.push(it);
      return m;
    });
  }

  // ------------------------------------------------------------------ Tiere
  createAnimals() {
    const data = this.cache.json.get('animals');
    const species = Object.fromEntries(data.species.map((sp) => [sp.id, sp]));
    this.animals = this.world.animals.map((def) => {
      const a = new Animal(this, def, species[def.species], this.world.mask);
      const it = {
        id: `tier-${def.id}`,
        x: a.x,
        y: a.y,
        top: a.y - a.displayHeight - 12,
        radius: Math.max(110, species[def.species].height * 0.9),
        prompt: 'Beobachten',
        animal: a,
        onInteract: () => this.observeAnimal(a),
      };
      a.sprite.setInteractive({ useHandCursor: true });
      a.sprite.on('pointerup', () => {
        if (this.currentTarget === it) it.onInteract();
      });
      a.interactable = it;
      this.interactables.push(it);
      return a;
    });
  }

  updateAnimals(dt) {
    const v = this.cameras.main.worldView;
    const pad = 350;
    for (const a of this.animals) {
      const visible = a.x > v.x - pad && a.x < v.right + pad && a.y > v.y - pad && a.y < v.bottom + pad;
      a.sprite.setVisible(visible);
      if (a.shadow) a.shadow.setVisible(visible);
      if (a.ripple) a.ripple.setVisible(visible);
      if (!visible) continue;
      a.update(dt, this.player);
      const it = a.interactable;
      it.x = a.x;
      it.y = a.y;
      it.top = a.y - a.displayHeight - 12;
    }
  }

  observeAnimal(a) {
    a.state = 'idle';
    a.timer = 4000;
    this.player.faceTowards(a.x);
    const first = Progress.observeAnimal(a.species.id);
    AudioManager.sfx(first ? 'fund' : 'seite', 0.55);
    EventBus.emit(EVENTS.ANIMAL_INFO, { species: a.species, first });
  }

  // ------------------------------------------------------------------ Fundstücke
  createPickups() {
    this.pickups = [];
    const items = Object.fromEntries(this.cache.json.get('items').items.map((it) => [it.id, it]));
    this.world.pickups.forEach((p) => {
      if (Progress.isCollected(p.id)) return;
      let sprite;
      let glow = null;
      if (p.kind === 'coin') {
        sprite = this.add.image(p.x, p.y - 14, coinTexture(this, 30)).setDepth(p.y);
        this.tweens.add({ targets: sprite, scaleX: { from: 1, to: 0.35 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: (p.x * 7) % 700 });
      } else {
        const def = items[p.item];
        glow = this.add.image(p.x, p.y - 20, softGlowTexture(this)).setDisplaySize(110, 110).setDepth(p.y - 1).setAlpha(0.7);
        sprite = this.add.image(p.x, p.y - 22, itemTexture(this, def.icon, 52)).setDepth(p.y);
        this.tweens.add({ targets: [sprite, glow], y: '-=8', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.tweens.add({ targets: glow, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
        p.def = def;
      }
      this.pickups.push({ data: p, sprite, glow });
    });
  }

  updatePickups() {
    if (!this.pickups.length || this.player.riding) return;
    const px = this.player.x;
    const py = this.player.y;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      if (Math.abs(pk.data.x - px) > 50 || Math.abs(pk.data.y - py) > 44) continue;
      this.pickups.splice(i, 1);
      Progress.collect(pk.data);
      this.collectEffect(pk);
    }
  }

  collectEffect(pk) {
    const p = pk.data;
    this.tweens.killTweensOf(pk.sprite);
    if (pk.glow) {
      this.tweens.killTweensOf(pk.glow);
      pk.glow.destroy();
    }
    this.tweens.add({ targets: pk.sprite, y: pk.sprite.y - 50, alpha: 0, scale: 1.4, duration: 450, onComplete: () => pk.sprite.destroy() });
    const label = p.kind === 'coin' ? `+${p.value || 1}` : '';
    if (p.kind === 'coin') {
      AudioManager.sfx('muenze', 0.5);
      const t = this.add
        .text(p.x, p.y - 40, label, { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#f6d77a', stroke: '#3d2412', strokeThickness: 5 })
        .setOrigin(0.5)
        .setDepth(9500);
      this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    } else {
      AudioManager.sfx('fund', 0.6);
      EventBus.emit(EVENTS.TOAST, `Gefunden: ${p.def.name}! Schau ins Inventar.`);
    }
  }

  refreshStations() {
    const goal = this.getGoalStation();
    this.markers.forEach((m) => m.setState(SaveManager.stationState(m.id), goal && goal.id === m.id));
  }

  createNpcs() {
    this.npcs = (this.map.npcs || []).map((data) => {
      const npc = new Npc(this, data, this.obstacles);
      const interactable = {
        id: npc.id,
        x: npc.x,
        y: npc.y,
        top: npc.y - npc.displayHeight - 14,
        prompt: data.prompt || 'Sprechen',
        onInteract: () => this.talkTo(npc),
      };
      npc.sprite.on('pointerup', () => {
        if (this.currentTarget === interactable) interactable.onInteract();
      });
      this.interactables.push(interactable);
      return npc;
    });
  }

  createInteractables() {
    (this.map.interactables || []).forEach((it) => {
      const def = OBJECT_TYPES[it.type];
      const img = createObject(this, def, it.x, it.y, def.scale || 1, this.obstacles);
      if (it.label) {
        this.add
          .text(it.x, it.y - img.displayHeight + 37, it.label, {
            fontFamily: FONTS.body,
            fontSize: '15px',
            fontStyle: '700',
            color: '#3d2412',
          })
          .setOrigin(0.5)
          .setDepth(it.y + 1);
      }
      const interactable = {
        id: it.id,
        x: it.x,
        y: it.y,
        top: it.y - img.displayHeight - 10,
        prompt: it.prompt || 'Ansehen',
        onInteract: () => this.startDialog(this.dialogueFor(it)),
      };
      img.setInteractive({ useHandCursor: true });
      img.on('pointerup', () => {
        if (this.currentTarget === interactable) interactable.onInteract();
      });
      this.interactables.push(interactable);
    });
  }

  /** Das Steintor der Pyramide antwortet je nach Spielstand anders */
  dialogueFor(it) {
    if (!it.dialogueStates) return it.dialogue;
    const s = SaveManager.load();
    if (SaveManager.getFlag('finaleDone')) return it.dialogueStates.done;
    if (SaveManager.isExplore() && it.dialogueStates.explore) return it.dialogueStates.explore;
    return s.completedStations.length >= 16 ? it.dialogueStates.open : it.dialogueStates.locked;
  }

  // ------------------------------------------------------------------ Ziele & Regionen
  /** Nächstes Ziel: erst Nebi, dann die niedrigste freigeschaltete, nicht abgeschlossene Station */
  getGoalStation() {
    if (!SaveManager.getFlag('metScribe')) return null;
    const s = SaveManager.load();
    const open = s.unlockedStations.filter((id) => !s.completedStations.includes(id)).sort((a, b) => a - b);
    return open.length ? this.stationsData.find((st) => st.id === open[0]) : null;
  }

  /** Für den Zielpfeil der Oberfläche */
  getGuideTarget() {
    if (!SaveManager.getFlag('metScribe')) {
      const n = this.npcs[0];
      return n ? { x: n.x, y: n.y - 60, label: 'Nebi' } : null;
    }
    const goal = this.getGoalStation();
    if (!goal) {
      // Alle Stationen geschafft: zum Steintor der großen Pyramide
      const s = SaveManager.load();
      const gate = (this.map.interactables || []).find((i) => i.id === 'pyramiden-tor');
      if (gate && s.completedStations.length >= 16 && !SaveManager.getFlag('finaleDone') && !SaveManager.getFlag('exploreFinale')) return { x: gate.x, y: gate.y - 120, label: 'Pyramide' };
      return null;
    }
    const p = this.world.stationPos[goal.id];
    return { x: p.x, y: p.y - 100, label: `Station ${goal.id}` };
  }

  regionAt(x, y) {
    const nearest = this.map.stations
      .map((s) => ({ s, d: Math.hypot(s.x - x, s.y - y) }))
      .sort((a, b) => a.d - b.d)[0];
    if (nearest && nearest.d < 420) {
      const data = this.stationsData.find((st) => st.id === nearest.s.id);
      return { key: `s${data.id}`, title: data.place, subtitle: `Station ${data.id} · ${data.short}`, station: data };
    }
    const r = this.rivers;
    if (y < r.coastY(x) + 120) return { key: 'meer', title: 'Am Mittelmeer', subtitle: 'Unterägypten' };
    const upper = y > 2300;
    const sub = upper ? 'Oberägypten' : 'Unterägypten';
    const main = r.channel('main').at(Math.max(1750, y));
    const west = r.channel('west');
    const east = r.channel('east');
    if (y < 1700) {
      const w = west.at(y);
      const e = east.at(y);
      if (w && e && x > w.x && x < e.x) return { key: 'delta', title: 'Im Nildelta', subtitle: sub };
    }
    const dist = r.distanceToRiver(x, y);
    const isWest = main ? x < main.x : x < 2250;
    if (dist > 900) return { key: isWest ? 'lw' : 'aw', title: isWest ? 'Libysche Wüste' : 'Arabische Wüste', subtitle: sub };
    return { key: isWest ? 'wu' : 'ou', title: isWest ? 'Westufer des Nils' : 'Ostufer des Nils', subtitle: sub };
  }

  updateRegionAndDiscovery(time) {
    if (time - this.lastRegionCheck < 400) return;
    this.lastRegionCheck = time;
    const region = this.regionAt(this.player.x, this.player.y);
    if (!this.region || this.region.key !== region.key) {
      this.region = region;
      EventBus.emit(EVENTS.REGION_CHANGED, region);
    }
    this.markers.forEach((m) => {
      const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      m.showLabel(d < 520);
      if (d < 260 && SaveManager.discover(m.id)) {
        EventBus.emit(EVENTS.STATION_DISCOVERED, m.station);
      }
    });
  }

  // ------------------------------------------------------------------ Interaktion
  createPrompt() {
    const touch = this.sys.game.device.input.touch;
    this.promptRoot = this.add.container(0, 0).setDepth(10000).setVisible(false);
    this.promptBg = this.add.image(0, 0, panelTexture(this, 210, 50, 6));
    const key = this.add.graphics();
    if (!touch) {
      key.fillStyle(0x1d2f4f, 1).fillRoundedRect(0, -16, 32, 32, 7);
      key.lineStyle(2, 0xe0b043, 1).strokeRoundedRect(0, -16, 32, 32, 7);
    }
    this.promptKey = key;
    const keyText = this.add
      .text(-78, 0, touch ? '' : 'E', { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#fbf1d8' })
      .setOrigin(0.5);
    this.promptText = this.add
      .text(touch ? 0 : 16, 0, '', { fontFamily: FONTS.heading, fontSize: '19px', fontStyle: '700', color: '#3b2614' })
      .setOrigin(0.5);
    this.promptKeyText = keyText;
    this.promptRoot.add([this.promptBg, key, keyText, this.promptText]);
    this.tweens.add({ targets: this.promptRoot, scale: { from: 0.96, to: 1.04 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  updateInteractionTarget() {
    let best = null;
    let bestDist = Infinity;
    if (!this.dialogOpen && !this.busy) {
      this.interactables.forEach((it) => {
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, it.x, it.y);
        if (d < (it.radius || INTERACTION_RADIUS) && d < bestDist) {
          bestDist = d;
          best = it;
        }
      });
    }
    if (best !== this.currentTarget) {
      this.currentTarget = best;
      EventBus.emit(EVENTS.PROMPT_CHANGED, best ? best.prompt : null);
      if (best) {
        this.promptText.setText(best.prompt);
        const touch = this.sys.game.device.input.touch;
        const w = Math.ceil(this.promptText.width + (touch ? 50 : 96));
        this.promptBg.setTexture(panelTexture(this, w, 50, 6));
        this.promptKey.setX(-w / 2 + 14);
        this.promptKeyText.setX(-w / 2 + 30);
        this.promptText.setX(touch ? 0 : 20);
        this.promptRoot.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: this.promptRoot, alpha: 1, duration: 150 });
      } else {
        this.promptRoot.setVisible(false);
      }
    }
    if (best) this.promptRoot.setPosition(best.x, best.top - 10 + Math.sin(this.time.now / 300) * 3);
  }

  interact() {
    if (this.dialogOpen || this.busy || !this.currentTarget) return;
    this.currentTarget.onInteract();
  }

  talkTo(npc) {
    npc.lookAt(this.player.x);
    this.player.faceTowards(npc.x);
    this.startDialog(npc.getDialogueId(SaveManager), npc);
  }

  startDialog(dialogueId) {
    if (this.dialogOpen) return;
    this.dialogOpen = true;
    this.player.setLocked(true);
    this.promptRoot.setVisible(false);
    EventBus.emit(EVENTS.PROMPT_CHANGED, null);
    this.currentTarget = null;
    EventBus.emit(EVENTS.DIALOG_START, { dialogueId, source: 'dialogues-nilufer' });
  }

  onDialogEnd({ flags = [] } = {}) {
    this.time.delayedCall(250, () => {
      this.dialogOpen = false;
      this.player.setLocked(false);
    });
    if (flags.includes('metScribe')) {
      EventBus.emit(EVENTS.OBJECTIVE, null);
      this.refreshStations();
    }
    this.saveNow(true);
  }

  openStation(id) {
    const data = this.stationsData.find((s) => s.id === id);
    SaveManager.discover(id);
    EventBus.emit(EVENTS.STATION_INFO, { station: data, state: SaveManager.stationState(id) });
  }

  rideFerry(ferry, side) {
    if (this.busy) return;
    this.busy = true;
    this.promptRoot.setVisible(false);
    EventBus.emit(EVENTS.PROMPT_CHANGED, null);
    this.currentTarget = null;
    // erst zur Spitze des Stegs gehen
    const tip = ferry.tip(side);
    this.player.setLocked(true);
    this.tweens.add({
      targets: this.player.feet,
      x: tip.x,
      y: tip.y,
      duration: 250,
      onUpdate: () => this.player.sync(),
      onComplete: () => {
        ferry.ride(side, this.player, () => {
          this.busy = false;
          this.saveNow(true);
        });
      },
    });
  }

  /** Schnellreise zu einer bereits entdeckten Station */
  travelTo(stationId) {
    const p = this.world.stationPos[stationId];
    if (!p || this.busy) return;
    this.busy = true;
    const cam = this.cameras.main;
    fadeOutThen(this, 300, () => {
      this.player.teleport(p.x, p.y + 95);
      cam.centerOn(p.x, p.y);
      cam.fadeIn(400, 27, 18, 11);
      this.busy = false;
      this.saveNow(true);
    });
  }

  // ------------------------------------------------------------------ Eingabe & Ereignisse
  setupInput() {
    const kb = this.input.keyboard;
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
    this.keyE.on('down', () => this.interact());
    this.events.on('resume', () => this.controls.reset());
    this.game.events.on('blur', this.onBlur, this);
  }

  onBlur() {
    if (this.controls) this.controls.reset();
  }

  setupEvents() {
    const handlers = {
      [EVENTS.INTERACT_PRESSED]: () => this.interact(),
      [EVENTS.DIALOG_END]: (data) => this.onDialogEnd(data),
      [EVENTS.TRAVEL_TO]: (id) => this.travelTo(id),
      [EVENTS.STATION_COMPLETED]: () => this.refreshStations(),
      joystick: (x, y) => this.controls.setJoystick(x, y),
    };
    Object.entries(handlers).forEach(([ev, fn]) => EventBus.on(ev, fn, this));
    this.events.once('shutdown', () => {
      Object.entries(handlers).forEach(([ev, fn]) => EventBus.off(ev, fn, this));
      this.game.events.off('blur', this.onBlur, this);
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
      document.removeEventListener('visibilitychange', this.onVisibility);
      window.removeEventListener('pagehide', this.onVisibility);
    });
  }

  setupAutosave() {
    this.lastSaved = { x: this.player.x, y: this.player.y };
    this.time.addEvent({ delay: 4000, loop: true, callback: () => this.saveNow() });
    this.onVisibility = () => this.saveNow();
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.onVisibility);
    this.saveNow(true);
  }

  saveNow(force = false) {
    if (!this.player || this.player.riding) return;
    const moved = Math.hypot(this.player.x - this.lastSaved.x, this.player.y - this.lastSaved.y) > 4;
    if (!moved && !force) return;
    SaveManager.setPosition(this.map.id, this.player.x, this.player.y);
    this.lastSaved = { x: this.player.x, y: this.player.y };
  }

  update(time, delta) {
    if (!this.player) return;
    const dt = Math.min(delta, 50);
    if (!this.player.riding) this.player.update(dt, this.controls.getVector());
    this.updateInteractionTarget();
    updateOccluders(this.worldObjects, this.player);
    updateSway(this.worldObjects, this.cameras.main.worldView, time);
    this.updateRegionAndDiscovery(time);
    this.updatePickups();
    this.updateAnimals(dt);
    this.water.update(dt);
    this.boats.update(dt);
    this.birds.update(dt);
  }
}
