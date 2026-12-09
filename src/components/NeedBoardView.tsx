import { useEffect, useState } from 'react';
import { Plus, Loader2, Check, X, Trash2, MessageSquare } from 'lucide-react';
import { apiRequest, formatINR, formatRelativeDate } from '../lib/api';
import {
  NeedRequestItem,
  PickupLocationItem,
  PRODUCT_CATEGORIES,
  ProductItem,
  UserProfile,
} from '../types';

interface NeedBoardViewProps {
  currentUser: UserProfile | null;
  token: string | null;
  pickups: PickupLocationItem[];
  myAvailableListings: ProductItem[];
  onRequireAuth: () => void;
}

export function NeedBoardView({
  currentUser,
  token,
  pickups,
  myAvailableListings,
  onRequireAuth,
}: NeedBoardViewProps) {
  const [needs, setNeeds] = useState<NeedRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'fulfilled'>('all');
  const [showPostForm, setShowPostForm] = useState(false);

  // Create Need form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Books & Notes');
  const [maxBudget, setMaxBudget] = useState('');
  const [urgency, setUrgency] = useState<'Urgent (48h)' | 'This Week' | 'Flexible'>('This Week');
  const [preferredPickup, setPreferredPickup] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Offer reply form state
  const [replyingNeedId, setReplyingNeedId] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerProductId, setOfferProductId] = useState('');
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);

  const loadNeeds = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await apiRequest<{ needs: NeedRequestItem[] }>(
        `/api/needs?${params.toString()}`,
        { token }
      );
      setNeeds(res.needs);
    } catch {
      setNeeds([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNeeds();
  }, [categoryFilter, statusFilter]);

  useEffect(() => {
    if (pickups.length > 0 && !preferredPickup) {
      setPreferredPickup(pickups[0]._id);
    }
  }, [pickups, preferredPickup]);

  const handleCreateNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ need: NeedRequestItem }>('/api/needs', {
        method: 'POST',
        token,
        body: {
          title,
          description,
          category,
          maxBudget: Number(maxBudget),
          urgency,
          preferredPickup: preferredPickup || undefined,
        },
      });
      setNeeds((prev) => [res.need, ...prev]);
      setTitle('');
      setDescription('');
      setMaxBudget('');
      setShowPostForm(false);
    } catch (err: any) {
      setFormError(err?.message || 'Could not post request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOffer = async (e: React.FormEvent, needId: string) => {
    e.preventDefault();
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }
    setOfferError(null);
    setOfferSubmitting(true);
    try {
      const res = await apiRequest<{ need: NeedRequestItem }>(`/api/needs/${needId}/offers`, {
        method: 'POST',
        token,
        body: {
          offerPrice: Number(offerPrice),
          message: offerMessage,
          productId: offerProductId || undefined,
        },
      });
      setNeeds((prev) => prev.map((n) => (n._id === needId ? res.need : n)));
      setReplyingNeedId(null);
      setOfferPrice('');
      setOfferMessage('');
      setOfferProductId('');
    } catch (err: any) {
      setOfferError(err?.message || 'Could not send offer.');
    } finally {
      setOfferSubmitting(false);
    }
  };

  const handleOfferDecision = async (
    needId: string,
    offerId: string,
    status: 'accepted' | 'declined'
  ) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ need: NeedRequestItem }>(
        `/api/needs/${needId}/offers/${offerId}`,
        {
          method: 'PATCH',
          token,
          body: { status },
        }
      );
      setNeeds((prev) => prev.map((n) => (n._id === needId ? res.need : n)));
    } catch {
      // Ignore transient error
    }
  };

  const handleDeleteNeed = async (needId: string) => {
    if (!token) return;
    try {
      await apiRequest(`/api/needs/${needId}`, { method: 'DELETE', token });
      setNeeds((prev) => prev.filter((n) => n._id !== needId));
    } catch {
      // Ignore
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#E5E3DC]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#C2410C] mb-2">
            Need It? Post It! · Campus Demand Board
          </p>
          <h1 className="text-3xl font-semibold text-[#161615] tracking-tight">
            Request items before buying brand new
          </h1>
          <p className="text-sm text-[#5C5B57] mt-2 leading-relaxed">
            Post textbooks, calculators, lab gear, or hostel essentials you need with your max
            budget. Seniors and fellow students with idle items can pitch offers directly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!currentUser) {
              onRequireAuth();
              return;
            }
            setShowPostForm((v) => !v);
          }}
          className="px-5 py-2.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showPostForm ? 'Hide Request Form' : 'Post a Need Request'}
        </button>
      </div>

      {showPostForm && currentUser && (
        <form
          onSubmit={handleCreateNeed}
          className="p-6 bg-white border border-[#E5E3DC] rounded-lg space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#161615]">Publish Campus Need Request</h2>
          {formError && (
            <div className="p-3 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">
                What do you need?
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Engineering Graphics Drafter & Set Square"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Max Budget (₹)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  placeholder="600"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1">Urgency</label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as any)}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                >
                  <option value="Urgent (48h)">Urgent (48h)</option>
                  <option value="This Week">This Week</option>
                  <option value="Flexible">Flexible</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1">
                Preferred Campus Pickup Spot
              </label>
              <select
                value={preferredPickup}
                onChange={(e) => setPreferredPickup(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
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
            <label className="block text-xs font-medium text-[#161615] mb-1">
              Details & Preferred Condition
            </label>
            <textarea
              required
              minLength={8}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specify edition, model number, or date you need it by..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowPostForm(false)}
              className="px-4 py-2 text-sm text-[#5C5B57] hover:text-[#161615]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-medium rounded-md flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Publish Request
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-md">
          {(['all', 'open', 'fulfilled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#161615] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#161615]'
              }`}
            >
              {st === 'all' ? 'All Requests' : st}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter need requests by category"
          className="px-3.5 py-2 text-xs font-medium bg-white border border-[#D8D5CD] rounded-md text-[#161615]"
        >
          <option value="All">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#C2410C]" />
        </div>
      ) : needs.length === 0 ? (
        <div className="p-12 bg-white border border-[#E5E3DC] rounded-lg text-center">
          <p className="text-sm text-[#5C5B57]">
            No campus need requests match your current filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {needs.map((need) => {
            const isRequester = Boolean(currentUser && need.requester?._id === currentUser.id);
            return (
              <article
                key={need._id}
                className="p-6 bg-white border border-[#E5E3DC] rounded-lg flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-xs text-[#5C5B57] flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{need.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          need.urgency === 'Urgent (48h)'
                            ? 'font-semibold text-[#B45309]'
                            : 'text-[#5C5B57]'
                        }
                      >
                        {need.urgency}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-medium text-[#161615]">{need.status}</span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#C2410C] tabular-nums whitespace-nowrap shrink-0">
                      Up to {formatINR(need.maxBudget)}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-[#161615] leading-snug">
                    {need.title}
                  </h3>
                  <p className="text-sm text-[#43423E] leading-relaxed">{need.description}</p>

                  <div className="pt-2 text-xs text-[#5C5B57] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-[#161615]">{need.requester?.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {need.requester?.department} ({need.requester?.year})
                    </span>
                    {need.preferredPickup && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Meet at {need.preferredPickup.name}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(need.createdAt)}</span>
                  </div>
                </div>

                {/* Seller Offers Section */}
                <div className="pt-4 border-t border-[#E5E3DC] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#161615]">
                      Student Offers ({need.offers?.length || 0})
                    </span>
                    <div className="flex items-center gap-2">
                      {isRequester && (
                        <button
                          type="button"
                          onClick={() => handleDeleteNeed(need._id)}
                          className="text-xs text-[#DC2626] hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                      {!isRequester && need.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) {
                              onRequireAuth();
                              return;
                            }
                            setReplyingNeedId(replyingNeedId === need._id ? null : need._id);
                            setOfferError(null);
                          }}
                          className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          {replyingNeedId === need._id ? 'Cancel Offer' : 'I Have This Item'}
                        </button>
                      )}
                    </div>
                  </div>

                  {need.offers?.length > 0 && (
                    <div className="space-y-2.5">
                      {need.offers.map((offer) => (
                        <div
                          key={offer._id}
                          className="p-3 bg-[#FAF9F6] border border-[#E5E3DC] rounded-md space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#161615]">
                              {offer.seller?.name} ·{' '}
                              <span className="font-normal text-[#5C5B57]">
                                {offer.seller?.department}
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-[#161615] tabular-nums">
                              {formatINR(offer.offerPrice)}
                            </span>
                          </div>
                          <p className="text-xs text-[#43423E]">{offer.message}</p>
                          {offer.product && (
                            <div className="text-[11px] text-[#C2410C] font-medium">
                              Linked listing: {offer.product.title}
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] capitalize font-medium text-[#5C5B57]">
                              Status: {offer.status}
                            </span>
                            {isRequester && offer.status === 'pending' && need.status === 'open' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOfferDecision(need._id, offer._id, 'accepted')
                                  }
                                  className="px-2.5 py-1 bg-[#C2410C] text-white text-[11px] font-medium rounded inline-flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" />
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOfferDecision(need._id, offer._id, 'declined')
                                  }
                                  className="px-2.5 py-1 border border-[#D8D5CD] text-[#5C5B57] text-[11px] font-medium rounded inline-flex items-center gap-1"
                                >
                                  <X className="w-3 h-3" />
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyingNeedId === need._id && (
                    <form
                      onSubmit={(e) => handleSendOffer(e, need._id)}
                      className="p-3.5 bg-[#FAF9F6] border border-[#D8D5CD] rounded-md space-y-3"
                    >
                      {offerError && (
                        <div className="text-xs text-[#991B1B] font-medium">{offerError}</div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[#161615] mb-1">
                            Your Offer Price (₹)
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            value={offerPrice}
                            onChange={(e) => setOfferPrice(e.target.value)}
                            placeholder={String(need.maxBudget)}
                            className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#D8D5CD] rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#161615] mb-1">
                            Link Your Listing (Optional)
                          </label>
                          <select
                            value={offerProductId}
                            onChange={(e) => setOfferProductId(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D8D5CD] rounded"
                          >
                            <option value="">No linked listing</option>
                            {myAvailableListings.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <textarea
                        required
                        minLength={5}
                        rows={2}
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        placeholder="Mention condition and when you can meet on campus..."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#D8D5CD] rounded"
                      />
                      <button
                        type="submit"
                        disabled={offerSubmitting}
                        className="px-4 py-1.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-medium rounded inline-flex items-center gap-1.5"
                      >
                        {offerSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Send Offer
                      </button>
                    </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
