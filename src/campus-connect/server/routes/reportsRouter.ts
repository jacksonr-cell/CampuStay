import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import type { User } from '../../types.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';

export const reportsRouter = Router();

const reportLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: 'reports_submit',
  message: 'Too many report submissions. Please wait a moment and try again.'
});

function buildGuestReporter(): User {
  return {
    id: 'guest-visitor',
    email: 'anonymous-report@campusstay.co.ke',
    fullName: 'CampusStay Visitor',
    role: 'student',
    isVerified: false,
    kycStatus: 'unverified',
    createdAt: new Date().toISOString()
  };
}

reportsRouter.post('/', reportLimiter, optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { targetType, targetId, reason, description } = req.body || {};
    if (!targetType || !targetId || !reason) {
      return res.status(400).json({
        success: false,
        error: 'targetType, targetId, and reason are required'
      });
    }

    const reporter = req.user || buildGuestReporter();

    const existingReports = await campusStayRepo.getReports();
    if (req.user) {
      const existing = existingReports.find(
        (r) =>
          r.reporterId === reporter.id &&
          r.targetType === targetType &&
          r.targetId === targetId &&
          r.status === 'pending'
      );

      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'You have already reported this content'
        });
      }
    }

    const report = await campusStayRepo.createReport(reporter, {
      targetType: targetType === 'landlord' ? 'landlord' : 'property',
      targetId: String(targetId),
      reason: String(reason),
      description: String(description || 'Reported for moderation review').slice(0, 2000)
    });

    void notifyDeskInBackground({
      id: report.id,
      name: report.reporterName,
      email: reporter.email,
      phone: reporter.phoneNumber,
      topic: `Listing Report (${reason}) — ${report.targetTitle}`,
      message: String(description || 'Reported for moderation review')
    });

    res.status(201).json({
      success: true,
      data: report,
      message: 'Report submitted for administrative moderation'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to submit report' });
  }
});

reportsRouter.get('/pending', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const reports = await campusStayRepo.getReports();
    const pending = reports.filter((r) => r.status === 'pending');
    res.json({ success: true, count: pending.length, data: pending });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load pending reports' });
  }
});

reportsRouter.patch('/:id/review', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { status, moderatorNote } = req.body || {};
    if (!status || !['actioned', 'dismissed'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: "status must be 'actioned' or 'dismissed'"
      });
    }

    const actorUid = req.user!.id;
    const updated = await campusStayRepo.actionReport(
      actorUid,
      req.params.id,
      status,
      String(moderatorNote || '')
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }

    res.json({ success: true, data: updated, message: `Report marked as ${status}` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to review report' });
  }
});

