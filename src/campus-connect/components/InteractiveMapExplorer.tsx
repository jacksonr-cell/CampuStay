import React, { useState } from 'react';
import { MapPin, Navigation, ExternalLink, GraduationCap, Building2, Layers, Compass } from 'lucide-react';
import type { Property, University } from '../types.ts';

interface InteractiveMapExplorerProps {
  properties: Property[];
  universities: University[];
  selectedUniversityId?: string;
  onSelectProperty: (property: Property) => void;
}

export const InteractiveMapExplorer: React.FC<InteractiveMapExplorerProps> = ({
  properties,
  universities,
  selectedUniversityId,
  onSelectProperty
}) => {
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
    properties[0]?.id || null
  );
  const [mapEngine, setMapEngine] = useState<'google' | 'radar'>('google');

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId) || properties[0];
  const activeUni = universities.find((u) => u.id === selectedUniversityId) || universities[0];

  const mapLat = selectedProperty
    ? selectedProperty.latitude
    : activeUni?.campuses[0]?.latitude || -1.3094;
  const mapLng = selectedProperty
    ? selectedProperty.longitude
    : activeUni?.campuses[0]?.longitude || 36.8126;

  return (
    <div className="bg-[#242722] rounded-2xl overflow-hidden border border-[#F4EFE6]/16 text-[#F4EFE6]">
      {/* Map Header Bar */}
      <div className="px-6 py-4 bg-[#242722] border-b border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Navigation className="w-5 h-5 text-[#C9894B]" />
          <div>
            <h2 className="text-base font-bold flex flex-wrap items-center gap-2 text-[#F4EFE6]">
              <span>Campus Accommodation Geolocation & Map Explorer</span>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#1A1C18] text-[#B8B1A5] border border-[#F4EFE6]/15">
                Google Maps
              </span>
            </h2>
            <p className="text-xs text-[#B8B1A5]">
              Explore verified residences around {activeUni?.name || 'Kenyan Universities'} with walking distances
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 bg-[#1A1C18] rounded-lg border border-[#F4EFE6]/15 text-xs">
            <button
              type="button"
              onClick={() => setMapEngine('google')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                mapEngine === 'google'
                  ? 'bg-[#F4EFE6] text-[#1A1C18] font-bold shadow-xs'
                  : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Google Maps</span>
            </button>
            <button
              type="button"
              onClick={() => setMapEngine('radar')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                mapEngine === 'radar'
                  ? 'bg-[#F4EFE6] text-[#1A1C18] font-bold shadow-xs'
                  : 'text-[#B8B1A5] hover:text-[#F4EFE6]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Proximity Radar</span>
            </button>
          </div>

          {selectedProperty && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedProperty.latitude},${selectedProperty.longitude}&travelmode=walking`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C9894B] hover:bg-[#DDA165] text-[#1A1C18] text-xs font-bold transition-all cursor-pointer"
            >
              <span>Get Directions</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Property Fast Select Strip */}
      <div className="px-6 py-2.5 bg-[#1A1C18] border-b border-[#F4EFE6]/12 flex items-center gap-2 overflow-x-auto text-xs scrollbar-none">
        <span className="text-[#B8B1A5] text-[11px] font-semibold uppercase tracking-wider shrink-0">
          Select Location:
        </span>
        {properties.slice(0, 18).map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => setSelectedPropertyId(p.id)}
            className={`px-3 py-1 rounded-lg whitespace-nowrap transition-colors shrink-0 cursor-pointer text-xs ${
              p.id === selectedProperty?.id
                ? 'bg-[#F4EFE6] text-[#1A1C18] font-bold'
                : 'bg-[#242722] hover:bg-[#2E322B] text-[#F4EFE6] border border-[#F4EFE6]/15'
            }`}
          >
            {p.neighborhood || p.title.split(' ')[0]} · KES {p.pricePerMonth.toLocaleString()}
          </button>
        ))}
      </div>

      {/* Map View Area */}
      {mapEngine === 'google' ? (
        <div className="relative w-full h-[460px] bg-[#1A1C18]">
          <iframe
            title="Google Maps Student Accommodation Geolocation"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://maps.google.com/maps?q=${mapLat},${mapLng}&hl=en&z=16&output=embed`}
            className="w-full h-full"
          />

          {selectedProperty && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md bg-[#1A1C18]/92 backdrop-blur-xl p-4 rounded-xl border border-[#F4EFE6]/25 text-[#F4EFE6] shadow-2xl flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-mono text-[#C9894B] uppercase tracking-wider font-semibold">
                  {selectedProperty.distanceToCampusMeters}m from {selectedProperty.nearestCampusName}
                </span>
                <h4 className="font-bold text-sm text-[#F4EFE6] line-clamp-1">
                  {selectedProperty.title}
                </h4>
                <p className="text-xs text-[#B8B1A5] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
                  <span className="truncate">{selectedProperty.address}, {selectedProperty.city}</span>
                </p>
                <p className="text-xs font-mono font-bold text-[#F4EFE6] pt-0.5 tabular-nums">
                  KES {selectedProperty.pricePerMonth.toLocaleString()} / mo · Direct Landlord
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectProperty(selectedProperty)}
                className="px-3.5 py-1.5 bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold rounded-lg shrink-0 mt-1 cursor-pointer transition-colors"
              >
                Inspect
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="relative w-full h-[460px] bg-[#1A1C18] overflow-hidden select-none">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `
                radial-gradient(circle at 50% 50%, rgba(201, 137, 75, 0.14) 0%, transparent 65%),
                linear-gradient(to right, rgba(244, 239, 230, 0.06) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(244, 239, 230, 0.06) 1px, transparent 1px)
              `,
              backgroundSize: '100% 100%, 40px 40px, 40px 40px'
            }}
          />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-dashed border-[#C9894B]/55 pointer-events-none flex items-center justify-center">
            <span className="text-[10px] font-mono text-[#C9894B] bg-[#1A1C18]/90 px-2 rounded -translate-y-32">
              500m Walking Radius (5–7 mins)
            </span>
          </div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full border border-dashed border-[#F4EFE6]/25 pointer-events-none flex items-center justify-center">
            <span className="text-[10px] font-mono text-[#B8B1A5] bg-[#1A1C18]/90 px-2 rounded -translate-y-48">
              1.2km Radius (10–15 mins)
            </span>
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-[#F4EFE6] text-[#1A1C18] flex items-center justify-center shadow-lg font-bold">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="mt-1 px-2.5 py-1 bg-[#242722] border border-[#F4EFE6]/20 text-[#F4EFE6] text-xs font-bold rounded-md whitespace-nowrap">
              {activeUni?.shortName || 'Main'} Campus Gate
            </span>
          </div>

          {properties.slice(0, 8).map((prop, index) => {
            const angles = [45, 135, 220, 310, 80, 190, 270, 15];
            const distances = [110, 140, 130, 160, 120, 150, 135, 125];
            const angle = angles[index % angles.length] * (Math.PI / 180);
            const dist = distances[index % distances.length];
            const offsetX = Math.cos(angle) * dist;
            const offsetY = Math.sin(angle) * dist;
            const isCurrent = prop.id === selectedProperty?.id;

            return (
              <button
                type="button"
                key={prop.id}
                onClick={() => {
                  setSelectedPropertyId(prop.id);
                  onSelectProperty(prop);
                }}
                style={{
                  transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`,
                  top: '50%',
                  left: '50%'
                }}
                className={`absolute z-20 cursor-pointer group transition-all duration-200 ${
                  isCurrent ? 'scale-110 z-30' : 'hover:scale-105'
                }`}
              >
                <div
                  className={`p-2 rounded-xl flex items-center gap-1.5 shadow-lg transition-all border ${
                    isCurrent
                      ? 'bg-[#C9894B] text-[#1A1C18] border-[#C9894B] font-bold'
                      : 'bg-[#242722] text-[#F4EFE6] border-[#F4EFE6]/20 hover:border-[#C9894B]'
                  }`}
                >
                  <Building2 className={`w-3.5 h-3.5 ${isCurrent ? 'text-[#1A1C18]' : 'text-[#C9894B]'}`} />
                  <span className="font-mono text-xs font-bold whitespace-nowrap tabular-nums">
                    KES {(prop.pricePerMonth / 1000).toFixed(1)}k
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
