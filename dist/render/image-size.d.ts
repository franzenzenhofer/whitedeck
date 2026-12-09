export interface ImageSize {
    readonly w: number;
    readonly h: number;
}
/** PNG intrinsic size from the IHDR chunk; undefined for anything else. */
export declare const pngSizeOf: (bytes: Uint8Array) => ImageSize | undefined;
export declare const jpegSizeOf: (bytes: Uint8Array) => ImageSize | undefined;
/** SVG intrinsic size: width and height (px or unitless) of the root element, else its viewBox. */
export declare const sizeOfSvg: (svg: string) => ImageSize | undefined;
/** PNG, JPEG or SVG (sniffed from the first bytes) size; undefined for anything else. */
export declare const sizeOfBytes: (bytes: Uint8Array) => ImageSize | undefined;
export declare const toBase64: (bytes: Uint8Array) => string;
export declare const fromBase64: (base64: string) => Uint8Array;
export declare const dataUriOf: (bytes: Uint8Array, mime: string) => string;
/** The bytes of a data URI (base64 or percent-encoded); undefined when it is not one. */
export declare const bytesOfDataUri: (uri: string) => Uint8Array | undefined;
export declare const sizeOfDataUri: (uri: string) => ImageSize | undefined;
