import { useEffect, useState } from 'react';
import {
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Star,
  Check,
  X,
  Loader2,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';
import { apiRequest, formatINR, formatRelativeDate } from '../lib/api';
import {
  OrderItem,
  ProductItem,
  SwapRequestItem,
  UserProfile,
} from '../types';
import { SafeImage } from './SafeImage';

interface DashboardViewProps {
  currentUser: UserProfile | null;
  token: string | null;
  onRequireAuth: () => void;
  onLogout: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onOpenNewListing: () => void;
  onOpenEditListing: (product: ProductItem) => void;
  onListingsChanged: () => void;
}

const REVIEW_TAGS = ['Punctual', 'Item as Described', 'Fair Price', 'Helpful Student', 'Safe Meetup'];

export function DashboardView({
  currentUser,
  token,
  onRequireAuth,
  onLogout,
  onUserUpdated,
  onOpenNewListing,
  onOpenEditListing,
  onListingsChanged,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'swaps' | 'listings' | 'profile'>('orders');
  const [loading, setLoading] = useState(false);

  const [buyingOrders, setBuyingOrders] = useState<OrderItem[]>([]);
  const [sellingOrders, setSellingOrders] = useState<OrderItem[]>([]);
  const [incomingSwaps, setIncomingSwaps] = useState<SwapRequestItem[]>([]);
  const [outgoingSwaps, setOutgoingSwaps] = useState<SwapRequestItem[]>([]);
  const [myListings, setMyListings] = useState<ProductItem[]>([]);

  // Handover code verification input per order ID
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  // Review modal state
  const [reviewOrder, setReviewOrder] = useState<OrderItem | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewTags, setReviewTags] = useState<string[]>(['Punctual', 'Item as Described']);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Profile editor state
  const [profName, setProfName] = useState('');
  const [profDept, setProfDept] = useState('');
  const [profYear, setProfYear] = useState('');
  const [profHostel, setProfHostel] = useState('');
  const [profRoll, setProfRoll] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profBio, setProfBio] = useState('');
  const [profSaving, setProfSaving] = useState(false);
  const [profFeedback, setProfFeedback] = useState<string | null>(null);

  const loadDashboardData = async () => {
    if (!token || !currentUser) return;
    setLoading(true);
    setActionError(null);
    try {
      const [ordersRes, swapsRes, listingsRes] = await Promise.all([
        apiRequest<{ buying: OrderItem[]; selling: OrderItem[] }>('/api/orders', { token }),
        apiRequest<{ incoming: SwapRequestItem[]; outgoing: SwapRequestItem[] }>('/api/swaps', {
          token,
        }),
        apiRequest<{ products: ProductItem[] }>('/api/products?mine=true', { token }),
      ]);
      setBuyingOrders(ordersRes.buying);
      setSellingOrders(ordersRes.selling);
      setIncomingSwaps(swapsRes.incoming);
      setOutgoingSwaps(swapsRes.outgoing);
      setMyListings(listingsRes.products);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to refresh dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser || !token) {
      // Clear any previous state immediately on logout/account switch
      setBuyingOrders([]);
      setSellingOrders([]);
      setIncomingSwaps([]);
      setOutgoingSwaps([]);
      setMyListings([]);
      return;
    }

    setProfName(currentUser.name || '');
    setProfDept(currentUser.department || '');
    setProfYear(currentUser.year || '');
    setProfHostel(currentUser.hostelOrBlock || '');
    setProfRoll(currentUser.universityId || '');
    setProfPhone(currentUser.phone || '');
    setProfBio(currentUser.bio || '');

    loadDashboardData();
  }, [currentUser?.id, token]);

  if (!currentUser || !token) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-20 text-center space-y-5">
        <div className="p-10 bg-white border border-[#E5E3DC] rounded-lg space-y-4">
          <h1 className="text-2xl font-semibold text-[#161615]">
            Student Account Sign-In Required
          </h1>
          <p className="text-sm text-[#5C5B57] max-w-md mx-auto leading-relaxed">
            Your orders, meetup verification codes, campus swaps, and personal profile are private
            and require a fresh sign-in each visit.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-2.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md transition-colors"
          >
            Sign In to My Account
          </button>
        </div>
      </section>
    );
  }

  const handleOrderStatus = async (
    orderId: string,
    status: OrderItem['status'],
    meetupCode?: string
  ) => {
    setActionError(null);
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status, meetupCode },
      });
      await loadDashboardData();
      onListingsChanged();
    } catch (err: any) {
      setActionError(err?.message || 'Could not update order status.');
    }
  };

  const handleSwapStatus = async (swapId: string, status: SwapRequestItem['status']) => {
    setActionError(null);
    try {
      await apiRequest(`/api/swaps/${swapId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await loadDashboardData();
      onListingsChanged();
    } catch (err: any) {
      setActionError(err?.message || 'Could not update swap request.');
    }
  };

  const handleDeleteListing = async (productId: string) => {
    setActionError(null);
    try {
      await apiRequest(`/api/products/${productId}`, {
        method: 'DELETE',
        token,
      });
      setMyListings((prev) => prev.filter((p) => p._id !== productId));
      onListingsChanged();
    } catch (err: any) {
      setActionError(err?.message || 'Could not delete listing.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSaving(true);
    setProfFeedback(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/me', {
        method: 'PATCH',
        token,
        body: {
          name: profName,
          department: profDept,
          year: profYear,
          hostelOrBlock: profHostel,
          universityId: profRoll,
          phone: profPhone,
          bio: profBio,
        },
      });
      onUserUpdated(res.user);
      setProfFeedback('Profile saved to database.');
    } catch (err: any) {
      setProfFeedback(err?.message || 'Failed to update profile.');
    } finally {
      setProfSaving(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setReviewSubmitting(true);
    setActionError(null);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        token,
        body: {
          orderId: reviewOrder._id,
          rating: reviewRating,
          comment: reviewComment,
          tags: reviewTags,
        },
      });
      setReviewOrder(null);
      setReviewComment('');
      await loadDashboardData();
    } catch (err: any) {
      setActionError(err?.message || 'Could not submit review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <p className="text-xs text-[#5C5B57]">
            {currentUser.email} · {currentUser.department} · {currentUser.year}
          </p>
          <h1 className="text-3xl font-semibold text-[#161615] mt-1">
            {currentUser.name}&rsquo;s Campus Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenNewListing}
            className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Listing
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 bg-white border border-[#D8D5CD] hover:border-[#161615] text-[#161615] text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Dashboard Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-md w-fit">
        {(
          [
            { id: 'orders', label: `Orders (${buyingOrders.length + sellingOrders.length})` },
            { id: 'swaps', label: `Swaps (${incomingSwaps.length + outgoingSwaps.length})` },
            { id: 'listings', label: `My Listings (${myListings.length})` },
            { id: 'profile', label: 'My Profile' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-[#161615] shadow-xs'
                : 'text-[#5C5B57] hover:text-[#161615]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#C2410C]" />
        </div>
      ) : activeTab === 'orders' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Buying Requests */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#161615]">
              Purchase Requests Sent ({buyingOrders.length})
            </h2>
            {buyingOrders.length === 0 ? (
              <div className="p-6 bg-white border border-[#E5E3DC] rounded-lg text-sm text-[#5C5B57]">
                You haven&rsquo;t requested to buy any items yet.
              </div>
            ) : (
              buyingOrders.map((order) => (
                <div
                  key={order._id}
                  className="p-5 bg-white border border-[#E5E3DC] rounded-lg space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#5C5B57]">
                        Seller: {order.seller?.name} · {formatRelativeDate(order.createdAt)}
                      </div>
                      <h3 className="text-base font-semibold text-[#161615] mt-0.5">
                        {order.product?.title || 'Removed Listing'}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#161615] tabular-nums">
                      {formatINR(order.amount)}
                    </span>
                  </div>

                  <div className="text-xs text-[#43423E] space-y-1">
                    <div>
                      Pickup: <strong>{order.pickupLocation?.name}</strong> · {order.preferredSlot}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="capitalize font-semibold text-[#C2410C]">
                        Status: {order.status.replace(/_/g, ' ')}
                      </span>
                      {['pending', 'accepted', 'ready_for_pickup'].includes(order.status) && (
                        <span className="font-mono text-xs bg-[#EFECE5] px-2 py-0.5 rounded">
                          Handover Code: {order.meetupCode}
                        </span>
                      )}
                    </div>
                  </div>

                  {order.sellerNote && (
                    <p className="text-xs text-[#5C5B57] bg-[#FAF9F6] p-2.5 rounded border border-[#E5E3DC]">
                      Seller note: {order.sellerNote}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['pending', 'accepted', 'ready_for_pickup'].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(order._id, 'cancelled')}
                        className="px-3 py-1.5 border border-[#D8D5CD] text-xs font-medium text-[#5C5B57] hover:text-[#161615] rounded"
                      >
                        Cancel Request
                      </button>
                    )}
                    {order.status === 'completed' && !order.hasReviewed && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewOrder(order);
                          setReviewRating(5);
                          setReviewComment('');
                        }}
                        className="px-3 py-1.5 bg-[#C2410C] text-white text-xs font-medium rounded inline-flex items-center gap-1.5"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Leave Verified Review
                      </button>
                    )}
                    {order.hasReviewed && (
                      <span className="text-xs text-[#C2410C] font-medium inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Review Submitted
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Selling Requests */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#161615]">
              Incoming Buyer Orders ({sellingOrders.length})
            </h2>
            {sellingOrders.length === 0 ? (
              <div className="p-6 bg-white border border-[#E5E3DC] rounded-lg text-sm text-[#5C5B57]">
                No incoming purchase requests for your listings yet.
              </div>
            ) : (
              sellingOrders.map((order) => (
                <div
                  key={order._id}
                  className="p-5 bg-white border border-[#E5E3DC] rounded-lg space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#5C5B57]">
                        Buyer: {order.buyer?.name} ({order.buyer?.department}) ·{' '}
                        {formatRelativeDate(order.createdAt)}
                      </div>
                      <h3 className="text-base font-semibold text-[#161615] mt-0.5">
                        {order.product?.title || 'Listing'}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#161615] tabular-nums">
                      {formatINR(order.amount)}
                    </span>
                  </div>

                  <div className="text-xs text-[#43423E] space-y-1">
                    <div>
                      Spot: <strong>{order.pickupLocation?.name}</strong> · {order.preferredSlot}
                    </div>
                    {order.buyerNote && (
                      <div className="text-[#5C5B57]">Buyer note: &ldquo;{order.buyerNote}&rdquo;</div>
                    )}
                    <div className="capitalize font-semibold text-[#C2410C] pt-1">
                      Status: {order.status.replace(/_/g, ' ')}
                    </div>
                  </div>

                  {order.status === 'pending' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(order._id, 'accepted')}
                        className="px-3.5 py-1.5 bg-[#C2410C] text-white text-xs font-medium rounded inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept & Reserve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(order._id, 'declined')}
                        className="px-3.5 py-1.5 border border-[#D8D5CD] text-[#5C5B57] text-xs font-medium rounded inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  )}

                  {['accepted', 'ready_for_pickup'].includes(order.status) && (
                    <div className="pt-2 border-t border-[#E5E3DC] space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => handleOrderStatus(order._id, 'ready_for_pickup')}
                            className="px-3 py-1.5 bg-[#EFECE5] text-[#161615] text-xs font-medium rounded"
                          >
                            Mark Ready at Spot
                          </button>
                        )}
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="Buyer 4-digit code"
                          value={codeInputs[order._id] || ''}
                          onChange={(e) =>
                            setCodeInputs((prev) => ({ ...prev, [order._id]: e.target.value }))
                          }
                          className="w-36 px-2.5 py-1.5 text-xs font-mono bg-[#FAF9F6] border border-[#D8D5CD] rounded"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleOrderStatus(order._id, 'completed', codeInputs[order._id])
                          }
                          className="px-3.5 py-1.5 bg-[#C2410C] text-white text-xs font-medium rounded"
                        >
                          Verify & Complete
                        </button>
                      </div>
                      <p className="text-[11px] text-[#5C5B57]">
                        Ask the buyer for their 4-digit Handover Code when meeting on campus.
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeTab === 'swaps' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#161615]">
              Incoming Swap Proposals ({incomingSwaps.length})
            </h2>
            {incomingSwaps.length === 0 ? (
              <div className="p-6 bg-white border border-[#E5E3DC] rounded-lg text-sm text-[#5C5B57]">
                No incoming swap proposals yet.
              </div>
            ) : (
              incomingSwaps.map((swap) => (
                <div
                  key={swap._id}
                  className="p-5 bg-white border border-[#E5E3DC] rounded-lg space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[#5C5B57]">
                    <span>From {swap.proposer?.name}</span>
                    <span className="capitalize font-semibold text-[#C2410C]">{swap.status}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex-1 p-2.5 bg-[#FAF9F6] border border-[#E5E3DC] rounded">
                      <div className="text-[11px] text-[#5C5B57]">They Offer</div>
                      <div className="font-semibold text-[#161615] truncate">
                        {swap.offeredProduct?.title}
                      </div>
                    </div>
                    <ArrowLeftRight className="w-4 h-4 text-[#C2410C] shrink-0" />
                    <div className="flex-1 p-2.5 bg-[#FAF9F6] border border-[#E5E3DC] rounded">
                      <div className="text-[11px] text-[#5C5B57]">Your Item</div>
                      <div className="font-semibold text-[#161615] truncate">
                        {swap.requestedProduct?.title}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-[#5C5B57]">
                    Cash adjustment:{' '}
                    <span className="font-mono text-[#161615]">
                      {swap.cashAdjustment === 0
                        ? 'Even trade (₹0)'
                        : `${formatINR(Math.abs(swap.cashAdjustment))} ${
                            swap.cashAdjustment > 0 ? 'added by proposer' : 'requested by proposer'
                          }`}
                    </span>{' '}
                    · Meetup at {swap.pickupLocation?.name}
                  </div>
                  {swap.message && <p className="text-xs text-[#43423E]">{swap.message}</p>}
                  {swap.status === 'pending' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSwapStatus(swap._id, 'accepted')}
                        className="px-3.5 py-1.5 bg-[#C2410C] text-white text-xs font-medium rounded"
                      >
                        Accept Swap
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwapStatus(swap._id, 'declined')}
                        className="px-3.5 py-1.5 border border-[#D8D5CD] text-[#5C5B57] text-xs font-medium rounded"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                  {swap.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => handleSwapStatus(swap._id, 'completed')}
                      className="px-3.5 py-1.5 bg-[#C2410C] text-white text-xs font-medium rounded"
                    >
                      Mark Swap Completed
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#161615]">
              Outgoing Swap Proposals ({outgoingSwaps.length})
            </h2>
            {outgoingSwaps.length === 0 ? (
              <div className="p-6 bg-white border border-[#E5E3DC] rounded-lg text-sm text-[#5C5B57]">
                You haven&rsquo;t proposed any item swaps yet.
              </div>
            ) : (
              outgoingSwaps.map((swap) => (
                <div
                  key={swap._id}
                  className="p-5 bg-white border border-[#E5E3DC] rounded-lg space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[#5C5B57]">
                    <span>To {swap.receiver?.name}</span>
                    <span className="capitalize font-semibold text-[#C2410C]">{swap.status}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex-1 p-2.5 bg-[#FAF9F6] border border-[#E5E3DC] rounded">
                      <div className="text-[11px] text-[#5C5B57]">Your Item</div>
                      <div className="font-semibold text-[#161615] truncate">
                        {swap.offeredProduct?.title}
                      </div>
                    </div>
                    <ArrowLeftRight className="w-4 h-4 text-[#C2410C] shrink-0" />
                    <div className="flex-1 p-2.5 bg-[#FAF9F6] border border-[#E5E3DC] rounded">
                      <div className="text-[11px] text-[#5C5B57]">Requested</div>
                      <div className="font-semibold text-[#161615] truncate">
                        {swap.requestedProduct?.title}
                      </div>
                    </div>
                  </div>
                  {['pending', 'accepted'].includes(swap.status) && (
                    <button
                      type="button"
                      onClick={() => handleSwapStatus(swap._id, 'cancelled')}
                      className="px-3.5 py-1.5 border border-[#D8D5CD] text-[#5C5B57] text-xs font-medium rounded"
                    >
                      Cancel Proposal
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeTab === 'listings' ? (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="p-10 bg-white border border-[#E5E3DC] rounded-lg text-center space-y-3">
              <p className="text-sm text-[#5C5B57]">
                You haven&rsquo;t posted any campus listings yet.
              </p>
              <button
                type="button"
                onClick={onOpenNewListing}
                className="px-4 py-2 bg-[#C2410C] text-white text-xs font-medium rounded-md"
              >
                Post Your First Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myListings.map((item) => (
                <div
                  key={item._id}
                  className="bg-white border border-[#E5E3DC] rounded-lg overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#EFECE5]">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5C5B57]">
                        <span>{item.category}</span>
                        <span className="capitalize font-semibold text-[#161615]">
                          {item.status}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#161615] line-clamp-1">
                        {item.title}
                      </h3>
                      <div className="font-mono text-sm font-semibold text-[#161615] tabular-nums">
                        {formatINR(item.price)}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEditListing(item)}
                      className="text-xs font-medium text-[#C2410C] hover:underline inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteListing(item._id)}
                      className="text-xs font-medium text-[#DC2626] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl p-6 bg-white border border-[#E5E3DC] rounded-lg space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E5E3DC] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#161615]">Student Profile Details</h2>
              <p className="text-xs text-[#5C5B57]">
                Private fields (email, roll ID, phone) stay strictly protected under your account.
              </p>
            </div>
            <div className="text-right">
              <div className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#161615]">
                <Star className="w-4 h-4 fill-[#B45309] text-[#B45309]" />
                {currentUser.ratingCount > 0 ? currentUser.ratingAverage.toFixed(1) : 'New'}
              </div>
              <div className="text-[11px] text-[#5C5B57]">
                {currentUser.ratingCount} verified reviews
              </div>
            </div>
          </div>

          {profFeedback && (
            <div className="p-3 text-xs font-medium bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-md">
              {profFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">
                University Roll ID
              </label>
              <input
                type="text"
                value={profRoll}
                onChange={(e) => setProfRoll(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">Department</label>
              <input
                type="text"
                value={profDept}
                onChange={(e) => setProfDept(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">Year</label>
              <input
                type="text"
                value={profYear}
                onChange={(e) => setProfYear(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">
                Hostel / Block
              </label>
              <input
                type="text"
                value={profHostel}
                onChange={(e) => setProfHostel(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#161615] mb-1">
              Phone (Private)
            </label>
            <input
              type="tel"
              value={profPhone}
              onChange={(e) => setProfPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#161615] mb-1">
              Campus Bio (Shown on Public Listings)
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={profBio}
              onChange={(e) => setProfBio(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={profSaving}
            className="px-5 py-2.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md inline-flex items-center gap-2"
          >
            {profSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Profile Changes
          </button>
        </form>
      )}

      {/* Verified Review Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-[#E5E3DC] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#161615]">
                Review {reviewOrder.seller?.name}
              </h3>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="p-1 text-[#5C5B57] hover:text-[#161615]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#5C5B57]">
              Verified review for <strong>{reviewOrder.product?.title}</strong>
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewRating(num)}
                      className={`p-2 rounded border ${
                        reviewRating >= num
                          ? 'border-[#B45309] bg-[#FEF3C7] text-[#B45309]'
                          : 'border-[#E5E3DC] text-[#767570]'
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${reviewRating >= num ? 'fill-[#B45309]' : ''}`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Highlights
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {REVIEW_TAGS.map((tag) => {
                    const active = reviewTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setReviewTags((prev) =>
                            active ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`px-2.5 py-1 text-xs rounded border transition-colors ${
                          active
                            ? 'border-[#C2410C] bg-[#C2410C] text-white'
                            : 'border-[#D8D5CD] text-[#5C5B57]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Review Comment
                </label>
                <textarea
                  required
                  minLength={4}
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the item condition and campus meetup?"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="w-full py-2.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md flex items-center justify-center gap-2"
              >
                {reviewSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Publish Verified Review
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
