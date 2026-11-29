import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { propertiesRouter } from './src/campus-connect/server/routes/propertiesRouter.ts';
import { inquiriesRouter } from './src/campus-connect/server/routes/inquiriesRouter.ts';
import { landlordRouter } from './src/campus-connect/server/routes/landlordRouter.ts';
import { adminRouter } from './src/campus-connect/server/routes/adminRouter.ts';
import { authRouter } from './src/campus-connect/server/routes/authRouter.ts';
import { geoRouter } from './src/campus-connect/server/routes/geoRouter.ts';
import { aiRouter } from './src/campus-connect/server/routes/aiRoutes.ts';
import { searchRouter } from './src/campus-connect/server/routes/searchRouter.ts';
import { reportsRouter } from './src/campus-connect/server/routes/reportsRouter.ts';
import { contactRouter } from './src/campus-connect/server/routes/contactRouter.ts';

const PORT = parseInt(process.env.PORT || '3000', 10);
const isProduction = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // CampusStay health endpoints (non-blocking, no eager startup DB queries)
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

  // CampusStay REST API Routers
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

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`CampusStay platform running on port ${PORT}`);
    console.log(`API Health: http://localhost:${PORT}/api/v1/health`);
    console.log(`======================================================\n`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal application startup error:', err);
  process.exit(1);
});
