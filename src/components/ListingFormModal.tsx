import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import {
  PickupLocationItem,
  PRODUCT_CONDITIONS,
  ProductItem,
} from '../types';
import {
  STOREFRONT_CATEGORIES,
  StorefrontCategory,
  mapBackendToStorefrontCategory,
  mapStorefrontToBackendCategory,
} from '../data/catalog';

interface ListingFormModalProps {
  isOpen: boolean;
  token: string;
  pickups: PickupLocationItem[];
  editingProduct?: ProductItem | null;
  prefillTitle?: string;
  prefillCategory?: StorefrontCategory;
  onClose: () => void;
  onSaved: (product: ProductItem, isEdit: boolean) => void;
}

const CURATED_IMAGES = [
  {
    label: 'Laptop & Desk',
    url: '/src/assets/images/product_macbook_desk_1796813507183.jpg',
  },
  {
    label: 'Audio & Chargers',
    url: '/src/assets/images/product_audio_accessories_1796814112645.jpg',
  },
  {
    label: 'Books & Texts',
    url: '/src/assets/images/product_engineering_books_1796813506266.jpg',
  },
  {
    label: 'Notes & Files',
    url: '/src/assets/images/product_notes_stationery_1796814110837.jpg',
  },
  {
    label: 'Lab & Calculators',
    url: '/src/assets/images/product_scientific_kit_1796813509277.jpg',
  },
  {
    label: 'Hostel Lamp',
    url: '/src/assets/images/product_hostel_lamp_1796813508249.jpg',
  },
  {
    label: 'Fashion & Bags',
    url: '/src/assets/images/product_fashion_campus_1796814111743.jpg',
  },
  {
    label: 'Sports Gear',
    url: '/src/assets/images/product_sports_fitness_1796814111597.jpg',
  },
  {
    label: 'Campus Bicycle',
    url: '/src/assets/images/product_bicycle_campus_1796813506451.jpg',
  },
  {
    label: 'Room Setup',
    url: '/src/assets/images/product_room_setup_1796814110474.jpg',
  },
  {
    label: 'Gaming Gear',
    url: '/src/assets/images/product_gaming_gear_1796814110237.jpg',
  },
  {
    label: 'Study Bundle',
    url: '/src/assets/images/hero_campus_marketplace_1796813507151.jpg',
  },
];

export function ListingFormModal({
  isOpen,
  token,
  pickups,
  editingProduct,
  prefillTitle,
  prefillCategory,
  onClose,
  onSaved,
}: ListingFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [category, setCategory] = useState<StorefrontCategory>('Electronics');
  const [condition, setCondition] = useState<string>('Like New');
  const [pickupLocation, setPickupLocation] = useState('');
  const [imageUrl, setImageUrl] = useState(CURATED_IMAGES[0].url);
  const [allowSwap, setAllowSwap] = useState(true);
  const [swapPreferences, setSwapPreferences] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingProduct) {
      setTitle(editingProduct.title);
      setDescription(editingProduct.description);
      setPrice(String(editingProduct.price));
      setOriginalPrice(editingProduct.originalPrice ? String(editingProduct.originalPrice) : '');
      setCategory(mapBackendToStorefrontCategory(editingProduct.category, editingProduct.title));
      setCondition(editingProduct.condition);
      setPickupLocation(editingProduct.pickupLocation?._id || pickups[0]?._id || '');
      setImageUrl(editingProduct.imageUrl);
      setAllowSwap(editingProduct.allowSwap);
      setSwapPreferences(editingProduct.swapPreferences || '');
    } else {
      setTitle(prefillTitle || '');
      setDescription('');
      setPrice('');
      setOriginalPrice('');
      setCategory(prefillCategory || 'Electronics');
      setCondition('Like New');
      setPickupLocation(pickups[0]?._id || '');
      setImageUrl(CURATED_IMAGES[0].url);
      setAllowSwap(true);
      setSwapPreferences('');
    }
    setError(null);
  }, [editingProduct, prefillTitle, prefillCategory, pickups, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        title,
        description,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        category: mapStorefrontToBackendCategory(category),
        condition,
        pickupLocation,
        imageUrl,
        allowSwap,
        swapPreferences,
      };

      if (editingProduct) {
        const res = await apiRequest<{ product: ProductItem }>(
          `/api/products/${editingProduct._id}`,
          { method: 'PUT', body: payload, token }
        );
        onSaved(res.product, true);
      } else {
        const res = await apiRequest<{ product: ProductItem }>('/api/products', {
          method: 'POST',
          body: payload,
          token,
        });
        onSaved(res.product, false);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Could not save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-[#FAF7F2] border border-[#E4DDD0] rounded-lg shadow-xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E4DDD0]">
          <div>
            <h2 className="text-xl font-semibold text-[#1C1B1A]">
              {editingProduct ? 'Edit Listing' : 'Post an Item for Sale'}
            </h2>
            <p className="text-xs text-[#5E5B55] mt-0.5">
              Publish directly to the GLA Market database with a verified campus pickup spot
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing form"
            className="p-2 text-[#5E5B55] hover:text-[#1C1B1A] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
              Item Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Casio fx-991EX Scientific Calculator"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
                Asking Price (₹)
              </label>
              <input
                type="number"
                required
                min={0}
                max={500000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="850"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
                Original MRP (₹, Optional)
              </label>
              <input
                type="number"
                min={0}
                max={500000}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="1600"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              >
                {PRODUCT_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c === 'Brand New' ? 'New (Brand New)' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StorefrontCategory)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              >
                {STOREFRONT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
                Safe Campus Pickup Spot
              </label>
              <select
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              >
                {pickups.map((loc) => (
                  <option key={loc._id} value={loc._id}>
                    {loc.name} ({loc.zone})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
              Description & Usage Details
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include semester used, included accessories, and any minor wear..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1C1B1A] mb-1.5">
              Item Photo Preset or HTTPS Image URL
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-2.5">
              {CURATED_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setImageUrl(img.url)}
                  className={`p-1 rounded border text-left transition-colors ${
                    imageUrl === img.url
                      ? 'border-[#C2410C] bg-[#FFF4ED]'
                      : 'border-[#E4DDD0] bg-white hover:border-[#B8B0A2]'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.label}
                    className="w-full aspect-[4/3] object-cover rounded-xs mb-1"
                  />
                  <span className="block text-[10px] text-[#5E5B55] truncate">{img.label}</span>
                </button>
              ))}
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... or select a preset above"
              className="w-full px-3.5 py-2 text-xs font-mono bg-white border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div className="p-4 bg-white border border-[#E4DDD0] rounded-md space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowSwap}
                onChange={(e) => setAllowSwap(e.target.checked)}
                className="w-4 h-4 accent-[#C2410C]"
              />
              <span className="text-sm font-medium text-[#1C1B1A]">
                Open to Campus Swap / Barter proposals
              </span>
            </label>
            {allowSwap && (
              <input
                type="text"
                maxLength={200}
                value={swapPreferences}
                onChange={(e) => setSwapPreferences(e.target.value)}
                placeholder="What would you trade for? e.g. 4th sem textbooks or mechanical keyboard"
                className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
              />
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#5E5B55] hover:text-[#1C1B1A] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingProduct ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
