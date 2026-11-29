export type UserRole = 'student' | 'landlord' | 'admin';

export type PropertyType = 
  | 'hostel' 
  | 'apartment' 
  | 'studio' 
  | 'shared_room' 
  | 'private_room' 
  | 'bedsitter';

export type BookingStatus = 
  | 'inquiry' 
  | 'pending' 
  | 'accepted' 
  | 'rejected' 
  | 'cancelled' 
  | 'completed';

export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type ReportReason = 
  | 'scam' 
  | 'misleading_photos' 
  | 'inaccurate_pricing' 
  | 'already_occupied' 
  | 'unresponsive_landlord' 
  | 'safety_concern' 
  | 'other';

export type ReportStatus = 'pending' | 'investigating' | 'actioned' | 'dismissed';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: UserRole;
  avatarUrl?: string;
  university?: string;
  studentId?: string;
  courseOfStudy?: string;
  isVerified: boolean;
  kycStatus: KycStatus;
  kycDocumentUrl?: string;
  createdAt: string;
}

export interface AccommodationArea {
  name: string;
  distanceMeters: number;
  walkingMinutes: number;
  minRent: number;
  maxRent: number;
  popularTypes: PropertyType[];
}

export interface University {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  city: string;
  county: string;
  website: string;
  logoUrl?: string;
  imageUrl?: string;
  description?: string;
  establishedYear?: number;
  studentPopulation?: string;
  campuses: Campus[];
  accommodationAreas?: AccommodationArea[];
}

export interface CountyUniversityEntry {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  city: string;
  county: string;
  website: string;
  imageUrl?: string;
  description?: string;
  establishedYear?: number;
  studentPopulation?: string;
  campuses: Campus[];
  accommodationAreas: AccommodationArea[];
}

export interface CountyUniversityGroup {
  county: string;
  universitiesCount: number;
  totalAccommodationAreas: number;
  universities: CountyUniversityEntry[];
}

export interface Campus {
  id: string;
  universityId: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface PropertyAmenity {
  id: string;
  propertyId: string;
  name: string;
  category: 'Security' | 'Water' | 'Power' | 'Connectivity' | 'Furnishing' | 'Convenience';
  icon?: string;
}

export interface PropertyImage {
  id: string;
  propertyId: string;
  url: string;
  caption?: string;
  isPrimary: boolean;
  displayOrder: number;
}

export interface PropertyReview {
  id: string;
  propertyId: string;
  studentId: string;
  studentName: string;
  studentAvatar?: string;
  rating: number; // 1 to 5
  cleanlinessRating?: number;
  securityRating?: number;
  landlordRating?: number;
  comment: string;
  verifiedStay: boolean;
  createdAt: string;
}

export interface AccommodationBooking {
  id: string;
  propertyId: string;
  propertyTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  landlordId: string;
  status: BookingStatus;
  moveInDate?: string;
  moveOutDate?: string;
  monthlyRent: number;
  depositAmount?: number;
  message: string;
  landlordResponse?: string;
  respondedAt?: string;
  createdAt: string;
}

export interface Property {
  id: string;
  landlordId: string;
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  landlordVerified: boolean;
  title: string;
  description: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  neighborhood: string;
  county: string;
  latitude: number;
  longitude: number;
  nearestUniversityId: string;
  nearestUniversityName: string;
  nearestCampusId: string;
  nearestCampusName: string;
  distanceToCampusMeters: number;
  walkingMinutes: number;
  pricePerMonth: number;
  currency: string;
  deposit: number;
  availableFrom?: string;
  availableTo?: string;
  isAvailable: boolean;
  isVerified: boolean;
  isFeatured: boolean;
  bedrooms: number;
  bathrooms: number;
  maxOccupants: number;
  ratingAverage: number;
  reviewsCount: number;
  viewsCount: number;
  inquiriesCount: number;
  lastConfirmedAt: string; // ISO string, vacancy freshness
  images: PropertyImage[];
  amenities: PropertyAmenity[];
  reviews?: PropertyReview[];
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'property' | 'landlord';
  targetId: string;
  targetTitle: string;
  reason: ReportReason;
  description: string;
  status: ReportStatus;
  moderatorNotes?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

export interface PropertyFilterParams {
  universityId?: string;
  campusId?: string;
  county?: string;
  area?: string;
  city?: string;
  propertyType?: PropertyType | 'all';
  minPrice?: number;
  maxPrice?: number;
  maxDistanceMeters?: number;
  amenities?: string[];
  verifiedOnly?: boolean;
  availableOnly?: boolean;
  searchQuery?: string;
  sortBy?: 'price_asc' | 'price_desc' | 'distance' | 'rating' | 'newest';
}

export interface SearchResultItem {
  entity: 'accommodation' | 'university';
  id: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  meta?: Record<string, unknown>;
}

export interface GroundingMetadata {
  hasSearchGrounding?: boolean;
  hasMapsGrounding?: boolean;
  sources?: Array<{
    title: string;
    url: string;
  }>;
  places?: Array<{
    name: string;
    address: string;
    distance?: string;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  grounding?: GroundingMetadata;
}
