/// <reference lib="webworker" />

export type TextWorkerRequest =
  | { id: number; type: 'sort'; text: string; mode: 'asc' | 'desc' | 'length' | 'numeric' | 'unique' | 'reverse' }
  | { id: number; type: 'dedupe'; text: string; caseSensitive: boolean; trimLines: boolean };

self.onmessage = (event: MessageEvent<TextWorkerRequest>) => {
  const data = event.data;
  if (data.type === 'sort') {
    const lines = data.text.split(/\r?\n/);
    let result: string[];
    if (data.mode === 'asc') {
      result = [...lines].sort((a, b) => a.localeCompare(b));
    } else if (data.mode === 'desc') {
      result = [...lines].sort((a, b) => b.localeCompare(a));
    } else if (data.mode === 'length') {
      result = [...lines].sort((a, b) => a.length - b.length);
    } else if (data.mode === 'numeric') {
      result = [...lines].sort((a, b) => {
        const na = Number.parseFloat(a);
        const nb = Number.parseFloat(b);
        if (Number.isNaN(na) && Number.isNaN(nb)) return a.localeCompare(b);
        if (Number.isNaN(na)) return 1;
        if (Number.isNaN(nb)) return -1;
        return na - nb;
      });
    } else if (data.mode === 'unique') {
      result = Array.from(new Set(lines));
    } else {
      result = [...lines].reverse();
    }
    self.postMessage({ id: data.id, result: result.join('\n') });
  } else if (data.type === 'dedupe') {
    const lines = data.text.split(/\r?\n/);
    const seen = new Set<string>();
    const kept: string[] = [];
    for (const line of lines) {
      const normalized = data.trimLines ? line.trim() : line;
      const key = data.caseSensitive ? normalized : normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(normalized);
      }
    }
    self.postMessage({
      id: data.id,
      result: kept.join('\n'),
      removed: lines.length - kept.length,
    });
  }
};
