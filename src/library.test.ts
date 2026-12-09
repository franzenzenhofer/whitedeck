import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderDeckSlides, slidesDocument } from './library.js';

/* The library entry renders a deck with no file system: every picture is handed in. */
const CHART_1280 = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720"><rect width="1280" height="720" fill="#eee"/><text x="20" y="60" font-size="24">clicks</text></svg>';
const CHART_VIEWBOX = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2416 925"><rect width="2416" height="925" fill="#ddd"/></svg>';
const PNG = readFileSync('examples/scope/psi.png');

const DATA_DECK = [
  '---',
  'title: SVG chart',
  '---',
  '<!-- _class: title -->',
  '# Update impact',
  '',
  '---',
  '# Clicks per day, 28 days',
  'Tags: 28 days',
  'Context: 1 - 28 Nov 2026',
  'Conclusion: Clicks fell from 8,685 to 6,290 a day (-27.6 %)',
  '![chart](chart)',
  'Source: [Search Console](https://search.google.com/search-console)',
].join('\n');

/* The chart is linked to the source line, so its geometry sits on the anchor that wraps it. */
const imgTag = (html: string): { style: string; src: string } => {
  const match = /<a class="wd-image-link" href="[^"]*" style="([^"]*)"><img[^>]*src="([^"]*)"/.exec(html);
  return { style: match?.[1] ?? '', src: match?.[2] ?? '' };
};
const px = (style: string, prop: string): number => Number(new RegExp(`${prop}:([\\d.]+)px`).exec(style)?.[1]);

describe('renderDeckSlides', () => {
  it('returns Marpit slide HTML and CSS for a deck, with the picture inlined', () => {
    const { html, css } = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: CHART_1280 } } });
    expect(html.startsWith('<div class="marpit">')).toBe(true);
    expect((html.match(/<svg data-marpit-svg/g) ?? []).length).toBe(2);
    expect(html).toContain('class="data"');
    expect(html).toContain('src="data:image/svg+xml;base64,');
    expect(css).toContain('section');
    expect(css).toContain('@page');
  });

  it('places a 1280 x 720 SVG with the same contain-fit geometry as a raster', () => {
    const { html } = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: CHART_1280 } } });
    const { style } = imgTag(html);
    // DATA_BODY band is 1812 x 694 pt (2416 x 925 px, rounded); a 16:9 picture is limited by height
    expect(px(style, 'height')).toBeCloseTo(925, 0);
    expect(px(style, 'width')).toBeCloseTo(1645, 0);
    const png = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { bytes: PNG } } });
    expect(px(imgTag(png.html).style, 'height')).toBeGreaterThan(0);
  });

  it('reads the size of an SVG that only has a viewBox', () => {
    const { html } = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: CHART_VIEWBOX } } });
    const { style } = imgTag(html);
    // 2416 x 925 px is the evidence band itself (1812 x 694 pt): the picture fills it
    expect(px(style, 'width')).toBeCloseTo(2416, 0);
    expect(px(style, 'height')).toBeCloseTo(925, 0);
  });

  it('accepts a data URI with explicit width and height, and a data URI inline in the markdown', () => {
    const uri = `data:image/svg+xml;base64,${Buffer.from(CHART_1280).toString('base64')}`;
    const explicit = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { dataUri: uri, width: 1280, height: 720 } } });
    expect(imgTag(explicit.html).src).toBe(uri);
    const inline = renderDeckSlides({ markdown: DATA_DECK.replace('![chart](chart)', `![chart](${uri})`) });
    expect(imgTag(inline.html).src).toBe(uri);
    expect(px(imgTag(inline.html).style, 'height')).toBeCloseTo(925, 0);
  });

  it('keeps an SVG picture on a Keynote-geometry layout (markdown refuses data:image/svg+xml links by default)', () => {
    const deck = '<!-- _class: photo-horizontal -->\n\n# One chart\n\n![](chart)\n';
    const { html } = renderDeckSlides({ markdown: deck, images: { chart: { svg: CHART_1280 } } });
    expect(html).not.toContain('![](');
    expect((html.match(/<img src="data:image\/svg\+xml;base64,/g) ?? []).length).toBe(1);
    const inline = renderDeckSlides({ markdown: deck.replace('![](chart)', `![](data:image/svg+xml,${encodeURIComponent(CHART_VIEWBOX)})`) });
    expect((inline.html.match(/<img src="data:image\/svg\+xml,/g) ?? []).length).toBe(1);
  });

  it('still refuses a script link in markdown', () => {
    const { html } = renderDeckSlides({ markdown: '# Title\n\n[x](javascript:alert(1))\n' });
    expect(html).not.toContain('href="javascript');
  });

  it('fails loudly for a picture that was not supplied, and for one without a size', () => {
    expect(() => renderDeckSlides({ markdown: DATA_DECK })).toThrow(/image "chart" was not supplied/);
    expect(() => renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: '<svg width="100%"></svg>' } } })).toThrow(/size/);
  });

  it('paints the brand logo on every slide, linked to the brand URL', () => {
    const { html } = renderDeckSlides({
      markdown: DATA_DECK,
      images: { chart: { svg: CHART_1280 } },
      brand: { logo: { bytes: PNG }, url: 'https://www.fullstackoptimization.com/' },
    });
    const links = [...html.matchAll(/<a class="wd-image-link" href="https:\/\/www\.fullstackoptimization\.com\/"/g)];
    expect(links.length).toBe(2);
  });

  it('embeds fonts handed in as @font-face and leaves the look untouched without them', () => {
    const plain = renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: CHART_1280 } } });
    expect(plain.css).not.toContain('@font-face');
    const font = new Uint8Array([0x77, 0x4f, 0x46, 0x32, 1, 2, 3, 4]);
    const withFont = renderDeckSlides({
      markdown: DATA_DECK,
      images: { chart: { svg: CHART_1280 } },
      fonts: [{ family: 'Helvetica Neue', data: font, format: 'woff2', weight: 400 }],
    });
    expect(withFont.css).toContain('@font-face{font-family:"Helvetica Neue";src:url(data:font/woff2;base64,d09GMgECAwQ=) format("woff2");font-weight:400;font-style:normal;font-display:block}');
    expect(withFont.css.replace(/@font-face\{[^}]*\}/, '').trimStart()).toBe(plain.css);
    expect(withFont.html).toBe(plain.html);
  });

  it('wraps the result into a complete page for a browser to print', () => {
    const page = slidesDocument(renderDeckSlides({ markdown: DATA_DECK, images: { chart: { svg: CHART_1280 } } }));
    expect(page.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(page).toContain('<style>');
    expect(page).toContain('<div class="marpit">');
  });
});
