import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { getUserByUid, submitLandlordKyc } from '../../../db/users.ts';
import { optionalAuth, type AuthenticatedRequest } from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const landlordRouter = Router();

landlordRouter.use(optionalAuth);

landlordRouter.get('/properties/:landlordId', async (req: AuthenticatedRequest, res) => {
  try {
    const landlordUid = req.params.landlordId || req.user?.id || 'usr-landlord-1';
    const properties = await campusStayRepo.getLandlordProperties(landlordUid);
    res.json({ success: true, count: properties.length, data: properties });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load landlord listings' });
  }
});

landlordRouter.post('/properties', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { landlordId, ...propertyData } = req.body;
    const landlord = req.user || (await getUserByUid(landlordId || 'usr-landlord-1'));
    if (!landlord) {
      return res.status(404).json({ success: false, error: 'Landlord account not found' });
    }

    const created = await campusStayRepo.createProperty(landlord, propertyData);
    res.status(201).json({ success: true, data: created, message: 'Property listing created successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to create property' });
  }
});

landlordRouter.patch('/properties/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const { landlordId, ...updates } = req.body;
    const actorUid = req.user?.id || landlordId || 'usr-landlord-1';
    const updated = await campusStayRepo.updateProperty(actorUid, req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: updated, message: 'Property updated successfully' });
  } catch (err: any) {
    const status = err.message?.startsWith('Unauthorized') ? 403 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to update property' });
  }
});

landlordRouter.patch('/properties/:id/vacancy', async (req: AuthenticatedRequest, res) => {
  try {
    const { landlordId, isAvailable } = req.body;
    const actorUid = req.user?.id || landlordId || 'usr-landlord-1';
    const updated = await campusStayRepo.confirmVacancy(actorUid, req.params.id, isAvailable !== false);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: updated, message: 'Listing vacancy freshness confirmed' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to confirm vacancy' });
  }
});

landlordRouter.delete('/properties/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const landlordId = req.user?.id || String(req.query.landlordId || 'usr-landlord-1');
    const ok = await campusStayRepo.deleteProperty(landlordId, req.params.id);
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
    const { landlordId, documentUrl } = req.body;
    if (!documentUrl) {
      return res.status(400).json({ success: false, error: 'Document URL or attachment proof is required' });
    }

    const user = await submitLandlordKyc(req.user?.id || landlordId || 'usr-landlord-1', String(documentUrl));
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
