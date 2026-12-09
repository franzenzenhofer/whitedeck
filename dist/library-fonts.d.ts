export type FontFormat = 'woff2' | 'woff' | 'truetype' | 'opentype';
export interface FontFace {
    readonly family: string;
    readonly data: Uint8Array;
    readonly format: FontFormat;
    readonly weight?: number | string;
    readonly style?: 'normal' | 'italic';
}
export declare const fontFaceCss: (fonts: readonly FontFace[]) => string;
