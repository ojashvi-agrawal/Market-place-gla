import { Heart, MapPin, Star, ArrowRight } from 'lucide-react';
import { formatINR } from '../lib/api';
import { MarketplaceProduct } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: MarketplaceProduct;
  isWishlisted: boolean;
  onViewProduct: (product: MarketplaceProduct) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onViewProduct,
  onToggleWishlist,
}: ProductCardProps) {
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  const hasGenuineRating = !product.isDemo && product.seller?.ratingCount > 0;

  return (
    <article className="group bg-white border border-[#E4DDD0] hover:border-[#C2410C]/50 rounded-lg overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between">
      <div>
        <div
          onClick={() => onViewProduct(product)}
          className="relative aspect-[4/3] bg-[#EFE9DF] overflow-hidden cursor-pointer"
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.title}
            fallbackTitle={product.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product._id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-3 right-3 p-2 rounded-md border transition-colors ${
              isWishlisted
                ? 'bg-[#C2410C] border-[#C2410C] text-white'
                : 'bg-white/95 border-[#E4DDD0] text-[#1C1B1A] hover:border-[#C2410C] hover:text-[#C2410C]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`} />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#5E5B55]">
            <span className="truncate">
              {product.storefrontCategory} · {product.simpleCondition}
            </span>
            {product.isDemo ? (
              <span className="font-medium text-[#8C6D46] shrink-0">Demo Preview</span>
            ) : product.status !== 'available' ? (
              <span className="capitalize font-semibold text-[#C2410C] shrink-0">
                {product.status}
              </span>
            ) : product.allowSwap ? (
              <span className="font-medium text-[#C2410C] shrink-0">Swap open</span>
            ) : null}
          </div>

          <h3
            onClick={() => onViewProduct(product)}
            className="text-base font-semibold text-[#1C1B1A] leading-snug line-clamp-2 cursor-pointer group-hover:text-[#C2410C] transition-colors"
          >
            {product.title}
          </h3>

          <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5 pt-0.5">
            <span className="font-mono text-lg font-semibold text-[#1C1B1A] tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="font-mono text-xs text-[#7D786F] line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="text-xs font-semibold text-[#C2410C] font-mono tabular-nums">
                  {discountPct}% off
                </span>
              </>
            )}
          </div>

          <div className="pt-1 flex items-center justify-between gap-2 text-xs text-[#5E5B55]">
            <span className="truncate">
              {product.seller?.name}
              {!product.isDemo && product.seller?.department
                ? ` · ${product.seller.department}`
                : ''}
            </span>
            {hasGenuineRating && (
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#1C1B1A] shrink-0 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#C2410C] text-[#C2410C]" />
                {product.seller.ratingAverage.toFixed(1)} ({product.seller.ratingCount})
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[#E4DDD0] bg-[#FAF7F2]/60 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 text-xs text-[#5E5B55] truncate">
          <MapPin className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
          <span className="truncate">{product.pickupLocation?.name || 'GLA Campus'}</span>
        </span>
        <button
          type="button"
          onClick={() => onViewProduct(product)}
          className="text-xs font-semibold text-[#1C1B1A] hover:text-[#C2410C] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
        >
          View Product
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
