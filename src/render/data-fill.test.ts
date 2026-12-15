import { describe, expect, it } from 'vitest';
import { parseDeck } from '../parse/deck.js';
import { DATA_BULLETS, DATA_TABLE } from '../theme/data.js';
import { notesHeightPt } from './fit.js';
import { fileAssets } from './image-file.js';
import { placeCustomSlide } from './scope-layout.js';
import type { Placed } from './placed.js';

/* Franz, 15 Dec 2026: "use the best amount of space ... always use the maximum of space, that everything is super
   readable". Bullets and a table on their own grow until they fill the evidence band, up to a cap. */
const placed = (lines: string[]): Placed[] => {
  const slide = parseDeck(['# Agenda: the morning', 'Conclusion: one line', '', ...lines].join('\n')).slides[0];
  if (slide === undefined) throw new Error('no slide');
  return placeCustomSlide(slide, {}, fileAssets.sizeOf);
};

describe('data slides fill the space', () => {
  it('sets three short bullets larger than the 40pt default, at most the cap', () => {
    const b = placed(['- 08:45 Arrive', '- 09:00 Login round', '- 09:30 P1 The game']).find((p) => p.kind === 'bullets');
    if (b?.kind !== 'bullets') throw new Error('no bullets');
    expect(b.box.sizePt).toBeGreaterThan(DATA_BULLETS.sizePt);
    expect(b.box.sizePt).toBeLessThanOrEqual(DATA_BULLETS.maxPt);
  });

  it('spreads short bullets over the band: they and their gaps fill at least 70 % of its height', () => {
    const b = placed(['- 08:45 Arrive', '- 09:00 Login round', '- 09:30 P1 The game']).find((p) => p.kind === 'bullets');
    if (b?.kind !== 'bullets') throw new Error('no bullets');
    const groups = b.bullets.map((x) => ({ header: x.text, lines: [] }));
    const used = notesHeightPt(groups, b.box.w - b.indentPt, b.box.sizePt, b.spaceBeforePt);
    expect(used / b.box.h).toBeGreaterThanOrEqual(0.7);
    expect(b.spaceBeforePt).toBeLessThanOrEqual(b.box.sizePt * DATA_BULLETS.maxGapEm);
  });

  it('still shrinks five long bullets so they fit the band', () => {
    const long = 'a long bullet that carries a full German prompt with many words and still has to fit on the slide';
    const b = placed(Array.from({ length: 5 }, () => `- ${long}`)).find((p) => p.kind === 'bullets');
    if (b?.kind !== 'bullets') throw new Error('no bullets');
    expect(b.box.sizePt).toBeLessThan(DATA_BULLETS.maxPt);
    expect(b.box.sizePt).toBeGreaterThanOrEqual(DATA_BULLETS.minPt);
  });

  it('grows a lone table above its 32pt default to fill the band', () => {
    const t = placed(['| Colour | What it is |', '| --- | --- |', '| Violet | A new concept |', '| Orange | Franz explains |'])
      .find((p) => p.kind === 'table');
    if (t?.kind !== 'table') throw new Error('no table');
    expect(t.sizePt).toBeGreaterThan(DATA_TABLE.sizePt);
    expect(t.sizePt).toBeLessThanOrEqual(DATA_TABLE.maxPt);
  });
});
