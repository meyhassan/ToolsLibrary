# ToolsLibrary

**Global Open-Source Digital Tools Platform · $0 Budget · Browser-First Architecture**

ToolsLibrary delivers **484 genuinely functional browser-native utilities** across **34 categories**:

- **Original 6 Categories (119 tools, preserved untouched):** PDF (30), Office (18), Image (16), Text (18), Developer (19), Calculators & Converters (18).
- **18 Expanded Categories (204 tools):** Video (12), Audio (10), SEO (15), QR & Barcode (11), File Converters (12), Social Media (11), Design & Color (12), Security & Privacy (8), Web & Network (12), Local Text Analysis (6 — deterministic, no LLMs), OCR & Scanning (8 — Tesseract.js), Date & Time (9), Productivity (13), Business & Finance (11), Education & Student (11), Engineering & Construction (20), Travel & Everyday (12), Generators & Utilities (11).

## Key Principles

1. **Zero Budget ($0):** No paid APIs, no AI calls, no paid databases, no credit card requirements, no subscriptions.
2. **Privacy First:** User files never leave the visitor's browser tab.
3. **Permissive Open Source:** Every runtime package uses MIT, Apache-2.0, BSD-3-Clause, ISC, or SIL OFL-1.1 licensing (see `OPEN_SOURCE_LICENSES.md`).
4. **Self-Hosted Assets:** Fonts (`Manrope`, `DM Sans`, `Instrument Serif`, `JetBrains Mono`) and the PDF.js worker are bundled locally—no external CDN calls are required at runtime.

## Local Development

```bash
npm install
npm run dev
```

## Production Static Build

```bash
npm run build
```

Output is emitted cleanly to `dist/` as static HTML, CSS, JavaScript, self-hosted fonts, and `sitemap.xml` / `robots.txt` / `_redirects`.

## Documentation Index

- `OPEN_SOURCE_LICENSES.md` — Audited license ledger for every dependency
- `ZERO_COST_ARCHITECTURE.md` — Full cost, limits, account, and privacy matrix
- `DEPLOYMENT_GUIDE.md` — Step-by-step free deployment to Cloudflare Pages
- `TOOL_INVENTORY.md` — Complete list of all 484 published tools and intentional exclusions
- `HOMEPAGE_CATEGORY_DIRECTORY.md` — Complete map of all 34 homepage categories, routes, tool counts, and deduplication decisions
- `PRIVACY_POLICY.md` — Privacy policy draft matching the in-app `/privacy` route
- `TERMS_OF_SERVICE.md` — Terms of service draft matching the in-app `/terms` route
