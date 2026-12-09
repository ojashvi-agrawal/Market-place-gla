import { X, Heart, Trash2, ArrowRight } from 'lucide-react';
import { formatINR } from '../lib/api';
import { MarketplaceProduct } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface WishlistDrawerProps {
  isOpen: boolean;
  items: MarketplaceProduct[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onViewProduct: (product: MarketplaceProduct) => void;
}

export function WishlistDrawer({
  isOpen,
  items,
  onClose,
  onRemove,
  onViewProduct,
}: WishlistDrawerProps) {
  if (!isOpen) return null;

  const totalValue = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-[#FAF7F2] h-full border-l border-[#E4DDD0] shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#E4DDD0]">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#C2410C] fill-[#C2410C]" />
            <h2 className="text-lg font-semibold text-[#1C1B1A]">
              Saved Wishlist ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="p-2 text-[#5E5B55] hover:text-[#1C1B1A] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="p-8 bg-white border border-[#E4DDD0] rounded-lg text-center space-y-2">
              <p className="text-sm font-medium text-[#1C1B1A]">Your wishlist is empty</p>
              <p className="text-xs text-[#5E5B55]">
                Tap the heart icon on any textbook, gadget, or hostel item to save it here while
                browsing.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item._id}
                className="p-3.5 bg-white border border-[#E4DDD0] rounded-lg flex gap-3.5"
              >
                <div className="w-20 h-20 bg-[#EFE9DF] rounded overflow-hidden shrink-0">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] text-[#5E5B55] truncate">
                      {item.storefrontCategory} · {item.simpleCondition}
                    </div>
                    <h3 className="text-sm font-semibold text-[#1C1B1A] line-clamp-1">
                      {item.title}
                    </h3>
                    <div className="font-mono text-sm font-semibold text-[#C2410C] tabular-nums mt-0.5">
                      {formatINR(item.price)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewProduct(item);
                      }}
                      className="text-xs font-semibold text-[#1C1B1A] hover:text-[#C2410C] inline-flex items-center gap-1"
                    >
                      View Product
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item._id)}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="text-xs text-[#5E5B55] hover:text-[#DC2626] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E4DDD0] flex items-center justify-between">
            <div>
              <div className="text-xs text-[#5E5B55]">Estimated Total</div>
              <div className="font-mono text-lg font-semibold text-[#1C1B1A] tabular-nums">
                {formatINR(totalValue)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#1C1B1A] hover:bg-[#33312F] text-white text-xs font-semibold rounded-md transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
