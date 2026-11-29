import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  GraduationCap,
  Heart,
  LayoutGrid,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  MoreHorizontal,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X
} from 'lucide-react';
import type { Property, PropertyFilterParams, PropertyType, University } from '../types.ts';
import { PropertyCard } from './PropertyCard.tsx';
import { InteractiveMapExplorer } from './InteractiveMapExplorer.tsx';
import { UniversitiesView } from './UniversitiesView.tsx';
import { KENYA_COUNTIES } from '../data/kenyaUniversities.ts';
import { normalizeAssetUrl } from '../utils/assetUrl.ts';

export type ExploreViewMode = 'grid' | 'scenes' | 'map' | 'universities';

interface ExploreScrollGalleryProps {
  universities: University[];
  properties: Property[];
  allProperties?: Property[];
  filters: PropertyFilterParams;
  savedPropertyIds: Set<string>;
  viewMode: ExploreViewMode;
  gridColumns: 2 | 3 | 4;
  galleryIndex: number;
  loading: boolean;
  onGalleryIndexChange: (index: number) => void;
  onFilterChange: (newFilters: Partial<PropertyFilterParams>) => void;
  onResetFilters: () => void;
  onViewModeChange: (mode: ExploreViewMode) => void;
  onToggleSave: (propertyId: string) => void;
  onOpenProperty: (property: Property) => void;
  onBrowseAbout?: () => void;
  onOpenConcierge?: () => void;
  onNavigateLandlord?: () => void;
}

const PAGE_BATCH = 24;

const TYPE_LABELS: Record<string, string> = {
  studio: 'Studio Unit',
  bedsitter: 'Bedsitter',
  apartment: '1-Bedroom Apt',
  shared_room: 'Shared Hostel',
  hostel: 'Hostel Wing',
  private_room: 'Private Room'
};

export const ExploreScrollGallery: React.FC<ExploreScrollGalleryProps> = ({
  universities,
  properties,
  allProperties,
  filters,
  savedPropertyIds,
  viewMode,
  gridColumns,
  galleryIndex,
  loading,
  onGalleryIndexChange,
  onFilterChange,
  onResetFilters,
  onViewModeChange,
  onToggleSave,
  onOpenProperty,
  onBrowseAbout,
  onOpenConcierge,
  onNavigateLandlord
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showQuickPopover, setShowQuickPopover] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [viewportTier, setViewportTier] = useState<'phone' | 'tablet' | 'desktop'>('desktop');

  const dragStartXRef = React.useRef<number | null>(null);
  const dragStartYRef = React.useRef<number | null>(null);
  const dragStartTimeRef = React.useRef<number>(0);
  const gestureAxisRef = React.useRef<'horizontal' | 'vertical' | null>(null);
  const dragOffsetRef = React.useRef(0);
  const didSwipeRef = React.useRef(false);
  const wheelLockUntilRef = React.useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateTier = () => {
      const w = window.innerWidth;
      setViewportTier(w < 640 ? 'phone' : w < 1024 ? 'tablet' : 'desktop');
    };
    updateTier();
    window.addEventListener('resize', updateTier, { passive: true });
    return () => window.removeEventListener('resize', updateTier);
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_BATCH);
  }, [
    filters.county,
    filters.universityId,
    filters.campusId,
    filters.area,
    filters.propertyType,
    filters.maxPrice,
    filters.searchQuery,
    filters.verifiedOnly,
    filters.availableOnly
  ]);

  const safeIndex = useMemo(() => {
    if (properties.length === 0) return 0;
    return Math.min(Math.max(galleryIndex, 0), properties.length - 1);
  }, [galleryIndex, properties.length]);

  useEffect(() => {
    if (galleryIndex !== safeIndex) {
      onGalleryIndexChange(safeIndex);
    }
  }, [galleryIndex, safeIndex, onGalleryIndexChange]);

  useEffect(() => {
    setShowQuickPopover(false);
  }, [safeIndex, viewMode]);

  useEffect(() => {
    if (viewMode !== 'scenes' || properties.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onGalleryIndexChange((safeIndex + 1) % properties.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onGalleryIndexChange((safeIndex - 1 + properties.length) % properties.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, properties.length, safeIndex, onGalleryIndexChange]);

  const scopedUniversities = useMemo(() => {
    if (!filters.county || filters.county === 'all') return universities;
    const needle = filters.county.toLowerCase().trim();
    return universities.filter((u) => u.county.toLowerCase().trim() === needle);
  }, [universities, filters.county]);

  const selectedUniversity = useMemo(
    () => universities.find((u) => u.id === filters.universityId) || null,
    [universities, filters.universityId]
  );

  const availableAreas = useMemo(() => {
    if (selectedUniversity) {
      return selectedUniversity.accommodationAreas || [];
    }
    if (filters.county && filters.county !== 'all') {
      return scopedUniversities.flatMap((u) => u.accommodationAreas || []);
    }
    return [];
  }, [selectedUniversity, scopedUniversities, filters.county]);

  const visibleProperties = useMemo(
    () => properties.slice(0, visibleCount),
    [properties, visibleCount]
  );

  const hasActiveFilters = Boolean(
    filters.searchQuery ||
      (filters.county && filters.county !== 'all') ||
      filters.area ||
      filters.universityId ||
      filters.maxPrice ||
      filters.verifiedOnly ||
      filters.availableOnly ||
      (filters.propertyType && filters.propertyType !== 'all') ||
      (filters.amenities && filters.amenities.length > 0)
  );

  const scopeTitle = useMemo(() => {
    const parts: string[] = [];
    if (filters.county && filters.county !== 'all') parts.push(`${filters.county}`);
    if (selectedUniversity) parts.push(selectedUniversity.shortName);
    if (filters.area) parts.push(filters.area);
    if (parts.length === 0) return 'CampusStay · All 47 Counties';
    return parts.join(' · ');
  }, [filters.county, filters.area, selectedUniversity]);

  const activeProperty = properties[safeIndex] || null;

  const handlePrev = () => {
    if (properties.length === 0) return;
    onGalleryIndexChange((safeIndex - 1 + properties.length) % properties.length);
  };

  const handleNext = () => {
    if (properties.length === 0) return;
    onGalleryIndexChange((safeIndex + 1) % properties.length);
  };

  const handleSelectUniversity = (uniId: string, campId?: string, areaName?: string) => {
    const matchedUni = universities.find((u) => u.id === uniId);
    onFilterChange({
      county: matchedUni?.county,
      searchQuery: undefined,
      universityId: uniId,
      campusId: campId,
      area: areaName
    });
    onGalleryIndexChange(0);
    onViewModeChange('scenes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select')) return;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartTimeRef.current = Date.now();
    gestureAxisRef.current = null;
    dragOffsetRef.current = 0;
    didSwipeRef.current = false;
    setIsDraggingStage(true);
    setDragOffsetPx(0);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    if (gestureAxisRef.current === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      gestureAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
    }

    if (gestureAxisRef.current === 'vertical') return;

    if (Math.abs(dx) > 8) {
      didSwipeRef.current = true;
    }
    const maxRange = viewportTier === 'phone' ? 190 : 230;
    const clamped = Math.max(-maxRange, Math.min(maxRange, dx));
    dragOffsetRef.current = clamped;
    setDragOffsetPx(clamped);
  };

  const handleStagePointerEnd = () => {
    if (dragStartXRef.current === null) return;
    const delta = dragOffsetRef.current;
    const elapsed = Math.max(16, Date.now() - dragStartTimeRef.current);
    const velocity = delta / elapsed;
    const swipeThreshold = viewportTier === 'phone' ? 36 : 45;

    if (gestureAxisRef.current !== 'vertical') {
      if (delta <= -swipeThreshold || velocity <= -0.32) {
        handleNext();
      } else if (delta >= swipeThreshold || velocity >= 0.32) {
        handlePrev();
      }
    }

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    gestureAxisRef.current = null;
    dragOffsetRef.current = 0;
    setIsDraggingStage(false);
    setDragOffsetPx(0);
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 60);
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (filtersOpen || properties.length <= 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, select, textarea')) return;
    // Respond strictly to side-to-side horizontal scroll, never vertical up/down scroll
    if (Math.abs(e.deltaX) < 20 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const now = Date.now();
    if (now < wheelLockUntilRef.current) return;
    wheelLockUntilRef.current = now + 260;
    if (e.deltaX > 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  const gridColClass =
    gridColumns === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : gridColumns === 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  // Reusable Filter Controls Body (used in Grid/Map Sidebar and Showcase Popdown)
  const renderFilterInputs = (compact = false) => (
    <div className={compact ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end' : 'space-y-4'}>
      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-search-input"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          Search
        </label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#B8B1A5] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="explore-search-input"
            type="text"
            aria-label="Search estate, town, or university"
            value={filters.searchQuery || ''}
            onChange={(e) => {
              onFilterChange({ searchQuery: e.target.value || undefined });
              onGalleryIndexChange(0);
            }}
            placeholder="Estate, county, uni..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]/70"
          />
        </div>
      </div>

      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-county-select"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          County (47)
        </label>
        <select
          id="explore-county-select"
          aria-label="Filter by Kenyan county"
          value={filters.county || 'all'}
          onChange={(e) => {
            const nextCounty = e.target.value === 'all' ? undefined : e.target.value;
            onFilterChange({
              county: nextCounty,
              universityId: undefined,
              campusId: undefined,
              area: undefined
            });
            onGalleryIndexChange(0);
          }}
          className="w-full px-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]/70"
        >
          <option value="all">All 47 Counties</option>
          {KENYA_COUNTIES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </select>
      </div>

      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-uni-select"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          University
        </label>
        <select
          id="explore-uni-select"
          aria-label="Filter by university"
          value={filters.universityId || ''}
          onChange={(e) => {
            onFilterChange({
              universityId: e.target.value || undefined,
              campusId: undefined,
              area: undefined
            });
            onGalleryIndexChange(0);
          }}
          className="w-full px-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]/70"
        >
          <option value="">
            {filters.county
              ? `In ${filters.county} (${scopedUniversities.length})`
              : `All Universities (${universities.length || 58})`}
          </option>
          {scopedUniversities.map((u) => (
            <option key={u.id} value={u.id}>
              {u.shortName} · {u.county}
            </option>
          ))}
        </select>
      </div>

      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-area-select"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          Accommodation Area
        </label>
        {availableAreas.length > 0 ? (
          <select
            id="explore-area-select"
            aria-label="Filter by local accommodation area"
            value={filters.area || ''}
            onChange={(e) => {
              onFilterChange({ area: e.target.value || undefined });
              onGalleryIndexChange(0);
            }}
            className="w-full px-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]/70"
          >
            <option value="">All Areas ({availableAreas.length})</option>
            {availableAreas.map((area) => (
              <option key={area.name} value={area.name}>
                {area.name} ({area.walkingMinutes}m · KES {(area.minRent / 1000).toFixed(1)}k+)
              </option>
            ))}
          </select>
        ) : (
          <input
            id="explore-area-select"
            type="text"
            aria-label="Filter by local accommodation area"
            value={filters.area || ''}
            onChange={(e) => {
              onFilterChange({ area: e.target.value || undefined });
              onGalleryIndexChange(0);
            }}
            placeholder="Type area name..."
            className="w-full px-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]/70"
          />
        )}
      </div>

      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-type-select"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          Room Type
        </label>
        <select
          id="explore-type-select"
          aria-label="Filter by room type"
          value={filters.propertyType || 'all'}
          onChange={(e) => {
            onFilterChange({
              propertyType: (e.target.value as PropertyType | 'all') || 'all'
            });
            onGalleryIndexChange(0);
          }}
          className="w-full px-3 py-2 text-xs bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]/70"
        >
          <option value="all">All Room Types</option>
          <option value="bedsitter">Bedsitter</option>
          <option value="studio">Studio</option>
          <option value="apartment">1-Bedroom</option>
          <option value="shared_room">Shared Hostel</option>
          <option value="hostel">Hostel Wing</option>
          <option value="private_room">Private Room</option>
        </select>
      </div>

      <div className={compact ? '' : 'space-y-1.5'}>
        <label
          htmlFor="explore-max-kes"
          className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#B8B1A5] mb-1"
        >
          Max Rent (KES)
        </label>
        <input
          id="explore-max-kes"
          type="number"
          min="0"
          step="500"
          aria-label="Max monthly rent in KES"
          value={filters.maxPrice || ''}
          onChange={(e) => {
            onFilterChange({
              maxPrice: e.target.value ? Number(e.target.value) : undefined
            });
            onGalleryIndexChange(0);
          }}
          placeholder="e.g. 12000"
          className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#1A1C18]/55 border border-[#F4EFE6]/[0.07] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]/70"
        />
      </div>

      {!compact && (
        <div className="pt-2 border-t border-[#F4EFE6]/12 space-y-2">
          <label className="flex items-center gap-2 text-xs text-[#F4EFE6] cursor-pointer">
            <input
              type="checkbox"
              checked={!!filters.verifiedOnly}
              onChange={(e) => {
                onFilterChange({ verifiedOnly: e.target.checked });
                onGalleryIndexChange(0);
              }}
              className="rounded accent-[#C9894B] w-3.5 h-3.5"
            />
            <span>Verified Landlords Only</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#F4EFE6] cursor-pointer">
            <input
              type="checkbox"
              checked={!!filters.availableOnly}
              onChange={(e) => {
                onFilterChange({ availableOnly: e.target.checked });
                onGalleryIndexChange(0);
              }}
              className="rounded accent-[#C9894B] w-3.5 h-3.5"
            />
            <span>Vacant Rooms Only</span>
          </label>
        </div>
      )}
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════════
     MODE A: CINEMATIC 3D PERSPECTIVE VIEWING (Default Explore Experience)
  ════════════════════════════════════════════════════════════════════════ */
  if (viewMode === 'scenes') {
    const coverflowOffsets = [-3, -2, -1, 0, 1, 2, 3];
    const seenIds = new Set<string>();
    const windowCards =
      properties.length > 0
        ? coverflowOffsets
            .map((offset) => {
              if (properties.length === 1 && offset !== 0) return null;
              if (properties.length <= 3 && Math.abs(offset) >= 2) return null;
              if (properties.length < 7 && Math.abs(offset) === 3) return null;
              const targetIdx = (safeIndex + offset + properties.length) % properties.length;
              const property = properties[targetIdx];
              if (!property || seenIds.has(property.id)) return null;
              seenIds.add(property.id);
              return { offset, targetIdx, property };
            })
            .filter(
              (item): item is { offset: number; targetIdx: number; property: Property } =>
                Boolean(item)
            )
        : [];

    const activeImg =
      normalizeAssetUrl(activeProperty?.images.find((i) => i.isPrimary)?.url) ||
      normalizeAssetUrl(activeProperty?.images[0]?.url) ||
      '/images/uni_strathmore_madaraka_1793557834954.jpg';

    const activeSaved = activeProperty ? savedPropertyIds.has(activeProperty.id) : false;

    return (
      <section
        id="explore-gallery"
        onWheel={handleStageWheel}
        aria-label="CampusStay Cinematic Housing Explorer"
        className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#1A1C18] text-[#F4EFE6] pt-24 pb-8 px-4 sm:px-8"
      >
        {/* Atmospheric Studio Lounge Backdrop */}
        <img
          src="/images/explore_cinematic_lounge_backdrop_1795796638715.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80 select-none pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(26,28,24,0.34) 0%, rgba(18,20,17,0.82) 100%)'
          }}
        />

        {/* Top Floating Frosted Glass Explorer Chrome */}
        <div className="relative z-30 max-w-4xl w-full mx-auto space-y-3">
          <div className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2 rounded-full bg-[#242722]/55 backdrop-blur-2xl border border-[#F4EFE6]/[0.08] shadow-[0_18px_45px_rgba(0,0,0,0.38)]">
            {/* Left Group: Grid Toggle + Prev/Next */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                title="Switch to Grid Directory"
                aria-label="Switch to Grid view"
                className="w-8 h-8 rounded-full bg-[#1A1C18]/40 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] flex items-center justify-center transition-colors cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePrev}
                disabled={properties.length <= 1}
                aria-label="Previous accommodation"
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#1A1C18]/40 hover:bg-[#F4EFE6]/20 text-[#F4EFE6] disabled:opacity-35 items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={properties.length <= 1}
                aria-label="Next accommodation"
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#1A1C18]/40 hover:bg-[#F4EFE6]/20 text-[#F4EFE6] disabled:opacity-35 items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Center Scope Trigger */}
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className="flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 rounded-full hover:bg-[#F4EFE6]/10 transition-colors cursor-pointer text-xs sm:text-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
              <span className="font-medium text-[#F4EFE6] truncate">
                {viewportTier === 'phone' && scopeTitle === 'CampusStay · All 47 Counties'
                  ? 'All 47 Counties'
                  : scopeTitle}
              </span>
              <span className="font-mono text-[11px] text-[#B8B1A5] tabular-nums shrink-0">
                ({properties.length})
              </span>
            </button>

            {/* Right Group: Universities + Map + Filter Drawer Trigger */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onViewModeChange('universities')}
                title="Browse 47 Counties & Universities"
                aria-label="Browse 47 Counties and Universities"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A1C18]/40 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] border border-[#F4EFE6]/[0.08] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#C9894B]" />
                <span>Universities</span>
              </button>

              <button
                type="button"
                onClick={() => onViewModeChange('map')}
                title="Open Interactive Campus Map"
                aria-label="Open Interactive Campus Map"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#1A1C18]/40 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] border border-[#F4EFE6]/[0.08] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Map</span>
              </button>

              <button
                type="button"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
                aria-label="Toggle county and area filters"
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  filtersOpen || hasActiveFilters
                    ? 'bg-[#C9894B] text-[#1A1C18] border-[#C9894B]'
                    : 'bg-[#1A1C18]/40 text-[#F4EFE6] border-[#F4EFE6]/[0.08] hover:border-[#F4EFE6]/35'
                }`}
              >
                Filters
              </button>
            </div>
          </div>

          {/* Expandable Frosted Filter Drawer */}
          {filtersOpen && (
            <div className="animate-ops-enter bg-[#1E211C]/75 backdrop-blur-2xl border border-[#F4EFE6]/[0.08] rounded-3xl p-4 sm:p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-[#F4EFE6]/[0.06] pb-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#C9894B] font-semibold">
                  Filter Across 47 Counties & 207 Campus Areas
                </span>
                <div className="flex items-center gap-3">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetFilters();
                        onGalleryIndexChange(0);
                      }}
                      className="text-xs font-mono text-[#C9894B] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    aria-label="Close filters"
                    className="p-1 text-[#B8B1A5] hover:text-[#F4EFE6] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {renderFilterInputs(true)}
            </div>
          )}
        </div>

        {/* Center Spatial Stage: Left Vertical Rail + 5-Card 3D Coverflow */}
        <div className="relative z-20 flex-1 flex items-center justify-center my-6">
          {/* Left Floating Vertical Glass Pill (Explore Tools + Moved Page Actions) */}
          <div className="hidden md:flex flex-col gap-2 p-1.5 rounded-full bg-[#242722]/55 backdrop-blur-xl border border-[#F4EFE6]/[0.08] shadow-xl absolute left-2 lg:left-6 z-30">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              title="Toggle County & Area Filters"
              aria-label="Toggle County and Area Filters"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                filtersOpen
                  ? 'bg-[#F4EFE6] text-[#1A1C18]'
                  : 'text-[#F4EFE6]/85 hover:bg-[#F4EFE6]/15'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!activeProperty}
              onClick={() => activeProperty && onToggleSave(activeProperty.id)}
              title={activeSaved ? 'Remove from saved homes' : 'Save active accommodation'}
              aria-label={activeSaved ? 'Remove from saved homes' : 'Save active accommodation'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                activeSaved
                  ? 'bg-[#C9894B] text-[#1A1C18]'
                  : 'text-[#F4EFE6]/85 hover:bg-[#F4EFE6]/15'
              }`}
            >
              <Heart className={`w-4 h-4 ${activeSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('map')}
              title="View on Campus Map"
              aria-label="View on Campus Map"
              className="w-9 h-9 rounded-full text-[#F4EFE6]/85 hover:bg-[#F4EFE6]/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
            </button>

            <span className="h-px w-5 mx-auto bg-[#F4EFE6]/15 my-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => onViewModeChange('universities')}
              title="Browse 47 Counties & Universities"
              aria-label="Browse 47 Counties and Universities"
              className="w-9 h-9 rounded-full text-[#F4EFE6]/85 hover:bg-[#F4EFE6] hover:text-[#1A1C18] flex items-center justify-center transition-colors cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
            </button>
            {onBrowseAbout && (
              <button
                type="button"
                onClick={onBrowseAbout}
                title="About CampusStay & Safety"
                aria-label="About CampusStay and Safety"
                className="w-9 h-9 rounded-full text-[#F4EFE6]/85 hover:bg-[#F4EFE6] hover:text-[#1A1C18] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4" />
              </button>
            )}
            {onOpenConcierge && (
              <button
                type="button"
                onClick={onOpenConcierge}
                title="Open CampusStay Housing Concierge"
                aria-label="Open CampusStay Housing Concierge"
                className="w-9 h-9 rounded-full text-[#C9894B] hover:bg-[#C9894B] hover:text-[#1A1C18] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            )}
            {onNavigateLandlord && (
              <button
                type="button"
                onClick={onNavigateLandlord}
                title="List Your Property (Landlord Portal)"
                aria-label="List Your Property (Landlord Portal)"
                className="w-9 h-9 rounded-full text-[#F4EFE6]/85 hover:bg-[#F4EFE6] hover:text-[#1A1C18] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="w-[320px] sm:w-[370px] h-[470px] rounded-[26px] bg-[#242722]/80 border border-[#F4EFE6]/20 animate-pulse flex items-center justify-center text-xs font-mono text-[#B8B1A5]">
              Loading verified residences...
            </div>
          ) : properties.length === 0 ? (
            <div className="max-w-md w-full p-8 text-center rounded-[26px] bg-[#1E211C]/85 backdrop-blur-xl border border-[#F4EFE6]/25 space-y-4">
              <Building2 className="w-10 h-10 text-[#C9894B] mx-auto" />
              <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                No accommodations match these filters
              </h3>
              <p className="text-xs text-[#B8B1A5]">
                Raise your monthly KES ceiling or reset your county, university, or estate filter to browse all verified stays.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-5 py-2.5 rounded-full bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold transition-colors cursor-pointer"
              >
                Show All Verified Stays
              </button>
            </div>
          ) : (
            /* 3D Coverflow Swipe & Scroll Stage */
            <div
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerEnd}
              onPointerCancel={handleStagePointerEnd}
              onPointerLeave={handleStagePointerEnd}
              className={`relative w-full max-w-[1160px] h-[410px] sm:h-[495px] lg:h-[520px] flex items-center justify-center touch-pan-y select-none ${
                isDraggingStage ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{ perspective: viewportTier === 'phone' ? '1200px' : '1600px' }}
            >
              {windowCards.map(({ offset, targetIdx, property }) => {
                const isCenter = offset === 0;
                const isPhone = viewportTier === 'phone';
                const isWingHidden = isPhone ? Math.abs(offset) >= 2 : Math.abs(offset) >= 3;
                const imgUrl =
                  normalizeAssetUrl(property.images.find((i) => i.isPrimary)?.url) ||
                  normalizeAssetUrl(property.images[0]?.url) ||
                  '/images/uni_strathmore_madaraka_1793557834954.jpg';

                const primaryStep = isPhone ? 196 : viewportTier === 'tablet' ? 225 : 258;
                const secondaryStep = isPhone ? 330 : viewportTier === 'tablet' ? 395 : 445;

                const baseTranslateX =
                  offset === 0
                    ? 0
                    : offset === -1
                    ? -primaryStep
                    : offset === 1
                    ? primaryStep
                    : offset === -2
                    ? -secondaryStep
                    : offset === 2
                    ? secondaryStep
                    : offset < 0
                    ? -590
                    : 590;

                const dragRatio = dragOffsetPx / primaryStep;
                const translateX = baseTranslateX + dragOffsetPx * (isCenter ? 0.95 : 0.78);
                const scale =
                  offset === 0
                    ? Math.max(0.86, 1 - Math.abs(dragRatio) * 0.14)
                    : Math.abs(offset) === 1
                    ? isPhone
                      ? 0.82
                      : 0.84
                    : Math.abs(offset) === 2
                    ? 0.7
                    : 0.56;
                const rotateY =
                  (offset === 0 ? 0 : offset < 0 ? (isPhone ? 13 : 16) : isPhone ? -13 : -16) -
                  dragRatio * 10;
                const zIndex =
                  offset === 0
                    ? 30
                    : Math.abs(offset) === 1
                    ? 20
                    : Math.abs(offset) === 2
                    ? 10
                    : 1;
                const opacity =
                  offset === 0
                    ? 1
                    : Math.abs(offset) === 1
                    ? isPhone
                      ? 0.76
                      : 0.92
                    : !isPhone && Math.abs(offset) === 2
                    ? 0.72
                    : 0;
                const imageParallaxX = Math.max(-18, Math.min(18, -dragRatio * 16 + offset * 6));

                return (
                  <article
                    key={property.id}
                    aria-label={
                      isCenter
                        ? `${property.title} active card`
                        : `${property.title} preview`
                    }
                    aria-hidden={isWingHidden}
                    style={{
                      transform: `translate3d(${translateX}px, 0px, 0px) scale(${scale}) rotateY(${rotateY}deg)`,
                      zIndex,
                      opacity,
                      pointerEvents: isWingHidden ? 'none' : 'auto',
                      transitionProperty: 'transform, opacity, box-shadow',
                      transitionDuration: isDraggingStage ? '0ms' : '540ms',
                      transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                    className={`absolute flex flex-col justify-between overflow-hidden rounded-[24px] sm:rounded-[28px] bg-[#1B1D19]/70 backdrop-blur-2xl will-change-transform ${
                      isCenter
                        ? 'w-[min(74vw,292px)] sm:w-[355px] md:w-[385px] h-[410px] sm:h-[495px] lg:h-[520px] border border-[#F4EFE6]/10 shadow-[0_32px_90px_rgba(0,0,0,0.68)]'
                        : `${
                            Math.abs(offset) <= 1 ? 'flex' : 'hidden sm:flex'
                          } w-[min(66vw,264px)] sm:w-[335px] md:w-[360px] h-[378px] sm:h-[470px] lg:h-[500px] border border-[#F4EFE6]/[0.06] shadow-[0_24px_60px_rgba(0,0,0,0.48)]`
                    }`}
                  >
                    {/* Clickable Overlay for Side Preview Cards */}
                    {!isCenter && !isWingHidden && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!didSwipeRef.current) onGalleryIndexChange(targetIdx);
                        }}
                        aria-label={`Focus ${property.title} in ${property.neighborhood}`}
                        className="absolute inset-0 z-30 cursor-pointer bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9894B]"
                      />
                    )}

                    {/* Top Background Image Layer (Full-height on Side Cards, 48% on phone / 56% on tablet+ Center Card) */}
                    <div
                      className={`relative w-full overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isCenter ? 'h-[48%] sm:h-[56%]' : 'h-full'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${property.nearestUniversityName} — ${property.title}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        style={{
                          transform: `translate3d(${imageParallaxX}px, 0, 0) scale(${isCenter ? 1.04 : 1.08})`,
                          transitionDuration: isDraggingStage ? '0ms' : '560ms'
                        }}
                        className="w-full h-full object-cover transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: isCenter
                            ? 'linear-gradient(180deg, rgba(20,22,19,0.28) 0%, rgba(20,22,19,0.05) 45%, rgba(27,29,25,0.96) 100%)'
                            : 'linear-gradient(180deg, rgba(20,22,19,0.08) 25%, rgba(20,22,19,0.9) 100%)'
                        }}
                      />

                      {/* Side Card Compact Caption */}
                      <div
                        className={`absolute bottom-0 inset-x-0 z-10 p-6 space-y-1 transition-opacity duration-300 pointer-events-none ${
                          isCenter ? 'opacity-0' : 'opacity-100'
                        }`}
                      >
                        <h3 className="font-display text-xl font-semibold text-[#F4EFE6] line-clamp-1">
                          {property.neighborhood || property.title}
                        </h3>
                        <p className="text-xs text-[#C8C0B2] truncate">
                          {property.nearestUniversityName}
                        </p>
                        <p className="text-[11px] font-mono text-[#C9894B] font-semibold tabular-nums pt-0.5">
                          KES {property.pricePerMonth.toLocaleString()} / mo
                        </p>
                      </div>

                      {/* Center Card Expand & Quick Menu Controls */}
                      {isCenter && (
                        <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-20">
                          <span className="w-8" aria-hidden="true" />
                          <button
                            type="button"
                            onClick={() => onOpenProperty(property)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1A1C18]/55 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] backdrop-blur-md border border-[#F4EFE6]/20 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>Expand</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowQuickPopover((s) => !s)}
                            aria-label="Toggle quick residence options"
                            className="w-8 h-8 rounded-full bg-[#1A1C18]/55 hover:bg-[#F4EFE6]/25 text-[#F4EFE6] backdrop-blur-md border border-[#F4EFE6]/20 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {isCenter && showQuickPopover && (
                        <div className="absolute top-14 right-3.5 z-30 w-52 rounded-2xl bg-[#1A1C18]/90 backdrop-blur-xl border border-[#F4EFE6]/12 p-2 shadow-2xl space-y-1 text-xs">
                          <button
                            type="button"
                            onClick={() => onOpenProperty(property)}
                            className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#2E322B] text-[#F4EFE6] cursor-pointer"
                          >
                            Full Details & Inquiry
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowQuickPopover(false);
                              onViewModeChange('map');
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#2E322B] text-[#F4EFE6] flex items-center justify-between cursor-pointer"
                          >
                            <span>Locate on Campus Map</span>
                            <MapPin className="w-3 h-3 text-[#C9894B]" />
                          </button>
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${property.latitude},${property.longitude}&travelmode=walking`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-[#2E322B] text-[#C9894B] flex items-center justify-between"
                          >
                            <span>Walking Directions</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Lower Frosted Details Panel (Active Center Card Only) */}
                    {isCenter && (
                      <div className="relative z-10 flex-1 px-4 sm:px-6 pb-4 sm:pb-5 pt-1 flex flex-col justify-between bg-gradient-to-b from-[#1B1D19]/95 to-[#161814]/95">
                        <div className="space-y-1.5 sm:space-y-2">
                          <div className="flex items-baseline justify-between gap-2.5 sm:gap-3">
                            <h3
                              onClick={() => {
                                if (!didSwipeRef.current) onOpenProperty(property);
                              }}
                              className="font-display text-lg sm:text-2xl font-semibold text-[#F4EFE6] leading-tight line-clamp-2 sm:line-clamp-1 cursor-pointer hover:text-[#C9894B] transition-colors"
                            >
                              {property.title}
                            </h3>
                            <span className="font-mono text-[11px] sm:text-xs text-[#B8B1A5] tabular-nums shrink-0">
                              {safeIndex + 1}/{properties.length}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#C9894B]">
                            <span className="font-bold tabular-nums">
                              KES {property.pricePerMonth.toLocaleString()}/mo
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{TYPE_LABELS[property.propertyType] || property.propertyType}</span>
                            {property.isVerified && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#4ADE80] inline-flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>Verified</span>
                                </span>
                              </>
                            )}
                          </div>

                          <p className="text-xs text-[#F4EFE6]/80 leading-relaxed line-clamp-2 sm:line-clamp-3">
                            {property.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#F4EFE6]/[0.08] text-[11px] text-[#B8B1A5] space-y-0.5">
                          <p className="flex items-center gap-1.5 text-[#F4EFE6]/90 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
                            <span className="truncate">
                              {property.neighborhood}, {property.county} County ·{' '}
                              {property.nearestUniversityName}
                            </span>
                          </p>
                          <p className="font-mono text-[10px] text-[#B8B1A5] pl-5 tabular-nums">
                            {property.distanceToCampusMeters}m ({property.walkingMinutes} min walk) ·{' '}
                            {Math.abs(property.latitude).toFixed(4)}° S,{' '}
                            {property.longitude.toFixed(4)}° E
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Floating Capsule Control Dock + Pagination Dots */}
        {activeProperty && (
          <div className="relative z-30 flex flex-col items-center gap-3">
            <div className="flex items-center gap-3 px-3 py-2 rounded-full bg-[#242722]/60 backdrop-blur-2xl border border-[#F4EFE6]/[0.08] shadow-[0_18px_45px_rgba(0,0,0,0.42)] max-w-md w-full justify-between">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous residence"
                className="w-9 h-9 rounded-full bg-[#1A1C18]/55 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] border border-[#F4EFE6]/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenProperty(activeProperty)}
                className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer group"
              >
                <img
                  src={activeImg}
                  alt={activeProperty.nearestUniversityName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#F4EFE6]/35 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F4EFE6] group-hover:text-[#C9894B] transition-colors truncate">
                    {activeProperty.county} · {activeProperty.neighborhood}
                  </p>
                  <p className="text-[11px] text-[#B8B1A5] truncate tabular-nums">
                    KES {activeProperty.pricePerMonth.toLocaleString()}/mo ·{' '}
                    {activeProperty.walkingMinutes}m to gate
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSave(activeProperty.id)}
                  aria-label={activeSaved ? 'Unsave residence' : 'Save residence'}
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    activeSaved
                      ? 'bg-[#C9894B] border-[#C9894B] text-[#1A1C18]'
                      : 'bg-[#1A1C18]/55 border-[#F4EFE6]/20 text-[#F4EFE6] hover:bg-[#F4EFE6]/20'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${activeSaved ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next residence"
                  className="w-9 h-9 rounded-full bg-[#1A1C18]/55 hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] border border-[#F4EFE6]/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Pagination Indicator Dots + Quick Explore Utility Row */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {properties.length > 1 && (
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: Math.min(5, properties.length) }).map((_, dotIdx) => {
                    const activeDot = safeIndex % Math.min(5, properties.length);
                    return (
                      <span
                        key={dotIdx}
                        className={`h-1.5 rounded-full transition-all ${
                          dotIdx === activeDot
                            ? 'w-5 bg-[#F4EFE6]'
                            : 'w-1.5 bg-[#F4EFE6]/35'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              <div className="flex md:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => onViewModeChange('universities')}
                  className="px-3 py-1 rounded-full bg-[#242722]/65 border border-[#F4EFE6]/[0.08] text-[11px] text-[#F4EFE6] inline-flex items-center gap-1 cursor-pointer"
                >
                  <GraduationCap className="w-3 h-3 text-[#C9894B]" />
                  <span>Universities</span>
                </button>
                {onOpenConcierge && (
                  <button
                    type="button"
                    onClick={onOpenConcierge}
                    className="px-3 py-1 rounded-full bg-[#242722]/80 border border-[#F4EFE6]/20 text-[11px] text-[#F4EFE6] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#C9894B]" />
                    <span>Concierge</span>
                  </button>
                )}
                {onNavigateLandlord && (
                  <button
                    type="button"
                    onClick={onNavigateLandlord}
                    className="px-3 py-1 rounded-full bg-[#242722]/80 border border-[#F4EFE6]/20 text-[11px] text-[#F4EFE6] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Building2 className="w-3 h-3 text-[#C9894B]" />
                    <span>List Property</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  /* ════════════════════════════════════════════════════════════════════════
     MODE B / C / D: HARMONIZED GRID, MAP & UNIVERSITIES DIRECTORY (Shared Background Image + Soft UI)
  ════════════════════════════════════════════════════════════════════════ */
  return (
    <section
      id="explore-gallery"
      aria-label="CampusStay Student Housing Directory"
      className="relative min-h-screen bg-[#1A1C18] text-[#F4EFE6] pt-24 pb-12 overflow-hidden"
    >
      {/* Fixed Atmospheric Architectural Background Photo (shared calmly across Grid, Map & Universities) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <img
          src="/images/explore_cinematic_lounge_backdrop_1795796638715.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-45 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 35%, rgba(26,28,24,0.48) 0%, rgba(20,22,19,0.86) 80%, rgba(16,18,15,0.95) 100%)'
          }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-6">
        {/* Directory Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F4EFE6]/[0.05] pb-5">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-[#C9894B]">
              {viewMode === 'universities'
                ? '47 Counties & Campus Gates'
                : 'Verified Residence Directory'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4EFE6] mt-1">
              {viewMode === 'universities'
                ? 'Explore Campuses & Student Areas'
                : 'Browse Student Accommodation'}
            </h2>
            <p className="text-xs sm:text-sm text-[#B8B1A5] mt-1 tabular-nums">
              {viewMode === 'universities'
                ? `${universities.length} universities across 47 Kenyan counties · select any campus or estate to inspect stays`
                : loading
                ? 'Loading verified residences...'
                : `Showing ${visibleProperties.length} of ${properties.length} verified ${
                    properties.length === 1 ? 'stay' : 'stays'
                  }${filters.county && filters.county !== 'all' ? ` in ${filters.county} County` : ''}${
                    filters.area ? ` · ${filters.area}` : ''
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {viewMode !== 'universities' && (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F4EFE6]/[0.04] backdrop-blur-xl text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#B8B1A5]" />
                <select
                  aria-label="Sort listings"
                  value={filters.sortBy || 'newest'}
                  onChange={(e) => onFilterChange({ sortBy: e.target.value as any })}
                  className="bg-transparent text-[#F4EFE6] text-xs font-medium focus:outline-none cursor-pointer"
                >
                  <option value="newest">Newest Confirmed</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="distance">Nearest to Gate</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            )}

            <div
              className="flex items-center flex-wrap p-1 bg-[#F4EFE6]/[0.04] backdrop-blur-xl rounded-2xl"
              role="group"
              aria-label="Explore view mode"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('scenes')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap text-[#B8B1A5] hover:text-[#F4EFE6]"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Cinematic</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-[#F4EFE6] text-[#1A1C18] font-semibold shadow-xs'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('map')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-[#F4EFE6] text-[#1A1C18] font-semibold shadow-xs'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('universities')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'universities'
                    ? 'bg-[#F4EFE6] text-[#1A1C18] font-semibold shadow-xs'
                    : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Universities</span>
              </button>
            </div>

            {onNavigateLandlord && (
              <button
                type="button"
                onClick={onNavigateLandlord}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#F4EFE6]/[0.04] hover:bg-[#C9894B] text-[#F4EFE6] hover:text-[#1A1C18] backdrop-blur-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>List Property</span>
              </button>
            )}
          </div>
        </div>

        {viewMode === 'universities' ? (
          <UniversitiesView
            embedded
            universities={universities}
            properties={allProperties || properties}
            onSelectUniversity={handleSelectUniversity}
          />
        ) : (
          /* 2-Column Sticky Filter Sidebar + Main Results Canvas */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <aside className="lg:col-span-3 bg-[#F4EFE6]/[0.03] backdrop-blur-xl rounded-3xl p-5 space-y-4 lg:sticky lg:top-24 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
              <div className="flex items-center justify-between pb-3 border-b border-[#F4EFE6]/[0.05]">
                <h3 className="text-sm font-bold text-[#F4EFE6] flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#C9894B]" />
                  <span>Filter Stays</span>
                </h3>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetFilters();
                      onGalleryIndexChange(0);
                    }}
                    className="text-xs font-mono font-semibold text-[#C9894B] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {renderFilterInputs(false)}
            </aside>

            <div className="lg:col-span-9 space-y-6 min-w-0">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-80 rounded-3xl bg-[#F4EFE6]/[0.03] animate-pulse"
                    />
                  ))}
                </div>
              ) : properties.length === 0 ? (
                <div className="py-16 px-6 text-center bg-[#F4EFE6]/[0.03] backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.22)] space-y-4">
                  <Building2 className="w-10 h-10 text-[#B8B1A5] mx-auto" />
                  <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                    No accommodations match these filters
                  </h3>
                  <p className="text-sm text-[#B8B1A5] max-w-md mx-auto">
                    Raise your monthly KES ceiling or reset county, university, and room filters to explore verified CampusStay residences.
                  </p>
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-xs transition-colors cursor-pointer"
                  >
                    <span>Show All Verified Properties</span>
                  </button>
                </div>
              ) : viewMode === 'map' ? (
                <div className="space-y-6">
                  <InteractiveMapExplorer
                    properties={visibleProperties}
                    universities={scopedUniversities.length > 0 ? scopedUniversities : universities}
                    selectedUniversityId={filters.universityId}
                    onSelectProperty={onOpenProperty}
                  />
                  <div className={`grid ${gridColClass} gap-5`}>
                    {visibleProperties.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        isSaved={savedPropertyIds.has(property.id)}
                        onToggleSave={onToggleSave}
                        onClick={onOpenProperty}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className={`grid ${gridColClass} gap-5`}>
                  {visibleProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      isSaved={savedPropertyIds.has(property.id)}
                      onToggleSave={onToggleSave}
                      onClick={onOpenProperty}
                    />
                  ))}
                </div>
              )}

              {visibleCount < properties.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_BATCH)}
                    className="px-6 py-2.5 rounded-2xl bg-[#F4EFE6]/[0.05] hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] text-xs font-bold font-mono transition-colors cursor-pointer tabular-nums backdrop-blur-xl"
                  >
                    Load More Stays ({properties.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
