export interface JsonValidationResult {
  valid: boolean;
  error?: string;
  line?: number;
  column?: number;
  stats?: {
    keys: number;
    depth: number;
    sizeBytes: number;
    rootType: string;
  };
}

function measureJson(value: unknown, depth = 1): { keys: number; depth: number } {
  if (Array.isArray(value)) {
    let keys = 0;
    let maxDepth = depth;
    for (const item of value) {
      const m = measureJson(item, depth + 1);
      keys += m.keys;
      if (m.depth > maxDepth) maxDepth = m.depth;
    }
    return { keys, depth: maxDepth };
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    let keys = entries.length;
    let maxDepth = depth;
    for (const [, v] of entries) {
      const m = measureJson(v, depth + 1);
      keys += m.keys;
      if (m.depth > maxDepth) maxDepth = m.depth;
    }
    return { keys, depth: maxDepth };
  }
  return { keys: 0, depth };
}

export function validateJson(input: string): JsonValidationResult {
  if (!input.trim()) {
    return { valid: false, error: 'Input is empty. Paste valid JSON to validate.' };
  }
  try {
    const parsed = JSON.parse(input);
    const { keys, depth } = measureJson(parsed);
    const rootType = Array.isArray(parsed) ? `Array (${parsed.length} items)` : typeof parsed;
    return {
      valid: true,
      stats: {
        keys,
        depth,
        sizeBytes: new Blob([input]).size,
        rootType: rootType.charAt(0).toUpperCase() + rootType.slice(1),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    const posMatch = message.match(/position\s+(\d+)/i);
    let line: number | undefined;
    let column: number | undefined;
    if (posMatch) {
      const pos = Number.parseInt(posMatch[1], 10);
      const before = input.slice(0, pos);
      line = before.split('\n').length;
      column = pos - before.lastIndexOf('\n');
    }
    return { valid: false, error: message, line, column };
  }
}

export function formatJson(input: string, indent = 2): string {
  const parsed = JSON.parse(input);
  return JSON.stringify(parsed, null, indent);
}

export function minifyJson(input: string): string {
  const parsed = JSON.parse(input);
  return JSON.stringify(parsed);
}

export function formatXml(input: string, indentSize = 2): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const pad = ' '.repeat(indentSize);
  const formatted = trimmed.replace(/(>)(<)(\/*)/g, '$1\n$2$3');
  let level = 0;
  const lines = formatted.split('\n');
  const out: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^<\/\w/.test(line)) {
      level = Math.max(level - 1, 0);
    }
    out.push(`${pad.repeat(level)}${line}`);
    if (
      /^<\w[^>]*[^/]>.*$/.test(line) &&
      !/^<\w[^>]*>.*<\/\w+>$/.test(line) &&
      !line.startsWith('<?') &&
      !line.startsWith('<!')
    ) {
      level += 1;
    }
  }
  return out.join('\n');
}

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

export function formatHtml(input: string, indentSize = 2): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const pad = ' '.repeat(indentSize);
  const tokens = trimmed.replace(/>\s+</g, '><').split(/(<[^>]+>)/g).filter(Boolean);
  let level = 0;
  const out: string[] = [];

  for (const token of tokens) {
    const t = token.trim();
    if (!t) continue;
    if (t.startsWith('</')) {
      level = Math.max(level - 1, 0);
      out.push(`${pad.repeat(level)}${t}`);
    } else if (t.startsWith('<!') || t.startsWith('<?') || t.endsWith('/>')) {
      out.push(`${pad.repeat(level)}${t}`);
    } else if (t.startsWith('<')) {
      const tagMatch = t.match(/^<([a-zA-Z0-9-]+)/);
      const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
      out.push(`${pad.repeat(level)}${t}`);
      if (tagName && !VOID_HTML_TAGS.has(tagName)) {
        level += 1;
      }
    } else {
      out.push(`${pad.repeat(level)}${t}`);
    }
  }
  return out.join('\n');
}

export function formatCss(input: string, indentSize = 2): string {
  const pad = ' '.repeat(indentSize);
  let s = input
    .replace(/\/\*[\s\S]*?\*\//g, (m) => `\n${m}\n`)
    .replace(/\s+/g, ' ')
    .replace(/\s*{\s*/g, ' {\n')
    .replace(/;\s*/g, ';\n')
    .replace(/\s*}\s*/g, '\n}\n');

  let level = 0;
  const out: string[] = [];
  for (const raw of s.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('}')) {
      level = Math.max(level - 1, 0);
    }
    out.push(`${pad.repeat(level)}${line}`);
    if (line.endsWith('{')) {
      level += 1;
    }
  }
  return out.join('\n').replace(/}\n(?!})/g, '}\n\n').trim();
}

export function formatJavaScript(input: string, indentSize = 2): string {
  const pad = ' '.repeat(indentSize);
  let result = '';
  let level = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let parenDepth = 0;

  const pushNewline = () => {
    result = result.replace(/[ \t]+$/, '');
    result += '\n' + pad.repeat(Math.max(0, level));
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];
    const prev = input[i - 1];

    if (inLineComment) {
      result += ch;
      if (ch === '\n') {
        inLineComment = false;
        result += pad.repeat(Math.max(0, level));
      }
      continue;
    }

    if (inBlockComment) {
      result += ch;
      if (ch === '*' && next === '/') {
        result += '/';
        i++;
        inBlockComment = false;
      }
      continue;
    }

    if (inSingle) {
      result += ch;
      if (ch === "'" && prev !== '\\') inSingle = false;
      continue;
    }
    if (inDouble) {
      result += ch;
      if (ch === '"' && prev !== '\\') inDouble = false;
      continue;
    }
    if (inTemplate) {
      result += ch;
      if (ch === '`' && prev !== '\\') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      result += '//';
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      result += '/*';
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      result += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      result += ch;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      result += ch;
      continue;
    }

    if (ch === '(') {
      parenDepth++;
      result += ch;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      result += ch;
    } else if (ch === '{') {
      result = result.replace(/[ \t]+$/, '');
      if (result && !result.endsWith('\n') && !result.endsWith('(')) result += ' ';
      result += '{';
      level++;
      pushNewline();
    } else if (ch === '}') {
      level = Math.max(0, level - 1);
      if (!result.endsWith('\n')) {
        result = result.replace(/[ \t]+$/, '');
        result += '\n';
      }
      result += pad.repeat(level) + '}';
      if (next && ![';', ',', ')', '}', '\n', ' '].includes(next)) {
        pushNewline();
      }
    } else if (ch === ';' && parenDepth === 0) {
      result += ';';
      pushNewline();
    } else if (ch === '\n' || ch === '\r') {
      continue;
    } else if (ch === ' ' || ch === '\t') {
      if (result && !/[ \n(\[{]/.test(result[result.length - 1])) {
        result += ' ';
      }
    } else {
      result += ch;
    }
  }

  return result
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .filter((l, idx, arr) => l !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n')
    .trim();
}
