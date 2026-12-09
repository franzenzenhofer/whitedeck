# whitedeck

[![CI](https://github.com/franzenzenhofer/whitedeck/actions/workflows/ci.yml/badge.svg)](https://github.com/franzenzenhofer/whitedeck/actions/workflows/ci.yml)
![macOS | Linux | Windows](https://img.shields.io/badge/runs_on-macOS_%7C_Linux_%7C_Windows-1d1d1f)
![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-1d1d1f)
[![License: MIT](https://img.shields.io/badge/license-MIT-1d1d1f)](LICENSE)

**The content is the design.** whitedeck turns markdown into slides in Apple Keynote's plain
White theme: HTML, PDF, editable PPTX and native `.key`, with Apple's own layout geometry.
Built for Claude Code and other AI agents, so their decks stop looking like AI decks.

![Eight slides rendered by whitedeck](docs/images/contact-sheet.png)

```bash
npm install -g --allow-remote=all https://github.com/franzenzenhofer/whitedeck/archive/refs/heads/main.tar.gz
whitedeck init my-deck.md
whitedeck build my-deck.md -f all
```

## Why

Ask an AI agent for slides and it decorates: gradients, glow, emoji for icons, a card around
every bullet, a headline that names a topic instead of making a point. It looks busy and says
little.

whitedeck takes all of that off the table. White canvas, one typeface, one claim per headline,
the evidence on the slide and its source underneath. There is nothing to fiddle with, so the only
thing left to improve is the argument. Pretty slides are a sign of the wrong priorities.

![The same content as a typical over-designed AI slide and as a whitedeck slide](docs/images/ai-vs-whitedeck.png)

Same four facts on both slides. One wants to be admired, the other gets read.

Under the plain look sits **provably exact geometry**: every placeholder position, size, font and
point size is extracted from Apple's own Keynote export into one source of truth
(`src/theme/white.json`) and asserted by integration tests in every output format.

## Gallery

Every image below is a page of [`docs/showcase/showcase.md`](docs/showcase/showcase.md), rendered by
`whitedeck build showcase.md -f pdf`.

| | |
|---|---|
| ![title](docs/images/slide-1.png) `title` | ![title-bullets](docs/images/slide-2.png) `title-bullets` |
| ![compare](docs/images/slide-3.png) `compare` | ![photo-horizontal](docs/images/slide-4.png) `photo-horizontal` |
| ![title-center](docs/images/slide-5.png) `title-center` | ![title-bullets-photo](docs/images/slide-6.png) `title-bullets-photo` |
| ![bullets](docs/images/slide-7.png) `bullets` | ![quote](docs/images/slide-8.png) `quote` |

## Output formats

| Format | Engine | Notes |
|--------|--------|-------|
| `html` | [Marp CLI](https://github.com/marp-team/marp-cli) + generated Keynote-exact CSS theme | one HTML file (pictures as files next to it, or inlined by the library entry) |
| `pdf`  | same render, printed via headless Chrome | one 16:9 page per slide |
| `pptx` | [PptxGenJS](https://github.com/gitbrent/PptxGenJS), native OOXML | fully **editable**, exact EMU geometry |
| `key`  | the pptx, imported and saved by the real Keynote.app, then reopened and checked | the verified pptx: clickable links, no theme dummy copy; the build throws on either (macOS only) |

## Install and platforms

whitedeck runs on macOS, Linux and Windows with Node.js 20 or newer. No Keynote and no
PowerPoint needed for anything but `.key`.

```bash
npm install -g --allow-remote=all https://github.com/franzenzenhofer/whitedeck/archive/refs/heads/main.tar.gz
whitedeck init my-deck.md
whitedeck build my-deck.md -f all
```

The commands are the same in Terminal, bash, PowerShell and cmd.

`--allow-remote=all` is needed from npm 12 on, which refuses remote tarball installs by default (`EALLOWREMOTE`); older npm versions ignore the flag with a warning.

| format | needs | macOS | Linux | Windows |
|--------|-------|-------|-------|---------|
| `pptx` | nothing - PptxGenJS writes the file, no PowerPoint | yes | yes | yes |
| `html` | nothing - Marp renders it without a browser | yes | yes | yes |
| `pdf`  | a Chromium-family browser: Chrome, Chromium or Edge | yes | yes | yes, Edge ships with Windows |
| `key`  | Keynote.app (found by bundle id `com.apple.Keynote`) | yes | no | no |

**`-f all` builds every format this machine can build**: html + pdf + pptx (+ key on a Mac with
Keynote). Every format it leaves out gets one line on stderr, and the exit code stays 0:

```
skipped key: Keynote is macOS-only (this machine runs Linux). Fix: use -f pptx, which opens in PowerPoint, Keynote, LibreOffice Impress and Google Slides
```

**A format you name explicitly must be buildable**: `-f key` on Linux, or `-f pdf` without a
browser, stops before anything is written, exit 1, one line with the reason and the fix.

**Which browser prints the PDF**: `CHROME_PATH` if set (a wrong path is an error, not a
fallback), else the first one found among installed Chrome, Chromium and Edge (Windows: the
Program Files and LocalAppData install folders; Linux: `google-chrome`, `chromium`,
`microsoft-edge` on `PATH`, `/opt`, `/snap`; macOS: `/Applications` and `~/Applications`), else a
browser downloaded by `npx playwright install chromium` or `npx @puppeteer/browsers install chrome`.
No browser at all: install Chrome or Edge, or run `npx playwright install chromium`.

CI builds the examples with `-f all` on ubuntu, windows and macos runners on every push.

## Writing decks

Slides are separated by `---`. A comment picks one of the 12 Keynote White layouts;
without it, whitedeck infers a sensible one.

```markdown
---
title: My Deck
author: Me
---

<!-- _class: title -->
# Big Title
## Subtitle

---

<!-- _class: title-bullets -->
# Agenda
- First point
- Second point
  - Nested detail

---

<!-- _class: quote -->
> "Simplicity is the ultimate sophistication."
> -- Leonardo da Vinci

---

<!-- _class: photo-horizontal -->
# The ocean
## A caption
![](ocean.png)

Source: [GSC Performance](https://search.google.com/search-console)

---

<!-- _class: compare -->
# New template loads 3x faster than old
- **Before**
- LCP 4.1s
- **After**
- LCP 1.3s
```

Links `[text](url)` render blue and underlined in every format (real hyperlinks in PPTX).
A final `Source: [Name](url)` line becomes a small source note at the bottom of the slide.
Titles that would overflow their box auto-shrink, exactly like Keynote.
Fenced code blocks (```` ``` ```` or `~~~`) and `###` headings fail `validate` and `build`
with their slide and line: Keynote White has no style for them. Tables are native tables on the
`data` layout (below) and an error everywhere else. HTML comments are hidden, and deck
syntax shown in inline `code` (a directive, an image) stays text on the slide.

List all layouts: `whitedeck layouts`

```
title            title-center     title-top        title-bullets
bullets          title-bullets-photo               photo
photo-horizontal photo-vertical   photo-3-up       quote            blank
compare          (virtual: side-by-side bullet columns on Keynote geometry)
title-left       section-left     title-bullets-left   (left-aligned at a 54pt margin)
scope-shot       scope-compare    scope-shot-notes     (annotated screenshot slides)
data             (headline, tag pills, source logos, context, conclusion, chart/table, source)
```

Annotated screenshot slides carry a `Scope:` header line, a `Tool:` logo, bordered
screenshots (`![border=red label="JS on"](shot.png)`), a notes column and a `Caption:` link;
`logo: x.png` in the front matter paints a logo on every slide; `**bold**` and `[x]{#1db100}`
colour runs survive into PPTX and Keynote. See `examples/scope-demo.md` and the skill.

### Data slides: every text editable in Keynote

A chart slide whose headline, tags and conclusion are baked into the chart PNG cannot be edited.
The `data` layout paints them as native objects instead - text boxes, rounded shapes with text,
a native table - at fixed positions in every format; only the chart and the logos are pictures:

```markdown
# Search Console: example.com clicks per day
Tags: 16 weeks | YoY
Logos: gsc | search
Context: weeks 1-16 of 2026, all queries, web search, Germany
Conclusion: Clicks fell from 8,600 to 6,300 a day (-27 %) in week 8 and stayed there
Notes: presenter notes for this slide

![](data/clicks.png)

| week | clicks per day |
| --- | ---: |
| 7 | 8,400 |
| 9 | 6,500 |

Source: [Search Console, Performance report](https://search.google.com/search-console)
```

Built-in logos: `ga4` `gsc` `search` `discover` `news` `ai-overviews` `ai-mode` `ads` `psi`
(provenance and licences in `assets/logos/SOURCE.md`), or any image path with an optional
`"Label"`. Signed change cells in tables colour themselves (red down, green up, grey below 1 %).
`Notes:` works on every layout. The context line is 36pt dark grey (#333) and never shrinks: one or
two lines (a second line moves conclusion and evidence down), three lines fail the build. Tables never go below 24pt; a
long text cell wraps inside its row (the row grows), number columns never wrap, rows and columns named IS are red and
SHOULD / change green, YES / NO / PASS / FAIL cells bold (red when negative / FAIL, green when positive / PASS). A
portrait screenshot with a table sits left at full height with the table right (35 % of the width). `whitedeck validate` warns on a finding verb or a %
in a data headline and fails a conclusion with a % but no absolute number. A question headline
("Did clicks fall more than normal swings, 2025?") is fine: finding verbs count only after its
last `?`. The conclusion may lead with the answer word, coloured: `**[YES]{#188038}**: ...`. Full example:
`examples/data-demo.md`.

## CLI

```bash
whitedeck build deck.md -f html,pdf,pptx -o out/   # render formats
whitedeck build - -f pptx < deck.md                # stdin
whitedeck build deck.md -o out/board-q3.pptx       # exact file, format from the extension
whitedeck build deck.md -f all --name board-q3     # explicit base name
whitedeck layouts --json                           # machine-readable layout list
whitedeck validate deck.md                         # JSON report, exit 1 on errors
whitedeck init [name]                              # scaffold an example deck
```

### Output file names

Outputs are named after the **deck**, not after the input file: the front-matter `title`
(or, without one, the first headline) becomes a slug.

```
---
title: Q3 Revenue Review
---
```

→ `q3-revenue-review.html`, `q3-revenue-review.pdf`, `q3-revenue-review.pptx`,
`q3-revenue-review.key` - whatever the markdown file or the stdin pipe was called.
Umlauts transliterate (`Über Größe` → `ueber-groesse`), slugs are capped at 60 characters
on a word boundary. Override with `--name <base>` or `-o <dir>/<file>.<format>`. A deck with
no title and no input file name (stdin) is an error, not a file called `deck`.

## Library: slides without a file system (since 1.1.0)

`whitedeck/render` runs the same generator as the command line (`parseDeck`, `toMarpMarkdown`,
`themeCss`) with no `node:fs`, `node:path` or `node:child_process`, so it bundles for a Cloudflare
Worker or a browser. [Marpit](https://marpit.marp.app/) (the engine inside marp-core and the Marp CLI)
renders the slides. Pictures are handed in, not read from disk.

```ts
import { renderDeckSlides, slidesDocument } from 'whitedeck/render';

const { html, css } = renderDeckSlides({
  markdown,                                   // the deck, same format the CLI reads
  images: {
    'chart.svg': { svg: chartSvgText },       // SVG: size from width/height, else the viewBox
    'shot.png': { bytes: pngBytes },          // PNG / JPEG: size from the bytes
    'logo-x': { dataUri, width: 640, height: 200 },
  },
  brand: { logo: { bytes: logoPng }, url: 'https://www.example.com/' }, // logo bottom-right on every slide, linked to the URL
  fonts: [{ family: 'Helvetica Neue', data: woff2Bytes, format: 'woff2', weight: 400 }], // @font-face with the data embedded
});
const page = slidesDocument({ html, css }); // one HTML page to print to PDF
```

- Result: `html` is `<div class="marpit">` with one `svg > foreignObject > section` per slide; `css` is the
  Marpit base plus the whitedeck theme (plus the `@font-face` rules). The look, colours, link colour and
  corner radius are unchanged; `fonts` only adds files.
- A picture named in the markdown (`![](chart.svg)`) must be in `images` under that name; one that is not
  is an error naming it. A `data:` or `https:` URL written in the markdown is used as it stands (a
  `data:` picture still needs a readable size). Built-in logos (`Logos: gsc`) are the refs
  `whitedeck:logo/<id>`: on Node, `builtInLogoImages()` returns them all; in a Worker pass only the ones used.
- SVG goes through the same placement code as PNG and JPEG; `![](data:image/svg+xml,...)` also works on the
  Keynote-geometry layouts (markdown-it refuses that link by default; this one kind is let through).
- `brand.url` is the link target of the logo (also `logo-url:` in the front matter); whitedeck has no footer
  slot, so the URL is not printed as text.
- The CLI and the library are checked against each other for every example deck
  (`src/library-equality.test.ts`): the slide HTML is identical after normalising heading ids, `lang` and
  self-closing slashes, with each picture compared by the SHA-256 of its bytes. Bundle (minified, platform
  `browser`, `src/library-bundle.test.ts`): 577.5 KB uncompressed, 183.0 KB gzip with Marpit; 148.4 KB, 48.7 KB gzip
  without it. The pptx and key renderers still read files and are Node-only.

## For AI agents

- **Claude skill**: `skills/whitedeck/SKILL.md` ships with the package - including the
  editorial persona (assertion headlines, max 5 bullets, one chart per slide, everything
  linked to its data source).
- **MCP server**: `whitedeck-mcp` (stdio) exposes `whitedeck_build`, `whitedeck_layouts`,
  `whitedeck_validate`. `whitedeck_build` follows the same format rules as the CLI and reports
  `built` and `skipped` (format, reason, fix):

```bash
claude mcp add whitedeck -- whitedeck-mcp
```

## Development

TDD red-to-green, 100% integration tested, zero mocks - tests drive the real Marp, real Chrome,
real Keynote.app and a real MCP stdio client:

```bash
npm install
npm run gates    # typecheck, lint, test, build
npm run smoke    # build every example with -f all on this OS
```

## License

MIT (c) 2026 Franz Enzenhofer

Not affiliated with or endorsed by Apple Inc. Keynote is a trademark of Apple Inc. whitedeck
contains no Apple assets - only independently measured layout geometry.
