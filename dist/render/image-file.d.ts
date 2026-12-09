import type { ImageAssets } from './assets.js';
import type { Rect } from './geometry.js';
import { type ImageSize } from './image-size.js';
/** PNG intrinsic size from the IHDR chunk; undefined for anything else. */
export declare const pngSize: (path: string) => ImageSize | undefined;
export declare const jpegSize: (path: string) => ImageSize | undefined;
/** Intrinsic pixel size of a PNG, JPEG or SVG file; undefined for anything else. */
export declare const imageSize: (path: string) => ImageSize | undefined;
/** Scale the image down into the frame, preserving aspect ratio, centred. */
export declare const fitted: (path: string, frame: Rect) => Rect;
/** Pictures are files on this machine (the command line and the pptx / key renderers). */
export declare const fileAssets: ImageAssets;
