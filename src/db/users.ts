import { eq, desc, or } from 'drizzle-orm';
import { db } from './index.ts';
import { users, properties, inquiries, reviews, reports, auditLogs } from './schema.ts';
import type { User, UserRole, KycStatus } from '../campus-connect/types.ts';

function mapRowToUser(row: typeof users.$inferSelect): User {
  return {
    id: row.uid,
    email: row.email,
    fullName: row.fullName,
    phoneNumber: row.phoneNumber ?? undefined,
    role: row.role as UserRole,
    avatarUrl: row.avatarUrl ?? undefined,
    university: row.university ?? undefined,
    studentId: row.studentId ?? undefined,
    courseOfStudy: row.courseOfStudy ?? undefined,
    isVerified: row.isVerified,
    kycStatus: row.kycStatus as KycStatus,
    kycDocumentUrl: row.kycDocumentUrl ?? undefined,
    createdAt: row.createdAt.toISOString()
  };
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  name: string,
  avatarUrl?: string
): Promise<User> {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      return mapRowToUser(existing[0]);
    }

    const byEmail = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    if (byEmail.length > 0) {
      throw new Error('This email is already linked to a different account. Contact support to resolve the account link.');
    }

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: email.toLowerCase(),
        fullName: name || email.split('@')[0] || 'CampusStay Member',
        role: 'student',
        avatarUrl: avatarUrl ?? null,
        isVerified: true,
        kycStatus: 'verified'
      })
      .returning();

    return mapRowToUser(created);
  } catch (error) {
    throw new Error('Failed to synchronize user profile in database', { cause: error });
  }
}

export async function updateAuthenticatedUserProfile(
  uid: string,
  data: { fullName?: string; phoneNumber?: string; university?: string; role?: 'student' | 'landlord' }
): Promise<User> {
  const existing = await getUserByUid(uid);
  if (!existing) throw new Error('Authenticated user profile could not be found.');

  const updates: Record<string, unknown> = {};
  if (data.fullName?.trim()) updates.fullName = data.fullName.trim();
  if (data.phoneNumber !== undefined) updates.phoneNumber = data.phoneNumber.trim() || null;
  if (data.university !== undefined) updates.university = data.university.trim() || null;

  // Self-service registration may select student or landlord, never administrator.
  if (data.role === 'student' || data.role === 'landlord') {
    if (existing.role !== 'admin') updates.role = data.role;
    if (data.role === 'landlord' && existing.role !== 'admin') {
      updates.kycStatus = 'unverified';
      updates.isVerified = false;
    }
  }

  if (Object.keys(updates).length === 0) return existing;
  const [updated] = await db.update(users).set(updates).where(eq(users.uid, uid)).returning();
  if (!updated) throw new Error('Failed to update authenticated user profile.');
  return mapRowToUser(updated);
}

export async function getAllUsers(): Promise<User[]> {
  try {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    return rows.map(mapRowToUser);
  } catch (error) {
    throw new Error('Database query failed while loading users', { cause: error });
  }
}

export async function getUserByUid(uid: string): Promise<User | undefined> {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ? mapRowToUser(rows[0]) : undefined;
  } catch (error) {
    throw new Error('Database query failed while loading user profile', { cause: error });
  }
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  try {
    const normalized = email.trim().toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
    return rows[0] ? mapRowToUser(rows[0]) : undefined;
  } catch (error) {
    throw new Error('Database query failed while looking up email', { cause: error });
  }
}

export async function registerLocalUser(data: {
  email: string;
  fullName: string;
  role?: string;
  phoneNumber?: string;
  university?: string;
}): Promise<User> {
  try {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const role: UserRole =
      data.role === 'landlord' || data.role === 'admin' ? data.role : 'student';
    const uid = `usr-${Date.now()}`;

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: data.fullName.trim(),
        phoneNumber: data.phoneNumber || '+254 700 000 000',
        role,
        university: data.university || null,
        isVerified: role === 'student',
        kycStatus: role === 'landlord' ? 'unverified' : 'verified'
      })
      .returning();

    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: uid,
      actorName: created.fullName,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: uid,
      details: `Registered new CampusStay account with role ${role}.`
    });

    return mapRowToUser(created);
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      throw error;
    }
    throw new Error('Database write failed during account registration', { cause: error });
  }
}

export async function submitLandlordKyc(landlordUid: string, documentUrl: string): Promise<User | null> {
  try {
    const [updated] = await db
      .update(users)
      .set({
        kycStatus: 'pending',
        kycDocumentUrl: documentUrl
      })
      .where(eq(users.uid, landlordUid))
      .returning();

    if (!updated) return null;

    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: landlordUid,
      actorName: updated.fullName,
      action: 'SUBMIT_KYC_DOCUMENTS',
      entityType: 'User',
      entityId: landlordUid,
      details: 'Submitted ownership / identification documents for CampusStay compliance vetting.'
    });

    return mapRowToUser(updated);
  } catch (error) {
    throw new Error('Database update failed while submitting landlord KYC', { cause: error });
  }
}

export async function verifyLandlordKyc(
  adminUid: string,
  landlordUid: string,
  approved: boolean
): Promise<User | null> {
  try {
    const [updated] = await db
      .update(users)
      .set({
        kycStatus: approved ? 'verified' : 'rejected',
        isVerified: approved
      })
      .where(eq(users.uid, landlordUid))
      .returning();

    if (!updated) return null;

    if (approved) {
      await db
        .update(properties)
        .set({ isVerified: true, landlordVerified: true, updatedAt: new Date() })
        .where(eq(properties.landlordUid, landlordUid));
    }

    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: adminUid,
      actorName: 'CampusStay Compliance Admin',
      action: approved ? 'APPROVE_LANDLORD_KYC' : 'REJECT_LANDLORD_KYC',
      entityType: 'User',
      entityId: landlordUid,
      details: `Landlord verification was ${approved ? 'APPROVED' : 'REJECTED'}.`
    });

    return mapRowToUser(updated);
  } catch (error) {
    throw new Error('Database update failed while verifying landlord KYC', { cause: error });
  }
}

export async function exportUserData(userUid: string): Promise<Record<string, unknown>> {
  try {
    const user = await getUserByUid(userUid);
    if (!user) throw new Error('User not found');

    const [userProps, userInqs, userRevs, userReps] = await Promise.all([
      db.select().from(properties).where(eq(properties.landlordUid, userUid)),
      db
        .select()
        .from(inquiries)
        .where(or(eq(inquiries.studentUid, userUid), eq(inquiries.landlordUid, userUid))),
      db.select().from(reviews).where(eq(reviews.studentUid, userUid)),
      db.select().from(reports).where(eq(reports.reporterUid, userUid))
    ]);

    return {
      compliance: 'Kenya Data Protection Act, 2019 - Data Subject Access Request',
      exportedAt: new Date().toISOString(),
      userProfile: user,
      activity: {
        properties: userProps,
        inquiries: userInqs,
        reviews: userRevs,
        reports: userReps
      }
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'User not found') throw error;
    throw new Error('Database query failed while exporting user data', { cause: error });
  }
}

export async function deleteUserData(userUid: string): Promise<boolean> {
  try {
    const existing = await getUserByUid(userUid);
    if (!existing) return false;

    await db
      .update(users)
      .set({
        fullName: 'Deactivated User',
        email: `anonymized_${Date.now()}@campusstay.invalid`,
        phoneNumber: null,
        studentId: null,
        isVerified: false,
        kycStatus: 'unverified'
      })
      .where(eq(users.uid, userUid));

    await db.delete(properties).where(eq(properties.landlordUid, userUid));

    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: userUid,
      actorName: 'Data Subject',
      action: 'RIGHT_TO_ERASURE_FULFILLED',
      entityType: 'User',
      entityId: userUid,
      details: 'Personal identifiable data erased and anonymized per KDPA 2019.'
    });

    return true;
  } catch (error) {
    throw new Error('Database update failed while fulfilling Right to Erasure', { cause: error });
  }
}
