const LEGACY_ASSET_PREFIX = '/src/assets/images/';
const RELATIVE_LEGACY_ASSET_PREFIX = 'src/assets/images/';

export function isSafeHttpOrAssetUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  if (trimmed.startsWith('/images/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith(LEGACY_ASSET_PREFIX)) {
    return `/images/${trimmed.slice(LEGACY_ASSET_PREFIX.length)}`;
  }

  if (trimmed.startsWith(RELATIVE_LEGACY_ASSET_PREFIX)) {
    return `/images/${trimmed.slice(RELATIVE_LEGACY_ASSET_PREFIX.length)}`;
  }

  if (!isSafeHttpOrAssetUrl(trimmed)) {
    return undefined;
  }

  return trimmed;
}

export function normalizeAssetUrlOrFallback(url: string | null | undefined, fallback: string): string {
  return normalizeAssetUrl(url) || fallback;
}
