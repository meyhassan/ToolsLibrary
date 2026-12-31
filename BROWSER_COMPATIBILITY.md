# ToolsLibrary — Browser & Device Compatibility Matrix

*Last updated: December 2026*

ToolsLibrary is engineered with a mobile-first responsive architecture (`320 px` minimum width up to `1920 px+` desktop displays), progressive enhancement, explicit browser feature detection, and graceful fallbacks.

> **Honest testing status:** Automated headless browser binaries (Chromium, Firefox, WebKit / Playwright) and physical Android/iOS hardware are **not** available in this build container. Build targets, TypeScript type checks, compatibility fallbacks, safe-area rules, and touch-target styles have been implemented and verified at compile time. Complete the manual real-device and Playwright checks below before declaring production universal compatibility.

## 1. Configured Build & Browser Baseline

Configured explicitly in `vite.config.ts` (`build.target` and `build.cssTarget`):

| Browser / Platform | Minimum Target Baseline | Notes |
| --- | --- | --- |
| Google Chrome (Desktop & Android) | 87+ | Full support for Canvas, Web Crypto, Workers, WebP encoding, Blob downloads |
| Microsoft Edge (Desktop) | 88+ | Chromium engine parity with Chrome |
| Mozilla Firefox (Desktop & Android) | 78+ | Full support; `overflow-x: clip` backed by `overflow-x: hidden` |
| Apple Safari (macOS, iPhone, iPad) | 14+ | `viewport-fit=cover`, safe-area insets, `16px` mobile inputs to block auto-zoom, extended Blob revocation (`10s`) |
| Samsung Internet (Android) | Current stable | Chromium-based; tap-to-select alternative beside drag-and-drop |
| Opera / Brave | Current stable | Chromium-based; Brave Shields / ad blockers do not break any utility |
| Android WebView & iOS WebKit wrappers | Modern stable | Fallback for missing `backdrop-filter`, `toBlob`, or `navigator.clipboard` |
| Chromebooks | ChromeOS stable | Full keyboard & touch hybrid support |

## 2. Implemented Compatibility & Fallback Safeguards

| Feature / Risk | Safeguard Implemented | Code Location |
| --- | --- | --- |
| **iOS Safari notch / Dynamic Island / home indicator** | `viewport-fit=cover` + `.safe-pt`, `.safe-px`, `.safe-pb` using `env(safe-area-inset-*)` | `index.html`, `src/index.css`, `src/components/Layout.tsx` |
| **iOS Safari auto-zoom on input focus** | Forces `font-size: 16px` on mobile text inputs, selects, and textareas (`max-width: 639px`) | `src/index.css` |
| **iOS Safari / Android large Blob download cutoff** | Extends `URL.revokeObjectURL` cleanup delay to `10,000 ms` with hidden anchor cleanup | `src/lib/fileUtils.ts` |
| **iOS Safari / older WebKit missing WebP canvas encoding** | Probes WebP canvas encoding via `detectBrowserCapabilities()`; automatically falls back to JPG with an inline notice | `src/lib/compatibility.ts`, `src/components/tools/ImageTools.tsx` |
| **Missing `HTMLCanvasElement.prototype.toBlob`** | Falls back to `canvas.toDataURL()` → binary `Blob` conversion in `canvasToBlobSafe()` | `src/lib/compatibility.ts` |
| **Low-RAM Android / iOS canvas OOM crashes** | Calls `releaseCanvas()` (`clearRect` + `width=0, height=0`) immediately after encoding each PDF page, thumbnail, and batch image; scales recommended file-size caps via `getRecommendedMaxMB()` using `navigator.deviceMemory` | `src/lib/compatibility.ts`, `src/lib/pdfEngine.ts`, `src/components/tools/ImageTools.tsx` |
| **Mobile `100vh` chrome bar jumping** | Progressive enhancement: `min-height: 100vh; min-height: 100svh; min-height: 100dvh;` | `src/index.css` |
| **Missing `backdrop-filter` support** | `@supports not (backdrop-filter: blur(1px))` applies opaque header surface | `src/index.css` |
| **Touchscreen usability (WCAG 2.2 AA)** | `touch-action: manipulation`, `min-h-[44px]` buttons/inputs/menu items on mobile, tap-to-select file inputs on all drop zones, zero hover-only workflows | `src/index.css`, `src/components/ui/ToolUI.tsx`, `src/components/Layout.tsx` |
| **Clipboard API unavailable / non-HTTPS** | Falls back from `navigator.clipboard.writeText` to hidden textarea `document.execCommand('copy')` | `src/lib/fileUtils.ts` |
| **Web Crypto unavailable** | Feature-checks `crypto.subtle` and `crypto.getRandomValues` cleanly without crashing the interface | `src/components/tools/DevTools.tsx`, `src/lib/compatibility.ts` |
| **Web Worker unavailable** | Text Sorter and Remove Duplicate Lines automatically fall back to synchronous main-thread execution | `src/components/tools/TextTools.tsx` |
| **Private browsing / blocked `localStorage`** | Safe try/catch wrappers keep all tools working even when storage is disabled | `src/lib/storage.ts` |
| **Reduced motion preference** | Honors `prefers-reduced-motion: reduce` globally | `src/index.css` |

## 3. Known Limitations

- **Encrypted / password-protected PDFs** cannot be merged, split, rotated, or edited until unlocked locally by the owner.
- **Very large files** (e.g. >40–60 MB PDFs or >25 MB images) are constrained by visitor device RAM—especially on budget Android phones (2–4 GB RAM) and iOS WebKit tabs.
- **Web Crypto API** (`SHA-1/256/384/512` hashing, secure passwords, UUID v4) requires a secure context (`https://` or `http://localhost`).
- **Safari WebP canvas encoding:** Older Safari releases (<16.4 on some builds) return PNG/fallback from `toDataURL('image/webp')`; ToolsLibrary detects this automatically and encodes JPG instead.
- **File drag-and-drop on mobile:** Touch browsers use the native OS file picker triggered by tapping any drop zone.

## 4. Required Viewport Test Matrix

Test all core pages (`/`, `/tools`, `/tools/merge-pdf`, `/tools/image-compressor`, `/tools/json-formatter`, `/tools/qr-code-generator`, `/tools/loan-calculator`, `/workspace`, `/guides`, `/about`) at:

- `320 × 568` (small phone portrait)
- `360 × 800` (common Android portrait)
- `375 × 667` (iPhone SE portrait)
- `390 × 844` (modern iPhone portrait)
- `414 × 896` (large phone portrait)
- `430 × 932` (flagship phone portrait)
- `768 × 1024` (tablet portrait)
- `1024 × 768` (tablet landscape / compact laptop)
- `1366 × 768` (standard laptop)
- `1920 × 1080` (desktop wide)

### Local Playwright Smoke Verification (Zero-Cost)

Run locally (after building `dist/`) using free Playwright:

```bash
npm install -D playwright
npx playwright install chromium firefox webkit
```

Confirm for each viewport across `chromium`, `firefox`, and `webkit`:
1. `document.documentElement.scrollWidth <= window.innerWidth + 1` (zero horizontal overflow)
2. Zero uncaught `console.error` or `pageerror` events
3. Mobile navigation opens and routes cleanly via the History API
4. Primary buttons and inputs remain visible and clickable

## 5. Real-Device Manual QA Checklist

### iPhone & iPad (Safari / WebKit)
- [ ] Header and footer clear the notch / Dynamic Island and bottom home indicator in portrait and landscape
- [ ] Tapping search or tool inputs does **not** zoom the viewport unexpectedly
- [ ] File upload picker opens Files / Photo Library cleanly on Merge PDF and Image Compressor
- [ ] Downloading merged PDF, ZIP, PNG, JPG, and QR SVG saves properly to the Files app
- [ ] WebP conversion either outputs WebP or shows the clean JPG fallback notice
- [ ] Clipboard copy buttons work on Text and Developer tools
- [ ] Dark/light theme toggle persists across page reloads (`localStorage`)

### Android (Chrome, Samsung Internet, Firefox, WebView)
- [ ] No horizontal scrollbar at `320 px` and `360 px` widths
- [ ] Browser Back button returns naturally from `/tools/*` to previous views
- [ ] Virtual keyboard does not trap or permanently hide submit/download buttons
- [ ] Multi-page PDF-to-Images and Image batch compression complete without tab reload/OOM
- [ ] Touch targets feel comfortable and spaced accurately with no accidental double-clicks

## 6. Verification Executed in This Environment

| Check | Status |
| --- | --- |
| Vite production build with `chrome87 / edge88 / firefox78 / safari14` targets | Passed |
| TypeScript strict check (`tsc --noEmit`) | Passed |
| Real Playwright runs (Chromium / Firefox / WebKit) | Not executed — browser binaries unavailable in build container |
| Physical iPhone / iPad / Android hardware tests | Pending user/QA verification using Section 5 checklist |


## 10-Category Expansion & Redesigned Homepage Verification

- **Hyphenated category routing fixed**: `/category/<id>` now matches `[a-z0-9-]+` so all 34 categories (including `ai-local`, `seo-geo`, `data-analytics`, `email-marketing`, `privacy-compliance`, `content-publishing`, and `three-d-technical`) resolve cleanly.
- **Responsive category grid**: All 34 category cards scale `1 col (320px+)` → `2 col (sm)` → `3 col (lg)` → `4 col (xl)` with zero horizontal overflow.
- **Keyboard-accessible global search**: Combobox supports `ArrowDown`, `ArrowUp`, `Enter`, and `Escape` across categories, tools, and synonyms.
- **Live Browser Feature Support Checker**: Users can inspect active API availability directly at `/tools/browser-feature-support-checker`.
