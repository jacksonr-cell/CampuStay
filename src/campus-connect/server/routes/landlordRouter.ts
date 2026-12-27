import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { submitLandlordKyc } from '../../../db/users.ts';
import {
  requireAuth,
  requireLandlordOrAdmin,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import { isSafeHttpOrAssetUrl } from '../../utils/assetUrl.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const landlordRouter = Router();

landlordRouter.use(requireAuth, requireLandlordOrAdmin);

landlordRouter.get('/properties/:landlordId', async (req: AuthenticatedRequest, res) => {
  try {
    const targetLandlordUid = req.params.landlordId;
    if (req.user!.role !== 'admin' && req.user!.id !== targetLandlordUid) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You can only view your own managed listings.'
      });
    }
    const properties = await campusStayRepo.getLandlordProperties(targetLandlordUid);
    res.json({ success: true, count: properties.length, data: properties });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load landlord listings' });
  }
});

landlordRouter.post('/properties', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const propertyData = req.body || {};
    const created = await campusStayRepo.createProperty(req.user!, propertyData);
    res.status(201).json({
      success: true,
      data: created,
      message: created.isVerified
        ? 'Property listing created and verified.'
        : 'Property submitted and queued for CampusStay administrator verification.'
    });
  } catch (err: any) {
    const status =
      err.message?.includes('must be') || err.message?.includes('Image URL') ? 400 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to create property' });
  }
});

landlordRouter.patch('/properties/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { landlordId: _ignored, isVerified: _ignoredVerified, ...updates } = req.body || {};
    const updated = await campusStayRepo.updateProperty(req.user!.id, req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: updated, message: 'Property updated successfully' });
  } catch (err: any) {
    const status = err.message?.startsWith('Unauthorized')
      ? 403
      : err.message?.includes('must be') || err.message?.includes('Invalid')
      ? 400
      : 500;
    res.status(status).json({ success: false, error: status === 500 ? 'Failed to update property' : err.message });
  }
});

landlordRouter.patch('/properties/:id/vacancy', async (req: AuthenticatedRequest, res) => {
  try {
    const { isAvailable } = req.body || {};
    const updated = await campusStayRepo.confirmVacancy(
      req.user!.id,
      req.params.id,
      isAvailable !== false
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: updated, message: 'Listing vacancy freshness confirmed' });
  } catch (err: any) {
    const status = err.message?.startsWith('Unauthorized') ? 403 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to confirm vacancy' });
  }
});

landlordRouter.delete('/properties/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const ok = await campusStayRepo.deleteProperty(req.user!.id, req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, message: 'Property listing removed' });
  } catch (err: any) {
    const status = err.message === 'Unauthorized' ? 403 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to remove property' });
  }
});

landlordRouter.post('/kyc', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const documentUrl = String(req.body?.documentUrl || '').trim();
    if (!documentUrl) {
      return res.status(400).json({ success: false, error: 'Document URL or attachment proof is required' });
    }
    const UPLOADED_KYC_REGEX = /^\/api\/v1\/uploads\/kyc\/[a-f0-9]{24,64}\.(jpg|png|webp|pdf)$/;
    if (!isSafeHttpOrAssetUrl(documentUrl) && !UPLOADED_KYC_REGEX.test(documentUrl)) {
      return res.status(400).json({
        success: false,
        error: 'KYC document must be an uploaded file or a valid https:// or http:// link.'
      });
    }

    const user = await submitLandlordKyc(req.user!.id, documentUrl);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Landlord not found' });
    }

    void notifyDeskInBackground({
      id: `kyc-${user.id}-${Date.now()}`,
      name: user.fullName,
      email: user.email,
      phone: user.phoneNumber,
      topic: 'Landlord KYC Verification Submitted',
      message: `Landlord ${user.fullName} (${user.email}) uploaded KYC document proof: ${documentUrl}`
    });

    res.json({ success: true, data: user, message: 'Verification documents submitted for compliance review' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to submit KYC proof' });
  }
});

