import type { PropertyFilterParams, PropertyType } from '../types.ts';
import type { NavTab } from '../components/Navbar.tsx';
import type { ExploreViewMode } from '../components/ExploreScrollGallery.tsx';

export const ALLOWED_TABS: readonly NavTab[] = [
  'home',
  'explore',
  'about',
  'features',
  'contact',
  'landlord',
  'admin',
  'saved'
];

export const ALLOWED_VIEW_MODES: readonly ExploreViewMode[] = [
  'scenes',
  'grid',
  'map',
  'universities'
];

export const ALLOWED_PROPERTY_TYPES: readonly (PropertyType | 'all')[] = [
  'all',
  'hostel',
  'apartment',
  'studio',
  'shared_room',
  'private_room',
  'bedsitter'
];

export const ALLOWED_SORT_BY = ['newest', 'price_asc', 'price_desc', 'distance', 'rating'] as const;

export interface UrlAppState {
  tab: NavTab;
  viewMode: ExploreViewMode;
  propertyId: string | null;
  resetToken: string | null;
  filters: PropertyFilterParams;
}

export function parseUrlState(search: string): UrlAppState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const rawTab = params.get('tab') as NavTab | null;
  const tab: NavTab = rawTab && ALLOWED_TABS.includes(rawTab) ? rawTab : 'home';

  const rawView = params.get('view') as ExploreViewMode | null;
  const viewMode: ExploreViewMode =
    rawView && ALLOWED_VIEW_MODES.includes(rawView) ? rawView : 'scenes';

  const rawType = params.get('type') as (PropertyType | 'all') | null;
  const propertyType: PropertyType | 'all' =
    rawType && ALLOWED_PROPERTY_TYPES.includes(rawType) ? rawType : 'all';

  const rawSort = params.get('sort') as PropertyFilterParams['sortBy'] | undefined;
  const sortBy: PropertyFilterParams['sortBy'] =
    rawSort && (ALLOWED_SORT_BY as readonly string[]).includes(rawSort) ? rawSort : 'newest';

  const maxPriceRaw = params.get('maxPrice');
  const maxPriceNum = maxPriceRaw ? Number(maxPriceRaw) : NaN;
  const maxPrice =
    Number.isFinite(maxPriceNum) && maxPriceNum > 0 && maxPriceNum <= 5_000_000
      ? Math.round(maxPriceNum)
      : undefined;

  const rawAmenities = params.get('amenities');
  const amenities = rawAmenities
    ? rawAmenities
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0 && a.length <= 40)
        .slice(0, 12)
    : [];

  const propertyIdRaw = params.get('property')?.trim() || '';
  const propertyId = /^[a-zA-Z0-9_-]{3,80}$/.test(propertyIdRaw) ? propertyIdRaw : null;

  const resetTokenRaw = params.get('resetToken')?.trim() || '';
  const resetToken = /^[a-fA-F0-9]{32,128}$/.test(resetTokenRaw) ? resetTokenRaw : null;

  const cleanStr = (key: string, maxLen = 80): string | undefined => {
    const val = params.get(key)?.trim();
    return val ? val.slice(0, maxLen) : undefined;
  };

  return {
    tab,
    viewMode,
    propertyId,
    resetToken,
    filters: {
      universityId: cleanStr('uni'),
      campusId: cleanStr('campus'),
      county: cleanStr('county'),
      area: cleanStr('area'),
      city: cleanStr('city'),
      propertyType,
      maxPrice,
      verifiedOnly: params.get('verified') === 'true' ? true : undefined,
      availableOnly: params.get('available') === 'true' ? true : undefined,
      searchQuery: cleanStr('q', 120),
      sortBy,
      amenities
    }
  };
}

export function serializeUrlState(state: {
  tab: NavTab;
  viewMode: ExploreViewMode;
  propertyId: string | null;
  filters: PropertyFilterParams;
}): string {
  const params = new URLSearchParams();

  if (state.tab !== 'home') {
    params.set('tab', state.tab);
  }
  if (state.tab === 'explore' && state.viewMode !== 'scenes') {
    params.set('view', state.viewMode);
  }
  if (state.propertyId && /^[a-zA-Z0-9_-]{3,80}$/.test(state.propertyId)) {
    params.set('property', state.propertyId);
  }

  const f = state.filters;
  if (state.tab === 'explore' || state.propertyId) {
    if (f.universityId) params.set('uni', f.universityId);
    if (f.campusId) params.set('campus', f.campusId);
    if (f.county && f.county !== 'all') params.set('county', f.county);
    if (f.area) params.set('area', f.area);
    if (f.city) params.set('city', f.city);
    if (f.propertyType && f.propertyType !== 'all') params.set('type', f.propertyType);
    if (f.maxPrice && f.maxPrice > 0) params.set('maxPrice', String(Math.round(f.maxPrice)));
    if (f.verifiedOnly) params.set('verified', 'true');
    if (f.availableOnly) params.set('available', 'true');
    if (f.searchQuery?.trim()) params.set('q', f.searchQuery.trim().slice(0, 120));
    if (f.sortBy && f.sortBy !== 'newest') params.set('sort', f.sortBy);
    if (f.amenities && f.amenities.length > 0) {
      params.set('amenities', f.amenities.slice(0, 12).join(','));
    }
  }

  const qs = params.toString();
  return qs ? `?${qs}` : '/';
}

const TAB_TITLES: Record<NavTab, string> = {
  home: 'CampusStay | Verified Kenyan Student Accommodation',
  explore: 'Explore Verified Student Housing | CampusStay',
  about: 'About CampusStay | Student Housing Platform Kenya',
  features: 'Features & Safety | CampusStay',
  contact: 'Contact Verification Desk | CampusStay',
  landlord: 'Landlord Portal | CampusStay',
  admin: 'Admin Moderation Console | CampusStay',
  saved: 'Saved Stays & Applications | CampusStay'
};

export function getDocumentTitle(tab: NavTab, openPropertyTitle?: string | null): string {
  if (openPropertyTitle && openPropertyTitle.trim()) {
    return `${openPropertyTitle.trim()} | CampusStay`;
  }
  return TAB_TITLES[tab] || TAB_TITLES.home;
}
