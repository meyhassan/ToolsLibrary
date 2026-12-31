import React, { useRef, useState } from 'react';
import { Upload, X, FileText, AlertCircle } from 'lucide-react';
import { formatBytes } from '../../lib/fileUtils';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  label: string;
  hint: string;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}

export function DropZone({ accept, multiple = false, label, hint, onFiles, disabled = false }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      className={`group relative flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors cursor-pointer min-h-[176px] ${
        dragging
          ? 'border-vermilion bg-vermilion/5 dark:bg-vermilion/10'
          : 'border-stone-line bg-ivory/60 hover:border-ink/50 hover:bg-stone-soft/50 dark:border-night-line dark:bg-night-raised/40 dark:hover:border-stone-400 dark:hover:bg-night-raised/80'
      } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-stone-line bg-paper text-ink transition-transform group-hover:-translate-y-0.5 dark:border-night-line dark:bg-night-surface dark:text-stone-100">
        <Upload className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="font-display text-base font-semibold text-ink dark:text-stone-100">{label}</p>
      <p className="mt-1.5 max-w-md text-sm text-muted dark:text-stone-400">{hint}</p>
      <span className="mt-4 inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-ivory transition-colors group-hover:bg-vermilion dark:bg-ivory dark:text-ink dark:group-hover:bg-vermilion dark:group-hover:text-white whitespace-nowrap shrink-0">
        {multiple ? 'Choose files' : 'Choose file'}
      </span>
    </div>
  );
}

export function ProgressBar({ percent, message }: { percent: number; message: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="rounded-lg border border-stone-line bg-ivory/70 p-4 dark:border-night-line dark:bg-night-raised/60" role="status" aria-live="polite">
      <div className="flex items-center justify-between text-xs font-medium text-graphite dark:text-stone-300">
        <span>{message}</span>
        <span className="font-mono tabular-nums">{clamped}%</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-soft dark:bg-night-line">
        <div
          className="h-full bg-vermilion transition-[width] duration-150"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function InlineAlert({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info';
  children: React.ReactNode;
}) {
  const styles = {
    error: 'border-red-300 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200',
    success: 'border-olive/40 bg-olive/10 text-ink dark:border-olive/50 dark:bg-olive/15 dark:text-stone-100',
    info: 'border-stone-line bg-ivory/80 text-graphite dark:border-night-line dark:bg-night-raised/60 dark:text-stone-300',
  };
  return (
    <div className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function FileRow({
  file,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  file: File;
  index: number;
  total: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-soft py-3 last:border-b-0 dark:border-night-line">
      <div className="flex min-w-0 items-center gap-3">
        <FileText className="h-4 w-4 shrink-0 text-muted dark:text-stone-400" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink dark:text-stone-100">{file.name}</p>
          <p className="text-xs text-muted dark:text-stone-400 font-mono tabular-nums">
            {formatBytes(file.size)} · {index + 1} of {total}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {onMoveUp && (
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            className="min-h-[38px] sm:min-h-0 rounded-md border border-stone-line px-2.5 py-1.5 text-xs font-medium text-graphite hover:bg-stone-soft disabled:opacity-35 dark:border-night-line dark:text-stone-300 dark:hover:bg-night-raised whitespace-nowrap"
            aria-label={`Move ${file.name} up`}
          >
            Up
          </button>
        )}
        {onMoveDown && (
          <button
            type="button"
            disabled={index === total - 1}
            onClick={onMoveDown}
            className="min-h-[38px] sm:min-h-0 rounded-md border border-stone-line px-2.5 py-1.5 text-xs font-medium text-graphite hover:bg-stone-soft disabled:opacity-35 dark:border-night-line dark:text-stone-300 dark:hover:bg-night-raised whitespace-nowrap"
            aria-label={`Move ${file.name} down`}
          >
            Down
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-muted hover:bg-stone-soft hover:text-ink dark:text-stone-400 dark:hover:bg-night-raised dark:hover:text-white"
          aria-label={`Remove ${file.name}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export const primaryBtnClass =
  'inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-vermilion disabled:opacity-45 disabled:pointer-events-none dark:bg-ivory dark:text-ink dark:hover:bg-vermilion dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0';

export const accentBtnClass =
  'inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 rounded-lg bg-vermilion px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-vermilion-hover disabled:opacity-45 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0';

export const secondaryBtnClass =
  'inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 rounded-lg border border-stone-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-stone-soft disabled:opacity-45 disabled:pointer-events-none dark:border-night-line dark:bg-night-surface dark:text-stone-100 dark:hover:bg-night-raised cursor-pointer whitespace-nowrap shrink-0';

export const inputClass =
  'w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-stone-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-vermilion focus:outline-none dark:border-night-line dark:bg-night-raised dark:text-stone-100 dark:placeholder:text-stone-500';

export const labelClass = 'block text-xs font-medium text-graphite dark:text-stone-300 mb-1.5';
