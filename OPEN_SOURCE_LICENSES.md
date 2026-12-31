# Open-Source License Audit

Every third-party package used by ToolsLibrary at runtime or build time has been verified to permit free commercial use under permissive open-source licenses. No AGPL, GPL-only, SSPL, proprietary, or API-key-gated dependencies are included.

## Runtime Libraries

| Package | License | Commercial Use | API Key Required | Role in ToolsLibrary |
| --- | --- | --- | --- | --- |
| `react` | MIT | Yes | No | UI rendering |
| `react-dom` | MIT | Yes | No | Browser DOM mounting |
| `lucide-react` | ISC | Yes | No | Functional UI icons |
| `pdf-lib` | MIT | Yes | No | PDF merge, split, extract, rotate, delete, reorder, page numbers, watermarks, images-to-PDF, metadata inspection |
| `pdfjs-dist` | Apache-2.0 | Yes | No | Mozilla PDF.js canvas rendering, thumbnails, PDF-to-Images, local text extraction (worker self-bundled via Vite `?url`) |
| `qrcode` | MIT | Yes | No | Local Canvas PNG & SVG QR code generation |
| `jszip` | MIT *(dual MIT/GPLv3; ToolsLibrary elects MIT)* | Yes | No | Client-side ZIP archives for batch PDF splits, image exports, and favicon packs |
| `diff` | BSD-3-Clause | Yes | No | Line and word comparison in Text Diff Checker |
| `docx` | MIT | Yes | No | Client-side Microsoft Word `.docx` generation |
| `mammoth` | BSD-2-Clause | Yes | No | Client-side `.docx` reading and HTML/text extraction (sanitized via DOMParser allowlist) |
| `pptxgenjs` | MIT | Yes | No | Client-side Microsoft PowerPoint `.pptx` presentation creation |
| `jsbarcode` | MIT | Yes | No | 1D barcode SVG/PNG generation (CODE128, EAN-13, UPC, CODE39, ITF-14) |
| `jsqr` | Apache-2.0 | Yes | No | Client-side QR code decoding from image pixels |
| `js-yaml` | MIT | Yes | No | JSON ↔ YAML conversion locally in the browser |
| `marked` | MIT | Yes | No | Markdown-to-HTML compilation (sanitized via DOMParser allowlist) |
| `turndown` | MIT | Yes | No | HTML-to-Markdown conversion |
| `tesseract.js` | Apache-2.0 | Yes | No | Local Web Worker OCR (fetches open-source `.traineddata` packs only on user click) |
| `gifenc` | MIT | Yes | No | Client-side animated GIF encoding for Video to GIF |
| `@fontsource/manrope` | SIL OFL-1.1 | Yes | No | Self-hosted Manrope display font |
| `@fontsource/dm-sans` | SIL OFL-1.1 | Yes | No | Self-hosted DM Sans body font |
| `@fontsource/instrument-serif` | SIL OFL-1.1 | Yes | No | Self-hosted Instrument Serif editorial display accent |
| `@fontsource/jetbrains-mono` | SIL OFL-1.1 | Yes | No | Self-hosted JetBrains Mono code & tabular figures font |

## Build & Tooling Dependencies (Dev / Bundling Only)

| Package | License | Commercial Use | Notes |
| --- | --- | --- | --- |
| `vite` | MIT | Yes | Static asset bundler |
| `@vitejs/plugin-react` | MIT | Yes | React JSX transform |
| `tailwindcss` / `@tailwindcss/vite` | MIT | Yes | Utility CSS compiler |
| `typescript` | Apache-2.0 | Yes | Type checking |
| `esbuild` | MIT | Yes | Bundling / minification |
| `autoprefixer` | MIT | Yes | CSS vendor prefixes |
| `@types/*` | MIT | Yes | TypeScript definitions |

## Zero-Dependency Native Implementations

- **Pure TypeScript formatters/validators** (`src/lib/formatters.ts`) for JSON, XML, HTML, CSS, and JavaScript.
- **Pure TypeScript JPEG EXIF & image metadata parser** (`src/lib/exif.ts`).
- **Pure TypeScript multi-size `.ico` binary encoder** (`src/lib/ico.ts`).
- **Native browser APIs:** HTML5 Canvas, Web Crypto API (`crypto.subtle.digest`, `crypto.randomUUID`, `crypto.getRandomValues`), FileReader, Blob URLs, Web Workers, `localStorage`, and `IndexedDB`.

## Excluded Technologies

- **Intentionally excluded LGPL package:** `lamejs` (LGPL-3.0) was **not** installed. Audio tools export lossless 16-bit PCM WAV via pure TypeScript (`src/lib/mediaAudioUtils.ts`) or native `MediaRecorder` formats instead.
- **Note on build-time transitive dependency:** `lightningcss` (used internally by Tailwind CSS v4 at build time only, never executed at runtime) is licensed under **MPL-2.0** (weak file-level copyleft, permits free commercial use when unmodified).
- **Zero paid API guarantee:** Verified across all `src/` files and `index.html`—zero paid AI SDKs, zero external API keys, zero analytics, and zero cloud file uploads exist anywhere in the runtime app. (Note: `tesseract.js` downloads open-source `.traineddata` language packs on demand when the user clicks "Run OCR".)
- **Starter template note:** `@google/genai` (Apache-2.0), `express` (MIT), `dotenv` (BSD-2-Clause), and `@types/express` (MIT) remain listed in `package.json` from the base starter template, but ToolsLibrary imports and invokes **zero** code from them. You may remove them if deploying externally outside this starter container.


## 10-Category Expansion Audit (December 2026)

All 161 new tools added across `seo-geo`, `performance`, `accessibility`, `data-analytics`, `email-marketing`, `ecommerce`, `privacy-compliance`, `content-publishing`, `three-d-technical`, and `templates` require **zero new npm packages**. They reuse existing permissive dependencies (`marked` MIT, `docx` MIT dynamically imported) and native browser APIs (`DOMParser`, `Web Crypto`, `SVG`, `localStorage`, `ArrayBuffer`/`DataView` for binary/ASCII `.stl`).
