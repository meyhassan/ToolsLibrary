# Deployment Guide — Cloudflare Pages Free ($0)

ToolsLibrary compiles into a self-contained static bundle inside `dist/`. No server, database, environment variables, or API keys are required.

## Prerequisites

- Node.js 18+ installed locally (free)
- A free GitHub or GitLab account
- A free Cloudflare account (no credit card required for Pages Free)

## Option 1: Deploy via Git Integration (Recommended)

1. Push the project repository to GitHub (private or public).
2. Log into the Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repository and configure:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Leave environment variables empty (ToolsLibrary uses zero API keys).
5. Click **Save and Deploy**. Cloudflare assigns a free `*.pages.dev` subdomain.

## Verify Before Going Live

1. Confirm `dist/_redirects` exists so direct visits to `/tools/merge-pdf` serve `index.html` cleanly with HTTP 200.
2. Confirm `dist/sitemap.xml` and `dist/robots.txt` are reachable at the root domain.
3. Replace relative URLs in `public/sitemap.xml` with your actual deployed `https://<project>.pages.dev` origin when submitting to Google Search Console.
4. Test PDF merging, image compression, QR generation, and calculators on both desktop and mobile browsers.
5. Note Cloudflare Pages Free limits: 500 builds/month, 25 MB max individual asset size, 20,000 files max. Check Cloudflare's current documentation before scaling.

## Alternative Free Hosts

If Cloudflare Pages changes its free-plan terms, deploy the identical `dist/` folder to:
- **GitHub Pages** (free for public repos, soft 100 GB/month bandwidth)
- **Netlify Free** (100 GB/month bandwidth, 300 build minutes/month)
- **Codeberg Pages** (static open-source hosting)

## Enabling Google AdSense Later (Optional)

- Reserve slots already exist via `src/components/AdSlot.tsx` placed away from upload/download controls.
- Once approved by Google AdSense, insert your publisher script tag in `index.html`, add `public/ads.txt`, and render the responsive `<ins>` tag inside `AdSlot.tsx`.
- Never require ads for functionality; ToolsLibrary stays usable when ads are blocked.
