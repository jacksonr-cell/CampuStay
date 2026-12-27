import path from 'node:path';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadKind = 'image' | 'kyc';

export type UploadValidationResult =
  | { ok: true; ext: 'jpg' | 'png' | 'webp' | 'pdf'; mime: string }
  | { ok: false; error: string };

const IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const KYC_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);

const SAFE_STORED_FILENAME_REGEX = /^[a-f0-9]{24,64}\.(jpg|png|webp|pdf)$/;

function detectMagicType(buffer: Buffer): { ext: 'jpg' | 'png' | 'webp' | 'pdf'; mime: string } | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  return null;
}

export function validateAndDetectUpload(
  buffer: Buffer,
  declaredMime: string,
  kind: UploadKind
): UploadValidationResult {
  if (!buffer || buffer.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'File exceeds the 5 MB upload limit.' };
  }

  const normalizedMime = String(declaredMime || '').trim().toLowerCase();
  const allowedMimes = kind === 'kyc' ? KYC_MIMES : IMAGE_MIMES;
  if (!allowedMimes.has(normalizedMime)) {
    return {
      ok: false,
      error:
        kind === 'kyc'
          ? 'KYC documents must be a PDF, JPG, PNG, or WebP file.'
          : 'Property photos must be a JPG, PNG, or WebP image.'
    };
  }

  const detected = detectMagicType(buffer);
  if (!detected) {
    return {
      ok: false,
      error: 'Unsupported or corrupted file content. Please upload a valid image or PDF.'
    };
  }
  if (kind === 'image' && detected.ext === 'pdf') {
    return { ok: false, error: 'Property photos must be JPG, PNG, or WebP images.' };
  }

  const expectedMime = normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime;
  if (detected.mime !== expectedMime) {
    return {
      ok: false,
      error: 'File content does not match the declared file type.'
    };
  }

  return { ok: true, ext: detected.ext, mime: detected.mime };
}

export function isValidStoredUploadFilename(filename: string): boolean {
  return SAFE_STORED_FILENAME_REGEX.test(filename);
}

export function resolveSafeUploadPath(baseDir: string, filename: string): string | null {
  if (!isValidStoredUploadFilename(filename)) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}
