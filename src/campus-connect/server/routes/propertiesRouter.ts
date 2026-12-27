import { Router, type Response } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import type { User } from '../../types.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';

export const propertiesRouter = Router();

const publicWriteLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 30,
  keyPrefix: 'prop_public_write',
  message: 'Too many submissions. Please wait a few minutes before trying again.'
});

function parseBoundedIntParam(val: unknown, min: number, max: number): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  if (!Number.isFinite(num)) return undefined;
  const rounded = Math.round(num);
  if (rounded < min || rounded > max) return undefined;
  return rounded;
}

function buildGuestStudent(name?: string, email?: string, phone?: string): User {
  return {
    id: 'guest-visitor',
    email: email || 'visitor@campusstay.co.ke',
    fullName: name || 'CampusStay Visitor',
    phoneNumber: phone,
    role: 'student',
    isVerified: false,
    kycStatus: 'unverified',
    createdAt: new Date().toISOString()
  };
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
      sortBy,
      limit,
      offset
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

    const allMatched = await campusStayRepo.getProperties({
      universityId: universityId ? String(universityId) : undefined,
      campusId: campusId ? String(campusId) : undefined,
      county: county ? String(county) : undefined,
      area: area ? String(area) : undefined,
      city: city ? String(city) : undefined,
      propertyType: resolvedType ? (String(resolvedType) as any) : undefined,
      minPrice: parseBoundedIntParam(minPrice, 0, 10_000_000),
      maxPrice: parseBoundedIntParam(maxPrice, 0, 10_000_000),
      maxDistanceMeters: parseBoundedIntParam(maxDistanceMeters, 0, 500_000),
      amenities: rawAmenities,
      verifiedOnly: verifiedOnly === 'true',
      availableOnly: availableOnly === 'true',
      searchQuery: searchQuery ? String(searchQuery).slice(0, 120) : undefined,
      sortBy: sortBy ? (String(sortBy) as any) : undefined
    });

    const parsedLimit = parseBoundedIntParam(limit, 1, 100);
    const parsedOffset = parseBoundedIntParam(offset, 0, 10_000) ?? 0;
    const properties =
      parsedLimit !== undefined
        ? allMatched.slice(parsedOffset, parsedOffset + parsedLimit)
        : allMatched;

    res.json({
      success: true,
      count: properties.length,
      total: allMatched.length,
      data: properties
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to fetch accommodations' });
  }
}

async function getSavedHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const properties = await campusStayRepo.getSavedProperties(req.user!.id);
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
    if (
      !property.isVerified &&
      req.user?.role !== 'admin' &&
      req.user?.id !== property.landlordId
    ) {
      return res.status(404).json({ success: false, error: 'Property not found' });
    }
    res.json({ success: true, data: property });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load property details' });
  }
}

async function savePropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const isSaved = await campusStayRepo.toggleSaveProperty(req.user!.id, req.params.id);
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
    await campusStayRepo.unsaveProperty(req.user!.id, req.params.id);
    res.json({ success: true, isSaved: false, message: 'Property removed from saved' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to remove saved property' });
  }
}

async function inquirePropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    await ensureSeeded();
    const { message, moveInDate, studentName, studentEmail, studentPhone } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Inquiry message is required' });
    }

    let student = req.user;
    if (!student) {
      const cleanName = String(studentName || '').trim();
      const cleanEmail = String(studentEmail || '').trim();
      if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          error: 'Full name and a valid email address are required.'
        });
      }
      student = buildGuestStudent(cleanName, cleanEmail, studentPhone ? String(studentPhone).trim() : undefined);
    }

    const booking = await campusStayRepo.createInquiry(student, req.params.id, {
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
}

async function addReviewHandler(req: AuthenticatedRequest, res: Response) {
  try {
    await ensureSeeded();
    const { rating, comment, reviewerName, cleanliness, security, landlord } = req.body || {};

    if (!rating || !comment || !String(comment).trim()) {
      return res.status(400).json({ success: false, error: 'Rating and review comment are required' });
    }

    const student =
      req.user ||
      buildGuestStudent(
        reviewerName ? String(reviewerName).trim() : 'Student Resident',
        'resident-review@campusstay.co.ke'
      );

    const review = await campusStayRepo.addReview(student, req.params.id, {
      rating: Number(rating),
      comment: String(comment).trim(),
      reviewerName: reviewerName ? String(reviewerName).trim() : undefined,
      cleanliness: cleanliness ? Number(cleanliness) : undefined,
      security: security ? Number(security) : undefined,
      landlord: landlord ? Number(landlord) : undefined
    });

    res.status(201).json({ success: true, data: review, message: 'Review submitted successfully' });
  } catch (err: any) {
    const status = err.message === 'Property not found' ? 404 : 500;
    res.status(status).json({ success: false, error: err.message || 'Failed to publish review' });
  }
}

async function reportPropertyHandler(req: AuthenticatedRequest, res: Response) {
  try {
    await ensureSeeded();
    const reporter = req.user || buildGuestStudent('CampusStay Visitor', 'anonymous-report@campusstay.co.ke');
    const { reason, description } = req.body || {};

    if (!reason || !description) {
      return res.status(400).json({ success: false, error: 'Reason and detailed description are required' });
    }

    const report = await campusStayRepo.createReport(reporter, {
      targetType: 'property',
      targetId: req.params.id,
      reason: String(reason),
      description: String(description).slice(0, 2000)
    });

    void notifyDeskInBackground({
      id: report.id,
      name: report.reporterName,
      email: reporter.email,
      phone: reporter.phoneNumber,
      topic: `Listing Report (${reason}) — ${report.targetTitle}`,
      message: String(description)
    });

    res.status(201).json({ success: true, data: report, message: 'Report submitted for administrative moderation' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to submit report' });
  }
}

propertiesRouter.get('/', optionalAuth, listPropertiesHandler);
propertiesRouter.get('/properties', optionalAuth, listPropertiesHandler);

propertiesRouter.get('/saved', requireAuth, getSavedHandler);
propertiesRouter.get('/saved/list', requireAuth, getSavedHandler);

propertiesRouter.get('/properties/:id', optionalAuth, getPropertyHandler);
propertiesRouter.post('/properties/:id/inquire', publicWriteLimiter, optionalAuth, inquirePropertyHandler);
propertiesRouter.post('/properties/:id/save', requireAuth, savePropertyHandler);
propertiesRouter.delete('/properties/:id/save', requireAuth, unsavePropertyHandler);
propertiesRouter.post('/properties/:id/reviews', publicWriteLimiter, requireAuth, addReviewHandler);
propertiesRouter.post('/properties/:id/report', publicWriteLimiter, optionalAuth, reportPropertyHandler);

propertiesRouter.get('/:id', optionalAuth, getPropertyHandler);
propertiesRouter.post('/:id/inquire', publicWriteLimiter, optionalAuth, inquirePropertyHandler);
propertiesRouter.post('/:id/save', requireAuth, savePropertyHandler);
propertiesRouter.delete('/:id/save', requireAuth, unsavePropertyHandler);
propertiesRouter.post('/:id/reviews', publicWriteLimiter, requireAuth, addReviewHandler);
propertiesRouter.post('/:id/report', publicWriteLimiter, optionalAuth, reportPropertyHandler);

