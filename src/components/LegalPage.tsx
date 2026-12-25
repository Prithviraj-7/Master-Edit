import { ArrowLeft } from 'lucide-react';

export type LegalDocKey = 'privacy' | 'terms' | 'disclaimer';

interface LegalPageProps {
  docKey: LegalDocKey;
  brandName: string;
  contactEmail: string;
  onBack: () => void;
}

const LEGAL_CONTENT: Record<
  LegalDocKey,
  { title: string; updated: string; sections: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'March 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you submit a project inquiry through our contact form, we collect your name, email address, project type, and message details strictly to respond to your editing request. For basic spam protection, we store a one-way cryptographic hash of the submitting network address.',
      },
      {
        heading: 'Third-Party Advertising',
        body: 'This website includes designated advertising placements powered by third-party networks such as Adsterra when configured by the site owner. Advertising scripts run inside isolated sandboxed frames. Third-party ad networks may use cookies or anonymous browser signals subject to their own privacy policies.',
      },
      {
        heading: 'How We Use Your Data',
        body: 'Inquiry details are used solely for client communication, project scoping, and delivering requested video editing services. We never sell or rent your personal contact information to third parties.',
      },
      {
        heading: 'Contact & Data Requests',
        body: 'To request access to, correction of, or deletion of your inquiry data, email us directly using the studio contact address listed at the bottom of this page.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'March 2026',
    sections: [
      {
        heading: 'Services & Deliverables',
        body: 'All video editing scopes, turnaround timelines, revision rounds, aspect ratios, and pricing are confirmed in writing prior to project kickoff via email or WhatsApp.',
      },
      {
        heading: 'Client Materials & Licensing',
        body: 'Clients confirm that they hold the necessary rights and permissions for all raw footage, music, logos, and assets supplied for editing. Upon final payment, agreed deliverables transfer to the client for the specified distribution channels.',
      },
      {
        heading: 'Portfolio Showcase Rights',
        body: 'Unless a non-disclosure agreement is signed before work begins, MASTER EDITS reserves the right to showcase finished excerpts in its portfolio showreel and social channels.',
      },
      {
        heading: 'Acceptable Use',
        body: 'Users may not attempt to disrupt site operations, submit automated spam through the inquiry form, or bypass administrative access controls.',
      },
    ],
  },
  disclaimer: {
    title: 'Disclaimer',
    updated: 'March 2026',
    sections: [
      {
        heading: 'Creative Results',
        body: 'Video performance metrics such as views, engagement, click-through rates, and conversions depend on audience, distribution strategy, platform algorithms, and media spend. MASTER EDITS delivers high-craft editing and cannot guarantee specific commercial outcomes.',
      },
      {
        heading: 'External Links & Advertisements',
        body: 'Links to third-party platforms (including WhatsApp, Instagram, YouTube, and sponsored advertisements displayed inside sandboxed slots) are provided for convenience and monetization. MASTER EDITS is not responsible for external websites or advertiser content.',
      },
      {
        heading: 'Demo Showcase Items',
        body: 'Featured sample projects displayed before client uploads represent visual editing concepts and studio format capabilities.',
      },
    ],
  },
};

export function LegalPage({ docKey, brandName, contactEmail, onBack }: LegalPageProps) {
  const doc = LEGAL_CONTENT[docKey];

  return (
    <main className="min-h-screen bg-[#080808] px-4 py-12 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {brandName}
        </button>

        <header className="border-b border-white/10 pb-6">
          <p className="text-xs text-violet-300">Legal · Updated {doc.updated}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {doc.title}
          </h1>
        </header>

        <div className="mt-8 space-y-8">
          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="text-lg font-semibold text-white">{section.heading}</h2>
              <p className="text-sm leading-7 text-zinc-400 sm:text-base">{section.body}</p>
            </section>
          ))}
        </div>

        <footer className="mt-12 border-t border-white/10 pt-6 text-sm text-zinc-500">
          Questions? Reach us at{' '}
          <a
            href={`mailto:${contactEmail}`}
            className="text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-white"
          >
            {contactEmail}
          </a>
        </footer>
      </div>
    </main>
  );
}
