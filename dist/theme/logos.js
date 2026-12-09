import logosJson from '../../assets/logos/logos.json' with { type: 'json' };
export const LOGOS = logosJson;
export const LOGO_IDS = LOGOS.map((logo) => logo.id);
/** The registry entry for `id` (case-insensitive), undefined when `id` is not built in. */
export const builtInLogo = (id) => LOGOS.find((logo) => logo.id === id.toLowerCase());
/* A built-in logo is named by this ref in the deck model; it is not a file path. The Node
   renderers resolve it to the file under assets/logos (theme/logo-files.ts); the library entry
   takes the picture from the images the caller hands in. */
const BUILT_IN_PREFIX = 'whitedeck:logo/';
export const builtInLogoRef = (entry) => `${BUILT_IN_PREFIX}${entry.id}`;
/** The registry entry a built-in ref names; undefined for any other image ref. */
export const builtInLogoOfRef = (ref) => ref.startsWith(BUILT_IN_PREFIX) ? LOGOS.find((logo) => logo.id === ref.slice(BUILT_IN_PREFIX.length)) : undefined;
