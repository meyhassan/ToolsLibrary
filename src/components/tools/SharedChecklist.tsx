import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../lib/fileUtils';
import { loadStored, saveStored } from '../../lib/dataToolUtils';
import { secondaryBtnClass } from '../ui/ToolUI';

export interface ChecklistGroup {
  title: string;
  items: string[];
}

export function InteractiveChecklist({
  storageKey,
  filename,
  title,
  note,
  groups,
}: {
  storageKey: string;
  filename: string;
  title: string;
  note?: string;
  groups: ChecklistGroup[];
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    loadStored<Record<string, boolean>>(storageKey, {})
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    saveStored(storageKey, checked);
  }, [storageKey, checked]);

  const allKeys = groups.flatMap((g, gi) => g.items.map((_, ii) => `${gi}-${ii}`));
  const doneCount = allKeys.filter((k) => checked[k]).length;
  const pct = allKeys.length ? Math.round((doneCount / allKeys.length) * 100) : 0;

  const markdown = [
    `# ${title}`,
    `Progress: ${doneCount}/${allKeys.length} (${pct}%)`,
    '',
    ...groups.flatMap((g, gi) => [
      `## ${g.title}`,
      ...g.items.map((item, ii) => `- [${checked[`${gi}-${ii}`] ? 'x' : ' '}] ${item}`),
      '',
    ]),
  ].join('\n');

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-ink dark:text-stone-100">{title}</h3>
            {note && <p className="mt-1 text-xs text-muted dark:text-stone-400">{note}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-vermilion tabular-nums">
              {doneCount}/{allKeys.length} ({pct}%)
            </span>
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={async () => {
                if (await copyToClipboard(markdown)) {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }
              }}
            >
              {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Markdown'}
            </button>
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => downloadText(markdown, filename, 'text/markdown;charset=utf-8')}
            >
              <Download className="h-4 w-4" /> Export .md
            </button>
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => setChecked({})}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-stone-soft dark:bg-night-raised">
          <div
            className="h-full bg-olive transition-all"
            style={{ width: `${pct}%` }}
            aria-label={`Checklist completion ${pct}%`}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g, gi) => (
          <div
            key={g.title}
            className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface"
          >
            <h4 className="font-display text-sm font-bold text-ink dark:text-stone-100">{g.title}</h4>
            <ul className="mt-3 space-y-2.5">
              {g.items.map((item, ii) => {
                const key = `${gi}-${ii}`;
                const isDone = !!checked[key];
                return (
                  <li key={key}>
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-graphite dark:text-stone-300">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={(e) =>
                          setChecked((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 shrink-0 rounded accent-vermilion"
                      />
                      <span className={isDone ? 'line-through text-muted' : ''}>{item}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
