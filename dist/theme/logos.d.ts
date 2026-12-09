export type LogoKind = 'wordmark' | 'icon';
export interface LogoEntry {
    readonly id: string;
    readonly file: string;
    readonly label: string;
    readonly kind: LogoKind;
    readonly aspect: number;
}
export declare const LOGOS: readonly LogoEntry[];
export declare const LOGO_IDS: readonly string[];
/** The registry entry for `id` (case-insensitive), undefined when `id` is not built in. */
export declare const builtInLogo: (id: string) => LogoEntry | undefined;
export declare const builtInLogoRef: (entry: LogoEntry) => string;
/** The registry entry a built-in ref names; undefined for any other image ref. */
export declare const builtInLogoOfRef: (ref: string) => LogoEntry | undefined;
