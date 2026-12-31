export interface ParsedCsv {
  headers: string[];
  rows: string[][];
  delimiter: string;
  raggedRows: number[];
  unclosedQuote: boolean;
}

export function detectDelimiter(text: string): string {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/)[0] ?? '';
  const candidates = [',', ';', '\t', '|'];
  let best = ',';
  let bestCount = -1;
  for (const ch of candidates) {
    const count = firstLine.split(ch).length - 1;
    if (count > bestCount) {
      bestCount = count;
      best = ch;
    }
  }
  return best;
}

export function parseCsv(raw: string, forcedDelimiter?: string): ParsedCsv {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const delimiter = forcedDelimiter || detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === '') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Drop trailing purely empty row
  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }

  const headers = rows[0] ?? [];
  const body = rows.slice(1);
  const raggedRows: number[] = [];
  body.forEach((r, idx) => {
    if (r.length !== headers.length) raggedRows.push(idx + 2);
  });

  return { headers, rows: body, delimiter, raggedRows, unclosedQuote: inQuotes };
}

export function stringifyCsv(headers: string[], rows: string[][], delimiter = ','): string {
  const esc = (val: string) => {
    const s = String(val ?? '');
    if (s.includes(delimiter) || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(esc).join(delimiter), ...rows.map((r) => r.map(esc).join(delimiter))].join('\n');
}

export function toMarkdownTable(headers: string[], rows: string[][]): string {
  const esc = (s: string) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const sep = headers.map(() => '---').join(' | ');
  return [
    `| ${headers.map(esc).join(' | ')} |`,
    `| ${sep} |`,
    ...rows.map((r) => `| ${headers.map((_, i) => esc(r[i] ?? '')).join(' | ')} |`),
  ].join('\n');
}

export interface NumericStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  variancePop: number;
  varianceSample: number;
  stdPop: number;
  stdSample: number;
  q1: number;
  q3: number;
  iqr: number;
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] !== undefined
    ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
    : sorted[base];
}

export function computeNumericStats(values: number[]): NumericStats | null {
  const nums = values.filter((v) => Number.isFinite(v));
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const count = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / count;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const sqDiffs = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const variancePop = sqDiffs / count;
  const varianceSample = count > 1 ? sqDiffs / (count - 1) : 0;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const f = (freq.get(v) ?? 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes =
    maxFreq > 1
      ? Array.from(freq.entries())
          .filter(([, f]) => f === maxFreq)
          .map(([v]) => v)
          .slice(0, 5)
      : [];

  return {
    count,
    sum,
    mean,
    median,
    modes,
    min: sorted[0],
    max: sorted[count - 1],
    range: sorted[count - 1] - sorted[0],
    variancePop,
    varianceSample,
    stdPop: Math.sqrt(variancePop),
    stdSample: Math.sqrt(varianceSample),
    q1,
    q3,
    iqr: q3 - q1,
  };
}

export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
  const arr = new Uint32Array(1);
  let val = 0;
  do {
    crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % maxExclusive;
}

export function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStored<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}
