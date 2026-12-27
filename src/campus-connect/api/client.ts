import type {
  Property,
  University,
  AccommodationBooking,
  PropertyReview,
  Report,
  User,
  AuditLog,
  PropertyFilterParams,
  CountyUniversityGroup
} from '../types.ts';
import {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES,
  UNIVERSITIES_BY_COUNTY,
  groupUniversitiesByCounty
} from '../data/kenyaUniversities.ts';

export {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES,
  UNIVERSITIES_BY_COUNTY,
  groupUniversitiesByCounty
};
export type { CountyUniversityGroup };

const API_BASE = '/api/v1';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

function buildHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...extra
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

async function parseJsonSafe(res: Response): Promise<{ ok: boolean; data: any }> {
  const text = await res.text();
  if (!text) return { ok: true, data: {} };
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, data: text };
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const parsed = await parseJsonSafe(res);
  if (!res.ok) {
    const errorMessage =
      parsed.ok && parsed.data?.error
        ? String(parsed.data.error)
        : `Request failed with status ${res.status}`;
    throw new Error(errorMessage);
  }
  if (!parsed.ok) {
    throw new Error(
      'Unable to reach the CampusStay backend API on this address (the server returned an HTML page instead of JSON). Please sign in on the active full-stack app URL.'
    );
  }
  return parsed.data.data !== undefined ? parsed.data.data : parsed.data;
}

export const campusStayApi = {
  // ── Universities & County Directory ────────────────────────────────────────
  async getUniversities(): Promise<University[]> {
    const res = await fetch(`${API_BASE}/geo/universities`, {
      headers: buildHeaders()
    });
    return handleResponse<University[]>(res);
  },

  async getUniversitiesByCounty(): Promise<Record<string, CountyUniversityGroup>> {
    try {
      const unis = await this.getUniversities();
      return groupUniversitiesByCounty(unis);
    } catch {
      return UNIVERSITIES_BY_COUNTY;
    }
  },

  // ── Properties ─────────────────────────────────────────────────────────────
  async getProperties(params: PropertyFilterParams = {}): Promise<Property[]> {
    const query = new URLSearchParams();
    if (params.universityId) query.set('universityId', params.universityId);
    if (params.campusId) query.set('campusId', params.campusId);
    if (params.county && params.county !== 'all') query.set('county', params.county);
    if (params.area) query.set('area', params.area);
    if (params.city) query.set('city', params.city);
    if (params.propertyType && params.propertyType !== 'all') query.set('propertyType', params.propertyType);
    if (params.minPrice) query.set('minPrice', String(params.minPrice));
    if (params.maxPrice) query.set('maxPrice', String(params.maxPrice));
    if (params.maxDistanceMeters) query.set('maxDistanceMeters', String(params.maxDistanceMeters));
    if (params.amenities && params.amenities.length > 0) query.set('amenities', params.amenities.join(','));
    if (params.verifiedOnly) query.set('verifiedOnly', 'true');
    if (params.availableOnly) query.set('availableOnly', 'true');
    if (params.searchQuery) query.set('searchQuery', params.searchQuery);
    if (params.sortBy) query.set('sortBy', params.sortBy);

    const res = await fetch(`${API_BASE}/properties?${query.toString()}`, {
      headers: buildHeaders()
    });
    return handleResponse<Property[]>(res);
  },

  async searchGlobal(q: string, entity: 'all' | 'accommodation' | 'universities' = 'accommodation') {
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(q)}&entity=${entity}`, {
      headers: buildHeaders()
    });
    const parsed = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error((parsed.ok && parsed.data?.error) || `Search failed with status ${res.status}`);
    }
    if (!parsed.ok) {
      throw new Error('Search API returned HTML instead of JSON.');
    }
    return parsed.data;
  },

  async getProperty(id: string): Promise<Property> {
    const res = await fetch(`${API_BASE}/properties/${id}`, {
      headers: buildHeaders()
    });
    return handleResponse<Property>(res);
  },

  async toggleSaveProperty(studentId: string, propertyId: string): Promise<{ isSaved: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/properties/${propertyId}/save`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ studentId })
    });
    return handleResponse<{ isSaved: boolean; message: string }>(res);
  },

  async getSavedProperties(studentId: string): Promise<Property[]> {
    const res = await fetch(`${API_BASE}/properties/saved/list?studentId=${encodeURIComponent(studentId)}`, {
      headers: buildHeaders()
    });
    return handleResponse<Property[]>(res);
  },

  async addReview(
    propertyId: string,
    data: {
      studentId: string;
      rating: number;
      comment: string;
      reviewerName?: string;
      cleanliness?: number;
      security?: number;
      landlord?: number;
    }
  ): Promise<PropertyReview> {
    const res = await fetch(`${API_BASE}/properties/${propertyId}/reviews`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    return handleResponse<PropertyReview>(res);
  },

  async reportListing(propertyId: string, data: { reporterId: string; reason: string; description: string }): Promise<Report> {
    const res = await fetch(`${API_BASE}/properties/${propertyId}/report`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    return handleResponse<Report>(res);
  },

  async submitReport(data: { reporterId: string; propertyId: string; reason: string; description: string }): Promise<Report> {
    return this.reportListing(data.propertyId, {
      reporterId: data.reporterId,
      reason: data.reason,
      description: data.description
    });
  },

  // ── Inquiries ──────────────────────────────────────────────────────────────
  async submitInquiry(data: {
    studentId: string;
    propertyId: string;
    message: string;
    moveInDate?: string;
    studentName?: string;
    studentEmail?: string;
    studentPhone?: string;
  }): Promise<AccommodationBooking> {
    const res = await fetch(`${API_BASE}/inquiries`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    return handleResponse<AccommodationBooking>(res);
  },

  async getStudentInquiries(studentId: string): Promise<AccommodationBooking[]> {
    const res = await fetch(`${API_BASE}/inquiries/student/${encodeURIComponent(studentId)}`, {
      headers: buildHeaders()
    });
    return handleResponse<AccommodationBooking[]>(res);
  },

  async getLandlordInquiries(landlordId: string): Promise<AccommodationBooking[]> {
    const res = await fetch(`${API_BASE}/inquiries/landlord/${encodeURIComponent(landlordId)}`, {
      headers: buildHeaders()
    });
    return handleResponse<AccommodationBooking[]>(res);
  },

  async respondToInquiry(
    inquiryId: string,
    landlordId: string,
    status: 'accepted' | 'rejected',
    responseText?: string
  ): Promise<AccommodationBooking> {
    const res = await fetch(`${API_BASE}/inquiries/${inquiryId}/respond`, {
      method: 'PATCH',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ landlordId, status, responseText })
    });
    return handleResponse<AccommodationBooking>(res);
  },

  // ── Landlord Operations ────────────────────────────────────────────────────
  async getLandlordProperties(landlordId: string): Promise<Property[]> {
    const res = await fetch(`${API_BASE}/landlord/properties/${encodeURIComponent(landlordId)}`, {
      headers: buildHeaders()
    });
    return handleResponse<Property[]>(res);
  },

  async createProperty(propertyData: Record<string, unknown>): Promise<Property> {
    const res = await fetch(`${API_BASE}/landlord/properties`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(propertyData)
    });
    return handleResponse<Property>(res);
  },

  async updateProperty(propertyId: string, updates: Record<string, unknown>): Promise<Property> {
    const res = await fetch(`${API_BASE}/landlord/properties/${propertyId}`, {
      method: 'PATCH',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(updates)
    });
    return handleResponse<Property>(res);
  },

  async confirmVacancy(propertyId: string, landlordId: string, isAvailable: boolean): Promise<Property> {
    const res = await fetch(`${API_BASE}/landlord/properties/${propertyId}/vacancy`, {
      method: 'PATCH',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ landlordId, isAvailable })
    });
    return handleResponse<Property>(res);
  },

  async deleteProperty(propertyId: string, landlordId?: string): Promise<void> {
    const qs = landlordId ? `?landlordId=${encodeURIComponent(landlordId)}` : '';
    const res = await fetch(`${API_BASE}/landlord/properties/${propertyId}${qs}`, {
      method: 'DELETE',
      headers: buildHeaders()
    });
    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.error || 'Failed to delete property');
    }
  },

  async submitKyc(landlordId: string, documentUrl: string): Promise<User> {
    const res = await fetch(`${API_BASE}/landlord/kyc`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ landlordId, documentUrl })
    });
    return handleResponse<User>(res);
  },

  async uploadPropertyImage(payload: {
    contentBase64: string;
    mimeType: string;
    originalName?: string;
  }): Promise<{ url: string; filename: string; mimeType: string; sizeBytes: number }> {
    const res = await fetch(`${API_BASE}/uploads/image`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async uploadKycDocument(payload: {
    contentBase64: string;
    mimeType: string;
    originalName?: string;
  }): Promise<{ url: string; filename: string; mimeType: string; sizeBytes: number }> {
    const res = await fetch(`${API_BASE}/uploads/kyc`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  // ── Moderation & Governance ────────────────────────────────────────────────
  async getAdminStats(): Promise<Record<string, unknown>> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: buildHeaders()
    });
    return handleResponse<Record<string, unknown>>(res);
  },

  async getPendingKycLandlords(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/admin/landlords/pending`, {
      headers: buildHeaders()
    });
    return handleResponse<User[]>(res);
  },

  async verifyLandlord(landlordId: string, adminId: string, approved: boolean): Promise<User> {
    const res = await fetch(`${API_BASE}/admin/landlords/${landlordId}/verify`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ adminId, approved })
    });
    return handleResponse<User>(res);
  },

  async getPendingProperties(): Promise<Property[]> {
    const res = await fetch(`${API_BASE}/admin/properties/pending`, {
      headers: buildHeaders()
    });
    return handleResponse<Property[]>(res);
  },

  async verifyProperty(propertyId: string, approved: boolean, notes?: string): Promise<Property> {
    const res = await fetch(`${API_BASE}/admin/properties/${encodeURIComponent(propertyId)}/verify`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ approved, notes })
    });
    return handleResponse<Property>(res);
  },

  async getAdminInquiries(): Promise<AccommodationBooking[]> {
    const res = await fetch(`${API_BASE}/admin/inquiries`, {
      headers: buildHeaders()
    });
    return handleResponse<AccommodationBooking[]>(res);
  },

  async getReports(): Promise<Report[]> {
    const res = await fetch(`${API_BASE}/admin/reports`, {
      headers: buildHeaders()
    });
    return handleResponse<Report[]>(res);
  },

  async actionReport(
    reportId: string,
    adminId: string,
    status: 'actioned' | 'dismissed',
    notes: string
  ): Promise<Report> {
    const res = await fetch(`${API_BASE}/admin/reports/${reportId}`, {
      method: 'PATCH',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ adminId, status, notes })
    });
    return handleResponse<Report>(res);
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, {
      headers: buildHeaders()
    });
    return handleResponse<AuditLog[]>(res);
  },

  // ── Authentication & KDPA 2019 Compliance ──────────────────────────────────
  async getMe(tokenOverride?: string): Promise<User> {
    const headers: Record<string, string> = {};
    const token = tokenOverride || inMemoryAuthToken;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers,
      credentials: 'same-origin'
    });
    return handleResponse<User>(res);
  },

  async getSession(): Promise<{ user: User; token: string } | null> {
    const res = await fetch(`${API_BASE}/auth/session`, {
      credentials: 'same-origin'
    });
    if (!res.ok) {
      return null;
    }
    const parsed = await parseJsonSafe(res);
    if (!parsed.ok) {
      return null;
    }
    const json = parsed.data;
    if (!json?.authenticated || !json?.data?.user || !json?.data?.token) {
      return null;
    }
    return { user: json.data.user as User, token: String(json.data.token) };
  },

  async getAdminSetupStatus(): Promise<{ requiresClaim: boolean }> {
    const res = await fetch(`${API_BASE}/auth/admin-setup-status`);
    return handleResponse<{ requiresClaim: boolean }>(res);
  },

  async claimAdmin(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/admin-claim`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse<{ user: User; token: string }>(res);
  },

  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse<{ user: User; token: string }>(res);
  },

  async register(data: {
    email: string;
    fullName: string;
    password: string;
    role: string;
    phoneNumber?: string;
    university?: string;
  }): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify(data)
    });
    return handleResponse<{ user: User; token: string }>(res);
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email })
    });
    const parsed = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(
        (parsed.ok && parsed.data?.error) || `Request failed with status ${res.status}`
      );
    }
    return parsed.data;
  },

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ token, newPassword })
    });
    return handleResponse<{ user: User; token: string }>(res);
  },

  async logout(): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildHeaders()
    });
    return res.json().catch(() => ({ success: true }));
  },

  async getUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/auth/users`, {
      headers: buildHeaders()
    });
    return handleResponse<User[]>(res);
  },

  async exportUserData(userId: string): Promise<Record<string, unknown>> {
    const res = await fetch(`${API_BASE}/auth/compliance/export/${encodeURIComponent(userId)}`, {
      headers: buildHeaders()
    });
    const parsed = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error((parsed.ok && parsed.data?.error) || `Request failed with status ${res.status}`);
    }
    if (!parsed.ok) {
      throw new Error('Data export API returned HTML instead of JSON.');
    }
    return parsed.data;
  },

  async deleteUserData(userId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/compliance/delete/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: buildHeaders()
    });
    return handleResponse<{ success: boolean; message: string }>(res);
  },

  // ── Contact Desk & Real-Time Notifications ─────────────────────────────────
  async getContactDeskInfo(): Promise<{
    recipientEmail: string;
    recipientPhone: string;
    emailConfigured: boolean;
    smtpConfigured: boolean;
    provider: 'resend' | 'resend-smtp' | 'unconfigured';
    isSandboxSender: boolean;
    webhookConfigured: boolean;
  }> {
    const res = await fetch(`${API_BASE}/contact`, {
      headers: buildHeaders()
    });
    return handleResponse(res);
  },

  async submitContactMessage(data: {
    name: string;
    email: string;
    phone?: string;
    topic: string;
    message: string;
  }): Promise<{
    id: string;
    recipientEmail: string;
    recipientPhone: string;
    persisted: boolean;
    emailSent: boolean;
    emailProvider: string;
    messageId?: string;
    webhookSent: boolean;
    whatsappSent: boolean;
    note: string;
    createdAt: string;
  }> {
    const res = await fetch(`${API_BASE}/contact`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async getContactNotifications(): Promise<
    Array<{ id: string; senderLabel: string; topic: string; recipientEmail: string; timestamp: string }>
  > {
    const res = await fetch(`${API_BASE}/contact/notifications`, {
      headers: buildHeaders()
    });
    return handleResponse(res);
  }
};

export const campusConnectApi = campusStayApi;
