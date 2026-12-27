import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  ShieldCheck,
  Star,
  CheckCircle2,
  Phone,
  Mail,
  AlertTriangle,
  AlertCircle,
  Send,
  Heart,
  ExternalLink,
  Clock,
  UserCheck,
  MessageCircle
} from 'lucide-react';
import type { Property, PropertyReview } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';
import { normalizeAssetUrl } from '../utils/assetUrl.ts';
import { getDefaultMoveInDate } from '../utils/dateUtils.ts';

interface PropertyDetailModalProps {
  property: Property | null;
  isOpen: boolean;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onInquirySubmitted: () => void;
  onRequireSignIn?: () => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  isOpen,
  onClose,
  isSaved,
  onToggleSave,
  onInquirySubmitted,
  onRequireSignIn
}) => {
  const { currentUser } = useAuth();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showMapInHero, setShowMapInHero] = useState(false);

  const [studentName, setStudentName] = useState(currentUser?.fullName || '');
  const [studentEmail, setStudentEmail] = useState(currentUser?.email || '');
  const [studentPhone, setStudentPhone] = useState(currentUser?.phoneNumber || '');
  const [inquiryMessage, setInquiryMessage] = useState(
    'Hello, I am interested in this student residence and would like to schedule an in-person viewing.'
  );
  const [moveInDate, setMoveInDate] = useState(() => getDefaultMoveInDate(7));
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewerName, setReviewerName] = useState(currentUser?.fullName || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [localReviews, setLocalReviews] = useState<PropertyReview[]>(property?.reviews || []);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('inaccurate_pricing');
  const [reportDescription, setReportDescription] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    if (currentUser) {
      setStudentName((prev) => prev || currentUser.fullName);
      setStudentEmail((prev) => prev || currentUser.email);
      setStudentPhone((prev) => prev || currentUser.phoneNumber || '');
      setReviewerName((prev) => prev || currentUser.fullName);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    if (property) {
      setActiveImageIndex(0);
      setShowMapInHero(false);
      setLocalReviews(property.reviews || []);
      setInquirySuccess(false);
      setInquiryError('');
      setReviewError('');
      setReportError('');
      setReportSubmitted(false);
      setShowReviewForm(false);
      setShowReportModal(false);
    }
  }, [property?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showReportModal) setShowReportModal(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, showReportModal, onClose]);

  if (!isOpen || !property) return null;

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentEmail.trim()) {
      setInquiryError('Please enter your full name and email address so the landlord can reply.');
      return;
    }
    setIsSubmittingInquiry(true);
    setInquiryError('');
    try {
      await campusStayApi.submitInquiry({
        studentId: currentUser?.id || 'guest-visitor',
        propertyId: property.id,
        message: inquiryMessage,
        moveInDate,
        studentName: studentName.trim(),
        studentEmail: studentEmail.trim(),
        studentPhone: studentPhone.trim() || undefined
      });
      setInquirySuccess(true);
      onInquirySubmitted();
    } catch (err: any) {
      setInquiryError(err?.message || 'Failed to submit inquiry. Please try again.');
    } finally {
      setIsSubmittingInquiry(false);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim() || !reviewerName.trim()) return;
    setIsSubmittingReview(true);
    setReviewError('');
    try {
      const newReview = await campusStayApi.addReview(property.id, {
        studentId: currentUser?.id || 'guest-visitor',
        rating: reviewRating,
        comment: reviewComment.trim(),
        reviewerName: reviewerName.trim()
      });
      setLocalReviews([newReview, ...localReviews]);
      setReviewComment('');
      setShowReviewForm(false);
    } catch (err: any) {
      setReviewError(err?.message || 'Failed to submit review. Please try again.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleReportListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError('');
    try {
      await campusStayApi.submitReport({
        reporterId: currentUser?.id || 'guest-visitor',
        propertyId: property.id,
        reason: reportReason as any,
        description: reportDescription
      });
      setReportSubmitted(true);
    } catch (err: any) {
      setReportError(err?.message || 'Failed to submit report. Please try again.');
    }
  };

  const currentImg =
    normalizeAssetUrl(property.images[activeImageIndex]?.url) ||
    normalizeAssetUrl(property.images[0]?.url) ||
    '/images/property_modern_studio_apartment_1793554949043.jpg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-[#0E100D]/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-detail-title"
    >
      <div className="animate-ops-enter relative w-full max-w-5xl bg-[#1E211C] text-[#F4EFE6] rounded-2xl shadow-2xl border border-[#F4EFE6]/18 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-[#F4EFE6]/12 flex items-center justify-between gap-4 shrink-0 bg-[#1A1C18]">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#B8B1A5]">
            <span className="font-semibold text-[#F4EFE6] uppercase tracking-wider">
              {property.propertyType.replace('_', ' ')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {property.neighborhood}, {property.city}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#C9894B] font-semibold">{property.nearestUniversityName}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(property.id)}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#C9894B] bg-[#C9894B] text-[#1A1C18]'
                  : 'border-[#F4EFE6]/18 text-[#B8B1A5] hover:bg-[#242722] hover:text-[#F4EFE6]'
              }`}
              title={isSaved ? 'Remove from saved' : 'Save to favourites'}
              aria-label={isSaved ? 'Remove from saved' : 'Save to favourites'}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close residence details"
              className="p-2 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#242722] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="inline-flex items-center p-1 rounded-full bg-[#1A1C18] border border-[#F4EFE6]/15">
                  <button
                    type="button"
                    onClick={() => setShowMapInHero(false)}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      !showMapInHero
                        ? 'bg-[#F4EFE6] text-[#1A1C18]'
                        : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                    }`}
                  >
                    Photos ({property.images.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMapInHero(true)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      showMapInHero
                        ? 'bg-[#C9894B] text-[#1A1C18]'
                        : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Interactive Map</span>
                  </button>
                </div>

                <span className="text-[11px] font-mono text-[#B8B1A5] tabular-nums">
                  {property.distanceToCampusMeters}m to gate
                </span>
              </div>

              <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#1A1C18] border border-[#F4EFE6]/15">
                {showMapInHero ? (
                  <iframe
                    title={`Interactive map for ${property.title}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://maps.google.com/maps?q=${property.latitude},${property.longitude}&hl=en&z=16&output=embed`}
                    className="w-full h-full bg-[#1A1C18]"
                  />
                ) : (
                  <img
                    src={currentImg}
                    alt={property.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {!showMapInHero && property.images.length > 1 && (
                <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                  {property.images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-20 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        activeImageIndex === idx
                          ? 'border-[#C9894B]'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={normalizeAssetUrl(img.url) || '/images/property_modern_studio_apartment_1793554949043.jpg'}
                        alt={img.caption || `View ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {property.isVerified && (
                <p className="text-xs font-mono font-semibold text-[#4ADE80] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verified Student Residence</span>
                </p>
              )}
              <h1
                id="property-detail-title"
                className="text-2xl sm:text-3xl font-semibold text-[#F4EFE6] font-display"
              >
                {property.title}
              </h1>

              <div className="flex flex-wrap items-center gap-y-2 gap-x-3 text-xs text-[#B8B1A5]">
                <div className="flex items-center gap-1 text-[#F4EFE6]">
                  <MapPin className="w-4 h-4 text-[#C9894B]" />
                  <span>{property.address}</span>
                </div>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#F4EFE6]">
                  {property.distanceToCampusMeters}m to {property.nearestCampusName}
                </span>
                <span aria-hidden="true">·</span>
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#B8B1A5]" />
                  <span>{property.walkingMinutes} min walk</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/14 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <div>
                  <p className="font-semibold text-[#F4EFE6]">
                    Vacancy Status: {property.isAvailable ? 'Vacant & Available' : 'Waitlist Only'}
                  </p>
                  <p className="text-[#B8B1A5] text-[11px]">
                    Confirmed by landlord on{' '}
                    {new Date(property.lastConfirmedAt).toLocaleDateString('en-KE', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${property.latitude},${property.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C9894B] hover:underline flex items-center gap-1 font-semibold shrink-0 cursor-pointer"
              >
                <span>Directions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div>
              <h3 className="text-xs font-mono font-semibold text-[#B8B1A5] uppercase tracking-wider mb-2">
                Property Overview
              </h3>
              <p className="text-sm text-[#F4EFE6]/90 leading-relaxed">
                {property.description}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-mono font-semibold text-[#B8B1A5] uppercase tracking-wider mb-2">
                Room & Capacity Specifications
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#242722] border border-[#F4EFE6]/14">
                  <p className="text-[11px] text-[#B8B1A5] uppercase font-mono">Bedrooms</p>
                  <p className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5 tabular-nums">
                    {property.bedrooms}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#242722] border border-[#F4EFE6]/14">
                  <p className="text-[11px] text-[#B8B1A5] uppercase font-mono">Bathrooms</p>
                  <p className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5 tabular-nums">
                    {property.bathrooms}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#242722] border border-[#F4EFE6]/14">
                  <p className="text-[11px] text-[#B8B1A5] uppercase font-mono">Max Occupants</p>
                  <p className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5 tabular-nums">
                    {property.maxOccupants}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-mono font-semibold text-[#B8B1A5] uppercase tracking-wider mb-2">
                Included Amenities
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {property.amenities.map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-lg border border-[#F4EFE6]/14 bg-[#242722] flex items-center gap-2 text-xs text-[#F4EFE6]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span className="font-medium truncate">{a.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-mono font-semibold text-[#B8B1A5] uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C9894B]" />
                  <span>Campus Proximity & Map</span>
                </h3>
                <span className="text-xs font-mono text-[#F4EFE6] tabular-nums">
                  {property.distanceToCampusMeters}m ({property.walkingMinutes} min walk to{' '}
                  {property.nearestCampusName})
                </span>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#F4EFE6]/14">
                <iframe
                  title={`Google Maps location of ${property.title}`}
                  width="100%"
                  height="220"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${property.latitude},${property.longitude}&hl=en&z=16&output=embed`}
                  className="w-full bg-[#1A1C18]"
                />
                <div className="p-3 bg-[#242722] border-t border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[#B8B1A5]">
                    <span className="font-semibold text-[#F4EFE6]">{property.address}</span>
                    <span> · {property.neighborhood}, {property.city}</span>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${property.latitude},${property.longitude}&travelmode=walking`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] font-semibold text-[11px] transition-colors cursor-pointer"
                  >
                    <span>Walking Directions</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F4EFE6]/12">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-[#F4EFE6]">Student Resident Reviews</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="flex items-center text-[#C9894B]">
                      <Star className="w-4 h-4 fill-current" />
                      <span className="font-mono font-bold text-sm ml-1 text-[#F4EFE6] tabular-nums">
                        {property.ratingAverage.toFixed(1)}
                      </span>
                    </div>
                    <span className="text-xs text-[#B8B1A5]">
                      · Based on {localReviews.length} {localReviews.length === 1 ? 'review' : 'reviews'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      if (onRequireSignIn) onRequireSignIn();
                      return;
                    }
                    setShowReviewForm(!showReviewForm);
                    setReviewError('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#242722] hover:bg-[#2E322B] border border-[#F4EFE6]/18 text-[#F4EFE6] transition-colors cursor-pointer"
                >
                  {!currentUser ? 'Sign in to Review' : showReviewForm ? 'Cancel' : 'Write Review'}
                </button>
              </div>

              {showReviewForm && currentUser && (
                <form
                  onSubmit={handleAddReview}
                  className="mb-6 p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/15 space-y-3"
                >
                  <div>
                    <label className="block text-xs text-[#B8B1A5] mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8B1A5] mb-1">
                      Overall Rating (1 to 5 Stars)
                    </label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1 focus:outline-none cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= reviewRating
                                ? 'text-[#C9894B] fill-current'
                                : 'text-[#F4EFE6]/25'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8B1A5] mb-1">
                      Your Stay Experience & Advice
                    </label>
                    <textarea
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Mention water reliability, landlord responsiveness, noise levels during study hours..."
                      className="w-full p-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                      required
                    />
                  </div>
                  {reviewError && (
                    <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{reviewError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="px-4 py-2 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    {isSubmittingReview ? 'Publishing...' : 'Submit Review'}
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {localReviews.length === 0 ? (
                  <p className="text-xs text-[#B8B1A5] italic">No reviews yet for this listing.</p>
                ) : (
                  localReviews.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl border border-[#F4EFE6]/14 bg-[#242722] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#F4EFE6]">{r.studentName}</span>
                          {r.verifiedStay && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#4ADE80] font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Verified Resident</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center text-[#C9894B]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span className="font-mono font-bold ml-1 text-[#F4EFE6] tabular-nums">
                            {r.rating}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-[#F4EFE6]/85 leading-relaxed">"{r.comment}"</p>
                      <p className="text-[10px] text-[#B8B1A5]">
                        {new Date(r.createdAt).toLocaleDateString('en-KE', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#F4EFE6]/12 flex justify-between items-center text-xs text-[#B8B1A5]">
              <span>Notice a discrepancy or suspected fraudulent listing?</span>
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="text-amber-400 hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Report Listing</span>
              </button>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="sticky top-4 bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/18 space-y-6">
              <div className="border-b border-[#F4EFE6]/12 pb-5">
                <p className="text-xs font-mono uppercase tracking-wider text-[#B8B1A5]">
                  Rental Pricing Terms
                </p>
                <div className="mt-2 flex items-baseline">
                  <span className="text-3xl font-extrabold font-mono text-[#F4EFE6] tabular-nums tracking-tight">
                    KES {property.pricePerMonth.toLocaleString()}
                  </span>
                  <span className="text-sm text-[#B8B1A5] ml-1.5">/ month</span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-[#B8B1A5]">
                  <div className="flex justify-between">
                    <span>Refundable Deposit:</span>
                    <span className="font-mono font-semibold text-[#F4EFE6] tabular-nums">
                      KES {property.deposit.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Broker Commission:</span>
                    <span className="font-semibold text-[#4ADE80] font-mono">
                      KES 0 (Direct Landlord)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Water & Garbage:</span>
                    <span>Included in Rent</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/14 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#F4EFE6]">{property.landlordName}</p>
                    <p className="text-[11px] text-[#B8B1A5]">Property Owner / Manager</p>
                  </div>
                  {property.landlordVerified && (
                    <span className="text-[11px] font-mono font-semibold text-[#4ADE80] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>KYC Verified</span>
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#F4EFE6]/12 space-y-1.5 text-xs text-[#B8B1A5]">
                  <a
                    href={`tel:${property.landlordPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 hover:text-[#C9894B] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C9894B]" />
                    <span className="font-mono text-[#F4EFE6]">{property.landlordPhone}</span>
                  </a>
                  <a
                    href={`mailto:${property.landlordEmail}?subject=${encodeURIComponent(`Viewing Request: ${property.title}`)}`}
                    className="flex items-center gap-2 hover:text-[#C9894B] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#C9894B]" />
                    <span className="truncate">{property.landlordEmail}</span>
                  </a>
                </div>
              </div>

              {inquirySuccess ? (
                <div className="p-4 rounded-xl bg-[#1A1C18] border border-[#4ADE80]/40 text-center space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-[#4ADE80] mx-auto" />
                  <h4 className="font-bold text-sm text-[#F4EFE6]">
                    Inquiry Sent Directly to Landlord
                  </h4>
                  <p className="text-xs text-[#B8B1A5] leading-relaxed">
                    {property.landlordName} and the CampusStay Verification Desk have been notified with your contact details.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://wa.me/${property.landlordPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hello ${property.landlordName}, I just submitted a viewing inquiry on CampusStay for ${property.title} (Move-in: ${moveInDate}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 border border-[#4ADE80]/30 text-[11px] font-bold text-[#F4EFE6] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>WhatsApp Landlord</span>
                    </a>
                    <a
                      href="https://wa.me/254706181466?text=Hello%20CampusStay%20Verification%20Desk%2C%20I%20just%20submitted%20a%20viewing%20request%20and%20need%20verification%20support."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#242722] hover:bg-[#2E322B] border border-[#F4EFE6]/15 text-[11px] font-semibold text-[#F4EFE6] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#C9894B]" />
                      <span>Desk +254706181466</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInquirySuccess(false)}
                    className="mt-1 text-xs text-[#C9894B] underline font-semibold cursor-pointer"
                  >
                    Send another note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendInquiry} className="space-y-3">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#F4EFE6]">
                    Request Accommodation / Viewing
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-[#B8B1A5] mb-1">Your Full Name</label>
                      <input
                        type="text"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#B8B1A5] mb-1">Phone / WhatsApp</label>
                      <input
                        type="tel"
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="+254 7XX XXX XXX"
                        className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-[#B8B1A5] mb-1">Email Address</label>
                      <input
                        type="email"
                        value={studentEmail}
                        onChange={(e) => setStudentEmail(e.target.value)}
                        placeholder="you@university.ac.ke"
                        className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#B8B1A5] mb-1">Move-In Date</label>
                      <input
                        type="date"
                        min={getDefaultMoveInDate(0)}
                        value={moveInDate}
                        onChange={(e) => setMoveInDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#B8B1A5] mb-1">
                      Message to Landlord
                    </label>
                    <textarea
                      rows={3}
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:border-[#C9894B] focus:outline-none"
                      required
                    />
                  </div>

                  {inquiryError && (
                    <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{inquiryError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingInquiry}
                    className="w-full py-3 px-4 bg-[#C9894B] text-[#1A1C18] hover:bg-[#DDA165] font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmittingInquiry ? 'Sending...' : 'Send Inquiry to Landlord'}</span>
                  </button>

                  <p className="text-[11px] text-[#B8B1A5] text-center leading-tight">
                    CampusStay Fraud Prevention: Never pay any booking fee or deposit before viewing the premises in person.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-[#0E100D]/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/20 shadow-2xl space-y-4 text-[#F4EFE6]">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base text-[#F4EFE6] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Report Suspicious Listing</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-[#B8B1A5] hover:text-[#F4EFE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="py-4 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#4ADE80] mx-auto" />
                <p className="text-sm font-bold text-[#F4EFE6]">
                  Report Submitted to Compliance Desk
                </p>
                <p className="text-xs text-[#B8B1A5]">
                  Thank you for protecting fellow students. Moderators review every CampusStay complaint within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowReportModal(false);
                    setReportSubmitted(false);
                  }}
                  className="mt-4 px-4 py-2 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportListing} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#F4EFE6] mb-1">
                    Reason for Complaint
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full p-2 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:outline-none focus:border-[#C9894B]"
                  >
                    <option value="inaccurate_pricing">
                      Inaccurate Pricing (Price higher than advertised)
                    </option>
                    <option value="already_occupied">
                      Unit is Already Occupied / Stale Vacancy
                    </option>
                    <option value="scam">Suspected Deposit Scam or Impersonator</option>
                    <option value="misleading_photos">
                      Photos Do Not Match Real Condition
                    </option>
                    <option value="safety_concern">Safety / Security Vulnerability</option>
                    <option value="other">Other Violation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#F4EFE6] mb-1">
                    Detailed Findings
                  </label>
                  <textarea
                    rows={4}
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Provide exact details of what occurred during viewing or conversation..."
                    className="w-full p-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/18 text-[#F4EFE6] rounded-lg focus:outline-none focus:border-[#C9894B]"
                    required
                  />
                </div>

                {reportError && (
                  <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{reportError}</span>
                  </div>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 text-xs font-medium text-[#B8B1A5] hover:text-[#F4EFE6] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] rounded-lg cursor-pointer"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
