import type { ImageSize } from './image-size.js';

/* Where a deck's pictures come from. The placement code only ever asks for a picture's size;
   the Marp emitter only ever asks for the URL to print into the markdown. Both questions go
   through this one interface, so the same generator runs on files (the CLI) and on data
   handed in by the caller (the library entry, a Worker). */
export type ImageSizer = (ref: string) => ImageSize | undefined;

export interface ImageAssets {
  /** Intrinsic pixel size of the picture behind `ref`; undefined when it cannot be read. */
  readonly sizeOf: ImageSizer;
  /** The URL the emitted markdown carries for `ref`; throws when the picture does not exist. */
  readonly src: (ref: string) => string;
}
