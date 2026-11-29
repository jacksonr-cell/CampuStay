import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { getAllUsers, getUserByUid } from '../../../db/users.ts';
import { optionalAuth, type AuthenticatedRequest } from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const inquiriesRouter = Router();

inquiriesRouter.use(optionalAuth);

inquiriesRouter.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const { studentId, propertyId, message, moveInDate, studentName, studentEmail, studentPhone } = req.body;
    if (!propertyId || !message) {
      return res.status(400).json({ success: false, error: 'Property ID and message are required' });
    }

    let student = req.user || (await getUserByUid(studentId || 'usr-student-1'));
    if (!student) {
      const users = await getAllUsers();
      student = users[0];
    }

    const booking = await campusStayRepo.createInquiry(student, String(propertyId), {
      message: String(message),
      moveInDate,
      studentName,
      studentEmail,
      studentPhone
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

inquiriesRouter.get('/student/:studentId', async (req: AuthenticatedRequest, res) => {
  try {
    const list = await campusStayRepo.getStudentInquiries(req.params.studentId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load inquiries' });
  }
});

inquiriesRouter.get('/landlord/:landlordId', async (req: AuthenticatedRequest, res) => {
  try {
    const list = await campusStayRepo.getLandlordInquiries(req.params.landlordId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load inquiries' });
  }
});

inquiriesRouter.patch('/:id/respond', async (req: AuthenticatedRequest, res) => {
  try {
    const { landlordId, status, responseText } = req.body;
    if (!status || !['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: "Status must be 'accepted' or 'rejected'" });
    }

    const actorUid = req.user?.id || landlordId || 'usr-landlord-1';
    const updated = await campusStayRepo.respondToInquiry(actorUid, req.params.id, status, responseText);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Inquiry not found' });
    }

    void notifyDeskInBackground({
      id: `${updated.id}-resp-${Date.now()}`,
      name: updated.studentName,
      email: updated.studentEmail,
      phone: updated.studentPhone,
      topic: `Inquiry ${status === 'accepted' ? 'Accepted' : 'Declined'} — ${updated.propertyTitle}`,
      message: `Landlord marked inquiry ${updated.id} as ${status}.${responseText ? `\nResponse note: ${responseText}` : ''}`
    });

    res.json({ success: true, data: updated, message: `Inquiry status updated to ${status}` });
  } catch (err: any) {
    const status = err.message?.startsWith('Unauthorized') ? 403 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to respond to inquiry' });
  }
});
