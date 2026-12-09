import type { Deck } from '../parse/deck.js';
export declare const cellMarginsToIndents: (xml: string) => string;
export declare const renderPptx: (source: Deck, outPath: string) => Promise<void>;
