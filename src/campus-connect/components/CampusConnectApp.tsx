import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Building2, Heart, Sparkles, Lock, LogIn, Clock, CheckCircle2, XCircle, AlertCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';
import type {
  Property,
  University,
  PropertyFilterParams,
  UserRole,
  AccommodationBooking
} from '../types.ts';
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
import { parseUrlState, serializeUrlState, getDocumentTitle } from '../utils/urlState.ts';

export const CampusConnectApp: React.FC = () => {
  const { currentUser } = useAuth();
  const initialUrlStateRef = useRef(parseUrlState(typeof window !== 'undefined' ? window.location.search : ''));

  const [currentTab, setCurrentTab] = useState<NavTab>(initialUrlStateRef.current.tab);
  const [viewMode, setViewMode] = useState<ExploreViewMode>(initialUrlStateRef.current.viewMode);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(Boolean(initialUrlStateRef.current.resetToken));
  const [accountModalMode, setAccountModalMode] = useState<'login' | 'register' | 'reset_password'>(
    initialUrlStateRef.current.resetToken ? 'reset_password' : 'login'
  );
  const [accountModalRole, setAccountModalRole] = useState<'student' | 'landlord'>('student');
  const [resetTokenFromUrl, setResetTokenFromUrl] = useState<string | null>(initialUrlStateRef.current.resetToken);

  const [universities, setUniversities] = useState<University[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [savedPropertyIds, setSavedPropertyIds] = useState<Set<string>>(new Set());
  const [studentInquiries, setStudentInquiries] = useState<AccommodationBooking[]>([]);
  const [filters, setFilters] = useState<PropertyFilterParams>(initialUrlStateRef.current.filters);

  const [loading, setLoading] = useState(true);
  const [pendingPropertyId, setPendingPropertyId] = useState<string | null>(initialUrlStateRef.current.propertyId);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isComplianceOpen, setIsComplianceOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'error' | 'info' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: 'error' | 'info' = 'error') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const amenitiesKey = (filters.amenities || []).join(',');

  // Fetch universities and full catalog once on mount (refresh explicitly after landlord writes)
  const refreshCatalog = useCallback(async () => {
    try {
      const [unis, catalog] = await Promise.all([
        campusStayApi.getUniversities(),
        campusStayApi.getProperties({})
      ]);
      setUniversities(unis);
      setAllProperties(catalog);
    } catch (err) {
      console.error('CampusStay catalog loading error:', err);
      showToast('Unable to load the full listing directory. Please refresh and try again.');
    }
  }, [showToast]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Fetch user-specific saved stays & inquiries only when the signed-in user changes
  const refreshUserRecords = useCallback(async () => {
    if (!currentUser) {
      setSavedPropertyIds(new Set());
      setStudentInquiries([]);
      return;
    }
    try {
      const [saved, inqs] = await Promise.all([
        campusStayApi.getSavedProperties(currentUser.id),
        campusStayApi.getStudentInquiries(currentUser.id)
      ]);
      setSavedPropertyIds(new Set(saved.map((p) => p.id)));
      setStudentInquiries(inqs);
    } catch (err) {
      console.error('CampusStay user records error:', err);
      showToast('Could not refresh your saved stays or applications.');
    }
  }, [currentUser?.id, showToast]);

  useEffect(() => {
    void refreshUserRecords();
  }, [refreshUserRecords]);

  // Fetch filtered properties only when filters change
  const fetchFilteredProperties = useCallback(async () => {
    setLoading(true);
    try {
      const props = await campusStayApi.getProperties(filters);
      setProperties(props);
    } catch (err) {
      console.error('CampusStay data loading error:', err);
      showToast('Failed to load matching residences. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [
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
    amenitiesKey,
    showToast
  ]);

  useEffect(() => {
    void fetchFilteredProperties();
  }, [fetchFilteredProperties]);

  const fetchData = useCallback(async () => {
    await Promise.all([refreshCatalog(), fetchFilteredProperties(), refreshUserRecords()]);
  }, [refreshCatalog, fetchFilteredProperties, refreshUserRecords]);

  // Resolve deep-linked ?property=<id> once catalog loads
  useEffect(() => {
    if (!pendingPropertyId) return;
    const match = allProperties.find((p) => p.id === pendingPropertyId);
    if (match) {
      setSelectedProperty(match);
      setIsDetailOpen(true);
      setPendingPropertyId(null);
      return;
    }
    if (allProperties.length > 0) {
      campusStayApi
        .getProperty(pendingPropertyId)
        .then((prop) => {
          setSelectedProperty(prop);
          setIsDetailOpen(true);
        })
        .catch(() => {
          showToast('That shared property link is no longer available.', 'info');
        })
        .finally(() => {
          setPendingPropertyId(null);
        });
    }
  }, [pendingPropertyId, allProperties, showToast]);

  // Sync browser history Back/Forward
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseUrlState(window.location.search);
      setCurrentTab(parsed.tab);
      setViewMode(parsed.viewMode);
      setFilters(parsed.filters);
      if (parsed.propertyId) {
        setPendingPropertyId(parsed.propertyId);
      } else {
        setIsDetailOpen(false);
        setSelectedProperty(null);
      }
      if (parsed.resetToken) {
        setResetTokenFromUrl(parsed.resetToken);
        setAccountModalMode('reset_password');
        setIsAccountModalOpen(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Push tab/property changes and replace filter updates cleanly
  const lastNavKeyRef = useRef<string>(`${initialUrlStateRef.current.tab}|${initialUrlStateRef.current.propertyId || ''}`);
  useEffect(() => {
    if (resetTokenFromUrl) return;
    const openPropertyId = isDetailOpen && selectedProperty ? selectedProperty.id : null;
    const nextSearch = serializeUrlState({
      tab: currentTab,
      viewMode,
      propertyId: openPropertyId,
      filters
    });
    const currentSearch = window.location.search ? window.location.search : '/';
    if (nextSearch !== currentSearch) {
      const navKey = `${currentTab}|${openPropertyId || ''}`;
      if (navKey !== lastNavKeyRef.current) {
        lastNavKeyRef.current = navKey;
        window.history.pushState(null, '', nextSearch);
      } else {
        window.history.replaceState(null, '', nextSearch);
      }
    }
  }, [currentTab, viewMode, filters, isDetailOpen, selectedProperty?.id, resetTokenFromUrl]);

  // Dynamic page title for SEO & browser tabs
  useEffect(() => {
    document.title = getDocumentTitle(
      currentTab,
      isDetailOpen ? selectedProperty?.title : null
    );
  }, [currentTab, isDetailOpen, selectedProperty?.title]);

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
    if (!currentUser) {
      handleOpenAccountModal('login', 'student');
      return;
    }
    try {
      const res = await campusStayApi.toggleSaveProperty(currentUser.id, propertyId);
      setSavedPropertyIds((prev) => {
        const next = new Set(prev);
        if (res.isSaved) next.add(propertyId);
        else next.delete(propertyId);
        return next;
      });
    } catch (err: any) {
      showToast(err?.message || 'Could not update your saved stays. Please try again.');
    }
  };

  const handleOpenProperty = (property: Property) => {
    setSelectedProperty(property);
    setIsDetailOpen(true);
  };

  const handleOpenAccountModal = (
    mode: 'login' | 'register' | 'reset_password' = 'login',
    role: 'student' | 'landlord' = 'student'
  ) => {
    setAccountModalMode(mode);
    setAccountModalRole(role);
    setIsAccountModalOpen(true);
  };

  const handleAuthSuccess = (role: UserRole) => {
    if (resetTokenFromUrl) {
      setResetTokenFromUrl(null);
      window.history.replaceState(null, '', '/');
    }
    if (role === 'landlord') {
      setCurrentTab('landlord');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (role === 'admin') {
      setCurrentTab('admin');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      setCurrentTab('saved');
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

  const canAccessLandlord = currentUser?.role === 'landlord' || currentUser?.role === 'admin';
  const canAccessAdmin = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#1A1C18] text-[#F4EFE6] flex flex-col relative overflow-x-hidden">
      {showSharedAmbientBackdrop && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
          <img
            src="/images/explore_cinematic_lounge_backdrop_1795796638715.jpg"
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
        onOpenAccount={handleOpenAccountModal}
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
            gridColumns={3}
            loading={loading}
            galleryIndex={galleryIndex}
            onGalleryIndexChange={setGalleryIndex}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            onViewModeChange={setViewMode}
            onToggleSave={handleToggleSave}
            onOpenProperty={handleOpenProperty}
            onBrowseAbout={() => {
              setCurrentTab('about');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenConcierge={() => setIsChatbotOpen(true)}
            onNavigateLandlord={() => {
              if (canAccessLandlord) {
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
              if (canAccessLandlord) {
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
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-12 space-y-10">
            {!currentUser ? (
              <div className="py-16 px-6 text-center bg-[#242722]/60 backdrop-blur-xl rounded-3xl border border-[#F4EFE6]/12 space-y-3">
                <Lock className="w-10 h-10 text-[#C9894B] mx-auto" />
                <h1 className="text-xl font-semibold text-[#F4EFE6] font-display">
                  Sign In to Track Saved Stays &amp; Applications
                </h1>
                <p className="text-xs sm:text-sm text-[#B8B1A5] max-w-md mx-auto">
                  Sign in with your CampusStay student account to keep a shortlist and track landlord responses to your accommodation applications.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenAccountModal('login', 'student')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-2xl cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In as Student</span>
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-5">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
                      Student Shortlist · {currentUser.fullName}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-[#F4EFE6] font-display mt-1 tabular-nums">
                      Your Saved Accommodations ({savedPropertyIds.size})
                    </h1>
                    <p className="text-xs sm:text-sm text-[#B8B1A5] mt-1">
                      Compare your shortlisted hostels and apartments before scheduling viewing appointments.
                    </p>
                  </div>

                  {savedPropertiesList.length === 0 ? (
                    <div className="py-12 text-center bg-[#242722]/40 backdrop-blur-xl rounded-3xl border border-[#F4EFE6]/10">
                      <Heart className="w-10 h-10 text-[#B8B1A5] mx-auto mb-2" />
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

                <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
                      Application Tracking
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold text-[#F4EFE6] font-display mt-1 tabular-nums">
                      Your Viewing Applications &amp; Status ({studentInquiries.length})
                    </h2>
                  </div>

                  {studentInquiries.length === 0 ? (
                    <p className="text-xs text-[#B8B1A5] italic">
                      You have not submitted any accommodation viewing applications yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {studentInquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="p-4 rounded-2xl bg-[#242722]/70 border border-[#F4EFE6]/12 space-y-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-bold text-sm text-[#F4EFE6]">{inq.propertyTitle}</h3>
                              <p className="font-mono text-[#B8B1A5] mt-0.5 tabular-nums">
                                KES {inq.monthlyRent.toLocaleString()} / mo
                                {inq.moveInDate ? ` · Move-in: ${inq.moveInDate}` : ''}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider shrink-0 ${
                                inq.status === 'accepted'
                                  ? 'text-[#4ADE80]'
                                  : inq.status === 'rejected'
                                  ? 'text-rose-300'
                                  : 'text-[#C9894B]'
                              }`}
                            >
                              {inq.status === 'accepted' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : inq.status === 'rejected' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              <span>{inq.status}</span>
                            </span>
                          </div>
                          <p className="text-[#B8B1A5] bg-[#1A1C18]/70 p-2.5 rounded-lg border border-[#F4EFE6]/10">
                            "{inq.message}"
                          </p>
                          {inq.landlordResponse && (
                            <p className="text-[#4ADE80] text-[11px]">
                              Landlord reply: {inq.landlordResponse}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {currentTab === 'landlord' &&
          (canAccessLandlord ? (
            <LandlordDashboard universities={universities} onPropertyCreated={fetchData} />
          ) : (
            <div className="max-w-xl mx-auto px-5 pt-28 pb-16 text-center space-y-4">
              <Lock className="w-10 h-10 text-[#C9894B] mx-auto" />
              <h1 className="text-xl font-bold text-[#F4EFE6]">Landlord Portal Access Required</h1>
              <p className="text-xs text-[#B8B1A5]">
                Sign in with a CampusStay landlord account to publish listings, confirm room vacancies, and reply to student inquiries.
              </p>
              <button
                type="button"
                onClick={() => handleOpenAccountModal('login', 'landlord')}
                className="px-5 py-2.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                Sign In to Landlord Portal
              </button>
            </div>
          ))}

        {currentTab === 'admin' &&
          (canAccessAdmin ? (
            <AdminDashboard />
          ) : (
            <div className="max-w-xl mx-auto px-5 pt-28 pb-16 text-center space-y-4">
              <Lock className="w-10 h-10 text-rose-400 mx-auto" />
              <h1 className="text-xl font-bold text-[#F4EFE6]">Administrator Authorization Required</h1>
              <p className="text-xs text-[#B8B1A5]">
                This area is restricted to authorized CampusStay moderation administrators.
              </p>
              <button
                type="button"
                onClick={() => handleOpenAccountModal('login', 'student')}
                className="px-5 py-2.5 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                Sign In
              </button>
            </div>
          ))}
      </main>

      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        universities={universities}
        initialMode={accountModalMode}
        initialAccountType={accountModalRole}
        initialResetToken={resetTokenFromUrl}
        onAuthSuccess={handleAuthSuccess}
      />

      <GeminiChatbot isOpen={isChatbotOpen} onClose={() => setIsChatbotOpen(false)} />

      <PropertyDetailModal
        property={selectedProperty}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        isSaved={selectedProperty ? savedPropertyIds.has(selectedProperty.id) : false}
        onToggleSave={handleToggleSave}
        onInquirySubmitted={fetchData}
        onRequireSignIn={() => {
          setIsDetailOpen(false);
          handleOpenAccountModal('login', 'student');
        }}
      />

      <ComplianceDrawer
        isOpen={isComplianceOpen}
        onClose={() => setIsComplianceOpen(false)}
      />

      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[70] max-w-sm px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-medium backdrop-blur-xl ${
            toast.tone === 'error'
              ? 'bg-rose-950/95 border-rose-400/50 text-rose-100'
              : 'bg-[#242722]/95 border-[#C9894B]/45 text-[#F4EFE6]'
          }`}
        >
          <AlertCircle className={`w-4 h-4 shrink-0 ${toast.tone === 'error' ? 'text-rose-300' : 'text-[#C9894B]'}`} />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
          </div>
        </div>
      </footer>
      )}
    </div>
  );
};
