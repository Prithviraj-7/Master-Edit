import { useState } from 'react';
import { Film } from 'lucide-react';
import type { ProjectItem } from '../types';

interface ProjectArtworkProps {
  project: ProjectItem;
  className?: string;
}

const THEME_CONFIG: Record<
  string,
  {
    bg: string;
    glowA: string;
    glowB: string;
    accent: string;
    pattern: 'grid' | 'waveform' | 'aperture' | 'timeline' | 'prism' | 'horizon';
  }
> = {
  'violet-cinema': {
    bg: 'from-[#140c24] via-[#0b0b12] to-[#08080a]',
    glowA: 'bg-violet-600/30',
    glowB: 'bg-sky-500/20',
    accent: '#a78bfa',
    pattern: 'timeline',
  },
  'cobalt-pulse': {
    bg: 'from-[#091829] via-[#090d16] to-[#08080a]',
    glowA: 'bg-sky-500/30',
    glowB: 'bg-indigo-600/20',
    accent: '#38bdf8',
    pattern: 'aperture',
  },
  'indigo-motion': {
    bg: 'from-[#11122b] via-[#0b0b12] to-[#08080a]',
    glowA: 'bg-indigo-500/30',
    glowB: 'bg-violet-500/20',
    accent: '#818cf8',
    pattern: 'grid',
  },
  'steel-blue': {
    bg: 'from-[#0d1620] via-[#0a0c10] to-[#080808]',
    glowA: 'bg-blue-500/25',
    glowB: 'bg-violet-500/15',
    accent: '#60a5fa',
    pattern: 'aperture',
  },
  'kinetic-grid': {
    bg: 'from-[#160f2b] via-[#090b15] to-[#070709]',
    glowA: 'bg-purple-500/35',
    glowB: 'bg-cyan-400/20',
    accent: '#c084fc',
    pattern: 'grid',
  },
  'waveform-purple': {
    bg: 'from-[#1b0f2c] via-[#0c0a12] to-[#080808]',
    glowA: 'bg-violet-500/35',
    glowB: 'bg-blue-500/20',
    accent: '#a78bfa',
    pattern: 'waveform',
  },
  'aurora-glass': {
    bg: 'from-[#0b192c] via-[#130d24] to-[#08080a]',
    glowA: 'bg-sky-400/30',
    glowB: 'bg-fuchsia-500/20',
    accent: '#38bdf8',
    pattern: 'prism',
  },
  'horizon-blue': {
    bg: 'from-[#091827] via-[#090b11] to-[#080808]',
    glowA: 'bg-blue-600/30',
    glowB: 'bg-indigo-400/20',
    accent: '#60a5fa',
    pattern: 'horizon',
  },
  'obsidian-chrome': {
    bg: 'from-[#15151e] via-[#0c0c10] to-[#070708]',
    glowA: 'bg-violet-500/25',
    glowB: 'bg-sky-400/20',
    accent: '#a5b4fc',
    pattern: 'aperture',
  },
  'spectrum-lines': {
    bg: 'from-[#140e2a] via-[#0a1322] to-[#070709]',
    glowA: 'bg-fuchsia-500/25',
    glowB: 'bg-sky-500/25',
    accent: '#c084fc',
    pattern: 'waveform',
  },
  'prism-night': {
    bg: 'from-[#0c112b] via-[#170c26] to-[#070709]',
    glowA: 'bg-sky-500/30',
    glowB: 'bg-violet-600/30',
    accent: '#38bdf8',
    pattern: 'prism',
  },
  'timeline-slate': {
    bg: 'from-[#0f1320] via-[#0b0b10] to-[#080808]',
    glowA: 'bg-indigo-500/25',
    glowB: 'bg-sky-500/20',
    accent: '#818cf8',
    pattern: 'timeline',
  },
};

export function ProjectArtwork({ project, className = '' }: ProjectArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const theme = THEME_CONFIG[project.visualTheme] || THEME_CONFIG['violet-cinema'];
  const showImage = Boolean(project.thumbnailUrl && project.thumbnailUrl.trim() && !imageFailed);

  if (showImage) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#0c0c10] ${className}`}>
        <img
          src={project.thumbnailUrl}
          alt={`${project.title} – ${project.category} video edit by MASTER EDITS`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${theme.bg} ${className}`}
      role="img"
      aria-label={`${project.title} – ${project.category} visual frame`}
    >
      {/* Ambient glows */}
      <div
        className={`pointer-events-none absolute -left-8 -top-8 h-44 w-44 rounded-full blur-3xl transition-transform duration-700 group-hover:scale-125 ${theme.glowA}`}
      />
      <div
        className={`pointer-events-none absolute -bottom-10 -right-6 h-48 w-48 rounded-full blur-3xl transition-transform duration-700 group-hover:scale-125 ${theme.glowB}`}
      />

      {/* Custom SVG visual choreography per category/theme */}
      <svg
        viewBox="0 0 400 300"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-75 transition-transform duration-700 ease-out group-hover:scale-105"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {theme.pattern === 'grid' && (
          <g stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none">
            {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="300" />
            ))}
            {[50, 100, 150, 200, 250].map((y) => (
              <line key={y} x1="0" y1={y} x2="400" y2={y} />
            ))}
            <rect
              x="95"
              y="72"
              width="210"
              height="156"
              rx="12"
              stroke={theme.accent}
              strokeOpacity="0.6"
              strokeWidth="1.5"
            />
            <rect
              x="120"
              y="96"
              width="160"
              height="108"
              rx="8"
              stroke="#ffffff"
              strokeOpacity="0.22"
            />
          </g>
        )}

        {theme.pattern === 'waveform' && (
          <g>
            {[
              26, 48, 72, 42, 92, 126, 78, 56, 138, 108, 64, 96, 148, 88, 52, 118, 74, 44, 104, 60,
              38, 82, 50, 28,
            ].map((h, i) => (
              <rect
                key={i}
                x={36 + i * 14}
                y={150 - h / 2}
                width="6"
                height={h}
                rx="3"
                fill={i % 3 === 0 ? theme.accent : '#38bdf8'}
                fillOpacity={0.28 + (i % 5) * 0.12}
              />
            ))}
          </g>
        )}

        {theme.pattern === 'aperture' && (
          <g fill="none">
            <circle cx="200" cy="150" r="112" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
            <circle
              cx="200"
              cy="150"
              r="82"
              stroke={theme.accent}
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeDasharray="10 8"
            />
            <circle cx="200" cy="150" r="54" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="1" />
          </g>
        )}

        {theme.pattern === 'timeline' && (
          <g>
            <rect x="30" y="92" width="140" height="22" rx="4" fill={theme.accent} fillOpacity="0.35" />
            <rect x="180" y="92" width="190" height="22" rx="4" fill="#38bdf8" fillOpacity="0.22" />
            <rect x="30" y="128" width="220" height="20" rx="4" fill="#ffffff" fillOpacity="0.12" />
            <rect x="260" y="128" width="110" height="20" rx="4" fill={theme.accent} fillOpacity="0.28" />
            <rect x="30" y="162" width="95" height="18" rx="4" fill="#38bdf8" fillOpacity="0.3" />
            <rect x="135" y="162" width="235" height="18" rx="4" fill="#ffffff" fillOpacity="0.08" />
            <line x1="214" y1="62" x2="214" y2="220" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.5" />
            <circle cx="214" cy="62" r="4" fill="#ffffff" />
          </g>
        )}

        {theme.pattern === 'prism' && (
          <g fill="none">
            <polygon
              points="200,48 316,232 84,232"
              stroke={theme.accent}
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <polygon
              points="200,82 286,220 114,220"
              stroke="#38bdf8"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <line x1="40" y1="184" x2="360" y2="128" stroke="#ffffff" strokeOpacity="0.2" />
          </g>
        )}

        {theme.pattern === 'horizon' && (
          <g fill="none">
            <path
              d="M0 198 Q 100 132 200 176 T 400 148"
              stroke={theme.accent}
              strokeOpacity="0.55"
              strokeWidth="2"
            />
            <path
              d="M0 222 Q 110 168 220 202 T 400 176"
              stroke="#38bdf8"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <line x1="0" y1="242" x2="400" y2="242" stroke="rgba(255,255,255,0.12)" />
          </g>
        )}
      </svg>

      {/* Center subtle film label */}
      <div className="relative z-10 flex flex-col items-center gap-2 px-6 text-center">
        <Film className="h-5 w-5 text-white/50" aria-hidden="true" />
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
          {project.clientName || project.category}
        </span>
      </div>
    </div>
  );
}
