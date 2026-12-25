import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  createContactMessage,
  createProject,
  createService,
  deleteContactMessage,
  deleteProject,
  deleteService,
  getMediaAsset,
  getSiteSettings,
  listAdSlots,
  listContactMessages,
  listProjects,
  listServices,
  saveMediaAsset,
  updateAdSlot,
  updateContactMessageStatus,
  updateProject,
  updateService,
  updateSiteSettings,
} from './src/db/repository.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  adSlotUpdateSchema,
  contactSubmissionSchema,
  messageStatusUpdateSchema,
  projectInputSchema,
  serviceInputSchema,
  siteSettingsUpdateSchema,
} from './src/lib/validation.ts';

const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

// Sliding-window rate limit for contact submissions (max 5 / 15 min per IP hash)
const contactRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

function checkContactRateLimit(ipHash: string): boolean {
  const now = Date.now();
  const recent = (contactRateMap.get(ipHash) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    contactRateMap.set(ipHash, recent);
    return false;
  }
  recent.push(now);
  contactRateMap.set(ipHash, recent);
  return true;
}

function hashIp(rawIp: string): string {
  return crypto.createHash('sha256').update(rawIp || 'unknown').digest('hex').slice(0, 24);
}

function parseNumericId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number.parseInt(raw, 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function validateImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function resolveBaseUrl(req: express.Request): string {
  const envUrl = (process.env['APP_URL'] || '').trim().replace(/\/$/, '');
  if (envUrl && /^https?:\/\//.test(envUrl)) return envUrl;
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only JPEG, PNG, and WebP images are supported.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (avoid X-Frame-Options so AI Studio preview iframe works)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // ---------------------------------------------------------------------------
  // SEO Routes: sitemap.xml & robots.txt
  // ---------------------------------------------------------------------------
  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    res
      .type('text/plain')
      .send(
        `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
      );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/privacy</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/terms</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/disclaimer</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // ---------------------------------------------------------------------------
  // Public API Routes
  // ---------------------------------------------------------------------------
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      const [settings, activeServices, allProjects, allAdSlots] = await Promise.all([
        getSiteSettings(),
        listServices(true),
        listProjects(),
        listAdSlots(),
      ]);

      res.json({
        settings,
        services: activeServices,
        projects: allProjects,
        adSlots: allAdSlots,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load studio data.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/media/:id', async (req, res) => {
    const id = String(req.params.id || '');
    if (!/^[a-f0-9-]{16,64}$/i.test(id)) {
      res.status(400).json({ error: 'Invalid media identifier.' });
      return;
    }

    try {
      const asset = await getMediaAsset(id);
      if (!asset) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedMimes.includes(asset.mimeType)) {
        res.status(415).json({ error: 'Unsupported media type.' });
        return;
      }
      const buffer = Buffer.from(asset.dataBase64, 'base64');
      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load media.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/contact', async (req, res) => {
    const parsed = contactSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your form details.',
      });
      return;
    }

    const { name, email, projectType, message, website, formLoadedAt } = parsed.data;

    // Honeypot check: silently pretend success to bots
    if (website && website.trim().length > 0) {
      res.status(201).json({ ok: true, id: 0 });
      return;
    }

    // Minimum fill timing check (reject automated instant posts < 1.5s)
    if (typeof formLoadedAt === 'number' && Date.now() - formLoadedAt < 1500) {
      res.status(429).json({
        error: 'Please take a moment to review your message before submitting.',
      });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const ipHash = hashIp(clientIp);
    if (!checkContactRateLimit(ipHash)) {
      res.status(429).json({
        error: 'Too many inquiries sent recently. Please try again in a few minutes or message us on WhatsApp.',
      });
      return;
    }

    try {
      const created = await createContactMessage({
        name,
        email,
        projectType,
        message,
        ipHash,
      });
      res.status(201).json({ ok: true, id: created.id });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Could not save your inquiry.';
      res.status(500).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // Authenticated User Profile Check
  // ---------------------------------------------------------------------------
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({
      user: {
        id: req.dbUser!.id,
        uid: req.dbUser!.uid,
        email: req.dbUser!.email,
        displayName: req.dbUser!.displayName,
        role: req.dbUser!.role,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Routes
  // ---------------------------------------------------------------------------
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      const [settings, allServices, allProjects, allAdSlots, allMessages] = await Promise.all([
        getSiteSettings(),
        listServices(false),
        listProjects(),
        listAdSlots(),
        listContactMessages(),
      ]);

      res.json({
        settings,
        services: allServices,
        projects: allProjects,
        adSlots: allAdSlots,
        messages: allMessages,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unable to load dashboard.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.post('/api/admin/projects', requireAdmin, async (req, res) => {
    const parsed = projectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data.' });
      return;
    }
    try {
      const created = await createProject(parsed.data);
      res.status(201).json({ project: created });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to create project.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const parsed = projectInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project update.' });
      return;
    }
    try {
      const updated = await updateProject(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ project: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to update project.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    try {
      const deleted = await deleteProject(id);
      if (!deleted) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ ok: true, id: deleted.id });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to delete project.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.post('/api/admin/services', requireAdmin, async (req, res) => {
    const parsed = serviceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
      return;
    }
    try {
      const created = await createService(parsed.data);
      res.status(201).json({ service: created });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to create service.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.put('/api/admin/services/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    const parsed = serviceInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update.' });
      return;
    }
    try {
      const updated = await updateService(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      res.json({ service: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to update service.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.delete('/api/admin/services/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    try {
      const deleted = await deleteService(id);
      if (!deleted) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      res.json({ ok: true, id: deleted.id });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to delete service.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.get('/api/admin/messages', requireAdmin, async (_req, res) => {
    try {
      const messages = await listContactMessages();
      res.json({ messages });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to load messages.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.patch('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid message ID.' });
      return;
    }
    const parsed = messageStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid message status.' });
      return;
    }
    try {
      const updated = await updateContactMessageStatus(id, parsed.data.status);
      if (!updated) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      res.json({ message: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to update message.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.delete('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid message ID.' });
      return;
    }
    try {
      const deleted = await deleteContactMessage(id);
      if (!deleted) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      res.json({ ok: true, id: deleted.id });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to delete message.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.put('/api/admin/ad-slots/:id', requireAdmin, async (req, res) => {
    const id = parseNumericId(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid ad slot ID.' });
      return;
    }
    const parsed = adSlotUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ad slot update.' });
      return;
    }
    try {
      const updated = await updateAdSlot(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Ad slot not found.' });
        return;
      }
      res.json({ adSlot: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to update ad slot.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const parsed = siteSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings update.' });
      return;
    }
    try {
      const updated = await updateSiteSettings(parsed.data);
      res.json({ settings: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to save site settings.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.post(
    '/api/admin/upload',
    requireAdmin,
    (req, res, next) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'File upload failed.' });
          return;
        }
        next();
      });
    },
    async (req: AuthRequest, res) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select an image file to upload.' });
        return;
      }
      if (!validateImageMagicBytes(file.buffer, file.mimetype)) {
        res.status(400).json({ error: 'Uploaded file does not match a valid image format.' });
        return;
      }

      try {
        const assetId = crypto.randomUUID();
        const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
        await saveMediaAsset({
          id: assetId,
          mimeType: file.mimetype,
          dataBase64: file.buffer.toString('base64'),
          originalName: safeName,
          sizeBytes: file.size,
          uploadedByUid: req.user?.uid || '',
        });
        res.status(201).json({ url: `/api/media/${assetId}`, id: assetId });
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : 'Unable to store image upload.';
        res.status(500).json({ error: errMsg });
      }
    },
  );

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // ---------------------------------------------------------------------------
  // Frontend Asset Serving (Vite dev middleware vs production dist/)
  // ---------------------------------------------------------------------------
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MASTER EDITS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start MASTER EDITS server:', error);
  process.exit(1);
});
