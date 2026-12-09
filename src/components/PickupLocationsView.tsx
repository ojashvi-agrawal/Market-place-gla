import { MapPin, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { PickupLocationItem } from '../types';

interface PickupLocationsViewProps {
  pickups: PickupLocationItem[];
  onFilterMarketplaceByLocation: (locationId: string) => void;
}

export function PickupLocationsView({
  pickups,
  onFilterMarketplaceByLocation,
}: PickupLocationsViewProps) {
  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="max-w-2xl pb-6 border-b border-[#E5E3DC]">
        <p className="text-xs font-medium text-[#C2410C] mb-2">
          Safe Campus Exchange Zones
        </p>
        <h1 className="text-3xl font-semibold text-[#161615] tracking-tight">
          Verified GLA University Pickup Locations
        </h1>
        <p className="text-sm text-[#5C5B57] mt-2 leading-relaxed">
          Every listing and order on GLA Market anchors to a public, high-visibility campus spot so
          students can inspect textbooks, laptops, and bicycles safely between classes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pickups.map((loc) => (
          <article
            key={loc._id}
            className="p-6 bg-white border border-[#E5E3DC] rounded-lg flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#5C5B57]">
                <span className="font-medium text-[#C2410C]">{loc.zone}</span>
                <span className="font-mono tabular-nums">
                  {loc.activeListingsCount ?? 0} active items
                </span>
              </div>

              <h2 className="text-lg font-semibold text-[#161615] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C2410C] shrink-0" />
                <span>{loc.name}</span>
              </h2>

              <p className="text-sm text-[#43423E] leading-relaxed">{loc.landmarks}</p>

              <div className="pt-2 space-y-1.5 text-xs text-[#5C5B57]">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{loc.timings}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                  <span>{loc.safetyNote}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between">
              <span className="text-xs text-[#5C5B57] font-mono tabular-nums">
                {loc.openNeedsCount ?? 0} open requests
              </span>
              <button
                type="button"
                onClick={() => onFilterMarketplaceByLocation(loc._id)}
                className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Browse Items Here
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
