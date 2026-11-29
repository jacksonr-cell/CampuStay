import React from 'react';
import { Heart, ShieldCheck, MapPin, Star, ArrowUpRight } from 'lucide-react';
import type { Property } from '../types.ts';

import { normalizeAssetUrl } from '../utils/assetUrl.ts';

interface PropertyCardProps {
  property: Property;
  isSaved: boolean;
  onToggleSave: (propertyId: string) => void;
  onClick: (property: Property) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  isSaved,
  onToggleSave,
  onClick
}) => {
  const primaryImg =
    normalizeAssetUrl(property.images.find((img) => img.isPrimary)?.url) ||
    normalizeAssetUrl(property.images[0]?.url) ||
    '/images/uni_strathmore_madaraka_1793557834954.jpg';

  const typeLabels: Record<string, string> = {
    studio: 'Studio Unit',
    bedsitter: 'Bedsitter',
    apartment: '1-Bedroom Apt',
    shared_room: 'Shared Hostel',
    hostel: 'Hostel Wing',
    private_room: 'Private Room'
  };

  return (
    <article
      onClick={() => onClick(property)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(property);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View ${property.title} in ${property.neighborhood}, ${property.county} County`}
      className="group bg-[#F4EFE6]/[0.025] hover:bg-[#F4EFE6]/[0.05] backdrop-blur-xl rounded-3xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9894B] transition-all duration-200 hover:-translate-y-0.5 shadow-[0_18px_46px_rgba(0,0,0,0.22)] cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1A1C18]/40">
        <img
          src={primaryImg}
          alt={`${property.nearestUniversityName} landmark — ${property.title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1C18]/60 via-transparent to-transparent pointer-events-none" />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(property.id);
          }}
          className={`absolute top-3 right-3 p-2 rounded-full transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#C9894B] text-[#1A1C18] shadow-sm'
              : 'bg-[#1A1C18]/65 text-[#F4EFE6] hover:text-[#C9894B] backdrop-blur-md'
          }`}
          title={isSaved ? 'Remove from saved' : 'Save property'}
          aria-label={isSaved ? 'Remove from saved' : 'Save property'}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#B8B1A5]">
            <span className="font-semibold text-[#F4EFE6]">
              {typeLabels[property.propertyType] || property.propertyType}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {property.county} · {property.neighborhood}
            </span>
            {property.isVerified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#4ADE80] font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Verified</span>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={property.isAvailable ? 'text-[#F4EFE6] font-medium' : 'text-[#B8B1A5]'}>
              {property.isAvailable ? 'Vacant' : 'Waitlist'}
            </span>
          </div>

          <h3 className="font-bold text-[#F4EFE6] text-base leading-snug line-clamp-1 group-hover:text-[#C9894B] transition-colors">
            {property.title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-[#B8B1A5] pt-0.5">
            <MapPin className="w-3.5 h-3.5 text-[#C9894B] shrink-0" />
            <span className="truncate">
              {property.distanceToCampusMeters}m to {property.nearestUniversityName} ({property.walkingMinutes} min walk)
            </span>
          </div>
        </div>

        <div className="pt-3.5 border-t border-[#F4EFE6]/[0.06] flex items-center justify-between gap-2">
          <div>
            <span className="text-lg font-bold font-mono text-[#F4EFE6] tabular-nums tracking-tight">
              KES {property.pricePerMonth.toLocaleString()}
            </span>
            <span className="text-xs text-[#B8B1A5] ml-1">/mo</span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[#C9894B] fill-current" />
              <span className="font-mono font-semibold text-[#F4EFE6] tabular-nums">
                {property.ratingAverage.toFixed(1)}
              </span>
              <span className="text-[#B8B1A5]">({property.reviewsCount})</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#F4EFE6] group-hover:text-[#C9894B] transition-colors">
              <span>View</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
