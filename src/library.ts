import { Marpit } from '@marp-team/marpit';
import { fontFaceCss, type FontFace } from './library-fonts.js';
import { assetsFromImages, BRAND_LOGO_REF, type ImageInput } from './library-images.js';
import { parseDeck, type Deck } from './parse/deck.js';
import { themeCss } from './render/css.js';
import { toMarpMarkdown } from './render/marp-md.js';

/* whitedeck as a library with no file system: the same generator the command line uses
   (parseDeck, toMarpMarkdown, themeCss), then Marpit - the engine inside marp-core and the Marp
   CLI - renders the slides. Nothing here touches node:fs, node:path or node:child_process, so it
   bundles for a Cloudflare Worker. The command line path is checked against it in
   library-equality.test.ts. */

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

/* The options marp-core (and so the Marp CLI) passes to Marpit; the extras of marp-core
   (emoji, math, highlight, auto-scaling script) are not used by whitedeck output. */
const MARPIT_OPTIONS = {
  inlineSVG: true,
  looseYAML: true,
  cssContainerQuery: true,
  minifyCSS: true,
  markdown: { breaks: true, html: true },
} as const;

const withBrand = (deck: Deck, brand: Brand | undefined): Deck => {
  if (brand === undefined) return deck;
  if (brand.logo === undefined) {
    if (brand.url !== undefined) throw new Error('brand.url needs brand.logo: the URL is the link on the logo');
    return deck;
  }
  return { ...deck, meta: { ...deck.meta, logo: BRAND_LOGO_REF, ...(brand.url !== undefined && { logoUrl: brand.url }) } };
};

const imagesWithBrand = (options: RenderOptions): Readonly<Record<string, ImageInput>> =>
  options.brand?.logo === undefined ? (options.images ?? {}) : { ...options.images, [BRAND_LOGO_REF]: options.brand.logo };

/* markdown-it refuses every data: link except gif/png/jpeg/webp images, so a picture written as
   ![](data:image/svg+xml,...) on a Keynote-geometry layout would print as literal text. An SVG in an
   <img> runs no script, so that one kind is let through; every other check stays. */
const SVG_DATA_IMAGE = /^data:image\/svg\+xml(?:;[a-z0-9=-]+)*,[^\s"'<>]*$/i;

const allowSvgDataImages = (marpit: Marpit): void => {
  const original = marpit.markdown.validateLink.bind(marpit.markdown);
  marpit.markdown.validateLink = (url: string): boolean => SVG_DATA_IMAGE.test(url) || original(url);
};

/** Render a deck to Marpit slide HTML and CSS. */
export const renderDeckSlides = (options: RenderOptions): Slides => {
  const deck = withBrand(parseDeck(options.markdown), options.brand);
  const markdown = toMarpMarkdown(deck, assetsFromImages(imagesWithBrand(options)));
  const marpit = new Marpit(MARPIT_OPTIONS);
  allowSvgDataImages(marpit);
  marpit.themeSet.default = marpit.themeSet.add(themeCss());
  const { html, css } = marpit.render(markdown);
  const fonts = options.fonts === undefined || options.fonts.length === 0 ? '' : `${fontFaceCss(options.fonts)}\n`;
  return { html, css: `${fonts}${css}` };
};

/** One complete HTML page for a browser to print: the slides, their CSS, no margins. */
export const slidesDocument = ({ html, css }: Slides): string =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style><style>body{margin:0}</style></head><body>${html}</body></html>`;
