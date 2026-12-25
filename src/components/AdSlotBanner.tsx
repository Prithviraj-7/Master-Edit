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
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        color: #e4e4e7;
        font-family: system-ui, sans-serif;
      }
    </style>
  </head>
  <body>
    ${embedCode}
  </body>
</html>`;
}

export function AdSlotBanner({ slot, className = '', compact = false }: AdSlotBannerProps) {
  if (!slot || !slot.isEnabled) {
    return null;
  }

  const trimmedCode = (slot.embedCode || '').trim();
  const hasLiveCode = trimmedCode.length > 0;
  const maxFrameHeight = Math.max(60, Math.min(slot.heightHint || 90, 320));

  return (
    <aside
      aria-label={`Advertisement: ${slot.name}`}
      data-ad-slot={slot.slotKey}
      className={`w-full ${className}`}
    >
      <div className={`mx-auto w-full ${compact ? 'max-w-xl' : 'max-w-5xl'}`}>
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] tracking-wide text-zinc-500">
          <span>Advertisement</span>
          <span className="font-mono tabular-nums text-zinc-600">{slot.formatLabel}</span>
        </div>

        {hasLiveCode ? (
          <div
            className="relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0d0d11]"
            style={{ minHeight: `${maxFrameHeight}px` }}
          >
            <iframe
              title={`Sponsored ad - ${slot.name}`}
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
              referrerPolicy="no-referrer"
              loading="lazy"
              srcDoc={buildIsolatedSrcDoc(trimmedCode)}
              className="w-full border-0"
              style={{
                height: `${maxFrameHeight}px`,
                maxWidth: `${Math.max(slot.widthHint || 970, 320)}px`,
              }}
            />
          </div>
        ) : (
          <div
            className={`relative flex w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 text-center ${
              compact ? 'py-3.5' : 'py-5'
            }`}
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
            </div>
            <p className="relative z-10 text-[11px] text-zinc-500">
              Ready for Adsterra publisher embed code in Admin Dashboard
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
