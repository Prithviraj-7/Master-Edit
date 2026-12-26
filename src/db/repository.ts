import { asc, count, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adSlots,
  contactMessages,
  mediaAssets,
  projects,
  services,
  siteSettings,
} from './schema.ts';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_AD_SLOTS,
  INITIAL_PROJECTS,
  INITIAL_SERVICES,
} from './seed-data.ts';

let seedComplete = false;
let seedInFlight: Promise<void> | null = null;

function sanitizeDbError(context: string, error: unknown): Error {
  console.error(`Database error (${context}):`, error);
  return new Error('A database error occurred. Please try again later.', { cause: error });
}

export async function ensureSeeded(): Promise<void> {
  if (seedComplete) return;
  if (seedInFlight) return seedInFlight;

  seedInFlight = (async () => {
    try {
      // Seed site_settings row if missing
      await db
        .insert(siteSettings)
        .values(DEFAULT_SITE_SETTINGS)
        .onConflictDoNothing({ target: siteSettings.key });

      // Seed 8 services only if table is empty
      const [{ total: serviceCount }] = await db.select({ total: count() }).from(services);
      if (Number(serviceCount) === 0) {
        await db.insert(services).values(INITIAL_SERVICES);
      }

      // Seed 12 portfolio projects idempotently by slug if table is empty
      const [{ total: projectCount }] = await db.select({ total: count() }).from(projects);
      if (Number(projectCount) === 0) {
        await db
          .insert(projects)
          .values(INITIAL_PROJECTS)
          .onConflictDoNothing({ target: projects.slug });
      }

      // Always ensure all 10 required ad slots exist by unique slotKey
      for (const slot of INITIAL_AD_SLOTS) {
        await db
          .insert(adSlots)
          .values(slot)
          .onConflictDoNothing({ target: adSlots.slotKey });
      }

      seedComplete = true;
    } catch (error) {
      seedInFlight = null;
      throw sanitizeDbError('ensureSeeded', error);
    } finally {
      seedInFlight = null;
    }
  })();

  return seedInFlight;
}

export async function getSiteSettings() {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'main'))
      .limit(1);
    return rows[0] || DEFAULT_SITE_SETTINGS;
  } catch (error) {
    throw sanitizeDbError('getSiteSettings', error);
  }
}

export async function updateSiteSettings(patch: Partial<typeof DEFAULT_SITE_SETTINGS>) {
  try {
    await ensureSeeded();
    const [updated] = await db
      .update(siteSettings)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(siteSettings.key, 'main'))
      .returning();
    return updated;
  } catch (error) {
    throw sanitizeDbError('updateSiteSettings', error);
  }
}

export async function listServices(onlyActive = false) {
  try {
    await ensureSeeded();
    if (onlyActive) {
      return await db
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.displayOrder), asc(services.id));
    }
    return await db
      .select()
      .from(services)
      .orderBy(asc(services.displayOrder), asc(services.id));
  } catch (error) {
    throw sanitizeDbError('listServices', error);
  }
}

export async function createService(data: {
  title: string;
  icon: string;
  description: string;
  deliverable: string;
  displayOrder: number;
  isActive: boolean;
}) {
  try {
    const [created] = await db.insert(services).values(data).returning();
    return created;
  } catch (error) {
    throw sanitizeDbError('createService', error);
  }
}

export async function updateService(
  id: number,
  data: Partial<{
    title: string;
    icon: string;
    description: string;
    deliverable: string;
    displayOrder: number;
    isActive: boolean;
  }>,
) {
  try {
    const [updated] = await db
      .update(services)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(services.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw sanitizeDbError('updateService', error);
  }
}

export async function deleteService(id: number) {
  try {
    const [deleted] = await db.delete(services).where(eq(services.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw sanitizeDbError('deleteService', error);
  }
}

export async function listProjects() {
  try {
    await ensureSeeded();
    return await db
      .select()
      .from(projects)
      .orderBy(asc(projects.displayOrder), desc(projects.createdAt));
  } catch (error) {
    throw sanitizeDbError('listProjects', error);
  }
}

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'project'}-${suffix}`;
}

export async function createProject(data: {
  title: string;
  category: string;
  clientName: string;
  duration: string;
  summary: string;
  thumbnailUrl: string;
  videoUrl: string;
  visualTheme: string;
  aspectRatio: string;
  isFeatured: boolean;
  displayOrder: number;
}) {
  try {
    const slug = makeSlug(data.title);
    const [created] = await db
      .insert(projects)
      .values({ ...data, slug })
      .returning();
    return created;
  } catch (error) {
    throw sanitizeDbError('createProject', error);
  }
}

export async function updateProject(
  id: number,
  data: Partial<{
    title: string;
    category: string;
    clientName: string;
    duration: string;
    summary: string;
    thumbnailUrl: string;
    videoUrl: string;
    visualTheme: string;
    aspectRatio: string;
    isFeatured: boolean;
    displayOrder: number;
  }>,
) {
  try {
    const [updated] = await db
      .update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw sanitizeDbError('updateProject', error);
  }
}

export async function deleteProject(id: number) {
  try {
    const [deleted] = await db.delete(projects).where(eq(projects.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw sanitizeDbError('deleteProject', error);
  }
}

export async function listAdSlots() {
  try {
    await ensureSeeded();
    return await db.select().from(adSlots).orderBy(asc(adSlots.slotNumber));
  } catch (error) {
    throw sanitizeDbError('listAdSlots', error);
  }
}

export async function updateAdSlot(
  id: number,
  data: Partial<{
    name: string;
    placementDescription: string;
    formatLabel: string;
    widthHint: number;
    heightHint: number;
    isEnabled: boolean;
    embedCode: string;
    adLinkUrl: string;
  }>,
) {
  try {
    const [updated] = await db
      .update(adSlots)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(adSlots.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw sanitizeDbError('updateAdSlot', error);
  }
}

export async function createContactMessage(data: {
  name: string;
  email: string;
  projectType: string;
  message: string;
  ipHash: string;
}) {
  try {
    const [created] = await db
      .insert(contactMessages)
      .values({
        name: data.name,
        email: data.email,
        projectType: data.projectType,
        message: data.message,
        ipHash: data.ipHash,
        status: 'new',
      })
      .returning({
        id: contactMessages.id,
        createdAt: contactMessages.createdAt,
      });
    return created;
  } catch (error) {
    throw sanitizeDbError('createContactMessage', error);
  }
}

export async function listContactMessages() {
  try {
    return await db
      .select({
        id: contactMessages.id,
        name: contactMessages.name,
        email: contactMessages.email,
        projectType: contactMessages.projectType,
        message: contactMessages.message,
        status: contactMessages.status,
        createdAt: contactMessages.createdAt,
      })
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
  } catch (error) {
    throw sanitizeDbError('listContactMessages', error);
  }
}

export async function updateContactMessageStatus(id: number, status: string) {
  try {
    const [updated] = await db
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning({
        id: contactMessages.id,
        status: contactMessages.status,
      });
    return updated || null;
  } catch (error) {
    throw sanitizeDbError('updateContactMessageStatus', error);
  }
}

export async function deleteContactMessage(id: number) {
  try {
    const [deleted] = await db
      .delete(contactMessages)
      .where(eq(contactMessages.id, id))
      .returning({ id: contactMessages.id });
    return deleted || null;
  } catch (error) {
    throw sanitizeDbError('deleteContactMessage', error);
  }
}

export async function saveMediaAsset(data: {
  id: string;
  mimeType: string;
  dataBase64: string;
  originalName: string;
  sizeBytes: number;
  uploadedByUid: string;
}) {
  try {
    const [created] = await db
      .insert(mediaAssets)
      .values(data)
      .returning({ id: mediaAssets.id, mimeType: mediaAssets.mimeType });
    return created;
  } catch (error) {
    throw sanitizeDbError('saveMediaAsset', error);
  }
}

export async function getMediaAsset(id: string) {
  try {
    const rows = await db
      .select({
        id: mediaAssets.id,
        mimeType: mediaAssets.mimeType,
        dataBase64: mediaAssets.dataBase64,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    throw sanitizeDbError('getMediaAsset', error);
  }
}
