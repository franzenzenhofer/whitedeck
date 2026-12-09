import { type FontFace } from './library-fonts.js';
import { type ImageInput } from './library-images.js';
export type { FontFace, FontFormat } from './library-fonts.js';
export type { ImageInput } from './library-images.js';
export interface Brand {
    /** Painted bottom-right on every slide, by the layout code that places a deck logo. */
    readonly logo?: ImageInput;
    /** Where the logo links to: a link annotation over the logo on every slide. */
    readonly url?: string;
}
export interface RenderOptions {
    /** The deck: the same markdown with directives the command line reads. */
    readonly markdown: string;
    /** Pictures by the name the markdown uses; built-in logos by `whitedeck:logo/<id>`. */
    readonly images?: Readonly<Record<string, ImageInput>>;
    readonly brand?: Brand;
    readonly fonts?: readonly FontFace[];
}
export interface Slides {
    /** `<div class="marpit">` holding one `svg > foreignObject > section` per slide. */
    readonly html: string;
    /** The Marpit base rules and the whitedeck theme, plus any @font-face rules. */
    readonly css: string;
}
/** Render a deck to Marpit slide HTML and CSS. */
export declare const renderDeckSlides: (options: RenderOptions) => Slides;
/** One complete HTML page for a browser to print: the slides, their CSS, no margins. */
export declare const slidesDocument: ({ html, css }: Slides) => string;
