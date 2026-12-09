import type { ImageInput } from '../library-images.js';
import type { Deck } from '../parse/deck.js';
/** The built-in logo pictures, keyed by the ref a deck uses, ready for `renderDeckSlides({ images })`. */
export declare const builtInLogoImages: () => Record<string, ImageInput>;
/** The deck with every built-in logo ref replaced by the absolute path of its file. */
export declare const withLogoFiles: (deck: Deck) => Deck;
