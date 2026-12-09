import logosJson from '../../assets/logos/logos.json' with { type: 'json' };

/*
 * Built-in source logos for the `Logos:` line of a data slide. Files, licences and
 * provenance: assets/logos/SOURCE.md. A wordmark already shows the tool's name; an
 * icon gets its label painted next to it as native, editable text.
 */
export type LogoKind = 'wordmark' | 'icon';

export interface LogoEntry {
  readonly id: string;
  readonly file: string;
  readonly label: string;
  readonly kind: LogoKind;
  readonly aspect: number;
}

export const LOGOS: readonly LogoEntry[] = logosJson as LogoEntry[];

export const LOGO_IDS: readonly string[] = LOGOS.map((logo) => logo.id);

/** The registry entry for `id` (case-insensitive), undefined when `id` is not built in. */
export const builtInLogo = (id: string): LogoEntry | undefined => LOGOS.find((logo) => logo.id === id.toLowerCase());

/* A built-in logo is named by this ref in the deck model; it is not a file path. The Node
   renderers resolve it to the file under assets/logos (theme/logo-files.ts); the library entry
   takes the picture from the images the caller hands in. */
const BUILT_IN_PREFIX = 'whitedeck:logo/';

export const builtInLogoRef = (entry: LogoEntry): string => `${BUILT_IN_PREFIX}${entry.id}`;

/** The registry entry a built-in ref names; undefined for any other image ref. */
export const builtInLogoOfRef = (ref: string): LogoEntry | undefined =>
  ref.startsWith(BUILT_IN_PREFIX) ? LOGOS.find((logo) => logo.id === ref.slice(BUILT_IN_PREFIX.length)) : undefined;
