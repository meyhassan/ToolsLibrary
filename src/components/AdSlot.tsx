interface AdSlotProps {
  format?: 'horizontal' | 'rectangle';
  label?: string;
}

/**
 * AdSense-ready responsive placement container.
 * Placed away from file upload/download buttons so accidental clicks cannot occur.
 * Remains clean and non-intrusive when ads are not yet configured or blocked.
 */
export function AdSlot({ format = 'horizontal', label = 'Advertisement slot' }: AdSlotProps) {
  return (
    <aside
      aria-label={label}
      className={`mx-auto w-full rounded-xl border border-dashed border-stone-line/90 bg-ivory/40 px-4 py-4 text-center dark:border-night-line dark:bg-night-surface/40 ${
        format === 'rectangle' ? 'max-w-xs min-h-[120px]' : 'max-w-5xl min-h-[76px]'
      } flex flex-col items-center justify-center`}
    >
      <span className="text-[11px] font-medium tracking-wide text-muted/80 dark:text-stone-500">
        Reserved for future AdSense placement · ToolsLibrary remains usable with ad blockers
      </span>
    </aside>
  );
}
