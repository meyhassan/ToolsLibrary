import type { ToolDefinition, ToolCategoryId } from './categories';

function mk(
  partial: Omit<ToolDefinition, 'description' | 'instructions' | 'faqs' | 'engineLabel' | 'licenseNote'> &
    Partial<Pick<ToolDefinition, 'description' | 'instructions' | 'faqs' | 'engineLabel' | 'licenseNote'>>
): ToolDefinition {
  const engines: Partial<Record<ToolCategoryId, string>> = {
    converters: 'js-yaml, marked, turndown & pure TS (local)',
    social: 'Pure TypeScript & localStorage (local)',
    generators: 'Pure TypeScript & Web Crypto (local)',
    finance: 'Pure TypeScript arithmetic (local)',
  };
  const licenses: Partial<Record<ToolCategoryId, string>> = {
    converters: 'MIT',
    social: 'Native browser API',
    generators: 'Native browser API',
    finance: 'Open-source arithmetic',
  };
  return {
    ...partial,
    description:
      partial.description ??
      `${partial.shortDesc} Runs 100% locally in your browser with zero uploads, no account required, and zero paid APIs.`,
    engineLabel: partial.engineLabel ?? engines[partial.category] ?? 'Browser-native (local)',
    licenseNote: partial.licenseNote ?? licenses[partial.category] ?? 'MIT / Native API',
    instructions:
      partial.instructions ??
      [
        partial.acceptsFiles
          ? 'Drop or upload a local file, or paste your text directly into the workspace.'
          : 'Enter your data or adjust the parameters shown above.',
        'Inspect the live converted output or calculated summary.',
        'Copy the output or download the generated file directly.',
      ],
    faqs:
      partial.faqs ??
      [
        {
          question: `Is ${partial.name} free and private?`,
          answer: 'Yes. It executes completely inside your browser tab without external servers, fees, or API keys.',
        },
        {
          question: 'Can I use the output commercially?',
          answer: 'Yes. All calculations, templates, and permissive open-source converters permit free commercial use.',
        },
      ],
  };
}

export const TOOLS_BATCH_2: ToolDefinition[] = [
  // ========== FILE CONVERTERS (12) ==========
  mk({ id: 'csv-to-json', slug: 'csv-to-json', name: 'CSV to JSON Converter', shortDesc: 'Convert CSV spreadsheets or pasted rows into clean formatted JSON arrays locally.', category: 'converters', keywords: ['csv', 'json', 'convert', 'data'], popular: true, recent: true, acceptsFiles: true, related: ['json-to-csv', 'excel-to-csv', 'csv-to-excel', 'json-formatter'] }),
  mk({ id: 'json-to-csv', slug: 'json-to-csv', name: 'JSON to CSV Converter', shortDesc: 'Transform JSON arrays of objects into downloadable RFC-4180 CSV tables.', category: 'converters', keywords: ['json', 'csv', 'export', 'table'], popular: true, recent: true, acceptsFiles: true, related: ['csv-to-json', 'csv-to-excel', 'json-formatter', 'sample-json-generator'] }),
  mk({ id: 'json-to-xml', slug: 'json-to-xml', name: 'JSON to XML Converter', shortDesc: 'Convert nested JSON objects and arrays into clean indented XML markup.', category: 'converters', keywords: ['json', 'xml', 'convert'], recent: true, related: ['xml-to-json', 'xml-formatter', 'json-formatter', 'json-to-yaml'] }),
  mk({ id: 'xml-to-json', slug: 'xml-to-json', name: 'XML to JSON Converter', shortDesc: 'Parse valid XML trees into structured JSON using browser-native DOMParser.', category: 'converters', keywords: ['xml', 'json', 'parse', 'convert'], recent: true, related: ['json-to-xml', 'xml-formatter', 'json-validator', 'yaml-to-json'] }),
  mk({ id: 'json-to-yaml', slug: 'json-to-yaml', name: 'JSON to YAML Converter', shortDesc: 'Convert JSON payloads into human-readable YAML using js-yaml (MIT).', category: 'converters', keywords: ['json', 'yaml', 'yml', 'config'], popular: true, recent: true, related: ['yaml-to-json', 'json-formatter', 'json-to-xml', 'json-validator'] }),
  mk({ id: 'yaml-to-json', slug: 'yaml-to-json', name: 'YAML to JSON Converter', shortDesc: 'Validate and convert YAML configuration files into strict formatted JSON.', category: 'converters', keywords: ['yaml', 'yml', 'json', 'parse'], recent: true, related: ['json-to-yaml', 'json-validator', 'json-formatter', 'xml-to-json'] }),
  mk({ id: 'markdown-to-html', slug: 'markdown-to-html', name: 'Markdown to HTML Converter', shortDesc: 'Compile Markdown documents into sanitized HTML using marked (MIT) with live preview.', category: 'converters', keywords: ['markdown', 'html', 'md', 'render'], popular: true, recent: true, related: ['html-to-markdown', 'text-to-word', 'html-formatter', 'word-editor'] }),
  mk({ id: 'html-to-markdown', slug: 'html-to-markdown', name: 'HTML to Markdown Converter', shortDesc: 'Convert pasted HTML snippets cleanly into Markdown syntax using turndown (MIT).', category: 'converters', keywords: ['html', 'markdown', 'md', 'convert'], recent: true, related: ['markdown-to-html', 'html-to-txt', 'html-formatter', 'word-to-text'] }),
  mk({ id: 'txt-to-html', slug: 'txt-to-html', name: 'TXT to HTML Converter', shortDesc: 'Wrap plain text paragraphs and line breaks into clean, escaped semantic HTML.', category: 'converters', keywords: ['txt', 'text', 'html', 'escape'], recent: true, related: ['html-to-txt', 'markdown-to-html', 'html-boilerplate-generator', 'html-formatter'] }),
  mk({ id: 'html-to-txt', slug: 'html-to-txt', name: 'HTML to TXT Converter', shortDesc: 'Strip HTML tags and scripts safely to extract readable plain text via DOMParser.', category: 'converters', keywords: ['html', 'txt', 'strip tags', 'plain text'], recent: true, related: ['txt-to-html', 'html-to-markdown', 'text-cleaner', 'word-counter'] }),
  mk({ id: 'vtt-to-srt', slug: 'vtt-to-srt', name: 'VTT to SRT Subtitle Converter', shortDesc: 'Convert WebVTT (.vtt) caption files cleanly into SubRip (.srt) timestamps and numbering.', category: 'converters', keywords: ['vtt', 'srt', 'subtitles', 'captions'], acceptsFiles: true, recent: true, related: ['srt-to-vtt', 'text-cleaner', 'video-trimmer', 'video-metadata-viewer'] }),
  mk({ id: 'srt-to-vtt', slug: 'srt-to-vtt', name: 'SRT to VTT Subtitle Converter', shortDesc: 'Convert SubRip (.srt) subtitle files into browser-ready WebVTT (.vtt) captions.', category: 'converters', keywords: ['srt', 'vtt', 'webvtt', 'captions'], acceptsFiles: true, recent: true, related: ['vtt-to-srt', 'text-cleaner', 'video-compressor', 'video-metadata-viewer'] }),

  // ========== SOCIAL MEDIA TOOLS (11; UTM links to utm-url-builder) ==========
  mk({ id: 'social-image-dimensions', slug: 'social-image-dimensions', name: 'Social Media Image Dimension Checker', shortDesc: 'Upload an image to verify exact pixel fit against Instagram, YouTube, X, LinkedIn, and TikTok specs.', category: 'social', keywords: ['social media', 'dimensions', 'aspect ratio', 'sizes'], acceptsFiles: true, popular: true, recent: true, related: ['image-dimension-checker', 'image-cropper', 'instagram-post-preview', 'youtube-thumbnail-preview'] }),
  mk({ id: 'instagram-post-preview', slug: 'instagram-post-preview', name: 'Instagram Post Preview', shortDesc: 'Preview uploaded photos with handle, caption, and hashtags inside a clean feed card mockup.', category: 'social', keywords: ['instagram', 'mockup', 'preview', 'feed'], acceptsFiles: true, recent: true, related: ['instagram-bio-counter', 'hashtag-organizer', 'caption-formatter', 'social-image-dimensions'] }),
  mk({ id: 'instagram-bio-counter', slug: 'instagram-bio-counter', name: 'Instagram Bio Character Counter', shortDesc: 'Draft bios against the 150-character limit with live remaining counts and line-break preview.', category: 'social', keywords: ['instagram bio', 'character counter', '150'], recent: true, related: ['social-post-counter', 'instagram-post-preview', 'caption-formatter', 'character-counter'] }),
  mk({ id: 'youtube-thumbnail-preview', slug: 'youtube-thumbnail-preview', name: 'YouTube Thumbnail Preview', shortDesc: 'Test uploaded 16:9 thumbnails with title truncation and duration badge on desktop/mobile cards.', category: 'social', keywords: ['youtube', 'thumbnail', 'preview', '16:9'], acceptsFiles: true, popular: true, recent: true, related: ['youtube-title-counter', 'social-image-dimensions', 'image-cropper', 'image-resizer'] }),
  mk({ id: 'youtube-title-counter', slug: 'youtube-title-counter', name: 'YouTube Title Character Counter', shortDesc: 'Check video titles against YouTube 100-char limit and 60–70 char optimal display length.', category: 'social', keywords: ['youtube title', 'character counter', 'seo'], recent: true, related: ['youtube-thumbnail-preview', 'seo-title-generator', 'serp-snippet-preview', 'character-counter'] }),
  mk({ id: 'hashtag-organizer', slug: 'hashtag-organizer', name: 'Hashtag Organizer', shortDesc: 'Deduplicate, normalize, sort, and group hashtags into ready-to-copy blocks.', category: 'social', keywords: ['hashtags', 'dedupe', 'sort', 'tags'], recent: true, related: ['hashtag-randomizer', 'caption-formatter', 'instagram-post-preview', 'remove-duplicate-lines'] }),
  mk({ id: 'hashtag-randomizer', slug: 'hashtag-randomizer', name: 'Hashtag Randomizer', shortDesc: 'Shuffle hashtag collections fairly and pick a clean subset of N tags for each post.', category: 'social', keywords: ['hashtags', 'shuffle', 'random'], recent: true, related: ['hashtag-organizer', 'caption-formatter', 'social-post-counter', 'random-decision-maker'] }),
  mk({ id: 'caption-formatter', slug: 'caption-formatter', name: 'Social Media Caption Formatter', shortDesc: 'Add clean invisible spacing, preserve paragraph breaks, and copy formatted captions.', category: 'social', keywords: ['caption', 'instagram', 'line break', 'formatter'], recent: true, related: ['hashtag-organizer', 'social-post-counter', 'instagram-bio-counter', 'text-cleaner'] }),
  mk({ id: 'social-post-counter', slug: 'social-post-counter', name: 'Social Media Post Character Counter', shortDesc: 'Compare your draft length simultaneously against X, LinkedIn, Instagram, Threads, and YouTube.', category: 'social', keywords: ['character limit', 'x', 'linkedin', 'threads'], recent: true, related: ['instagram-bio-counter', 'youtube-title-counter', 'character-counter', 'word-counter'] }),
  mk({ id: 'social-calendar', slug: 'social-calendar', name: 'Social Media Calendar', shortDesc: 'Plan posts by date, platform, status, and caption with localStorage persistence and CSV export.', category: 'social', keywords: ['calendar', 'content plan', 'schedule', 'social'], recent: true, related: ['daily-planner', 'utm-url-builder', 'caption-formatter', 'hashtag-organizer'] }),
  mk({ id: 'social-profile-links', slug: 'social-profile-links', name: 'Social Media Profile Link Generator', shortDesc: 'Turn handles into clean verified profile URLs across YouTube, X, Instagram, LinkedIn, GitHub, and TikTok.', category: 'social', keywords: ['profile links', 'urls', 'handles', 'social'], recent: true, related: ['utm-url-builder', 'url-qr-generator', 'whatsapp-qr-generator', 'slug-generator'] }),

  // ========== BUSINESS & FINANCE TOOLS (11; skips profit-margin-calculator, invoice-maker, vat-calculator, discount-calculator) ==========
  mk({ id: 'profit-calculator', slug: 'profit-calculator', name: 'Profit Calculator', shortDesc: 'Compute gross profit, net profit, margin, and return from revenue, COGS, and expenses.', category: 'finance', keywords: ['profit', 'revenue', 'cogs', 'net'], popular: true, recent: true, related: ['profit-margin-calculator', 'markup-calculator', 'break-even-calculator', 'roi-calculator'] }),
  mk({ id: 'roi-calculator', slug: 'roi-calculator', name: 'ROI Calculator', shortDesc: 'Calculate Return on Investment percentage, net gain, and annualized ROI.', category: 'finance', keywords: ['roi', 'return', 'investment', 'gain'], popular: true, recent: true, related: ['investment-return-calculator', 'profit-calculator', 'compound-interest-calculator', 'break-even-calculator'] }),
  mk({ id: 'break-even-calculator', slug: 'break-even-calculator', name: 'Break-Even Calculator', shortDesc: 'Find the exact unit count and revenue needed to cover fixed and variable costs.', category: 'finance', keywords: ['break even', 'fixed cost', 'variable', 'units'], recent: true, related: ['profit-calculator', 'business-revenue-calculator', 'profit-margin-calculator', 'markup-calculator'] }),
  mk({ id: 'budget-planner', slug: 'budget-planner', name: 'Budget Planner', shortDesc: 'Allocate monthly income across expense categories and save your budget privately in localStorage.', category: 'finance', keywords: ['budget', 'income', 'savings', 'planner'], recent: true, related: ['expense-tracker', 'cash-flow-calculator', 'personal-budget-checklist', 'salary-calculator'] }),
  mk({ id: 'expense-tracker', slug: 'expense-tracker', name: 'Expense Tracker', shortDesc: 'Log income and expense entries locally with category totals and CSV export.', category: 'finance', keywords: ['expenses', 'ledger', 'tracker', 'offline'], recent: true, related: ['budget-planner', 'daily-expense-planner', 'cash-flow-calculator', 'csv-to-excel'] }),
  mk({ id: 'cash-flow-calculator', slug: 'cash-flow-calculator', name: 'Cash Flow Calculator', shortDesc: 'Track operating inflows minus outflows to see net monthly cash position and runway.', category: 'finance', keywords: ['cash flow', 'inflow', 'outflow', 'runway'], recent: true, related: ['budget-planner', 'expense-tracker', 'profit-calculator', 'business-revenue-calculator'] }),
  mk({ id: 'salary-calculator', slug: 'salary-calculator', name: 'Salary Calculator', shortDesc: 'Convert pay seamlessly between hourly, daily, weekly, biweekly, monthly, and annual amounts.', category: 'finance', keywords: ['salary', 'hourly', 'annual', 'pay'], popular: true, recent: true, related: ['commission-calculator', 'budget-planner', 'percentage-calculator', 'working-days-calculator'] }),
  mk({ id: 'commission-calculator', slug: 'commission-calculator', name: 'Commission Calculator', shortDesc: 'Calculate sales commission earnings from base salary, revenue, and commission rate.', category: 'finance', keywords: ['commission', 'sales', 'bonus', 'rate'], recent: true, related: ['salary-calculator', 'profit-calculator', 'percentage-calculator', 'business-revenue-calculator'] }),
  mk({ id: 'business-revenue-calculator', slug: 'business-revenue-calculator', name: 'Business Revenue Calculator', shortDesc: 'Estimate monthly and annual revenue from units sold, average order value, and conversion rate.', category: 'finance', keywords: ['revenue', 'arr', 'mrr', 'sales'], recent: true, related: ['profit-calculator', 'break-even-calculator', 'roi-calculator', 'commission-calculator'] }),
  mk({ id: 'investment-return-calculator', slug: 'investment-return-calculator', name: 'Investment Return Calculator', shortDesc: 'Project future portfolio value using initial deposit, monthly contributions, and assumed annual rate.', category: 'finance', keywords: ['investment', 'return', 'portfolio', 'projection'], recent: true, related: ['compound-interest-calculator', 'roi-calculator', 'loan-calculator', 'percentage-calculator'] }),
  mk({ id: 'markup-calculator', slug: 'markup-calculator', name: 'Markup Calculator', shortDesc: 'Calculate selling price, markup percentage, and equivalent gross margin from unit cost.', category: 'finance', keywords: ['markup', 'cost', 'pricing', 'margin'], recent: true, related: ['profit-margin-calculator', 'profit-calculator', 'discount-calculator', 'vat-calculator'] }),

  // ========== GENERATORS & UTILITIES (11; skips lorem-ipsum, uuid, password, robots-txt, xml-sitemap) ==========
  mk({ id: 'random-number-generator', slug: 'random-number-generator', name: 'Random Number Generator', shortDesc: 'Generate cryptographically random integers or decimals inside any range using Web Crypto.', category: 'generators', keywords: ['random', 'number', 'crypto', 'range'], popular: true, recent: true, related: ['random-number-picker', 'secure-random-number', 'random-token-generator', 'uuid-generator'] }),
  mk({ id: 'random-name-generator', slug: 'random-name-generator', name: 'Random Name Generator', shortDesc: 'Generate diverse fictional placeholder names for UI mockups, demos, and testing.', category: 'generators', keywords: ['random name', 'placeholder', 'mock', 'test'], recent: true, related: ['dummy-data-generator', 'test-email-generator', 'fake-address-generator', 'name-picker'] }),
  mk({ id: 'dummy-data-generator', slug: 'dummy-data-generator', name: 'Dummy Data Generator', shortDesc: 'Create fictional user records in JSON or CSV format using clearly labeled sample domains.', category: 'generators', keywords: ['dummy data', 'mock', 'fake users', 'json', 'csv'], popular: true, recent: true, related: ['sample-json-generator', 'sample-csv-generator', 'test-email-generator', 'fake-address-generator'] }),
  mk({ id: 'test-email-generator', slug: 'test-email-generator', name: 'Test Email Generator', shortDesc: 'Generate clearly fictional @example.com / .test email addresses for QA and form validation.', category: 'generators', keywords: ['test email', 'example.com', 'qa', 'mock'], recent: true, related: ['dummy-data-generator', 'fake-address-generator', 'random-name-generator', 'uuid-generator'] }),
  mk({ id: 'fake-address-generator', slug: 'fake-address-generator', name: 'Fictional Address Generator', shortDesc: 'Produce clearly fictional street addresses for software testing and form layout previews.', category: 'generators', keywords: ['fake address', 'mock address', 'qa', 'test'], recent: true, related: ['dummy-data-generator', 'test-email-generator', 'random-name-generator', 'sample-json-generator'] }),
  mk({ id: 'sample-csv-generator', slug: 'sample-csv-generator', name: 'Sample CSV Generator', shortDesc: 'Generate downloadable test CSV datasets with configurable column counts and row lengths.', category: 'generators', keywords: ['sample csv', 'mock csv', 'test data'], recent: true, related: ['sample-json-generator', 'dummy-data-generator', 'csv-to-json', 'csv-to-excel'] }),
  mk({ id: 'sample-json-generator', slug: 'sample-json-generator', name: 'Sample JSON Generator', shortDesc: 'Generate clean structured mock JSON arrays ready for API mocking and table testing.', category: 'generators', keywords: ['sample json', 'mock json', 'test'], recent: true, related: ['sample-csv-generator', 'dummy-data-generator', 'json-formatter', 'json-to-csv'] }),
  mk({ id: 'barcode-label-generator', slug: 'barcode-label-generator', name: 'Barcode Label Generator', shortDesc: 'Design printable barcode labels with SKU, product title, price, and SVG/PNG export.', category: 'generators', keywords: ['barcode label', 'sku', 'price tag', 'print'], recent: true, related: ['barcode-generator', 'batch-qr-generator', 'barcode-reader', 'qr-code-generator'] }),
  mk({ id: 'checklist-generator', slug: 'checklist-generator', name: 'Checklist Generator', shortDesc: 'Pick from launch, QA, travel, or meeting templates to export Markdown or printable checklists.', category: 'generators', keywords: ['checklist', 'template', 'markdown', 'print'], recent: true, related: ['checklist-maker', 'packing-checklist', 'personal-budget-checklist', 'todo-list'] }),
  mk({ id: 'html-boilerplate-generator', slug: 'html-boilerplate-generator', name: 'HTML Boilerplate Generator', shortDesc: 'Generate clean semantic HTML5 starter templates with optional SEO, Open Graph, and dark mode tags.', category: 'generators', keywords: ['html5', 'boilerplate', 'starter', 'template'], recent: true, related: ['css-reset-generator', 'meta-tags-generator', 'html-formatter', 'open-graph-generator'] }),
  mk({ id: 'css-reset-generator', slug: 'css-reset-generator', name: 'CSS Reset Generator', shortDesc: 'Customize a modern lightweight CSS reset (box-sizing, typography, reduced-motion, forms).', category: 'generators', keywords: ['css reset', 'normalize', 'stylesheet', 'starter'], recent: true, related: ['html-boilerplate-generator', 'css-formatter', 'css-button-generator', 'css-glass-generator'] }),
];
