/* Intrinsic image sizes from bytes or text alone: no file system, so the same code runs in
   Node, in a Worker and in a browser. PNG (IHDR), JPEG (first SOF marker) and SVG
   (width/height, else viewBox). */

export interface ImageSize {
  readonly w: number;
  readonly h: number;
}

const PNG_SIGNATURE = 0x89504e47;
const PNG_HEADER_BYTES = 24;
const JPEG_SIGNATURE = 0xffd8;

const view = (bytes: Uint8Array): DataView => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** PNG intrinsic size from the IHDR chunk; undefined for anything else. */
export const pngSizeOf = (bytes: Uint8Array): ImageSize | undefined => {
  if (bytes.length < PNG_HEADER_BYTES) return undefined;
  const v = view(bytes);
  if (v.getUint32(0) !== PNG_SIGNATURE) return undefined;
  return { w: v.getUint32(16), h: v.getUint32(20) };
};

/* JPEG: walk the marker segments to the first SOF (C0..CF except C4/C8/CC),
   which carries height then width. */
const isSof = (marker: number): boolean =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

export const jpegSizeOf = (bytes: Uint8Array): ImageSize | undefined => {
  if (bytes.length < 4) return undefined;
  const v = view(bytes);
  if (v.getUint16(0) !== JPEG_SIGNATURE) return undefined;
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return undefined;
    const marker = bytes[offset + 1] ?? 0;
    if (isSof(marker)) return { h: v.getUint16(offset + 5), w: v.getUint16(offset + 7) };
    offset += 2 + v.getUint16(offset + 2);
  }
  return undefined;
};

const SVG_ROOT = /<svg\b([^>]*)>/i;
const NUMBER_PX = /^\s*(\d+(?:\.\d+)?|\.\d+)(?:px)?\s*$/;

const attribute = (attributes: string, name: string): string | undefined =>
  new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(attributes)?.slice(2).find((v) => v !== undefined);

const lengthOf = (value: string | undefined): number | undefined => {
  if (value === undefined) return undefined;
  const match = NUMBER_PX.exec(value);
  return match === null ? undefined : Number(match[1]);
};

const viewBoxOf = (value: string | undefined): ImageSize | undefined => {
  if (value === undefined) return undefined;
  const parts = value.trim().split(/[\s,]+/).map(Number);
  const [, , w, h] = parts;
  if (parts.length !== 4 || w === undefined || h === undefined || !(w > 0) || !(h > 0)) return undefined;
  return { w, h };
};

/** SVG intrinsic size: width and height (px or unitless) of the root element, else its viewBox. */
export const sizeOfSvg = (svg: string): ImageSize | undefined => {
  const root = SVG_ROOT.exec(svg.replace(/<!--[\s\S]*?-->/g, ''));
  if (root === null) return undefined;
  const attributes = root[1] ?? '';
  const w = lengthOf(attribute(attributes, 'width'));
  const h = lengthOf(attribute(attributes, 'height'));
  const box = viewBoxOf(attribute(attributes, 'viewBox'));
  if (w !== undefined && h !== undefined && w > 0 && h > 0) return { w, h };
  if (box === undefined) return undefined;
  if (w !== undefined && w > 0) return { w, h: (w * box.h) / box.w };
  if (h !== undefined && h > 0) return { w: (h * box.w) / box.h, h };
  return box;
};

const DECODER = new TextDecoder();
const SVG_SNIFF_BYTES = 4096;

/** PNG, JPEG or SVG (sniffed from the first bytes) size; undefined for anything else. */
export const sizeOfBytes = (bytes: Uint8Array): ImageSize | undefined => {
  const raster = pngSizeOf(bytes) ?? jpegSizeOf(bytes);
  if (raster !== undefined) return raster;
  const head = DECODER.decode(bytes.subarray(0, SVG_SNIFF_BYTES));
  return /<svg\b/i.test(head) ? sizeOfSvg(DECODER.decode(bytes)) : undefined;
};

const BASE64_CHUNK = 0x8000;

export const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK));
  return btoa(binary);
};

export const fromBase64 = (base64: string): Uint8Array => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

export const dataUriOf = (bytes: Uint8Array, mime: string): string => `data:${mime};base64,${toBase64(bytes)}`;

const DATA_URI = /^data:([^,;]*)((?:;[^,;]*)*),([\s\S]*)$/i;

/** The bytes of a data URI (base64 or percent-encoded); undefined when it is not one. */
export const bytesOfDataUri = (uri: string): Uint8Array | undefined => {
  const match = DATA_URI.exec(uri);
  if (match === null) return undefined;
  const payload = match[3] ?? '';
  return /;base64/i.test(match[2] ?? '') ? fromBase64(payload) : new TextEncoder().encode(decodeURIComponent(payload));
};

export const sizeOfDataUri = (uri: string): ImageSize | undefined => {
  const bytes = bytesOfDataUri(uri);
  return bytes === undefined ? undefined : sizeOfBytes(bytes);
};
