import type { ToolDefinition, ToolCategoryId } from './categories';

function mk(
  partial: Omit<ToolDefinition, 'description' | 'instructions' | 'faqs' | 'engineLabel' | 'licenseNote'> &
    Partial<Pick<ToolDefinition, 'description' | 'instructions' | 'faqs' | 'engineLabel' | 'licenseNote'>>
): ToolDefinition {
  const engines: Partial<Record<ToolCategoryId, string>> = {
    qr: 'qrcode (MIT), jsQR (Apache-2.0) & JsBarcode (MIT)',
    design: 'Pure TypeScript & CSS (local)',
    datetime: 'Browser Intl API (local)',
    productivity: 'Pure TypeScript & localStorage (local)',
  };
  const licenses: Partial<Record<ToolCategoryId, string>> = {
    qr: 'MIT / Apache-2.0',
    design: 'Native browser API',
    datetime: 'Native browser API',
    productivity: 'Native browser API',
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
          ? 'Upload or drop a local file into the workspace above.'
          : 'Configure your options or enter values in the controls above.',
        'Review the live output or preview directly in your browser.',
        'Copy, save locally, or download the finished result immediately.',
      ],
    faqs:
      partial.faqs ??
      [
        {
          question: `Is ${partial.name} completely free?`,
          answer: 'Yes. It runs client-side in your browser with zero fees, zero API keys, and no usage limits.',
        },
        {
          question: 'Is my data uploaded to any server?',
          answer: 'No. Everything stays inside your browser tab (or optional localStorage on your own device).',
        },
      ],
  };
}

export const TOOLS_BATCH_1: ToolDefinition[] = [
  // ========== QR & BARCODE TOOLS (11; qr-code-generator already exists) ==========
  mk({ id: 'url-qr-generator', slug: 'url-qr-generator', name: 'URL QR Code Generator', shortDesc: 'Generate clean, scannable PNG or SVG QR codes for any website URL.', category: 'qr', keywords: ['url', 'link', 'qr', 'website'], popular: true, recent: true, related: ['qr-code-generator', 'wifi-qr-generator', 'qr-code-reader', 'utm-url-builder'] }),
  mk({ id: 'wifi-qr-generator', slug: 'wifi-qr-generator', name: 'Wi-Fi QR Code Generator', shortDesc: 'Create scannable Wi-Fi login QR codes with SSID, password, and WPA/WEP encryption type.', category: 'qr', keywords: ['wifi', 'network', 'qr', 'password'], popular: true, recent: true, related: ['url-qr-generator', 'qr-code-generator', 'qr-code-reader', 'batch-qr-generator'] }),
  mk({ id: 'whatsapp-qr-generator', slug: 'whatsapp-qr-generator', name: 'WhatsApp QR Generator', shortDesc: 'Build a direct wa.me chat link QR code with phone number and optional pre-filled message.', category: 'qr', keywords: ['whatsapp', 'chat', 'phone', 'qr'], recent: true, related: ['phone-qr-generator', 'url-qr-generator', 'qr-code-generator', 'social-profile-links'] }),
  mk({ id: 'email-qr-generator', slug: 'email-qr-generator', name: 'Email QR Generator', shortDesc: 'Generate mailto: QR codes pre-populated with recipient, subject line, and body message.', category: 'qr', keywords: ['email', 'mailto', 'qr'], recent: true, related: ['phone-qr-generator', 'contact-qr-generator', 'qr-code-generator', 'url-qr-generator'] }),
  mk({ id: 'phone-qr-generator', slug: 'phone-qr-generator', name: 'Phone QR Generator', shortDesc: 'Create one-tap tel: QR codes for business cards, flyers, and support lines.', category: 'qr', keywords: ['phone', 'call', 'tel', 'qr'], recent: true, related: ['contact-qr-generator', 'whatsapp-qr-generator', 'email-qr-generator', 'qr-code-generator'] }),
  mk({ id: 'contact-qr-generator', slug: 'contact-qr-generator', name: 'Contact (vCard) QR Generator', shortDesc: 'Encode name, phone, email, company, and website into a standard vCard QR code.', category: 'qr', keywords: ['vcard', 'contact', 'business card', 'qr'], popular: true, recent: true, related: ['phone-qr-generator', 'email-qr-generator', 'url-qr-generator', 'qr-code-generator'] }),
  mk({ id: 'location-qr-generator', slug: 'location-qr-generator', name: 'Location (Geo) QR Generator', shortDesc: 'Encode latitude and longitude coordinates into a universal geo: QR code.', category: 'qr', keywords: ['location', 'gps', 'coordinates', 'geo', 'qr'], recent: true, related: ['url-qr-generator', 'contact-qr-generator', 'qr-code-generator', 'qr-code-reader'] }),
  mk({ id: 'qr-code-reader', slug: 'qr-code-reader', name: 'QR Code Reader', shortDesc: 'Decode QR codes from uploaded PNG/JPG/WebP images locally using jsQR (Apache-2.0).', category: 'qr', keywords: ['scan', 'read', 'decode', 'qr'], acceptsFiles: true, maxRecommendedSizeMB: 15, popular: true, recent: true, related: ['barcode-reader', 'qr-code-generator', 'url-qr-generator', 'wifi-qr-generator'] }),
  mk({ id: 'barcode-generator', slug: 'barcode-generator', name: 'Barcode Generator', shortDesc: 'Generate CODE128, EAN-13, UPC, CODE39, and ITF-14 barcodes as crisp SVG or PNG.', category: 'qr', keywords: ['barcode', 'ean13', 'upc', 'code128', 'svg'], popular: true, recent: true, related: ['barcode-reader', 'barcode-label-generator', 'qr-code-generator', 'batch-qr-generator'] }),
  mk({ id: 'barcode-reader', slug: 'barcode-reader', name: 'Barcode Reader', shortDesc: 'Read 1D/2D barcodes from local images using native BarcodeDetector API where supported (with honest fallback notice).', category: 'qr', keywords: ['scan barcode', 'decode barcode', 'ean', 'upc'], acceptsFiles: true, maxRecommendedSizeMB: 15, recent: true, related: ['qr-code-reader', 'barcode-generator', 'qr-code-generator', 'image-dimension-checker'] }),
  mk({ id: 'batch-qr-generator', slug: 'batch-qr-generator', name: 'Batch QR Generator', shortDesc: 'Enter multiple lines of text or URLs and export every QR code together inside one ZIP file.', category: 'qr', keywords: ['batch', 'bulk', 'zip', 'multiple', 'qr'], batchSupported: true, recent: true, related: ['url-qr-generator', 'qr-code-generator', 'barcode-label-generator', 'barcode-generator'] }),

  // ========== DESIGN & COLOR TOOLS (12; skips hex-to-rgb, rgb-to-hex, color-converter, image-color-picker, favicon-generator) ==========
  mk({ id: 'hsl-converter', slug: 'hsl-converter', name: 'HSL Color Converter', shortDesc: 'Convert HSL values to HEX, RGB, and CSS hsla() with live swatch preview.', category: 'design', keywords: ['hsl', 'color', 'css', 'convert'], recent: true, related: ['color-converter', 'cmyk-calculator', 'color-palette-generator', 'complementary-color-finder'] }),
  mk({ id: 'cmyk-calculator', slug: 'cmyk-calculator', name: 'CMYK Color Calculator', shortDesc: 'Convert RGB/HEX colors to print CMYK percentages and back in real time.', category: 'design', keywords: ['cmyk', 'print', 'color', 'convert'], recent: true, related: ['hsl-converter', 'color-converter', 'hex-to-rgb', 'color-palette-generator'] }),
  mk({ id: 'color-palette-generator', slug: 'color-palette-generator', name: 'Color Palette Generator', shortDesc: 'Build harmonious analogous, triadic, split-complementary, and monochrome color palettes.', category: 'design', keywords: ['palette', 'scheme', 'harmony', 'colors'], popular: true, recent: true, related: ['complementary-color-finder', 'gradient-generator', 'wcag-contrast-checker', 'hsl-converter'] }),
  mk({ id: 'gradient-generator', slug: 'gradient-generator', name: 'Gradient Generator', shortDesc: 'Design smooth linear and radial color gradients visually and copy ready-to-use CSS.', category: 'design', keywords: ['gradient', 'linear', 'radial', 'background'], recent: true, related: ['css-gradient-generator', 'color-palette-generator', 'css-glass-generator', 'css-box-shadow-generator'] }),
  mk({ id: 'css-gradient-generator', slug: 'css-gradient-generator', name: 'CSS Gradient Generator', shortDesc: 'Fine-tune multi-stop CSS linear, radial, and conic gradients with exact angle and stop positions.', category: 'design', keywords: ['css gradient', 'conic', 'stops', 'stylesheet'], recent: true, related: ['gradient-generator', 'css-button-generator', 'border-radius-generator', 'css-glass-generator'] }),
  mk({ id: 'color-contrast-checker', slug: 'color-contrast-checker', name: 'Color Contrast Checker', shortDesc: 'Measure exact foreground-to-background luminance contrast ratios with live typography preview.', category: 'design', keywords: ['contrast', 'ratio', 'accessibility', 'color'], popular: true, recent: true, related: ['wcag-contrast-checker', 'color-palette-generator', 'hsl-converter', 'complementary-color-finder'] }),
  mk({ id: 'wcag-contrast-checker', slug: 'wcag-contrast-checker', name: 'WCAG Contrast Checker', shortDesc: 'Verify AA and AAA readability compliance for normal text, large text, and UI components.', category: 'design', keywords: ['wcag', 'a11y', 'aa', 'aaa', 'contrast'], recent: true, related: ['color-contrast-checker', 'color-palette-generator', 'css-button-generator', 'color-converter'] }),
  mk({ id: 'complementary-color-finder', slug: 'complementary-color-finder', name: 'Complementary Color Finder', shortDesc: 'Discover exact opposite, split-complementary, and triadic color pairings for any base HEX.', category: 'design', keywords: ['complementary', 'opposite', 'color wheel', 'pairing'], recent: true, related: ['color-palette-generator', 'hsl-converter', 'color-contrast-checker', 'gradient-generator'] }),
  mk({ id: 'css-box-shadow-generator', slug: 'css-box-shadow-generator', name: 'CSS Box Shadow Generator', shortDesc: 'Adjust horizontal, vertical, blur, spread, opacity, and inset shadows with instant CSS copy.', category: 'design', keywords: ['box shadow', 'elevation', 'css', 'shadow'], popular: true, recent: true, related: ['border-radius-generator', 'css-glass-generator', 'css-button-generator', 'css-formatter'] }),
  mk({ id: 'border-radius-generator', slug: 'border-radius-generator', name: 'CSS Border Radius Generator', shortDesc: 'Customize uniform or per-corner rounded borders visually and export exact CSS code.', category: 'design', keywords: ['border radius', 'rounded', 'corners', 'css'], recent: true, related: ['css-box-shadow-generator', 'css-button-generator', 'css-glass-generator', 'css-gradient-generator'] }),
  mk({ id: 'css-button-generator', slug: 'css-button-generator', name: 'CSS Button Generator', shortDesc: 'Style accessible buttons with padding, font weight, radius, border, and hover CSS.', category: 'design', keywords: ['button', 'ui', 'css generator', 'hover'], recent: true, related: ['border-radius-generator', 'css-box-shadow-generator', 'wcag-contrast-checker', 'html-boilerplate-generator'] }),
  mk({ id: 'css-glass-generator', slug: 'css-glass-generator', name: 'CSS Glass Effect Generator', shortDesc: 'Create frosted glassmorphism cards using backdrop-filter blur, opacity, and border alpha.', category: 'design', keywords: ['glassmorphism', 'blur', 'backdrop-filter', 'css'], recent: true, related: ['css-gradient-generator', 'css-box-shadow-generator', 'border-radius-generator', 'css-button-generator'] }),

  // ========== DATE & TIME TOOLS (9; skips date-difference-calculator, time-calculator, timestamp-converter) ==========
  mk({ id: 'timezone-converter', slug: 'timezone-converter', name: 'Time Zone Converter', shortDesc: 'Convert meeting times across global IANA time zones using browser-native Intl data.', category: 'datetime', keywords: ['timezone', 'utc', 'gmt', 'convert time'], popular: true, recent: true, related: ['world-clock', 'time-difference-calculator', 'date-format-converter', 'timestamp-converter'] }),
  mk({ id: 'world-clock', slug: 'world-clock', name: 'World Clock', shortDesc: 'Monitor live local times across major global cities simultaneously with zero network calls.', category: 'datetime', keywords: ['world clock', 'cities', 'live time', 'zones'], popular: true, recent: true, related: ['timezone-converter', 'time-difference-calculator', 'stopwatch', 'countdown-timer'] }),
  mk({ id: 'countdown-timer', slug: 'countdown-timer', name: 'Countdown Timer', shortDesc: 'Set hours, minutes, and seconds for a clean local browser countdown with start, pause, and reset.', category: 'datetime', keywords: ['countdown', 'timer', 'alarm', 'clock'], recent: true, related: ['stopwatch', 'pomodoro-timer', 'exam-countdown', 'travel-countdown'] }),
  mk({ id: 'stopwatch', slug: 'stopwatch', name: 'Stopwatch', shortDesc: 'High-precision browser stopwatch with millisecond display and unlimited lap recording.', category: 'datetime', keywords: ['stopwatch', 'laps', 'chronometer', 'timer'], recent: true, related: ['countdown-timer', 'focus-timer', 'study-timer', 'time-calculator'] }),
  mk({ id: 'working-days-calculator', slug: 'working-days-calculator', name: 'Working Days Calculator', shortDesc: 'Count weekdays between two dates or project a target date by adding working days.', category: 'datetime', keywords: ['working days', 'weekdays', 'schedule', 'dates'], recent: true, related: ['business-days-calculator', 'date-difference-calculator', 'week-number-calculator', 'daily-planner'] }),
  mk({ id: 'business-days-calculator', slug: 'business-days-calculator', name: 'Business Days Calculator', shortDesc: 'Calculate business days excluding configurable weekends (Sat/Sun or Fri/Sat).', category: 'datetime', keywords: ['business days', 'weekend', 'deadline', 'calendar'], recent: true, related: ['working-days-calculator', 'date-difference-calculator', 'date-format-converter', 'leap-year-checker'] }),
  mk({ id: 'date-format-converter', slug: 'date-format-converter', name: 'Date Format Converter', shortDesc: 'Reformat any date into ISO-8601, RFC-2822, US/UK/EU, and Unix timestamp strings.', category: 'datetime', keywords: ['iso', 'date format', 'rfc', 'epoch'], recent: true, related: ['timestamp-converter', 'week-number-calculator', 'timezone-converter', 'leap-year-checker'] }),
  mk({ id: 'week-number-calculator', slug: 'week-number-calculator', name: 'ISO Week Number Calculator', shortDesc: 'Find the exact ISO-8601 week number, day of year, and quarter for any calendar date.', category: 'datetime', keywords: ['week number', 'iso 8601', 'quarter', 'day of year'], recent: true, related: ['leap-year-checker', 'working-days-calculator', 'date-format-converter', 'date-difference-calculator'] }),
  mk({ id: 'leap-year-checker', slug: 'leap-year-checker', name: 'Leap Year Checker', shortDesc: 'Check whether any year is a leap year and list nearby leap years with calendar rules.', category: 'datetime', keywords: ['leap year', 'february 29', 'calendar', 'year'], recent: true, related: ['week-number-calculator', 'date-difference-calculator', 'age-calculator', 'date-format-converter'] }),

  // ========== PRODUCTIVITY TOOLS (13) ==========
  mk({ id: 'todo-list', slug: 'todo-list', name: 'To-Do List', shortDesc: 'Organize tasks with priorities, completion tracking, and automatic localStorage persistence.', category: 'productivity', keywords: ['todo', 'tasks', 'list', 'offline'], popular: true, recent: true, related: ['local-task-tracker', 'daily-planner', 'checklist-maker', 'pomodoro-timer'] }),
  mk({ id: 'pomodoro-timer', slug: 'pomodoro-timer', name: 'Pomodoro Timer', shortDesc: 'Work in focused 25/5/15 intervals with automatic session counter and break reminders.', category: 'productivity', keywords: ['pomodoro', 'focus', 'timer', 'study'], popular: true, recent: true, related: ['focus-timer', 'study-timer', 'countdown-timer', 'todo-list'] }),
  mk({ id: 'focus-timer', slug: 'focus-timer', name: 'Focus Timer', shortDesc: 'Minimal deep-work timer with customizable session length and distraction-free display.', category: 'productivity', keywords: ['focus', 'deep work', 'timer', 'productivity'], recent: true, related: ['pomodoro-timer', 'study-timer', 'stopwatch', 'todo-list'] }),
  mk({ id: 'habit-tracker', slug: 'habit-tracker', name: 'Habit Tracker', shortDesc: 'Track daily habits across a 7-day grid stored privately inside your browser.', category: 'productivity', keywords: ['habits', 'streak', 'daily', 'tracker'], recent: true, related: ['daily-planner', 'learning-progress-tracker', 'todo-list', 'checklist-maker'] }),
  mk({ id: 'daily-planner', slug: 'daily-planner', name: 'Daily Planner', shortDesc: 'Structure top priorities, time blocks, and daily notes saved locally with zero accounts.', category: 'productivity', keywords: ['planner', 'schedule', 'time blocks', 'day'], recent: true, related: ['todo-list', 'notes-organizer', 'meeting-agenda-generator', 'habit-tracker'] }),
  mk({ id: 'notes-organizer', slug: 'notes-organizer', name: 'Notes Organizer', shortDesc: 'Create, search, tag, and export plain-text notes stored privately in localStorage.', category: 'productivity', keywords: ['notes', 'scratchpad', 'organizer', 'offline'], popular: true, recent: true, related: ['daily-planner', 'meeting-agenda-generator', 'checklist-maker', 'word-counter'] }),
  mk({ id: 'random-decision-maker', slug: 'random-decision-maker', name: 'Random Decision Maker', shortDesc: 'Enter competing choices and pick an unbiased random winner using Web Crypto entropy.', category: 'productivity', keywords: ['decision', 'picker', 'choice', 'random'], recent: true, related: ['name-picker', 'random-number-picker', 'random-number-generator', 'todo-list'] }),
  mk({ id: 'random-number-picker', slug: 'random-number-picker', name: 'Random Number Picker', shortDesc: 'Draw single or multiple unique random numbers within any custom min/max range.', category: 'productivity', keywords: ['random number', 'raffle', 'draw', 'picker'], recent: true, related: ['random-number-generator', 'name-picker', 'random-decision-maker', 'secure-random-number'] }),
  mk({ id: 'name-picker', slug: 'name-picker', name: 'Random Name Picker', shortDesc: 'Paste participant names to pick fair winners with optional removal between rounds.', category: 'productivity', keywords: ['name picker', 'raffle', 'winner', 'random'], recent: true, related: ['random-decision-maker', 'random-number-picker', 'random-name-generator', 'meeting-agenda-generator'] }),
  mk({ id: 'meeting-agenda-generator', slug: 'meeting-agenda-generator', name: 'Meeting Agenda Generator', shortDesc: 'Assemble structured agendas with durations, owners, and topics, then copy or download.', category: 'productivity', keywords: ['meeting', 'agenda', 'minutes', 'template'], recent: true, related: ['daily-planner', 'notes-organizer', 'checklist-maker', 'todo-list'] }),
  mk({ id: 'checklist-maker', slug: 'checklist-maker', name: 'Checklist Maker', shortDesc: 'Build reusable interactive checklists with progress tracking and Markdown export.', category: 'productivity', keywords: ['checklist', 'check', 'tasks', 'template'], recent: true, related: ['checklist-generator', 'packing-checklist', 'personal-budget-checklist', 'todo-list'] }),
  mk({ id: 'typing-speed-test', slug: 'typing-speed-test', name: 'Typing Speed Test', shortDesc: 'Measure live words per minute (WPM) and character accuracy right inside your browser.', category: 'productivity', keywords: ['typing', 'wpm', 'speed test', 'accuracy'], popular: true, recent: true, related: ['word-counter', 'reading-time-calculator', 'focus-timer', 'stopwatch'] }),
  mk({ id: 'local-task-tracker', slug: 'local-task-tracker', name: 'Local Task Tracker', shortDesc: 'Simple To-Do / Doing / Done Kanban tracker persisted privately in localStorage.', category: 'productivity', keywords: ['kanban', 'task tracker', 'board', 'offline'], recent: true, related: ['todo-list', 'daily-planner', 'learning-progress-tracker', 'notes-organizer'] }),
];
