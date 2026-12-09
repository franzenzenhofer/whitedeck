import { Marpit } from '@marp-team/marpit';
import { fontFaceCss } from './library-fonts.js';
import { assetsFromImages, BRAND_LOGO_REF } from './library-images.js';
import { parseDeck } from './parse/deck.js';
import { themeCss } from './render/css.js';
import { toMarpMarkdown } from './render/marp-md.js';
/* The options marp-core (and so the Marp CLI) passes to Marpit; the extras of marp-core
   (emoji, math, highlight, auto-scaling script) are not used by whitedeck output. */
const MARPIT_OPTIONS = {
    inlineSVG: true,
    looseYAML: true,
    cssContainerQuery: true,
    minifyCSS: true,
    markdown: { breaks: true, html: true },
};
const withBrand = (deck, brand) => {
    if (brand === undefined)
        return deck;
    if (brand.logo === undefined) {
        if (brand.url !== undefined)
            throw new Error('brand.url needs brand.logo: the URL is the link on the logo');
        return deck;
    }
    return { ...deck, meta: { ...deck.meta, logo: BRAND_LOGO_REF, ...(brand.url !== undefined && { logoUrl: brand.url }) } };
};
const imagesWithBrand = (options) => options.brand?.logo === undefined ? (options.images ?? {}) : { ...options.images, [BRAND_LOGO_REF]: options.brand.logo };
/* markdown-it refuses every data: link except gif/png/jpeg/webp images, so a picture written as
   ![](data:image/svg+xml,...) on a Keynote-geometry layout would print as literal text. An SVG in an
   <img> runs no script, so that one kind is let through; every other check stays. */
const SVG_DATA_IMAGE = /^data:image\/svg\+xml(?:;[a-z0-9=-]+)*,[^\s"'<>]*$/i;
const allowSvgDataImages = (marpit) => {
    const original = marpit.markdown.validateLink.bind(marpit.markdown);
    marpit.markdown.validateLink = (url) => SVG_DATA_IMAGE.test(url) || original(url);
};
/** Render a deck to Marpit slide HTML and CSS. */
export const renderDeckSlides = (options) => {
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
export const slidesDocument = ({ html, css }) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style><style>body{margin:0}</style></head><body>${html}</body></html>`;
