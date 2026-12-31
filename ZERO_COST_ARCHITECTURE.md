# Zero-Cost Architecture Audit

**Total software, API, database, and hosting budget: $0.00 / month**

ToolsLibrary runs entirely as a static web application. Every tool executes on the visitor's own device (browser CPU and RAM), eliminating per-file compute costs, server storage costs, API bills, and forced accounts.

## Service & Technology Matrix

| Service / Technology | Pricing | Free-Plan Limitations | License | Requires Account? | Requires Credit Card? | Per-Use Charges? | Sends User Files to External Servers? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Cloudflare Pages Free** *(recommended static host)* | $0 | Static requests unlimited on free plan; 500 builds/month; 25 MB max single asset; 20,000 files/site *(subject to Cloudflare terms)* | Commercial free tier | Yes (free email account) | No | None | No (serves static HTML/JS/CSS only) |
| **GitHub Pages** *(free alternative host)* | $0 | Public repos free; 1 GB repo limit; 100 GB/month soft bandwidth | Platform TOS | Yes | No | None | No |
| **Netlify Starter** *(free alternative host)* | $0 | 100 GB/month bandwidth; 300 build mins/month | Platform TOS | Yes | No | None | No |
| **HTML5 Canvas API** | $0 | Device RAM/CPU bound | W3C web standard | No | No | None | No |
| **Web Crypto API** | $0 | Browser-native; HTTPS required | W3C web standard | No | No | None | No |
| **Web Workers** | $0 | Browser tab thread limits | W3C web standard | No | No | None | No |
| **`localStorage` / `IndexedDB`** | $0 | ~5–10 MB (`localStorage`); browser quota (`IndexedDB`) | W3C web standard | No | No | None | No |
| **`pdf-lib` & `pdfjs-dist`** | $0 | Large scanned PDFs (>50 MB) depend on client RAM | MIT / Apache-2.0 | No | No | None | No |
| **`qrcode`, `jszip`, `diff`** | $0 | Client CPU/RAM bound | MIT / MIT / BSD-3 | No | No | None | No |
| **Fontsource self-hosted fonts** | $0 | Bundled once into static assets | SIL OFL-1.1 | No | No | None | No (no Google Fonts request) |

## Free-Tier Honesty Statement

- ToolsLibrary **never** claims unlimited free hosting or unlimited traffic. Hosting free plans impose build limits, file-size limits, soft bandwidth limits, and acceptable-use policies that providers may revise over time.
- If a hosting provider changes its free terms, ToolsLibrary's static `dist/` folder can be moved to another static host (GitHub Pages, Codeberg Pages, Netlify Starter, Vercel Hobby, or Surge) in minutes with zero code rewrites.
- **No Cloudflare Workers / serverless functions** are required for any ToolsLibrary feature.
- **No custom domain purchase is required.** Start on the host's free subdomain (`*.pages.dev`).


## 10-Category Expansion & Free-Hosting Limits

The 10 new categories (161 additional tools, 484 total across 34 categories) introduce zero backend services, zero API keys, and zero recurring billing. Free static hosting limits still apply: there is no cross-device cloud sync, remote Lighthouse/SERP crawling, SMTP probing, or server-side database storage.
