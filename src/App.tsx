import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Eye,
  Film,
  Instagram,
  Mail,
  Play,
  Scissors,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AdSlotBanner } from './components/AdSlotBanner';
import { ServiceIcon } from './components/ServiceIcon';
import { ProjectArtwork } from './components/ProjectArtwork';
import { ContactSection } from './components/ContactSection';
import type { LegalDocKey } from './components/LegalPage';
import { sanitizeExternalHref } from './lib/media';
import { fetchPublicBootstrap } from './lib/supabase-data';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const LegalPage = lazy(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage })),
);
const VideoPreviewModal = lazy(() =>
  import('./components/VideoPreviewModal').then((m) => ({ default: m.VideoPreviewModal })),
);
const ExploreAdModal = lazy(() =>
  import('./components/ExploreAdModal').then((m) => ({ default: m.ExploreAdModal })),
);
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_AD_SLOTS,
  INITIAL_PROJECTS,
  INITIAL_SERVICES,
} from './db/seed-data';
import {
  PORTFOLIO_CATEGORIES,
  type AdSlotItem,
  type ProjectItem,
  type ServiceItem,
  type SiteSettingsItem,
} from './types';

type AppRoute =
  | { view: 'home' }
  | { view: 'admin' }
  | { view: 'legal'; doc: LegalDocKey };

function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin') return { view: 'admin' };
  if (clean === '/privacy') return { view: 'legal', doc: 'privacy' };
  if (clean === '/terms') return { view: 'legal', doc: 'terms' };
  if (clean === '/disclaimer') return { view: 'legal', doc: 'disclaimer' };
  return { view: 'home' };
}

const BOOTSTRAP_CACHE_KEY = 'master_edits_bootstrap_v1';

interface CachedBootstrap {
  settings?: SiteSettingsItem;
  services?: ServiceItem[];
  projects?: ProjectItem[];
  adSlots?: AdSlotItem[];
}

function readCachedBootstrap(): CachedBootstrap | null {
  try {
    const raw = window.localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedBootstrap;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

const FALLBACK_SETTINGS: SiteSettingsItem = { ...DEFAULT_SITE_SETTINGS };
const FALLBACK_SERVICES: ServiceItem[] = INITIAL_SERVICES.map((s, idx) => ({
  id: idx + 1,
  ...s,
}));
const FALLBACK_PROJECTS: ProjectItem[] = INITIAL_PROJECTS.map((p, idx) => ({
  id: idx + 1,
  ...p,
}));
const FALLBACK_AD_SLOTS: AdSlotItem[] = INITIAL_AD_SLOTS.map((a, idx) => ({
  id: idx + 1,
  ...a,
}));

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Creative Storytelling',
    icon: Sparkles,
    description:
      'Every cut serves a narrative arc designed to hook viewers inside the first two seconds and keep attention through the final frame.',
  },
  {
    title: 'Attention-Grabbing Visuals',
    icon: Eye,
    description:
      'Purposeful pacing, kinetic typography, and crisp visual contrast built specifically for modern mobile feeds and big-screen campaigns.',
  },
  {
    title: 'Professional Transitions',
    icon: Scissors,
    description:
      'Invisible match cuts, rhythmic speed-ramps, and clean motion-matched transitions that feel intentional instead of cluttered.',
  },
  {
    title: 'High-Quality Editing',
    icon: Award,
    description:
      'Cinema-calibrated color grading, layered SFX mixing, and reliable 4K mastering delivered ready for every social and ad channel.',
  },
];

function ProjectCard({
  project,
  onSelect,
}: {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
}) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e0e13] transition-colors duration-200 hover:border-violet-500/45"
    >
      <button
        type="button"
        onClick={() => onSelect(project)}
        aria-label={`Preview ${project.title}`}
        className="relative aspect-[4/3] w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400"
      >
        <ProjectArtwork project={project} />

        {/* Subtle gradient scrim + centered play affordance */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-95" />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-all duration-200 group-hover:scale-110 group-hover:border-violet-400 group-hover:bg-violet-600">
            <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
          </span>
        </div>

        {/* Bottom quiet duration indicator */}
        <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/70 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-200 backdrop-blur-sm">
          {project.duration}
        </div>
      </button>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="text-violet-300">{project.category}</span>
            {project.clientName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{project.clientName}</span>
              </>
            )}
          </div>
          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-white">
            <button
              type="button"
              onClick={() => onSelect(project)}
              className="text-left transition-colors hover:text-violet-200 focus-visible:outline-none focus-visible:underline"
            >
              {project.title}
            </button>
          </h3>
          {project.summary && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {project.summary}
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export default function App() {
  const cached = useMemo(() => readCachedBootstrap(), []);
  const [route, setRoute] = useState<AppRoute>(() => resolveRoute(window.location.pathname));
  const [settings, setSettings] = useState<SiteSettingsItem>(
    cached?.settings || FALLBACK_SETTINGS,
  );
  const [services, setServices] = useState<ServiceItem[]>(
    cached?.services?.length ? cached.services : FALLBACK_SERVICES,
  );
  const [projects, setProjects] = useState<ProjectItem[]>(
    cached?.projects?.length ? cached.projects : FALLBACK_PROJECTS,
  );
  const [adSlots, setAdSlots] = useState<AdSlotItem[]>(
    cached?.adSlots?.length ? cached.adSlots : FALLBACK_AD_SLOTS,
  );
  const [activeCategory, setActiveCategory] = useState<string>('All Projects');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [exploreAdOpen, setExploreAdOpen] = useState(false);
  const [creatorPhotoError, setCreatorPhotoError] = useState(false);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setRoute(resolveRoute(path));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadBootstrapData = useCallback(async () => {
    try {
      const data = await fetchPublicBootstrap();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.services) && data.services.length > 0) {
        setServices(data.services);
      }
      if (Array.isArray(data.projects) && data.projects.length > 0) {
        setProjects(data.projects);
      }
      if (Array.isArray(data.adSlots) && data.adSlots.length > 0) {
        setAdSlots(data.adSlots);
      }
      try {
        window.localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
      } catch {
        // Ignore storage quota errors
      }
    } catch {
      // Keep clean seeded / cached content visible before Supabase schema setup / offline
    }
  }, []);

  useEffect(() => {
    loadBootstrapData();
  }, [loadBootstrapData]);

  useEffect(() => {
    setCreatorPhotoError(false);
  }, [settings.creatorPhotoUrl]);

  const adSlotByKey = useMemo(() => {
    const map: Record<string, AdSlotItem> = {};
    for (const slot of adSlots) {
      map[slot.slotKey] = slot;
    }
    return map;
  }, [adSlots]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All Projects') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [activeCategory, projects]);

  const instagramHref = sanitizeExternalHref(settings.instagramUrl);

  // Admin dashboard route (lazy-loaded so homepage stays lightweight)
  if (route.view === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#080808] text-sm text-zinc-400">
            Loading studio console...
          </div>
        }
      >
        <AdminDashboard
          onBackToSite={() => navigate('/')}
          onDataUpdated={() => {
            loadBootstrapData();
          }}
        />
      </Suspense>
    );
  }

  // Legal pages route (lazy-loaded)
  if (route.view === 'legal') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#080808] text-sm text-zinc-400">
            Loading page...
          </div>
        }
      >
        <LegalPage
          docKey={route.doc}
          brandName={settings.brandName}
          contactEmail={settings.contactEmail}
          onBack={() => navigate('/')}
        />
      </Suspense>
    );
  }

  // Split services & portfolio cleanly to mount required mid-section Adsterra slots
  const firstServices = services.slice(0, 4);
  const remainingServices = services.slice(4);
  const firstProjects = filteredProjects.slice(0, 6);
  const remainingProjects = filteredProjects.slice(6);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#080808] text-zinc-100">
        <Navbar
          brandName={settings.brandName}
          onNavigateHome={() => navigate('/')}
        />

        {/* AD SLOT 1: Header Top Banner */}
        <div className="border-b border-white/[0.05] bg-[#080808] px-4 py-3 sm:px-6 lg:px-8">
          <AdSlotBanner slot={adSlotByKey['header-top-banner']} />
        </div>

        <main>
          {/* HERO SECTION */}
          <HeroSection
            heading={settings.heroHeading}
            subtitle={settings.heroSubtitle}
            onExploreWork={() => {
              const exploreSlot = adSlotByKey['explore-work-banner'];
              const hasEmbed = Boolean(exploreSlot?.embedCode.trim());
              const hasLink = Boolean((exploreSlot?.adLinkUrl || '').trim());
              if (exploreSlot?.isEnabled && (hasEmbed || hasLink)) {
                setExploreAdOpen(true);
                return;
              }
              document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          {/* AD SLOT 2: Below Hero Banner */}
          <div className="px-4 py-8 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['below-hero-banner']} />
          </div>

          {/* ABOUT SECTION */}
          <section id="about" className="relative py-16 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
                {/* Editable creator profile photo area */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-5"
                >
                  <div className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden rounded-2xl border border-white/12 bg-[#101015] lg:h-full lg:max-w-none">
                    {settings.creatorPhotoUrl && !creatorPhotoError ? (
                      <img
                        src={settings.creatorPhotoUrl}
                        alt={`${settings.creatorName} – ${settings.creatorRole}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setCreatorPhotoError(true)}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-violet-950/60 via-[#0d0d13] to-sky-950/40 p-6 text-center">
                        <UserIcon className="h-14 w-14 text-zinc-500" aria-hidden="true" />
                        <p className="mt-3 text-sm text-zinc-400">{settings.creatorName}</p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-6">
                      <p className="font-display text-lg font-semibold text-white">
                        {settings.creatorName}
                      </p>
                      <p className="text-xs text-zinc-300">{settings.creatorRole}</p>
                    </div>
                  </div>
                </motion.div>

                {/* About copy */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col justify-center lg:col-span-7"
                >
                  <p className="text-sm font-medium text-violet-300">About the Studio</p>
                  <h2 className="text-balance mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {settings.aboutHeading}
                  </h2>
                  <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                    {settings.aboutDescription}
                  </p>

                  <div className="mt-8 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
                    <div>
                      <p className="text-sm font-semibold text-white">Retention First</p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        Opening hooks and visual pacing engineered to stop the scroll immediately.
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Color &amp; Sound</p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        Balanced film-inspired LUTs paired with crisp foley and voice clarity.
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Built for Brands</p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        Multi-aspect masters delivered ready for Instagram, YouTube, and paid ads.
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <a
                      href="#contact"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-violet-400/60 hover:bg-white/[0.08]"
                    >
                      Book an Edit
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* AD SLOT 3: Between About and Services */}
          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['between-about-services']} />
          </div>

          {/* SERVICES SECTION */}
          <section id="services" className="cv-auto relative py-16 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-sky-400">Editing Capabilities</p>
                <h2 className="text-balance mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Services Built for Modern Attention
                </h2>
                <p className="mt-3 text-base leading-relaxed text-zinc-400">
                  From fast-turnaround vertical reels to full-scale product launches, every
                  deliverable is crafted for clarity, rhythm, and conversion.
                </p>
              </div>

              {/* First 4 service cards */}
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {firstServices.map((service, idx) => (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.35,
                      delay: idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0e0e13]/90 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-violet-500/45 hover:bg-[#121219]"
                  >
                    <div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-violet-600/15 text-violet-300 transition-colors group-hover:border-sky-400/40 group-hover:bg-sky-500/15 group-hover:text-sky-300">
                        <ServiceIcon name={service.icon} />
                      </div>
                      <h3 className="mt-5 font-display text-lg font-semibold leading-snug text-white">
                        {service.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                        {service.description}
                      </p>
                    </div>
                    {service.deliverable && (
                      <p className="mt-5 border-t border-white/[0.07] pt-3.5 text-xs text-zinc-500">
                        {service.deliverable}
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* AD SLOT 4: Between Services Cards */}
              {remainingServices.length > 0 && (
                <div className="my-8">
                  <AdSlotBanner slot={adSlotByKey['between-services-cards']} />
                </div>
              )}

              {/* Remaining service cards */}
              {remainingServices.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {remainingServices.map((service, idx) => (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.35,
                        delay: idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0e0e13]/90 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-sky-500/45 hover:bg-[#121219]"
                    >
                      <div>
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-sky-500/12 text-sky-300 transition-colors group-hover:border-violet-400/40 group-hover:bg-violet-600/15 group-hover:text-violet-300">
                          <ServiceIcon name={service.icon} />
                        </div>
                        <h3 className="mt-5 font-display text-lg font-semibold leading-snug text-white">
                          {service.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                          {service.description}
                        </p>
                      </div>
                      {service.deliverable && (
                        <p className="mt-5 border-t border-white/[0.07] pt-3.5 text-xs text-zinc-500">
                          {service.deliverable}
                        </p>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* AD SLOT 5: Before Portfolio Section */}
          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['before-portfolio-section']} />
          </div>

          {/* PORTFOLIO GALLERY SECTION */}
          <section
            id="portfolio"
            className="cv-auto border-y border-white/[0.06] bg-[#0a0a0e] py-20 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-sm font-medium text-violet-300">Selected Work</p>
                  <h2 className="text-balance mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    Portfolio Showreel &amp; Edits
                  </h2>
                  <p className="mt-2 text-sm text-zinc-400 sm:text-base">
                    Browse {projects.length} curated editing showcases across short-form, ads,
                    commercial films, and motion design. Click any frame to preview.
                  </p>
                </div>

                {/* Category Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filter portfolio by category"
                  className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1.5"
                >
                  {PORTFOLIO_CATEGORIES.map((category) => {
                    const active = activeCategory === category;
                    return (
                      <button
                        key={category}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setActiveCategory(category)}
                        className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="mt-12 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
                  <Film className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
                  <p className="mt-3 text-sm text-zinc-400">
                    No projects in this category yet.
                  </p>
                </div>
              ) : (
                <>
                  {/* First 6 portfolio items */}
                  <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {firstProjects.map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        onSelect={setSelectedProject}
                      />
                    ))}
                  </div>

                  {/* AD SLOT 6: Between Portfolio Projects */}
                  {remainingProjects.length > 0 && (
                    <div className="my-10">
                      <AdSlotBanner slot={adSlotByKey['between-portfolio-projects']} />
                    </div>
                  )}

                  {/* Remaining portfolio items */}
                  {remainingProjects.length > 0 && (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {remainingProjects.map((project) => (
                        <ProjectCard
                          key={project.id}
                          project={project}
                          onSelect={setSelectedProject}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* AD SLOT 7: Below Portfolio Section */}
          <div className="px-4 py-8 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['below-portfolio-section']} />
          </div>

          {/* WHY CHOOSE MASTER EDITS */}
          <section className="py-16 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-sky-400">Why Choose Us</p>
                <h2 className="text-balance mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Why Brands Work with {settings.brandName}
                </h2>
              </div>

              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {WHY_CHOOSE_ITEMS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.35,
                        delay: idx * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="rounded-2xl border border-white/10 bg-[#0e0e13]/85 p-6 transition-colors duration-200 hover:border-white/25"
                    >
                      <Icon className="h-5 w-5 text-violet-300" aria-hidden="true" />
                      <h3 className="mt-4 font-display text-lg font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {item.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* AD SLOT 8: Between Why Choose Us and Contact */}
          <div className="px-4 py-6 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['between-why-contact']} />
          </div>

          {/* CONTACT SECTION */}
          <ContactSection
            settings={settings}
            serviceTitles={services.map((s) => s.title)}
          />

          {/* AD SLOT 9: Above Footer Banner */}
          <div className="border-t border-white/[0.06] px-4 py-8 sm:px-6 lg:px-8">
            <AdSlotBanner slot={adSlotByKey['above-footer-banner']} />
          </div>
        </main>

        {/* FOOTER */}
        <footer className="border-t border-white/10 bg-[#060608] px-4 pb-10 pt-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-5">
                <a
                  href="#home"
                  className="font-display text-xl font-extrabold tracking-tight text-white"
                >
                  {settings.brandName}
                </a>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
                  {settings.footerDescription}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:border-violet-400/50 hover:text-white"
                  >
                    <Instagram className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    aria-label="Email Studio"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:border-sky-400/50 hover:text-white"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 md:col-span-7 md:justify-items-end">
                <div>
                  <h3 className="text-sm font-semibold text-white">Navigation</h3>
                  <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
                    <li>
                      <a href="#home" className="hover:text-white">
                        Home
                      </a>
                    </li>
                    <li>
                      <a href="#about" className="hover:text-white">
                        About
                      </a>
                    </li>
                    <li>
                      <a href="#services" className="hover:text-white">
                        Services
                      </a>
                    </li>
                    <li>
                      <a href="#portfolio" className="hover:text-white">
                        Portfolio
                      </a>
                    </li>
                    <li>
                      <a href="#contact" className="hover:text-white">
                        Contact
                      </a>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-white">Legal &amp; Studio</h3>
                  <ul className="mt-3 space-y-2.5 text-sm text-zinc-400">
                    <li>
                      <a
                        href="/privacy"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/privacy');
                        }}
                        className="hover:text-white"
                      >
                        Privacy Policy
                      </a>
                    </li>
                    <li>
                      <a
                        href="/terms"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/terms');
                        }}
                        className="hover:text-white"
                      >
                        Terms &amp; Conditions
                      </a>
                    </li>
                    <li>
                      <a
                        href="/disclaimer"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/disclaimer');
                        }}
                        className="hover:text-white"
                      >
                        Disclaimer
                      </a>
                    </li>
                    <li>
                      <a
                        href="/admin"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/admin');
                        }}
                        className="hover:text-violet-300"
                      >
                        Admin Dashboard
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* AD SLOT 10: Footer Advertisement */}
            <div className="mt-10 border-t border-white/[0.06] pt-8">
              <AdSlotBanner slot={adSlotByKey['footer-advertisement']} />
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-white/[0.06] pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
              <p>{settings.copyrightText}</p>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="transition-colors hover:text-zinc-300"
              >
                {settings.contactEmail}
              </a>
            </div>
          </div>
        </footer>

        {selectedProject && (
          <Suspense fallback={null}>
            <VideoPreviewModal
              project={selectedProject}
              onClose={() => setSelectedProject(null)}
            />
          </Suspense>
        )}

        {exploreAdOpen && (
          <Suspense fallback={null}>
            <ExploreAdModal
              open={exploreAdOpen}
              slot={adSlotByKey['explore-work-banner']}
              onClose={() => setExploreAdOpen(false)}
              onContinue={() => {
                setExploreAdOpen(false);
                document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
