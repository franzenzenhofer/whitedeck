import type { ImageAssets } from './render/assets.js';
/** What a caller may pass for one picture. */
export type ImageInput = string | {
    readonly svg: string;
} | {
    readonly bytes: Uint8Array;
    readonly mime?: string;
} | {
    readonly dataUri: string;
    readonly width: number;
    readonly height: number;
};
export declare const BRAND_LOGO_REF = "whitedeck:brand/logo";
/** Assets for the generator: pictures by name, plus data URIs and URLs written straight into the deck. */
export declare const assetsFromImages: (images: Readonly<Record<string, ImageInput>>) => ImageAssets;
