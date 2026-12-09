import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import type { ImageAssets } from './assets.js';
import type { Rect } from './geometry.js';
import { jpegSizeOf, pngSizeOf, sizeOfBytes, type ImageSize } from './image-size.js';
import { imageUrlPath, isInlineImageRef } from './marp-md.js';

/* The Node side of picture handling: pictures are files. Everything that needs the file
   system lives here, so the generator itself (placement, markdown emitter) stays free of it. */

const bytesOf = (path: string): Buffer | undefined => {
  try {
    return readFileSync(path);
  } catch {
    return undefined;
  }
};

/** PNG intrinsic size from the IHDR chunk; undefined for anything else. */
export const pngSize = (path: string): ImageSize | undefined => {
  const bytes = bytesOf(path);
  return bytes === undefined ? undefined : pngSizeOf(bytes);
};

export const jpegSize = (path: string): ImageSize | undefined => {
  const bytes = bytesOf(path);
  return bytes === undefined ? undefined : jpegSizeOf(bytes);
};

/** Intrinsic pixel size of a PNG, JPEG or SVG file; undefined for anything else. */
export const imageSize = (path: string): ImageSize | undefined => {
  const bytes = bytesOf(path);
  return bytes === undefined ? undefined : sizeOfBytes(bytes);
};

/** Scale the image down into the frame, preserving aspect ratio, centred. */
export const fitted = (path: string, frame: Rect): Rect => {
  const size = imageSize(path);
  if (size === undefined || size.w === 0 || size.h === 0) return frame;
  const scale = Math.min(frame.w / size.w, frame.h / size.h);
  const w = size.w * scale;
  const h = size.h * scale;
  return { x: frame.x + (frame.w - w) / 2, y: frame.y + (frame.h - h) / 2, w, h };
};

/* Marp copies the markdown into a temp dir, so relative image paths are resolved against
   the build cwd (the deck's directory). A missing image file fails the build loudly instead
   of shipping a blank slide. */
const fileSrc = (ref: string): string => {
  if (isInlineImageRef(ref)) return ref;
  const abs = resolve(ref);
  if (!existsSync(abs)) throw new Error(`image not found: ${ref} (resolved to ${abs})`);
  return imageUrlPath(abs, sep);
};

/** Pictures are files on this machine (the command line and the pptx / key renderers). */
export const fileAssets: ImageAssets = { sizeOf: imageSize, src: fileSrc };
