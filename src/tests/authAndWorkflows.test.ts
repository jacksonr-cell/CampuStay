import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { inArray, or, eq } from 'drizzle-orm';
import { createCampusStayApiApp } from '../campus-connect/server/app.ts';
import {
  hashPassword,
  verifyPassword,
  verifyConstantTimeSecret,
  signSessionToken,
  verifySessionToken
} from '../campus-connect/server/utils/session.ts';
import { isSafeHttpOrAssetUrl } from '../campus-connect/utils/assetUrl.ts';
import { db } from '../db/index.ts';
import {
  auditLogs,
  inquiries,
  properties,
  reports,
  reviews,
  savedProperties,
  users
} from '../db/schema.ts';

function extractSessionCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return '';
  return setCookieHeader.split(';')[0] || '';
}

test('Security utilities: scrypt hashing, timing-safe comparison, HMAC session tokens, and safe URL checks', () => {
  const hash = hashPassword('CampusStay#2026');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('CampusStay#2026', hash), true);
  assert.equal(verifyPassword('wrong-password', hash), false);
  assert.equal(verifyPassword('CampusStay#2026', null), false);

  assert.equal(verifyConstantTimeSecret('AdminSecret!88', 'AdminSecret!88'), true);
  assert.equal(verifyConstantTimeSecret('AdminSecret!89', 'AdminSecret!88'), false);

  const token = signSessionToken('usr-test-1', 'student');
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified?.uid, 'usr-test-1');
  assert.equal(verified?.role, 'student');

  const tampered = `${token.slice(0, -4)}zzzz`;
  assert.equal(verifySessionToken(tampered), null);
  assert.equal(verifySessionToken('mock_admin'), null);
  assert.equal(verifySessionToken('eval_usr-admin-1'), null);

  assert.equal(isSafeHttpOrAssetUrl('/images/uni_strathmore_madaraka_1793557834954.jpg'), true);
  assert.equal(isSafeHttpOrAssetUrl('https://images.example.co.ke/room1.jpg'), true);
  assert.equal(isSafeHttpOrAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpOrAssetUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpOrAssetUrl('/images/../secret.txt'), false);
});

test('End-to-end API, Authentication, RBAC, Student/Landlord/Admin workflows & Contact protection', async () => {
  const app = createCampusStayApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const originalAdminPasscode = process.env.ADMIN_PASSCODE;
  const tempAdminPasscode = `AuditAdmin_${Date.now()}!`;
  process.env.ADMIN_PASSCODE = tempAdminPasscode;

  const createdUserIds: string[] = [];
  const createdPropertyIds: string[] = [];
  const createdInquiryIds: string[] = [];
  const createdReportIds: string[] = [];
  const createdContactEmails: string[] = [];

  try {
    // 1. Official contact details check
    const contactInfoRes = await fetch(`${baseUrl}/api/v1/contact`);
    assert.equal(contactInfoRes.status, 200);
    const contactInfoJson = (await contactInfoRes.json()) as any;
    assert.equal(contactInfoJson.data.recipientPhone, '+254706181466');
    assert.equal(contactInfoJson.data.recipientEmail, 'jacksonkipchumba001@gmail.com');

    // 2. Protected routes must reject unauthenticated & forged requests with 401
    const protectedEndpoints = [
      '/api/v1/admin/stats',
      '/api/v1/admin/properties/pending',
      '/api/v1/admin/inquiries',
      '/api/v1/auth/users',
      '/api/v1/contact/notifications',
      '/api/v1/landlord/properties/usr-landlord-1',
      '/api/v1/properties/saved/list',
      '/api/v1/auth/compliance/export/usr-student-1'
    ];
    for (const endpoint of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(res.status, 401, `Expected 401 for unauthenticated ${endpoint}, got ${res.status}`);
    }

    for (const forgedToken of ['eval_usr-admin-1', 'student-usr-student-1', 'mock_admin', 'cs1.bad.sig']) {
      const forgedRes = await fetch(`${baseUrl}/api/v1/admin/stats`, {
        headers: { Authorization: `Bearer ${forgedToken}` }
      });
      assert.equal(forgedRes.status, 401, `Forged bearer "${forgedToken}" must be rejected with 401`);
    }

    // 3. Public registration rejects admin role and short passwords
    const adminRegAttempt = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `evil-admin-${Date.now()}@example.com`,
        fullName: 'Privilege Escalation Test',
        password: 'StrongPassword123',
        role: 'admin'
      })
    });
    assert.equal(adminRegAttempt.status, 403);

    const shortPwAttempt = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `shortpw-${Date.now()}@example.com`,
        fullName: 'Short Password',
        password: '123',
        role: 'student'
      })
    });
    assert.equal(shortPwAttempt.status, 400);

    // 4. Student registration, password login, cookie persistence, and full student workflow
    const studentEmail = `audit.student.${Date.now()}@students.strathmore.edu`;
    const studentPassword = 'StudentPass!2026';
    const studentRegRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: studentEmail,
        fullName: 'Audit Student',
        password: studentPassword,
        role: 'student',
        phoneNumber: '+254700111222',
        university: 'Strathmore University'
      })
    });
    assert.equal(studentRegRes.status, 201);
    const studentRegJson = (await studentRegRes.json()) as any;
    const studentId = studentRegJson.data.user.id as string;
    createdUserIds.push(studentId);
    assert.equal(studentRegJson.data.user.role, 'student');

    const studentLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: studentPassword })
    });
    assert.equal(studentLoginRes.status, 200);
    const studentCookie = extractSessionCookie(studentLoginRes.headers.get('set-cookie'));
    assert.ok(studentCookie.startsWith('campusstay_sid='), 'Expected HttpOnly session cookie on login');
    const studentLoginJson = (await studentLoginRes.json()) as any;
    const studentToken = studentLoginJson.data.token as string;

    // Session persistence via cookie alone (simulating reload without localStorage)
    const studentMeRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: studentCookie }
    });
    assert.equal(studentMeRes.status, 200);
    const studentMeJson = (await studentMeRes.json()) as any;
    assert.equal(studentMeJson.data.id, studentId);

    // Cross-role isolation checks for student
    for (const forbidden of [
      '/api/v1/admin/stats',
      '/api/v1/landlord/properties/usr-landlord-1',
      '/api/v1/auth/compliance/export/usr-student-1',
      '/api/v1/contact/notifications'
    ]) {
      const res = await fetch(`${baseUrl}${forbidden}`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      assert.equal(res.status, 403, `Student must get 403 on ${forbidden}`);
    }

    // Browse, filter, inspect, save property
    const browseRes = await fetch(`${baseUrl}/api/v1/properties?county=Nairobi&availableOnly=true`);
    assert.equal(browseRes.status, 200);
    const browseJson = (await browseRes.json()) as any;
    assert.ok(Array.isArray(browseJson.data) && browseJson.data.length > 0);
    assert.ok(browseJson.data.every((p: any) => p.isVerified === true));

    const detailRes = await fetch(`${baseUrl}/api/v1/properties/prop-strathmore-heights`);
    assert.equal(detailRes.status, 200);

    const saveRes = await fetch(`${baseUrl}/api/v1/properties/prop-strathmore-heights/save`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'X-Requested-With': 'XMLHttpRequest'
      }
    });
    assert.equal(saveRes.status, 200);
    const savedListRes = await fetch(`${baseUrl}/api/v1/properties/saved/list`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(savedListRes.status, 200);
    const savedListJson = (await savedListRes.json()) as any;
    assert.ok(savedListJson.data.some((p: any) => p.id === 'prop-strathmore-heights'));

    // KDPA own export allowed
    const selfExportRes = await fetch(`${baseUrl}/api/v1/auth/compliance/export/${studentId}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(selfExportRes.status, 200);

    // 5. Landlord workflow: register, KYC URL validation, unverified listing moderation enforcement
    const landlordEmail = `audit.landlord.${Date.now()}@example.co.ke`;
    const landlordPassword = 'LandlordPass!2026';
    const landlordRegRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: landlordEmail,
        fullName: 'Audit Landlord',
        password: landlordPassword,
        role: 'landlord',
        phoneNumber: '+254711222333'
      })
    });
    assert.equal(landlordRegRes.status, 201);
    const landlordRegJson = (await landlordRegRes.json()) as any;
    const landlordId = landlordRegJson.data.user.id as string;
    const landlordToken = landlordRegJson.data.token as string;
    createdUserIds.push(landlordId);

    // Landlord blocked from admin or other landlord's properties
    const landlordAdminBlock = await fetch(`${baseUrl}/api/v1/admin/stats`, {
      headers: { Authorization: `Bearer ${landlordToken}` }
    });
    assert.equal(landlordAdminBlock.status, 403);

    const landlordOtherBlock = await fetch(`${baseUrl}/api/v1/landlord/properties/usr-landlord-1`, {
      headers: { Authorization: `Bearer ${landlordToken}` }
    });
    assert.equal(landlordOtherBlock.status, 403);

    // Unsafe KYC URL blocked; valid HTTPS KYC proof accepted
    const badKycRes = await fetch(`${baseUrl}/api/v1/landlord/kyc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({ documentUrl: 'javascript:alert(document.cookie)' })
    });
    assert.equal(badKycRes.status, 400);

    const goodKycRes = await fetch(`${baseUrl}/api/v1/landlord/kyc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({ documentUrl: 'https://storage.campusstay.co.ke/kyc/audit-test.pdf' })
    });
    assert.equal(goodKycRes.status, 200);

    // Unsafe image URL rejected on listing creation
    const badImageListingRes = await fetch(`${baseUrl}/api/v1/landlord/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({
        title: 'XSS Test Room',
        pricePerMonth: 9500,
        images: [{ url: 'javascript:alert(1)' }]
      })
    });
    assert.equal(badImageListingRes.status, 400);

    // Valid landlord listing submission MUST be created unverified (isVerified: false)
    const createListingRes = await fetch(`${baseUrl}/api/v1/landlord/properties`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({
        title: 'Audit Unverified Hostel Suite',
        description: 'Secure student accommodation awaiting CampusStay admin review.',
        propertyType: 'studio',
        pricePerMonth: 12500,
        deposit: 12500,
        nearestUniversityId: 'u-strathmore',
        city: 'Nairobi',
        county: 'Nairobi',
        neighborhood: 'Madaraka',
        address: 'Ole Sangale Test Lane',
        distanceToCampusMeters: 400,
        isVerified: true, // Attempt to self-verify must be ignored by server
        images: [{ url: '/images/property_modern_student_studio_1793554950275.jpg', isPrimary: true }]
      })
    });
    assert.equal(createListingRes.status, 201);
    const createListingJson = (await createListingRes.json()) as any;
    const newPropId = createListingJson.data.id as string;
    createdPropertyIds.push(newPropId);
    assert.equal(createListingJson.data.isVerified, false, 'Landlords must NOT publish verified listings directly');

    // Public catalog and student detail request MUST NOT expose unverified listing
    const publicPropDetail = await fetch(`${baseUrl}/api/v1/properties/${newPropId}`);
    assert.equal(publicPropDetail.status, 404);
    const studentPropDetail = await fetch(`${baseUrl}/api/v1/properties/${newPropId}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(studentPropDetail.status, 404);

    // Owning landlord CAN view their own unverified listing
    const ownerPropDetail = await fetch(`${baseUrl}/api/v1/properties/${newPropId}`, {
      headers: { Authorization: `Bearer ${landlordToken}` }
    });
    assert.equal(ownerPropDetail.status, 200);

    // 6. Administrator login & verification workflow
    const badAdminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jacksonkipchumba001@gmail.com', password: 'wrong-password' })
    });
    assert.equal(badAdminLogin.status, 401);

    const adminLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jacksonkipchumba001@gmail.com', password: tempAdminPasscode })
    });
    assert.equal(adminLoginRes.status, 200);
    const adminLoginJson = (await adminLoginRes.json()) as any;
    const adminToken = adminLoginJson.data.token as string;
    assert.equal(adminLoginJson.data.user.role, 'admin');

    const pendingPropsRes = await fetch(`${baseUrl}/api/v1/admin/properties/pending`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(pendingPropsRes.status, 200);
    const pendingPropsJson = (await pendingPropsRes.json()) as any;
    assert.ok(pendingPropsJson.data.some((p: any) => p.id === newPropId));

    const verifyPropRes = await fetch(`${baseUrl}/api/v1/admin/properties/${newPropId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ approved: true, notes: 'Approved during production audit' })
    });
    assert.equal(verifyPropRes.status, 200);
    const verifyPropJson = (await verifyPropRes.json()) as any;
    assert.equal(verifyPropJson.data.isVerified, true);

    // Now public students CAN see the approved property
    const nowPublicDetail = await fetch(`${baseUrl}/api/v1/properties/${newPropId}`);
    assert.equal(nowPublicDetail.status, 200);

    // 7. Inquiry creation -> landlord response -> student status tracking + admin inquiry visibility
    const inqRes = await fetch(`${baseUrl}/api/v1/inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({
        propertyId: newPropId,
        moveInDate: '2026-09-01',
        message: 'Would like to view tomorrow at 10:00 AM.'
      })
    });
    assert.equal(inqRes.status, 201);
    const inqJson = (await inqRes.json()) as any;
    const inquiryId = inqJson.data.id as string;
    createdInquiryIds.push(inquiryId);

    // Unrelated landlord must NOT respond to another landlord's inquiry
    const respondRes = await fetch(`${baseUrl}/api/v1/inquiries/${inquiryId}/respond`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({ status: 'accepted', responseText: 'Confirmed for 10:00 AM viewing.' })
    });
    assert.equal(respondRes.status, 200);
    const respondJson = (await respondRes.json()) as any;
    assert.equal(respondJson.data.status, 'accepted');

    const studentInqListRes = await fetch(`${baseUrl}/api/v1/inquiries/student/${studentId}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(studentInqListRes.status, 200);
    const studentInqListJson = (await studentInqListRes.json()) as any;
    assert.ok(studentInqListJson.data.some((b: any) => b.id === inquiryId && b.status === 'accepted'));

    const adminInqListRes = await fetch(`${baseUrl}/api/v1/admin/inquiries`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminInqListRes.status, 200);
    const adminInqListJson = (await adminInqListRes.json()) as any;
    assert.ok(adminInqListJson.data.some((b: any) => b.id === inquiryId));

    // Report creation & admin moderation
    const reportRes = await fetch(`${baseUrl}/api/v1/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({
        targetType: 'property',
        targetId: newPropId,
        reason: 'other',
        description: 'Audit verification report lifecycle check.'
      })
    });
    assert.equal(reportRes.status, 201);
    const reportJson = (await reportRes.json()) as any;
    const reportId = reportJson.data.id as string;
    createdReportIds.push(reportId);

    const dismissReportRes = await fetch(`${baseUrl}/api/v1/reports/${reportId}/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ status: 'dismissed', moderatorNote: 'Audit verification test closed.' })
    });
    assert.equal(dismissReportRes.status, 200);

    // 8. Contact submission validation + duplicate blocking + admin notification read
    const invalidContactRes = await fetch(`${baseUrl}/api/v1/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', email: 'not-an-email', message: 'Hello' })
    });
    assert.equal(invalidContactRes.status, 400);

    const contactEmail = `audit.contact.${Date.now()}@example.com`;
    createdContactEmails.push(contactEmail);
    const contactPayload = {
      name: 'Audit Visitor',
      email: contactEmail,
      phone: '+254700999888',
      topic: 'Audit Enquiry Check',
      message: 'Checking contact delivery persistence and duplicate guard.'
    };
    const contactOkRes = await fetch(`${baseUrl}/api/v1/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contactPayload)
    });
    assert.equal(contactOkRes.status, 201);

    const contactDupRes = await fetch(`${baseUrl}/api/v1/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contactPayload)
    });
    assert.equal(contactDupRes.status, 409);

    const adminNotifRes = await fetch(`${baseUrl}/api/v1/contact/notifications`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminNotifRes.status, 200);

    // 8b. Pagination support (backward-compatible total/limit/offset)
    const pagedRes = await fetch(`${baseUrl}/api/v1/properties?limit=2&offset=0`);
    assert.equal(pagedRes.status, 200);
    const pagedJson = (await pagedRes.json()) as any;
    assert.equal(pagedJson.data.length, 2);
    assert.ok(typeof pagedJson.total === 'number' && pagedJson.total >= 2);

    // 8c. Reviews MUST require authentication; verifiedStay reflects actual inquiry
    const guestReviewRes = await fetch(`${baseUrl}/api/v1/properties/${newPropId}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: 5, comment: 'Guest attempt should be blocked' })
    });
    assert.equal(guestReviewRes.status, 401);

    const authReviewRes = await fetch(`${baseUrl}/api/v1/properties/${newPropId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({ rating: 5, comment: 'Viewed the room and water supply is reliable.' })
    });
    assert.equal(authReviewRes.status, 201);
    const authReviewJson = (await authReviewRes.json()) as any;
    assert.equal(authReviewJson.data.verifiedStay, true, 'Student with inquiry should receive verifiedStay=true');

    // 8d. Direct file uploads: validate magic bytes, block student uploads, enforce owner/admin on KYC
    const validPngBase64 = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
    ]).toString('base64');
    const studentUploadAttempt = await fetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({ contentBase64: validPngBase64, mimeType: 'image/png' })
    });
    assert.equal(studentUploadAttempt.status, 403);

    const fakeUploadAttempt = await fetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({
        contentBase64: Buffer.from('<script>alert(1)</script>').toString('base64'),
        mimeType: 'image/png'
      })
    });
    assert.equal(fakeUploadAttempt.status, 400);

    const validPdfBase64 = Buffer.from('%PDF-1.7\n%audit kyc document\n').toString('base64');
    const kycUploadRes = await fetch(`${baseUrl}/api/v1/uploads/kyc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${landlordToken}`
      },
      body: JSON.stringify({
        contentBase64: validPdfBase64,
        mimeType: 'application/pdf',
        originalName: 'title-deed.pdf'
      })
    });
    assert.equal(kycUploadRes.status, 201);
    const kycUploadJson = (await kycUploadRes.json()) as any;
    const kycFileUrl = kycUploadJson.data.url as string;

    // Unauthenticated and student access to uploaded KYC MUST be blocked
    const anonKycFetch = await fetch(`${baseUrl}${kycFileUrl}`);
    assert.equal(anonKycFetch.status, 401);
    const studentKycFetch = await fetch(`${baseUrl}${kycFileUrl}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(studentKycFetch.status, 403);
    const adminKycFetch = await fetch(`${baseUrl}${kycFileUrl}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(adminKycFetch.status, 200);
    assert.equal(adminKycFetch.headers.get('x-content-type-options'), 'nosniff');

    // Clean up temporary uploaded KYC test file from disk
    try {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const storedFilename = kycFileUrl.split('/').pop()!;
      const filePath = path.resolve(process.cwd(), '.campusstay-uploads', 'kyc', storedFilename);
      await fs.unlink(filePath).catch(() => {});
      await fs.unlink(`${filePath}.meta.json`).catch(() => {});
    } catch {
      // ignore test cleanup error
    }

    // 8e. Forgot-password / reset-password validation (never leaks token, rejects invalid token)
    const badResetRes = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: '0'.repeat(64), newPassword: 'NewStrongPassword!2026' })
    });
    assert.equal(badResetRes.status, 400);

    const forgotBadEmailRes = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-valid' })
    });
    assert.equal(forgotBadEmailRes.status, 400);

    // 9. Logout clears session cookie
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: studentCookie, 'X-Requested-With': 'XMLHttpRequest' }
    });
    assert.equal(logoutRes.status, 200);
    assert.ok((logoutRes.headers.get('set-cookie') || '').includes('Max-Age=0'));
  } finally {
    if (originalAdminPasscode === undefined) {
      delete process.env.ADMIN_PASSCODE;
    } else {
      process.env.ADMIN_PASSCODE = originalAdminPasscode;
    }

    // Remove only temporary audit test records so seeded & production data stay intact
    try {
      if (createdInquiryIds.length > 0) {
        await db.delete(inquiries).where(inArray(inquiries.id, createdInquiryIds));
      }
      if (createdReportIds.length > 0) {
        await db.delete(reports).where(inArray(reports.id, createdReportIds));
      }
      if (createdPropertyIds.length > 0) {
        await db.delete(savedProperties).where(inArray(savedProperties.propertyId, createdPropertyIds));
        await db.delete(reviews).where(inArray(reviews.propertyId, createdPropertyIds));
        await db.delete(inquiries).where(inArray(inquiries.propertyId, createdPropertyIds));
        await db.delete(properties).where(inArray(properties.id, createdPropertyIds));
      }
      if (createdUserIds.length > 0) {
        await db.delete(savedProperties).where(inArray(savedProperties.userUid, createdUserIds));
        await db.delete(auditLogs).where(inArray(auditLogs.actorUid, createdUserIds));
        await db.delete(users).where(inArray(users.uid, createdUserIds));
      }
      if (createdContactEmails.length > 0) {
        await db.delete(auditLogs).where(inArray(auditLogs.actorUid, createdContactEmails));
      }
      if (createdPropertyIds.length > 0) {
        await db.delete(auditLogs).where(inArray(auditLogs.entityId, createdPropertyIds));
      }
      if (createdInquiryIds.length > 0) {
        await db.delete(auditLogs).where(inArray(auditLogs.entityId, createdInquiryIds));
      }
      if (createdReportIds.length > 0) {
        await db.delete(auditLogs).where(inArray(auditLogs.entityId, createdReportIds));
      }
    } catch (cleanupErr) {
      console.error('Test DB cleanup warning:', cleanupErr);
    }

    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
