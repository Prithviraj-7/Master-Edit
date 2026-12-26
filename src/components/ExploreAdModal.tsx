import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, ExternalLink, X } from 'lucide-react';
import type { AdSlotItem } from '../types';
import { sanitizeExternalHref } from '../lib/media';
import { AdSlotBanner } from './AdSlotBanner';

interface ExploreAdModalProps {
  open: boolean;
  slot: AdSlotItem | undefined;
  onContinue: () => void;
  onClose: () => void;
}

export function ExploreAdModal({ open, slot, onContinue, onClose }: ExploreAdModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const hasEmbedCode = Boolean(slot?.embedCode && slot.embedCode.trim().length > 0);
  const safeAdLink = sanitizeExternalHref(slot?.adLinkUrl);
  const hasAdLink = Boolean(
    slot?.adLinkUrl && slot.adLinkUrl.trim().length > 0 && safeAdLink !== '#',
  );

  return (
    <AnimatePresence>
      {open && slot && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Sponsored preview before portfolio"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[780px] rounded-2xl border border-white/15 bg-[#0f0f14] p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/10 pb-3.5">
              <div>
                <p className="text-xs font-medium text-zinc-400">Sponsored Message</p>
                <h3 className="font-display text-lg font-semibold text-white">
                  Quick sponsor option before you explore the portfolio
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sponsored message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-300 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {hasEmbedCode && <AdSlotBanner slot={slot} />}

            {hasAdLink && (
              <div
                className={`flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between ${
                  hasEmbedCode ? 'mt-4' : ''
                }`}
              >
                <div>
                  <p className="text-xs text-zinc-400">Advertisement · External Link</p>
                  <p className="mt-0.5 text-sm font-medium text-white">
                    Open sponsored offer in a new tab
                  </p>
                </div>
                <a
                  href={safeAdLink}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Visit Sponsor Link
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-500">
                No ad click required — continue straight to the portfolio anytime.
              </p>
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                Continue to Portfolio
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
