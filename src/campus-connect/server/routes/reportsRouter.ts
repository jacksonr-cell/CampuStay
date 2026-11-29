import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { getAllUsers, getUserByUid } from '../../../db/users.ts';
import { optionalAuth, type AuthenticatedRequest } from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const reportsRouter = Router();

reportsRouter.use(optionalAuth);

reportsRouter.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { reporterId, targetType, targetId, reason, description } = req.body;
    if (!targetType || !targetId || !reason) {
      return res.status(400).json({
        success: false,
        error: 'targetType, targetId, and reason are required'
      });
    }

    let reporter = req.user || (await getUserByUid(reporterId || 'usr-student-1'));
    if (!reporter) {
      const users = await getAllUsers();
      reporter = users[0];
    }

    const existingReports = await campusStayRepo.getReports();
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

    const report = await campusStayRepo.createReport(reporter, {
      targetType: targetType === 'landlord' ? 'landlord' : 'property',
      targetId: String(targetId),
      reason: String(reason),
      description: String(description || 'Reported for moderation review')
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

reportsRouter.get('/pending', async (_req, res) => {
  try {
    const reports = await campusStayRepo.getReports();
    const pending = reports.filter((r) => r.status === 'pending');
    res.json({ success: true, count: pending.length, data: pending });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load pending reports' });
  }
});

reportsRouter.patch('/:id/review', async (req: AuthenticatedRequest, res) => {
  try {
    const { adminId, status, moderatorNote } = req.body;
    if (!status || !['actioned', 'dismissed'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: "status must be 'actioned' or 'dismissed'"
      });
    }

    const actorUid = req.user?.id || adminId || 'usr-admin-1';
    const updated = await campusStayRepo.actionReport(actorUid, req.params.id, status, moderatorNote || '');
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }

    res.json({ success: true, data: updated, message: `Report marked as ${status}` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to review report' });
  }
});
