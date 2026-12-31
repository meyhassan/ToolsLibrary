import type { ToolCategoryId, ToolDefinition } from '../data/tools';

export interface AuthoritativeToolMeta {
  definition: string;
  primaryPurpose: string;
  useCases: string[];
  supportedFormats: string;
  technicalLimitations: string[];
  privacyDetails: string;
  explanatoryNote: string;
  lastReviewed: string;
  references: { label: string; url: string }[];
}

const REFERENCE_LINKS: Record<ToolCategoryId, { label: string; url: string }[]> = {
  pdf: [
    { label: 'pdf-lib Documentation (MIT)', url: 'https://pdf-lib.js.org/' },
    { label: 'Mozilla PDF.js (Apache-2.0)', url: 'https://mozilla.github.io/pdf.js/' },
  ],
  office: [
    { label: 'docx Library (MIT)', url: 'https://docx.js.org/' },
    { label: 'mammoth.js (BSD-2-Clause)', url: 'https://github.com/mwilliamson/mammoth.js' },
    { label: 'PptxGenJS (MIT)', url: 'https://gitbrent.github.io/PptxGenJS/' },
  ],
  image: [
    { label: 'MDN HTML5 Canvas API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API' },
    { label: 'JSZip Documentation (MIT)', url: 'https://stuk.github.io/jszip/' },
  ],
  text: [
    { label: 'jsdiff Repository (BSD-3-Clause)', url: 'https://github.com/kpdecker/jsdiff' },
    { label: 'MDN Web Workers API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API' },
  ],
  developer: [
    { label: 'MDN Web Crypto API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API' },
    { label: 'node-qrcode Repository (MIT)', url: 'https://github.com/soldair/node-qrcode' },
  ],
  calculator: [
    { label: 'MDN Standard Built-in Math', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math' },
    { label: 'WHO BMI Classification Overview', url: 'https://www.who.int/data/gho/data/themes/topics/topic-details/GHO/body-mass-index' },
  ],
  video: [
    { label: 'MDN MediaStream Recording API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API' },
    { label: 'gifenc Repository (MIT)', url: 'https://github.com/mattdesl/gifenc' },
  ],
  audio: [
    { label: 'MDN Web Audio API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API' },
    { label: 'RIFF WAVE File Specification', url: 'https://www.mmsp.ece.mcgill.ca/Documents/AudioFormats/WAVE/WAVE.html' },
  ],
  seo: [
    { label: 'Google Search Central Structured Data', url: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data' },
    { label: 'Sitemaps XML Protocol', url: 'https://www.sitemaps.org/protocol.html' },
  ],
  qr: [
    { label: 'node-qrcode Repository (MIT)', url: 'https://github.com/soldair/node-qrcode' },
    { label: 'jsQR Repository (Apache-2.0)', url: 'https://github.com/cozmo/jsQR' },
    { label: 'JsBarcode Repository (MIT)', url: 'https://github.com/lindell/JsBarcode' },
  ],
  converters: [
    { label: 'js-yaml Repository (MIT)', url: 'https://github.com/nodeca/js-yaml' },
    { label: 'marked Repository (MIT)', url: 'https://github.com/markedjs/marked' },
    { label: 'turndown Repository (MIT)', url: 'https://github.com/mixmark-io/turndown' },
  ],
  social: [
    { label: 'MDN HTML5 Canvas API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API' },
    { label: 'MDN Window.localStorage', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage' },
  ],
  design: [
    { label: 'WCAG 2.2 Contrast (Minimum)', url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html' },
    { label: 'MDN CSS Color Values', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value' },
  ],
  security: [
    { label: 'MDN Web Crypto API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API' },
    { label: 'NIST SP 800-63B Digital Identity Guidelines', url: 'https://pages.nist.gov/800-63-3/sp800-63b.html' },
  ],
  network: [
    { label: 'RFC 1918 Private Address Allocation', url: 'https://datatracker.ietf.org/doc/html/rfc1918' },
    { label: 'RFC 5952 IPv6 Text Representation', url: 'https://datatracker.ietf.org/doc/html/rfc5952' },
    { label: 'MDN HTTP Response Status Codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
  ],
  'ai-local': [
    { label: 'Flesch Readability Formula Overview', url: 'https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests' },
    { label: 'MDN Standard JavaScript Reference', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' },
  ],
  ocr: [
    { label: 'Tesseract.js Repository (Apache-2.0)', url: 'https://github.com/naptha/tesseract.js' },
    { label: 'Mozilla PDF.js (Apache-2.0)', url: 'https://mozilla.github.io/pdf.js/' },
  ],
  datetime: [
    { label: 'MDN Intl.DateTimeFormat API', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat' },
    { label: 'ISO 8601 Date and Time Standard', url: 'https://www.iso.org/iso-8601-date-and-time-format.html' },
  ],
  productivity: [
    { label: 'MDN Window.localStorage', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage' },
    { label: 'MDN Web Crypto getRandomValues', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues' },
  ],
  finance: [
    { label: 'MDN Standard Built-in Math', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math' },
    { label: 'Investor.gov Compound Interest Overview', url: 'https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator' },
  ],
  education: [
    { label: 'APA Style Reference Examples', url: 'https://apastyle.apa.org/style-grammar-guidelines/references/examples' },
    { label: 'MDN Standard Built-in Math', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math' },
  ],
  engineering: [
    { label: 'NIST Guide to the SI Units', url: 'https://www.nist.gov/pml/special-publication-811' },
    { label: 'ISO Steel Density Reference (7850 kg/m³)', url: 'https://www.iso.org/standard/36172.html' },
  ],
  travel: [
    { label: 'MDN Intl.DateTimeFormat API', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat' },
    { label: 'NIST Guide to the SI Units', url: 'https://www.nist.gov/pml/special-publication-811' },
  ],
  generators: [
    { label: 'RFC 2606 Reserved Test Domains', url: 'https://datatracker.ietf.org/doc/html/rfc2606' },
    { label: 'JsBarcode Repository (MIT)', url: 'https://github.com/lindell/JsBarcode' },
  ],
  'seo-geo': [
    { label: 'Google Search Central Structured Data', url: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data' },
    { label: 'Schema.org Vocabulary', url: 'https://schema.org/' },
  ],
  performance: [
    { label: 'Web.dev Core Web Vitals Thresholds', url: 'https://web.dev/articles/vitals' },
    { label: 'MDN HTTP Caching Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' },
  ],
  accessibility: [
    { label: 'W3C WCAG 2.2 Specification', url: 'https://www.w3.org/TR/WCAG22/' },
    { label: 'MDN WAI-ARIA Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA' },
  ],
  'data-analytics': [
    { label: 'RFC 4180 CSV Specification', url: 'https://datatracker.ietf.org/doc/html/rfc4180' },
    { label: 'MDN Scalable Vector Graphics (SVG)', url: 'https://developer.mozilla.org/en-US/docs/Web/SVG' },
  ],
  'email-marketing': [
    { label: 'RFC 6068 mailto URI Scheme', url: 'https://datatracker.ietf.org/doc/html/rfc6068' },
    { label: 'Campaign UTM Parameter Reference', url: 'https://ga-dev-tools.google/campaign-url-builder/' },
  ],
  ecommerce: [
    { label: 'MDN Standard Built-in Math', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math' },
    { label: 'U.S. SBA Pricing & Margin Guide', url: 'https://www.sba.gov/' },
  ],
  'privacy-compliance': [
    { label: 'Official GDPR Portal (Reference)', url: 'https://gdpr.eu/' },
    { label: 'MDN Web Crypto API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API' },
  ],
  'content-publishing': [
    { label: 'RSS 2.0 Specification', url: 'https://www.rssboard.org/rss-specification' },
    { label: 'marked Repository (MIT)', url: 'https://github.com/markedjs/marked' },
  ],
  'three-d-technical': [
    { label: 'STL File Format Specification', url: 'https://en.wikipedia.org/wiki/STL_(file_format)' },
    { label: 'NIST Guide to the SI Units', url: 'https://www.nist.gov/pml/special-publication-811' },
  ],
  templates: [
    { label: 'docx Library (MIT)', url: 'https://docx.js.org/' },
    { label: 'CommonMark Specification', url: 'https://commonmark.org/' },
  ],
};

const FORMAT_OVERRIDES: Partial<Record<string, string>> = {
  'images-to-pdf': 'Input: JPG, JPEG, PNG, WebP, GIF · Output: PDF (A4, US Letter, or image-fitted)',
  'pdf-to-images': 'Input: PDF · Output: PNG, JPG, or multi-page ZIP archive',
  'text-extractor': 'Input: PDF (text-based), TXT, MD, CSV, JSON, HTML, XML, LOG · Output: Plain text (.txt)',
  'favicon-generator': 'Input: PNG, JPG, JPEG, WebP, SVG · Output: ZIP containing favicon.ico (16/32/48), PNG icons (16–512), and site.webmanifest',
  'qr-code-generator': 'Input: Plain text, URLs, emails, Wi-Fi strings · Output: PNG raster or scalable SVG vector',
  'hash-generator': 'Input: UTF-8 text or any local file (recommended under 100 MB) · Output: SHA-1, SHA-256, SHA-384, SHA-512 hex digests',
  'image-metadata-viewer': 'Input: JPEG (EXIF + dimensions), PNG, WebP, GIF (file & dimensions) · Output: Structured on-screen report',
  'base64-to-image': 'Input: Base64 Data URI or raw Base64 image string · Output: Browser preview & PNG download',
  'image-to-base64': 'Input: PNG, JPG, JPEG, WebP, GIF (recommended under 10 MB) · Output: Data URI, HTML <img>, CSS url()',
  'compress-pdf': 'Input: Standard unencrypted PDF (.pdf) · Output: Rasterized JPEG-compressed PDF (.pdf)',
  'grayscale-pdf': 'Input: Standard unencrypted PDF (.pdf) · Output: Grayscale rasterized PDF (.pdf)',
  'sign-pdf': 'Input: PDF + drawn/typed/uploaded PNG signature · Output: Visually signed PDF (.pdf)',
  'redact-pdf': 'Input: Standard unencrypted PDF (.pdf) · Output: Permanently redacted rasterized PDF (.pdf)',
  'compare-pdf': 'Input: Two unencrypted PDFs (.pdf) · Output: Side-by-side preview & extracted text diff',
  'html-to-pdf': 'Input: Plain text, Markdown, or HTML markup · Output: Paginated A4 or US Letter PDF (.pdf)',
  'pdf-to-text': 'Input: Text-based PDF (.pdf) · Output: Plain text (.txt) or Markdown (.md)',
  'video-to-gif': 'Input: Browser-playable video (MP4, WebM, MOV) · Output: Animated GIF (.gif) via gifenc (MIT)',
  'video-to-audio': 'Input: Browser-playable video (MP4, WebM, MOV) · Output: Lossless 16-bit PCM WAV (.wav)',
  'video-frame-extractor': 'Input: Browser-playable video · Output: PNG or JPG still images',
  'audio-recorder': 'Input: Live microphone stream (permission required) · Output: Browser-native WebM/MP4 audio recording',
  'audio-waveform-generator': 'Input: Browser-decoded audio file · Output: Scalable SVG or PNG waveform image',
  'ocr-pdf-pages': 'Input: Scanned PDF (.pdf) · Output: Extracted plain text (.txt) via PDF.js + Tesseract.js',
  'batch-qr-generator': 'Input: Multi-line text or URLs · Output: ZIP archive of PNG QR codes',
  'barcode-label-generator': 'Input: SKU, title, price, barcode symbology · Output: Printable SVG or PNG label',
};

const CATEGORY_FORMATS: Record<ToolCategoryId, string> = {
  pdf: 'Input: Standard unencrypted PDF (.pdf) · Output: PDF (.pdf) or ZIP archive for batch splits',
  office: 'Input: Modern OpenXML (.docx, .pptx, .xlsx), CSV, TSV, JSON, or text · Output: .docx, .pptx, .xlsx, .csv, .pdf',
  image: 'Input: PNG, JPG/JPEG, WebP, GIF · Output: PNG, JPG, WebP, or ZIP archive for multi-file batches',
  text: 'Input: Plain UTF-8 text pasted or typed in browser · Output: Plain text copy & .txt download',
  developer: 'Input: UTF-8 text, structured code, numbers, or colors · Output: Formatted text, downloads, or standards-compliant codes',
  calculator: 'Input: Numeric values, dates, or unit selections · Output: Real-time calculated results with tabular precision',
  video: 'Input: Browser-playable MP4, WebM, or MOV · Output: WebM (MediaRecorder), animated GIF, PNG/JPG frames, or WAV audio',
  audio: 'Input: Browser-decoded MP3, WAV, OGG, M4A, WebM, FLAC · Output: Uncompressed 16-bit PCM WAV, SVG/PNG waveform, or MediaRecorder audio',
  seo: 'Input: URLs, text drafts, HTML snippets, or link tables · Output: Valid HTML tags, JSON-LD, robots.txt, sitemap.xml, CSV, or Markdown',
  qr: 'Input: Text, URLs, Wi-Fi/vCard/geo payloads, or PNG/JPG/WebP images · Output: SVG, PNG, ZIP archive, or decoded text',
  converters: 'Input: CSV, JSON, XML, YAML, Markdown, HTML, TXT, SRT, or VTT · Output: Formatted text & downloadable converted file',
  social: 'Input: Images, captions, handles, hashtags, or post plans · Output: Live mockups, character counts, CSV export, and clean links',
  design: 'Input: HEX/RGB/HSL/CMYK colors and CSS slider parameters · Output: Live visual preview, contrast ratios, and copyable CSS',
  security: 'Input: Text, local files, or photos · Output: SHA-256/384/512 digests, entropy estimates, random tokens, or EXIF-stripped images',
  network: 'Input: IPv4/IPv6 addresses, CIDR blocks, URLs, User-Agents · Output: Offline classification, subnet tables, headers, and RFC reference',
  'ai-local': 'Input: Plain UTF-8 text · Output: Extractive summaries, readability metrics, keyword lists, and rule-based polarity/topic scores',
  ocr: 'Input: PNG, JPG, WebP, or scanned PDF pages · Output: Extracted plain text (.txt) or cleaned/deskewed PNG/JPG images',
  datetime: 'Input: Calendar dates, timestamps, IANA time zones, or timer durations · Output: Converted times, live clocks, ISO weeks, and day counts',
  productivity: 'Input: Tasks, habits, notes, checklists, or typing passages · Output: Browser-local tracked items (localStorage) and Markdown/text export',
  finance: 'Input: Revenue, cost, rate, salary, or budget entries · Output: Instant tabular calculations, CSV export, and localStorage plans',
  education: 'Input: Courses, weights, citations, formulas, or flashcard decks · Output: GPA/grade results, APA/MLA/Chicago text, printable plans',
  engineering: 'Input: Structural/room/tank dimensions and material ratios · Output: Informational volume, count, weight, and slope estimates',
  travel: 'Input: Trip budgets, fuel rates, shared bills, or packing items · Output: Split summaries, unit conversions, countdowns, and local checklists',
  generators: 'Input: Counts, prefixes, templates, or HTML/CSS flags · Output: Fictional QA datasets, CSV/JSON/HTML/CSS downloads, or barcode labels',
  'seo-geo': 'Input: Pasted HTML <head>, JSON-LD, URLs, or draft articles · Output: Local structural checks, visual snippet previews, and readiness checklists',
  performance: 'Input: HTML/CSS/JS code, asset budgets, or measured CWV metrics · Output: Minified text, byte savings, threshold ratings, and header snippets',
  accessibility: 'Input: Colors, font sizes, HTML snippets, or audit items · Output: Contrast pairs, markup flags, statements, and Markdown/CSV reports',
  'data-analytics': 'Input: CSV/TSV files, JSON arrays, or pasted numeric series · Output: Tables, cleaned CSV/JSON/Markdown, stats, and vector SVG charts',
  'email-marketing': 'Input: Campaign details, email HTML/copy, or address lists · Output: Copyable HTML/signatures, mailto links, spam cues, and ROI metrics',
  ecommerce: 'Input: Costs, shipping dimensions, taxes, fees, or inventory SKUs · Output: Unit economics, pricing tiers, ROAS/CAC/AOV, and reorder points',
  'privacy-compliance': 'Input: Organization fields, checklist items, or local files · Output: Editable policy drafts (not legal advice), CSV logs, and SHA-256 info',
  'content-publishing': 'Input: Draft Markdown/HTML/XML, outlines, or schedule parameters · Output: Live sanitized previews, TOCs, RSS 2.0 XML, and CSV calendars',
  'three-d-technical': 'Input: Dimensions, angles, coordinates, or binary/ASCII .stl files · Output: Exact geometry solutions, STL mesh metrics, and print estimates',
  templates: 'Input: Form fields and itemized table rows · Output: Editable .txt, .md, .csv, or Microsoft Word (.docx) templates',
};

const CATEGORY_USE_CASES: Record<ToolCategoryId, string[]> = {
  pdf: [
    'Preparing contracts, invoices, or application packets without uploading private records to third-party servers.',
    'Correcting scanned orientation, page sequence, or extraneous cover sheets before emailing or archiving.',
    'Inspecting document structure, page sizes, and metadata prior to print or digital submission.',
  ],
  office: [
    'Drafting and reading Word (.docx), PowerPoint (.pptx), and Excel (.xlsx) files offline with zero subscriptions.',
    'Converting spreadsheets between Excel, CSV, TSV, JSON, and printable landscape PDF tables.',
    'Creating clean invoices, ATS-friendly resumes, and slide decks without sending private records to cloud services.',
  ],
  image: [
    'Optimizing photographs and screenshots to improve page load performance before publishing to the web.',
    'Converting assets between JPG, PNG, and WebP for compatibility with forms, email clients, and websites.',
    'Inspecting image dimensions, EXIF fields, and exact color values locally during design or editorial work.',
  ],
  text: [
    'Reviewing essays, documentation, and SEO titles/descriptions against length and readability targets.',
    'Cleaning copied web content, deduplicating mailing or log lists, and normalizing inconsistent casing.',
    'Comparing revisions side by side or preparing clean URL slugs before CMS publishing.',
  ],
  developer: [
    'Validating, formatting, or minifying payloads containing confidential keys or internal schemas safely offline.',
    'Generating cryptographically random UUIDs, passwords, and SHA-256 checksums using OS-backed browser entropy.',
    'Creating scalable vector QR codes and consistent CSS/HEX/RGB/HSL color values without external tools.',
  ],
  calculator: [
    'Estimating budgets, loan repayments, compound savings, VAT totals, discounts, and pricing margins.',
    'Converting international measurements accurately across metric, imperial, culinary, and geometric units.',
    'Checking exact calendar spans, business days, time durations, and manual-rate currency conversions without network APIs.',
  ],
  video: [
    'Trimming, resizing, muting, rotating, or compressing short clips directly in your browser without server queues.',
    'Exporting animated GIF previews or high-resolution still frames for documentation and thumbnails.',
    'Extracting audio tracks locally to WAV for editing or transcription.',
  ],
  audio: [
    'Trimming voice memos, joining short clips, adjusting gain, or scanning podcasts for long silences.',
    'Converting browser-playable recordings into uncompressed PCM WAV for downstream editing.',
    'Generating crisp SVG/PNG waveform graphics and inspecting sample rates locally.',
  ],
  seo: [
    'Drafting valid meta tags, Open Graph cards, canonical links, hreflang sets, and JSON-LD structured data.',
    'Generating robots.txt and sitemap.xml files from your known URL inventory without crawling servers.',
    'Previewing desktop/mobile SERP snippets and auditing HTML heading structure before publishing.',
  ],
  qr: [
    'Creating scannable Wi-Fi login cards, vCard business cards, WhatsApp/tel/mailto links, and geo QR codes.',
    'Generating standards-compliant 1D barcodes (CODE128, EAN-13, UPC, CODE39, ITF-14) in vector SVG or PNG.',
    'Decoding QR codes from screenshots locally or exporting large batches of URL QR codes inside one ZIP file.',
  ],
  converters: [
    'Converting configuration and data payloads between JSON, YAML, XML, and CSV without pasting secrets online.',
    'Transforming Markdown to sanitized HTML (and back) or cleaning HTML into plain text offline.',
    'Switching subtitle captions reliably between WebVTT (.vtt) and SubRip (.srt) formats.',
  ],
  social: [
    'Checking image fit against platform aspect ratios and previewing Instagram or YouTube cards before posting.',
    'Organizing hashtags, preserving clean caption line breaks, and tracking drafts against platform character limits.',
    'Planning a local content calendar and generating consistent profile URLs with zero account sign-in.',
  ],
  design: [
    'Converting color values across HEX, RGB, HSL, and print-oriented CMYK spaces and building harmonious palettes.',
    'Auditing text/background luminance contrast against WCAG AA and AAA accessibility thresholds.',
    'Prototyping linear/radial/conic gradients, box shadows, rounded corners, buttons, and glassmorphism CSS.',
  ],
  security: [
    'Computing SHA-256/384/512 checksums to verify downloaded software archives or detect file changes.',
    'Estimating password entropy, detecting common pattern risks, and generating random tokens using Web Crypto.',
    'Stripping embedded GPS and camera EXIF metadata before sharing photographs publicly.',
  ],
  network: [
    'Calculating IPv4 subnets, CIDR prefixes, broadcast addresses, wildcard masks, and usable host ranges offline.',
    'Expanding or compressing IPv6 notation according to RFC 5952 and classifying RFC 1918 private addresses.',
    'Looking up HTTP status codes, MIME types, common TCP/UDP ports, DNS record formats, and security headers.',
  ],
  'ai-local': [
    'Extracting key sentences, top keywords, and reading-grade scores from long drafts completely offline.',
    'Checking rough tone polarity and topic classification using transparent, auditable word lists.',
    'Analyzing vocabulary diversity and sentence cadence without sending private text to external LLM APIs.',
  ],
  ocr: [
    'Extracting selectable text from screenshots, scanned receipts, book pages, or image-only PDFs in the browser.',
    'Running multilingual recognition across English, Arabic, French, Spanish, German, and other open-source packs.',
    'Straightening tilted phone photos and converting shadowed scans to crisp black-and-white before OCR.',
  ],
  datetime: [
    'Coordinating international meetings across IANA time zones and monitoring live global city clocks.',
    'Counting working/business days across configurable weekend schedules and looking up ISO-8601 week numbers.',
    'Running distraction-free browser countdowns and millisecond-precision lap stopwatches.',
  ],
  productivity: [
    'Managing private to-do lists, Kanban boards, daily plans, notes, habits, and checklists in localStorage.',
    'Staying focused with configurable Pomodoro or deep-work timers and unbiased random pickers.',
    'Testing live typing speed (WPM) and accuracy directly in your browser.',
  ],
  finance: [
    'Modeling gross/net profit, ROI, markup vs margin, break-even units, and sales commissions.',
    'Converting compensation across hourly, monthly, and annual schedules without network calculators.',
    'Tracking personal budgets and income/expense ledgers privately on your own device with CSV export.',
  ],
  education: [
    'Calculating semester GPA, required final exam scores, and scientific math expressions safely.',
    'Formatting APA 7, MLA 9, and Chicago citations and studying with local flashcard decks.',
    'Organizing exam countdowns, balanced weekly study schedules, and course module progress.',
  ],
  engineering: [
    'Estimating preliminary concrete, cement, sand, aggregate, brick, block, plaster, paint, and tile quantities.',
    'Computing theoretical rebar/steel weights, pipe/tank fluid capacities, excavation swell, and roof pitches.',
    'Converting quickly between metric and imperial construction units using NIST reference factors.',
  ],
  travel: [
    'Planning trip budgets, fuel costs (L/100 km or MPG), luggage weights, and airline countdowns.',
    'Splitting restaurant bills and settling multi-person shared group trip expenses cleanly.',
    'Managing reusable packing checklists and monthly personal budget reviews offline.',
  ],
  generators: [
    'Generating realistic fictional CSV/JSON datasets, @example.com emails, and test addresses for QA.',
    'Creating printable SKU/price barcode labels and structured HTML5 or modern CSS reset starter files.',
    'Generating cryptographically unbiased random numbers and reusable Markdown checklists.',
  ],
  'seo-geo': [
    'Auditing pasted HTML head tags, canonicals, JSON-LD syntax, and social previews before launching a page.',
    'Reviewing draft articles for direct answers, headings, factual citations, and structured lists suited to answer engines.',
    'Checking title and description pixel widths without querying external SERP scraping APIs.',
  ],
  performance: [
    'Minifying small HTML, CSS, and JS snippets and estimating total page weight against target budgets.',
    'Classifying lab or field LCP, INP, and CLS measurements against Core Web Vitals thresholds.',
    'Inspecting native browser API availability and testing responsive HTML snippets from 320px upward.',
  ],
  accessibility: [
    'Creating WCAG AA/AAA foreground-background color palettes and checking readable font sizing.',
    'Scanning pasted HTML snippets for missing alt text, vague link labels, skipped headings, and unlabeled form fields.',
    'Drafting accessibility statements and structured manual audit remediation reports.',
  ],
  'data-analytics': [
    'Opening, cleaning, validating, deduplicating, filtering, sorting, and comparing CSV/TSV files privately on-device.',
    'Computing column summary statistics, correlation r, missing-value reports, and unbiased random samples.',
    'Exporting crisp vector SVG bar, line, pie, donut, and scatter charts with zero cloud charting services.',
  ],
  'email-marketing': [
    'Building table-safe HTML email signatures, newsletter skeletons, and bulletproof Outlook-compatible CTA buttons.',
    'Checking email subject lines, preview text lengths, common spam trigger cues, and cleaning pasted list syntax offline.',
    'Planning standardized UTM campaigns and modeling ROI, CTR, conversion rates, funnels, and A/B test sample sizes.',
  ],
  ecommerce: [
    'Calculating true unit profit after COGS, DIM shipping weight, marketplace fees, payment percentages, tax, and ads.',
    'Pricing product bundles, wholesale tiers, and psychological retail prices cleanly.',
    'Monitoring ROAS, break-even ROAS, CAC, LTV:CAC, AOV, inventory value, and supplier reorder points.',
  ],
  'privacy-compliance': [
    'Drafting editable starter privacy policies, cookie notices, and terms of use templates (for review with qualified counsel).',
    'Maintaining localStorage-backed RoPA personal data inventories, retention schedules, and launch audit checklists.',
    'Inspecting local file metadata and SHA-256 digests without uploading files to any remote scanner.',
  ],
  'content-publishing': [
    'Planning blog outlines, content briefs, word budgets, and recurring editorial calendars.',
    'Writing Markdown with live sanitized HTML previews, generating nested TOCs, FAQ JSON-LD, and RSS 2.0 XML feeds.',
    'Checking draft revisions side by side and measuring local paragraph overlap.',
  ],
  'three-d-technical': [
    'Solving standard 3D solid volumes, surface areas, triangles, angles, trig, coordinates, vectors, and bounding boxes.',
    'Inspecting binary or ASCII .stl files locally for triangle counts, bounds, volume, and surface area.',
    'Estimating approximate FDM 3D printing time and material/overhead quote pricing.',
  ],
  templates: [
    'Preparing clean resumes, cover letters, invoices, quotations, purchase orders, proposals, and business letters.',
    'Documenting meeting minutes, project status, daily logs, construction progress, expenses, and timesheets.',
    'Exporting structured drafts immediately to .txt, .md, .csv, or editable Word (.docx) files.',
  ],
};

const CATEGORY_LIMITS: Record<ToolCategoryId, string[]> = {
  pdf: [
    'Password-protected / encrypted PDFs cannot be modified until unlocked locally by the owner.',
    'Very large scanned PDFs (above 40–60 MB) depend on available browser memory and device CPU speed.',
    'Does not perform server-side OCR, PDF-to-Word conversion, or AGPL Ghostscript structural compression.',
  ],
  office: [
    'Supports modern open-standard OOXML formats (.docx, .pptx, .xlsx) plus CSV/TSV; legacy binary .doc/.ppt/.xls files are not supported.',
    'PDF exports use built-in WinAnsi Helvetica fonts and focus on clean text/table readability rather than desktop Office layout cloning.',
    'Extracted PDF-to-Word text works on text-based PDFs only (scanned PDFs require OCR).',
  ],
  image: [
    'Canvas re-encoding runs inside browser RAM; images over 25 MB may slow down low-memory mobile devices.',
    'PNG-to-JPG conversion flattens transparency against the chosen background fill color.',
    'JPEG EXIF extraction reads standard camera/date tags; PNG/WebP files typically omit EXIF segments.',
  ],
  text: [
    'Extremely large pastes (multiple tens of megabytes) may take a moment to render in the browser textarea.',
    'Local Text Extractor reads text-based PDFs and markup files; image-only scanned PDFs require OCR (available under OCR Tools).',
  ],
  developer: [
    'Pure TypeScript code formatters handle standard snippets cleanly but do not execute full AST compilers like Prettier.',
    'Web Crypto API (used for SHA hashing and secure randomness) requires a secure context (HTTPS or localhost).',
    'QR codes store more data reliably when kept concise and using M/Q error correction levels.',
  ],
  calculator: [
    'Results are rounded for display and intended for informational planning—not formal tax, financial, or medical advice.',
    'Currency conversion uses manually entered rates only; ToolsLibrary never fetches live external FX feeds.',
    'Date difference business-day counts exclude weekends (Sat/Sun) and do not adjust for regional public holidays.',
  ],
  video: [
    'Browser MediaRecorder records in real time (e.g., a 15-second clip takes roughly 15 seconds to export) and codec availability (VP8/VP9/MP4) varies by browser.',
    'Canvas-based video processing depends on codecs your browser can decode natively; HEVC/H.265 and AVI may not play in all browsers.',
    'LGPL/GPL FFmpeg builds are intentionally excluded to keep the platform permissive and zero-cost; keep clips short on mobile devices.',
  ],
  audio: [
    'MP3 encoding via lamejs (LGPL-3.0) is intentionally excluded to maintain strictly permissive licenses; exports use lossless 16-bit PCM WAV or browser-native MediaRecorder formats.',
    'Very long audio tracks expand in RAM when decoded to 32-bit float PCM—keep clips under ~15–20 minutes on mobile browsers.',
    'Microphone recording requires user permission over HTTPS or localhost.',
  ],
  seo: [
    'Title and description generators use deterministic, editable copywriting templates rather than paid AI models.',
    'Does not crawl live external URLs, verify Google rankings, or measure real-world search volume.',
    'Always validate generated JSON-LD against real visible page content before deploying to production.',
  ],
  qr: [
    'Barcode Reader uses the native BarcodeDetector API where supported (Chromium/Android/macOS); browsers without it (e.g., Firefox/older Safari) receive an honest compatibility notice.',
    'QR Code Reader uses jsQR (Apache-2.0) and works across all modern browsers; blurry or heavily skewed photos may need cropping first.',
  ],
  converters: [
    'Subtitle converters preserve cue timing and text content; advanced WebVTT CSS styling blocks are omitted in plain SRT.',
    'Markdown-to-HTML previews are strictly sanitized with an allowlist DOMParser before rendering.',
    'Large multi-megabyte data payloads depend on available browser tab memory.',
  ],
  social: [
    'Platform mockups are illustrative visual approximations and do not connect to Instagram, YouTube, X, or LinkedIn APIs.',
    'Character limits and recommended image ratios change periodically—verify critical campaigns against current platform guidelines.',
  ],
  design: [
    'CMYK calculations use standard mathematical RGB-to-CMYK conversion and do not substitute for ICC press profiles or calibrated physical proofing.',
    'CSS backdrop-filter glass effects require background content behind the card and vary slightly across older browsers.',
  ],
  security: [
    'Cryptographic hashing (SHA-256/384/512) is one-way verification—it is NOT encryption and cannot be reversed to recover original data.',
    'Password strength scores are heuristic entropy estimates, not a formal guarantee of security against targeted attacks.',
    'EXIF removal re-encodes via Canvas (PNG/JPG/WebP), which removes metadata segments but may slightly recompress JPEG pixels.',
  ],
  network: [
    'All network utilities run 100% offline using RFC standards and static reference tables—no live DNS lookups, WHOIS queries, ping tests, SSL checks, or port scans are performed.',
    'IP Address Info Viewer classifies manually entered addresses only and cannot detect your ISP or public IP remotely.',
  ],
  'ai-local': [
    'These tools are NOT Large Language Models (LLMs), chatbots, or paid AI APIs—they run transparent, deterministic statistical and rule-based algorithms locally.',
    'Lexicon sentiment and keyword rules work best on straightforward English prose and may miss sarcasm, idioms, or context-dependent nuance.',
  ],
  ocr: [
    'Tesseract.js runs locally in a Web Worker, but downloads open-source .traineddata language packs (~2–15 MB) on demand only when you click "Run OCR".',
    'Accuracy depends heavily on scan resolution, lighting, skew angle, and font clarity; handwriting and noisy backgrounds reduce recognition quality.',
  ],
  datetime: [
    'Time zone conversions rely on your browser/OS IANA tzdata database; keep your operating system updated for recent DST rule changes.',
    'Working/business day counts exclude weekends only and do not automatically factor in regional public holidays.',
  ],
  productivity: [
    'All saved tasks, notes, habits, and checklists live exclusively in your browser localStorage—clearing site data or switching devices removes them.',
    'Browser timers may be throttled slightly while a tab stays in the background on power-saving mobile browsers.',
  ],
  finance: [
    'Outputs are informational planning estimates rounded for readability—not certified tax, legal, accounting, or investment advice.',
    'Projections assume constant rates and do not model taxes, inflation, fees, or market volatility unless explicitly entered.',
  ],
  education: [
    'Always verify APA 7, MLA 9, and Chicago citations against your instructor or publisher style guide for edge cases.',
    'Scientific Calculator uses a safe recursive-descent expression parser (no JavaScript eval) and evaluates trig functions in degrees or radians as selected.',
  ],
  engineering: [
    'Estimates use simplified standard formulas and nominal assumptions (dry factor, density, wastage) for preliminary planning ONLY.',
    'Do NOT use these outputs as certified structural, geotechnical, hydraulic, or safety-critical engineering design—always consult a licensed engineer and local building codes.',
  ],
  travel: [
    'Does not connect to live airline, fuel price, mapping, or currency exchange APIs—enter your own rates and allowances.',
    'Saved trip plans, packing lists, and countdowns stay privately in your browser localStorage.',
  ],
  generators: [
    'Generated names, street addresses, and @example.com / .test emails are strictly fictional placeholders for software testing and demos—never real personal data.',
    'Random Number Generator uses OS-backed Web Crypto entropy (crypto.getRandomValues) with unbiased rejection sampling.',
  ],
  'seo-geo': [
    'Does NOT query live search engines, crawl remote URLs, verify Google/AI rankings, or call paid LLM APIs.',
    'GEO readiness scores are transparent deterministic heuristics for clarity and structure—never guaranteed search placement.',
    'Social card previews simulate common layouts; verify final rendering on each platform after publishing.',
  ],
  performance: [
    'Does NOT run remote Lighthouse crawls, measure third-party URLs, or substitute for real-user field telemetry (CrUX).',
    'Minifiers apply safe, conservative whitespace/comment rules rather than full AST bundlers like terser/esbuild.',
    'Download-time estimates assume ideal constant bandwidth without TCP slow-start or server TTFB.',
  ],
  accessibility: [
    'Automated snippet checks cannot certify full WCAG conformance—always perform manual screen-reader and keyboard testing.',
    'Accessibility statement templates are informational drafts and do not constitute legal advice.',
  ],
  'data-analytics': [
    'Very large CSV files (tens of megabytes) depend on available browser tab memory.',
    'Charts render crisp SVG elements locally; complex pivot tables and multi-million-row OLAP queries require desktop tooling.',
  ],
  'email-marketing': [
    'Does NOT send emails, run SMTP mailbox verification, or check live domain SPF/DKIM/DMARC DNS records.',
    'Spam-word highlighting uses a static heuristic list and cannot guarantee inbox placement.',
    'Rendered HTML email previews are strictly sanitized inside the page; always test in real email clients before sending.',
  ],
  ecommerce: [
    'All margins, taxes, DIM weights, and inventory figures are planning estimates using rates you enter—not certified accounting or carrier quotes.',
    'No live Shopify, Amazon, Stripe, or carrier API integrations are used.',
  ],
  'privacy-compliance': [
    'All policy, notice, and terms templates are strictly informational starter drafts—NOT legal advice. Always consult a qualified attorney for your jurisdiction.',
    'Self-audit checklists do not certify GDPR, CCPA, or regulatory compliance.',
  ],
  'content-publishing': [
    'Outline, brief, and excerpt generators use deterministic templates and sentence extraction—NOT external AI or LLM models.',
    'Duplicate text checker compares only the two passages you paste locally; it does not crawl or scan the public web.',
    'HTML previews are strictly sanitized via allowlist DOMParser before display.',
  ],
  'three-d-technical': [
    'STL File Info Viewer parses geometry metadata (triangles, bounds, volume, area); it does not perform CAD solid booleans or mesh repair.',
    '3D printing time and cost figures are approximate FDM planning estimates—slicer settings, supports, and printer speed profiles govern exact print jobs.',
  ],
  templates: [
    'Service agreement and business templates are editable starter drafts—NOT legal, tax, or HR advice.',
    'Word (.docx) exports use standard clean typography generated locally via docx (MIT) rather than proprietary desktop themes.',
  ],
};

const CATEGORY_EXPLAINER: Record<ToolCategoryId, string> = {
  pdf: 'Unlike cloud PDF converters that send documents to remote worker queues, this utility reads and writes PDF byte structures directly in your browser using pdf-lib (MIT) and renders visual previews via Mozilla PDF.js (Apache-2.0). The worker script is bundled locally, ensuring no external CDN requests occur.',
  office: 'Every Word, PowerPoint, and Excel operation runs inside your browser tab using permissive open-source OpenXML libraries—docx (MIT), mammoth (BSD-2-Clause), PptxGenJS (MIT), and pure TypeScript spreadsheet XML builders powered by JSZip (MIT). No files leave your device.',
  image: 'Image transformations execute directly on an off-screen HTML5 <canvas> element inside your browser tab. Output bytes are encoded locally via canvas.toBlob() and exported via temporary Blob URLs that are revoked automatically after download.',
  text: 'All string counting, normalization, casing, and comparison operations run deterministically in JavaScript memory. Heavy list sorting and deduplication offload to a dedicated browser Web Worker when supported so the interface remains responsive.',
  developer: 'Every formatting, encoding, hashing, and generation task stays strictly inside your local browser runtime. Security-sensitive tools draw entropy from window.crypto rather than Math.random(), and QR codes render locally with node-qrcode (MIT).',
  calculator: 'Calculations use transparent, reproducible standard arithmetic evaluated immediately as you type. No inputs, rates, dates, or financial assumptions are logged, stored remotely, or queried from paid APIs.',
  video: 'Video tools combine native HTML5 <video>, off-screen <canvas> drawing, and MediaRecorder streams inside your browser—plus gifenc (MIT) for animated GIF output. No video bytes are ever uploaded to a transcoding server.',
  audio: 'Audio utilities decode tracks with the native Web Audio API / OfflineAudioContext and encode outputs as clean, uncompressed 16-bit RIFF PCM WAV bytes written in pure TypeScript—completely avoiding LGPL MP3 encoders.',
  seo: 'Every SEO generator builds standards-compliant HTML, XML, robots.txt, and JSON-LD markup deterministically from your inputs so search engines and answer engines receive accurate, transparent structured data.',
  qr: 'QR encoding uses node-qrcode (MIT), QR image decoding runs locally via jsQR (Apache-2.0), and 1D barcode generation uses JsBarcode (MIT). Batch ZIP archives are packaged on-device with JSZip (MIT).',
  converters: 'Data and markup conversions run in-memory using permissive libraries—js-yaml (MIT), marked (MIT) with strict HTML allowlist sanitization, turndown (MIT), native DOMParser for XML/HTML, and pure TypeScript CSV/SRT/VTT parsers.',
  social: 'Social previews, character limit checks, hashtag organizers, and content calendars execute purely on your device using Canvas, DOM state, and optional localStorage—no OAuth logins or third-party trackers.',
  design: 'Color space math, WCAG relative luminance formulas, palette harmonies, and live CSS generators run entirely in pure TypeScript and native CSS inside your browser tab.',
  security: 'All digests and random tokens call the browser-native Web Crypto API (crypto.subtle.digest and crypto.getRandomValues). EXIF stripping redraws pixel buffers onto a clean HTML5 canvas to omit camera and GPS segments.',
  network: 'Subnet math, CIDR calculations, IPv6 compression, URL parsing, and static reference lookups execute purely in JavaScript memory using published IETF RFC specifications without sending packets across the network.',
  'ai-local': 'These deterministic utilities implement transparent mathematical and lexical rules—term-frequency sentence extraction, Flesch-Kincaid formulas, stop-word filtering, and open word lists—with zero external AI models or API calls.',
  ocr: 'Optical character recognition uses Tesseract.js (Apache-2.0) running locally inside a browser Web Worker, combined with HTML5 Canvas preprocessing and Mozilla PDF.js (Apache-2.0) for scanned PDFs.',
  datetime: 'Time zones and date formatting delegate to the browser-native Intl.DateTimeFormat API and ISO-8601 calendar arithmetic without external clock or timezone APIs.',
  productivity: 'All interactive trackers, notes, checklists, and planners persist privately inside window.localStorage on your device. Random pickers draw unbiased entropy from window.crypto.',
  finance: 'Financial calculators apply standard textbook formulas for profit, ROI, markup, break-even, and compounding directly in your browser so sensitive numbers never leave your computer.',
  education: 'Academic tools run locally with safe recursive-descent math parsing (no eval), standard APA/MLA/Chicago citation formatters, and localStorage-backed flashcards and study schedules.',
  engineering: 'Engineering estimators compute preliminary material quantities, steel weights, fluid capacities, and gradients from standard metric/imperial formulas with explicit assumptions displayed beside each result.',
  travel: 'Travel budgeting, expense splitting, fuel conversion, and packing lists run offline in your browser with optional localStorage saving and minimal-transfer debt settlement logic.',
  generators: 'Generator utilities produce clearly fictional QA fixtures (RFC 2606 domains), printable JsBarcode labels, HTML5/CSS starter templates, and Web Crypto random numbers locally.',
  'seo-geo': 'SEO & GEO Intelligence utilities run deterministic DOMParser checks, JSON.parse structured-data validation, pixel-width estimators, and local checklists—keeping unpublished drafts private.',
  performance: 'Performance & Testing tools combine safe string minifiers, exact UTF-8 byte counters, official Core Web Vitals threshold tables, and live browser feature detection without remote crawlers.',
  accessibility: 'Accessibility tools apply W3C WCAG 2.2 relative luminance contrast math, static DOMParser markup inspections, and structured checklists so teams catch common issues before launch.',
  'data-analytics': 'Data & Analytics tools parse CSV/TSV/JSON entirely in browser memory with RFC-4180 quote handling, descriptive statistics, and hand-crafted vector SVG chart rendering.',
  'email-marketing': 'Email & Marketing tools build table-based email markup, encode mailto URIs, score copy deterministically, and compute campaign funnel/A-B math without external ESP connections.',
  ecommerce: 'E-Commerce calculators evaluate transparent retail formulas—gross/contribution margin, DIM weight, break-even ROAS, LTV:CAC, and reorder points—directly in browser memory.',
  'privacy-compliance': 'Privacy & Compliance tools combine editable informational document templates, localStorage-backed inventories, and Web Crypto SHA-256 file inspection with zero telemetry.',
  'content-publishing': 'Content & Publishing tools pair marked (MIT) with strict allowlist HTML sanitization, XML DOMParser validation, deterministic outlines, and localStorage editorial planners.',
  'three-d-technical': '3D & Technical tools implement analytical geometry formulas plus a pure TypeScript binary/ASCII STL parser reading triangles, bounding boxes, and signed tetrahedral volume locally.',
  templates: 'Templates & Documents tools turn structured form inputs into clean .txt, .md, .csv, or genuine OpenXML .docx files (via docx MIT) generated directly inside your browser.',
};

export function getAuthoritativeToolMeta(tool: ToolDefinition): AuthoritativeToolMeta {
  const categoryLabel =
    tool.category === 'calculator'
      ? 'calculation utility'
      : tool.category === 'ai-local'
      ? 'local deterministic text analysis utility'
      : `${tool.category.toUpperCase()} utility`;
  return {
    definition: `${tool.name} is a free, browser-based ${categoryLabel} provided by ToolsLibrary. ${tool.shortDesc}`,
    primaryPurpose: `Use ${tool.name} when you need reliable results quickly without creating an account, paying per operation, or uploading private data to an external server.`,
    useCases: CATEGORY_USE_CASES[tool.category],
    supportedFormats: FORMAT_OVERRIDES[tool.id] ?? CATEGORY_FORMATS[tool.category],
    technicalLimitations: CATEGORY_LIMITS[tool.category],
    privacyDetails:
      tool.category === 'ocr'
        ? 'Your images and PDFs are NEVER uploaded to any server—OCR runs locally in a Web Worker. When you click "Run OCR", Tesseract.js may fetch the selected open-source .traineddata language pack (~2–15 MB) on demand.'
        : 'Zero bytes are uploaded to any server or third-party API. Processing occurs exclusively inside your active browser tab; closing the tab clears working memory immediately. Optional favorites, plans, and recent history are stored only in local browser storage.',
    explanatoryNote: CATEGORY_EXPLAINER[tool.category],
    lastReviewed: 'December 2026',
    references: REFERENCE_LINKS[tool.category],
  };
}
