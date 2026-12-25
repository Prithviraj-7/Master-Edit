import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Instagram,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import type { SiteSettingsItem } from '../types';
import { buildWhatsAppUrl, sanitizeExternalHref } from '../lib/media';

interface ContactSectionProps {
  settings: SiteSettingsItem;
  serviceTitles: string[];
}

const FALLBACK_PROJECT_TYPES = [
  'Instagram Reels Editing',
  'YouTube Shorts Editing',
  'UGC Advertisement Editing',
  'Product Advertisement Videos',
  'Cinematic Video Editing',
  'Motion Graphics',
  'Social Media Video Editing',
  'Promotional Videos',
];

export function ContactSection({ settings, serviceTitles }: ContactSectionProps) {
  const formLoadedAtRef = useRef<number>(Date.now());
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState(
    serviceTitles[0] || FALLBACK_PROJECT_TYPES[0],
  );
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot spam field
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const projectOptions =
    serviceTitles.length > 0 ? serviceTitles : FALLBACK_PROJECT_TYPES;
  const whatsappHref = buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappMessage);
  const instagramHref = sanitizeExternalHref(settings.instagramUrl);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitted(false);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please share a brief description of your project (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          projectType,
          message: message.trim(),
          website,
          formLoadedAt: formLoadedAtRef.current,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Unable to send your message. Please try again.');
        return;
      }

      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
      setWebsite('');
      formLoadedAtRef.current = Date.now();
    } catch {
      setError('Network error while sending your message. Please try WhatsApp or email directly.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-[#080808] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/4 h-[380px] w-[520px] rounded-full bg-violet-600/12 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left direct contact column */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-sm font-medium text-sky-400">Start a Project</p>
              <h2 className="text-balance mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {settings.contactHeading}
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-400">
                Tell us about your footage, campaign goals, and turnaround window. We respond
                quickly on WhatsApp and email with a clear editing plan.
              </p>

              {/* Direct channels */}
              <div className="mt-9 space-y-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-xl border border-violet-500/35 bg-violet-600/12 px-5 py-4 transition-all duration-200 hover:border-violet-400 hover:bg-violet-600/20"
                >
                  <div className="flex items-center gap-3.5">
                    <MessageCircle className="h-5 w-5 text-violet-300" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-white">Chat on WhatsApp</p>
                      <p className="text-xs text-zinc-400">Fastest response for new edits</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </a>

                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 transition-all duration-200 hover:border-white/25 hover:bg-white/[0.06]"
                >
                  <div className="flex items-center gap-3.5">
                    <Instagram className="h-5 w-5 text-sky-400" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-white">Instagram</p>
                      <p className="text-xs text-zinc-400">See latest reels &amp; studio cuts</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </a>

                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 transition-all duration-200 hover:border-white/25 hover:bg-white/[0.06]"
                >
                  <div className="flex items-center gap-3.5">
                    <Mail className="h-5 w-5 text-zinc-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">Email Studio</p>
                      <p className="truncate text-xs text-zinc-400">{settings.contactEmail}</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Right inquiry form column */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-white/10 bg-[#0e0e13]/90 p-6 backdrop-blur-xl sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 w-full rounded-lg border border-white/12 bg-black/50 px-3.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@brand.com"
                    className="h-11 w-full rounded-lg border border-white/12 bg-black/50 px-3.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-type"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Project Type
                </label>
                <select
                  id="contact-type"
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="h-11 w-full rounded-lg border border-white/12 bg-[#09090d] px-3.5 text-sm text-white transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                >
                  {projectOptions.map((title) => (
                    <option key={title} value={title} className="bg-[#0b0b0f] text-white">
                      {title}
                    </option>
                  ))}
                  <option value="Custom Video Package" className="bg-[#0b0b0f] text-white">
                    Custom Video Package
                  </option>
                </select>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your reference style, video count, timeline, or goals..."
                  className="w-full resize-y rounded-lg border border-white/12 bg-black/50 px-3.5 py-3 text-sm text-white placeholder-zinc-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </div>

              {/* Honeypot field hidden from real users */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website">Leave this blank</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  {error}
                </div>
              )}

              {submitted && (
                <div
                  role="status"
                  className="mt-4 flex items-center gap-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Inquiry saved. Thank you — we will get back to you shortly.
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-zinc-500">
                  Protected with validation and anti-spam screening.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
