import * as Phaser from 'phaser';
import { Settings } from './Settings.js';

/**
 * Mehrsprachigkeit (Deutsch / Englisch / Ukrainisch).
 *
 * Deutsch ist die Ausgangssprache: Alle Texte stehen wie bisher deutsch im Code und in den JSON-Daten.
 * Für jede weitere Sprache gibt es ein Wörterbuch (public/data/i18n/en.json, uk.json)
 * mit „deutscher Text → übersetzter Text“.
 * - JSON-Daten (Dialoge, Stationen, Minispiele …) werden beim Start einmal übersetzt.
 * - Texte auf dem Bildschirm (Phaser-Textobjekte) werden beim Setzen übersetzt.
 *   Texte mit Zahlen oder Namen werden über Muster wie „Station {0} · {1}“ erkannt.
 * Fehlt eine Übersetzung, bleibt der deutsche Text stehen (nichts geht kaputt).
 */

export const LANGUAGES = { de: 'Deutsch', en: 'English', uk: 'Українська' };
const LOCALES = { de: 'de-DE', en: 'en-GB', uk: 'uk-UA' };
export const normLang = (code) => (LANGUAGES[code] ? code : 'de');

let resolveReady;
const readyPromise = new Promise((r) => (resolveReady = r));

// JSON-Felder, die IDs oder Technik enthalten und nie übersetzt werden
const ID_KEYS = new Set(['id', 'type', 'next', 'key', 'start', 'dialogue', 'species', 'habitat', 'icon', '_hinweis', 'facing', 'glyphs', 'choices', 'behavior', 'texture', 'npcTexture', 'channel', 'canal', 'group', 'image', 'item', 'time', 'color', 'face', 'bank', 'flag', 'setFlag', 'locked', 'open', 'explore', 'side', 'map', 'region', 'music', 'sfx']);

let lang = 'de';
let audit = false; // Testhilfe: zeigt deutsche Texte ohne Übersetzung in der Konsole an
const missed = new Set();
let strings = {};
let patterns = []; // { re, en }
const cache = new Map();

function compilePatterns(obj) {
  return Object.entries(obj || {})
    .map(([de, en]) => {
      const parts = de.split(/\{(\d+)\}/);
      let src = '^';
      const order = [];
      parts.forEach((p, i) => {
        if (i % 2) {
          src += '([\\s\\S]*?)';
          order.push(Number(p));
        } else src += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });
      src += '$';
      return { re: new RegExp(src), en, order, weight: parts.filter((p, i) => i % 2 === 0).join('').length };
    })
    .sort((a, b) => b.weight - a.weight);
}

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
}

/** Einzelne Zeile: Anführungszeichen, Nummern/Zeichen davor und Trennzeichen wie „ · “ berücksichtigen */
function translatePieces(text, depth) {
  // „Text“ → “Text”
  let m = /^„([\s\S]+)“$/.exec(text);
  if (m) {
    const inner = translate(m[1], depth + 1);
    return inner !== m[1] ? `“${inner}”` : text;
  }
  // führende Nummern/Zeichen („1   Antwort“, „✓ “) und abschließende Zeichen („ ▸“, „:“)
  m = /^((?:[\d•✓✗+\-–·‹›▸◂]+\s+)|\s+)?([\s\S]*?)([\s✓▸…:!.]*)$/.exec(text);
  if (m && m[1] && strings[m[2] + m[3]] !== undefined) return m[1] + strings[m[2] + m[3]];
  if (m && (m[1] || m[3]) && m[2]) {
    const core = translate(m[2], depth + 1);
    if (core !== m[2]) return (m[1] || '') + core + m[3];
  }
  // zusammengesetzt: „8 · Jagd und Wein“, „Frosch: Nach der Nilflut …“
  for (const sep of [' · ', ': ', ' – ']) {
    const i = text.indexOf(sep);
    if (i <= 0) continue;
    const a = text.slice(0, i);
    const b = text.slice(i + sep.length);
    const ta = translate(a, depth + 1);
    const tb = translate(b, depth + 1);
    if (ta !== a || tb !== b) return ta + sep + tb;
  }
  return text;
}

/** Beliebigen (deutschen) Text übersetzen. Unbekanntes bleibt unverändert. */
function translate(text, depth = 0) {
  if ((lang === 'de' && !audit) || typeof text !== 'string' || !/[A-Za-zÄÖÜäöüß]/.test(text)) return text;
  if (strings[text] !== undefined) return strings[text];
  if (cache.has(text)) return cache.get(text);
  let out = text;
  if (depth < 4) {
    // 1) Muster mit Platzhaltern
    let hit = false;
    for (const p of patterns) {
      const m = p.re.exec(text);
      if (!m) continue;
      const vals = {};
      p.order.forEach((n, i) => (vals[n] = translate(m[i + 1], depth + 1)));
      out = fill(p.en, vals);
      hit = true;
      break;
    }
    // 2) mehrzeilige oder zusammengesetzte Texte stückweise
    if (!hit && text.includes('\n')) out = text.split('\n').map((l) => translate(l, depth + 1)).join('\n');
    else if (!hit) {
      out = translatePieces(text, depth);
      if (out === text) {
        const sentences = text.split(/(?<=[.!?…])\s+(?=[A-ZÄÖÜ„(])/);
        if (sentences.length > 1) out = sentences.map((s) => translate(s, depth + 1)).join(' ');
      }
    }
  }
  if (cache.size > 4000) cache.clear();
  cache.set(text, out);
  return out;
}

export const I18n = {
  get lang() {
    return lang;
  },
  get locale() {
    return LOCALES[lang];
  },
  /** Wird erfüllt, sobald die Sprache feststeht und das Wörterbuch geladen ist */
  get ready() {
    return readyPromise;
  },
  /** Zuletzt gewählte Sprache (oder null beim allerersten Start) */
  get stored() {
    const l = Settings.get().language;
    return LANGUAGES[l] ? l : null;
  },

  /** Sprache festlegen, Wörterbuch laden und das Spiel freigeben */
  async load(code) {
    lang = normLang(code);
    audit = !!window.__I18N_AUDIT;
    document.documentElement.lang = lang;
    installTextHook();
    if (lang !== 'de' || audit) {
      const file = lang === 'de' ? 'en' : lang;
      try {
        const res = await fetch(`data/i18n/${file}.json`, { cache: 'no-cache' });
        const dict = await res.json();
        strings = {};
        const pats = {};
        Object.entries(dict.strings || {}).forEach(([de, tr]) => {
          if (/\{\d+\}/.test(de)) pats[de] = tr;
          else strings[de] = tr;
        });
        Object.assign(pats, dict.patterns || {});
        patterns = compilePatterns(pats);
        cache.clear();
        if (audit) window.__i18nMissed = missed;
      } catch (e) {
        console.warn('Übersetzung konnte nicht geladen werden – das Spiel bleibt deutsch.', e);
        lang = 'de';
        document.documentElement.lang = 'de';
      }
    }
    resolveReady(lang);
    return lang;
  },

  /** Ohne Auswahl starten: zuletzt gewählte Sprache (Standard Deutsch) */
  init() {
    return this.load(this.stored || 'de');
  },

  /** Sprache speichern (das Spiel startet danach neu) */
  setLanguage(code) {
    Settings.set({ language: normLang(code) });
  },

  t: translate,

  /** Alle Texte eines geladenen JSON-Objekts übersetzen (IDs bleiben unverändert) */
  translateJson(obj) {
    if (lang === 'de') return obj;
    const walk = (o, key) => {
      if (Array.isArray(o)) {
        for (let i = 0; i < o.length; i++) {
          if (typeof o[i] === 'string') {
            if (!ID_KEYS.has(key) && strings[o[i]] !== undefined) o[i] = strings[o[i]];
          } else walk(o[i], key);
        }
      } else if (o && typeof o === 'object') {
        Object.keys(o).forEach((k) => {
          const v = o[k];
          if (typeof v === 'string') {
            if (!ID_KEYS.has(k) && strings[v] !== undefined) o[k] = strings[v];
          } else walk(v, k);
        });
      }
    };
    walk(obj, '');
    return obj;
  },
};

/** Kurzform für Texte im Code, z. B. T('Platz {0}', [3]) */
export function T(de, vars) {
  const s = translate(de);
  if (!vars) return s;
  return fill(s, vars);
}

let hooked = false;
function installTextHook() {
  if (hooked) return;
  hooked = true;
  const proto = Phaser.GameObjects.Text.prototype;
  const orig = proto.setText;
  proto.setText = function (value) {
    if (audit && lang === 'de') {
      // Nur prüfen, nichts ändern
      [].concat(value).forEach((v) => {
        if (typeof v !== 'string' || this.noTranslate) return;
        const out = translate(v);
        if (out === v && /[äöüß]|\b(und|der|die|das|ist|nicht|Tippe|Du|du|ein|eine|mit|von|zu)\b/.test(v) && !missed.has(v)) {
          missed.add(v);
          console.warn('[i18n-miss] ' + JSON.stringify(v));
        }
      });
      return orig.call(this, value);
    }
    if (!this.noTranslate) {
      if (Array.isArray(value)) value = value.map((v) => translate(String(v)));
      else if (typeof value === 'string') value = translate(value);
    }
    return orig.call(this, value);
  };
}
