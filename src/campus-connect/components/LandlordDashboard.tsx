import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  CheckCircle2,
  Trash2,
  Upload,
  ShieldAlert,
  UserCheck,
  Clock,
  Lock,
  AlertCircle,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';
import type { Property, University, AccommodationBooking } from '../types.ts';
import { isSafeHttpOrAssetUrl } from '../utils/assetUrl.ts';

interface LandlordDashboardProps {
  universities: University[];
  onPropertyCreated: () => void;
}

const SHOWCASE_PHOTOS = [
  { url: '/images/uni_strathmore_madaraka_1793557834954.jpg', label: 'Strathmore Campus' },
  { url: '/images/uni_uon_main_campus_1793557835336.jpg', label: 'UoN Nairobi Campus' },
  { url: '/images/uni_jkuat_juja_campus_1793557835336.jpg', label: 'JKUAT Juja Campus' },
  { url: '/images/uni_kenyatta_university_1793557964888.jpg', label: 'Kenyatta Univ Campus' },
  { url: '/images/uni_tum_mombasa_campus_1795793647665.jpg', label: 'TUM Mombasa Campus' },
  { url: '/images/uni_maseno_kisumu_campus_1795793648158.jpg', label: 'Maseno Kisumu Campus' },
  { url: '/images/uni_mmust_kakamega_campus_1795793648463.jpg', label: 'MMUST Kakamega' },
  { url: '/images/uni_dekut_nyeri_campus_1795793649543.jpg', label: 'DeKUT Nyeri Campus' }
];

export const LandlordDashboard: React.FC<LandlordDashboardProps> = ({
  universities,
  onPropertyCreated
}) => {
  const { currentUser, setCurrentUser } = useAuth();

  const [properties, setProperties] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<AccommodationBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);
  const [respondingInquiry, setRespondingInquiry] = useState<AccommodationBooking | null>(null);
  const [responseText, setResponseText] = useState('');

  // Form states for creating property
  const [newTitle, setNewTitle] = useState('');
  const [newPropertyType, setNewPropertyType] = useState<Property['propertyType']>('studio');
  const [newUniversityId, setNewUniversityId] = useState(universities[0]?.id || '');
  const [newCampusId, setNewCampusId] = useState(universities[0]?.campuses[0]?.id || '');
  const [newPrice, setNewPrice] = useState(12000);
  const [newDeposit, setNewDeposit] = useState(12000);
  const [newDistanceMeters, setNewDistanceMeters] = useState(350);
  const [newAddress, setNewAddress] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(SHOWCASE_PHOTOS[0].url);
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form states for KYC & uploads
  const [kycDocUrl, setKycDocUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadedPhotoName, setUploadedPhotoName] = useState('');
  const [uploadingKyc, setUploadingKyc] = useState(false);
  const [uploadedKycName, setUploadedKycName] = useState('');

  useEffect(() => {
    if (!newUniversityId && universities.length > 0) {
      setNewUniversityId(universities[0].id);
      setNewCampusId(universities[0].campuses[0]?.id || '');
    }
  }, [universities, newUniversityId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showCreateModal) setShowCreateModal(false);
      else if (respondingInquiry) setRespondingInquiry(null);
      else if (showKycModal) setShowKycModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal, respondingInquiry, showKycModal]);

  const loadDashboardData = async () => {
    if (!currentUser || (currentUser.role !== 'landlord' && currentUser.role !== 'admin')) return;
    setLoading(true);
    setActionError('');
    try {
      const [props, inqs] = await Promise.all([
        campusStayApi.getLandlordProperties(currentUser.id),
        campusStayApi.getLandlordInquiries(currentUser.id)
      ]);
      setProperties(props);
      setInquiries(inqs);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to load landlord records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboardData();
  }, [currentUser?.id]);

  if (!currentUser || (currentUser.role !== 'landlord' && currentUser.role !== 'admin')) {
    return null;
  }

  const handleConfirmVacancy = async (propertyId: string, currentAvailable: boolean) => {
    setActionError('');
    try {
      await campusStayApi.confirmVacancy(propertyId, currentUser.id, !currentAvailable);
      await loadDashboardData();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update room availability.');
    }
  };

  const handleDeleteProperty = async (propertyId: string) => {
    if (confirmDeleteId !== propertyId) {
      setConfirmDeleteId(propertyId);
      return;
    }
    setActionError('');
    try {
      await campusStayApi.deleteProperty(propertyId, currentUser.id);
      setConfirmDeleteId(null);
      await loadDashboardData();
      onPropertyCreated();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete listing.');
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setActionError('');
    try {
      const selectedUni = universities.find((u) => u.id === newUniversityId) || universities[0];
      const selectedCampus =
        selectedUni?.campuses.find((c) => c.id === newCampusId) || selectedUni?.campuses[0];
      const campusPhoto = selectedUni?.imageUrl || selectedPhoto;
      const trimmedCustomPhoto = customPhotoUrl.trim();
      if (trimmedCustomPhoto && !isSafeHttpOrAssetUrl(trimmedCustomPhoto)) {
        setActionError('Custom photo URL must start with https://, http://, or /images/.');
        setIsSubmitting(false);
        return;
      }
      const chosenPhotoUrl = trimmedCustomPhoto || selectedPhoto || campusPhoto;

      const payload = {
        landlordId: currentUser.id,
        title: newTitle,
        description: newDescription,
        propertyType: newPropertyType,
        universityId: newUniversityId,
        campusId: newCampusId,
        pricePerMonth: Number(newPrice),
        deposit: Number(newDeposit),
        distanceMeters: Number(newDistanceMeters),
        walkingMinutes: Math.round(Number(newDistanceMeters) / 75),
        address: newAddress,
        neighborhood: newAddress.split(',')[1]?.trim() || 'University Environs',
        city: selectedUni?.city || 'Nairobi',
        county: selectedUni?.county || 'Nairobi',
        latitude: (selectedCampus?.latitude ?? -1.3000) + 0.002,
        longitude: (selectedCampus?.longitude ?? 36.8000) + 0.002,
        amenities: ['wifi', 'water_backup', 'security_guard', 'cctv', 'study_desk'],
        rules: ['quiet_hours_10pm', 'visitors_allowed_until_9pm'],
        images: [
          {
            url: chosenPhotoUrl,
            caption: `${selectedUni?.shortName || 'University'} Campus Environs`,
            isPrimary: true
          }
        ]
      };

      await campusStayApi.createProperty(payload);
      setShowCreateModal(false);
      setNewTitle('');
      setNewAddress('');
      setNewDescription('');
      setCustomPhotoUrl('');
      await loadDashboardData();
      onPropertyCreated();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to submit property listing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = () => reject(new Error('Could not read the selected file.'));
      reader.readAsDataURL(file);
    });

  const handlePropertyPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setActionError('Please choose a JPG, PNG, or WebP property photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setActionError('Property photo must be 5 MB or smaller.');
      return;
    }
    setUploadingPhoto(true);
    setActionError('');
    try {
      const contentBase64 = await readFileAsBase64(file);
      const uploaded = await campusStayApi.uploadPropertyImage({
        contentBase64,
        mimeType: file.type,
        originalName: file.name
      });
      setCustomPhotoUrl(uploaded.url);
      setUploadedPhotoName(file.name);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to upload property photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleKycDocumentFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      setActionError('KYC document must be a PDF, JPG, PNG, or WebP file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setActionError('KYC document must be 5 MB or smaller.');
      return;
    }
    setUploadingKyc(true);
    setActionError('');
    try {
      const contentBase64 = await readFileAsBase64(file);
      const uploaded = await campusStayApi.uploadKycDocument({
        contentBase64,
        mimeType: file.type,
        originalName: file.name
      });
      setKycDocUrl(uploaded.url);
      setUploadedKycName(file.name);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to upload KYC document.');
    } finally {
      setUploadingKyc(false);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycDocUrl.trim()) {
      setActionError('Upload a KYC document file or provide a valid https:// document link.');
      return;
    }
    setActionError('');
    try {
      const updatedUser = await campusStayApi.submitKyc(currentUser.id, kycDocUrl.trim());
      setCurrentUser(updatedUser);
      setKycDocUrl('');
      setUploadedKycName('');
      setShowKycModal(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to submit verification documents.');
    }
  };

  const handleRespondInquiry = async (status: 'accepted' | 'rejected') => {
    if (!respondingInquiry) return;
    setActionError('');
    try {
      await campusStayApi.respondToInquiry(respondingInquiry.id, currentUser.id, status, responseText);
      setRespondingInquiry(null);
      setResponseText('');
      await loadDashboardData();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update inquiry response.');
    }
  };

  const activeVacancies = properties.filter((p) => p.isAvailable).length;
  const pendingInquiries = inquiries.filter((i) => i.status === 'inquiry' || i.status === 'pending').length;

  return (
    <div className="animate-ops-enter max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-14 space-y-8 text-[#F4EFE6]">
      {/* Operational Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#F4EFE6]/12 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
            CampusStay · Landlord Operations Hub
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4EFE6] tracking-tight">
            {currentUser.fullName}
          </h1>
          <p className="text-xs text-[#B8B1A5]">
            Manage student properties, confirm real-time room vacancies, and respond to direct student inquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {currentUser.kycStatus === 'verified' ? (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#242722] border border-[#4ADE80]/35 text-[#4ADE80] text-xs font-semibold whitespace-nowrap">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Verified Landlord</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowKycModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#242722] hover:bg-[#2E322B] border border-[#F4EFE6]/15 text-[#F4EFE6] text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#C9894B]" />
              <span>{currentUser.kycStatus === 'pending' ? 'KYC Under Review' : 'Upload Verification ID'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] hover:text-[#1A1C18] text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>List New Property</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
          <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Listed Properties</p>
          <p className="text-2xl font-bold font-mono text-[#F4EFE6] mt-1.5 tabular-nums">
            {properties.length}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
          <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Vacant Rooms</p>
          <p className="text-2xl font-bold font-mono text-[#4ADE80] mt-1.5 tabular-nums">
            {activeVacancies}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
          <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Pending Inquiries</p>
          <p className="text-2xl font-bold font-mono text-[#C9894B] mt-1.5 tabular-nums">
            {pendingInquiries}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
          <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Trust Standing</p>
          <p className="text-sm font-semibold text-[#F4EFE6] mt-2.5 flex items-center gap-1.5 capitalize">
            {currentUser.isVerified ? (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-[#C9894B] shrink-0" />
            )}
            <span>{currentUser.kycStatus}</span>
          </p>
        </div>
      </div>

      {/* Section 1: Property Inventory */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#F4EFE6]">
            Managed Accommodations
          </h2>
          <p className="text-xs text-[#B8B1A5] mt-0.5">
            Students prioritize listings confirmed vacant within the last 30 days.
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-28 rounded-xl bg-[#242722] border border-[#F4EFE6]/12"
              />
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="p-10 text-center bg-[#242722] rounded-xl border border-dashed border-[#F4EFE6]/20 space-y-2">
            <Building2 className="w-9 h-9 text-[#B8B1A5] mx-auto" />
            <p className="text-sm font-bold text-[#F4EFE6]">No properties registered yet</p>
            <p className="text-xs text-[#B8B1A5]">
              Add your hostel or student apartment to start receiving verified student inquiries.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="mt-3 px-4 py-2 bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer"
            >
              Post First Listing
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {properties.map((prop) => (
              <div
                key={prop.id}
                className="bg-[#242722] rounded-xl p-4 sm:p-5 border border-[#F4EFE6]/12 hover:border-[#C9894B]/45 transition-colors duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-24 h-20 rounded-lg overflow-hidden bg-[#1A1C18] border border-[#F4EFE6]/12 shrink-0">
                    <img
                      src={prop.images[0]?.url || SHOWCASE_PHOTOS[0].url}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#B8B1A5] mb-1">
                      <span className="uppercase font-semibold text-[#F4EFE6]">{prop.propertyType.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prop.neighborhood}, {prop.city}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C9894B] font-semibold">{prop.nearestUniversityName}</span>
                    </div>

                    <h3 className="font-bold text-base text-[#F4EFE6] truncate">
                      {prop.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2.5 mt-1 text-xs">
                      <span className="font-mono font-bold text-[#F4EFE6] tabular-nums">
                        KES {prop.pricePerMonth.toLocaleString()} / mo
                      </span>
                      <span className="text-[#B8B1A5]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#B8B1A5] tabular-nums">
                        Deposit: KES {prop.deposit.toLocaleString()}
                      </span>
                      <span className="text-[#B8B1A5]" aria-hidden="true">·</span>
                      <span
                        className={`font-mono font-semibold text-[11px] ${
                          prop.isVerified ? 'text-[#4ADE80]' : 'text-amber-300'
                        }`}
                      >
                        {prop.isVerified ? 'Verified & Live' : 'Pending Admin Review'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Operational Controls */}
                <div className="flex flex-wrap items-center gap-2.5 pt-3 md:pt-0 border-t md:border-t-0 border-[#F4EFE6]/12 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleConfirmVacancy(prop.id, prop.isAvailable)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                      prop.isAvailable
                        ? 'bg-[#1A1C18] text-[#4ADE80] border-[#4ADE80]/35 hover:bg-[#2E322B]'
                        : 'bg-[#C9894B]/15 text-[#C9894B] border-[#C9894B]/40 hover:bg-[#C9894B]/25'
                    }`}
                    title="Toggle vacancy and refresh availability timestamp"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{prop.isAvailable ? 'Mark as Occupied' : 'Confirm Room Vacant'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteProperty(prop.id)}
                    className={`p-2 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      confirmDeleteId === prop.id
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/40 text-xs px-3 font-semibold'
                        : 'text-[#B8B1A5] hover:text-rose-300 hover:bg-[#2E322B] border border-transparent'
                    }`}
                    title={confirmDeleteId === prop.id ? 'Click again to confirm delete' : 'Delete listing'}
                  >
                    {confirmDeleteId === prop.id ? 'Confirm Delete' : <Trash2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Student Inquiries Inbox */}
      <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
        <div>
          <h2 className="text-lg font-bold text-[#F4EFE6] tabular-nums">
            Student Inquiries & Viewing Requests ({inquiries.length})
          </h2>
          <p className="text-xs text-[#B8B1A5] mt-0.5">
            Direct viewing and vacancy inquiries submitted by verified students.
          </p>
        </div>

        {inquiries.length === 0 ? (
          <p className="text-xs text-[#B8B1A5] italic">No student inquiries received yet.</p>
        ) : (
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-4 sm:p-5 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#F4EFE6] text-sm">{inq.studentName}</span>
                    <span className="text-[#B8B1A5] font-mono">
                      {inq.studentPhone || 'No phone'} · {inq.studentEmail}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-mono font-semibold uppercase tracking-wider ${
                      inq.status === 'accepted'
                        ? 'text-[#4ADE80]'
                        : inq.status === 'rejected'
                        ? 'text-rose-300'
                        : 'text-[#C9894B]'
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>

                <div className="p-3.5 rounded-lg bg-[#1A1C18] border border-[#F4EFE6]/10 text-xs text-[#F4EFE6] space-y-1">
                  <p className="font-semibold text-[#F4EFE6]">
                    Regarding: {inq.propertyTitle}
                  </p>
                  <p className="text-[#B8B1A5]">"{inq.message}"</p>
                  {inq.moveInDate && (
                    <p className="text-[11px] font-mono text-[#B8B1A5] tabular-nums">
                      Proposed Move-In: {inq.moveInDate}
                    </p>
                  )}
                </div>

                {(inq.status === 'pending' || inq.status === 'inquiry') && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setRespondingInquiry(inq)}
                      className="px-4 py-2 bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer"
                    >
                      Respond to Student
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Create Property (fast <200ms ops transition) */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0F0C]/75 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-property-title"
        >
          <div className="animate-ops-enter w-full max-w-2xl bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/15 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-[#F4EFE6]">
            <div className="flex justify-between items-center border-b border-[#F4EFE6]/12 pb-3">
              <h3
                id="create-property-title"
                className="font-bold text-lg text-[#F4EFE6]"
              >
                Post New Student Accommodation
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors duration-150 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProperty} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-[#F4EFE6]">Property Listing Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Madaraka Executive Studio Apartments"
                  className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">Property Type</label>
                  <select
                    value={newPropertyType}
                    onChange={(e) => setNewPropertyType(e.target.value as Property['propertyType'])}
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  >
                    <option value="studio">Studio</option>
                    <option value="bedsitter">Bedsitter</option>
                    <option value="apartment">1-Bedroom Apartment</option>
                    <option value="shared_room">Shared Hostel Room</option>
                    <option value="hostel">Hostel Wing</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">Nearest University</label>
                  <select
                    value={newUniversityId}
                    onChange={(e) => {
                      setNewUniversityId(e.target.value);
                      const uni = universities.find((u) => u.id === e.target.value);
                      if (uni && uni.campuses[0]) setNewCampusId(uni.campuses[0].id);
                      if (uni?.imageUrl) setSelectedPhoto(uni.imageUrl);
                    }}
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  >
                    {universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.county} County)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">Monthly Rent (KES)</label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] font-mono tabular-nums focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">Security Deposit (KES)</label>
                  <input
                    type="number"
                    value={newDeposit}
                    onChange={(e) => setNewDeposit(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] font-mono tabular-nums focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">Distance to Gate (Meters)</label>
                  <input
                    type="number"
                    value={newDistanceMeters}
                    onChange={(e) => setNewDistanceMeters(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] font-mono tabular-nums focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#F4EFE6]">Address & Estate</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="e.g. Ole Sangale Road, Madaraka Estate"
                  className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-[#F4EFE6]">Description & House Rules</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe security, water availability, WiFi speed, study rules..."
                  className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  required
                />
              </div>

              {/* Photo Selector */}
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-[#1A1C18] border border-dashed border-[#F4EFE6]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#F4EFE6]">Upload Property Photo from Device</p>
                    <p className="text-[11px] text-[#B8B1A5] truncate">
                      {uploadedPhotoName
                        ? `Uploaded: ${uploadedPhotoName}`
                        : 'JPG, PNG, or WebP · Max 5 MB'}
                    </p>
                  </div>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] font-bold text-xs cursor-pointer shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Choose Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePropertyPhotoFile}
                      disabled={uploadingPhoto}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-[#F4EFE6]">
                    Or paste a Photo URL (optional)
                  </label>
                  <input
                    type="text"
                    value={customPhotoUrl}
                    onChange={(e) => {
                      setCustomPhotoUrl(e.target.value);
                      if (!e.target.value) setUploadedPhotoName('');
                    }}
                    placeholder="https://... (leave empty to use selected showcase photo)"
                    className="w-full p-2.5 bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5 text-[#F4EFE6]">Select Showcase Image</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SHOWCASE_PHOTOS.map((photo) => (
                      <button
                        type="button"
                        key={photo.url}
                        onClick={() => setSelectedPhoto(photo.url)}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer transition-colors duration-150 text-left ${
                          selectedPhoto === photo.url && !customPhotoUrl.trim()
                            ? 'border-[#C9894B]'
                            : 'border-[#F4EFE6]/15 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0 inset-x-0 px-1.5 py-1 bg-[#1A1C18]/90 text-[#F4EFE6] text-[10px] truncate text-center">
                          {photo.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#B8B1A5] bg-[#1A1C18] border border-[#F4EFE6]/10 rounded-lg p-2.5">
                New property submissions enter moderation review and become visible to students once verified by CampusStay administrators.
              </p>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#F4EFE6]/12">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 font-medium text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] rounded-lg transition-colors duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 font-bold bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] rounded-lg transition-colors duration-150 cursor-pointer"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit for Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Inquiry Response */}
      {respondingInquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0F0C]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="respond-inquiry-title"
        >
          <div className="animate-ops-enter w-full max-w-md bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/15 shadow-2xl space-y-4 text-[#F4EFE6]">
            <div className="flex justify-between items-center">
              <h3
                id="respond-inquiry-title"
                className="font-bold text-base text-[#F4EFE6]"
              >
                Respond to {respondingInquiry.studentName}
              </h3>
              <button
                type="button"
                onClick={() => setRespondingInquiry(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors duration-150 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#B8B1A5]">
              Student inquired about: {respondingInquiry.propertyTitle}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">Message to Student</label>
              <textarea
                rows={3}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Confirm viewing date, time, and instructions to meet caretaker..."
                className="w-full p-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/15 text-[#F4EFE6] placeholder-[#B8B1A5]/50 rounded-lg focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => handleRespondInquiry('rejected')}
                className="px-3.5 py-2 text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors duration-150 cursor-pointer"
              >
                Decline Inquiry
              </button>
              <button
                type="button"
                onClick={() => handleRespondInquiry('accepted')}
                className="px-4 py-2 text-xs font-bold bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] rounded-lg transition-colors duration-150 cursor-pointer"
              >
                Accept & Confirm Viewing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: KYC Document Upload */}
      {showKycModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0F0C]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kyc-modal-title"
        >
          <div className="animate-ops-enter w-full max-w-md bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/15 shadow-2xl space-y-4 text-[#F4EFE6]">
            <div className="flex justify-between items-center">
              <h3
                id="kyc-modal-title"
                className="font-bold text-base text-[#F4EFE6] flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-[#C9894B]" />
                <span>Landlord KYC & Ownership Verification</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowKycModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors duration-150 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#B8B1A5] leading-relaxed">
              To earn <strong className="text-[#F4EFE6]">Verified Landlord</strong> status and protect students from rental scams, attach your proof of property ownership (Title Deed or Authorized Tenancy Management Agreement) and National ID.
            </p>

            <form onSubmit={handleSubmitKyc} className="space-y-3">
              <div className="p-3 rounded-lg bg-[#1A1C18] border border-dashed border-[#F4EFE6]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4EFE6]">Upload Title Deed or ID</p>
                  <p className="text-[11px] text-[#B8B1A5] truncate">
                    {uploadedKycName
                      ? `Attached: ${uploadedKycName}`
                      : 'PDF, JPG, PNG, or WebP · Max 5 MB'}
                  </p>
                </div>
                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] font-bold text-xs cursor-pointer shrink-0 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingKyc ? 'Uploading...' : 'Choose File'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={handleKycDocumentFile}
                    disabled={uploadingKyc}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                  Or Document Storage URL
                </label>
                <input
                  type="text"
                  value={kycDocUrl}
                  onChange={(e) => {
                    setKycDocUrl(e.target.value);
                    if (!e.target.value) setUploadedKycName('');
                  }}
                  placeholder="https://... (auto-filled when you upload a file above)"
                  className="w-full p-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/15 text-[#F4EFE6] placeholder-[#B8B1A5]/50 rounded-lg focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
                  required
                />
              </div>

              <div className="p-3 rounded-lg bg-[#1A1C18] border border-[#F4EFE6]/12 text-[11px] text-[#B8B1A5] flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-[#4ADE80] shrink-0 mt-0.5" />
                <span>
                  Protected under the Kenya Data Protection Act 2019. Documents are strictly reviewed by compliance officers and never made public.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowKycModal(false)}
                  className="px-3.5 py-2 text-xs text-[#B8B1A5] hover:text-[#F4EFE6] rounded-lg transition-colors duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer"
                >
                  Submit for Compliance Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
