import { Router, type Response } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import { getAllUsers, getUserByUid } from '../../../db/users.ts';
import { optionalAuth, type AuthenticatedRequest } from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const propertiesRouter = Router();

async function resolveStudent(req: AuthenticatedRequest, fallbackId?: string) {
  await ensureSeeded();
  if (req.user) return req.user;
  const targetId = fallbackId || 'usr-student-1';
  const matched = await getUserByUid(targetId);
  if (matched) return matched;
  const users = await getAllUsers();
  return users[0];
}

async function listPropertiesHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const {
      universityId,
      campusId,
      county,
      area,
      city,
      propertyType,
      type,
      minPrice,
      maxPrice,
      maxDistanceMeters,
      amenities,
      verifiedOnly,
      availableOnly,
      searchQuery,
      sortBy
    } = req.query;

    const rawAmenities = Array.isArray(amenities)
      ? amenities.map(String)
      : amenities
      ? String(amenities)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const resolvedType = propertyType || type;

    const properties = await campusStayRepo.getProperties({
      universityId: universityId ? String(universityId) : undefined,
      campusId: campusId ? String(campusId) : undefined,
      county: county ? String(county) : undefined,
      area: area ? String(area) : undefined,
      city: city ? String(city) : undefined,
      propertyType: resolvedType ? (String(resolvedType) as any) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      maxDistanceMeters: maxDistanceMeters ? Number(maxDistanceMeters) : undefined,
      amenities: rawAmenities,
      verifiedOnly: verifiedOnly === 'true',
      availableOnly: availableOnly === 'true',
      searchQuery: searchQuery ? String(searchQuery) : undefined,
      sortBy: sortBy ? (String(sortBy) as any) : undefined
    });

    res.json({ success: true, count: properties.length, data: properties });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to fetch accommodations' });
  }
}

async function getSavedHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const studentId = req.user?.id || String(req.query.studentId || 'usr-student-1');
    const properties = await campusStayRepo.getSavedProperties(studentId);
    res.json({ success: true, count: properties.length, data: properties });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load saved stays' });
  }
}

async function getPropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const property = await campusStayRepo.getPropertyById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: property });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load property details' });
  }
}

async function savePropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const studentId = req.user?.id || req.body?.studentId || String(req.query.studentId || 'usr-student-1');
    const isSaved = await campusStayRepo.toggleSaveProperty(studentId, req.params.id);
    res.json({
      success: true,
      isSaved,
      message: isSaved ? 'Property saved to favourites' : 'Property removed from favourites'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to update saved property' });
  }
}

async function unsavePropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const studentId = req.user?.id || req.body?.studentId || String(req.query.studentId || 'usr-student-1');
    await campusStayRepo.unsaveProperty(studentId, req.params.id);
    res.json({ success: true, isSaved: false, message: 'Property removed from saved' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to remove saved property' });
  }
}

async function inquirePropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const { studentId, message, moveInDate, studentName, studentEmail, studentPhone } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Inquiry message is required' });
    }
    const student = await resolveStudent(req, studentId);
    const booking = await campusStayRepo.createInquiry(student, req.params.id, {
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
}

async function addReviewHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const student = await resolveStudent(req, req.body.studentId);
    const { rating, comment, reviewerName, cleanliness, security, landlord } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({ success: false, error: 'Rating and review comment are required' });
    }

    const review = await campusStayRepo.addReview(student, req.params.id, {
      rating: Number(rating),
      comment: String(comment),
      reviewerName: reviewerName ? String(reviewerName) : undefined,
      cleanliness: cleanliness ? Number(cleanliness) : undefined,
      security: security ? Number(security) : undefined,
      landlord: landlord ? Number(landlord) : undefined
    });

    res.status(201).json({ success: true, data: review, message: 'Review submitted successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to publish review' });
  }
}

async function reportPropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const reporter = await resolveStudent(req, req.body.reporterId);
    const { reason, description } = req.body;

    if (!reason || !description) {
      return res.status(400).json({ success: false, error: 'Reason and detailed description are required' });
    }

    const report = await campusStayRepo.createReport(reporter, {
      targetType: 'property',
      targetId: req.params.id,
      reason,
      description
    });

    void notifyDeskInBackground({
      id: report.id,
      name: report.reporterName,
      email: reporter.email,
      phone: reporter.phoneNumber,
      topic: `Listing Report (${reason}) — ${report.targetTitle}`,
      message: description
    });

    res.status(201).json({ success: true, data: report, message: 'Report submitted for administrative moderation' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to submit report' });
  }
}

propertiesRouter.use(optionalAuth);

propertiesRouter.get('/', listPropertiesHandler);
propertiesRouter.get('/properties', listPropertiesHandler);

propertiesRouter.get('/saved', getSavedHandler);
propertiesRouter.get('/saved/list', getSavedHandler);

propertiesRouter.get('/properties/:id', getPropertyHandler);
propertiesRouter.post('/properties/:id/inquire', inquirePropertyHandler);
propertiesRouter.post('/properties/:id/save', savePropertyHandler);
propertiesRouter.delete('/properties/:id/save', unsavePropertyHandler);
propertiesRouter.post('/properties/:id/reviews', addReviewHandler);
propertiesRouter.post('/properties/:id/report', reportPropertyHandler);

propertiesRouter.get('/:id', getPropertyHandler);
propertiesRouter.post('/:id/inquire', inquirePropertyHandler);
propertiesRouter.post('/:id/save', savePropertyHandler);
propertiesRouter.delete('/:id/save', unsavePropertyHandler);
propertiesRouter.post('/:id/reviews', addReviewHandler);
propertiesRouter.post('/:id/report', reportPropertyHandler);
