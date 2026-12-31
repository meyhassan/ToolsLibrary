import React, { useEffect, useMemo, useRef, useState } from 'react';
import { diffLines, diffWords } from 'diff';
import { Copy, Download, Trash2 } from 'lucide-react';
import { copyToClipboard, downloadText, validateFile } from '../../lib/fileUtils';
import { extractTextFromPdf } from '../../lib/pdfEngine';
import {
  DropZone,
  InlineAlert,
  ProgressBar,
  accentBtnClass,
  inputClass,
  labelClass,
  secondaryBtnClass,
} from '../ui/ToolUI';

export function TextToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'word-counter':
    case 'character-counter':
    case 'sentence-counter':
    case 'paragraph-counter':
    case 'reading-time-calculator':
      return <TextMetricsTool focus={toolId} />;
    case 'text-case-converter':
    case 'uppercase-converter':
    case 'lowercase-converter':
    case 'title-case-converter':
      return <CaseConverterTool preset={toolId} />;
    case 'remove-duplicate-lines':
      return <RemoveDuplicatesTool />;
    case 'remove-extra-spaces':
      return <RemoveExtraSpacesTool />;
    case 'text-cleaner':
      return <TextCleanerTool />;
    case 'text-reverser':
      return <TextReverserTool />;
    case 'text-sorter':
      return <TextSorterTool />;
    case 'text-diff-checker':
      return <TextDiffTool />;
    case 'lorem-ipsum-generator':
      return <LoremIpsumTool />;
    case 'slug-generator':
      return <SlugGeneratorTool />;
    case 'text-extractor':
      return <LocalTextExtractorTool />;
    default:
      return null;
  }
}

function CopyDownloadBar({ value, filename }: { value: string; filename: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={!value}
        onClick={async () => {
          if (await copyToClipboard(value)) {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
          }
        }}
        className={secondaryBtnClass}
      >
        <Copy className="h-3.5 w-3.5" />
        {copied ? 'Copied' : 'Copy'}
      </button>
      <button type="button" disabled={!value} onClick={() => downloadText(value, filename)} className={secondaryBtnClass}>
        <Download className="h-3.5 w-3.5" />
        Download .txt
      </button>
    </div>
  );
}

function TextMetricsTool({ focus }: { focus: string }) {
  const [text, setText] = useState('');
  const [wpm, setWpm] = useState(225);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const charsWithSpaces = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const avgWordLen = words > 0 ? (charsNoSpaces / words).toFixed(1) : '0.0';
    const avgSentenceLen = sentences > 0 ? (words / sentences).toFixed(1) : '0.0';
    const readMin = words / Math.max(80, wpm);
    const speakMin = words / 130;
    const fmtDuration = (min: number) => {
      if (words === 0) return '0 sec';
      const totalSec = Math.ceil(min * 60);
      if (totalSec < 60) return `${totalSec} sec`;
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return s > 0 ? `${m}m ${s}s` : `${m} min`;
    };
    return {
      words,
      charsWithSpaces,
      charsNoSpaces,
      sentences,
      paragraphs,
      lines,
      avgWordLen,
      avgSentenceLen,
      readingTime: fmtDuration(readMin),
      speakingTime: fmtDuration(speakMin),
    };
  }, [text, wpm]);

  const cards = [
    { label: 'Words', value: stats.words },
    { label: 'Characters', value: stats.charsWithSpaces },
    { label: 'No spaces', value: stats.charsNoSpaces },
    { label: 'Sentences', value: stats.sentences },
    { label: 'Paragraphs', value: stats.paragraphs },
    { label: 'Reading time', value: stats.readingTime },
    { label: 'Speaking time', value: stats.speakingTime },
    { label: 'Avg words/sentence', value: stats.avgSentenceLen },
  ];

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-stone-soft bg-ivory/60 px-3.5 py-3 dark:border-night-line dark:bg-night-raised/50">
            <p className="text-xs text-muted dark:text-stone-400">{c.label}</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink font-mono tabular-nums dark:text-stone-100">
              {c.value}
            </p>
          </div>
        ))}
      </div>
      {focus === 'reading-time-calculator' && (
        <div className="max-w-xs">
          <label htmlFor="wpm-slider" className={labelClass}>Reading speed: {wpm} words/min</label>
          <input id="wpm-slider" type="range" min={100} max={450} step={25} value={wpm} onChange={(e) => setWpm(Number(e.target.value))} className="w-full accent-vermilion" />
        </div>
      )}
      {focus === 'character-counter' && (
        <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono tabular-nums">
          {[
            ['SEO Title (60 chars)', 60],
            ['Meta Description (160 chars)', 160],
            ['Short Post (280 chars)', 280],
          ].map(([label, limit]) => {
            const pct = Math.min(100, (stats.charsWithSpaces / Number(limit)) * 100);
            const over = stats.charsWithSpaces > Number(limit);
            return (
              <div key={String(label)} className="rounded-lg border border-stone-soft p-3 dark:border-night-line">
                <div className="flex justify-between">
                  <span className="font-sans text-graphite dark:text-stone-300">{label}</span>
                  <span className={over ? 'text-vermilion font-semibold' : 'text-muted'}>
                    {stats.charsWithSpaces}/{limit}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-stone-soft dark:bg-night-line overflow-hidden">
                  <div className={`h-full ${over ? 'bg-vermilion' : 'bg-ink dark:bg-ivory'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="metrics-text" className="text-xs font-medium text-graphite dark:text-stone-300">Your text</label>
          {text && (
            <button type="button" onClick={() => setText('')} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink dark:text-stone-400">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
        <textarea
          id="metrics-text"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your article, essay, notes, or draft here..."
          className={`${inputClass} leading-relaxed`}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted font-mono tabular-nums">
          {stats.lines} lines · Avg word length {stats.avgWordLen} chars
        </span>
        <CopyDownloadBar value={text} filename="toolslibrary-text.txt" />
      </div>
    </div>
  );
}

const MINOR_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet']);

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .split(/(\s+)/)
    .map((token, idx, arr) => {
      if (/^\s+$/.test(token)) return token;
      const isFirst = idx === 0;
      const isLast = idx === arr.length - 1;
      if (!isFirst && !isLast && MINOR_WORDS.has(token)) return token;
      return token.charAt(0).toUpperCase() + token.slice(1);
    })
    .join('');
}

function CaseConverterTool({ preset }: { preset: string }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');

  const apply = (mode: string, source = input) => {
    switch (mode) {
      case 'upper':
        setOutput(source.toUpperCase());
        break;
      case 'lower':
        setOutput(source.toLowerCase());
        break;
      case 'title':
        setOutput(toTitleCase(source));
        break;
      case 'sentence':
        setOutput(
          source
            .toLowerCase()
            .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase())
        );
        break;
      case 'camel':
        setOutput(
          source
            .trim()
            .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase())
            .replace(/^[A-Z]/, (m) => m.toLowerCase())
        );
        break;
      case 'snake':
        setOutput(
          source
            .trim()
            .replace(/([a-z])([A-Z])/g, '$1_$2')
            .replace(/[^a-zA-Z0-9]+/g, '_')
            .replace(/^_|_$/g, '')
            .toLowerCase()
        );
        break;
      case 'kebab':
        setOutput(
          source
            .trim()
            .replace(/([a-z])([A-Z])/g, '$1-$2')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .toLowerCase()
        );
        break;
    }
  };

  useEffect(() => {
    if (!input) {
      setOutput('');
      return;
    }
    if (preset === 'uppercase-converter') apply('upper', input);
    else if (preset === 'lowercase-converter') apply('lower', input);
    else if (preset === 'title-case-converter') apply('title', input);
  }, [input, preset]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div>
        <label htmlFor="case-in" className={labelClass}>Input text</label>
        <textarea id="case-in" rows={6} className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type or paste text to transform..." />
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ['upper', 'UPPERCASE'],
          ['lower', 'lowercase'],
          ['title', 'Title Case'],
          ['sentence', 'Sentence case'],
          ['camel', 'camelCase'],
          ['snake', 'snake_case'],
          ['kebab', 'kebab-case'],
        ].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => apply(id)} className={secondaryBtnClass}>
            {lbl}
          </button>
        ))}
      </div>
      <div>
        <label htmlFor="case-out" className={labelClass}>Result</label>
        <textarea id="case-out" rows={6} readOnly className={inputClass} value={output} placeholder="Converted text appears here..." />
      </div>
      <CopyDownloadBar value={output} filename="toolslibrary-converted-case.txt" />
    </div>
  );
}

function RemoveDuplicatesTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [trimLines, setTrimLines] = useState(true);
  const [removed, setRemoved] = useState<number | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    try {
      workerRef.current = new Worker(new URL('../../workers/textWorker.ts', import.meta.url), { type: 'module' });
      workerRef.current.onmessage = (e: MessageEvent<{ result: string; removed: number }>) => {
        setOutput(e.data.result);
        setRemoved(e.data.removed);
      };
    } catch {
      workerRef.current = null;
    }
    return () => workerRef.current?.terminate();
  }, []);

  const run = () => {
    if (workerRef.current) {
      workerRef.current.postMessage({ id: Date.now(), type: 'dedupe', text: input, caseSensitive, trimLines });
      return;
    }
    const lines = input.split(/\r?\n/);
    const seen = new Set<string>();
    const kept: string[] = [];
    for (const line of lines) {
      const normalized = trimLines ? line.trim() : line;
      const key = caseSensitive ? normalized : normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(normalized);
      }
    }
    setOutput(kept.join('\n'));
    setRemoved(lines.length - kept.length);
  };

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="dd-in" className={labelClass}>Input lines</label>
          <textarea id="dd-in" rows={9} className={`${inputClass} font-mono text-xs`} value={input} onChange={(e) => setInput(e.target.value)} placeholder="One entry per line..." />
        </div>
        <div>
          <label htmlFor="dd-out" className={labelClass}>Unique lines</label>
          <textarea id="dd-out" rows={9} readOnly className={`${inputClass} font-mono text-xs`} value={output} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5 text-sm text-graphite dark:text-stone-300">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="accent-vermilion" />
          Case sensitive
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} className="accent-vermilion" />
          Trim spaces around lines
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={run} className={accentBtnClass}>Remove Duplicates</button>
          {removed !== null && (
            <span className="text-xs font-mono text-muted tabular-nums">Removed {removed} duplicate line(s)</span>
          )}
        </div>
        <CopyDownloadBar value={output} filename="toolslibrary-unique-lines.txt" />
      </div>
    </div>
  );
}

function RemoveExtraSpacesTool() {
  const [input, setInput] = useState('');
  const [collapseBreaks, setCollapseBreaks] = useState(true);
  const output = useMemo(() => {
    let s = input
      .replace(/[ \t]+/g, ' ')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .join('\n');
    if (collapseBreaks) s = s.replace(/\n{3,}/g, '\n\n');
    return s.trim();
  }, [input, collapseBreaks]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="sp-in" className={labelClass}>Messy text</label>
          <textarea id="sp-in" rows={9} className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste text with double spaces, tabs, or blank lines..." />
        </div>
        <div>
          <label htmlFor="sp-out" className={labelClass}>Cleaned text</label>
          <textarea id="sp-out" rows={9} readOnly className={inputClass} value={output} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300 cursor-pointer">
          <input type="checkbox" checked={collapseBreaks} onChange={(e) => setCollapseBreaks(e.target.checked)} className="accent-vermilion" />
          Collapse multiple blank lines
        </label>
        <CopyDownloadBar value={output} filename="toolslibrary-trimmed.txt" />
      </div>
    </div>
  );
}

function TextCleanerTool() {
  const [input, setInput] = useState('');
  const [stripHtml, setStripHtml] = useState(true);
  const [smartQuotes, setSmartQuotes] = useState(true);
  const [normalizeSpaces, setNormalizeSpaces] = useState(true);
  const [removeEmptyLines, setRemoveEmptyLines] = useState(false);

  const output = useMemo(() => {
    let s = input;
    if (stripHtml) {
      const doc = new DOMParser().parseFromString(s, 'text/html');
      s = doc.body.textContent ?? '';
    }
    if (smartQuotes) {
      s = s
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2026/g, '...');
    }
    if (normalizeSpaces) {
      s = s.replace(/[ \t]+/g, ' ').split(/\r?\n/).map((l) => l.trim()).join('\n');
    }
    if (removeEmptyLines) {
      s = s.split(/\r?\n/).filter((l) => l.trim().length > 0).join('\n');
    }
    return s.trim();
  }, [input, stripHtml, smartQuotes, normalizeSpaces, removeEmptyLines]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap gap-5 text-sm text-graphite dark:text-stone-300">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={stripHtml} onChange={(e) => setStripHtml(e.target.checked)} className="accent-vermilion" />
          Strip HTML tags
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={smartQuotes} onChange={(e) => setSmartQuotes(e.target.checked)} className="accent-vermilion" />
          Straighten smart quotes
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={normalizeSpaces} onChange={(e) => setNormalizeSpaces(e.target.checked)} className="accent-vermilion" />
          Normalize whitespace
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={removeEmptyLines} onChange={(e) => setRemoveEmptyLines(e.target.checked)} className="accent-vermilion" />
          Remove blank lines
        </label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={9} className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste HTML snippets, formatted email text, or messy copy..." />
        <textarea rows={9} readOnly className={inputClass} value={output} />
      </div>
      <CopyDownloadBar value={output} filename="toolslibrary-cleaned.txt" />
    </div>
  );
}

function TextReverserTool() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'chars' | 'words' | 'lines' | 'each-line'>('chars');

  const output = useMemo(() => {
    if (mode === 'chars') return Array.from(input).reverse().join('');
    if (mode === 'words') return input.split(/(\s+)/).reverse().join('');
    if (mode === 'lines') return input.split(/\r?\n/).reverse().join('\n');
    return input.split(/\r?\n/).map((l) => Array.from(l).reverse().join('')).join('\n');
  }, [input, mode]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="inline-flex flex-wrap rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
        {[
          ['chars', 'All characters'],
          ['words', 'Word order'],
          ['lines', 'Line order'],
          ['each-line', 'Each line'],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id as typeof mode)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === id ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={8} className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type or paste text to reverse..." />
        <textarea rows={8} readOnly className={inputClass} value={output} />
      </div>
      <CopyDownloadBar value={output} filename="toolslibrary-reversed.txt" />
    </div>
  );
}

function TextSorterTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    try {
      workerRef.current = new Worker(new URL('../../workers/textWorker.ts', import.meta.url), { type: 'module' });
      workerRef.current.onmessage = (e: MessageEvent<{ result: string }>) => setOutput(e.data.result);
    } catch {
      workerRef.current = null;
    }
    return () => workerRef.current?.terminate();
  }, []);

  const sort = (mode: 'asc' | 'desc' | 'length' | 'numeric' | 'unique' | 'reverse') => {
    if (workerRef.current) {
      workerRef.current.postMessage({ id: Date.now(), type: 'sort', text: input, mode });
      return;
    }
    const lines = input.split(/\r?\n/);
    if (mode === 'asc') setOutput([...lines].sort((a, b) => a.localeCompare(b)).join('\n'));
    if (mode === 'desc') setOutput([...lines].sort((a, b) => b.localeCompare(a)).join('\n'));
    if (mode === 'length') setOutput([...lines].sort((a, b) => a.length - b.length).join('\n'));
    if (mode === 'numeric') setOutput([...lines].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0)).join('\n'));
    if (mode === 'unique') setOutput(Array.from(new Set(lines)).join('\n'));
    if (mode === 'reverse') setOutput([...lines].reverse().join('\n'));
  };

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => sort('asc')} className={secondaryBtnClass}>A → Z</button>
        <button type="button" onClick={() => sort('desc')} className={secondaryBtnClass}>Z → A</button>
        <button type="button" onClick={() => sort('numeric')} className={secondaryBtnClass}>Numeric</button>
        <button type="button" onClick={() => sort('length')} className={secondaryBtnClass}>Shortest → Longest</button>
        <button type="button" onClick={() => sort('reverse')} className={secondaryBtnClass}>Reverse Order</button>
        <button type="button" onClick={() => sort('unique')} className={secondaryBtnClass}>Unique Only</button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={9} className={`${inputClass} font-mono text-xs`} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Enter one item per line..." />
        <textarea rows={9} readOnly className={`${inputClass} font-mono text-xs`} value={output} />
      </div>
      <CopyDownloadBar value={output} filename="toolslibrary-sorted.txt" />
    </div>
  );
}

function TextDiffTool() {
  const [original, setOriginal] = useState('ToolsLibrary processes files locally.\nNo external uploads.\nFree and open-source.');
  const [modified, setModified] = useState('ToolsLibrary processes all files locally in your browser.\nZero external uploads.\nFree and open-source.');
  const [mode, setMode] = useState<'lines' | 'words'>('lines');

  const parts = useMemo(() => {
    return mode === 'lines' ? diffLines(original, modified) : diffWords(original, modified);
  }, [original, modified, mode]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    parts.forEach((p) => {
      if (p.added) added += p.count ?? 1;
      if (p.removed) removed += p.count ?? 1;
    });
    return { added, removed };
  }, [parts]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
          <button type="button" onClick={() => setMode('lines')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${mode === 'lines' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>
            Line diff
          </button>
          <button type="button" onClick={() => setMode('words')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${mode === 'words' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>
            Word diff
          </button>
        </div>
        <div className="text-xs font-mono tabular-nums text-muted">
          <span className="text-olive font-semibold">+{stats.added} added</span> · <span className="text-vermilion font-semibold">−{stats.removed} removed</span>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="diff-a" className={labelClass}>Original text</label>
          <textarea id="diff-a" rows={7} className={`${inputClass} font-mono text-xs`} value={original} onChange={(e) => setOriginal(e.target.value)} />
        </div>
        <div>
          <label htmlFor="diff-b" className={labelClass}>Modified text</label>
          <textarea id="diff-b" rows={7} className={`${inputClass} font-mono text-xs`} value={modified} onChange={(e) => setModified(e.target.value)} />
        </div>
      </div>
      <div className="rounded-lg border border-stone-line bg-ivory/60 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words dark:border-night-line dark:bg-night/70">
        {parts.map((part, idx) => (
          <span
            key={idx}
            className={
              part.added
                ? 'bg-olive/20 text-ink underline decoration-olive dark:bg-olive/30 dark:text-stone-100'
                : part.removed
                ? 'bg-vermilion/20 text-red-900 line-through dark:bg-vermilion/30 dark:text-red-200'
                : 'text-graphite dark:text-stone-300'
            }
          >
            {part.value}
          </span>
        ))}
      </div>
    </div>
  );
}

const LOREM_SENTENCES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus, nulla gravida orci a odio nullam varius turpis et commodo pharetra.',
  'Vestibulum sed diam eget orci euismod egestas, integer in mauris sed nisl sagittis congue.',
  'Mauris nec velit sit amet magna pulvinar aliquam, donec a mauris ut sapien mollis gravida.',
  'Phasellus ultrices nulla quis nibh, quisque a lectus donec consectetuer ligula vulputate sem tristique.',
];

function LoremIpsumTool() {
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);

  const output = useMemo(() => {
    const safe = Math.max(1, Math.min(unit === 'words' ? 500 : 25, count));
    if (unit === 'paragraphs') {
      return Array.from({ length: safe }, (_, i) =>
        [0, 1, 2, 3].map((j) => LOREM_SENTENCES[(i * 2 + j) % LOREM_SENTENCES.length]).join(' ')
      ).join('\n\n');
    }
    if (unit === 'sentences') {
      return Array.from({ length: safe }, (_, i) => LOREM_SENTENCES[i % LOREM_SENTENCES.length]).join(' ');
    }
    const pool = LOREM_SENTENCES.join(' ').replace(/[.,]/g, '').split(/\s+/);
    return Array.from({ length: safe }, (_, i) => pool[i % pool.length]).join(' ');
  }, [unit, count]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2 max-w-md">
        <div>
          <label htmlFor="lor-unit" className={labelClass}>Generate</label>
          <select id="lor-unit" className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>
        <div>
          <label htmlFor="lor-cnt" className={labelClass}>Count</label>
          <input id="lor-cnt" type="number" min={1} max={unit === 'words' ? 500 : 25} className={inputClass} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
        </div>
      </div>
      <textarea readOnly rows={9} value={output} className={`${inputClass} leading-relaxed`} />
      <CopyDownloadBar value={output} filename="lorem-ipsum.txt" />
    </div>
  );
}

function SlugGeneratorTool() {
  const [input, setInput] = useState('Building Zero-Cost Browser Tools in 2026!');
  const [sep, setSep] = useState('-');
  const [lower, setLower] = useState(true);

  const slug = useMemo(() => {
    let s = input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, sep);
    if (lower) s = s.toLowerCase();
    return s;
  }, [input, sep, lower]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div>
        <label htmlFor="slug-in" className={labelClass}>Article title or phrase</label>
        <input id="slug-in" className={inputClass} value={input} onChange={(e) => setInput(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-medium text-graphite dark:text-stone-300">
          <span>Separator:</span>
          {['-', '_'].map((s) => (
            <button key={s} type="button" onClick={() => setSep(s)} className={`rounded border px-2.5 py-1 font-mono ${sep === s ? 'border-vermilion bg-vermilion/10 text-ink dark:text-white' : 'border-stone-line dark:border-night-line'}`}>
              {s === '-' ? 'hyphen (-)' : 'underscore (_)'}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300 cursor-pointer">
          <input type="checkbox" checked={lower} onChange={(e) => setLower(e.target.checked)} className="accent-vermilion" />
          Lowercase
        </label>
      </div>
      <div className="rounded-lg border border-stone-line bg-ivory/70 px-4 py-3 font-mono text-sm text-ink break-all dark:border-night-line dark:bg-night-raised">
        {slug || '(empty)'}
      </div>
      <CopyDownloadBar value={slug} filename="slug.txt" />
    </div>
  );
}

function LocalTextExtractorTool() {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, {
      maxMB: 40,
      allowedTypes: ['text/*', 'application/pdf', 'application/json', 'application/xml'],
      allowedExtensions: ['.txt', '.md', '.csv', '.json', '.html', '.htm', '.xml', '.log', '.pdf'],
    });
    if (err) return setError(err);
    setError(null);
    setFileName(f.name);
    try {
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        const extracted = await extractTextFromPdf(f, (p, m) => setProgress({ percent: p, message: m }));
        setText(extracted);
      } else {
        const raw = await f.text();
        if (f.name.toLowerCase().endsWith('.html') || f.name.toLowerCase().endsWith('.htm')) {
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          setText((doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim());
        } else {
          setText(raw);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to extract text from this file.');
    } finally {
      window.setTimeout(() => setProgress(null), 400);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,.txt,.md,.csv,.json,.html,.htm,.xml,.log"
        label="Drop a local PDF, TXT, MD, CSV, HTML, JSON, or XML file"
        hint="Extracts readable plain text locally with PDF.js and FileReader. Scanned image-only PDFs require OCR, which is excluded to avoid paid APIs."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {text && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <p className="text-xs font-mono text-muted">Extracted from {fileName}</p>
          <textarea readOnly rows={12} value={text} className={`${inputClass} font-mono text-xs leading-relaxed`} />
          <CopyDownloadBar value={text} filename={`${fileName.replace(/\.[^.]+$/, '')}-extracted.txt`} />
        </div>
      )}
    </div>
  );
}
