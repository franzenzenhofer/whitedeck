import { toBase64 } from './render/image-size.js';
const MIME = {
    woff2: 'font/woff2',
    woff: 'font/woff',
    truetype: 'font/ttf',
    opentype: 'font/otf',
};
const SAFE_VALUE = /^[A-Za-z0-9 ._-]+$/;
const checked = (what, value) => {
    if (!SAFE_VALUE.test(value))
        throw new Error(`font ${what} "${value}" may only hold letters, digits, space, dot, underscore and hyphen`);
    return value;
};
const fontFaceRule = (font) => `@font-face{font-family:"${checked('family', font.family)}";` +
    `src:url(data:${MIME[font.format]};base64,${toBase64(font.data)}) format("${font.format}");` +
    `font-weight:${checked('weight', String(font.weight ?? 400))};font-style:${font.style ?? 'normal'};font-display:block}`;
export const fontFaceCss = (fonts) => fonts.map(fontFaceRule).join('\n');
