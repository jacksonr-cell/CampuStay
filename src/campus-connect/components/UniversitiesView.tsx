import React, { useMemo, useState } from 'react';
import { GraduationCap, MapPin, ArrowRight, Users, Search, Home } from 'lucide-react';
import type { University, Property } from '../types.ts';
import {
  filterUniversitiesByCountyAndQuery,
  getCountyDirectorySummary
} from '../data/kenyaUniversities.ts';
import { normalizeAssetUrl } from '../utils/assetUrl.ts';

interface UniversitiesViewProps {
  universities: University[];
  properties: Property[];
  onSelectUniversity: (universityId: string, campusId?: string, areaName?: string) => void;
  embedded?: boolean;
}

const HIGHLIGHT_COUNTIES = [
  'Nairobi',
  'Kiambu',
  'Nakuru',
  'Mombasa',
  'Kisumu',
  'Uasin Gishu',
  'Kakamega',
  'Nyeri'
];

export const UniversitiesView: React.FC<UniversitiesViewProps> = ({
  universities,
  properties,
  onSelectUniversity,
  embedded = false
}) => {
  const [selectedCounty, setSelectedCounty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(24);

  const countySummary = useMemo(
    () => getCountyDirectorySummary(universities),
    [universities]
  );

  const filteredUniversities = useMemo(
    () => filterUniversitiesByCountyAndQuery(universities, selectedCounty, searchQuery),
    [universities, selectedCounty, searchQuery]
  );

  const visibleUniversities = useMemo(
    () => filteredUniversities.slice(0, visibleCount),
    [filteredUniversities, visibleCount]
  );

  const totalAreas = useMemo(
    () => universities.reduce((sum, u) => sum + (u.accommodationAreas?.length || 0), 0),
    [universities]
  );

  const propsByUni = useMemo(() => {
    const map = new Map<string, Property[]>();
    for (const p of properties) {
      const list = map.get(p.nearestUniversityId) || [];
      list.push(p);
      map.set(p.nearestUniversityId, list);
    }
    return map;
  }, [properties]);

  return (
    <div
      className={
        embedded
          ? 'space-y-6 text-[#F4EFE6]'
          : 'max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-12 space-y-8 text-[#F4EFE6]'
      }
    >
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-3 gap-5 text-xs bg-[#F4EFE6]/[0.03] backdrop-blur-xl rounded-3xl px-6 py-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.22)]">
            <div>
              <p className="font-mono text-lg font-bold text-[#F4EFE6] tabular-nums">47</p>
              <p className="text-[#B8B1A5]">Counties</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#F4EFE6] tabular-nums">
                {universities.length}
              </p>
              <p className="text-[#B8B1A5]">Universities</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#C9894B] tabular-nums">
                {totalAreas}
              </p>
              <p className="text-[#B8B1A5]">Student Areas</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#F4EFE6]/[0.05] pb-6">
          <div className="max-w-3xl">
            <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
              CampusStay · 47 Counties Directory
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#F4EFE6] font-display mt-1.5 leading-tight">
              Kenyan Universities & Surrounding Accommodation Areas
            </h2>
            <p className="text-xs sm:text-sm text-[#B8B1A5] mt-1.5 leading-relaxed">
              Covering all 47 counties across {universities.length} institutions and {totalAreas} pre-populated student residential areas. Select any campus gate or estate below to inspect verified stays in the Explore viewer.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-5 text-xs bg-[#F4EFE6]/[0.03] backdrop-blur-xl rounded-3xl px-6 py-4 shrink-0 shadow-[0_18px_48px_rgba(0,0,0,0.22)]">
            <div>
              <p className="font-mono text-lg font-bold text-[#F4EFE6] tabular-nums">47</p>
              <p className="text-[#B8B1A5]">Counties</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#F4EFE6] tabular-nums">
                {universities.length}
              </p>
              <p className="text-[#B8B1A5]">Universities</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#C9894B] tabular-nums">
                {totalAreas}
              </p>
              <p className="text-[#B8B1A5]">Student Areas</p>
            </div>
          </div>
        </div>
      )}

      {/* County & Area Filter Controls */}
      <div className="bg-[#F4EFE6]/[0.03] backdrop-blur-xl rounded-3xl p-4 sm:p-5 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-[#B8B1A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search university, county, town, or accommodation area"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Search university, county, town, or student estate (e.g. Juja, Madaraka, Kesses, Tudor)..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#1A1C18]/40 border border-[#F4EFE6]/[0.05] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/60 focus:outline-none focus:border-[#C9894B]/60"
            />
          </div>

          <div className="md:col-span-5">
            <select
              aria-label="Filter directory by Kenyan county"
              value={selectedCounty}
              onChange={(e) => {
                setSelectedCounty(e.target.value);
                setVisibleCount(24);
              }}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#1A1C18]/40 border border-[#F4EFE6]/[0.05] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]/60"
            >
              <option value="all">
                All 47 Kenyan Counties ({universities.length} institutions)
              </option>
              {countySummary.map((entry) => (
                <option key={entry.county} value={entry.county}>
                  {entry.county} County ({entry.universityCount}{' '}
                  {entry.universityCount === 1 ? 'uni' : 'unis'} · {entry.areaCount} areas)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCounty('all');
              setVisibleCount(24);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedCounty === 'all'
                ? 'bg-[#F4EFE6] text-[#1A1C18]'
                : 'bg-[#1A1C18]/45 text-[#B8B1A5] hover:text-[#F4EFE6]'
            }`}
          >
            All Counties
          </button>
          {HIGHLIGHT_COUNTIES.map((county) => (
            <button
              key={county}
              type="button"
              onClick={() => {
                setSelectedCounty(county);
                setVisibleCount(24);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedCounty === county
                  ? 'bg-[#F4EFE6] text-[#1A1C18]'
                  : 'bg-[#1A1C18]/45 text-[#B8B1A5] hover:text-[#F4EFE6]'
              }`}
            >
              {county}
            </button>
          ))}

          {(selectedCounty !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCounty('all');
                setSearchQuery('');
                setVisibleCount(24);
              }}
              className="ml-auto text-xs font-mono font-semibold text-[#C9894B] hover:underline cursor-pointer"
            >
              Reset Directory
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-mono text-[#B8B1A5] tabular-nums">
        <span>
          Showing {visibleUniversities.length} of {filteredUniversities.length} universities
          {selectedCounty !== 'all' ? ` in ${selectedCounty} County` : ' across 47 counties'}
        </span>
      </div>

      {filteredUniversities.length === 0 ? (
        <div className="py-16 text-center bg-[#F4EFE6]/[0.025] backdrop-blur-xl rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.22)] space-y-3">
          <GraduationCap className="w-10 h-10 text-[#B8B1A5] mx-auto" />
          <p className="text-base font-bold text-[#F4EFE6]">
            No universities matched "{searchQuery}"
          </p>
          <p className="text-xs text-[#B8B1A5]">
            Try searching another town, county, or accommodation estate name.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCounty('all');
              setSearchQuery('');
            }}
            className="px-5 py-2.5 rounded-2xl bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold cursor-pointer transition-colors"
          >
            Show All 47 Counties
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleUniversities.map((uni) => {
              const uniProperties = propsByUni.get(uni.id) || [];
              const minRent =
                uniProperties.length > 0
                  ? Math.min(...uniProperties.map((p) => p.pricePerMonth))
                  : 0;
              const areas = uni.accommodationAreas || [];

              return (
                <div
                  key={uni.id}
                  className="group bg-[#F4EFE6]/[0.025] hover:bg-[#F4EFE6]/[0.045] backdrop-blur-xl rounded-3xl overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.24)] transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 w-full overflow-hidden bg-[#1A1C18]/40">
                      {uni.imageUrl ? (
                        <img
                          src={normalizeAssetUrl(uni.imageUrl)}
                          alt={`${uni.name} campus in ${uni.city}, ${uni.county} County`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#1A1C18] text-[#F4EFE6]">
                          <GraduationCap className="w-12 h-12" />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A1C18]/90 via-[#1A1C18]/25 to-transparent" />

                      <div className="absolute top-3 right-3">
                        <span className="px-2.5 py-1 rounded-xl bg-[#1A1C18]/70 text-[#F4EFE6] text-[11px] font-mono font-semibold tabular-nums backdrop-blur-md">
                          {areas.length} Areas · {uni.campuses.length}{' '}
                          {uni.campuses.length === 1 ? 'Campus' : 'Campuses'}
                        </span>
                      </div>

                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#F4EFE6]/80">
                            {uni.county} County
                          </span>
                          <h2 className="font-bold text-lg text-[#F4EFE6] leading-tight truncate">
                            {uni.shortName}
                          </h2>
                        </div>

                        {uni.establishedYear && (
                          <span className="text-[11px] font-mono text-[#C9894B] shrink-0">
                            Est. {uni.establishedYear}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      <h3 className="font-bold text-sm text-[#F4EFE6]">{uni.name}</h3>

                      {uni.description && (
                        <p className="text-xs text-[#B8B1A5] line-clamp-2 leading-relaxed">
                          {uni.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-[#F4EFE6]/[0.06]">
                        <div className="flex items-center gap-1.5 text-[#B8B1A5]">
                          <MapPin className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
                          <span className="truncate">{uni.city}</span>
                        </div>
                        {uni.studentPopulation && (
                          <div className="flex items-center gap-1.5 text-[#B8B1A5]">
                            <Users className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
                            <span className="truncate">{uni.studentPopulation} Students</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#B8B1A5] uppercase tracking-wider">
                          Campuses & Gates:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {uni.campuses.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onSelectUniversity(uni.id, c.id)}
                              className="text-xs px-2.5 py-1 rounded-xl bg-[#1A1C18]/45 hover:bg-[#F4EFE6] hover:text-[#1A1C18] text-[#B8B1A5] transition-colors text-left cursor-pointer"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {areas.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <p className="text-[11px] font-semibold text-[#B8B1A5] uppercase tracking-wider flex items-center gap-1.5">
                            <Home className="w-3 h-3 text-[#C9894B]" />
                            <span>Surrounding Accommodation Areas ({areas.length}):</span>
                          </p>
                          <div className="grid grid-cols-1 gap-1.5">
                            {areas.map((area) => (
                              <button
                                key={area.name}
                                type="button"
                                onClick={() =>
                                  onSelectUniversity(uni.id, uni.campuses[0]?.id, area.name)
                                }
                                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#1A1C18]/45 hover:bg-[#2E322B]/70 text-left transition-colors cursor-pointer group/area"
                              >
                                <span className="text-xs font-semibold text-[#F4EFE6] group-hover/area:text-[#C9894B] truncate">
                                  {area.name}
                                </span>
                                <span className="text-[11px] font-mono text-[#B8B1A5] tabular-nums shrink-0">
                                  KES {(area.minRent / 1000).toFixed(1)}k–{(area.maxRent / 1000).toFixed(1)}k · {area.walkingMinutes}m
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-[#1A1C18]/35 border-t border-[#F4EFE6]/[0.06] flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-[#B8B1A5]">Live Units</p>
                      <p className="text-sm font-bold font-mono text-[#F4EFE6] tabular-nums">
                        {uniProperties.length} listed
                      </p>
                    </div>

                    {minRent > 0 ? (
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#B8B1A5]">Starting from</p>
                        <p className="text-sm font-bold font-mono text-[#C9894B] tabular-nums">
                          KES {minRent.toLocaleString()}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#B8B1A5]">Status</p>
                        <span className="text-xs text-[#B8B1A5]">Open for Listings</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectUniversity(uni.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleCount < filteredUniversities.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 24)}
                className="px-6 py-3 rounded-2xl bg-[#F4EFE6]/[0.05] hover:bg-[#F4EFE6] text-[#F4EFE6] hover:text-[#1A1C18] text-xs font-bold font-mono transition-colors cursor-pointer tabular-nums"
              >
                Show More Universities ({filteredUniversities.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
