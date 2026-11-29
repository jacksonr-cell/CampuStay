import React, { useState, useEffect } from 'react';
import { Building2, Heart, Sliders, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';
import type { Property, University, PropertyFilterParams, UserRole } from '../types.ts';
import { Navbar, type NavTab } from './Navbar.tsx';
import { WelcomeHero } from './WelcomeHero.tsx';
import { ExploreScrollGallery, type ExploreViewMode } from './ExploreScrollGallery.tsx';
import { PropertyCard } from './PropertyCard.tsx';
import { PropertyDetailModal } from './PropertyDetailModal.tsx';
import { LandlordDashboard } from './LandlordDashboard.tsx';
import { AdminDashboard } from './AdminDashboard.tsx';
import { ComplianceDrawer } from './ComplianceDrawer.tsx';
import { GeminiChatbot } from './GeminiChatbot.tsx';
import { AccountModal } from './AccountModal.tsx';
import { AboutView, FeaturesView, ContactView } from './CampusStayPages.tsx';
import {
  LayoutIntakeDrawer,
  DEFAULT_LAYOUT_CONFIG,
  type LayoutConfig,
  type SectionId
} from './LayoutIntakeDrawer.tsx';

const VALID_SECTIONS: SectionId[] = [
  'welcome_hero',
  'hero_search',
  'properties',
  'map_explorer',
  'universities_showcase'
];

function hydrateLayoutConfig(): LayoutConfig {
  try {
    const saved = localStorage.getItem('campus_stay_layout_config');
    if (!saved) return DEFAULT_LAYOUT_CONFIG;
    const parsed = JSON.parse(saved) as Partial<LayoutConfig>;
    const cleanOrder = (parsed.sectionOrder || []).filter((id): id is SectionId =>
      VALID_SECTIONS.includes(id)
    );
    return {
      ...DEFAULT_LAYOUT_CONFIG,
      ...parsed,
      sectionOrder: cleanOrder.length > 0 ? cleanOrder : DEFAULT_LAYOUT_CONFIG.sectionOrder,
      hiddenSections: {
        ...DEFAULT_LAYOUT_CONFIG.hiddenSections,
        ...(parsed.hiddenSections || {})
      }
    };
  } catch {
    return DEFAULT_LAYOUT_CONFIG;
  }
}

export const CampusConnectApp: React.FC = () => {
  const { currentUser } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [viewMode, setViewMode] = useState<ExploreViewMode>('scenes');
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isLayoutDrawerOpen, setIsLayoutDrawerOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState<'login' | 'register'>('login');
  const [accountModalRole, setAccountModalRole] = useState<'student' | 'landlord'>('student');

  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>(hydrateLayoutConfig);

  const handleUpdateLayoutConfig = (newConfig: LayoutConfig) => {
    setLayoutConfig(newConfig);
    try {
      localStorage.setItem('campus_stay_layout_config', JSON.stringify(newConfig));
    } catch {
      // ignore storage quota errors
    }
  };

  const [universities, setUniversities] = useState<University[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [savedPropertyIds, setSavedPropertyIds] = useState<Set<string>>(
    new Set(['prop-strathmore-heights'])
  );
  const [filters, setFilters] = useState<PropertyFilterParams>({
    propertyType: 'all',
    sortBy: 'newest',
    amenities: []
  });

  const [loading, setLoading] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isComplianceOpen, setIsComplianceOpen] = useState(false);

  const amenitiesKey = (filters.amenities || []).join(',');

  const hasActiveFilterParams = Boolean(
    filters.universityId ||
      filters.campusId ||
      (filters.county && filters.county !== 'all') ||
      filters.area ||
      filters.city ||
      (filters.propertyType && filters.propertyType !== 'all') ||
      filters.maxPrice ||
      filters.verifiedOnly ||
      filters.availableOnly ||
      filters.searchQuery ||
      amenitiesKey
  );

  const fetchData = async () => {
    setLoading(true);
    try {
      const [unis, props, fullCatalog, saved] = await Promise.all([
        campusStayApi.getUniversities(),
        campusStayApi.getProperties(filters),
        hasActiveFilterParams ? campusStayApi.getProperties({}) : Promise.resolve(null),
        campusStayApi.getSavedProperties(currentUser.id)
      ]);
      setUniversities(unis);
      setProperties(props);
      setAllProperties(fullCatalog ?? props);
      setSavedPropertyIds(new Set(saved.map((p) => p.id)));
    } catch (err) {
      console.error('CampusStay data loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [
    currentUser.id,
    filters.universityId,
    filters.campusId,
    filters.county,
    filters.area,
    filters.city,
    filters.propertyType,
    filters.maxPrice,
    filters.verifiedOnly,
    filters.availableOnly,
    filters.searchQuery,
    filters.sortBy,
    amenitiesKey
  ]);

  const handleFilterChange = (newFilters: Partial<PropertyFilterParams>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const handleResetFilters = () => {
    setFilters({
      propertyType: 'all',
      sortBy: 'newest',
      amenities: []
    });
    setGalleryIndex(0);
  };

  const handleToggleSave = async (propertyId: string) => {
    try {
      const res = await campusStayApi.toggleSaveProperty(currentUser.id, propertyId);
      setSavedPropertyIds((prev) => {
        const next = new Set(prev);
        if (res.isSaved) next.add(propertyId);
        else next.delete(propertyId);
        return next;
      });
    } catch {
      // ignore transient toggle failure
    }
  };

  const handleOpenProperty = (property: Property) => {
    setSelectedProperty(property);
    setIsDetailOpen(true);
  };

  const handleOpenAccountModal = (
    mode: 'login' | 'register' = 'login',
    role: 'student' | 'landlord' = 'student'
  ) => {
    setAccountModalMode(mode);
    setAccountModalRole(role);
    setIsAccountModalOpen(true);
  };

  const handleAuthSuccess = (role: UserRole) => {
    if (role === 'landlord') {
      setCurrentTab('landlord');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (role === 'admin') {
      setCurrentTab('admin');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      setCurrentTab('explore');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const savedPropertiesList = (allProperties.length > 0 ? allProperties : properties).filter((p) =>
    savedPropertyIds.has(p.id)
  );

  const showSharedAmbientBackdrop =
    currentTab !== 'landlord' &&
    currentTab !== 'admin' &&
    currentTab !== 'explore';

  return (
    <div className="min-h-screen bg-[#1A1C18] text-[#F4EFE6] flex flex-col relative overflow-x-hidden">
      {showSharedAmbientBackdrop && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
          <img
            src="/src/assets/images/explore_cinematic_lounge_backdrop_1795796638715.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-[0.44] scale-[1.03]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 35%, rgba(28,30,26,0.18) 0%, rgba(22,24,20,0.68) 78%, rgba(18,20,17,0.86) 100%)'
            }}
          />
        </div>
      )}

      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
      />

      <main className="flex-1 relative z-10">
        {currentTab === 'home' && (
          <WelcomeHero
            universities={universities}
            onBrowseExplore={(targetMode, targetPropertyType) => {
              if (targetPropertyType) {
                setFilters((prev) => ({ ...prev, propertyType: targetPropertyType }));
                setGalleryIndex(0);
              }
              if (targetMode) setViewMode(targetMode);
              setCurrentTab('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentTab === 'explore' && (
          <ExploreScrollGallery
            universities={universities}
            properties={properties}
            allProperties={allProperties.length > 0 ? allProperties : properties}
            filters={filters}
            savedPropertyIds={savedPropertyIds}
            viewMode={viewMode}
            gridColumns={layoutConfig.gridColumns}
            loading={loading}
            galleryIndex={galleryIndex}
            onGalleryIndexChange={setGalleryIndex}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            onViewModeChange={setViewMode}
            onToggleSave={handleToggleSave}
            onOpenProperty={handleOpenProperty}
            onOpenLayoutDrawer={() => setIsLayoutDrawerOpen(true)}
            onBrowseAbout={() => {
              setCurrentTab('about');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenConcierge={() => setIsChatbotOpen(true)}
            onNavigateLandlord={() => {
              if (currentUser.role === 'landlord' || currentUser.role === 'admin') {
                setCurrentTab('landlord');
                window.scrollTo({ top: 0, behavior: 'auto' });
              } else {
                handleOpenAccountModal('register', 'landlord');
              }
            }}
          />
        )}

        {currentTab === 'about' && (
          <AboutView
            onNavigateExplore={() => setCurrentTab('explore')}
            onNavigateContact={() => {
              setCurrentTab('contact');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCompliance={() => setIsComplianceOpen(true)}
          />
        )}

        {currentTab === 'features' && (
          <FeaturesView
            onNavigateExplore={() => setCurrentTab('explore')}
            onNavigateContact={() => {
              setCurrentTab('contact');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateLandlord={() => {
              if (currentUser.role === 'landlord' || currentUser.role === 'admin') {
                setCurrentTab('landlord');
                window.scrollTo({ top: 0, behavior: 'auto' });
              } else {
                handleOpenAccountModal('register', 'landlord');
              }
            }}
          />
        )}

        {currentTab === 'contact' && (
          <ContactView onOpenCompliance={() => setIsComplianceOpen(true)} />
        )}

        {currentTab === 'saved' && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-12 space-y-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
                Student Shortlist
              </span>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[#F4EFE6] font-display mt-1 tabular-nums">
                Your Saved Accommodations ({savedPropertyIds.size})
              </h1>
              <p className="text-xs sm:text-sm text-[#B8B1A5] mt-1">
                Compare your shortlisted hostels and apartments before scheduling viewing appointments.
              </p>
            </div>

            {savedPropertiesList.length === 0 ? (
              <div className="py-16 text-center bg-[#242722]/40 backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
                <Heart className="w-12 h-12 text-[#B8B1A5] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#F4EFE6]">No saved stays yet</p>
                <p className="text-xs text-[#B8B1A5] mt-1">
                  Click the heart icon on any residence card to save it to your CampusStay shortlist.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentTab('explore')}
                  className="mt-4 px-5 py-2.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-2xl cursor-pointer transition-colors"
                >
                  Explore Accommodations
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedPropertiesList.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    isSaved={true}
                    onToggleSave={handleToggleSave}
                    onClick={handleOpenProperty}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {currentTab === 'landlord' && (
          <LandlordDashboard universities={universities} onPropertyCreated={fetchData} />
        )}

        {currentTab === 'admin' && <AdminDashboard />}
      </main>

      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        universities={universities}
        initialMode={accountModalMode}
        initialAccountType={accountModalRole}
        onAuthSuccess={handleAuthSuccess}
      />

      <LayoutIntakeDrawer
        isOpen={isLayoutDrawerOpen}
        onClose={() => setIsLayoutDrawerOpen(false)}
        config={layoutConfig}
        onChangeConfig={handleUpdateLayoutConfig}
      />

      <GeminiChatbot isOpen={isChatbotOpen} onClose={() => setIsChatbotOpen(false)} />

      <PropertyDetailModal
        property={selectedProperty}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        isSaved={selectedProperty ? savedPropertyIds.has(selectedProperty.id) : false}
        onToggleSave={handleToggleSave}
        onInquirySubmitted={fetchData}
      />

      <ComplianceDrawer
        isOpen={isComplianceOpen}
        onClose={() => setIsComplianceOpen(false)}
      />

      {currentTab !== 'explore' && (
      <footer className="relative z-10 border-t border-[#F4EFE6]/[0.06] bg-[#161814]/65 backdrop-blur-xl text-xs text-[#B8B1A5] py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-[#C9894B]" />
            <span className="font-bold text-[#F4EFE6] font-display text-base">CampusStay</span>
            <span>· Verified Kenyan Student Accommodation</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                setCurrentTab('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              About
            </button>
            <span className="text-[#F4EFE6]/20">·</span>
            <button
              type="button"
              onClick={() => {
                setCurrentTab('features');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Features
            </button>
            <span className="text-[#F4EFE6]/20">·</span>
            <button
              type="button"
              onClick={() => {
                setCurrentTab('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Contact
            </button>
            <span className="text-[#F4EFE6]/20">·</span>
            <button
              type="button"
              onClick={() => setIsChatbotOpen(true)}
              className="hover:text-[#C9894B] transition-colors cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-[#C9894B]" />
              <span>Housing Concierge</span>
            </button>
            <span className="text-[#F4EFE6]/20">·</span>
            <button
              type="button"
              onClick={() => setIsComplianceOpen(true)}
              className="hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              KDPA 2019 Privacy
            </button>
            <span className="text-[#F4EFE6]/20">·</span>
            <button
              type="button"
              onClick={() => setIsLayoutDrawerOpen(true)}
              className="hover:text-[#F4EFE6] transition-colors cursor-pointer flex items-center gap-1"
            >
              <Sliders className="w-3 h-3" />
              <span>Display</span>
            </button>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
};
