import type { ImageSize } from './image-size.js';
export type ImageSizer = (ref: string) => ImageSize | undefined;
export interface ImageAssets {
    /** Intrinsic pixel size of the picture behind `ref`; undefined when it cannot be read. */
    readonly sizeOf: ImageSizer;
    /** The URL the emitted markdown carries for `ref`; throws when the picture does not exist. */
    readonly src: (ref: string) => string;
}
