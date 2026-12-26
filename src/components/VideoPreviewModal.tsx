import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowUpRight, Clock, Film } from 'lucide-react';
import type { ProjectItem } from '../types';
import { parseVideoEmbed } from '../lib/media';
import { ProjectArtwork } from './ProjectArtwork';

interface VideoPreviewModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function VideoPreviewModal({ project, onClose }: VideoPreviewModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  const parsed = parseVideoEmbed(project?.videoUrl);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${project.title}`}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0f0f13] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="text-violet-300">{project.category}</span>
                  {project.clientName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{project.clientName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {project.duration}
                  </span>
                </div>
                <h3 className="mt-1 truncate text-lg font-semibold text-white sm:text-xl">
                  {project.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close video preview"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-300 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video viewport */}
            <div className="relative aspect-video w-full bg-black">
              {parsed.kind === 'iframe' ? (
                <iframe
                  title={project.title}
                  src={parsed.src}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : parsed.kind === 'video' ? (
                <video
                  src={parsed.src}
                  controls
                  autoPlay
                  playsInline
                  poster={project.thumbnailUrl || undefined}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="relative flex h-full w-full items-center justify-center">
                  <ProjectArtwork project={project} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 px-6 text-center backdrop-blur-[2px]">
                    <Film className="mb-3 h-10 w-10 text-violet-300" aria-hidden="true" />
                    <p className="text-sm font-medium text-white">
                      Video preview URL ready to connect
                    </p>
                    <p className="mt-1 max-w-md text-xs text-zinc-400">
                      Add a YouTube, Vimeo, or direct MP4 URL for this project inside the Admin
                      Dashboard to enable embedded playback.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer details */}
            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="max-w-xl text-sm leading-relaxed text-zinc-400">
                {project.summary ||
                  'Edited by MASTER EDITS with precision pacing, custom grading, and layered sound design.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                Request Similar Edit
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
