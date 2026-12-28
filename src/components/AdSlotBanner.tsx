import type { AdSlotItem } from '../types';

interface AdSlotBannerProps {
  slot: AdSlotItem | undefined;
  className?: string;
  compact?: boolean;
}

function buildIsolatedSrcDoc(embedCode: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <base target="_blank" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        min-height: 100%;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        color: #e4e4e7;
        font-family: system-ui, sans-serif;
      }
      iframe, img {
        max-width: 100%;
        border: 0;
      }
    </style>
  </head>
  <body>
    ${embedCode}
  </body>
</html>`;
}

export function AdSlotBanner({ slot, className = '' }: AdSlotBannerProps) {
  if (!slot || !slot.isEnabled) {
    return null;
  }

  const trimmedCode = (slot.embedCode || '').trim();
  const hasLiveCode = trimmedCode.length > 0;
  const targetWidth = slot.widthHint || 728;
  const targetHeight = slot.heightHint || 90;
  const isAboveFold = slot.slotNumber <= 2;

  return (
    <aside
      aria-label={`Advertisement: ${slot.name}`}
      data-ad-slot={slot.slotKey}
      className={`w-full ${className}`}
    >
      <div className="mx-auto w-full max-w-[728px]">
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] tracking-wide text-zinc-500">
          <span>Advertisement</span>
          <span className="font-mono tabular-nums text-zinc-600">
            {slot.formatLabel || `${targetWidth} × ${targetHeight}`}
          </span>
        </div>

        {hasLiveCode ? (
          <div className="relative flex w-full items-center justify-center overflow-x-auto overflow-y-hidden rounded-xl border border-white/10 bg-[#0d0d11]">
            <div
              className="relative mx-auto shrink-0"
              style={{
                width: `${targetWidth}px`,
                height: `${targetHeight}px`,
                maxWidth: '100%',
                minWidth: `min(100%, ${targetWidth}px)`,
              }}
            >
              <iframe
                title={`Sponsored ad - ${slot.name}`}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
                referrerPolicy="no-referrer-when-downgrade"
                loading={isAboveFold ? 'eager' : 'lazy'}
                srcDoc={buildIsolatedSrcDoc(trimmedCode)}
                style={{ width: '100%', height: `${targetHeight}px` }}
                className="block border-0"
              />
            </div>
          </div>
        ) : (
          <div
            className="relative flex w-full flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 text-center"
            style={{
              aspectRatio: `${targetWidth} / ${targetHeight}`,
              minHeight: '64px',
            }}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.06),transparent_70%)]" />
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-medium text-zinc-300">
              <span>{slot.name}</span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="font-mono text-[11px] tabular-nums text-violet-300/90">
                Slot {String(slot.slotNumber).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="hidden text-zinc-600 sm:inline">
                ·
              </span>
              <span className="hidden font-mono text-[11px] tabular-nums text-zinc-400 sm:inline">
                {targetWidth}×{targetHeight}
              </span>
            </div>
            <p className="relative z-10 hidden text-[11px] text-zinc-500 sm:block">
              Ready for Adsterra publisher embed code in Admin Dashboard
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
