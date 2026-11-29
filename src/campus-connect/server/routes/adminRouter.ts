import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { getAllUsers, verifyLandlordKyc } from '../../../db/users.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/stats', async (_req, res) => {
  try {
    const stats = await campusStayRepo.getAdminStats();
    res.json({ success: true, data: stats });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to compute admin metrics' });
  }
});

adminRouter.get('/landlords/pending', async (_req, res) => {
  try {
    await ensureSeeded();
    const users = await getAllUsers();
    const list = users.filter((u) => u.role === 'landlord' && u.kycStatus === 'pending');
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load pending landlords' });
  }
});

adminRouter.post('/landlords/:id/verify', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { approved } = req.body || {};
    const actorUid = req.user!.id;
    const user = await verifyLandlordKyc(actorUid, req.params.id, approved === true);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Landlord not found' });
    }

    void notifyDeskInBackground({
      id: `kyc-decision-${user.id}-${Date.now()}`,
      name: user.fullName,
      email: user.email,
      phone: user.phoneNumber,
      topic: `Landlord KYC ${approved === true ? 'Approved' : 'Rejected'}`,
      message: `Compliance officer ${actorUid} marked KYC for ${user.fullName} (${user.email}) as ${
        approved === true ? 'verified' : 'rejected'
      }.`
    });

    res.json({ success: true, data: user, message: `Landlord KYC ${approved === true ? 'Approved' : 'Rejected'}` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Verification update failed' });
  }
});

adminRouter.get('/properties/pending', async (_req, res) => {
  try {
    const pending = await campusStayRepo.getPendingProperties();
    res.json({ success: true, count: pending.length, data: pending });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load pending properties' });
  }
});

adminRouter.post('/properties/:id/verify', async (req: AuthenticatedRequest, res) => {
  try {
    const { approved, notes } = req.body || {};
    const actorUid = req.user!.id;
    const updated = await campusStayRepo.verifyProperty(
      actorUid,
      req.params.id,
      approved === true,
      notes ? String(notes).trim() : undefined
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }

    res.json({
      success: true,
      data: updated,
      message: `Listing ${approved === true ? 'approved and published' : 'rejected from public catalog'}`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to verify property listing' });
  }
});

adminRouter.get('/inquiries', async (_req, res) => {
  try {
    const list = await campusStayRepo.getAllInquiries();
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load inquiries' });
  }
});

adminRouter.get('/reports', async (_req, res) => {
  try {
    const reports = await campusStayRepo.getReports();
    res.json({ success: true, count: reports.length, data: reports });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load reports' });
  }
});

adminRouter.patch('/reports/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { status, notes } = req.body || {};
    if (!status || !['actioned', 'dismissed'].includes(status)) {
      return res.status(400).json({ success: false, error: "status must be 'actioned' or 'dismissed'" });
    }
    const actorUid = req.user!.id;
    const rep = await campusStayRepo.actionReport(actorUid, req.params.id, status, String(notes || ''));
    if (!rep) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    res.json({ success: true, data: rep, message: `Report marked as ${status}` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to action report' });
  }
});

adminRouter.get('/audit-logs', async (_req, res) => {
  try {
    const logs = await campusStayRepo.getAuditLogs();
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load audit logs' });
  }
});

