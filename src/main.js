import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './config/constants.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { CharacterSelectScene } from './scenes/CharacterSelectScene.js';
import { WorldScene } from './scenes/WorldScene.js';
import { UIScene } from './scenes/UIScene.js';
import { AudioScene } from './scenes/AudioScene.js';
import { NilfloodScene } from './minigames/NilfloodScene.js';
import { PharaoScene } from './minigames/PharaoScene.js';
import { VerwaltungScene } from './minigames/VerwaltungScene.js';
import { ArmeeScene } from './minigames/ArmeeScene.js';
import { GesellschaftScene } from './minigames/GesellschaftScene.js';
import { AckerbauScene } from './minigames/AckerbauScene.js';
import { FischfangScene } from './minigames/FischfangScene.js';
import { WeinScene } from './minigames/WeinScene.js';
import { MarktScene } from './minigames/MarktScene.js';
import { FamilieScene } from './minigames/FamilieScene.js';
import { SenetScene } from './minigames/SenetScene.js';
import { PyramidenScene } from './minigames/PyramidenScene.js';
import { HieroglyphenScene } from './minigames/HieroglyphenScene.js';
import { SchreiberScene } from './minigames/SchreiberScene.js';
import { WissenschaftScene } from './minigames/WissenschaftScene.js';
import { MedizinScene } from './minigames/MedizinScene.js';
import { LabyrinthScene } from './minigames/LabyrinthScene.js';
import { MumienScene } from './minigames/MumienScene.js';
import { UrkundeScene } from './scenes/UrkundeScene.js';
import { mountBrandFooter } from './components/brand-footer/BrandFooter.js';
import { I18n, LANGUAGES } from './systems/I18n.js';
import { Settings } from './systems/Settings.js';
import { loadFonts } from './systems/Fonts.js';
import { pickLanguage } from './components/language-picker/LanguagePicker.js';
import { playBrandIntro } from './components/brand-intro/BrandIntro.js';

// ?canvas erzwingt den Canvas-Renderer (Hilfe für sehr alte Geräte / Tests)
const params = new URLSearchParams(window.location.search);

const config = {
  type: params.has('canvas') ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1b120b',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  dom: { createContainer: true },
  input: { activePointers: 3 },
  render: { antialias: true, pixelArt: false, powerPreference: 'high-performance' },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [BootScene, MenuScene, CharacterSelectScene, WorldScene, UIScene, AudioScene, NilfloodScene, PharaoScene, VerwaltungScene, ArmeeScene, GesellschaftScene, AckerbauScene, FischfangScene, WeinScene, MarktScene, FamilieScene, SenetScene, PyramidenScene, HieroglyphenScene, SchreiberScene, WissenschaftScene, MedizinScene, LabyrinthScene, MumienScene, UrkundeScene],
};

// VoytsQuest-Footer unter dem Spielbereich (vor dem Spielstart, damit die Größe von Anfang an stimmt)
const footer = mountBrandFooter({ gameSelector: '#game' });

// Texte außerhalb des Spielfelds (Ladebildschirm, Footer, Drehhinweis) je Sprache
const PAGE_TEXTS = {
  de: { title: 'Das Geheimnis des Nils', loading: 'wird geladen …', rotate: 'Bitte drehe dein Tablet ins Querformat.', rights: 'Alle Rechte vorbehalten.', skip: 'Überspringen ▸' },
  en: { title: 'The Secret of the Nile', loading: 'loading …', rotate: 'Please turn your tablet to landscape.', rights: 'All rights reserved.', skip: 'Skip ▸' },
  uk: { title: 'Таємниця Нілу', loading: 'завантаження …', rotate: 'Поверни планшет горизонтально.', rights: 'Усі права захищені.', skip: 'Пропустити ▸' },
};

function applyPageTexts(lang) {
  const t = PAGE_TEXTS[lang] || PAGE_TEXTS.de;
  footer.update({ rights: t.rights });
  document.title = t.title;
  const set = (sel, text) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = text;
  };
  set('.boot-title', t.title);
  set('.boot-sub', t.loading);
  set('#rotate-hint p', t.rotate);
}

// Das Spiel lädt sofort im Hintergrund. Die Startszene wartet, bis die Sprache feststeht (I18n.ready).
const game = new Phaser.Game(config);
// Für Tests im Browser erreichbar machen
window.__nilGame = game;

/**
 * Start: 1) Sprache wählen (Deutsch / English / Українська)  2) VoytsQuest-Logo-Intro  3) Spiel.
 * Direktstart ohne Auswahl und Intro: nach einem Sprachwechsel in den Einstellungen
 * oder mit ?start=direct in der Adresse (z. B. für Tests).
 */
async function start() {
  let direct = params.get('start') === 'direct';
  try {
    if (sessionStorage.getItem('geheimnis-des-nils.direktstart')) {
      sessionStorage.removeItem('geheimnis-des-nils.direktstart');
      direct = true;
    }
  } catch (e) {
    /* kein sessionStorage */
  }
  await Promise.race([loadFonts(), new Promise((r) => setTimeout(r, 1500))]);
  let lang = I18n.stored || 'de';
  if (!direct) {
    lang = await pickLanguage({
      languages: Object.entries(LANGUAGES).map(([code, name]) => ({ code, name })),
      current: I18n.stored,
    });
    Settings.set({ language: lang });
  }
  applyPageTexts(lang);
  const loaded = I18n.load(lang);
  if (!direct) {
    const s = Settings.get();
    await playBrandIntro({
      sources: [
        { src: 'assets/intro/voytsquest-intro.webm', type: 'video/webm' },
        { src: 'assets/intro/voytsquest-intro.mp4', type: 'video/mp4' },
      ],
      skipLabel: PAGE_TEXTS[lang].skip,
      muted: !s.sound && !s.music,
    });
  }
  await loaded;
}
start();
