-- ============================================================================
-- MASTER EDITS — Complete Supabase PostgreSQL Schema, RLS, Storage & Seed Data
-- No social media / YouTube / WhatsApp redirects on portfolio project clicks
-- Run this entire script inside: Supabase Dashboard -> SQL Editor -> Run
-- Safe to run on a brand-new project OR re-run to clean existing rows.
-- ============================================================================

-- 1. Tables
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id serial primary key,
  key text not null unique default 'main',
  brand_name text not null default 'MASTER EDITS',
  hero_heading text not null default 'WE CREATE VIDEOS THAT CAPTURE ATTENTION.',
  hero_subtitle text not null default 'Professional Video Editing | Reels | Shorts | UGC Ads | Cinematic Edits',
  about_heading text not null default 'THE CREATOR BEHIND MASTER EDITS',
  about_description text not null default 'I transform ordinary footage into engaging visual experiences. From short-form content to promotional advertisements, my goal is to make every edit visually powerful and memorable.',
  creator_name text not null default 'Aarav Sinha',
  creator_role text not null default 'Lead Video Editor & Creative Director',
  creator_photo_url text not null default '/src/assets/images/creator_portrait_1798206114409.jpg',
  contact_heading text not null default 'LET''S CREATE SOMETHING AMAZING',
  contact_email text not null default 'hello@masteredits.studio',
  whatsapp_number text not null default '',
  whatsapp_message text not null default '',
  instagram_url text not null default 'https://instagram.com/masteredits.studio',
  youtube_url text not null default 'https://youtube.com/@mastereditsstudio',
  twitter_url text not null default 'https://x.com/mastereditsstudio',
  footer_description text not null default 'A creative video editing studio crafting high-retention Reels, performance UGC ads, product commercials, and cinematic brand films for ambitious creators and brands.',
  copyright_text text not null default '© 2026 MASTER EDITS. All rights reserved.',
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id serial primary key,
  title text not null,
  icon text not null default 'film',
  description text not null,
  deliverable text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id serial primary key,
  slug text not null unique,
  title text not null,
  category text not null,
  client_name text not null default '',
  duration text not null default '0:30',
  summary text not null default '',
  thumbnail_url text not null default '',
  video_url text not null default '',
  visual_theme text not null default 'violet-cinema',
  aspect_ratio text not null default '4:3',
  is_featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ad_slots (
  id serial primary key,
  slot_key text not null unique,
  slot_number integer not null,
  name text not null,
  placement_description text not null,
  format_label text not null default 'Banner 728 × 90',
  width_hint integer not null default 728,
  height_hint integer not null default 90,
  is_enabled boolean not null default true,
  embed_code text not null default '',
  ad_link_url text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id serial primary key,
  name text not null,
  email text not null,
  project_type text not null,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- 2. Admin verification helper (only confirmed emails listed in admin_users)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from auth.users u
    join public.admin_users a on lower(a.email) = lower(u.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 3. Block social media / WhatsApp URLs inside portfolio projects.video_url
alter table public.projects
  drop constraint if exists projects_no_social_redirect;

alter table public.projects
  add constraint projects_no_social_redirect
  check (
    video_url = ''
    or (
      video_url !~* '(whatsapp\.com|wa\.me|instagram\.com|facebook\.com|fb\.com|fb\.watch|tiktok\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|t\.me|telegram\.me)'
    )
  ) not valid;

-- 4. Enable Row Level Security (RLS) on all tables
alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.ad_slots enable row level security;
alter table public.contact_messages enable row level security;

-- admin_users: admin can read only; manage from Supabase Dashboard/SQL Editor
drop policy if exists "admin_users_admin_read" on public.admin_users;
create policy "admin_users_admin_read"
  on public.admin_users for select
  to authenticated
  using (public.is_admin());

-- site_settings: public read, admin write
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_write" on public.site_settings;
create policy "site_settings_admin_write"
  on public.site_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- services: public read active (admin reads all), admin write
drop policy if exists "services_public_read" on public.services;
create policy "services_public_read"
  on public.services for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write"
  on public.services for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- projects: public read, admin write
drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read"
  on public.projects for select
  to anon, authenticated
  using (true);

drop policy if exists "projects_admin_write" on public.projects;
create policy "projects_admin_write"
  on public.projects for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ad_slots: public read, admin write
drop policy if exists "ad_slots_public_read" on public.ad_slots;
create policy "ad_slots_public_read"
  on public.ad_slots for select
  to anon, authenticated
  using (true);

drop policy if exists "ad_slots_admin_write" on public.ad_slots;
create policy "ad_slots_admin_write"
  on public.ad_slots for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- contact_messages: public INSERT only with validation, admin SELECT/UPDATE/DELETE
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 120
    and char_length(trim(email)) between 5 and 180
    and position('@' in email) > 1
    and char_length(trim(message)) between 10 and 4000
    and status = 'new'
  );

drop policy if exists "contact_messages_admin_read" on public.contact_messages;
create policy "contact_messages_admin_read"
  on public.contact_messages for select
  to authenticated
  using (public.is_admin());

drop policy if exists "contact_messages_admin_update" on public.contact_messages;
create policy "contact_messages_admin_update"
  on public.contact_messages for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "contact_messages_admin_delete" on public.contact_messages;
create policy "contact_messages_admin_delete"
  on public.contact_messages for delete
  to authenticated
  using (public.is_admin());

-- 5. Storage bucket "media" for thumbnails, creator photos & direct video clips
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 6. Seed initial admin email, settings, 8 services, 12 projects, 11 ad slots
insert into public.admin_users (email)
values ('asusinhaasusinha898@gmail.com')
on conflict (email) do nothing;

insert into public.site_settings (key, whatsapp_number, whatsapp_message)
values ('main', '', '')
on conflict (key) do nothing;

insert into public.services (title, icon, description, deliverable, display_order, is_active)
select * from (values
  ('Instagram Reels Editing', 'instagram', 'High-retention vertical edits engineered with dynamic hooks, rhythmic pacing, kinetic captions, and layered sound design.', '9:16 4K · Captions & SFX', 1, true),
  ('YouTube Shorts Editing', 'zap', 'Fast-cut storytelling built to maximize watch duration, swipe-stop rates, and subscriber conversions on every upload.', 'Retention Cuts · Hook Optimization', 2, true),
  ('UGC Advertisement Editing', 'megaphone', 'Conversion-focused creator ads combining native authenticity with pattern interrupts, crisp B-roll, and direct-response callouts.', 'Ad Variants · Hook Splits', 3, true),
  ('Product Advertisement Videos', 'shopping-bag', 'Sleek commercial product films showcasing texture, lighting, and hero features through precision speed-ramps and clean grading.', 'Studio Grade · Multi-Ratio', 4, true),
  ('Cinematic Video Editing', 'clapperboard', 'Film-grade narrative assembly featuring custom LUT color grading, anamorphic pacing, atmospheric foley, and emotional arcs.', 'DaVinci Grade · Sound Mix', 5, true),
  ('Motion Graphics', 'layers', 'Bespoke kinetic typography, logo reveals, clean HUD overlays, and seamless screen transitions tailored to your brand system.', 'After Effects · Custom Assets', 6, true),
  ('Social Media Video Editing', 'share-2', 'Consistent multi-platform video suites formatted for Instagram, TikTok, LinkedIn, and YouTube with unified visual identity.', 'Batch Delivery · Brand Kit', 7, true),
  ('Promotional Videos', 'sparkles', 'High-impact launch trailers, event recaps, and campaign promos built to energize audiences and drive qualified inquiries.', 'Trailer Cut · Campaign Formats', 8, true)
) as s(title, icon, description, deliverable, display_order, is_active)
where not exists (select 1 from public.services limit 1);

insert into public.projects (slug, title, category, client_name, duration, summary, thumbnail_url, video_url, visual_theme, aspect_ratio, is_featured, display_order)
values
  ('midnight-drift-campaign', 'Midnight Apex Drive', 'Reels', 'Veloce Motors', '0:28', 'High-tempo automotive launch reel featuring beat-synced speed ramps, wet-asphalt color grading, and layered engine foley.', '/src/assets/images/portfolio_reel_urban_1798206115689.jpg', '', 'violet-cinema', '4:3', true, 1),
  ('obsidian-audio-reveal', 'Aether Studio Audio Launch', 'Product Ads', 'Aether Acoustics', '0:42', 'Macro commercial cut highlighting brushed metal finishes and bass resonance with precision water-ripple visual rhythm.', '/src/assets/images/portfolio_product_audio_1798206113646.jpg', '', 'cobalt-pulse', '4:3', true, 2),
  ('strider-zero-ugc', 'Strider Zero Performance Ad', 'UGC Ads', 'Strider Athletic', '0:34', 'Scroll-stopping paid social creative pairing atmospheric product drops with crisp benefit typography and triple-hook testing.', '/src/assets/images/portfolio_ugc_sneaker_1798206115279.jpg', '', 'indigo-motion', '4:3', true, 3),
  ('chronograph-titanium-film', 'Krono Titanium Horology', 'Cinematic Edits', 'Krono Geneva', '1:15', 'Luxury brand film cut with deliberate macro pacing, sapphire glare flares, and theatrical sub-bass sound architecture.', '/src/assets/images/portfolio_cinema_watch_1798206115439.jpg', '', 'steel-blue', '4:3', true, 4),
  ('pulse-kinetic-brand-system', 'Vortex Kinetic Identity Reel', 'Motion Graphics', 'Vortex Fintech', '0:45', 'Custom typography choreography, seamless geometric wipes, and clean UI callout animations built for a Series B launch.', '', '', 'kinetic-grid', '4:3', false, 5),
  ('creator-founder-story-reel', '60-Second Founder Hook Cut', 'Reels', 'Nolan Brooks', '0:52', 'Editorial talking-head reel enhanced with tactile paper textures, micro zoom emphasis, and bespoke caption timing.', '', '', 'waveform-purple', '4:3', false, 6),
  ('lumina-serum-ugc-suite', 'Solstice Skincare UGC Suite', 'UGC Ads', 'Solstice Botanics', '0:30', 'Six high-converting vertical ad variants combining genuine customer testimonials with crisp macro texture inserts.', '', '', 'aurora-glass', '4:3', false, 7),
  ('nova-drone-cinema-trailer', 'Altitude Alps Brand Film', 'Cinematic Edits', 'Nordic Roam', '1:48', 'Sweeping aerial documentary cut shaped around natural wind swells, film halation, and slow-build orchestral pacing.', '', '', 'horizon-blue', '4:3', false, 8),
  ('espresso-capsule-product-spot', 'Noir Roast Launch Spot', 'Product Ads', 'Atelier Roasters', '0:25', 'Rhythmic tabletop commercial edit cutting steam plumes, crema pours, and acoustic cup clinks on tight percussion hits.', '', '', 'obsidian-chrome', '4:3', false, 9),
  ('synth-festival-opener-motion', 'Echo District Stage Opener', 'Motion Graphics', 'Echo Live', '0:55', 'Large-format LED stage title sequence featuring rhythmic vector timelines, strobe timing, and dimensional typography.', '', '', 'spectrum-lines', '4:3', false, 10),
  ('tokyo-street-recap-reel', 'Shibuya Nightwalk Edit', 'Reels', 'Kairo Visuals', '0:31', 'Whip-pan match-cut travel reel blending rain reflections, signage typography, and tight glitch-free tempo drops.', '', '', 'prism-night', '4:3', false, 11),
  ('horizon-summit-cinema-recap', 'Design Summit Aftermovie', 'Cinematic Edits', 'Forma Global', '2:05', 'Multi-camera conference recap weaving keynote soundbites with atmospheric crowd B-roll and clean lower-third titles.', '', '', 'timeline-slate', '4:3', false, 12)
on conflict (slug) do nothing;

insert into public.ad_slots (slot_key, slot_number, name, placement_description, format_label, width_hint, height_hint, is_enabled, embed_code, ad_link_url)
values
  ('header-top-banner', 1, 'Header Top Banner', 'Positioned directly beneath the sticky navigation bar before the hero.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('below-hero-banner', 2, 'Below Hero Banner', 'Displayed right underneath the hero metrics strip.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('between-about-services', 3, 'Between About & Services', 'Centered editorial separator between the About and Services sections.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('between-services-cards', 4, 'Between Services Cards', 'Banner placement inserted cleanly inside the services grid row break.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('before-portfolio-section', 5, 'Before Portfolio Section', 'High-visibility strip above the portfolio filter bar.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('between-portfolio-projects', 6, 'Between Portfolio Projects', 'Clean inline break between the first and second half of portfolio projects.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('below-portfolio-section', 7, 'Below Portfolio Section', 'Follows the 12-project gallery showcase before Why Choose Us.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('between-why-contact', 8, 'Between Why Choose Us & Contact', 'Separator banner placed between agency strengths and the client inquiry form.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('above-footer-banner', 9, 'Above Footer Banner', 'Banner anchored directly above the site footer.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('footer-advertisement', 10, 'Footer Advertisement', 'Discreet footer placement cleanly separated from navigation and legal links.', 'Banner 728 × 90', 728, 90, true, '', ''),
  ('explore-work-banner', 11, 'Explore My Work Banner', 'Shown in a clean, dismissible sponsored dialog with an instant Continue to Portfolio button when visitors click Explore My Work (only triggers when live ad code or link is added).', 'Banner 728 × 90', 728, 90, true, '', '')
on conflict (slot_key) do nothing;

-- 7. Clean up any previously saved social media / YouTube / WhatsApp links in existing databases
update public.projects
set video_url = '',
    updated_at = now()
where video_url ~* '(whatsapp\.com|wa\.me|instagram\.com|facebook\.com|fb\.com|fb\.watch|tiktok\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|t\.me|telegram\.me)';

update public.site_settings
set whatsapp_number = '',
    whatsapp_message = '',
    updated_at = now()
where key = 'main';

-- Validate constraint now that all rows are clean
alter table public.projects validate constraint projects_no_social_redirect;
