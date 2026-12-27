import express, { Router, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  requireAuth,
  requireLandlordOrAdmin,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';
import {
  validateAndDetectUpload,
  resolveSafeUploadPath,
  MAX_UPLOAD_BYTES
} from '../utils/uploadValidation.ts';

export const uploadsRouter = Router();

const UPLOADS_ROOT = path.resolve(process.cwd(), '.campusstay-uploads');
const IMAGE_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'images');
const KYC_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'kyc');

const uploadLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'uploads_write',
  message: 'Too many file uploads. Please wait a few minutes and try again.'
});

const uploadJsonParser = express.json({ limit: '8mb' });

async function ensureUploadDirs(): Promise<void> {
  await Promise.all([
    fs.mkdir(IMAGE_UPLOAD_DIR, { recursive: true }),
    fs.mkdir(KYC_UPLOAD_DIR, { recursive: true })
  ]);
}

function decodeBase64Payload(raw: unknown): Buffer | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;
  const commaIdx = cleaned.indexOf(',');
  if (cleaned.startsWith('data:') && commaIdx !== -1) {
    cleaned = cleaned.slice(commaIdx + 1);
  }
  if (cleaned.length > Math.ceil((MAX_UPLOAD_BYTES * 4) / 3) + 64) {
    return null;
  }
  try {
    const buf = Buffer.from(cleaned, 'base64');
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
}

function mimeFromExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.pdf') return 'application/pdf';
  return 'application/octet-stream';
}

// POST /api/v1/uploads/image (Landlord or Admin only)
uploadsRouter.post(
  '/image',
  requireAuth,
  requireLandlordOrAdmin,
  uploadLimiter,
  uploadJsonParser,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { contentBase64, mimeType } = req.body || {};
      const buffer = decodeBase64Payload(contentBase64);
      if (!buffer) {
        return res.status(400).json({
          success: false,
          error: 'Valid image data is required (maximum 5 MB).'
        });
      }

      const validation = validateAndDetectUpload(buffer, String(mimeType || ''), 'image');
      if (!validation.ok) {
        return res.status(400).json({ success: false, error: validation.error });
      }

      await ensureUploadDirs();
      const storedName = `${crypto.randomBytes(16).toString('hex')}.${validation.ext}`;
      const targetPath = resolveSafeUploadPath(IMAGE_UPLOAD_DIR, storedName);
      if (!targetPath) {
        return res.status(400).json({ success: false, error: 'Invalid upload destination.' });
      }

      await fs.writeFile(targetPath, buffer);

      res.status(201).json({
        success: true,
        data: {
          url: `/api/v1/uploads/images/${storedName}`,
          filename: storedName,
          mimeType: validation.mime,
          sizeBytes: buffer.length
        }
      });
    } catch (err: any) {
      console.error('[CampusStay Uploads] Image upload error:', err?.message || err);
      res.status(500).json({ success: false, error: 'Failed to store uploaded image.' });
    }
  }
);

// POST /api/v1/uploads/kyc (Landlord or Admin only)
uploadsRouter.post(
  '/kyc',
  requireAuth,
  requireLandlordOrAdmin,
  uploadLimiter,
  uploadJsonParser,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { contentBase64, mimeType, originalName } = req.body || {};
      const buffer = decodeBase64Payload(contentBase64);
      if (!buffer) {
        return res.status(400).json({
          success: false,
          error: 'Valid KYC document data is required (maximum 5 MB).'
        });
      }

      const validation = validateAndDetectUpload(buffer, String(mimeType || ''), 'kyc');
      if (!validation.ok) {
        return res.status(400).json({ success: false, error: validation.error });
      }

      await ensureUploadDirs();
      const storedName = `${crypto.randomBytes(16).toString('hex')}.${validation.ext}`;
      const targetPath = resolveSafeUploadPath(KYC_UPLOAD_DIR, storedName);
      if (!targetPath) {
        return res.status(400).json({ success: false, error: 'Invalid upload destination.' });
      }

      await fs.writeFile(targetPath, buffer);
      const safeOriginal = String(originalName || 'kyc-document')
        .replace(/[^a-zA-Z0-9._ -]/g, '_')
        .slice(0, 120);
      await fs.writeFile(
        `${targetPath}.meta.json`,
        JSON.stringify({
          ownerUid: req.user!.id,
          mimeType: validation.mime,
          originalName: safeOriginal,
          uploadedAt: new Date().toISOString()
        })
      );

      res.status(201).json({
        success: true,
        data: {
          url: `/api/v1/uploads/kyc/${storedName}`,
          filename: storedName,
          mimeType: validation.mime,
          sizeBytes: buffer.length
        }
      });
    } catch (err: any) {
      console.error('[CampusStay Uploads] KYC upload error:', err?.message || err);
      res.status(500).json({ success: false, error: 'Failed to store uploaded KYC document.' });
    }
  }
);

// GET /api/v1/uploads/images/:filename (Public safe image serving)
uploadsRouter.get('/images/:filename', async (req, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    if (filename.endsWith('.pdf')) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }
    const targetPath = resolveSafeUploadPath(IMAGE_UPLOAD_DIR, filename);
    if (!targetPath) {
      return res.status(400).json({ success: false, error: 'Invalid image filename' });
    }
    const content = await fs.readFile(targetPath);
    res.setHeader('Content-Type', mimeFromExt(filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.send(content);
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to serve image' });
  }
});

// GET /api/v1/uploads/kyc/:filename (Owner or Admin only)
uploadsRouter.get('/kyc/:filename', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filename = String(req.params.filename || '');
    const targetPath = resolveSafeUploadPath(KYC_UPLOAD_DIR, filename);
    if (!targetPath) {
      return res.status(400).json({ success: false, error: 'Invalid document filename' });
    }

    const metaRaw = await fs.readFile(`${targetPath}.meta.json`, 'utf8');
    const meta = JSON.parse(metaRaw) as { ownerUid?: string; mimeType?: string; originalName?: string };
    if (req.user!.role !== 'admin' && req.user!.id !== meta.ownerUid) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Only the uploading landlord or an administrator can access this document.'
      });
    }

    const content = await fs.readFile(targetPath);
    res.setHeader('Content-Type', meta.mimeType || mimeFromExt(filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return res.status(404).json({ success: false, error: 'KYC document not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to retrieve KYC document' });
  }
});
