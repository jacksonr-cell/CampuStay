import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import type { PropertyType, University } from '../types.ts';
import type { ExploreViewMode } from './ExploreScrollGallery.tsx';

interface WelcomeHeroProps {
  universities: University[];
  onBrowseExplore: (mode?: ExploreViewMode, propertyType?: PropertyType | 'all') => void;
}

const RESIDENCE_SHOWCASE: {
  id: PropertyType;
  title: string;
  description: string;
  cta: string;
  image: string;
  alt: string;
}[] = [
  {
    id: 'hostel',
    title: 'Shared Hostel Wings',
    description:
      'Budget-friendly shared rooms steps from university gates with study desks, utilities included, and caretaker presence.',
    cta: 'View Hostels',
    image: '/images/property_hostel_shared_room_1793554949001.jpg',
    alt: 'Furnished shared student hostel wing with warm timber study desks'
  },
  {
    id: 'bedsitter',
    title: 'Sunlit Bedsitters',
    description:
      'Self-contained en-suite bedsitters with private balconies, reliable water and Wi-Fi, and clear monthly KES rent.',
    cta: 'View Bedsitters',
    image: '/images/property_cozy_bedsitter_balcony_1793554950346.jpg',
    alt: 'Bright student bedsitter with balcony overlooking greenery'
  },
  {
    id: 'studio',
    title: 'Private Studio Suites',
    description:
      'Quiet architectural studios built for senior undergraduates and postgraduates seeking calm study space near campus.',
    cta: 'View Studios',
    image: '/images/property_modern_studio_apartment_1793554949043.jpg',
    alt: 'Modern architectural student studio apartment interior'
  }
];

export const WelcomeHero: React.FC<WelcomeHeroProps> = ({
  universities,
  onBrowseExplore
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const heroFgRef = useRef<HTMLImageElement | null>(null);
  const campusTitleRef = useRef<HTMLHeadingElement | null>(null);
  const stayTitleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const revealNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      revealNodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );

    revealNodes.forEach((node) => observer.observe(node));

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const capped = Math.min(y, window.innerHeight * 1.1);
      const bgTransform = `translate3d(0, ${(capped * 0.14).toFixed(1)}px, 0) scale(1.04)`;
      if (heroBgRef.current) {
        heroBgRef.current.style.transform = bgTransform;
      }
      if (heroFgRef.current) {
        heroFgRef.current.style.transform = bgTransform;
      }
      const titleTransform = `translate3d(0, ${(capped * 0.08).toFixed(1)}px, 0)`;
      if (campusTitleRef.current) {
        campusTitleRef.current.style.transform = titleTransform;
      }
      if (stayTitleRef.current) {
        stayTitleRef.current.style.transform = titleTransform;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative bg-transparent text-[#F4EFE6] overflow-hidden">
      {/* ══════════════════════════════════════════════════════════════════════
          1. ARCHITECTURAL FULL-BLEED HERO ("CAMPUS stay") — Consistent Across Phone, Tablet & Laptop
      ══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="CampusStay Architectural Hero"
        className="relative z-10 min-h-[100svh] flex flex-col justify-between overflow-hidden pt-16"
      >
        <img
          ref={heroBgRef}
          src="/images/hero_campusstay_savanna_pavilion_1795796638662.jpg"
          alt="Modern Kenyan cantilevered student residence pavilion at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[66%_center] md:object-[60%_center] lg:object-center select-none will-change-transform scale-[1.04]"
        />

        {/* Top Sky Contrast Gradient (behind CAMPUS text) */}
        <div
          className="absolute inset-0 pointer-events-none z-[1]"
          style={{
            background:
              'linear-gradient(180deg, rgba(26,28,24,0.44) 0%, rgba(26,28,24,0.08) 44%, rgba(26,28,24,0) 60%)'
          }}
        />

        {/* Foreground Building Silhouette Cutout (overlays lower "US" of CAMPUS, stays behind "stay") */}
        <img
          ref={heroFgRef}
          src="/images/hero_campusstay_savanna_building_fg.png"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[66%_center] md:object-[60%_center] lg:object-center select-none pointer-events-none will-change-transform z-[15] scale-[1.04]"
        />

        {/* Smooth Bottom Editorial Blend Over Lower Savanna Slope */}
        <div
          className="absolute inset-0 pointer-events-none z-[16]"
          style={{
            background:
              'linear-gradient(180deg, rgba(26,28,24,0) 54%, rgba(26,28,24,0.72) 84%, rgba(26,28,24,0.98) 100%)'
          }}
        />

        {/* Upper Metadata Strip + Monumental Architectural Title (z-10 CAMPUS & z-20 stay split cleanly across pavilion roof) */}
        <div className="relative flex-1 flex flex-col max-w-[1440px] w-full mx-auto px-5 sm:px-10 pt-5 sm:pt-8">
          <div className="relative z-20 grid grid-cols-2 sm:grid-cols-12 gap-3 sm:gap-4 items-start text-xs text-[#F4EFE6]/85">
            <div className="sm:col-span-4">
              <p className="font-medium tracking-wide text-[#F4EFE6]/95">CampusStay Kenya</p>
              <p className="text-[11px] text-[#B8B1A5] mt-0.5 tabular-nums">
                47 Counties · {universities.length || 58} Universities
              </p>
              <p className="sm:hidden text-[11px] font-mono text-[#C9894B] mt-1 tabular-nums">
                2026 · Housing with confidence
              </p>
            </div>

            <div className="hidden sm:block sm:col-span-4">
              <p className="font-mono text-[#F4EFE6]/90 tabular-nums">2026</p>
              <p className="text-[#F4EFE6]/85 mt-0.5">Housing with confidence</p>
            </div>

            <div className="sm:col-span-4 flex flex-col items-end text-right space-y-0.5 text-[11px] sm:text-xs text-[#F4EFE6]/90">
              <span>— KYC-Verified Landlords</span>
              <span>— Walkable Campus Gates</span>
              <span>— Zero Broker Fees</span>
            </div>
          </div>

          {/* Monumental Architectural Title positioned at roofline height across Phone, Tablet, and Laptop */}
          <div className="relative flex-1 flex flex-col justify-center pb-[16svh] sm:pb-[17svh] lg:justify-start lg:pb-0 lg:mt-[clamp(1.5rem,4.5vh,3.25rem)] select-none">
            <h1
              ref={campusTitleRef}
              className="relative z-10 font-sans font-extrabold uppercase tracking-[-0.04em] leading-[0.82] text-[#F4EFE6] text-[clamp(4.35rem,20.5vw,17.25rem)] text-left will-change-transform"
            >
              CAMPUS
            </h1>
            <div
              ref={stayTitleRef}
              className="relative z-20 flex justify-end pr-2 sm:pr-6 -mt-2 sm:-mt-6 lg:-mt-12 will-change-transform"
            >
              <span className="font-display italic font-medium text-[#F4EFE6] text-[clamp(2.85rem,9.2vw,6.75rem)] leading-[0.88] drop-shadow-[0_12px_28px_rgba(0,0,0,0.72)]">
                stay
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Single "Explore Housing" CTA (Left) + Editorial Copy (Right) */}
        <div className="relative z-20 max-w-[1440px] w-full mx-auto px-5 sm:px-10 pb-7 sm:pb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 pt-2">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => onBrowseExplore('scenes')}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#C9894B] hover:bg-[#DDA165] text-[#1A1C18] font-display italic font-semibold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
              >
                <span>Explore Housing</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="max-w-md text-xs text-[#F4EFE6]/85 leading-relaxed">
              <p>
                Thoughtful student living across Kenya: walkable hostels, sunlit bedsitters, and studio suites curated around university gates in all 47 counties.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          2. CAMPUSSTAY LIVING — 3 Smooth Rounded Residence Cards
      ══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="CampusStay Residence Options"
        className="relative z-10 py-14 sm:py-24 px-5 sm:px-10"
      >
        <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">
          <div data-reveal className="reveal-section max-w-3xl mx-auto text-center space-y-3 sm:space-y-4">
            <h2 className="font-display font-medium text-3xl sm:text-5xl text-[#F4EFE6] tracking-tight text-balance">
              Spaces Designed for Student Life
            </h2>
            <p className="text-sm sm:text-[15px] text-[#B8B1A5] leading-relaxed">
              Whether you need a quiet study studio in Nairobi, a sunlit bedsitter outside Eldoret, or an affordable hostel wing steps from your lecture halls, every CampusStay residence is vetted in person for comfort, water reliability, and transparent pricing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
            {RESIDENCE_SHOWCASE.map((item, idx) => (
              <article
                key={item.id}
                data-reveal
                className={`reveal-section ${
                  idx === 1 ? 'reveal-delay-1' : idx === 2 ? 'reveal-delay-2' : ''
                } group rounded-3xl bg-[#F4EFE6]/[0.015] hover:bg-[#F4EFE6]/[0.04] backdrop-blur-sm p-3 sm:p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1`}
              >
                <div className="space-y-3.5 sm:space-y-4">
                  <div className="aspect-[16/9] sm:aspect-[16/10] max-h-[210px] sm:max-h-none w-full rounded-2xl overflow-hidden bg-[#1A1C18]/30 shadow-[0_18px_42px_rgba(0,0,0,0.28)]">
                    <img
                      src={item.image}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="px-1 space-y-1.5 sm:space-y-2">
                    <h3 className="font-display font-medium text-xl text-[#F4EFE6]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#B8B1A5] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 sm:pt-5 px-1">
                  <button
                    type="button"
                    onClick={() => onBrowseExplore('scenes', item.id)}
                    className="w-full py-2.5 px-4 rounded-2xl bg-[#F4EFE6]/[0.06] hover:bg-[#C9894B] text-[#F4EFE6] hover:text-[#1A1C18] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                  >
                    {item.cta}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          3. VERIFICATION & DIRECT BOOKING — Blended Twilight Architectural Backdrop
      ══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Verified Direct Landlord Service"
        className="relative z-10 py-14 sm:py-28 px-5 sm:px-10 overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <img
            src="/images/hero_campusstay_twilight_residence_1795759694662.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-30 blur-[1px]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,28,24,0.98) 0%, rgba(26,28,24,0.68) 28%, rgba(26,28,24,0.68) 72%, rgba(26,28,24,0.98) 100%)'
            }}
          />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          <div data-reveal className="reveal-section lg:col-span-6 grid grid-cols-2 gap-3.5 sm:gap-5">
            <div className="aspect-[4/4.3] sm:aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_22px_54px_rgba(0,0,0,0.45)] bg-[#242722]">
              <img
                src="/images/cube_study_bedroom_1792678996793.jpg"
                alt="Calm study bedroom inside a verified CampusStay student residence"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/4.3] sm:aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_22px_54px_rgba(0,0,0,0.45)] bg-[#242722] mt-4 sm:mt-10">
              <img
                src="/images/prop_egerton_garden_apartment_1795759696487.jpg"
                alt="Green courtyard apartment residence near university campus"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div data-reveal className="reveal-section reveal-delay-1 lg:col-span-6 space-y-4 sm:space-y-5">
            <h2 className="font-display font-medium text-3xl sm:text-5xl text-[#F4EFE6] tracking-tight text-balance">
              Direct, Verified Landlords
            </h2>
            <p className="text-sm sm:text-[15px] text-[#E6DFD3]/85 leading-relaxed">
              Skip unverified street brokers and surprise viewing charges. Every residence on CampusStay undergoes landlord KYC checks and 30-day room vacancy confirmation before appearing in the catalog, so you speak straight to the property owner or caretaker.
            </p>
            <p className="text-sm text-[#B8B1A5] leading-relaxed">
              Clear deposit terms, water and security details, and scheduled physical viewings give students and parents peace of mind before paying a single shilling.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onBrowseExplore('scenes')}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-[#C9894B] hover:bg-[#DDA165] text-[#1A1C18] font-semibold text-sm transition-colors cursor-pointer shadow-[0_12px_30px_rgba(0,0,0,0.28)] whitespace-nowrap"
              >
                <span>Explore Verified Homes</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          4. CAMPUS PROXIMITY & MAPS — Blended Warm Architectural Backdrop
      ══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Campus Proximity and County Coverage"
        className="relative z-10 py-14 sm:py-28 px-5 sm:px-10 overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <img
            src="/images/uni_strathmore_madaraka_1793557834954.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-20 blur-[2px]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,28,24,0.98) 0%, rgba(28,31,26,0.72) 30%, rgba(28,31,26,0.72) 70%, rgba(26,28,24,0.98) 100%)'
            }}
          />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
          <div data-reveal className="reveal-section reveal-delay-1 lg:col-span-6 space-y-4 sm:space-y-5 order-2 lg:order-1">
            <h2 className="font-display font-medium text-3xl sm:text-5xl text-[#F4EFE6] tracking-tight text-balance">
              47 Counties, Steps From Your Gate
            </h2>
            <p className="text-sm sm:text-[15px] text-[#E6DFD3]/85 leading-relaxed">
              Filter by county, university campus, and local neighbourhood—from Madaraka and Juja to Kesses, Njoro, and Nyeri. Inside the Explorer, switch effortlessly into interactive maps to check exact walking minutes to your lecture blocks and transit routes.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onBrowseExplore('map')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#C9894B] hover:bg-[#DDA165] text-[#1A1C18] font-semibold text-sm transition-colors cursor-pointer shadow-[0_12px_30px_rgba(0,0,0,0.28)] whitespace-nowrap"
              >
                <span>Open Campus Map</span>
              </button>
              <button
                type="button"
                onClick={() => onBrowseExplore('universities')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#242722]/75 hover:bg-[#2E322B] text-[#F4EFE6] border border-[#F4EFE6]/10 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Browse Universities</span>
              </button>
            </div>
          </div>

          <div data-reveal className="reveal-section lg:col-span-6 order-1 lg:order-2">
            <div className="aspect-[16/9] sm:aspect-[16/10] max-h-[220px] sm:max-h-none w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] bg-[#242722]">
              <img
                src="/images/prop_kabarak_one_bedroom_1795759694647.jpg"
                alt="Modern student apartment residence framed by campus trees"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
