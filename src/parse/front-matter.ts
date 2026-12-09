import { parse } from 'yaml';

/* Split a deck into its YAML front matter and the markdown after it, with the same rules
   gray-matter applies (checked against it in front-matter.test.ts): the block opens with `---`
   on the first line, closes at the next line that starts with `---`, an unclosed block runs to
   the end. gray-matter itself reads the file system and cannot be bundled for a Worker; the YAML
   parsing is the mature `yaml` package. */

const FENCE = '---';
const BOM = '﻿';

export interface FrontMatter {
  readonly data: Readonly<Record<string, unknown>>;
  readonly content: string;
}

const parseBlock = (block: string): Readonly<Record<string, unknown>> => {
  let parsed: unknown;
  try {
    parsed = parse(block);
  } catch (error) {
    throw new Error(`front matter is not valid YAML: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (parsed === null || parsed === undefined) return {};
  if (typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('front matter must be a YAML mapping (key: value lines)');
  return parsed as Record<string, unknown>;
};

export const splitFrontMatter = (source: string): FrontMatter => {
  const text = source.startsWith(BOM) ? source.slice(BOM.length) : source;
  if (!text.startsWith(FENCE) || text.charAt(FENCE.length) === '-') return { data: {}, content: text };
  const afterOpen = text.slice(FENCE.length);
  const close = afterOpen.indexOf(`\n${FENCE}`);
  const block = close === -1 ? afterOpen : afterOpen.slice(0, close);
  const rest = close === -1 ? '' : afterOpen.slice(close + 1 + FENCE.length);
  return { data: parseBlock(block), content: rest.startsWith('\n') ? rest.slice(1) : rest };
};
