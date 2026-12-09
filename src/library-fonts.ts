import { toBase64 } from './render/image-size.js';

/* Brand fonts as data: the slides print in a browser (a Cloudflare one has no Helvetica Neue),
   so the page carries its own @font-face rules. The theme's font stack is not touched: a font is
   used when its family is one the theme names ("Helvetica Neue") or the caller's own CSS names it. */

export type FontFormat = 'woff2' | 'woff' | 'truetype' | 'opentype';

export interface FontFace {
  readonly family: string;
  readonly data: Uint8Array;
  readonly format: FontFormat;
  readonly weight?: number | string;
  readonly style?: 'normal' | 'italic';
}

const MIME: Readonly<Record<FontFormat, string>> = {
  woff2: 'font/woff2',
  woff: 'font/woff',
  truetype: 'font/ttf',
  opentype: 'font/otf',
};

const SAFE_VALUE = /^[A-Za-z0-9 ._-]+$/;

const checked = (what: string, value: string): string => {
  if (!SAFE_VALUE.test(value)) throw new Error(`font ${what} "${value}" may only hold letters, digits, space, dot, underscore and hyphen`);
  return value;
};

const fontFaceRule = (font: FontFace): string =>
  `@font-face{font-family:"${checked('family', font.family)}";` +
  `src:url(data:${MIME[font.format]};base64,${toBase64(font.data)}) format("${font.format}");` +
  `font-weight:${checked('weight', String(font.weight ?? 400))};font-style:${font.style ?? 'normal'};font-display:block}`;

export const fontFaceCss = (fonts: readonly FontFace[]): string => fonts.map(fontFaceRule).join('\n');
