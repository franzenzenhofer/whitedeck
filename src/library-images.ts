import type { ImageAssets } from './render/assets.js';
import { dataUriOf, sizeOfBytes, sizeOfDataUri, sizeOfSvg, type ImageSize } from './render/image-size.js';
import { isInlineImageRef } from './render/marp-md.js';

/* The pictures of a deck, handed in by the caller instead of read from disk. */

/** What a caller may pass for one picture. */
export type ImageInput =
  | string
  | { readonly svg: string }
  | { readonly bytes: Uint8Array; readonly mime?: string }
  | { readonly dataUri: string; readonly width: number; readonly height: number };

interface ResolvedImage {
  readonly uri: string;
  readonly size: ImageSize;
}

const SVG_MIME = 'image/svg+xml';
const PNG_MIME = 'image/png';
const JPEG_MIME = 'image/jpeg';

const mimeOfBytes = (bytes: Uint8Array): string => {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return PNG_MIME;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return JPEG_MIME;
  return SVG_MIME;
};

const sized = (name: string, uri: string, size: ImageSize | undefined): ResolvedImage => {
  if (size === undefined || !(size.w > 0) || !(size.h > 0)) {
    throw new Error(`image "${name}": cannot read a size (PNG, JPEG, or SVG with width and height or a viewBox)`);
  }
  return { uri, size };
};

const resolveOne = (name: string, input: ImageInput): ResolvedImage => {
  if (typeof input === 'string') return sized(name, input, sizeOfDataUri(input));
  if ('svg' in input) return sized(name, dataUriOf(new TextEncoder().encode(input.svg), SVG_MIME), sizeOfSvg(input.svg));
  if ('bytes' in input) {
    return sized(name, dataUriOf(input.bytes, input.mime ?? mimeOfBytes(input.bytes)), sizeOfBytes(input.bytes));
  }
  return sized(name, input.dataUri, { w: input.width, h: input.height });
};

export const BRAND_LOGO_REF = 'whitedeck:brand/logo';

/** Assets for the generator: pictures by name, plus data URIs and URLs written straight into the deck. */
export const assetsFromImages = (images: Readonly<Record<string, ImageInput>>): ImageAssets => {
  const resolved = new Map(Object.entries(images).map(([name, input]) => [name, resolveOne(name, input)]));
  const notSupplied = (ref: string): Error => new Error(`image "${ref}" was not supplied: pass it in images["${ref}"]`);
  return {
    sizeOf: (ref) => {
      const known = resolved.get(ref);
      if (known !== undefined) return known.size;
      if (!isInlineImageRef(ref)) throw notSupplied(ref);
      return sizeOfDataUri(ref);
    },
    src: (ref) => {
      const known = resolved.get(ref);
      if (known !== undefined) return known.uri;
      if (isInlineImageRef(ref)) return ref;
      throw notSupplied(ref);
    },
  };
};
