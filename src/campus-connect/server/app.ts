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

export function createCampusStayApiApp() {
  const app = express();
  app.set('trust proxy', true);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const configuredAppUrl = (process.env.APP_URL || '').trim();
    const hostHeader = req.headers.host;
    const forwardedHost = req.headers['x-forwarded-host'];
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
    if (hostHeader) {
      allowedOrigins.add(`https://${hostHeader}`);
      allowedOrigins.add(`http://${hostHeader}`);
    }
    if (typeof forwardedHost === 'string' && forwardedHost.trim()) {
      allowedOrigins.add(`https://${forwardedHost.trim()}`);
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

  app.get('/src/assets/images/:filename', (req, res) => {
    const safeName = req.params.filename.replace(/[^a-zA-Z0-9._-]/g, '');
    res.redirect(301, `/images/${safeName}`);
  });

  return app;
}
