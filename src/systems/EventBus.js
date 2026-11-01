import * as Phaser from 'phaser';

// Gemeinsamer Ereignis-Kanal zwischen Spielwelt (WorldScene) und Oberfläche (UIScene).
export const EventBus = new Phaser.Events.EventEmitter();

export const EVENTS = {
  DIALOG_START: 'dialog:start',
  DIALOG_END: 'dialog:end',
  INTERACT_PRESSED: 'interact:pressed',
  PROMPT_CHANGED: 'prompt:changed',
  TOAST: 'ui:toast',
  OBJECTIVE: 'ui:objective',
  PAUSE_TOGGLE: 'ui:pause-toggle',
  OPEN_MAP: 'ui:open-map',
  OPEN_INVENTORY: 'ui:open-inventory',
  SETTINGS_CHANGED: 'settings:changed',
  REGION_CHANGED: 'world:region',
  STATION_INFO: 'ui:station-info',
  STATION_DISCOVERED: 'world:station-discovered',
  TRAVEL_TO: 'world:travel',
  COINS_CHANGED: 'progress:coins',
  SCORE_CHANGED: 'progress:score',
  INVENTORY_CHANGED: 'progress:inventory',
  STATION_COMPLETED: 'progress:station-completed',
  START_STATION: 'ui:start-station',
  ANIMAL_INFO: 'ui:animal-info',
  MINIGAME_DONE: 'minigame:done',
};
