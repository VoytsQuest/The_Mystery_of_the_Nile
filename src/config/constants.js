// Zentrale Konstanten für das gesamte Spiel.

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const SCENES = {
  BOOT: 'BootScene',
  MENU: 'MenuScene',
  SELECT: 'CharacterSelectScene',
  WORLD: 'WorldScene',
  UI: 'UIScene',
  AUDIO: 'AudioScene',
  NILFLUT: 'NilfloodScene',
};

export const FONTS = {
  title: '"Cinzel Decorative", "Cinzel", Georgia, serif',
  heading: '"Cinzel", Georgia, serif',
  body: '"Alegreya", Georgia, serif',
};

// Farbpalette, abgeleitet aus den Referenzbildern
export const COLORS = {
  gold: 0xe0b043,
  goldLight: 0xf6d77a,
  goldDark: 0x9a6a1c,
  wood: 0x5a3418,
  woodDark: 0x2e1a0b,
  parchment: 0xf4e4bf,
  ink: 0x3b2614,
  nileBlue: 0x2f6aa6,
  royalBlue: 0x1d2f4f,
  red: 0xb0302a,
  green: 0x4f8d32,
};

export const CSS = {
  gold: '#e0b043',
  goldLight: '#f6d77a',
  ink: '#3b2614',
  inkSoft: '#5c4128',
  parchment: '#f4e4bf',
  cream: '#fbf1d8',
  royalBlue: '#1d2f4f',
  woodDark: '#2e1a0b',
};

export const PLAYER = {
  speed: 230, // Pixel pro Sekunde
  displayHeight: 118, // Darstellungsgröße der Spielfigur in der Welt
  bodyWidth: 34,
  bodyHeight: 16,
};

export const INTERACTION_RADIUS = 115;
