// Schriften liegen lokal im Projekt (offline spielbar). Lizenz: SIL Open Font License.
// Cinzel und Alegreya enthalten keine kyrillischen Buchstaben. Für Ukrainisch werden deshalb
// Alegreya / Alegreya SC (kyrillischer Ausschnitt) unter denselben Namen mit „unicodeRange“ ergänzt:
// lateinische Zeichen kommen weiter aus Cinzel/Alegreya, kyrillische aus Alegreya (SC).
const CYRILLIC = 'U+0400-04FF, U+2116, U+02BC';

export const FONT_FILES = [
  { family: 'Cinzel Decorative', file: 'assets/fonts/CinzelDecorative-Bold.woff', weight: '700' },
  // Cinzel zweimal (gleiche Datei) mit denselben Gewichtsbereichen wie die kyrillischen Ergänzungen –
  // nur bei identischen Angaben setzt der Browser beide Schriften Zeichen für Zeichen zusammen.
  { family: 'Cinzel', file: 'assets/fonts/Cinzel.woff', weight: '400 600' },
  { family: 'Cinzel', file: 'assets/fonts/Cinzel.woff', weight: '700 900' },
  { family: 'Alegreya', file: 'assets/fonts/Alegreya.woff', weight: '400 900' },
  { family: 'Cinzel Decorative', file: 'assets/fonts/AlegreyaSC-Cyrillic-Bold.woff', weight: '700', unicodeRange: CYRILLIC },
  { family: 'Cinzel', file: 'assets/fonts/AlegreyaSC-Cyrillic-Regular.woff', weight: '400 600', unicodeRange: CYRILLIC },
  { family: 'Cinzel', file: 'assets/fonts/AlegreyaSC-Cyrillic-Bold.woff', weight: '700 900', unicodeRange: CYRILLIC },
  { family: 'Alegreya', file: 'assets/fonts/Alegreya-Cyrillic.woff', weight: '400 900', unicodeRange: CYRILLIC },
];

let promise = null;

/** Lädt alle Schriften einmal (höchstens 4 s warten). Gibt immer dasselbe Versprechen zurück. */
export function loadFonts() {
  if (promise) return promise;
  promise = (async () => {
    if (!('fonts' in document) || typeof FontFace === 'undefined') return;
    const tasks = FONT_FILES.map(async (f) => {
      try {
        const url = new URL(f.file, document.baseURI).href;
        const desc = { weight: f.weight };
        if (f.unicodeRange) desc.unicodeRange = f.unicodeRange;
        const face = new FontFace(f.family, `url(${url})`, desc);
        await face.load();
        document.fonts.add(face);
      } catch (e) {
        console.warn('Schrift konnte nicht geladen werden:', f.family, e);
      }
    });
    // Nicht ewig warten, falls eine Schrift hängt
    await Promise.race([Promise.all(tasks), new Promise((r) => setTimeout(r, 4000))]);
  })();
  return promise;
}
