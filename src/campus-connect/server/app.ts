import express from 'express';
import { propertiesRouter } from './routes/propertiesRouter.ts';
import { inquiriesRouter } from './routes/inquiriesRouter.ts';
import { landlordRouter } from './routes/landlordRouter.ts';
import { adminRouter } from './routes/adminRouter.ts';
import { authRouter } from './routes/authRouter.ts';
import { geoRouter } from './routes/geoRouter.ts';
import { aiRouter } from './routes/aiRoutes.ts';
import { searchRouter } from './routes/searchRouter.ts';
import { reportsRouter } from './routes/reportsRouter.ts';
import { contactRouter } from './routes/contactRouter.ts';
import { uploadsRouter } from './routes/uploadsRouter.ts';

const SAFE_HOST_REGEX = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;

export function createCampusStayApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  const defaultJsonParser = express.json({ limit: '2mb' });
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/uploads/')) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

    const origin = req.headers.origin;
    const configuredAppUrl = (process.env.APP_URL || '').trim();
    const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
    const forwardedHostRaw = typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : '';
    const allowedOrigins = new Set<string>([
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ]);
    if (configuredAppUrl) {
      try {
        allowedOrigins.add(new URL(configuredAppUrl).origin);
      } catch {
        // ignore invalid APP_URL
      }
    }
    if (hostHeader && SAFE_HOST_REGEX.test(hostHeader)) {
      allowedOrigins.add(`https://${hostHeader}`);
      allowedOrigins.add(`http://${hostHeader}`);
    }
    if (forwardedHostRaw && SAFE_HOST_REGEX.test(forwardedHostRaw)) {
      allowedOrigins.add(`https://${forwardedHostRaw}`);
    }

    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'UP',
      platform: 'CampusStay',
      system: 'Student Accommodation Discovery & Verification Platform',
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'UP',
      platform: 'CampusStay',
      system: 'Student Accommodation Discovery & Verification Platform',
      version: '3.0.0',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/v1/accommodation', propertiesRouter);
  app.use('/api/v1/properties', propertiesRouter);
  app.use('/api/v1/inquiries', inquiriesRouter);
  app.use('/api/v1/landlord', landlordRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/geo', geoRouter);
  app.use('/api/v1/ai', aiRouter);
  app.use('/api/v1/search', searchRouter);
  app.use('/api/v1/reports', reportsRouter);
  app.use('/api/v1/contact', contactRouter);
  app.use('/api/v1/uploads', uploadsRouter);

  app.get('/src/assets/images/:filename', (req, res) => {
    const safeName = req.params.filename.replace(/[^a-zA-Z0-9._-]/g, '');
    if (!safeName || safeName.includes('..') || safeName.startsWith('.')) {
      res.status(400).json({ success: false, error: 'Invalid asset filename' });
      return;
    }
    res.redirect(301, `/images/${safeName}`);
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ success: false, error: 'API endpoint not found' });
  });

  return app;
}
