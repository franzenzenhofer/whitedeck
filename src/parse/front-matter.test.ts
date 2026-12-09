import { readFileSync, readdirSync } from 'node:fs';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { splitFrontMatter } from './front-matter.js';

/* gray-matter (devDependency) is the reference: it reads the file system and cannot be bundled
   for a Worker, so the deck parser uses splitFrontMatter. Same input, same answer. */
const CASES: readonly string[] = [
  '---\ntitle: A deck\nauthor: Me\n---\n# Slide\n',
  '# No front matter\n\n---\n\n# Second\n',
  '---\n---\n# Empty front matter\n',
  '---\ntitle: "Quoted: yes"\nlogo: a/b.png\nscope-title: one-line\n---\n\n# After a blank line\n',
  '----\nnot front matter\n',
  '---\ntitle: never closed\n# text\n',
  '﻿---\ntitle: with bom\n---\n# x\n',
  '---\ntitle: last line closes\n---',
  '',
];

describe('splitFrontMatter equals gray-matter', () => {
  it.each(CASES.map((c) => [JSON.stringify(c).slice(0, 50), c] as const))('%s', (_name, source) => {
    const expected = matter(source);
    const actual = splitFrontMatter(source);
    expect(actual.data).toEqual(expected.data);
    expect(actual.content).toBe(expected.content);
  });

  it('every shipped example', () => {
    const files = ['examples/demo.md', 'examples/scope-demo.md', 'examples/data-demo.md'];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const expected = matter(source);
      const actual = splitFrontMatter(source);
      expect(actual.data, file).toEqual(expected.data);
      expect(actual.content, file).toBe(expected.content);
    }
    expect(readdirSync('examples').length).toBeGreaterThan(0);
  });

  it('a malformed block is a loud error', () => {
    expect(() => splitFrontMatter('---\ntitle: [unclosed\n---\n# x')).toThrow(/front matter/i);
  });
});
