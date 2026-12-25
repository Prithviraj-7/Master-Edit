import { motion } from 'framer-motion';
import { ArrowDownRight, MessageCircle, Play } from 'lucide-react';

interface HeroSectionProps {
  heading: string;
  subtitle: string;
  whatsappHref: string;
  onExploreWork: () => void;
}

const STUDIO_METRICS = [
  { value: '240+', label: 'Campaigns & reels delivered' },
  { value: '48 hrs', label: 'Typical short-form turnaround' },
  { value: '18M+', label: 'Organic & paid video views' },
  { value: '4K HDR', label: 'Master color & audio grading' },
];

export function HeroSection({
  heading,
  subtitle,
  whatsappHref,
  onExploreWork,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-white/[0.06] bg-[#080808] pb-14 pt-10 sm:pb-20 sm:pt-14"
    >
      {/* Subtle electric purple & neon blue atmospheric gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-[460px] w-[540px] rounded-full bg-violet-600/16 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-10 h-[420px] w-[480px] rounded-full bg-sky-500/12 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split-screen hero: typography + cinema suite visual */}
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm font-medium tracking-wide text-violet-300"
            >
              Creative Post-Production Studio
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="text-balance mt-4 font-display text-[clamp(2.35rem,4.4vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-white"
            >
              {heading}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg"
            >
              {subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={onExploreWork}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                Explore My Work
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-zinc-100 backdrop-blur-md transition-all duration-200 hover:border-sky-400/50 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <MessageCircle className="h-4 w-4 text-sky-400" aria-hidden="true" />
                Hire Me on WhatsApp
              </a>
            </motion.div>
          </div>

          {/* Right column: Editing Suite Visual + Animated Timeline */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:col-span-6"
          >
            <div className="relative flex min-h-[290px] flex-1 flex-col justify-end overflow-hidden rounded-2xl border border-white/12 bg-[#0e0e13] shadow-[0_0_80px_-24px_rgba(139,92,246,0.35)] sm:min-h-[380px]">
              <img
                src="/src/assets/images/hero_editing_suite_1798206114577.jpg"
                alt="Dark cinematic color grading and video editing suite at MASTER EDITS"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              {/* Measured contrast scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/35 to-transparent" />

              {/* Animated editing timeline overlay */}
              <div className="relative z-10 m-4 rounded-xl border border-white/12 bg-[#09090d]/85 p-3.5 backdrop-blur-md sm:m-5 sm:p-4">
                <div className="mb-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-400">
                  <span className="inline-flex items-center gap-2 text-zinc-200">
                    <Play className="h-3 w-3 fill-violet-400 text-violet-400" aria-hidden="true" />
                    Showreel_Master_Cut.prproj
                  </span>
                  <span>00:01:24:18</span>
                </div>

                {/* Multi-track timeline bars */}
                <div className="relative space-y-1.5 overflow-hidden rounded-md bg-black/50 p-2">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-[30%] rounded-sm bg-violet-500/70" />
                    <div className="h-3 w-[42%] rounded-sm bg-violet-400/45" />
                    <div className="h-3 w-[28%] rounded-sm bg-sky-500/60" />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-2.5 w-[18%] rounded-sm bg-sky-400/50" />
                    <div className="h-2.5 w-[50%] rounded-sm bg-white/20" />
                    <div className="h-2.5 w-[32%] rounded-sm bg-violet-400/55" />
                  </div>
                  <div className="flex gap-1">
                    <div className="h-2 w-[45%] rounded-sm bg-emerald-400/35" />
                    <div className="h-2 w-[55%] rounded-sm bg-sky-400/35" />
                  </div>

                  {/* Animated playhead sweeping across timeline */}
                  <div
                    aria-hidden="true"
                    className="animate-playhead pointer-events-none absolute inset-y-0 left-0 w-full"
                  >
                    <div className="h-full w-px bg-white/85 shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-width metrics row below hero split */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4 sm:gap-8">
          {STUDIO_METRICS.map((metric) => (
            <div key={metric.label}>
              <p className="font-display text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Subtle marquee ribbon divider */}
      <div
        aria-hidden="true"
        className="mt-14 overflow-hidden border-t border-white/[0.06] pt-5"
      >
        <div className="animate-marquee-slow flex w-max gap-10 whitespace-nowrap text-xs tracking-[0.22em] text-zinc-600 uppercase">
          {[
            'Instagram Reels',
            'YouTube Shorts',
            'UGC Advertisements',
            'Product Commercials',
            'Cinematic Grading',
            'Motion Graphics',
            'Promotional Films',
            'Sound Design',
            'Instagram Reels',
            'YouTube Shorts',
            'UGC Advertisements',
            'Product Commercials',
            'Cinematic Grading',
            'Motion Graphics',
            'Promotional Films',
            'Sound Design',
          ].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-10">
              <span>{item}</span>
              <span className="text-violet-500/50">·</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
