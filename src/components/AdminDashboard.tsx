import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Check,
  Film,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
  Wrench,
  Edit3,
  X,
} from 'lucide-react';
import { formatSupabaseAuthError, supabase } from '../lib/supabase';
import {
  checkIsCurrentUserAdmin,
  createProject,
  createService,
  deleteMessage,
  deleteProject,
  deleteService,
  fetchAdminOverview,
  updateAdSlot,
  updateMessageStatus,
  updateProject,
  updateService,
  updateSiteSettings,
  uploadMediaImage,
} from '../lib/supabase-data';
import { SERVICE_ICON_OPTIONS, ServiceIcon } from './ServiceIcon';
import type {
  AdSlotItem,
  ContactMessageItem,
  ProjectItem,
  ServiceItem,
  SiteSettingsItem,
} from '../types';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onDataUpdated: () => void;
}

type AdminTab = 'overview' | 'projects' | 'services' | 'ads' | 'messages' | 'settings';

const PROJECT_CATEGORIES = [
  'Reels',
  'UGC Ads',
  'Product Ads',
  'Cinematic Edits',
  'Motion Graphics',
] as const;

const VISUAL_THEMES = [
  'violet-cinema',
  'cobalt-pulse',
  'indigo-motion',
  'steel-blue',
  'kinetic-grid',
  'waveform-purple',
  'aurora-glass',
  'horizon-blue',
  'obsidian-chrome',
  'spectrum-lines',
  'prism-night',
  'timeline-slate',
];

const EMPTY_PROJECT_FORM = {
  title: '',
  category: 'Reels',
  clientName: '',
  duration: '0:30',
  summary: '',
  thumbnailUrl: '',
  videoUrl: '',
  visualTheme: 'violet-cinema',
  aspectRatio: '4:3',
  isFeatured: false,
  displayOrder: 1,
};

const EMPTY_SERVICE_FORM = {
  title: '',
  icon: 'film',
  description: '',
  deliverable: '',
  displayOrder: 1,
  isActive: true,
};

export function AdminDashboard({ onBackToSite, onDataUpdated }: AdminDashboardProps) {
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [roleChecking, setRoleChecking] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [adSlots, setAdSlots] = useState<AdSlotItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [settings, setSettings] = useState<SiteSettingsItem | null>(null);

  // Project editor state
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Service editor state
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM);

  // Ad slot drafts indexed by id
  const [adDrafts, setAdDrafts] = useState<Record<number, AdSlotItem>>({});
  const [savingSlotId, setSavingSlotId] = useState<number | null>(null);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettingsItem | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingCreatorPhoto, setUploadingCreatorPhoto] = useState(false);

  const showToast = useCallback((kind: 'success' | 'error', text: string) => {
    setBanner({ kind, text });
    window.setTimeout(() => {
      setBanner((current) => (current?.text === text ? null : current));
    }, 4500);
  }, []);

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAdminOverview();
      setProjects(data.projects || []);
      setServices(data.services || []);
      setAdSlots(data.adSlots || []);
      setMessages(data.messages || []);
      setSettings(data.settings || null);
      setSettingsDraft(data.settings || null);

      const drafts: Record<number, AdSlotItem> = {};
      for (const slot of (data.adSlots || []) as AdSlotItem[]) {
        drafts[slot.id] = { ...slot };
      }
      setAdDrafts(drafts);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);

  // Step 1: Subscribe to Supabase Auth state purely with synchronous React updates
  // (never call async Supabase RPC/signOut inside onAuthStateChange to prevent auth-lock deadlocks).
  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSessionUser(data.session?.user ?? null);
        setSessionToken(data.session?.access_token ?? null);
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setSessionUser(null);
        setSessionToken(null);
        setAuthReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSessionUser(session?.user ?? null);
      setSessionToken(session?.access_token ?? null);
      setAuthReady(true);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Step 2: Verify admin permissions outside the auth listener using the fresh access token
  useEffect(() => {
    if (!authReady) return;
    let active = true;

    if (!sessionUser || !sessionToken) {
      setAdminUser(null);
      setRole(null);
      setRoleChecking(false);
      return;
    }

    // If the signed-in account email has not been confirmed yet, surface exact fix
    if (!sessionUser.email_confirmed_at) {
      setAdminUser(null);
      setRole(null);
      setRoleChecking(false);
      setAuthError(
        'Your email is not confirmed yet. Open Supabase Dashboard → Authentication → Users, open your user, and confirm the email (or delete and recreate with "Auto Confirm User" checked).',
      );
      void supabase.auth.signOut().catch(() => undefined);
      return;
    }

    setRoleChecking(true);
    checkIsCurrentUserAdmin(sessionToken)
      .then(async (isAdmin) => {
        if (!active) return;
        if (!isAdmin) {
          setAdminUser(null);
          setRole(null);
          setAuthError('Access denied. Only the authorized studio administrator can sign in.');
          await supabase.auth.signOut().catch(() => undefined);
          return;
        }
        setAuthError('');
        setAdminUser(sessionUser);
        setRole('admin');
        setFailedAttempts(0);
        setLockedUntil(0);
        setRoleChecking(false);
        await loadOverview();
      })
      .catch(async (err) => {
        if (!active) return;
        setAdminUser(null);
        setRole(null);
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Could not verify administrator permissions.',
        );
        await supabase.auth.signOut().catch(() => undefined);
      })
      .finally(() => {
        if (active) setRoleChecking(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, sessionUser, sessionToken, loadOverview]);

  async function handleEmailSignIn(e: FormEvent) {
    e.preventDefault();
    if (signingIn) return;
    setAuthError('');

    const now = Date.now();
    if (lockedUntil > now) {
      const waitSec = Math.ceil((lockedUntil - now) / 1000);
      setAuthError(`Too many failed attempts. Please wait ${waitSec} seconds before retrying.`);
      return;
    }

    const email = loginEmail.trim().toLowerCase();
    if (!email || !loginPassword) {
      setAuthError('Please enter both your admin email and password.');
      return;
    }

    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: loginPassword,
      });
      if (error) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setLockedUntil(Date.now() + 30_000);
          setFailedAttempts(0);
          setAuthError('Too many failed attempts. Please wait 30 seconds and try again.');
        } else {
          setAuthError(formatSupabaseAuthError(error));
        }
      } else {
        setLoginPassword('');
        if (data.session?.user && data.session.access_token) {
          setSessionUser(data.session.user);
          setSessionToken(data.session.access_token);
          setAuthReady(true);
        }
      }
    } catch (err) {
      setAuthError(formatSupabaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setSessionUser(null);
    setSessionToken(null);
    setAdminUser(null);
    setRole(null);
    setAuthError('');
  }

  async function uploadImageFile(file: File): Promise<string> {
    return uploadMediaImage(file);
  }

  async function handleThumbnailUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadImageFile(file);
      setProjectForm((prev) => ({ ...prev, thumbnailUrl: url }));
      showToast('success', 'Thumbnail uploaded.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function handleCreatorPhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCreatorPhoto(true);
    try {
      const url = await uploadImageFile(file);
      setSettingsDraft((prev) => (prev ? { ...prev, creatorPhotoUrl: url } : prev));
      showToast('success', 'Profile photo uploaded. Save settings to apply.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingCreatorPhoto(false);
      e.target.value = '';
    }
  }

  // Project CRUD handlers
  function openCreateProject() {
    setEditingProjectId(null);
    setProjectForm({
      ...EMPTY_PROJECT_FORM,
      displayOrder: projects.length + 1,
    });
    setProjectModalOpen(true);
  }

  function openEditProject(project: ProjectItem) {
    setEditingProjectId(project.id);
    setProjectForm({
      title: project.title,
      category: project.category,
      clientName: project.clientName,
      duration: project.duration,
      summary: project.summary,
      thumbnailUrl: project.thumbnailUrl,
      videoUrl: project.videoUrl,
      visualTheme: project.visualTheme,
      aspectRatio: project.aspectRatio,
      isFeatured: project.isFeatured,
      displayOrder: project.displayOrder,
    });
    setProjectModalOpen(true);
  }

  async function handleSaveProject(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingProjectId) {
        await updateProject(editingProjectId, projectForm);
      } else {
        await createProject(projectForm);
      }
      setProjectModalOpen(false);
      await loadOverview();
      onDataUpdated();
      showToast('success', editingProjectId ? 'Project updated.' : 'Project added.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function handleDeleteProject(id: number) {
    try {
      await deleteProject(id);
      await loadOverview();
      onDataUpdated();
      showToast('success', 'Project deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  // Service CRUD handlers
  function openCreateService() {
    setEditingServiceId(null);
    setServiceForm({
      ...EMPTY_SERVICE_FORM,
      displayOrder: services.length + 1,
    });
    setServiceModalOpen(true);
  }

  function openEditService(service: ServiceItem) {
    setEditingServiceId(service.id);
    setServiceForm({
      title: service.title,
      icon: service.icon,
      description: service.description,
      deliverable: service.deliverable,
      displayOrder: service.displayOrder,
      isActive: service.isActive,
    });
    setServiceModalOpen(true);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingServiceId) {
        await updateService(editingServiceId, serviceForm);
      } else {
        await createService(serviceForm);
      }
      setServiceModalOpen(false);
      await loadOverview();
      onDataUpdated();
      showToast('success', editingServiceId ? 'Service updated.' : 'Service added.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  }

  async function handleDeleteService(id: number) {
    try {
      await deleteService(id);
      await loadOverview();
      onDataUpdated();
      showToast('success', 'Service deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  // Ad Slot update handler
  async function handleSaveAdSlot(id: number) {
    const draft = adDrafts[id];
    if (!draft) return;
    setSavingSlotId(id);
    try {
      const updated = await updateAdSlot(id, {
        name: draft.name,
        placementDescription: draft.placementDescription,
        formatLabel: draft.formatLabel,
        widthHint: Number(draft.widthHint) || 728,
        heightHint: Number(draft.heightHint) || 90,
        isEnabled: draft.isEnabled,
        embedCode: draft.embedCode,
        adLinkUrl: draft.adLinkUrl || '',
      });
      setAdSlots((prev) => prev.map((s) => (s.id === id ? updated : s)));
      setAdDrafts((prev) => ({ ...prev, [id]: updated }));
      onDataUpdated();
      showToast('success', `${draft.name} saved.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingSlotId(null);
    }
  }

  // Contact Message handlers
  async function handleUpdateMessageStatus(id: number, status: string) {
    try {
      await updateMessageStatus(id, status);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      showToast('success', `Marked as ${status}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleDeleteMessage(id: number) {
    try {
      await deleteMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast('success', 'Inquiry deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  // Site settings handler
  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    try {
      const updated = await updateSiteSettings({
        brandName: settingsDraft.brandName,
        heroHeading: settingsDraft.heroHeading,
        heroSubtitle: settingsDraft.heroSubtitle,
        aboutHeading: settingsDraft.aboutHeading,
        aboutDescription: settingsDraft.aboutDescription,
        creatorName: settingsDraft.creatorName,
        creatorRole: settingsDraft.creatorRole,
        creatorPhotoUrl: settingsDraft.creatorPhotoUrl,
        contactHeading: settingsDraft.contactHeading,
        contactEmail: settingsDraft.contactEmail,
        whatsappNumber: settingsDraft.whatsappNumber,
        whatsappMessage: settingsDraft.whatsappMessage,
        instagramUrl: settingsDraft.instagramUrl,
        youtubeUrl: settingsDraft.youtubeUrl,
        twitterUrl: settingsDraft.twitterUrl,
        footerDescription: settingsDraft.footerDescription,
        copyrightText: settingsDraft.copyrightText,
      });
      setSettings(updated);
      setSettingsDraft(updated);
      onDataUpdated();
      showToast('success', 'Website content updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingSettings(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Unauthenticated / Unauthorized Gates
  // ---------------------------------------------------------------------------
  if (!authReady || roleChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] text-zinc-400">
        Verifying studio session...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#0e0e13] p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-white">
              MASTER EDITS Admin
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Sign in with your admin email and password to manage projects, services,
              inquiries, and Adsterra ad placements.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-center text-xs text-rose-200"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailSignIn} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-white/12 bg-black/50 px-3.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 w-full rounded-lg border border-white/12 bg-black/50 px-3.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="mt-2 flex h-11 w-full items-center justify-center rounded-lg bg-violet-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg border-0 bg-transparent px-3 py-1.5 text-xs font-medium text-zinc-400 shadow-none transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Return to portfolio
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#0e0e13] p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">Restricted Studio Area</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Signed in as <span className="text-zinc-200">{adminUser.email}</span>, which does
            not have administrator access.
          </p>
          {authError && (
            <p className="mt-3 text-xs text-rose-300">{authError}</p>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => handleSignOut()}
              className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white"
            >
              Back to Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = messages.filter((m) => m.status === 'new').length;
  const activeAdCount = adSlots.filter((s) => s.isEnabled).length;
  const liveAdCodeCount = adSlots.filter(
    (s) => s.isEnabled && (s.embedCode.trim().length > 0 || (s.adLinkUrl || '').trim().length > 0),
  ).length;

  const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Portfolio', icon: Film },
    { id: 'services', label: 'Services', icon: Wrench },
    { id: 'ads', label: `Ad Slots (${adSlots.length || 10})`, icon: Megaphone },
    { id: 'messages', label: `Messages${unreadCount > 0 ? ` (${unreadCount})` : ''}`, icon: Inbox },
    { id: 'settings', label: 'Site Content', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#080808] text-zinc-100">
      {/* Top admin bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0f]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              View Site
            </button>
            <span className="hidden text-zinc-700 sm:inline">|</span>
            <span className="hidden font-display text-sm font-bold tracking-tight text-white sm:inline">
              {settings?.brandName || 'MASTER EDITS'} Studio Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[200px] truncate text-xs text-zinc-400 md:inline">
              {adminUser.email}
            </span>
            <button
              type="button"
              onClick={() => handleSignOut()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Sub-tab bar */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-8">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {banner && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.kind === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="text-current opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loadingData && (
          <div className="py-12 text-center text-sm text-zinc-400">Loading studio records...</div>
        )}

        {/* OVERVIEW TAB */}
        {!loadingData && tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-5">
                <p className="text-xs text-zinc-400">Portfolio Projects</p>
                <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
                  {projects.length}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-5">
                <p className="text-xs text-zinc-400">Active Services</p>
                <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
                  {services.filter((s) => s.isActive).length}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-5">
                <p className="text-xs text-zinc-400">Unread Inquiries</p>
                <p className="mt-2 font-display text-3xl font-bold text-sky-400 tabular-nums">
                  {unreadCount}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-5">
                <p className="text-xs text-zinc-400">Adsterra Slots</p>
                <p className="mt-2 font-display text-3xl font-bold text-violet-300 tabular-nums">
                  {activeAdCount} / {adSlots.length}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {liveAdCodeCount} with live embed code
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Recent Client Inquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('messages')}
                    className="text-xs font-medium text-violet-300 hover:text-violet-200"
                  >
                    Open inbox
                  </button>
                </div>
                {messages.length === 0 ? (
                  <p className="mt-6 text-sm text-zinc-500">No client inquiries yet.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-white/[0.06]">
                    {messages.slice(0, 5).map((m) => (
                      <li key={m.id} className="py-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-white">{m.name}</span>
                          <span className="capitalize text-zinc-400">{m.status}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-violet-300">{m.projectType}</p>
                        <p className="mt-1 line-clamp-1 text-xs text-zinc-400">{m.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0e0e13] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Monetization Snapshot
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('ads')}
                    className="text-xs font-medium text-violet-300 hover:text-violet-200"
                  >
                    Configure ads
                  </button>
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  All {adSlots.length} Adsterra placement slots run inside isolated sandboxed frames. Empty slots
                  render professional placeholders until you paste your publisher codes.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  {adSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2"
                    >
                      <span className="truncate text-zinc-300">
                        {String(slot.slotNumber).padStart(2, '0')}. {slot.name}
                      </span>
                      <span
                        className={`ml-2 shrink-0 ${
                          !slot.isEnabled
                            ? 'text-zinc-600'
                            : slot.embedCode.trim() || (slot.adLinkUrl || '').trim()
                              ? 'text-emerald-400'
                              : 'text-amber-300/80'
                        }`}
                      >
                        {!slot.isEnabled
                          ? 'Off'
                          : slot.embedCode.trim() || (slot.adLinkUrl || '').trim()
                            ? 'Live'
                            : 'Ready'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PROJECTS TAB */}
        {!loadingData && tab === 'projects' && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Portfolio Projects</h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Replace demo items, upload thumbnails, and attach YouTube, Vimeo, or MP4 links.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateProject}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Project
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0e0e13]">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Project</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">Thumbnail</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {projects.map((project) => (
                    <tr key={project.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-400">
                        {project.displayOrder}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{project.title}</p>
                        <p className="text-xs text-zinc-500">{project.clientName || 'Studio edit'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-violet-300">{project.category}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-zinc-400">
                        {project.duration}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-400">
                        {project.thumbnailUrl ? 'Custom image' : `Theme: ${project.visualTheme}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProject(project)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/12 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-white/10"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(project.id)}
                            aria-label={`Delete ${project.title}`}
                            className="inline-flex items-center justify-center rounded-md border border-rose-500/25 p-1.5 text-rose-300 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SERVICES TAB */}
        {!loadingData && tab === 'services' && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Editing Services</h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Manage the service cards showcased on your landing page.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateService}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Service
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0e0e13] p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600/15 text-violet-300">
                          <ServiceIcon name={service.icon} />
                        </div>
                        <div>
                          <h2 className="font-semibold text-white">{service.title}</h2>
                          <p className="text-xs text-zinc-500">
                            Order {service.displayOrder} · {service.isActive ? 'Visible' : 'Hidden'}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditService(service)}
                          className="rounded-md border border-white/12 p-1.5 text-zinc-300 hover:bg-white/10"
                          aria-label={`Edit ${service.title}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(service.id)}
                          className="rounded-md border border-rose-500/25 p-1.5 text-rose-300 hover:bg-rose-500/15"
                          aria-label={`Delete ${service.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                      {service.description}
                    </p>
                  </div>
                  {service.deliverable && (
                    <p className="mt-3 text-xs text-sky-400">{service.deliverable}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ADSTERRA AD SLOTS TAB */}
        {!loadingData && tab === 'ads' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Adsterra Ad Management ({adSlots.length} Slots)
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-zinc-400">
                Enable or disable each placement individually and paste valid Adsterra HTML/JS
                embed codes. Scripts run inside sandboxed iframes isolated from the site navigation
                and admin session.
              </p>
              <div className="mt-3 max-w-2xl rounded-xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-xs leading-relaxed text-sky-100">
                <strong>Important:</strong> Use <strong>Display Banner (728 × 90)</strong> or{' '}
                <strong>Native Banner</strong> embed codes inside these slots. Global Popunder,
                Vignette, or MultiTag scripts (like Monetag <code>tag.min.js</code>) do not render
                a visible box inside banner slots.
              </div>
            </div>

            <div className="space-y-4">
              {adSlots.map((slot) => {
                const draft = adDrafts[slot.id] || slot;
                const hasLiveCode =
                  draft.embedCode.trim().length > 0 || (draft.adLinkUrl || '').trim().length > 0;
                return (
                  <div
                    key={slot.id}
                    className="rounded-xl border border-white/10 bg-[#0e0e13] p-5 sm:p-6"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono tabular-nums text-violet-300">
                            Slot {String(slot.slotNumber).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span className="font-mono text-zinc-500">{slot.slotKey}</span>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span
                            className={
                              !draft.isEnabled
                                ? 'text-zinc-500'
                                : hasLiveCode
                                  ? 'text-emerald-400'
                                  : 'text-amber-300'
                            }
                          >
                            {!draft.isEnabled
                              ? 'Disabled'
                              : hasLiveCode
                                ? 'Live Embed Configured'
                                : 'Placeholder Active'}
                          </span>
                        </div>
                        <h2 className="mt-1 font-display text-lg font-semibold text-white">
                          {draft.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {draft.placementDescription}
                        </p>
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2.5 self-start text-sm text-zinc-200">
                        <input
                          type="checkbox"
                          checked={draft.isEnabled}
                          onChange={(e) =>
                            setAdDrafts((prev) => ({
                              ...prev,
                              [slot.id]: { ...draft, isEnabled: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 rounded border-white/20 bg-black accent-violet-500"
                        />
                        <span>{draft.isEnabled ? 'Enabled' : 'Disabled'}</span>
                      </label>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Format Label</label>
                        <input
                          type="text"
                          value={draft.formatLabel}
                          onChange={(e) =>
                            setAdDrafts((prev) => ({
                              ...prev,
                              [slot.id]: { ...draft, formatLabel: e.target.value },
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Max Width (px)</label>
                        <input
                          type="number"
                          min={120}
                          max={1600}
                          value={draft.widthHint}
                          onChange={(e) =>
                            setAdDrafts((prev) => ({
                              ...prev,
                              [slot.id]: {
                                ...draft,
                                widthHint: Number(e.target.value) || 728,
                              },
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 font-mono text-xs tabular-nums text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Height (px)</label>
                        <input
                          type="number"
                          min={50}
                          max={900}
                          value={draft.heightHint}
                          onChange={(e) =>
                            setAdDrafts((prev) => ({
                              ...prev,
                              [slot.id]: {
                                ...draft,
                                heightHint: Number(e.target.value) || 90,
                              },
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 font-mono text-xs tabular-nums text-white"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="mb-1 block text-xs text-zinc-400">
                        Adsterra Direct Link / Ad Link URL (optional)
                      </label>
                      <input
                        type="url"
                        value={draft.adLinkUrl || ''}
                        onChange={(e) =>
                          setAdDrafts((prev) => ({
                            ...prev,
                            [slot.id]: { ...draft, adLinkUrl: e.target.value },
                          }))
                        }
                        placeholder="https://... (e.g. your official Adsterra Direct Link URL)"
                        className="h-10 w-full rounded-lg border border-white/12 bg-black/60 px-3 text-xs text-zinc-200 placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
                      />
                    </div>

                    <div className="mt-4">
                      <label className="mb-1 block text-xs text-zinc-400">
                        Adsterra HTML / JavaScript Embed Code
                      </label>
                      <textarea
                        rows={4}
                        value={draft.embedCode}
                        onChange={(e) =>
                          setAdDrafts((prev) => ({
                            ...prev,
                            [slot.id]: { ...draft, embedCode: e.target.value },
                          }))
                        }
                        placeholder="Paste your official Adsterra script snippet here. Leave blank to display the clean placeholder."
                        className="w-full rounded-lg border border-white/12 bg-black/60 p-3 font-mono text-xs text-zinc-200 placeholder-zinc-600 focus:border-violet-500 focus:outline-none"
                      />
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        disabled={savingSlotId === slot.id}
                        onClick={() => handleSaveAdSlot(slot.id)}
                        className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        {savingSlotId === slot.id ? 'Saving...' : 'Save Ad Slot'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CONTACT MESSAGES TAB */}
        {!loadingData && tab === 'messages' && (
          <div>
            <h1 className="font-display text-2xl font-bold text-white">Client Inquiries</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Review submissions captured from your portfolio contact form.
            </p>

            {messages.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center text-sm text-zinc-500">
                No inquiries received yet.
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-white/10 bg-[#0e0e13] p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <span className="font-semibold text-white">{msg.name}</span>
                          <span aria-hidden="true">·</span>
                          <a
                            href={`mailto:${msg.email}`}
                            className="text-sky-400 hover:underline"
                          >
                            {msg.email}
                          </a>
                          <span aria-hidden="true">·</span>
                          <span className="text-violet-300">{msg.projectType}</span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-500">
                          {new Date(msg.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${msg.name}`}
                          value={msg.status}
                          onChange={(e) => handleUpdateMessageStatus(msg.id, e.target.value)}
                          className="h-9 rounded-lg border border-white/12 bg-black/60 px-2.5 text-xs text-zinc-200"
                        >
                          <option value="new">New</option>
                          <option value="read">Read</option>
                          <option value="replied">Replied</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          aria-label={`Delete inquiry from ${msg.name}`}
                          className="rounded-lg border border-rose-500/25 p-2 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SITE SETTINGS TAB */}
        {!loadingData && tab === 'settings' && settingsDraft && (
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">
                  Website Content &amp; Social Links
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Update headings, creator bio, profile photo, WhatsApp contact, and footer copy.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {savingSettings ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            <div className="grid gap-6 rounded-xl border border-white/10 bg-[#0e0e13] p-6 lg:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Brand Name</label>
                <input
                  type="text"
                  value={settingsDraft.brandName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, brandName: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Hero Heading</label>
                <input
                  type="text"
                  value={settingsDraft.heroHeading}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroHeading: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="mb-1.5 block text-xs text-zinc-400">Hero Subtitle</label>
                <input
                  type="text"
                  value={settingsDraft.heroSubtitle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">About Heading</label>
                <input
                  type="text"
                  value={settingsDraft.aboutHeading}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, aboutHeading: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Creator Name</label>
                <input
                  type="text"
                  value={settingsDraft.creatorName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, creatorName: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Creator Role</label>
                <input
                  type="text"
                  value={settingsDraft.creatorRole}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, creatorRole: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">
                  Creator Profile Photo URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settingsDraft.creatorPhotoUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, creatorPhotoUrl: e.target.value })
                    }
                    className="h-10 flex-1 rounded-lg border border-white/12 bg-black/50 px-3 text-xs text-white"
                  />
                  <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingCreatorPhoto ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCreatorPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-2">
                <label className="mb-1.5 block text-xs text-zinc-400">About Description</label>
                <textarea
                  rows={3}
                  value={settingsDraft.aboutDescription}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, aboutDescription: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/12 bg-black/50 p-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Contact Heading</label>
                <input
                  type="text"
                  value={settingsDraft.contactHeading}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, contactHeading: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Contact Email</label>
                <input
                  type="email"
                  value={settingsDraft.contactEmail}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Instagram URL</label>
                <input
                  type="url"
                  value={settingsDraft.instagramUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, instagramUrl: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">YouTube URL</label>
                <input
                  type="url"
                  value={settingsDraft.youtubeUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, youtubeUrl: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">X / Twitter URL</label>
                <input
                  type="url"
                  value={settingsDraft.twitterUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, twitterUrl: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Copyright Text</label>
                <input
                  type="text"
                  value={settingsDraft.copyrightText}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, copyrightText: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="mb-1.5 block text-xs text-zinc-400">Footer Description</label>
                <textarea
                  rows={2}
                  value={settingsDraft.footerDescription}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, footerDescription: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/12 bg-black/50 p-3 text-sm text-white"
                />
              </div>
            </div>
          </form>
        )}
      </main>

      {/* PROJECT CREATE / EDIT MODAL */}
      {projectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProject}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/12 bg-[#0f0f14] p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {editingProjectId ? 'Edit Project' : 'Add New Project'}
              </h2>
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-zinc-400">Project Title</label>
                <input
                  required
                  type="text"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Category</label>
                <select
                  value={projectForm.category}
                  onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#09090d] px-3 text-sm text-white"
                >
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Client Name</label>
                <input
                  type="text"
                  value={projectForm.clientName}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, clientName: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Duration (e.g. 0:30)</label>
                <input
                  type="text"
                  value={projectForm.duration}
                  onChange={(e) => setProjectForm({ ...projectForm, duration: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 font-mono text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={projectForm.displayOrder}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      displayOrder: Number(e.target.value) || 0,
                    })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 font-mono text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-zinc-400">
                  Thumbnail URL or Upload (JPEG / PNG / WebP, max 2MB)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={projectForm.thumbnailUrl}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, thumbnailUrl: e.target.value })
                    }
                    placeholder="https://... or upload an image"
                    className="h-10 flex-1 rounded-lg border border-white/12 bg-black/50 px-3 text-xs text-white"
                  />
                  <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingImage ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleThumbnailUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-zinc-400">
                  Direct Video URL (MP4, WebM, or OGG — no social media/WhatsApp links)
                </label>
                <input
                  type="url"
                  value={projectForm.videoUrl}
                  onChange={(e) => setProjectForm({ ...projectForm, videoUrl: e.target.value })}
                  placeholder="https://your-storage-url.com/video.mp4"
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Fallback Artwork Theme
                </label>
                <select
                  value={projectForm.visualTheme}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, visualTheme: e.target.value })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#09090d] px-3 text-sm text-white"
                >
                  {VISUAL_THEMES.map((theme) => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 self-end pb-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={projectForm.isFeatured}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, isFeatured: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-500"
                />
                Featured project
              </label>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-zinc-400">Short Summary</label>
                <textarea
                  rows={3}
                  value={projectForm.summary}
                  onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })}
                  className="w-full rounded-lg border border-white/12 bg-black/50 p-3 text-sm text-white"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                {editingProjectId ? 'Save Changes' : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SERVICE CREATE / EDIT MODAL */}
      {serviceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveService}
            className="w-full max-w-lg rounded-2xl border border-white/12 bg-[#0f0f14] p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {editingServiceId ? 'Edit Service' : 'Add New Service'}
              </h2>
              <button
                type="button"
                onClick={() => setServiceModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Service Title</label>
                <input
                  required
                  type="text"
                  value={serviceForm.title}
                  onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Icon</label>
                  <select
                    value={serviceForm.icon}
                    onChange={(e) => setServiceForm({ ...serviceForm, icon: e.target.value })}
                    className="h-10 w-full rounded-lg border border-white/12 bg-[#09090d] px-3 text-sm text-white"
                  >
                    {SERVICE_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Order</label>
                  <input
                    type="number"
                    min={0}
                    value={serviceForm.displayOrder}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        displayOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 font-mono text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Description</label>
                <textarea
                  required
                  rows={3}
                  value={serviceForm.description}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/12 bg-black/50 p-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Deliverable Note</label>
                <input
                  type="text"
                  value={serviceForm.deliverable}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, deliverable: e.target.value })
                  }
                  placeholder="e.g. 9:16 4K · Captions & SFX"
                  className="h-10 w-full rounded-lg border border-white/12 bg-black/50 px-3 text-sm text-white"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={serviceForm.isActive}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-500"
                />
                Visible on public site
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setServiceModalOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                {editingServiceId ? 'Save Changes' : 'Create Service'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
