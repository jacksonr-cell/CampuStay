import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from './index.ts';
import { users, properties, savedProperties, inquiries, reviews, reports, auditLogs } from './schema.ts';
import type { User, UserRole, KycStatus } from '../campus-connect/types.ts';
import {
  hashPassword,
  verifyConstantTimeSecret,
  verifyPassword
} from '../campus-connect/server/utils/session.ts';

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
  avatarUrl?: string,
  emailVerified: boolean = false
): Promise<User> {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      return mapRowToUser(existing[0]);
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (emailVerified && normalizedEmail) {
      const byEmail = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
      if (byEmail.length > 0) {
        return mapRowToUser(byEmail[0]);
      }
    }

    const safeEmail = emailVerified && normalizedEmail
      ? normalizedEmail
      : `${uid}@unverified.campusstay.invalid`;

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: safeEmail,
        fullName: name || safeEmail.split('@')[0] || 'CampusStay Member',
        role: 'student',
        avatarUrl: avatarUrl ?? null,
        isVerified: emailVerified,
        kycStatus: emailVerified ? 'verified' : 'unverified'
      })
      .returning();

    return mapRowToUser(created);
  } catch (error) {
    throw new Error('Failed to synchronize user profile in database', { cause: error });
  }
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

export async function authenticateUserWithPassword(
  email: string,
  password: string
): Promise<{ user: User | null; error?: string }> {
  try {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) {
      return { user: null, error: 'Email and password are required.' };
    }

    const rows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
    const row = rows[0];
    if (!row) {
      return { user: null, error: 'Invalid email or password.' };
    }

    if (row.role === 'admin') {
      const configuredAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const matchesEnvPasscode =
        configuredAdminPasscode.length > 0 &&
        verifyConstantTimeSecret(password, configuredAdminPasscode);
      const matchesDbHash = Boolean(row.passwordHash) && verifyPassword(password, row.passwordHash);

      if (!matchesEnvPasscode && !matchesDbHash) {
        return { user: null, error: 'Invalid administrator credentials.' };
      }

      return { user: mapRowToUser(row) };
    }

    if (!row.passwordHash) {
      return {
        user: null,
        error: 'This account has no password configured. Sign in with Google or register a new account.'
      };
    }

    if (!verifyPassword(password, row.passwordHash)) {
      return { user: null, error: 'Invalid email or password.' };
    }

    return { user: mapRowToUser(row) };
  } catch (error) {
    throw new Error('Authentication verification failed', { cause: error });
  }
}

export async function getAdminClaimStatus(): Promise<{ requiresClaim: boolean }> {
  try {
    const configuredAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (configuredAdminPasscode.length > 0) {
      return { requiresClaim: false };
    }

    const adminRows = await db.select().from(users).where(eq(users.role, 'admin'));
    const hasClaimedAdmin = adminRows.some((row) => Boolean(row.passwordHash));
    return { requiresClaim: adminRows.length > 0 && !hasClaimedAdmin };
  } catch (error) {
    throw new Error('Failed to check administrator setup status', { cause: error });
  }
}

export async function claimFirstAdminPassword(
  email: string,
  password: string
): Promise<{ user: User | null; error?: string; status?: number }> {
  try {
    const configuredAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (configuredAdminPasscode.length > 0) {
      return {
        user: null,
        error: 'Administrator passcode is managed by server environment configuration.',
        status: 403
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || password.length < 8) {
      return {
        user: null,
        error: 'Administrator email and a password of at least 8 characters are required.',
        status: 400
      };
    }

    const adminRows = await db.select().from(users).where(eq(users.role, 'admin'));
    if (adminRows.some((row) => Boolean(row.passwordHash))) {
      return {
        user: null,
        error: 'Administrator setup has already been claimed.',
        status: 403
      };
    }

    const newHash = hashPassword(password);
    const [updated] = await db
      .update(users)
      .set({ passwordHash: newHash })
      .where(
        and(
          eq(users.role, 'admin'),
          eq(users.email, normalizedEmail),
          isNull(users.passwordHash)
        )
      )
      .returning();

    if (!updated) {
      return {
        user: null,
        error: 'Email does not match an unclaimed administrator account.',
        status: 403
      };
    }

    await db.insert(auditLogs).values({
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorUid: updated.uid,
      actorName: updated.fullName,
      action: 'ADMIN_CREDENTIALS_CLAIMED',
      entityType: 'User',
      entityId: updated.uid,
      details: 'First-run administrator password claimed and locked.'
    });

    return { user: mapRowToUser(updated) };
  } catch (error) {
    throw new Error('Failed to claim administrator credentials', { cause: error });
  }
}

export async function registerLocalUser(data: {
  email: string;
  fullName: string;
  password: string;
  role?: string;
  phoneNumber?: string;
  university?: string;
}): Promise<User> {
  try {
    const normalizedEmail = data.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('Please enter a valid email address.');
    }

    if (!data.password || data.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    if (data.role === 'admin') {
      throw new Error('Administrator accounts cannot be created via public registration.');
    }

    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const role: UserRole = data.role === 'landlord' ? 'landlord' : 'student';
    const uid = `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const passwordHash = hashPassword(data.password);

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: data.fullName.trim(),
        passwordHash,
        phoneNumber: data.phoneNumber?.trim() || null,
        role,
        university: role === 'student' ? data.university?.trim() || null : null,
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
    if (
      error instanceof Error &&
      (error.message.includes('already exists') ||
        error.message.includes('Password') ||
        error.message.includes('valid email') ||
        error.message.includes('Administrator'))
    ) {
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

    await db
      .update(properties)
      .set({ landlordVerified: approved, updatedAt: new Date() })
      .where(eq(properties.landlordUid, landlordUid));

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
    if (existing.role === 'admin') {
      throw new Error('Administrator accounts cannot be anonymized via self-service erasure.');
    }

    await db
      .update(users)
      .set({
        fullName: 'Deactivated User',
        email: `anonymized_${Date.now()}@campusstay.invalid`,
        passwordHash: null,
        phoneNumber: null,
        studentId: null,
        isVerified: false,
        kycStatus: 'unverified',
        kycDocumentUrl: null
      })
      .where(eq(users.uid, userUid));

    await db.delete(savedProperties).where(eq(savedProperties.userUid, userUid));

    const ownedProps = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.landlordUid, userUid));
    const ownedPropIds = ownedProps.map((p) => p.id);
    if (ownedPropIds.length > 0) {
      await db.delete(savedProperties).where(inArray(savedProperties.propertyId, ownedPropIds));
      await db.delete(reviews).where(inArray(reviews.propertyId, ownedPropIds));
      await db.delete(inquiries).where(inArray(inquiries.propertyId, ownedPropIds));
      await db.delete(properties).where(eq(properties.landlordUid, userUid));
    }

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
    if (error instanceof Error && error.message.includes('Administrator')) throw error;
    throw new Error('Database update failed while fulfilling Right to Erasure', { cause: error });
  }
}

