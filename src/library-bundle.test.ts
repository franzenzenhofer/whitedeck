import { builtinModules } from 'node:module';
import { createContext, runInContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { build, type Metafile } from 'esbuild';
import { describe, expect, it } from 'vitest';

/* A Worker has no file system: the library entry must bundle for the browser/worker platform
   with no Node built-in anywhere in the graph (our code and Marpit, yaml, ...). */
const BUILT_INS = new Set([...builtinModules, ...builtinModules.map((m) => `node:${m}`)]);

const bundle = async (external: readonly string[]): Promise<{ code: string; meta: Metafile }> => {
  const result = await build({
    entryPoints: ['src/library.ts'],
    bundle: true,
    platform: 'browser',
    conditions: ['worker', 'browser'],
    format: 'esm',
    target: 'es2022',
    minify: true,
    write: false,
    metafile: true,
    logLevel: 'silent',
    external: [...external],
  });
  return { code: result.outputFiles[0]?.text ?? '', meta: result.metafile };
};

const kb = (bytes: number): string => (bytes / 1000).toFixed(1);

const importedBuiltIns = (meta: Metafile): string[] =>
  Object.entries(meta.inputs).flatMap(([file, input]) =>
    input.imports.filter((i) => BUILT_INS.has(i.path) || i.external === true && BUILT_INS.has(i.path.replace(/^node:/, ''))).map((i) => `${file} imports ${i.path}`),
  );

describe('the library entry bundles for a Worker', () => {
  it('has no Node built-in in the bundle, and reports its size', async () => {
    const full = await bundle([]);
    expect(importedBuiltIns(full.meta)).toEqual([]);
    expect(full.code).not.toMatch(/\brequire\(["'](?:node:)?(?:fs|path|child_process|os|url|util)["']\)/);
    expect(full.code).not.toMatch(/from\s*["']node:/);
    const inputs = Object.keys(full.meta.inputs);
    expect(inputs.some((f) => f.includes('marpit'))).toBe(true);
    expect(inputs.some((f) => f.includes('marp-core') || f.includes('marp-cli'))).toBe(false);
    expect(inputs.some((f) => f.includes('gray-matter'))).toBe(false);

    const own = await bundle(['@marp-team/marpit']);
    expect(importedBuiltIns(own.meta)).toEqual([]);
    const row = (name: string, code: string): string =>
      `${name}: ${kb(Buffer.byteLength(code))} KB uncompressed, ${kb(gzipSync(code).length)} KB gzip`;
    process.stdout.write(`bundle (minified, platform browser)\n  ${row('with Marpit   ', full.code)}\n  ${row('without Marpit', own.code)}\n`);
    expect(Buffer.byteLength(full.code)).toBeGreaterThan(Buffer.byteLength(own.code));
  });

  it('runs in a bare JavaScript context: no require, no process, no Buffer, no file system', async () => {
    const result = await build({
      entryPoints: ['src/library.ts'],
      bundle: true,
      platform: 'browser',
      conditions: ['worker', 'browser'],
      format: 'iife',
      globalName: 'whitedeckLibrary',
      write: false,
      logLevel: 'silent',
    });
    /* Only what a Worker has: the standard built-ins plus the web-platform text and base64 functions. */
    const context = createContext({ TextEncoder, TextDecoder, atob, btoa, URL, console });
    runInContext(result.outputFiles[0]?.text ?? '', context);
    const slides = runInContext(
      `whitedeckLibrary.renderDeckSlides({ markdown: '# Title\\n\\n- one\\n- two\\n' })`,
      context,
    ) as { html: string; css: string };
    expect(slides.html).toContain('<section');
    expect(slides.css).toContain('@page');
    expect(runInContext('typeof require + typeof process + typeof Buffer', context)).toBe('undefinedundefinedundefined');
  });

  it('the Node-only entry points do pull in Node built-ins (the check can fail)', async () => {
    const result = await build({
      entryPoints: ['src/render/image-file.ts'],
      bundle: true,
      platform: 'browser',
      write: false,
      logLevel: 'silent',
    }).then(
      () => 'bundled',
      (error: Error) => error.message,
    );
    expect(result).toMatch(/node:fs|"fs"|node:path/);
  });
});
