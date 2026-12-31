export type ToolCategoryId =
  | 'pdf'
  | 'office'
  | 'image'
  | 'text'
  | 'developer'
  | 'calculator'
  | 'video'
  | 'audio'
  | 'seo'
  | 'qr'
  | 'converters'
  | 'social'
  | 'design'
  | 'security'
  | 'network'
  | 'ai-local'
  | 'ocr'
  | 'datetime'
  | 'productivity'
  | 'finance'
  | 'education'
  | 'engineering'
  | 'travel'
  | 'generators'
  | 'seo-geo'
  | 'performance'
  | 'accessibility'
  | 'data-analytics'
  | 'email-marketing'
  | 'ecommerce'
  | 'privacy-compliance'
  | 'content-publishing'
  | 'three-d-technical'
  | 'templates';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  shortDesc: string;
  description: string;
  category: ToolCategoryId;
  keywords: string[];
  featured?: boolean;
  popular?: boolean;
  recent?: boolean;
  acceptsFiles?: boolean;
  batchSupported?: boolean;
  engineLabel: string;
  licenseNote: string;
  maxRecommendedSizeMB?: number;
  instructions: string[];
  faqs: ToolFaq[];
  related: string[];
}

export interface CategoryDefinition {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  summary: string;
  accentNote: string;
}

export interface EditorialGuideTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface EditorialGuide {
  slug: string;
  title: string;
  excerpt: string;
  readTime: string;
  published: string;
  category: string;
  sections: { heading: string; body: string }[];
  table?: EditorialGuideTable;
  references?: { label: string; url: string }[];
  relatedTools: string[];
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'pdf',
    name: 'PDF Tools',
    shortName: 'PDF',
    description: 'Merge, split, compress, sign, edit, redact, crop, compare, rotate, watermark, and inspect PDF documents locally using pdf-lib and PDF.js.',
    summary: '30 browser-native document utilities',
    accentNote: 'pdf-lib (MIT) & PDF.js (Apache-2.0)',
  },
  {
    id: 'office',
    name: 'Office Tools',
    shortName: 'Office',
    description: 'Create, view, and convert Word (.docx), PowerPoint (.pptx), Excel (.xlsx/.csv), invoices, and resumes locally.',
    summary: '18 Word, PowerPoint & Excel utilities',
    accentNote: 'docx (MIT), mammoth (BSD-2), pptxgenjs (MIT) & JSZip',
  },
  {
    id: 'image',
    name: 'Image Tools',
    shortName: 'Images',
    description: 'Compress, resize, crop, convert, watermark, inspect EXIF metadata, and generate favicon bundles via HTML5 Canvas.',
    summary: '16 Canvas & binary utilities',
    accentNote: 'HTML5 Canvas & JSZip (MIT)',
  },
  {
    id: 'text',
    name: 'Text Tools',
    shortName: 'Text',
    description: 'Count words and characters, convert casing, clean whitespace, compare diffs, generate slugs, and extract local file text.',
    summary: '18 writing & editing utilities',
    accentNote: 'Native JS & jsdiff (BSD-3-Clause)',
  },
  {
    id: 'developer',
    name: 'Developer Tools',
    shortName: 'Developer',
    description: 'Format and validate JSON, XML, HTML, CSS, and JS, encode Base64/URLs, hash with Web Crypto, generate passwords and QR codes.',
    summary: '19 engineering & encoding utilities',
    accentNote: 'Web Crypto API & qrcode (MIT)',
  },
  {
    id: 'calculator',
    name: 'Calculators & Converters',
    shortName: 'Calculators',
    description: 'Accurate financial, date, health, percentage, and unit calculators including a manual-rate currency converter with zero external APIs.',
    summary: '18 math & unit utilities',
    accentNote: 'Pure TypeScript arithmetic',
  },
  {
    id: 'video',
    name: 'Video Tools',
    shortName: 'Video',
    description: 'Trim, compress, resize, crop, convert to GIF, extract audio or frames, mute, rotate, and inspect video metadata locally.',
    summary: '12 browser-native video utilities',
    accentNote: 'HTML5 Video, Canvas, MediaRecorder & gifenc (MIT)',
  },
  {
    id: 'audio',
    name: 'Audio Tools',
    shortName: 'Audio',
    description: 'Cut, merge, convert to WAV, record, adjust volume or speed, inspect metadata, plot waveforms, and detect silence locally.',
    summary: '10 Web Audio API utilities',
    accentNote: 'Web Audio API & MediaRecorder (browser-native)',
  },
  {
    id: 'seo',
    name: 'SEO Tools',
    shortName: 'SEO',
    description: 'Generate meta tags, templates, sitemaps, robots.txt, schema JSON-LD, Open Graph, Twitter cards, UTM links, and analyze HTML headings.',
    summary: '15 search optimization utilities',
    accentNote: 'Pure TypeScript & structured templates',
  },
  {
    id: 'qr',
    name: 'QR & Barcode Tools',
    shortName: 'QR & Barcode',
    description: 'Generate URL, Wi-Fi, WhatsApp, email, phone, contact, location, and batch QR codes plus barcodes, and scan codes locally.',
    summary: '11 QR & barcode utilities',
    accentNote: 'qrcode (MIT), jsQR (Apache-2.0) & JsBarcode (MIT)',
  },
  {
    id: 'converters',
    name: 'File Converters',
    shortName: 'Converters',
    description: 'Convert between CSV, JSON, XML, YAML, Markdown, HTML, plain text, VTT, and SRT subtitle formats entirely in your browser.',
    summary: '12 data & format converters',
    accentNote: 'js-yaml, marked & turndown (MIT)',
  },
  {
    id: 'social',
    name: 'Social Media Tools',
    shortName: 'Social Media',
    description: 'Preview Instagram posts and YouTube thumbnails, check dimensions, count bios and titles, organize hashtags, and plan posts locally.',
    summary: '11 creator & planning utilities',
    accentNote: 'Pure TypeScript & localStorage',
  },
  {
    id: 'design',
    name: 'Design & Color Tools',
    shortName: 'Design & Color',
    description: 'Convert HSL and CMYK, build palettes and CSS gradients, verify WCAG contrast ratios, and generate box shadows, borders, buttons, and glass CSS.',
    summary: '12 CSS & color utilities',
    accentNote: 'Pure TypeScript & CSS standards',
  },
  {
    id: 'security',
    name: 'Security & Privacy Tools',
    shortName: 'Security',
    description: 'Check password strength, generate SHA-256/384/512 and file checksums, create secure tokens and random numbers, and strip image EXIF data.',
    summary: '8 Web Crypto & privacy utilities',
    accentNote: 'Native Web Crypto API & HTML5 Canvas',
  },
  {
    id: 'network',
    name: 'Web & Network Tools',
    shortName: 'Web & Network',
    description: 'Calculate IPv4 subnets and CIDR ranges, format IPv6 addresses, parse URLs and User-Agents, build HTTP headers, and browse protocol references.',
    summary: '12 networking & HTTP utilities',
    accentNote: 'Pure TypeScript & RFC references',
  },
  {
    id: 'ai-local',
    name: 'Local Text Analysis',
    shortName: 'Local Analysis',
    description: 'Deterministic, rule-based and statistical browser text tools: extractive summarization, classification, readability, sentiment, keywords, and stats.',
    summary: '6 transparent offline analyzers',
    accentNote: 'Pure deterministic TS (no LLM / no paid AI)',
  },
  {
    id: 'ocr',
    name: 'OCR & Scanning Tools',
    shortName: 'OCR & Scan',
    description: 'Extract text from PNG, JPG, scanned photos, and PDF pages locally via Web Worker with language selection, deskew, and thresholding.',
    summary: '8 local OCR & scan utilities',
    accentNote: 'Tesseract.js (Apache-2.0) & Canvas',
  },
  {
    id: 'datetime',
    name: 'Date & Time Tools',
    shortName: 'Date & Time',
    description: 'Convert time zones, check world clocks, run countdowns and stopwatches, count working days, format dates, and inspect ISO weeks or leap years.',
    summary: '9 calendar & clock utilities',
    accentNote: 'Browser Intl.DateTimeFormat API',
  },
  {
    id: 'productivity',
    name: 'Productivity Tools',
    shortName: 'Productivity',
    description: 'Local to-do lists, Pomodoro and focus timers, habit tracker, daily planner, notes organizer, pickers, checklists, agendas, and typing speed test.',
    summary: '13 offline workflow utilities',
    accentNote: 'Pure TypeScript & localStorage',
  },
  {
    id: 'finance',
    name: 'Business & Finance Tools',
    shortName: 'Finance',
    description: 'Transparent calculators for profit, ROI, break-even, budgets, expenses, cash flow, salary, commission, revenue, investment return, and markup.',
    summary: '11 business math utilities',
    accentNote: 'Pure TypeScript arithmetic',
  },
  {
    id: 'education',
    name: 'Education & Student Tools',
    shortName: 'Education',
    description: 'GPA and grade calculators, study timer, flashcards, citation formatter, essay counter, exam countdown, schedules, formula sheet, and scientific calc.',
    summary: '11 student & study utilities',
    accentNote: 'Pure TypeScript & localStorage',
  },
  {
    id: 'engineering',
    name: 'Engineering & Construction',
    shortName: 'Engineering',
    description: 'Estimate concrete, mix ratios, cement, sand, aggregate, rebar, steel, bricks, blocks, plaster, paint, tiles, excavation, slopes, pipes, and tanks.',
    summary: '20 construction estimators',
    accentNote: 'Standard civil engineering formulas',
  },
  {
    id: 'travel',
    name: 'Travel & Everyday Tools',
    shortName: 'Travel',
    description: 'Plan travel budgets, fuel costs, split trip or restaurant bills, manage packing checklists, check luggage weight, tips, distances, and countdowns.',
    summary: '12 everyday trip utilities',
    accentNote: 'Pure TypeScript & localStorage',
  },
  {
    id: 'generators',
    name: 'Generators & Utilities',
    shortName: 'Generators',
    description: 'Generate random numbers, names, fictional dummy data, test emails, addresses, sample CSV/JSON, barcode labels, checklists, HTML boilerplate, and CSS reset.',
    summary: '11 developer & sample generators',
    accentNote: 'Pure TypeScript & Web Crypto',
  },
  {
    id: 'seo-geo',
    name: 'SEO & GEO Intelligence',
    shortName: 'SEO & GEO',
    description: 'Audit metadata, preview Google and social cards, validate JSON-LD, check canonicals, and score drafts for clear AI-search readiness.',
    summary: '13 audit, preview & GEO utilities',
    accentNote: 'Pure TypeScript & DOMParser (local)',
  },
  {
    id: 'performance',
    name: 'Website Performance & Testing',
    shortName: 'Performance',
    description: 'Minify HTML/CSS/JS, estimate page weight and download times, evaluate Core Web Vitals thresholds, test responsive layouts, and check browser APIs.',
    summary: '17 speed & testing utilities',
    accentNote: 'Pure TypeScript & Web APIs (local)',
  },
  {
    id: 'accessibility',
    name: 'Accessibility Tools',
    shortName: 'Accessibility',
    description: 'Build WCAG-safe palettes, check fonts, alt text, buttons, forms, headings, link clarity, and export accessibility statements or audit reports.',
    summary: '12 WCAG & A11y utilities',
    accentNote: 'WCAG 2.2 formulas & DOMParser',
  },
  {
    id: 'data-analytics',
    name: 'Data & Analytics Tools',
    shortName: 'Data & Charts',
    description: 'View, clean, validate, filter, sort, sample, diff, and profile CSV/JSON datasets locally plus generate crisp vector SVG charts.',
    summary: '20 CSV, stats & SVG chart utilities',
    accentNote: 'Pure TypeScript & vector SVG',
  },
  {
    id: 'email-marketing',
    name: 'Email & Marketing Tools',
    shortName: 'Email & Marketing',
    description: 'Design email signatures, HTML newsletters, bulletproof CTA buttons, mailto links, subject/spam checkers, UTM plans, and ROI/A-B calculators.',
    summary: '16 email & campaign utilities',
    accentNote: 'Pure TypeScript & sanitized HTML',
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce Tools',
    shortName: 'E-Commerce',
    description: 'Model product profits, margins, markups, shipping DIM weight, sales tax, marketplace fees, bundles, ROAS, CAC, AOV, inventory, and reorder points.',
    summary: '16 seller & pricing calculators',
    accentNote: 'Pure TypeScript retail math',
  },
  {
    id: 'privacy-compliance',
    name: 'Data Privacy & Compliance',
    shortName: 'Privacy',
    description: 'Generate editable privacy, cookie, notice, and terms templates (not legal advice), maintain RoPA inventories, checklists, and inspect local files.',
    summary: '12 privacy & governance utilities',
    accentNote: 'Pure TypeScript & Web Crypto',
  },
  {
    id: 'content-publishing',
    name: 'Content & Publishing Tools',
    shortName: 'Publishing',
    description: 'Plan outlines, briefs, editorial calendars, write live Markdown, sanitize HTML previews, build TOCs/FAQs/RSS feeds, and check duplicate drafts.',
    summary: '18 editorial & feed utilities',
    accentNote: 'marked (MIT) & DOMParser',
  },
  {
    id: 'three-d-technical',
    name: '3D & Technical Tools',
    shortName: '3D & Technical',
    description: 'Solve 3D solid volumes, surface areas, triangles, angles, trig, coordinates, vectors, bounding boxes, printing time/cost, and parse real .stl files.',
    summary: '19 geometry, CAD & STL utilities',
    accentNote: 'Pure TypeScript & binary STL parser',
  },
  {
    id: 'templates',
    name: 'Templates & Documents',
    shortName: 'Templates',
    description: 'Draft resumes, cover letters, invoices, quotes, POs, proposals, reports, timesheets, budgets, and checklists—export .txt, .md, .csv, or .docx.',
    summary: '18 printable & DOCX templates',
    accentNote: 'Pure TypeScript & docx (MIT)',
  },
];

export const EDITORIAL_GUIDES: EditorialGuide[] = [
  {
    slug: 'why-browser-first-pdf-tools-protect-privacy',
    title: 'Why Browser-First Document Processing Matters for Everyday Privacy',
    excerpt: 'Traditional online PDF sites upload your contracts, tax returns, and IDs to remote servers. Local WebAssembly and JavaScript keep sensitive files on your own hardware.',
    readTime: '4 min read',
    published: 'December 2026',
    category: 'Privacy',
    sections: [
      {
        heading: 'What happens when you drop a file into a server-based tool',
        body: 'Most free utility websites transmit your document over HTTPS to cloud storage, queue it on a shared worker container, and store it temporarily before sending back a download link. Even when providers promise automatic deletion after an hour, your file has crossed external networks, entered server logs, and incurred cloud compute costs that push those sites toward aggressive paywalls.',
      },
      {
        heading: 'How ToolsLibrary processes files locally',
        body: 'Every PDF and image utility on ToolsLibrary runs inside your browser tab using audited open-source libraries: pdf-lib for structural PDF editing, Mozilla PDF.js for visual rendering and text extraction, and the native HTML5 Canvas API for pixel transformations. When you select a file, the browser reads its bytes into local memory and generates a downloadable Blob URL—no network upload request is ever sent.',
      },
      {
        heading: 'Honest trade-offs and device limits',
        body: 'Local processing relies on your device CPU and RAM rather than a datacenter. Small and medium PDFs (under 50 MB) and typical photographs convert quickly on modern laptops and phones. Very large scanned archives may slow down older devices, so ToolsLibrary includes clear file-size guidance and progress indicators instead of quietly uploading your data.',
      },
    ],
    references: [
      { label: 'pdf-lib Official Documentation (MIT)', url: 'https://pdf-lib.js.org/' },
      { label: 'Mozilla PDF.js Project (Apache-2.0)', url: 'https://mozilla.github.io/pdf.js/' },
    ],
    relatedTools: ['merge-pdf', 'split-pdf', 'pdf-metadata-viewer', 'image-compressor'],
  },
  {
    slug: 'choosing-the-right-web-image-format',
    title: 'JPG, PNG, or WebP: A Practical Guide to Choosing the Right Image Format',
    excerpt: 'Understand compression trade-offs, transparency support, and file-size savings before exporting assets for web pages, documents, or print.',
    readTime: '5 min read',
    published: 'December 2026',
    category: 'Images',
    sections: [
      {
        heading: 'When to use WebP',
        body: 'WebP is the modern default for websites and web apps. It supports both lossy and lossless compression alongside alpha transparency, and is broadly supported across current desktop and mobile browsers.',
      },
      {
        heading: 'When JPG still makes sense',
        body: 'JPG works universally across legacy email clients, government upload portals, and print shops. Use JPG for photographs with smooth gradients where transparency is unnecessary, aiming for a quality slider between 0.78 and 0.86 for balanced clarity and file size.',
      },
      {
        heading: 'When PNG is required',
        body: 'Choose PNG for crisp logos, UI screenshots, technical diagrams, and any image requiring lossless pixel edges or transparent backgrounds. If a PNG photograph grows very large, converting it to WebP or JPG typically reduces byte size substantially.',
      },
    ],
    references: [
      { label: 'MDN Image File Type and Format Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types' },
    ],
    relatedTools: ['image-compressor', 'webp-converter', 'jpg-to-png', 'png-to-jpg'],
  },
  {
    slug: 'understanding-cryptographic-hashes-and-passwords',
    title: 'Using SHA-256 Hashes and Entropy-Rich Passwords Without External Services',
    excerpt: 'Your browser already ships with a standards-compliant Web Crypto API capable of generating tamper-evident file checksums and cryptographically strong passwords.',
    readTime: '4 min read',
    published: 'December 2026',
    category: 'Security',
    sections: [
      {
        heading: 'Why Math.random() is never safe for passwords',
        body: 'Ordinary pseudo-random generators are designed for visual effects and simulations, not security. ToolsLibrary relies exclusively on window.crypto.getRandomValues() and crypto.randomUUID(), drawing entropy straight from the operating system kernel.',
      },
      {
        heading: 'Verifying downloads with SHA-256',
        body: 'A cryptographic hash converts any text string or file into a fixed-length hexadecimal fingerprint. Changing a single comma or byte completely alters the resulting digest. Because crypto.subtle.digest() runs locally, you can hash confidential notes or backup files without transmitting them across the internet.',
      },
    ],
    references: [
      { label: 'MDN Web Crypto API Reference', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API' },
    ],
    relatedTools: ['hash-generator', 'password-generator', 'uuid-generator'],
  },
  {
    slug: 'format-and-browser-capability-comparison',
    title: 'Format & Browser Capability Comparison Matrix',
    excerpt: 'A factual reference comparing how JPG, PNG, WebP, SVG, and PDF behave inside ToolsLibrary’s client-side browser processing tools.',
    readTime: '4 min read',
    published: 'December 2026',
    category: 'Reference',
    sections: [
      {
        heading: 'Why browser-native support shapes tool design',
        body: 'ToolsLibrary publishes only capabilities that execute reliably using open web standards and permissive JavaScript libraries. Understanding format properties helps you pick the fastest export format with predictable fidelity and zero unintended data loss.',
      },
      {
        heading: 'Metadata & transparency considerations',
        body: 'Re-encoding images through HTML5 Canvas strips embedded EXIF camera tags automatically—useful when sharing photos publicly, though worth keeping in mind if archival metadata matters. Exporting transparent PNG assets to JPG fills transparent regions with a solid background color.',
      },
    ],
    table: {
      caption: 'Comparison of formats supported natively inside ToolsLibrary',
      headers: ['Format', 'Compression', 'Transparency', 'EXIF Reading in ToolsLibrary', 'Primary Use Case'],
      rows: [
        ['JPG / JPEG', 'Lossy', 'No', 'Yes (camera, date, orientation)', 'Photographs, universal forms'],
        ['PNG', 'Lossless', 'Yes (alpha channel)', 'Dimensions & file info only', 'Logos, screenshots, crisp graphics'],
        ['WebP', 'Lossy / Lossless', 'Yes (alpha channel)', 'Dimensions & file info only', 'Modern web publishing, smaller payloads'],
        ['SVG (output)', 'Vector XML', 'Yes', 'Not applicable', 'Scalable QR codes & icons'],
        ['PDF', 'Document container', 'Page-dependent', 'Yes (title, author, dates, page sizes)', 'Contracts, reports, multi-page packets'],
      ],
    },
    references: [
      { label: 'MDN CanvasRenderingContext2D', url: 'https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D' },
    ],
    relatedTools: ['image-converter', 'image-metadata-viewer', 'pdf-metadata-viewer', 'qr-code-generator'],
  },
  {
    slug: 'transparent-methodology-and-limits',
    title: 'Benchmarking, Verification Methodology & Known Limits',
    excerpt: 'How ToolsLibrary tests every utility, why we avoid fabricated benchmark claims, and how browser hardware affects real-world processing speed.',
    readTime: '3 min read',
    published: 'December 2026',
    category: 'Methodology',
    sections: [
      {
        heading: 'No fabricated statistics or synthetic speed claims',
        body: 'Because ToolsLibrary executes entirely on the visitor’s own CPU and memory, exact conversion times vary widely between a flagship laptop and an entry-level Android phone. Rather than publishing unrepresentative headline timings, every tool recommends conservative file-size limits and reports live progress percentages during multi-page or batch runs.',
      },
      {
        heading: 'How you can verify zero-upload behavior yourself',
        body: 'Open your browser Developer Tools, switch to the Network tab, and run Merge PDF, Image Compressor, or Hash Generator on any local file. You will observe zero outgoing POST or upload requests carrying file contents—all output downloads originate from temporary blob: URLs generated locally.',
      },
      {
        heading: 'Editorial review and scope boundaries',
        body: 'Every published tool is checked against four gates before inclusion: (1) genuinely functional client-side implementation, (2) permissive open-source license permitting commercial use, (3) zero API keys or per-use billing, and (4) clear documentation of limitations. Capabilities that fail those gates—such as OCR or PDF-to-Word conversion—are excluded honestly.',
      },
    ],
    references: [
      { label: 'ToolsLibrary Open-Source Licenses', url: '/licenses' },
    ],
    relatedTools: ['pdf-info-checker', 'image-dimension-checker', 'text-diff-checker'],
  },
];
