import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseDeck, type Deck } from '../parse/deck.js';
import { withLogoFiles } from '../theme/logo-files.js';
import { inlineVisibleText } from '../parse/inline.js';
import { ptToEmu, ptToPx } from '../theme/scope.js';
import { toMarpMarkdown } from './marp-md.js';
import { renderPptx } from './pptx.js';
import { placeCustomSlide } from './scope-layout.js';
import { fileAssets } from './image-file.js';

/* P1/P3: the final artifacts of the shipped example deck, read back. Every header text
   of a data slide (headline, tags, logo labels, context, conclusion, source) and every
   table cell must be a TEXT object in the pptx - never pixels - at the placement's
   geometry, the same geometry the HTML/PDF paints. Only charts and logos are pictures. */
const EXAMPLES = resolve(dirname(fileURLToPath(import.meta.url)), '../../examples');
const DECK_PATH = join(EXAMPLES, 'data-demo.md');

let deck: Deck;
let zip: JSZip;
let previousCwd: string;

beforeAll(async () => {
  previousCwd = process.cwd();
  process.chdir(EXAMPLES);
  deck = withLogoFiles(parseDeck(readFileSync(DECK_PATH, 'utf8')));
  const out = join(mkdtempSync(join(tmpdir(), 'whitedeck-data-')), 'data.pptx');
  await renderPptx(deck, out);
  zip = await JSZip.loadAsync(readFileSync(out));
});

afterAll(() => process.chdir(previousCwd));

const slideXml = async (n: number): Promise<string> => {
  const xml = await zip.file(`ppt/slides/slide${n}.xml`)?.async('string');
  if (xml === undefined) throw new Error(`slide${n}.xml missing`);
  return xml;
};

/** The text of every <p:sp> text body, with its geometry and preset shape. */
const textShapes = (xml: string): { text: string; geom: string; x: number; y: number }[] =>
  [...xml.matchAll(/<p:sp>[\s\S]*?<\/p:sp>/g)].flatMap((m) => {
    const shape = m[0];
    const text = [...shape.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join('');
    const off = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(shape);
    const geom = /prst="(\w+)"/.exec(shape)?.[1] ?? '';
    return text === '' ? [] : [{ text: decode(text), geom, x: Number(off?.[1]), y: Number(off?.[2]) }];
  });

const decode = (s: string): string =>
  s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&amp;', '&');

const dataSlides = (): { slide: Deck['slides'][number]; n: number }[] =>
  deck.slides.flatMap((slide, i) => (slide.layout === 'data' ? [{ slide, n: i + 1 }] : []));

describe('data layout pptx: every header text is a native text object', () => {
  it('has the headline, context, conclusion and source as text boxes at the placed position', async () => {
    for (const { slide, n } of dataSlides()) {
      const shapes = textShapes(await slideXml(n));
      const placed = placeCustomSlide(slide, deck.meta, fileAssets.sizeOf).filter((p) => p.kind === 'text');
      for (const p of placed) {
        const shape = shapes.find((s) => s.text === inlineVisibleText(p.text));
        expect(shape, `slide ${n}: "${p.text}" is not a text object`).toBeDefined();
        expect(shape?.x).toBe(ptToEmu(p.box.x));
        expect(shape?.y).toBe(ptToEmu(p.box.y));
      }
      const wanted = [slide.title, slide.context, slide.conclusion, slide.source].filter((t) => t !== undefined);
      for (const t of wanted) expect(shapes.map((s) => s.text)).toContain(inlineVisibleText(t));
    }
  });

  it('paints every tag as text inside ONE rounded-rectangle shape', async () => {
    for (const { slide, n } of dataSlides()) {
      const pills = textShapes(await slideXml(n)).filter((s) => s.geom === 'roundRect');
      expect(pills.map((p) => p.text)).toEqual([...(slide.tags ?? [])]);
    }
  });

  it('labels icon logos with text, and every logo is a picture', async () => {
    const xml = await slideXml(2);
    expect(textShapes(xml).map((s) => s.text)).toContain('Google Search');
    const slide = deck.slides[1];
    const pictures = (xml.match(/<p:pic>/g) ?? []).length;
    expect(pictures).toBe((slide?.logos?.length ?? 0) + (slide?.images.length ?? 0));
  });

  it('paints the table as a native table whose cells equal the markdown', async () => {
    const xml = await slideXml(3);
    expect(xml).toContain('<a:tbl>');
    const table = deck.slides[2]?.table;
    const rows = [...xml.matchAll(/<a:tr [\s\S]*?<\/a:tr>/g)].map((r) =>
      [...r[0].matchAll(/<a:tc>[\s\S]*?<\/a:tc>/g)].map((c) => decode([...c[0].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join(''))),
    );
    expect(rows).toEqual([table?.header, ...(table?.rows ?? [])].map((row) => row?.map((cell) => inlineVisibleText(cell))));
  });

  it('carries Notes: into the presenter notes', async () => {
    const notes = await zip.file('ppt/notesSlides/notesSlide2.xml')?.async('string');
    expect(notes).toContain('Say first what the chart shows, then the drop.');
  });

  it('keeps every tag, logo and the headline on the header row, inside the slide', () => {
    for (const { slide } of dataSlides()) {
      const placed = placeCustomSlide(slide, deck.meta, fileAssets.sizeOf);
      for (const p of placed) {
        const r = p.kind === 'pill' || p.kind === 'text' || p.kind === 'bullets' ? p.box : p.kind === 'notes' ? p.box : p.rect;
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(1920 + 0.01);
        expect(r.y + r.h).toBeLessThanOrEqual(1080);
      }
    }
  });
});

describe('data layout tables: P5, both sides of the threshold', () => {
  const tableDeck = (rows: number, cell: string) =>
    parseDeck(
      ['# GSC: clicks by city', 'Conclusion: 1,234 of 5,678 clicks', '| city | 2025 | 2026 | change |', '| --- | ---: | ---: | ---: |']
        .concat(Array.from({ length: rows }, (_, i) => `| ${cell} ${i} | 12,614,687 | 11,145,246 | -11.6 % |`))
        .join('\n'),
    );

  it('fits a 10 x 4 table at 16pt or more inside the evidence band', () => {
    const slide = tableDeck(10, 'Frankfurt am Main').slides[0];
    if (slide === undefined) throw new Error('no slide');
    const table = placeCustomSlide(slide, {}, fileAssets.sizeOf).find((p) => p.kind === 'table');
    if (table?.kind !== 'table') throw new Error('no table placed');
    expect(table.sizePt).toBeGreaterThanOrEqual(16);
    expect(table.rect.y + table.rect.h).toBeLessThanOrEqual(988);
  });

  it('fails a table too tall for the slide, and a cell too wide for its column', () => {
    const tall = tableDeck(40, 'x').slides[0];
    const wide = tableDeck(2, 'a'.repeat(400)).slides[0];
    if (tall === undefined || wide === undefined) throw new Error('no slide');
    expect(() => placeCustomSlide(tall, {}, fileAssets.sizeOf)).toThrow(/split it over two slides/);
    expect(() => placeCustomSlide(wide, {}, fileAssets.sizeOf)).toThrow(/table columns do not fit .* at 24pt/);
  });
});

/* Franz, 13 + 17 Nov 2026 (W11 QA: "MUCH bigger"): the context line under the headline is 36pt dark grey (#333) in
   every format, never shrunk; it may take two lines (the conclusion moves down), three lines are a build error. */
describe('data layout context line: 36pt #333, never shrunk', () => {
  const contextDeck = (context: string) =>
    parseDeck(['# GSC: clicks a day, 2026', `Context: ${context}`, 'Conclusion: YES: 4,619 clicks a day (-39.5 %) below the prediction'].join('\n'));

  it('paints the context as a 36pt #333 text run in the pptx', async () => {
    for (const { slide, n } of dataSlides()) {
      if (slide.context === undefined) continue;
      const shape = [...(await slideXml(n)).matchAll(/<p:sp>[\s\S]*?<\/p:sp>/g)].find((m) => m[0].includes(`<a:t>${slide.context}</a:t>`));
      const sizes = [...(shape?.[0] ?? '').matchAll(/ sz="(\d+)"/g)].map((s) => Number(s[1]));
      expect(sizes.length, `slide ${n}: context run has no size`).toBeGreaterThan(0);
      for (const sz of sizes) expect(sz).toBeGreaterThanOrEqual(3600);
      expect(shape?.[0]).toContain('333333');
    }
  });

  it('places a 115-character context at 36pt on two lines, with the conclusion below it', () => {
    const slide = contextDeck('x'.repeat(115)).slides[0];
    if (slide === undefined) throw new Error('no slide');
    const texts = placeCustomSlide(slide, {}, fileAssets.sizeOf).flatMap((p) => (p.kind === 'text' ? [p] : []));
    const context = texts.find((p) => p.text === 'x'.repeat(115));
    const conclusion = texts.find((p) => p.text.startsWith('YES:'));
    expect(context?.box.sizePt).toBe(36);
    expect((conclusion?.box.y ?? 0) >= (context?.box.y ?? 0) + (context?.box.h ?? 0)).toBe(true);
  });

  it('fails a context too long for two 36pt lines instead of shrinking it', () => {
    const slide = contextDeck('x'.repeat(260)).slides[0];
    if (slide === undefined) throw new Error('no slide');
    expect(() => placeCustomSlide(slide, {}, fileAssets.sizeOf)).toThrow(/context line .* does not fit/);
  });
});

describe('data layout HTML: the same geometry as the pptx', () => {
  it('paints pills and the table at the placed pixel positions', () => {
    const md = toMarpMarkdown(deck, fileAssets);
    const slide = deck.slides[2];
    if (slide === undefined) throw new Error('slide 3 missing');
    for (const p of placeCustomSlide(slide, deck.meta, fileAssets.sizeOf)) {
      if (p.kind === 'pill') expect(md).toContain(`left:${ptToPx(p.box.x)}px;top:${ptToPx(p.box.y)}px;`);
      if (p.kind === 'table') expect(md).toContain(`left:${ptToPx(p.rect.x)}px;top:${ptToPx(p.rect.y)}px;`);
    }
    expect(md).toContain('class="wd-text wd-pill"');
    expect(md).toContain('<table class="wd-text wd-table"');
    expect(md).toContain('<!-- Say first what the chart shows, then the drop. -->');
  });
});
