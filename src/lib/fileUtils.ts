export function sanitizeFilename(rawName: string, fallback = 'toolslibrary-output'): string {
  const cleaned = rawName
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\.\.+/g, '.')
    .replace(/^\.+/, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 140)
    .trim();
  return cleaned || fallback;
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(val >= 10 ? 1 : 2)} ${units[idx]}`;
}

export function validateFile(
  file: File,
  options: { maxMB?: number; allowedTypes?: string[]; allowedExtensions?: string[] }
): string | null {
  const maxMB = options.maxMB ?? 50;
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes).`;
  }
  if (file.size > maxMB * 1024 * 1024) {
    return `"${file.name}" is ${formatBytes(file.size)}, which exceeds the recommended ${maxMB} MB browser limit for this tool.`;
  }
  const lowerName = file.name.toLowerCase();
  const hasExt =
    !options.allowedExtensions ||
    options.allowedExtensions.some((ext) => lowerName.endsWith(ext.toLowerCase()));
  const hasType =
    !options.allowedTypes ||
    options.allowedTypes.some((t) =>
      t.endsWith('/*') ? file.type.startsWith(t.slice(0, -1)) : file.type === t
    );

  if (!hasExt && !hasType) {
    return `"${file.name}" is not a supported file type for this tool.`;
  }
  return null;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const safeName = sanitizeFilename(filename);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.style.display = 'none';
  anchor.href = url;
  anchor.download = safeName;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  // Defer cleanup so iOS Safari and Android Chrome finish initiating file save
  window.setTimeout(() => {
    if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 10_000);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode this image in your browser.'));
    img.src = src;
  });
}

export function parsePageRange(input: string, totalPages: number): number[] {
  const cleaned = input.trim();
  if (!cleaned) return [];
  const result: number[] = [];
  const seen = new Set<number>();

  for (const part of cleaned.split(',')) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes('-')) {
      const [startStr, endStr] = token.split('-').map((s) => s.trim());
      const start = Number.parseInt(startStr, 10);
      const end = Number.parseInt(endStr, 10);
      if (Number.isNaN(start) || Number.isNaN(end)) {
        throw new Error(`Invalid page range "${token}". Use formats like 1-3, 5.`);
      }
      const step = start <= end ? 1 : -1;
      for (let p = start; step === 1 ? p <= end : p >= end; p += step) {
        if (p < 1 || p > totalPages) {
          throw new Error(`Page ${p} is out of bounds (document has ${totalPages} pages).`);
        }
        if (!seen.has(p)) {
          seen.add(p);
          result.push(p - 1);
        }
      }
    } else {
      const page = Number.parseInt(token, 10);
      if (Number.isNaN(page) || page < 1 || page > totalPages) {
        throw new Error(`Page "${token}" is invalid (document has ${totalPages} pages).`);
      }
      if (!seen.has(page)) {
        seen.add(page);
        result.push(page - 1);
      }
    }
  }
  return result;
}
