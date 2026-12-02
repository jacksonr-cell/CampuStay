import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  optionalAuth,
  requireAuth,
  requireLandlordOrAdmin,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import type { User } from '../../types.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';

export const inquiriesRouter = Router();

const inquiryLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 30,
  keyPrefix: 'inquiries_submit',
  message: 'Too many inquiry submissions. Please wait a moment and try again.'
});

function buildGuestStudent(name: string, email: string, phone?: string): User {
  return {
    id: 'guest-visitor',
    email,
    fullName: name,
    phoneNumber: phone,
    role: 'student',
    isVerified: false,
    kycStatus: 'unverified',
    createdAt: new Date().toISOString()
  };
}

inquiriesRouter.post('/', inquiryLimiter, optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { propertyId, message, moveInDate, studentName, studentEmail, studentPhone } = req.body || {};
    if (!propertyId || !message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Property ID and message are required' });
    }

    let student = req.user;
    if (!student) {
      const cleanName = String(studentName || '').trim();
      const cleanEmail = String(studentEmail || '').trim();
      if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          error: 'Full name and a valid email address are required to submit an inquiry.'
        });
      }
      student = buildGuestStudent(cleanName, cleanEmail, studentPhone ? String(studentPhone).trim() : undefined);
    }

    const booking = await campusStayRepo.createInquiry(student, String(propertyId), {
      message: String(message).trim(),
      moveInDate: moveInDate ? String(moveInDate) : undefined,
      studentName: studentName ? String(studentName).trim() : undefined,
      studentEmail: studentEmail ? String(studentEmail).trim() : undefined,
      studentPhone: studentPhone ? String(studentPhone).trim() : undefined
    });

    void notifyDeskInBackground({
      id: booking.id,
      name: booking.studentName,
      email: booking.studentEmail,
      phone: booking.studentPhone,
      topic: `New Viewing Inquiry — ${booking.propertyTitle}`,
      message: `Move-in: ${booking.moveInDate || 'Flexible'}\nProperty: ${booking.propertyTitle}\nStudent message: ${booking.message}`
    });

    res.status(201).json({ success: true, data: booking, message: 'Inquiry sent directly to landlord' });
  } catch (err: any) {
    const status = err.message === 'Property not found' ? 404 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to submit inquiry' });
  }
});

inquiriesRouter.get('/student/:studentId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user!.role !== 'admin' && req.user!.id !== req.params.studentId) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You can only view your own accommodation applications.'
      });
    }
    const list = await campusStayRepo.getStudentInquiries(req.params.studentId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load inquiries' });
  }
});

inquiriesRouter.get(
  '/landlord/:landlordId',
  requireAuth,
  requireLandlordOrAdmin,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (req.user!.role !== 'admin' && req.user!.id !== req.params.landlordId) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: You can only view inquiries for your own properties.'
        });
      }
      const list = await campusStayRepo.getLandlordInquiries(req.params.landlordId);
      res.json({ success: true, count: list.length, data: list });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Failed to load inquiries' });
    }
  }
);

inquiriesRouter.patch(
  '/:id/respond',
  requireAuth,
  requireLandlordOrAdmin,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { status, responseText } = req.body || {};
      if (!status || !['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ success: false, error: "Status must be 'accepted' or 'rejected'" });
      }

      const updated = await campusStayRepo.respondToInquiry(
        req.user!.id,
        req.params.id,
        status,
        responseText ? String(responseText).trim() : undefined
      );
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Inquiry not found' });
      }

      void notifyDeskInBackground({
        id: `${updated.id}-resp-${Date.now()}`,
        name: updated.studentName,
        email: updated.studentEmail,
        phone: updated.studentPhone,
        topic: `Inquiry ${status === 'accepted' ? 'Accepted' : 'Declined'} — ${updated.propertyTitle}`,
        message: `Landlord marked inquiry ${updated.id} as ${status}.${
          responseText ? `\nResponse note: ${responseText}` : ''
        }`
      });

      res.json({ success: true, data: updated, message: `Inquiry status updated to ${status}` });
    } catch (err: any) {
      const status = err.message?.startsWith('Unauthorized') ? 403 : 500;
      res.status(status).json({ success: false, error: err.message || 'Failed to respond to inquiry' });
    }
  }
);

