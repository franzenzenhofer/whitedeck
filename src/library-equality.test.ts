import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { renderDeckSlides, type ImageInput } from './library.js';
import { parseDeck, type Deck } from './parse/deck.js';
import { renderHtml } from './render/html.js';
import { builtInLogoImages } from './theme/logo-files.js';
import { builtInLogoOfRef } from './theme/logos.js';

/* The command line (the real Marp CLI, pictures as files) and the library entry (Marpit, pictures
   as data) must produce the same slides. The only differences allowed are the cosmetic ones the
   research listed (heading ids, the lang attribute, self-closing slashes) and the transport of a
   picture: the CLI points at the file, the library inlines the same bytes - both are compared
   by the SHA-256 of the bytes behind the src. Everything else must be identical. */
const EXAMPLES = resolve('examples');
const DECKS = ['demo.md', 'scope-demo.md', 'data-demo.md', 'svg-demo.md'];

const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex').slice(0, 16);

/* marp-core appends its auto-scaling script (for <!-- fit -->, unused by whitedeck) to the last slide; it is not slide markup. */
const slideBlocks = (html: string): string[] => html.replace(/<script>[\s\S]*?<\/script>/g, '').match(/<svg data-marpit-svg=""[\s\S]*?<\/svg>/g) ?? [];

const bytesOfSrc = (src: string): Uint8Array | undefined => {
  if (src.startsWith('data:')) return Buffer.from(src.slice(src.indexOf(',') + 1), 'base64');
  if (src.startsWith('/')) return readFileSync(decodeURIComponent(src));
  return undefined;
};

const normalise = (html: string): string[] =>
  html
    .replace(/(<(?:h[1-6]|section)\b[^>]*?) id="[^"]*"/g, '$1')
    .replace(/ lang="[^"]*"/g, '')
    .replace(/ \/>/g, '>')
    .replace(/(<img\b[^>]*? src=")([^"]*)(")/g, (_m, pre: string, src: string, post: string) => {
      const bytes = bytesOfSrc(src);
      return `${pre}${bytes === undefined ? src : `sha256:${sha(bytes)}`}${post}`;
    })
    .split(/(?=<)/);

const imageRefsOf = (deck: Deck): string[] => [
  ...(deck.meta.logo === undefined ? [] : [deck.meta.logo]),
  ...deck.slides.flatMap((slide) => [
    ...slide.images.map((image) => image.path),
    ...(slide.logos ?? []).map((logo) => logo.path),
    ...(slide.tool === undefined ? [] : [slide.tool]),
  ]),
];

const imagesFor = (deck: Deck): Record<string, ImageInput> =>
  Object.fromEntries(
    imageRefsOf(deck)
      .filter((ref) => builtInLogoOfRef(ref) === undefined && !/^(https?:|data:)/.test(ref))
      .map((ref) => [ref, { bytes: readFileSync(ref) }]),
  );

const remainingDiff = (cli: string[], lib: string[]): string[] => {
  const lines: string[] = [];
  const length = Math.max(cli.length, lib.length);
  for (let i = 0; i < length && lines.length < 20; i += 1) {
    if (cli[i] !== lib[i]) lines.push(`token ${i}\n  cli: ${cli[i]?.slice(0, 200)}\n  lib: ${lib[i]?.slice(0, 200)}`);
  }
  return lines;
};

describe('library entry equals the command line path', () => {
  let previousCwd = '';
  const out = mkdtempSync(join(tmpdir(), 'whitedeck equality '));
  beforeAll(() => {
    previousCwd = process.cwd();
    process.chdir(EXAMPLES);
  });
  afterAll(() => process.chdir(previousCwd));

  it.each(DECKS)('%s', async (file) => {
    const markdown = readFileSync(file, 'utf8');
    const outFile = join(out, `${file}.html`);
    await renderHtml(parseDeck(markdown), outFile);
    const cli = slideBlocks(readFileSync(outFile, 'utf8'));

    const deck = parseDeck(markdown);
    const lib = slideBlocks(
      renderDeckSlides({ markdown, images: { ...builtInLogoImages(), ...imagesFor(deck) } }).html,
    );

    expect(cli.length).toBe(deck.slides.length);
    expect(lib.length).toBe(deck.slides.length);
    const diff = remainingDiff(normalise(cli.join('\n')), normalise(lib.join('\n')));
    process.stdout.write(`${file}: ${deck.slides.length} slides, remaining diff after normalising ids, lang, slashes and picture transport: ${diff.length} token(s)\n${diff.join('\n')}\n`);
    expect(diff).toEqual([]);
  });
});
