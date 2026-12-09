import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dataUriOf, sizeOfBytes, sizeOfDataUri, sizeOfSvg } from './image-size.js';

const SVG_FULL = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720"><rect width="1280" height="720" fill="#fff"/></svg>';
const SVG_VIEWBOX_ONLY = '<?xml version="1.0"?>\n<!-- chart -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2416 925"><rect width="10" height="10"/></svg>';

describe('sizeOfSvg: the intrinsic size of an SVG', () => {
  it('reads width and height', () => {
    expect(sizeOfSvg(SVG_FULL)).toEqual({ w: 1280, h: 720 });
  });
  it('reads the viewBox when width and height are absent', () => {
    expect(sizeOfSvg(SVG_VIEWBOX_ONLY)).toEqual({ w: 2416, h: 925 });
  });
  it('accepts px units and decimals', () => {
    expect(sizeOfSvg('<svg width="640.5px" height="360px"></svg>')).toEqual({ w: 640.5, h: 360 });
  });
  it('derives the missing side from the viewBox aspect', () => {
    expect(sizeOfSvg('<svg width="800" viewBox="0 0 400 100"></svg>')).toEqual({ w: 800, h: 200 });
  });
  it('ignores width/height attributes of inner elements', () => {
    expect(sizeOfSvg('<svg viewBox="0 0 30 20"><rect width="999" height="999"/></svg>')).toEqual({ w: 30, h: 20 });
  });
  it('is undefined for percent sizes without a viewBox, and for non-SVG text', () => {
    expect(sizeOfSvg('<svg width="100%" height="100%"></svg>')).toBeUndefined();
    expect(sizeOfSvg('<html></html>')).toBeUndefined();
  });
});

describe('sizeOfBytes: PNG and JPEG from the bytes alone', () => {
  it('reads a PNG', () => {
    expect(sizeOfBytes(readFileSync('examples/scope/psi.png'))).toEqual({ w: 764, h: 761 });
  });
  it('reads a JPEG', () => {
    expect(sizeOfBytes(readFileSync('examples/scope/psi.jpg'))).toEqual({ w: 764, h: 761 });
  });
  it('is undefined for anything else', () => {
    expect(sizeOfBytes(new TextEncoder().encode('hello world, not an image at all'))).toBeUndefined();
  });
});

describe('data URIs', () => {
  it('round-trips PNG bytes and reports the size', () => {
    const uri = dataUriOf(readFileSync('examples/scope/psi.png'), 'image/png');
    expect(uri.startsWith('data:image/png;base64,')).toBe(true);
    expect(sizeOfDataUri(uri)).toEqual({ w: 764, h: 761 });
  });
  it('sizes a base64 SVG and a percent-encoded SVG', () => {
    const base64 = dataUriOf(new TextEncoder().encode(SVG_FULL), 'image/svg+xml');
    expect(sizeOfDataUri(base64)).toEqual({ w: 1280, h: 720 });
    expect(sizeOfDataUri(`data:image/svg+xml,${encodeURIComponent(SVG_VIEWBOX_ONLY)}`)).toEqual({ w: 2416, h: 925 });
  });
  it('is undefined for something that is not a data URI', () => {
    expect(sizeOfDataUri('https://example.com/a.png')).toBeUndefined();
  });
});
