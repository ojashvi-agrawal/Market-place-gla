import { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Clock,
  Star,
  ArrowLeftRight,
  ShoppingBag,
  ShieldCheck,
  Loader2,
  Pencil,
  Trash2,
  Heart,
  Info,
  Plus,
} from 'lucide-react';
import { apiRequest, formatINR, formatRelativeDate } from '../lib/api';
import { PickupLocationItem, ProductItem, ReviewItem, UserProfile } from '../types';
import { MarketplaceProduct, StorefrontCategory, enrichLiveProduct } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  selectedProduct: MarketplaceProduct | null;
  allProducts: MarketplaceProduct[];
  currentUser: UserProfile | null;
  token: string | null;
  pickups: PickupLocationItem[];
  myAvailableListings: ProductItem[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectRelated: (product: MarketplaceProduct) => void;
  onClose: () => void;
  onRequireAuth: () => void;
  onEditListing: (product: ProductItem) => void;
  onDeleteListing: (productId: string) => void;
  onPostSimilarListing: (title: string, category: StorefrontCategory) => void;
  onOpenNeedBoard: () => void;
  onOrderCreated: () => void;
  onSwapCreated: () => void;
}

export function ProductDetailModal({
  selectedProduct,
  allProducts,
  currentUser,
  token,
  pickups,
  myAvailableListings,
  wishlistIds,
  onToggleWishlist,
  onSelectRelated,
  onClose,
  onRequireAuth,
  onEditListing,
  onDeleteListing,
  onPostSimilarListing,
  onOpenNeedBoard,
  onOrderCreated,
  onSwapCreated,
}: ProductDetailModalProps) {
  const [liveProduct, setLiveProduct] = useState<MarketplaceProduct | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'buy' | 'swap'>('buy');

  // Buy form state
  const [pickupLocationId, setPickupLocationId] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('Tomorrow 01:15 PM (Lunch Break)');
  const [buyerNote, setBuyerNote] = useState('');

  // Swap form state
  const [offeredProductId, setOfferedProductId] = useState('');
  const [cashAdjustment, setCashAdjustment] = useState('0');
  const [swapMessage, setSwapMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedProduct) {
      setLiveProduct(null);
      setReviews([]);
      return;
    }

    setFeedback(null);
    setMode('buy');

    if (selectedProduct.isDemo) {
      setLiveProduct(selectedProduct);
      setReviews([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLiveProduct(selectedProduct);

    apiRequest<{ product: ProductItem; sellerReviews: ReviewItem[] }>(
      `/api/products/${selectedProduct._id}`
    )
      .then((res) => {
        if (cancelled) return;
        setLiveProduct(enrichLiveProduct(res.product));
        setReviews(res.sellerReviews || []);
        setPickupLocationId(res.product.pickupLocation?._id || pickups[0]?._id || '');
      })
      .catch(() => {
        if (!cancelled) setLiveProduct(selectedProduct);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProduct?._id, pickups]);

  useEffect(() => {
    if (myAvailableListings.length > 0 && !offeredProductId) {
      setOfferedProductId(myAvailableListings[0]._id);
    }
  }, [myAvailableListings, offeredProductId]);

  if (!selectedProduct) return null;

  const product = liveProduct || selectedProduct;
  const isOwner = Boolean(
    !product.isDemo && currentUser && product.seller._id === currentUser.id
  );
  const isWishlisted = wishlistIds.includes(product._id);
  const savingsPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  const relatedProducts = allProducts
    .filter(
      (item) =>
        item._id !== product._id &&
        (item.storefrontCategory === product.storefrontCategory ||
          Math.abs(item.price - product.price) <= 1000)
    )
    .slice(0, 3);

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        token,
        body: {
          productId: product._id,
          pickupLocationId,
          preferredSlot,
          buyerNote,
        },
      });
      setFeedback({
        type: 'success',
        text: 'Purchase request sent! Open Dashboard -> Orders to view your 4-digit handover code.',
      });
      setBuyerNote('');
      onOrderCreated();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not place purchase request.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await apiRequest('/api/swaps', {
        method: 'POST',
        token,
        body: {
          requestedProductId: product._id,
          offeredProductId,
          cashAdjustment: Number(cashAdjustment) || 0,
          pickupLocationId,
          message: swapMessage,
        },
      });
      setFeedback({
        type: 'success',
        text: 'Swap proposal sent! Track responses in your Dashboard under Swaps.',
      });
      setSwapMessage('');
      onSwapCreated();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not submit swap proposal.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-5xl bg-[#FAF7F2] border border-[#E4DDD0] rounded-lg shadow-2xl my-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-white border-b border-[#E4DDD0]">
          <div className="text-xs text-[#5E5B55] flex items-center gap-2 truncate">
            <span className="font-medium text-[#1C1B1A]">{product.storefrontCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{product.simpleCondition}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize font-medium text-[#C2410C]">
              {product.isDemo ? 'Sample Demo Item' : product.status}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWishlist(product._id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border inline-flex items-center gap-1.5 transition-colors ${
                isWishlisted
                  ? 'bg-[#FFF4ED] border-[#C2410C] text-[#C2410C]'
                  : 'bg-white border-[#D8D1C5] text-[#1C1B1A] hover:border-[#C2410C]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#C2410C]' : ''}`} />
              {isWishlisted ? 'Saved' : 'Wishlist'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product detail"
              className="p-2 text-[#5E5B55] hover:text-[#1C1B1A] rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[84vh] overflow-y-auto">
          {loading && !liveProduct ? (
            <div className="p-16 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#C2410C]" />
            </div>
          ) : (
            <div className="p-5 sm:p-8 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left: Gallery + Description + Pickup Spot */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="bg-[#EFE9DF] border border-[#E4DDD0] rounded-lg overflow-hidden aspect-[4/3]">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.title}
                      fallbackTitle={product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#1C1B1A]">Product Description</h3>
                    <p className="text-sm text-[#43403A] leading-relaxed whitespace-pre-line">
                      {product.description}
                    </p>
                  </div>

                  <div className="p-4 bg-white border border-[#E4DDD0] rounded-md space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C]">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span>{product.pickupLocation?.name}</span>
                      <span className="text-[#5E5B55] font-normal">
                        ({product.pickupLocation?.zone})
                      </span>
                    </div>
                    <p className="text-xs text-[#5E5B55] leading-relaxed">
                      {product.pickupLocation?.landmarks}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-[#5E5B55]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {product.pickupLocation?.timings}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#C2410C]" />
                        {product.pickupLocation?.safetyNote}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Contiguous Purchase / Demo Module */}
                <div className="lg:col-span-6 space-y-6">
                  <div>
                    <h2 className="text-2xl font-semibold text-[#1C1B1A] leading-tight">
                      {product.title}
                    </h2>

                    <div className="flex items-baseline flex-wrap gap-3 mt-3">
                      <span className="text-2xl font-mono font-semibold text-[#1C1B1A] tabular-nums">
                        {formatINR(product.price)}
                      </span>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <>
                          <span className="text-sm font-mono text-[#7D786F] line-through tabular-nums">
                            {formatINR(product.originalPrice)}
                          </span>
                          <span className="text-xs font-semibold text-[#C2410C] font-mono">
                            Save {savingsPct}% vs MRP
                          </span>
                        </>
                      )}
                    </div>

                    {/* Seller Info (Genuine ratings only when ratingCount > 0) */}
                    <div className="mt-4 pt-4 border-t border-[#E4DDD0] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-[#1C1B1A]">
                          {product.seller.name}
                        </div>
                        <div className="text-xs text-[#5E5B55]">
                          {product.seller.department} · {product.seller.year} ·{' '}
                          {product.seller.hostelOrBlock}
                        </div>
                      </div>
                      {!product.isDemo && product.seller.ratingCount > 0 && (
                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1 text-sm font-mono font-semibold text-[#1C1B1A] tabular-nums">
                            <Star className="w-4 h-4 fill-[#C2410C] text-[#C2410C]" />
                            {product.seller.ratingAverage.toFixed(1)}
                          </div>
                          <div className="text-[11px] text-[#5E5B55]">
                            {product.seller.ratingCount}{' '}
                            {product.seller.ratingCount === 1 ? 'review' : 'reviews'}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {feedback && (
                    <div
                      role="alert"
                      className={`p-3.5 text-xs font-medium rounded-md border ${
                        feedback.type === 'success'
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                          : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  {product.isDemo ? (
                    <div className="p-5 bg-white border border-[#E4DDD0] rounded-md space-y-4">
                      <div className="flex items-start gap-2.5 text-xs text-[#5E5B55] leading-relaxed">
                        <Info className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                        <span>
                          This is a <strong>sample showcase listing</strong> illustrating the{' '}
                          {product.storefrontCategory} category. Demo items are not stored in the
                          database and cannot be purchased directly.
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onPostSimilarListing(product.title, product.storefrontCategory);
                          }}
                          className="flex-1 py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Sell a Real Item Like This
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenNeedBoard();
                          }}
                          className="py-2.5 px-4 bg-[#FAF7F2] border border-[#D8D1C5] hover:border-[#1C1B1A] text-[#1C1B1A] text-xs font-semibold rounded-md transition-colors"
                        >
                          Request on Need Board
                        </button>
                      </div>
                    </div>
                  ) : isOwner ? (
                    <div className="p-5 bg-white border border-[#E4DDD0] rounded-md space-y-4">
                      <p className="text-sm text-[#5E5B55]">
                        This is your live listing ({product.views} views). Manage it below or in
                        your Dashboard.
                      </p>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditListing(product);
                          }}
                          className="flex-1 py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md flex items-center justify-center gap-2 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                          Edit Listing
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteListing(product._id);
                            onClose();
                          }}
                          className="py-2.5 px-4 border border-[#DC2626] text-[#DC2626] hover:bg-[#FEF2F2] text-sm font-medium rounded-md flex items-center justify-center gap-2 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : product.status !== 'available' ? (
                    <div className="p-5 bg-[#EFE9DF] border border-[#E4DDD0] rounded-md text-sm text-[#5E5B55]">
                      This listing is currently{' '}
                      <strong className="text-[#1C1B1A]">{product.status}</strong> and cannot
                      accept new requests right now.
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E4DDD0] rounded-md p-5 space-y-4">
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFE9DF] rounded-md">
                        <button
                          type="button"
                          onClick={() => {
                            setMode('buy');
                            setFeedback(null);
                          }}
                          className={`py-2 px-3 text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                            mode === 'buy'
                              ? 'bg-white text-[#1C1B1A] shadow-xs'
                              : 'text-[#5E5B55] hover:text-[#1C1B1A]'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Request to Buy
                        </button>
                        <button
                          type="button"
                          disabled={!product.allowSwap}
                          onClick={() => {
                            setMode('swap');
                            setFeedback(null);
                          }}
                          className={`py-2 px-3 text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                            !product.allowSwap
                              ? 'opacity-45 cursor-not-allowed text-[#7D786F]'
                              : mode === 'swap'
                              ? 'bg-white text-[#1C1B1A] shadow-xs'
                              : 'text-[#5E5B55] hover:text-[#1C1B1A]'
                          }`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          {product.allowSwap ? 'Propose Swap' : 'No Swaps'}
                        </button>
                      </div>

                      {mode === 'buy' ? (
                        <form onSubmit={handleOrderSubmit} className="space-y-3.5">
                          <div>
                            <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                              Preferred Campus Meetup Spot
                            </label>
                            <select
                              value={pickupLocationId}
                              onChange={(e) => setPickupLocationId(e.target.value)}
                              className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                            >
                              {pickups.map((loc) => (
                                <option key={loc._id} value={loc._id}>
                                  {loc.name} — {loc.timings}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                              Pickup Time Slot
                            </label>
                            <input
                              type="text"
                              required
                              value={preferredSlot}
                              onChange={(e) => setPreferredSlot(e.target.value)}
                              placeholder="e.g. Today 4:30 PM after Lab"
                              className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                              Note to Seller (Optional)
                            </label>
                            <textarea
                              rows={2}
                              maxLength={500}
                              value={buyerNote}
                              onChange={(e) => setBuyerNote(e.target.value)}
                              placeholder="Questions about condition or meetup timing..."
                              className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2"
                          >
                            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                            {currentUser
                              ? `Send Purchase Request (${formatINR(product.price)})`
                              : 'Sign In to Request Purchase'}
                          </button>
                        </form>
                      ) : (
                        <form onSubmit={handleSwapSubmit} className="space-y-3.5">
                          {product.swapPreferences && (
                            <p className="text-xs text-[#5E5B55]">
                              Seller preference:{' '}
                              <span className="text-[#1C1B1A] font-medium">
                                {product.swapPreferences}
                              </span>
                            </p>
                          )}

                          {!currentUser ? (
                            <button
                              type="button"
                              onClick={onRequireAuth}
                              className="w-full py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold rounded-md"
                            >
                              Sign In to Propose a Swap
                            </button>
                          ) : myAvailableListings.length === 0 ? (
                            <div className="p-3.5 bg-[#FAF7F2] border border-[#E4DDD0] rounded text-xs text-[#5E5B55]">
                              Post at least one available listing of your own first to offer it in a
                              campus swap!
                            </div>
                          ) : (
                            <>
                              <div>
                                <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                                  Select Your Item to Trade
                                </label>
                                <select
                                  required
                                  value={offeredProductId}
                                  onChange={(e) => setOfferedProductId(e.target.value)}
                                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                                >
                                  {myAvailableListings.map((item) => (
                                    <option key={item._id} value={item._id}>
                                      {item.title} ({formatINR(item.price)})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                                    Cash Top-Up (₹)
                                  </label>
                                  <input
                                    type="number"
                                    value={cashAdjustment}
                                    onChange={(e) => setCashAdjustment(e.target.value)}
                                    placeholder="0 for even trade"
                                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                                    Meetup Spot
                                  </label>
                                  <select
                                    value={pickupLocationId}
                                    onChange={(e) => setPickupLocationId(e.target.value)}
                                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                                  >
                                    {pickups.map((loc) => (
                                      <option key={loc._id} value={loc._id}>
                                        {loc.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-[#1C1B1A] mb-1">
                                  Swap Pitch
                                </label>
                                <textarea
                                  rows={2}
                                  maxLength={500}
                                  value={swapMessage}
                                  onChange={(e) => setSwapMessage(e.target.value)}
                                  placeholder="Share item condition and propose a time to inspect both items..."
                                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                                />
                              </div>

                              <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2"
                              >
                                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                Submit Swap Proposal
                              </button>
                            </>
                          )}
                        </form>
                      )}
                    </div>
                  )}

                  {/* Genuine Seller Reviews (only for live DB listings) */}
                  {!product.isDemo && (
                    <div className="pt-2 space-y-3">
                      <h3 className="text-sm font-semibold text-[#1C1B1A]">
                        Verified Reviews for {product.seller.name}
                      </h3>
                      {reviews.length === 0 ? (
                        <p className="text-xs text-[#5E5B55]">
                          No verified transaction reviews yet.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {reviews.map((rev) => (
                            <div
                              key={rev._id}
                              className="p-3.5 bg-white border border-[#E4DDD0] rounded-md space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#1C1B1A]">
                                  {rev.reviewer?.name} ·{' '}
                                  <span className="font-normal text-[#5E5B55]">
                                    {rev.reviewer?.department}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#1C1B1A]">
                                  <Star className="w-3.5 h-3.5 fill-[#C2410C] text-[#C2410C]" />
                                  {rev.rating}.0
                                </span>
                              </div>
                              <p className="text-xs text-[#43403A] leading-relaxed">
                                {rev.comment}
                              </p>
                              {rev.tags?.length > 0 && (
                                <div className="text-[11px] text-[#5E5B55]">
                                  {rev.tags.join(' · ')} · {formatRelativeDate(rev.createdAt)}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Related Product Suggestions */}
              {relatedProducts.length > 0 && (
                <div className="pt-6 border-t border-[#E4DDD0] space-y-4">
                  <h3 className="text-base font-semibold text-[#1C1B1A]">
                    Related Campus Suggestions
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {relatedProducts.map((rel) => (
                      <button
                        key={rel._id}
                        type="button"
                        onClick={() => onSelectRelated(rel)}
                        className="text-left p-3 bg-white border border-[#E4DDD0] hover:border-[#C2410C] rounded-lg flex items-center gap-3 transition-colors"
                      >
                        <div className="w-16 h-16 bg-[#EFE9DF] rounded overflow-hidden shrink-0">
                          <SafeImage
                            src={rel.imageUrl}
                            alt={rel.title}
                            fallbackTitle={rel.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#5E5B55] truncate">
                            {rel.storefrontCategory}
                          </div>
                          <div className="text-xs font-semibold text-[#1C1B1A] line-clamp-1">
                            {rel.title}
                          </div>
                          <div className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5 tabular-nums">
                            {formatINR(rel.price)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
