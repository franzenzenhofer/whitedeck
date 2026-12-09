import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ImageInput } from '../library-images.js';
import type { Deck, DeckSlide } from '../parse/deck.js';
import { builtInLogoOfRef, builtInLogoRef, LOGOS } from './logos.js';

/* Node side of the built-in logos: the deck model names them by ref, the file renderers
   (Marp CLI, pptx, key) need the PNG under assets/logos. Files, licences and provenance:
   assets/logos/SOURCE.md. */
const LOGO_DIR = fileURLToPath(new URL('../../assets/logos/', import.meta.url));

const resolveSlide = (slide: DeckSlide): DeckSlide => {
  if (slide.logos === undefined) return slide;
  return {
    ...slide,
    logos: slide.logos.map((logo) => {
      const known = builtInLogoOfRef(logo.path);
      return known === undefined ? logo : { ...logo, path: `${LOGO_DIR}${known.file}` };
    }),
  };
};

/** The built-in logo pictures, keyed by the ref a deck uses, ready for `renderDeckSlides({ images })`. */
export const builtInLogoImages = (): Record<string, ImageInput> =>
  Object.fromEntries(LOGOS.map((logo) => [builtInLogoRef(logo), { bytes: readFileSync(`${LOGO_DIR}${logo.file}`) }]));

/** The deck with every built-in logo ref replaced by the absolute path of its file. */
export const withLogoFiles = (deck: Deck): Deck => ({ ...deck, slides: deck.slides.map(resolveSlide) });
