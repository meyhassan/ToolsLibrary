import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2, Upload } from 'lucide-react';
import {
  InlineAlert,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import { copyToClipboard, downloadText, formatBytes } from '../../lib/fileUtils';
import { escapeHtml, escapeXml, sanitizeHtml } from '../../lib/safeHtml';
import {
  computeNumericStats,
  cryptoRandomInt,
  parseCsv,
  stringifyCsv,
  toMarkdownTable,
} from '../../lib/dataToolUtils';

const panelClass =
  'rounded-xl border border-stone-line bg-paper p-5 sm:p-6 dark:border-night-line dark:bg-night-surface';

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        }
      }}
      className={secondaryBtnClass}
      disabled={!text}
    >
      {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function StatRow({ items }: { items: { label: string; value: string; accent?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised"
        >
          <p className="text-xs text-muted">{it.label}</p>
          <p
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              it.accent ? 'text-vermilion' : 'text-ink dark:text-stone-100'
            }`}
          >
            {it.value}
          </p>
        </div>
      ))}
    </div>
  );
}

const SAMPLE_CSV = `month,sales,cost,region
Jan,4200,2600,North
Feb,5100,2950,North
Mar,4800,2800,South
Apr,6300,3400,East
May,5900,3200,West
Jun,7100,3750,North`;

const SAMPLE_CSV_B = `month,sales,cost,region
Jan,4200,2600,North
Feb,5400,3000,North
Mar,4800,2800,South
Jul,6800,3600,East`;

const CHART_COLORS = ['#D95738', '#202321', '#747A62', '#8B5E3C', '#4A6FA5', '#9C6644', '#588157'];

function buildSvgBar(title: string, labels: string[], values: number[], horizontal = false): string {
  const w = 640;
  const h = 340;
  const pad = { top: 44, right: 24, bottom: 52, left: horizontal ? 110 : 56 };
  const iw = w - pad.left - pad.right;
  const ih = h - pad.top - pad.bottom;
  const max = Math.max(1, ...values.map((v) => Math.max(0, v)));
  const count = Math.max(1, values.length);
  const bars = values
    .map((v, i) => {
      const lbl = escapeXml(labels[i] ?? `Item ${i + 1}`);
      const fill = CHART_COLORS[i % CHART_COLORS.length];
      if (horizontal) {
        const bh = (ih / count) * 0.65;
        const y = pad.top + (ih / count) * i + (ih / count - bh) / 2;
        const bw = (Math.max(0, v) / max) * iw;
        return `<text x="${pad.left - 8}" y="${y + bh / 2 + 4}" text-anchor="end" font-size="11" fill="#444A46">${lbl}</text><rect x="${pad.left}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${fill}"/><text x="${pad.left + bw + 6}" y="${y + bh / 2 + 4}" font-size="11" fill="#202321">${v}</text>`;
      }
      const bw = (iw / count) * 0.65;
      const x = pad.left + (iw / count) * i + (iw / count - bw) / 2;
      const bh = (Math.max(0, v) / max) * ih;
      const y = pad.top + ih - bh;
      return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${fill}"/><text x="${x + bw / 2}" y="${pad.top + ih + 16}" text-anchor="middle" font-size="11" fill="#444A46">${lbl}</text><text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="10" fill="#202321">${v}</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="font-family:sans-serif;background:#ffffff"><text x="${w / 2}" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#202321">${escapeXml(title)}</text><line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + ih}" stroke="#D8D4C9"/><line x1="${pad.left}" y1="${pad.top + ih}" x2="${pad.left + iw}" y2="${pad.top + ih}" stroke="#D8D4C9"/>${bars}</svg>`;
}

function buildSvgLine(title: string, labels: string[], values: number[]): string {
  const w = 640;
  const h = 340;
  const pad = { top: 44, right: 24, bottom: 52, left: 56 };
  const iw = w - pad.left - pad.right;
  const ih = h - pad.top - pad.bottom;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const span = Math.max(1e-6, max - min);
  const pts = values.map((v, i) => {
    const x = pad.left + (values.length > 1 ? (i / (values.length - 1)) * iw : iw / 2);
    const y = pad.top + ih - ((v - min) / span) * ih;
    return { x, y, v, label: labels[i] ?? String(i + 1) };
  });
  const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts
    .map(
      (p) =>
        `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#D95738"/><text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10" fill="#202321">${p.v}</text><text x="${p.x}" y="${pad.top + ih + 16}" text-anchor="middle" font-size="11" fill="#444A46">${escapeXml(p.label)}</text>`
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="font-family:sans-serif;background:#ffffff"><text x="${w / 2}" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#202321">${escapeXml(title)}</text><line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + ih}" stroke="#D8D4C9"/><line x1="${pad.left}" y1="${pad.top + ih}" x2="${pad.left + iw}" y2="${pad.top + ih}" stroke="#D8D4C9"/><polyline fill="none" stroke="#D95738" stroke-width="2.5" points="${poly}"/>${dots}</svg>`;
}

function buildSvgPie(title: string, labels: string[], values: number[], donut = false): string {
  const w = 640;
  const h = 320;
  const cx = 190;
  const cy = 170;
  const r = 105;
  const cleanVals = values.map((v) => Math.max(0, v));
  const total = cleanVals.reduce((a, b) => a + b, 0) || 1;
  let angle = -Math.PI / 2;
  const slices = cleanVals
    .map((v, i) => {
      const slice = (v / total) * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      angle += slice;
      const x2 = cx + r * Math.cos(angle);
      const y2 = cy + r * Math.sin(angle);
      const large = slice > Math.PI ? 1 : 0;
      const fill = CHART_COLORS[i % CHART_COLORS.length];
      const pct = ((v / total) * 100).toFixed(1);
      const path =
        cleanVals.length === 1
          ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
          : `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z" fill="${fill}" stroke="#fff" stroke-width="2"/>`;
      const ly = 78 + i * 24;
      const legend = `<rect x="340" y="${ly - 10}" width="12" height="12" rx="2" fill="${fill}"/><text x="360" y="${ly}" font-size="12" fill="#202321">${escapeXml(labels[i] ?? `Item ${i + 1}`)} — ${v} (${pct}%)</text>`;
      return path + legend;
    })
    .join('');
  const hole = donut ? `<circle cx="${cx}" cy="${cy}" r="${r * 0.52}" fill="#ffffff"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="font-family:sans-serif;background:#ffffff"><text x="${w / 2}" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#202321">${escapeXml(title)}</text>${slices}${hole}</svg>`;
}

function buildSvgScatter(title: string, points: [number, number][]): string {
  const w = 640;
  const h = 340;
  const pad = { top: 44, right: 28, bottom: 48, left: 56 };
  const iw = w - pad.left - pad.right;
  const ih = h - pad.top - pad.bottom;
  if (!points.length) return '';
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const sx = (x: number) => pad.left + ((x - minX) / Math.max(1e-6, maxX - minX)) * iw;
  const sy = (y: number) => pad.top + ih - ((y - minY) / Math.max(1e-6, maxY - minY)) * ih;

  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0, denX = 0, denY = 0;
  points.forEach(([x, y]) => {
    num += (x - meanX) * (y - meanY);
    denX += (x - meanX) ** 2;
    denY += (y - meanY) ** 2;
  });
  const slope = denX > 0 ? num / denX : 0;
  const intercept = meanY - slope * meanX;
  const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;

  const circles = points
    .map(([x, y]) => `<circle cx="${sx(x)}" cy="${sy(y)}" r="5" fill="#D95738" opacity="0.88"/>`)
    .join('');
  const line = `<line x1="${sx(minX)}" y1="${sy(slope * minX + intercept)}" x2="${sx(maxX)}" y2="${sy(slope * maxX + intercept)}" stroke="#202321" stroke-dasharray="5,4" stroke-width="1.5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="font-family:sans-serif;background:#ffffff"><text x="${w / 2}" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#202321">${escapeXml(title)} (r = ${r.toFixed(3)})</text><line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + ih}" stroke="#D8D4C9"/><line x1="${pad.left}" y1="${pad.top + ih}" x2="${pad.left + iw}" y2="${pad.top + ih}" stroke="#D8D4C9"/>${line}${circles}<text x="${pad.left}" y="${h - 14}" font-size="11" fill="#444A46">${minX}</text><text x="${w - pad.right}" y="${h - 14}" text-anchor="end" font-size="11" fill="#444A46">${maxX}</text></svg>`;
}

// ===========================================================================
// 1. DATA & ANALYTICS TOOLS (20)
// ===========================================================================

export function DataAnalyticsToolRouter({ toolId }: { toolId: string }) {
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [csvB, setCsvB] = useState(SAMPLE_CSV_B);
  const [jsonInput, setJsonInput] = useState(
    '[{"id":1,"name":"Ada","score":94,"active":true},{"id":2,"name":"Grace","score":98,"active":true},{"id":3,"name":"Linus","score":null,"active":false}]'
  );
  const [numList, setNumList] = useState('12, 18, 21, 21, 25, 30, 34, 41, 52');
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState(0);
  const [sortAsc, setSortAsc] = useState(true);
  const [filterCol, setFilterCol] = useState(1);
  const [filterOp, setFilterOp] = useState<'contains' | 'equals' | 'gt' | 'lt'>('gt');
  const [filterVal, setFilterVal] = useState('5000');
  const [keyCol, setKeyCol] = useState(0);
  const [sampleSize, setSampleSize] = useState(3);
  const [sampleSeedTick, setSampleSeedTick] = useState(0);
  const [chartType, setChartType] = useState<'bar' | 'hbar' | 'line' | 'pie' | 'donut'>(
    toolId === 'line-chart-generator' ? 'line' : toolId === 'pie-chart-generator' ? 'pie' : 'bar'
  );
  const [chartTitle, setChartTitle] = useState('Monthly Sales Overview');
  const [scatterText, setScatterText] = useState('1, 2.2\n2, 3.8\n3, 5.1\n4, 7.6\n5, 8.9\n6, 11.4');
  const [outFormat, setOutFormat] = useState<'csv' | 'tsv' | 'md' | 'json'>('md');
  const [estRows, setEstRows] = useState(100000);
  const [estCols, setEstCols] = useState(12);
  const [estBytes, setEstBytes] = useState(18);
  const [fillVal, setFillVal] = useState('');

  const parsed = useMemo(() => parseCsv(csv), [csv]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => setCsv(t)).catch(() => {});
  };

  if (toolId === 'csv-viewer') {
    const filtered = parsed.rows.filter((r) =>
      !search.trim() ? true : r.some((c) => c.toLowerCase().includes(search.toLowerCase()))
    );
    const sorted = [...filtered].sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      const cmp = !Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '' ? an - bn : av.localeCompare(bv);
      return sortAsc ? cmp : -cmp;
    });
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className={`${secondaryBtnClass} cursor-pointer`}>
            <Upload className="h-4 w-4" /> Open CSV/TSV file
            <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={handleFileUpload} />
          </label>
          <input className={`${inputClass} max-w-xs`} placeholder="Filter rows..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <textarea className={`${inputClass} h-28 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <p className="text-xs text-muted">Showing {Math.min(sorted.length, 200)} of {sorted.length} rows · {parsed.headers.length} columns (click header to sort)</p>
        <div className="overflow-x-auto rounded-lg border border-stone-line dark:border-night-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory dark:bg-night-raised">
              <tr>
                {parsed.headers.map((h, i) => (
                  <th
                    key={i}
                    onClick={() => {
                      if (sortCol === i) setSortAsc(!sortAsc);
                      else { setSortCol(i); setSortAsc(true); }
                    }}
                    className="cursor-pointer whitespace-nowrap border-b border-stone-line px-3 py-2 font-semibold dark:border-night-line"
                  >
                    {h || `Col ${i + 1}`} {sortCol === i ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-soft dark:divide-night-line">
              {sorted.slice(0, 200).map((r, ri) => (
                <tr key={ri}>
                  {parsed.headers.map((_, ci) => (
                    <td key={ci} className="whitespace-nowrap px-3 py-2 font-mono">{r[ci] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (toolId === 'csv-cleaner' || toolId === 'duplicate-row-remover') {
    const isDedupe = toolId === 'duplicate-row-remover';
    const cleanedRows = (() => {
      const base = parsed.rows
        .map((r) => r.map((c) => c.trim()))
        .filter((r) => r.some((c) => c !== ''));
      if (!isDedupe) return base;
      const seen = new Set<string>();
      return base.filter((r) => {
        const k = keyCol < 0 ? r.join('\u0000') : (r[keyCol] ?? '');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    })();
    const out = stringifyCsv(parsed.headers.map((h) => h.trim()), cleanedRows);
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={`${secondaryBtnClass} cursor-pointer w-fit`}>
          <Upload className="h-4 w-4" /> Load CSV file
          <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={handleFileUpload} />
        </label>
        <textarea className={`${inputClass} h-36 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        {isDedupe && (
          <div>
            <label className={labelClass}>Deduplicate by</label>
            <select className={`${inputClass} mt-1 max-w-xs`} value={keyCol} onChange={(e) => setKeyCol(Number(e.target.value))}>
              <option value={-1}>Entire row (exact match)</option>
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
            </select>
          </div>
        )}
        <StatRow
          items={[
            { label: 'Input rows', value: String(parsed.rows.length) },
            { label: 'Clean rows', value: String(cleanedRows.length) },
            { label: 'Removed', value: String(parsed.rows.length - cleanedRows.length), accent: true },
          ]}
        />
        <div className="flex gap-2">
          <CopyBtn text={out} />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(out, 'cleaned.csv', 'text/csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
        <textarea readOnly className={`${inputClass} h-36 font-mono text-xs bg-ivory/40`} value={out} />
      </div>
    );
  }

  if (toolId === 'csv-data-validator') {
    const emptyHeaders = parsed.headers.filter((h) => !h.trim()).length;
    const dupHeaders = parsed.headers.length - new Set(parsed.headers.map((h) => h.trim().toLowerCase())).size;
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-40 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <StatRow
          items={[
            { label: 'Columns', value: String(parsed.headers.length) },
            { label: 'Data rows', value: String(parsed.rows.length) },
            { label: 'Ragged rows', value: String(parsed.raggedRows.length), accent: parsed.raggedRows.length > 0 },
            { label: 'Unclosed quotes', value: parsed.unclosedQuote ? 'YES' : 'NO', accent: parsed.unclosedQuote },
          ]}
        />
        <InlineAlert tone={parsed.raggedRows.length === 0 && !parsed.unclosedQuote && emptyHeaders === 0 && dupHeaders === 0 ? 'success' : 'error'}>
          {parsed.raggedRows.length > 0
            ? `Column count mismatch on lines: ${parsed.raggedRows.slice(0, 12).join(', ')}. `
            : 'All rows match header column count. '}
          {emptyHeaders > 0 ? `${emptyHeaders} empty header(s). ` : ''}
          {dupHeaders > 0 ? `${dupHeaders} duplicate header(s). ` : ''}
          {parsed.unclosedQuote ? 'Unclosed double quote detected.' : ''}
        </InlineAlert>
      </div>
    );
  }

  if (toolId === 'csv-statistics-analyzer' || toolId === 'dataset-summary-generator' || toolId === 'missing-values-detector') {
    const missingTokens = new Set(['', 'null', 'nan', 'n/a', 'na', '-', 'undefined']);
    const profiles = parsed.headers.map((h, ci) => {
      const vals = parsed.rows.map((r) => (r[ci] ?? '').trim());
      const missing = vals.filter((v) => missingTokens.has(v.toLowerCase())).length;
      const unique = new Set(vals.filter((v) => !missingTokens.has(v.toLowerCase()))).size;
      const nums = vals.map((v) => Number(v)).filter((n, idx) => vals[idx] !== '' && Number.isFinite(n));
      const stats = nums.length >= 1 && nums.length >= vals.length - missing ? computeNumericStats(nums) : null;
      return { name: h || `Col ${ci + 1}`, missing, unique, stats };
    });
    const filledCsv = stringifyCsv(
      parsed.headers,
      parsed.rows.map((r) => r.map((c) => (missingTokens.has(c.trim().toLowerCase()) ? fillVal : c)))
    );
    const mdSummary = [
      `# Dataset Summary`,
      `Rows: ${parsed.rows.length} · Columns: ${parsed.headers.length}`,
      '',
      ...profiles.map((p) =>
        `- **${p.name}**: ${p.unique} unique, ${p.missing} missing${
          p.stats ? ` (min ${p.stats.min}, max ${p.stats.max}, mean ${p.stats.mean.toFixed(2)}, median ${p.stats.median.toFixed(2)})` : ' (text)'
        }`
      ),
    ].join('\n');

    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-36 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex flex-wrap gap-2 items-center">
          <CopyBtn text={mdSummary} label="Copy Markdown Profile" />
          {toolId === 'missing-values-detector' && (
            <>
              <input className={`${inputClass} max-w-[160px]`} placeholder="Fill blanks with..." value={fillVal} onChange={(e) => setFillVal(e.target.value)} />
              <button type="button" className={secondaryBtnClass} onClick={() => downloadText(filledCsv, 'filled.csv', 'text/csv')}>
                <Download className="h-4 w-4" /> Export Filled CSV
              </button>
            </>
          )}
        </div>
        <div className="overflow-x-auto rounded-lg border border-stone-line dark:border-night-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory dark:bg-night-raised">
              <tr>
                <th className="px-3 py-2">Column</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Unique</th>
                <th className="px-3 py-2">Missing</th>
                <th className="px-3 py-2">Min / Max / Mean / Median</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-soft dark:divide-night-line">
              {profiles.map((p) => (
                <tr key={p.name}>
                  <td className="px-3 py-2 font-semibold">{p.name}</td>
                  <td className="px-3 py-2 font-mono">{p.stats ? 'numeric' : 'text'}</td>
                  <td className="px-3 py-2 font-mono">{p.unique}</td>
                  <td className={`px-3 py-2 font-mono ${p.missing > 0 ? 'text-vermilion font-bold' : ''}`}>{p.missing}</td>
                  <td className="px-3 py-2 font-mono">
                    {p.stats ? `${p.stats.min} / ${p.stats.max} / ${p.stats.mean.toFixed(2)} / ${p.stats.median.toFixed(2)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (toolId === 'json-data-analyzer') {
    let summary: { count: number; keys: { key: string; present: number; types: string }[] } | null = null;
    let err = '';
    try {
      const obj = JSON.parse(jsonInput);
      const arr = Array.isArray(obj) ? obj : [obj];
      const map = new Map<string, { present: number; types: Set<string> }>();
      arr.forEach((row) => {
        if (row && typeof row === 'object') {
          Object.entries(row as Record<string, unknown>).forEach(([k, v]) => {
            const e = map.get(k) ?? { present: 0, types: new Set<string>() };
            e.present++;
            e.types.add(v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
            map.set(k, e);
          });
        }
      });
      summary = {
        count: arr.length,
        keys: Array.from(map.entries()).map(([key, v]) => ({ key, present: v.present, types: Array.from(v.types).join(', ') })),
      };
    } catch (e) {
      err = e instanceof Error ? e.message : 'Invalid JSON';
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-40 font-mono text-xs`} value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} />
        {err ? (
          <InlineAlert tone="error">{err}</InlineAlert>
        ) : (
          summary && (
            <div className="space-y-3">
              <StatRow items={[{ label: 'Records', value: String(summary.count) }, { label: 'Unique keys', value: String(summary.keys.length) }]} />
              <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
                {summary.keys.map((k) => (
                  <div key={k.key} className="flex flex-wrap justify-between gap-2 px-4 py-2 text-xs font-mono">
                    <span className="font-bold text-ink dark:text-stone-100">{k.key}</span>
                    <span className="text-muted">{k.types}</span>
                    <span>{k.present}/{summary.count} present</span>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </div>
    );
  }

  if (toolId === 'data-format-converter') {
    const out =
      outFormat === 'tsv'
        ? stringifyCsv(parsed.headers, parsed.rows, '\t')
        : outFormat === 'md'
        ? toMarkdownTable(parsed.headers, parsed.rows)
        : outFormat === 'json'
        ? JSON.stringify(
            parsed.rows.map((r) => Object.fromEntries(parsed.headers.map((h, i) => [h || `col_${i + 1}`, r[i] ?? '']))),
            null,
            2
          )
        : stringifyCsv(parsed.headers, parsed.rows, ',');
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {(['csv', 'tsv', 'md', 'json'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setOutFormat(f)} className={outFormat === f ? primaryBtnClass : secondaryBtnClass}>
              {f.toUpperCase()}
            </button>
          ))}
          <CopyBtn text={out} />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(out, `converted.${outFormat}`)}>
            <Download className="h-4 w-4" /> Download
          </button>
        </div>
        <textarea readOnly className={`${inputClass} h-44 font-mono text-xs bg-ivory/40`} value={out} />
      </div>
    );
  }

  if (toolId === 'data-comparison-tool') {
    const pa = parseCsv(csv);
    const pb = parseCsv(csvB);
    const mapA = new Map(pa.rows.map((r) => [r[keyCol] ?? '', r.join(',')]));
    const mapB = new Map(pb.rows.map((r) => [r[keyCol] ?? '', r.join(',')]));
    const added = pb.rows.filter((r) => !mapA.has(r[keyCol] ?? ''));
    const removed = pa.rows.filter((r) => !mapB.has(r[keyCol] ?? ''));
    const changed = pb.rows.filter((r) => {
      const k = r[keyCol] ?? '';
      return mapA.has(k) && mapA.get(k) !== r.join(',');
    });
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className={labelClass}>Dataset A (original)</label><textarea className={`${inputClass} mt-1 h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} /></div>
          <div><label className={labelClass}>Dataset B (updated)</label><textarea className={`${inputClass} mt-1 h-32 font-mono text-xs`} value={csvB} onChange={(e) => setCsvB(e.target.value)} /></div>
        </div>
        <StatRow
          items={[
            { label: 'Added rows', value: String(added.length) },
            { label: 'Removed rows', value: String(removed.length), accent: removed.length > 0 },
            { label: 'Modified rows', value: String(changed.length) },
          ]}
        />
      </div>
    );
  }

  if (toolId === 'column-statistics-calculator') {
    const nums = numList
      .split(/[\s,;]+/)
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n));
    const st = computeNumericStats(nums);
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Numbers (comma, space, or newline separated)</label>
        <textarea className={`${inputClass} h-28 font-mono`} value={numList} onChange={(e) => setNumList(e.target.value)} />
        {st && (
          <StatRow
            items={[
              { label: 'Count / Sum', value: `${st.count} / ${st.sum.toFixed(2)}` },
              { label: 'Mean / Median', value: `${st.mean.toFixed(2)} / ${st.median.toFixed(2)}`, accent: true },
              { label: 'Std Dev (sample)', value: st.stdSample.toFixed(3) },
              { label: 'Min / Max / IQR', value: `${st.min} / ${st.max} / ${st.iqr.toFixed(2)}` },
            ]}
          />
        )}
      </div>
    );
  }

  if (toolId === 'scatter-plot-generator') {
    const pts = scatterText
      .split(/\r?\n/)
      .map((l) => l.split(/[,\s]+/).map(Number))
      .filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map((p) => [p[0], p[1]] as [number, number]);
    const svg = buildSvgScatter(chartTitle, pts);
    return (
      <div className={`${panelClass} space-y-4`}>
        <input className={inputClass} value={chartTitle} onChange={(e) => setChartTitle(e.target.value)} placeholder="Chart title" />
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={scatterText} onChange={(e) => setScatterText(e.target.value)} />
        <div className="flex gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => downloadText(svg, 'scatter-plot.svg', 'image/svg+xml')}>
            <Download className="h-4 w-4" /> Export SVG
          </button>
          <CopyBtn text={svg} label="Copy SVG" />
        </div>
        {svg && <div className="overflow-x-auto rounded-lg border border-stone-line bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} />}
      </div>
    );
  }

  if (
    toolId === 'data-visualization-generator' ||
    toolId === 'bar-chart-generator' ||
    toolId === 'line-chart-generator' ||
    toolId === 'pie-chart-generator'
  ) {
    const labels = parsed.rows.map((r) => r[0] ?? '');
    const values = parsed.rows.map((r) => Number(r[1]) || 0);
    const active =
      toolId === 'bar-chart-generator'
        ? chartType === 'hbar' ? 'hbar' : 'bar'
        : toolId === 'line-chart-generator'
        ? 'line'
        : toolId === 'pie-chart-generator'
        ? chartType === 'donut' ? 'donut' : 'pie'
        : chartType;
    const svg =
      active === 'bar'
        ? buildSvgBar(chartTitle, labels, values, false)
        : active === 'hbar'
        ? buildSvgBar(chartTitle, labels, values, true)
        : active === 'line'
        ? buildSvgLine(chartTitle, labels, values)
        : buildSvgPie(chartTitle, labels, values, active === 'donut');

    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} value={chartTitle} onChange={(e) => setChartTitle(e.target.value)} placeholder="Chart title" />
          <div className="flex flex-wrap gap-1.5">
            {(['bar', 'hbar', 'line', 'pie', 'donut'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setChartType(t)} className={active === t ? primaryBtnClass : secondaryBtnClass}>
                {t === 'hbar' ? 'H-Bar' : t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => downloadText(svg, 'chart.svg', 'image/svg+xml')}>
            <Download className="h-4 w-4" /> Export SVG
          </button>
          <CopyBtn text={svg} label="Copy SVG" />
        </div>
        <div className="overflow-x-auto rounded-lg border border-stone-line bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    );
  }

  if (toolId === 'data-filtering-tool') {
    const matches = parsed.rows.filter((r) => {
      const v = r[filterCol] ?? '';
      if (filterOp === 'contains') return v.toLowerCase().includes(filterVal.toLowerCase());
      if (filterOp === 'equals') return v.toLowerCase() === filterVal.toLowerCase();
      const num = Number(v);
      const t = Number(filterVal);
      if (Number.isNaN(num) || Number.isNaN(t)) return false;
      return filterOp === 'gt' ? num > t : num < t;
    });
    const out = stringifyCsv(parsed.headers, matches);
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-3">
          <select className={inputClass} value={filterCol} onChange={(e) => setFilterCol(Number(e.target.value))}>
            {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
          </select>
          <select className={inputClass} value={filterOp} onChange={(e) => setFilterOp(e.target.value as 'contains' | 'equals' | 'gt' | 'lt')}>
            <option value="contains">Contains</option>
            <option value="equals">Equals</option>
            <option value="gt">Greater than</option>
            <option value="lt">Less than</option>
          </select>
          <input className={inputClass} value={filterVal} onChange={(e) => setFilterVal(e.target.value)} />
        </div>
        <p className="text-xs text-muted">Matched {matches.length} of {parsed.rows.length} rows.</p>
        <div className="flex gap-2">
          <CopyBtn text={out} />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(out, 'filtered.csv', 'text/csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
        <textarea readOnly className={`${inputClass} h-32 font-mono text-xs bg-ivory/40`} value={out} />
      </div>
    );
  }

  if (toolId === 'data-sorting-tool') {
    const sorted = [...parsed.rows].sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      const c = !Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '' ? an - bn : av.localeCompare(bv);
      return sortAsc ? c : -c;
    });
    const out = stringifyCsv(parsed.headers, sorted);
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          <select className={`${inputClass} max-w-xs`} value={sortCol} onChange={(e) => setSortCol(Number(e.target.value))}>
            {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
          </select>
          <button type="button" className={secondaryBtnClass} onClick={() => setSortAsc(!sortAsc)}>
            Order: {sortAsc ? 'Ascending' : 'Descending'}
          </button>
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(out, 'sorted.csv', 'text/csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
        <textarea readOnly className={`${inputClass} h-36 font-mono text-xs bg-ivory/40`} value={out} />
      </div>
    );
  }

  if (toolId === 'data-sampling-tool') {
    const sampled = (() => {
      void sampleSeedTick;
      const pool = [...parsed.rows];
      const take = Math.min(pool.length, Math.max(1, sampleSize));
      const picked: string[][] = [];
      for (let i = 0; i < take; i++) {
        const idx = cryptoRandomInt(pool.length);
        picked.push(pool.splice(idx, 1)[0]);
      }
      return picked;
    })();
    const out = stringifyCsv(parsed.headers, sampled);
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex flex-wrap items-center gap-3">
          <input type="number" min={1} max={Math.max(1, parsed.rows.length)} className={`${inputClass} w-28 font-mono`} value={sampleSize} onChange={(e) => setSampleSize(Number(e.target.value) || 1)} />
          <button type="button" className={primaryBtnClass} onClick={() => setSampleSeedTick((n) => n + 1)}>Resample (Web Crypto)</button>
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(out, 'sample.csv', 'text/csv')}><Download className="h-4 w-4" /> Export</button>
        </div>
        <textarea readOnly className={`${inputClass} h-36 font-mono text-xs bg-ivory/40`} value={out} />
      </div>
    );
  }

  // dataset-size-calculator
  const rawBytes = estRows * estCols * estBytes;
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={labelClass}>Rows</label><input type="number" min={1} className={`${inputClass} mt-1 font-mono`} value={estRows} onChange={(e) => setEstRows(Math.max(1, Number(e.target.value) || 1))} /></div>
        <div><label className={labelClass}>Columns</label><input type="number" min={1} className={`${inputClass} mt-1 font-mono`} value={estCols} onChange={(e) => setEstCols(Math.max(1, Number(e.target.value) || 1))} /></div>
        <div><label className={labelClass}>Avg bytes / cell</label><input type="number" min={1} className={`${inputClass} mt-1 font-mono`} value={estBytes} onChange={(e) => setEstBytes(Math.max(1, Number(e.target.value) || 1))} /></div>
      </div>
      <StatRow
        items={[
          { label: 'Est. CSV size', value: formatBytes(rawBytes), accent: true },
          { label: 'Est. JSON size (~2.1×)', value: formatBytes(rawBytes * 2.1) },
          { label: 'Est. Gzipped CSV (~0.32×)', value: formatBytes(rawBytes * 0.32) },
        ]}
      />
    </div>
  );
}

// ===========================================================================
// 2. EMAIL & MARKETING TOOLS (16)
// ===========================================================================

const SPAM_WORDS = ['act now', 'free money', 'urgent', 'guaranteed', '100% free', 'winner', 'click here', 'limited time', 'risk-free', 'buy now', 'no obligation', 'cash bonus'];

export function EmailMarketingToolRouter({ toolId }: { toolId: string }) {
  const [name, setName] = useState('Jordan Taylor');
  const [role, setRole] = useState('Product Lead');
  const [company, setCompany] = useState('Example Studio');
  const [email, setEmail] = useState('jordan@example.org');
  const [phone, setPhone] = useState('+1 555 0100');
  const [site, setSite] = useState('https://example.org');
  const [accent, setAccent] = useState('#D95738');
  const [subject, setSubject] = useState('Your monthly ToolsLibrary summary is ready');
  const [preheader, setPreheader] = useState('Three practical browser utilities you can try offline today.');
  const [bodyCopy, setBodyCopy] = useState('Hi there,\n\nHere are this month’s highlights and direct links.');
  const [ctaText, setCtaText] = useState('Read the guide');
  const [ctaUrl, setCtaUrl] = useState('https://example.org/guide');
  const [emailList, setEmailList] = useState('Alice@Example.org\nalice@example.org\nbad-email\n bob@example.org \n');
  const [spend, setSpend] = useState(1200);
  const [revenue, setRevenue] = useState(4800);
  const [impressions, setImpressions] = useState(25000);
  const [clicks, setClicks] = useState(850);
  const [conversions, setConversions] = useState(64);
  const [baseline, setBaseline] = useState(4);
  const [mde, setMde] = useState(20);
  const [utmRows, setUtmRows] = useState([{ base: 'https://example.org', source: 'newsletter', medium: 'email', campaign: 'q1_launch' }]);
  const [camChannel, setCamChannel] = useState('email');
  const [camRegion, setCamRegion] = useState('global');
  const [camQuarter, setCamQuarter] = useState('2027q1');
  const [camObj, setCamObj] = useState('product_launch');

  if (toolId === 'email-signature-generator') {
    const html = `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif;font-size:13px;color:#202321"><tr><td style="padding-right:14px;border-right:3px solid ${escapeHtml(accent)}"><strong style="font-size:15px">${escapeHtml(name)}</strong><br/><span>${escapeHtml(role)} · ${escapeHtml(company)}</span></td><td style="padding-left:14px">Email: <a href="mailto:${escapeHtml(email)}" style="color:${escapeHtml(accent)}">${escapeHtml(email)}</a><br/>Tel: ${escapeHtml(phone)}<br/><a href="${escapeHtml(site)}" style="color:${escapeHtml(accent)}">${escapeHtml(site)}</a></td></tr></table>`;
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${panelClass} grid gap-3 sm:grid-cols-2`}>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          <input className={inputClass} value={role} onChange={(e) => setRole(e.target.value)} placeholder="Title" />
          <input className={inputClass} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" />
          <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
          <input className={inputClass} value={site} onChange={(e) => setSite(e.target.value)} placeholder="Website" />
          <div className="flex items-center gap-2"><label className={labelClass}>Accent</label><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} /></div>
        </div>
        <div className={`${panelClass} space-y-4`}>
          <div className="rounded-lg border border-stone-soft bg-white p-4" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, true) }} />
          <div className="flex gap-2"><CopyBtn text={html} label="Copy HTML" /></div>
          <textarea readOnly className={`${inputClass} h-28 font-mono text-xs bg-ivory/40`} value={html} />
        </div>
      </div>
    );
  }

  if (toolId === 'cta-button-generator') {
    const html = `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-radius:6px;background:${escapeHtml(accent)};"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:6px;">${escapeHtml(ctaText)}</a></td></tr></table>`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <input className={inputClass} value={ctaText} onChange={(e) => setCtaText(e.target.value)} placeholder="Button label" />
          <input className={inputClass} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="https://..." />
          <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-10 w-20" />
        </div>
        <div className="rounded-lg border border-stone-soft bg-white p-5" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, true) }} />
        <CopyBtn text={html} label="Copy Button HTML" />
        <textarea readOnly className={`${inputClass} h-24 font-mono text-xs`} value={html} />
      </div>
    );
  }

  if (toolId === 'html-email-template-builder' || toolId === 'newsletter-layout-planner') {
    const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#F7F5EF;font-family:Arial,sans-serif"><table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #E8E5DD;border-radius:8px"><tr><td style="padding:28px"><h1 style="margin:0 0 12px;font-size:22px;color:#202321">${escapeHtml(subject)}</h1><p style="font-size:14px;line-height:1.6;color:#444A46">${escapeHtml(bodyCopy).replace(/\n/g, '<br/>')}</p><p style="margin-top:24px"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 22px;background:${escapeHtml(accent)};color:#ffffff;text-decoration:none;border-radius:6px;font-weight:700">${escapeHtml(ctaText)}</a></p><hr style="margin:28px 0;border:none;border-top:1px solid #E8E5DD"/><p style="font-size:11px;color:#747A62">${escapeHtml(company)} · <a href="#unsubscribe" style="color:#747A62">Unsubscribe</a></p></td></tr></table></body></html>`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Headline" />
          <input className={inputClass} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Sender / Brand" />
          <input className={inputClass} value={ctaText} onChange={(e) => setCtaText(e.target.value)} placeholder="CTA text" />
          <input className={inputClass} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="CTA URL" />
        </div>
        <textarea className={`${inputClass} h-28`} value={bodyCopy} onChange={(e) => setBodyCopy(e.target.value)} />
        <div className="flex gap-2">
          <CopyBtn text={html} label="Copy HTML" />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(html, 'email-template.html', 'text/html')}><Download className="h-4 w-4" /> Export .html</button>
        </div>
        <div className="rounded-lg border border-stone-line bg-[#F7F5EF] p-4" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, true) }} />
      </div>
    );
  }

  if (toolId === 'email-subject-checker' || toolId === 'email-preview-text-counter' || toolId === 'email-spam-word-checker') {
    const combined = `${subject}\n${preheader}\n${bodyCopy}`.toLowerCase();
    const hits = SPAM_WORDS.filter((w) => combined.includes(w));
    const upperRatio = subject.length ? ((subject.match(/[A-Z]/g) ?? []).length / subject.length) * 100 : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div><label className={labelClass}>Subject line ({subject.length} chars)</label><input className={`${inputClass} mt-1`} value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
        <div><label className={labelClass}>Preview / preheader ({preheader.length} chars)</label><input className={`${inputClass} mt-1`} value={preheader} onChange={(e) => setPreheader(e.target.value)} /></div>
        {toolId === 'email-spam-word-checker' && (
          <div><label className={labelClass}>Email body draft</label><textarea className={`${inputClass} mt-1 h-28`} value={bodyCopy} onChange={(e) => setBodyCopy(e.target.value)} /></div>
        )}
        <StatRow
          items={[
            { label: 'Subject length', value: `${subject.length} chars`, accent: subject.length > 60 },
            { label: 'Preheader length', value: `${preheader.length} chars`, accent: preheader.length > 110 },
            { label: 'Uppercase %', value: `${upperRatio.toFixed(0)}%`, accent: upperRatio > 35 },
            { label: 'Spam cues hit', value: String(hits.length), accent: hits.length > 0 },
          ]}
        />
        {hits.length > 0 && <InlineAlert tone="info">Heuristic trigger phrases found: {hits.join(', ')}</InlineAlert>}
      </div>
    );
  }

  if (toolId === 'mailto-link-generator') {
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (bodyCopy) params.set('body', bodyCopy);
    const mailto = `mailto:${email}${params.toString() ? `?${params.toString()}` : ''}`;
    const anchor = `<a href="${escapeHtml(mailto)}">Email us</a>`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="recipient@example.org" />
        <input className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
        <textarea className={`${inputClass} h-24`} value={bodyCopy} onChange={(e) => setBodyCopy(e.target.value)} placeholder="Body" />
        <div className="flex flex-wrap gap-2"><CopyBtn text={mailto} label="Copy mailto:" /><CopyBtn text={anchor} label="Copy HTML <a>" /></div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/60 p-4 font-mono text-xs break-all whitespace-pre-wrap dark:bg-night-raised">{mailto}</pre>
      </div>
    );
  }

  if (toolId === 'email-list-cleaner') {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const raw = emailList.split(/[\r\n,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const unique = Array.from(new Set(raw));
    const valid = unique.filter((e) => re.test(e));
    const invalid = unique.filter((e) => !re.test(e));
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Local syntax hygiene only — never sends SMTP probes or uploads email addresses.</InlineAlert>
        <textarea className={`${inputClass} h-36 font-mono text-xs`} value={emailList} onChange={(e) => setEmailList(e.target.value)} />
        <StatRow items={[{ label: 'Input entries', value: String(raw.length) }, { label: 'Valid unique', value: String(valid.length) }, { label: 'Invalid syntax', value: String(invalid.length), accent: invalid.length > 0 }]} />
        <div className="flex gap-2">
          <CopyBtn text={valid.join('\n')} label="Copy Valid List" />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(valid.join('\n'), 'clean-emails.txt')}><Download className="h-4 w-4" /> Export .txt</button>
        </div>
      </div>
    );
  }

  if (toolId === 'utm-campaign-planner') {
    const build = (r: (typeof utmRows)[number]) => {
      try {
        const u = new URL(r.base);
        u.searchParams.set('utm_source', r.source.toLowerCase());
        u.searchParams.set('utm_medium', r.medium.toLowerCase());
        u.searchParams.set('utm_campaign', r.campaign.toLowerCase());
        return u.toString();
      } catch {
        return 'Invalid base URL';
      }
    };
    const csvOut = stringifyCsv(['Base URL', 'Source', 'Medium', 'Campaign', 'Tagged URL'], utmRows.map((r) => [r.base, r.source, r.medium, r.campaign, build(r)]));
    return (
      <div className={`${panelClass} space-y-4`}>
        {utmRows.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-5 items-center">
            <input className={inputClass} value={r.base} onChange={(e) => setUtmRows((p) => p.map((x, j) => (j === i ? { ...x, base: e.target.value } : x)))} />
            <input className={inputClass} value={r.source} onChange={(e) => setUtmRows((p) => p.map((x, j) => (j === i ? { ...x, source: e.target.value } : x)))} placeholder="source" />
            <input className={inputClass} value={r.medium} onChange={(e) => setUtmRows((p) => p.map((x, j) => (j === i ? { ...x, medium: e.target.value } : x)))} placeholder="medium" />
            <input className={inputClass} value={r.campaign} onChange={(e) => setUtmRows((p) => p.map((x, j) => (j === i ? { ...x, campaign: e.target.value } : x)))} placeholder="campaign" />
            <button type="button" className={secondaryBtnClass} onClick={() => setUtmRows((p) => p.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => setUtmRows((p) => [...p, { base: 'https://example.org', source: 'social', medium: 'cpc', campaign: 'spring' }])}><Plus className="h-4 w-4" /> Add row</button>
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(csvOut, 'utm-plan.csv', 'text/csv')}><Download className="h-4 w-4" /> Export CSV</button>
        </div>
      </div>
    );
  }

  if (toolId === 'campaign-naming-generator') {
    const slug = [camChannel, camRegion, camQuarter, camObj].map((s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')).filter(Boolean).join('__');
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-4">
          <input className={inputClass} value={camChannel} onChange={(e) => setCamChannel(e.target.value)} placeholder="channel" />
          <input className={inputClass} value={camRegion} onChange={(e) => setCamRegion(e.target.value)} placeholder="region" />
          <input className={inputClass} value={camQuarter} onChange={(e) => setCamQuarter(e.target.value)} placeholder="quarter" />
          <input className={inputClass} value={camObj} onChange={(e) => setCamObj(e.target.value)} placeholder="objective" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
          <code className="font-mono text-base font-bold text-vermilion">{slug}</code>
          <CopyBtn text={slug} />
        </div>
      </div>
    );
  }

  if (toolId === 'ab-test-sample-size-calculator') {
    const p1 = Math.max(0.001, Math.min(0.99, baseline / 100));
    const p2 = Math.min(0.999, p1 * (1 + mde / 100));
    const zAlpha = 1.96; // 95% two-sided
    const zBeta = 0.84; // 80% power
    const pBar = (p1 + p2) / 2;
    const n = Math.ceil(((zAlpha * Math.sqrt(2 * pBar * (1 - pBar)) + zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2) / ((p2 - p1) ** 2));
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Baseline conversion (%)</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={baseline} onChange={(e) => setBaseline(Number(e.target.value) || 1)} /></div>
          <div><label className={labelClass}>Min detectable relative lift (%)</label><input type="number" step="1" className={`${inputClass} mt-1 font-mono`} value={mde} onChange={(e) => setMde(Math.max(1, Number(e.target.value) || 1))} /></div>
        </div>
        <StatRow items={[{ label: 'Per variation (95% conf / 80% power)', value: n.toLocaleString(), accent: true }, { label: 'Total visitors (A + B)', value: (n * 2).toLocaleString() }, { label: 'Target Variant B rate', value: `${(p2 * 100).toFixed(2)}%` }]} />
      </div>
    );
  }

  // marketing-roi, conversion-rate, ctr, funnel
  const profit = revenue - spend;
  const roi = spend > 0 ? (profit / spend) * 100 : 0;
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cvr = clicks > 0 ? (conversions / clicks) * 100 : 0;
  const cpc = clicks > 0 ? spend / clicks : 0;
  const cpa = conversions > 0 ? spend / conversions : 0;

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div><label className={labelClass}>Ad / Campaign Spend</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={spend} onChange={(e) => setSpend(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Revenue</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={revenue} onChange={(e) => setRevenue(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Impressions</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={impressions} onChange={(e) => setImpressions(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Clicks</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={clicks} onChange={(e) => setClicks(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Conversions</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={conversions} onChange={(e) => setConversions(Number(e.target.value) || 0)} /></div>
      </div>
      <StatRow
        items={[
          { label: 'Net Profit / ROI', value: `${profit.toFixed(0)} (${roi.toFixed(1)}%)`, accent: true },
          { label: 'CTR / CPC', value: `${ctr.toFixed(2)}% / ${cpc.toFixed(2)}` },
          { label: 'CVR / CPA', value: `${cvr.toFixed(2)}% / ${cpa.toFixed(2)}` },
          { label: 'ROAS', value: spend > 0 ? `${(revenue / spend).toFixed(2)}×` : '—' },
        ]}
      />
    </div>
  );
}

// ===========================================================================
// 3. E-COMMERCE TOOLS (16)
// ===========================================================================

export function EcommerceToolRouter({ toolId }: { toolId: string }) {
  const [price, setPrice] = useState(49);
  const [cost, setCost] = useState(18);
  const [shipCost, setShipCost] = useState(6);
  const [feePct, setFeePct] = useState(12);
  const [adCost, setAdCost] = useState(8);
  const [taxRate, setTaxRate] = useState(8.5);
  const [units, setUnits] = useState(100);
  const [targetMargin, setTargetMargin] = useState(40);
  const [dimL, setDimL] = useState(30);
  const [dimW, setDimW] = useState(20);
  const [dimH, setDimH] = useState(15);
  const [dimDiv, setDimDiv] = useState(5000);
  const [actualKg, setActualKg] = useState(1.2);
  const [ratePerKg, setRatePerKg] = useState(4.5);
  const [dailySales, setDailySales] = useState(14);
  const [leadDays, setLeadDays] = useState(21);
  const [safetyDays, setSafetyDays] = useState(7);
  const [ltv, setLtv] = useState(180);
  const [bundleDiscount, setBundleDiscount] = useState(15);
  const [invRows, setInvRows] = useState([
    { sku: 'SKU-101', qty: 50, cost: 12, retail: 29 },
    { sku: 'SKU-204', qty: 20, cost: 34, retail: 79 },
  ]);

  if (toolId === 'shipping-cost-calculator') {
    const dimKg = (dimL * dimW * dimH) / Math.max(1, dimDiv);
    const billable = Math.max(actualKg, dimKg);
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div><label className={labelClass}>L (cm)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={dimL} onChange={(e) => setDimL(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>W (cm)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={dimW} onChange={(e) => setDimW(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>H (cm)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={dimH} onChange={(e) => setDimH(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>DIM divisor</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={dimDiv} onChange={(e) => setDimDiv(Number(e.target.value) || 5000)} /></div>
          <div><label className={labelClass}>Actual kg</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={actualKg} onChange={(e) => setActualKg(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Rate / kg</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={ratePerKg} onChange={(e) => setRatePerKg(Number(e.target.value) || 0)} /></div>
        </div>
        <StatRow items={[{ label: 'Volumetric Weight', value: `${dimKg.toFixed(2)} kg` }, { label: 'Billable Weight', value: `${billable.toFixed(2)} kg`, accent: true }, { label: 'Est. Charge', value: (billable * ratePerKg).toFixed(2) }]} />
      </div>
    );
  }

  if (toolId === 'inventory-value-calculator') {
    const totalCost = invRows.reduce((s, r) => s + r.qty * r.cost, 0);
    const totalRetail = invRows.reduce((s, r) => s + r.qty * r.retail, 0);
    return (
      <div className={`${panelClass} space-y-4`}>
        {invRows.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-5 items-center">
            <input className={inputClass} value={r.sku} onChange={(e) => setInvRows((p) => p.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))} />
            <input type="number" className={`${inputClass} font-mono`} value={r.qty} onChange={(e) => setInvRows((p) => p.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) || 0 } : x)))} placeholder="Qty" />
            <input type="number" className={`${inputClass} font-mono`} value={r.cost} onChange={(e) => setInvRows((p) => p.map((x, j) => (j === i ? { ...x, cost: Number(e.target.value) || 0 } : x)))} placeholder="Cost" />
            <input type="number" className={`${inputClass} font-mono`} value={r.retail} onChange={(e) => setInvRows((p) => p.map((x, j) => (j === i ? { ...x, retail: Number(e.target.value) || 0 } : x)))} placeholder="Retail" />
            <button type="button" className={secondaryBtnClass} onClick={() => setInvRows((p) => p.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" className={primaryBtnClass} onClick={() => setInvRows((p) => [...p, { sku: 'NEW-SKU', qty: 10, cost: 10, retail: 25 }])}><Plus className="h-4 w-4" /> Add SKU</button>
        <StatRow items={[{ label: 'Stock at Cost', value: totalCost.toFixed(2) }, { label: 'Retail Value', value: totalRetail.toFixed(2) }, { label: 'Potential Gross Profit', value: (totalRetail - totalCost).toFixed(2), accent: true }]} />
      </div>
    );
  }

  if (toolId === 'stock-reorder-calculator') {
    const safety = dailySales * safetyDays;
    const rop = dailySales * leadDays + safety;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Avg daily sales (units)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={dailySales} onChange={(e) => setDailySales(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Supplier lead time (days)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={leadDays} onChange={(e) => setLeadDays(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Safety buffer (days)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={safetyDays} onChange={(e) => setSafetyDays(Number(e.target.value) || 0)} /></div>
        </div>
        <StatRow items={[{ label: 'Safety Stock', value: `${Math.ceil(safety)} units` }, { label: 'Reorder Point (ROP)', value: `${Math.ceil(rop)} units`, accent: true }]} />
      </div>
    );
  }

  if (toolId === 'sales-tax-calculator') {
    const taxAmt = price * (taxRate / 100);
    const excl = price / (1 + taxRate / 100);
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Amount</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Tax rate (%)</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} /></div>
        </div>
        <StatRow items={[{ label: 'Add tax → Total', value: (price + taxAmt).toFixed(2), accent: true }, { label: 'Tax added', value: taxAmt.toFixed(2) }, { label: 'Strip tax → Base', value: excl.toFixed(2) }, { label: 'Tax included', value: (price - excl).toFixed(2) }]} />
      </div>
    );
  }

  if (toolId === 'product-bundle-pricing-calculator') {
    const twoPrice = price * 2;
    const bundlePrice = twoPrice * (1 - bundleDiscount / 100);
    const bundleProfit = bundlePrice - cost * 2 - shipCost;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className={labelClass}>Unit price</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Unit cost</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Parcel ship cost</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={shipCost} onChange={(e) => setShipCost(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Bundle discount (%)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={bundleDiscount} onChange={(e) => setBundleDiscount(Number(e.target.value) || 0)} /></div>
        </div>
        <StatRow items={[{ label: '2-Unit Bundle Price', value: bundlePrice.toFixed(2), accent: true }, { label: 'Bundle Net Profit', value: bundleProfit.toFixed(2) }, { label: 'Bundle Margin', value: `${bundlePrice ? ((bundleProfit / bundlePrice) * 100).toFixed(1) : '0'}%` }]} />
      </div>
    );
  }

  // Unified unit economics, pricing, markup, commission, ROAS, CAC, AOV, wholesale, retail
  const feeAmt = price * (feePct / 100);
  const netProfit = price - cost - shipCost - feeAmt - adCost;
  const marginPct = price > 0 ? (netProfit / price) * 100 : 0;
  const markupPct = cost > 0 ? ((price - cost) / cost) * 100 : 0;
  const grossMarginBeforeAds = price > 0 ? (price - cost - shipCost - feeAmt) / price : 0;
  const breakEvenRoas = grossMarginBeforeAds > 0 ? 1 / grossMarginBeforeAds : 0;
  const targetDen = Math.max(0.05, 1 - feePct / 100 - targetMargin / 100);
  const suggestedPrice = (cost + shipCost + adCost) / targetDen;
  const charmPrice = Math.floor(suggestedPrice) + 0.99;

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className={labelClass}>Selling price</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Unit COGS</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Shipping / fulfillment</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={shipCost} onChange={(e) => setShipCost(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Marketplace / gateway fee %</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={feePct} onChange={(e) => setFeePct(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Ad cost / CAC</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={adCost} onChange={(e) => setAdCost(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Target margin %</label><input type="number" step="1" className={`${inputClass} mt-1 font-mono`} value={targetMargin} onChange={(e) => setTargetMargin(Number(e.target.value) || 0)} /></div>
        <div><label className={labelClass}>Order volume / units</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={units} onChange={(e) => setUnits(Math.max(1, Number(e.target.value) || 1))} /></div>
        <div><label className={labelClass}>Customer LTV</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={ltv} onChange={(e) => setLtv(Number(e.target.value) || 0)} /></div>
      </div>
      <StatRow
        items={[
          { label: 'Net profit / unit', value: netProfit.toFixed(2), accent: true },
          { label: 'Net Margin / Markup', value: `${marginPct.toFixed(1)}% / ${markupPct.toFixed(1)}%` },
          { label: 'Break-Even ROAS', value: breakEvenRoas ? `${breakEvenRoas.toFixed(2)}×` : '—' },
          { label: 'Batch Total Profit', value: (netProfit * units).toFixed(2) },
        ]}
      />
      <StatRow
        items={[
          { label: `Suggested Price (${targetMargin}% margin)`, value: suggestedPrice.toFixed(2) },
          { label: 'Charm Retail (.99)', value: charmPrice.toFixed(2) },
          { label: 'Fee Payout Deduction', value: feeAmt.toFixed(2) },
          { label: 'LTV : CAC Ratio', value: adCost > 0 ? `${(ltv / adCost).toFixed(2)} : 1` : '—' },
        ]}
      />
    </div>
  );
}
