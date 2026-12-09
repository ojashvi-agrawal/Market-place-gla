import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Search,
  Star,
  ArrowRight,
  ArrowLeftRight,
  Loader2,
  LogOut,
  Plus,
  Heart,
  Laptop,
  BookOpen,
  FileText,
  PenTool,
  Lamp,
  Shirt,
  Trophy,
  Bike,
  Armchair,
  Gamepad2,
  Music,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { apiRequest, formatINR } from './lib/api';
import {
  NeedRequestItem,
  PickupLocationItem,
  ProductItem,
  ReviewItem,
  UserProfile,
} from './types';
import {
  CATEGORY_META,
  DEMO_PRODUCTS,
  MarketplaceProduct,
  SimpleCondition,
  STOREFRONT_CATEGORIES,
  StorefrontCategory,
  enrichLiveProduct,
} from './data/catalog';
import { SafeImage } from './components/SafeImage';
import { ProductCard } from './components/ProductCard';
import { WishlistDrawer } from './components/WishlistDrawer';
import { AuthModal } from './components/AuthModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ListingFormModal } from './components/ListingFormModal';
import { NeedBoardView } from './components/NeedBoardView';
import { PickupLocationsView } from './components/PickupLocationsView';
import { DashboardView } from './components/DashboardView';

type AppView = 'marketplace' | 'needs' | 'pickups' | 'dashboard';

type CuratedShelf =
  | 'all'
  | 'recently_listed'
  | 'best_deals'
  | 'trending'
  | 'student_essentials'
  | 'under_100'
  | 'under_500'
  | 'books_exchange'
  | 'hostel_setup'
  | 'electronics_corner'
  | 'most_wanted'
  | 'recommended';

type SortOption = 'newest' | 'trending' | 'discount' | 'price_asc' | 'price_desc';

const HERO_IMAGE = '/src/assets/images/gla_campus_infra.webp';

const CATEGORY_ICONS: Record<StorefrontCategory, typeof Laptop> = {
  Electronics: Laptop,
  'Books & Education': BookOpen,
  'Notes & Study Materials': FileText,
  Stationery: PenTool,
  'Hostel Essentials': Lamp,
  Fashion: Shirt,
  'Sports & Fitness': Trophy,
  'Cycles & Transport': Bike,
  'Room Essentials': Armchair,
  Gaming: Gamepad2,
  Others: Music,
};

const CURATED_SHELVES: { id: CuratedShelf; label: string }[] = [
  { id: 'all', label: 'All Products' },
  { id: 'recently_listed', label: 'Recently Listed' },
  { id: 'best_deals', label: 'Best Deals' },
  { id: 'trending', label: 'Trending' },
  { id: 'student_essentials', label: 'Student Essentials' },
  { id: 'under_100', label: 'Under ₹100' },
  { id: 'under_500', label: 'Under ₹500' },
  { id: 'books_exchange', label: 'Books Exchange' },
  { id: 'hostel_setup', label: 'Hostel Room Setup' },
  { id: 'electronics_corner', label: 'Electronics Corner' },
  { id: 'most_wanted', label: 'Most Wanted' },
  { id: 'recommended', label: 'Recommended for Students' },
];

export default function App() {
  // Auth state kept strictly in React memory — refreshing always requires a fresh sign-in
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [view, setView] = useState<AppView>('marketplace');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<MarketplaceProduct | null>(null);
  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [prefillTitle, setPrefillTitle] = useState<string | undefined>(undefined);
  const [prefillCategory, setPrefillCategory] = useState<StorefrontCategory | undefined>(
    undefined
  );

  // Wishlist & Recently Viewed (in-memory shopping session state)
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<MarketplaceProduct[]>([]);

  // Live API Data
  const [liveProducts, setLiveProducts] = useState<MarketplaceProduct[]>([]);
  const [myAvailableListings, setMyAvailableListings] = useState<ProductItem[]>([]);
  const [pickups, setPickups] = useState<PickupLocationItem[]>([]);
  const [featuredNeeds, setFeaturedNeeds] = useState<NeedRequestItem[]>([]);
  const [recentReviews, setRecentReviews] = useState<ReviewItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Product Discovery Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | StorefrontCategory>('All');
  const [conditionFilter, setConditionFilter] = useState<'All' | SimpleCondition>('All');
  const [activeShelf, setActiveShelf] = useState<CuratedShelf>('all');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [swapOnly, setSwapOnly] = useState(false);
  const [liveOnly, setLiveOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const fetchPickups = useCallback(async () => {
    try {
      const res = await apiRequest<{ pickups: PickupLocationItem[] }>('/api/pickups');
      setPickups(res.pickups);
    } catch {
      setPickups([]);
    }
  }, []);

  const fetchLiveProducts = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await apiRequest<{ products: ProductItem[] }>('/api/products?sort=newest');
      setLiveProducts(res.products.map((p, idx) => enrichLiveProduct(p, idx)));
    } catch {
      setLiveProducts([]);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const fetchSideHighlights = useCallback(async () => {
    try {
      const [needsRes, reviewsRes] = await Promise.all([
        apiRequest<{ needs: NeedRequestItem[] }>('/api/needs?status=open'),
        apiRequest<{ reviews: ReviewItem[] }>('/api/reviews/recent'),
      ]);
      setFeaturedNeeds(needsRes.needs.slice(0, 3));
      setRecentReviews(reviewsRes.reviews.slice(0, 3));
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchMyAvailableListings = useCallback(async (activeToken: string | null) => {
    if (!activeToken) {
      setMyAvailableListings([]);
      return;
    }
    try {
      const res = await apiRequest<{ products: ProductItem[] }>(
        '/api/products?mine=true&status=available',
        { token: activeToken }
      );
      setMyAvailableListings(res.products);
    } catch {
      setMyAvailableListings([]);
    }
  }, []);

  useEffect(() => {
    fetchPickups();
    fetchLiveProducts();
    fetchSideHighlights();
  }, [fetchPickups, fetchLiveProducts, fetchSideHighlights]);

  useEffect(() => {
    fetchMyAvailableListings(token);
  }, [token, fetchMyAvailableListings]);

  // Combined Catalog: Live DB products first, plus clearly labeled frontend Demo Showcase products
  const allProducts = useMemo<MarketplaceProduct[]>(() => {
    if (liveOnly) return liveProducts;
    return [...liveProducts, ...DEMO_PRODUCTS];
  }, [liveProducts, liveOnly]);

  // Category counts across combined catalog
  const categoryCounts = useMemo(() => {
    const counts = new Map<StorefrontCategory, number>();
    STOREFRONT_CATEGORIES.forEach((c) => counts.set(c, 0));
    allProducts.forEach((p) => {
      counts.set(p.storefrontCategory, (counts.get(p.storefrontCategory) || 0) + 1);
    });
    return counts;
  }, [allProducts]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : null;
    const maxP = maxPrice !== '' ? Number(maxPrice) : null;

    const list = allProducts.filter((item) => {
      if (q) {
        const hay = `${item.title} ${item.description} ${item.storefrontCategory} ${item.seller?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (categoryFilter !== 'All' && item.storefrontCategory !== categoryFilter) {
        return false;
      }

      if (conditionFilter !== 'All' && item.simpleCondition !== conditionFilter) {
        return false;
      }

      if (pickupFilter !== 'All') {
        if (item.pickupLocation?._id !== pickupFilter) return false;
      }

      if (swapOnly && !item.allowSwap) return false;
      if (minP !== null && Number.isFinite(minP) && item.price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && item.price > maxP) return false;

      // Curated Shelf filters
      switch (activeShelf) {
        case 'best_deals':
          return Boolean(
            item.originalPrice &&
              item.originalPrice > item.price &&
              (item.originalPrice - item.price) / item.originalPrice >= 0.4
          );
        case 'trending':
          return Boolean(item.isTrending);
        case 'student_essentials':
          return Boolean(item.isStudentEssential);
        case 'under_100':
          return item.price <= 100;
        case 'under_500':
          return item.price <= 500;
        case 'books_exchange':
          return (
            item.storefrontCategory === 'Books & Education' ||
            item.storefrontCategory === 'Notes & Study Materials'
          );
        case 'hostel_setup':
          return (
            item.storefrontCategory === 'Hostel Essentials' ||
            item.storefrontCategory === 'Room Essentials'
          );
        case 'electronics_corner':
          return (
            item.storefrontCategory === 'Electronics' || item.storefrontCategory === 'Gaming'
          );
        case 'most_wanted':
          return Boolean(item.isMostWanted);
        case 'recommended':
          return !item.isDemo || item.price <= 1500;
        default:
          return true;
      }
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'trending') {
      sorted.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else if (sortBy === 'discount') {
      const disc = (p: MarketplaceProduct) =>
        p.originalPrice && p.originalPrice > p.price
          ? (p.originalPrice - p.price) / p.originalPrice
          : 0;
      sorted.sort((a, b) => disc(b) - disc(a));
    } else {
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return sorted;
  }, [
    allProducts,
    searchQuery,
    categoryFilter,
    conditionFilter,
    pickupFilter,
    swapOnly,
    minPrice,
    maxPrice,
    activeShelf,
    sortBy,
  ]);

  // Highlighted Best Deals strip (top 3 genuine savings)
  const featuredDeals = useMemo(() => {
    return [...allProducts]
      .filter((p) => p.originalPrice && p.originalPrice > p.price)
      .sort((a, b) => {
        const da = ((a.originalPrice || 0) - a.price) / (a.originalPrice || 1);
        const db = ((b.originalPrice || 0) - b.price) / (b.originalPrice || 1);
        return db - da;
      })
      .slice(0, 3);
  }, [allProducts]);

  const wishlistItems = useMemo(
    () => allProducts.filter((p) => wishlistIds.includes(p._id)),
    [allProducts, wishlistIds]
  );

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleViewProduct = (product: MarketplaceProduct) => {
    setSelectedProduct(product);
    setRecentlyViewed((prev) => [product, ...prev.filter((p) => p._id !== product._id)].slice(0, 4));
  };

  const handleAuthSuccess = (newToken: string, user: UserProfile) => {
    setToken(newToken);
    setCurrentUser(user);
    setAuthModalOpen(false);
  };

  const handleLogout = async () => {
    const currentToken = token;
    setToken(null);
    setCurrentUser(null);
    setMyAvailableListings([]);
    setSelectedProduct(null);
    setListingModalOpen(false);
    setEditingProduct(null);
    if (view === 'dashboard') {
      setView('marketplace');
    }
    if (currentToken) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token: currentToken });
      } catch {
        // Already cleared locally
      }
    }
  };

  const handleOpenNewListing = (titlePrefill?: string, catPrefill?: StorefrontCategory) => {
    if (!currentUser || !token) {
      setAuthModalOpen(true);
      return;
    }
    setEditingProduct(null);
    setPrefillTitle(titlePrefill);
    setPrefillCategory(catPrefill);
    setListingModalOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!token) return;
    try {
      await apiRequest(`/api/products/${productId}`, { method: 'DELETE', token });
      fetchLiveProducts();
      fetchMyAvailableListings(token);
      fetchPickups();
    } catch {
      // Ignore
    }
  };

  const handleFilterByLocation = (locationId: string) => {
    setPickupFilter(locationId);
    setView('marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setConditionFilter('All');
    setActiveShelf('all');
    setPickupFilter('All');
    setMinPrice('');
    setMaxPrice('');
    setSwapOnly(false);
    setLiveOnly(false);
    setSortBy('newest');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All' ||
    conditionFilter !== 'All' ||
    activeShelf !== 'all' ||
    pickupFilter !== 'All' ||
    minPrice !== '' ||
    maxPrice !== '' ||
    swapOnly ||
    liveOnly;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1B1A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E4DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Wordmark */}
          <button
            type="button"
            onClick={() => setView('marketplace')}
            className="text-xl font-display font-bold tracking-tight text-[#1C1B1A] whitespace-nowrap shrink-0 text-left"
          >
            GLA Market
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5E5B55]"
          >
            {(
              [
                { id: 'marketplace', label: 'Shop' },
                { id: 'needs', label: 'Need Board' },
                { id: 'pickups', label: 'Pickup Zones' },
                { id: 'dashboard', label: 'Dashboard' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  view === item.id
                    ? 'text-[#1C1B1A] border-[#C2410C] font-semibold'
                    : 'border-transparent hover:text-[#1C1B1A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => handleOpenNewListing()}
                className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Sell Item
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-[#E4DDD0] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
          {(
            [
              { id: 'marketplace', label: 'Shop' },
              { id: 'needs', label: 'Need Board' },
              { id: 'pickups', label: 'Pickup Zones' },
              { id: 'dashboard', label: 'Dashboard' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                view === item.id ? 'bg-[#C2410C] text-white' : 'text-[#5E5B55]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Discovery Search Sub-Bar & Wishlist Trigger */}
      <div className="bg-white border-b border-[#E4DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#7D786F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (view !== 'marketplace') setView('marketplace');
              }}
              placeholder="Search electronics, semester books, handwritten notes, cycles, room lamps..."
              aria-label="Search GLA Market products"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="px-3.5 py-2 bg-[#FAF7F2] border border-[#D8D1C5] hover:border-[#C2410C] text-[#1C1B1A] text-xs font-semibold rounded-md inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  wishlistItems.length > 0 ? 'fill-[#C2410C] text-[#C2410C]' : 'text-[#5E5B55]'
                }`}
              />
              Wishlist ({wishlistItems.length})
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-2 text-xs font-medium text-[#5E5B55] hover:text-[#1C1B1A] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Signed-in Student Strip */}
      {currentUser && (
        <div className="bg-[#EFE9DF] border-b border-[#E4DDD0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#43403A]">
            <span>
              Signed in as <strong className="text-[#1C1B1A]">{currentUser.name}</strong> ·{' '}
              {currentUser.department} · {currentUser.hostelOrBlock}
            </span>
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className="font-semibold text-[#C2410C] hover:underline whitespace-nowrap"
            >
              Manage Orders, Swaps & Profile
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {view === 'marketplace' && (
          <>
            {/* Section 1: GLA University Mathura Campus Hero Banner */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6">
              <div className="relative rounded-lg overflow-hidden border border-[#2F2D2A] bg-[#1C1B1A] min-h-[400px] sm:min-h-[440px] lg:min-h-[480px] flex items-center">
                <SafeImage
                  src={HERO_IMAGE}
                  alt="GLA University, Mathura campus main academic entrance"
                  fallbackTitle="GLA University, Mathura Campus"
                  className="absolute inset-0 w-full h-full object-cover object-[72%_center] sm:object-center"
                />
                {/* Subtle directional Charcoal scrim ensuring crisp contrast while showcasing the campus */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1C1B1A]/95 via-[#1C1B1A]/75 to-[#1C1B1A]/35 lg:bg-gradient-to-r lg:from-[#1C1B1A]/95 lg:via-[#1C1B1A]/75 lg:to-[#1C1B1A]/15"
                />

                <div className="relative z-10 w-full p-7 sm:p-10 lg:p-14 max-w-2xl space-y-6">
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm font-semibold text-[#FDBA74]">
                      GLA University · Mathura Campus
                    </p>
                    <h1
                      className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold leading-[1.06] tracking-tight text-[#FAF7F2]"
                      style={{ textWrap: 'balance' }}
                    >
                      GLA STUDENT MARKETPLACE
                    </h1>
                    <p className="text-base sm:text-lg text-[#EDE7DC] leading-relaxed max-w-xl font-medium">
                      Buy, Sell &amp; Exchange Everything Within Your Campus.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <a
                      href="#discovery-catalog"
                      className="px-6 py-3 bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-2 shadow-sm"
                    >
                      Explore Products
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleOpenNewListing()}
                      className="px-6 py-3 bg-[#FAF7F2] hover:bg-[#EFE9DF] text-[#1C1B1A] text-sm font-semibold rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-2 shadow-sm"
                    >
                      <Plus className="w-4 h-4 text-[#C2410C]" />
                      Sell Your Product
                    </button>
                  </div>
                </div>
              </div>

              {/* 4-Column Campus KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-4">
                <div className="p-4 bg-white border border-[#E4DDD0] rounded-lg">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-[#1C1B1A] tabular-nums">
                    11 Categories
                  </div>
                  <div className="text-xs text-[#5E5B55] mt-0.5">
                    Tech, notes, hostel, sports & more
                  </div>
                </div>
                <div className="p-4 bg-white border border-[#E4DDD0] rounded-lg">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-[#1C1B1A] tabular-nums">
                    {liveProducts.length} Live DB
                  </div>
                  <div className="text-xs text-[#5E5B55] mt-0.5">
                    Real student listings + {DEMO_PRODUCTS.length} demo previews
                  </div>
                </div>
                <div className="p-4 bg-white border border-[#E4DDD0] rounded-lg">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-[#1C1B1A] tabular-nums">
                    {pickups.length || 6} Safe Zones
                  </div>
                  <div className="text-xs text-[#5E5B55] mt-0.5">
                    Verified GLA campus meetup spots
                  </div>
                </div>
                <div className="p-4 bg-white border border-[#E4DDD0] rounded-lg">
                  <div className="font-mono text-lg sm:text-xl font-semibold text-[#1C1B1A] tabular-nums">
                    0% Fee
                  </div>
                  <div className="text-xs text-[#5E5B55] mt-0.5">
                    Direct student-to-student trade
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: 11 Expanded Categories Explorer */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-[#1C1B1A]">
                    Shop by Campus Category
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5E5B55] mt-0.5">
                    Select any category to filter live listings and showcase items immediately.
                  </p>
                </div>
                {categoryFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('All')}
                    className="text-xs font-semibold text-[#C2410C] hover:underline whitespace-nowrap"
                  >
                    Show All Categories
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {STOREFRONT_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat];
                  const active = categoryFilter === cat;
                  const meta = CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(active ? 'All' : cat);
                        setActiveShelf('all');
                        document
                          .getElementById('discovery-catalog')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`text-left p-3.5 rounded-lg border transition-all duration-150 flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-[#1C1B1A] border-[#1C1B1A] text-white'
                          : 'bg-white border-[#E4DDD0] hover:border-[#C2410C] text-[#1C1B1A]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon
                          className={`w-5 h-5 ${active ? 'text-[#FDBA74]' : 'text-[#C2410C]'}`}
                          strokeWidth={1.75}
                        />
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? 'text-[#D6D0C6]' : 'text-[#5E5B55]'
                          }`}
                        >
                          {categoryCounts.get(cat) || 0}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold leading-snug">{cat}</div>
                        <div
                          className={`text-[11px] line-clamp-1 mt-0.5 ${
                            active ? 'text-[#D6D0C6]' : 'text-[#5E5B55]'
                          }`}
                        >
                          {meta.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Featured Deals Highlight Strip */}
            {featuredDeals.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-semibold text-[#1C1B1A]">
                      Featured Deals & Top Student Savings
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5E5B55] mt-0.5">
                      Highest discounts compared to buying new retail.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveShelf('best_deals');
                      document
                        .getElementById('discovery-catalog')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    See All Best Deals
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {featuredDeals.map((deal) => (
                    <ProductCard
                      key={`deal-${deal._id}`}
                      product={deal}
                      isWishlisted={wishlistIds.includes(deal._id)}
                      onViewProduct={handleViewProduct}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Section 4: Full Discovery Catalog & Curated Shelves */}
            <section id="discovery-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              <div className="space-y-4 pb-5 border-b border-[#E4DDD0]">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-[#1C1B1A]">
                      Browse Campus Collections
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5E5B55] mt-0.5">
                      Switch curated shelves or filter by condition, price range, and pickup zone.
                    </p>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1 self-start md:self-auto"
                    >
                      <X className="w-3.5 h-3.5" />
                      Clear All Filters
                    </button>
                  )}
                </div>

                {/* Curated Marketplace Shelves Selector */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {CURATED_SHELVES.map((shelf) => (
                    <button
                      key={shelf.id}
                      type="button"
                      onClick={() => setActiveShelf(shelf.id)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        activeShelf === shelf.id
                          ? 'bg-[#C2410C] text-white'
                          : 'bg-[#EFE9DF] text-[#5E5B55] hover:text-[#1C1B1A]'
                      }`}
                    >
                      {shelf.label}
                    </button>
                  ))}
                </div>

                {/* Discovery Filters: Condition, Price Range, Pickup Spot, Sort, Source */}
                <div className="p-4 bg-white border border-[#E4DDD0] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
                  {/* Condition Segmented Tabs */}
                  <div className="lg:col-span-4 flex items-center gap-1 p-1 bg-[#FAF7F2] border border-[#E4DDD0] rounded-md overflow-x-auto">
                    {(['All', 'New', 'Like New', 'Used'] as const).map((cond) => (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => setConditionFilter(cond)}
                        className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          conditionFilter === cond
                            ? 'bg-[#1C1B1A] text-white'
                            : 'text-[#5E5B55] hover:text-[#1C1B1A]'
                        }`}
                      >
                        {cond === 'All' ? 'Any Condition' : cond}
                      </button>
                    ))}
                  </div>

                  {/* Price Min / Max */}
                  <div className="lg:col-span-3 flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#5E5B55] shrink-0 hidden sm:block" />
                    <input
                      type="number"
                      min={0}
                      placeholder="Min ₹"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      aria-label="Minimum price"
                      className="w-full px-2.5 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                    />
                    <span className="text-xs text-[#5E5B55]">–</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="Max ₹"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      aria-label="Maximum price"
                      className="w-full px-2.5 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#D8D1C5] rounded-md focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>

                  {/* Pickup Zone & Sort */}
                  <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <select
                      value={pickupFilter}
                      onChange={(e) => setPickupFilter(e.target.value)}
                      aria-label="Filter by campus pickup location"
                      className="flex-1 min-w-[130px] px-2.5 py-2 text-xs font-medium bg-[#FAF7F2] border border-[#D8D1C5] rounded-md text-[#1C1B1A]"
                    >
                      <option value="All">All Campus Spots</option>
                      {pickups.map((loc) => (
                        <option key={loc._id} value={loc._id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort products"
                      className="flex-1 min-w-[130px] px-2.5 py-2 text-xs font-medium bg-[#FAF7F2] border border-[#D8D1C5] rounded-md text-[#1C1B1A]"
                    >
                      <option value="newest">Newest Arrivals</option>
                      <option value="trending">Trending Views</option>
                      <option value="discount">Best Discount</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setSwapOnly((v) => !v)}
                      className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        swapOnly
                          ? 'bg-[#C2410C] text-white border-[#C2410C]'
                          : 'bg-[#FAF7F2] text-[#5E5B55] border-[#D8D1C5] hover:text-[#1C1B1A]'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Swap
                    </button>
                  </div>
                </div>

                {/* Live DB vs Demo visibility toggle + Results count */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5E5B55]">
                  <span>
                    Showing <strong className="text-[#1C1B1A] font-mono">{filteredProducts.length}</strong>{' '}
                    {filteredProducts.length === 1 ? 'item' : 'items'}
                    {categoryFilter !== 'All' ? ` in ${categoryFilter}` : ''}
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={liveOnly}
                      onChange={(e) => setLiveOnly(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#C2410C]"
                    />
                    <span>Show live database listings only (hide sample showcase items)</span>
                  </label>
                </div>
              </div>

              {loadingCatalog ? (
                <div className="py-16 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#C2410C]" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-12 bg-white border border-[#E4DDD0] rounded-lg text-center space-y-3">
                  <p className="text-base font-medium text-[#1C1B1A]">
                    No products match your current filters.
                  </p>
                  <p className="text-sm text-[#5E5B55]">
                    Reset your filters or publish a Need Request so seniors can offer one.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-4 py-2 border border-[#D8D1C5] text-xs font-medium rounded-md"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('needs')}
                      className="px-4 py-2 bg-[#C2410C] text-white text-xs font-semibold rounded-md"
                    >
                      Post a Need Request
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      isWishlisted={wishlistIds.includes(product._id)}
                      onViewProduct={handleViewProduct}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Section 5: Recently Viewed Strip (when student browses products) */}
            {recentlyViewed.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
                <h2 className="text-xl font-semibold text-[#1C1B1A]">Recently Viewed</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {recentlyViewed.map((item) => (
                    <button
                      key={`recent-${item._id}`}
                      type="button"
                      onClick={() => handleViewProduct(item)}
                      className="text-left p-3 bg-white border border-[#E4DDD0] hover:border-[#C2410C] rounded-lg flex items-center gap-3 transition-colors"
                    >
                      <div className="w-14 h-14 bg-[#EFE9DF] rounded overflow-hidden shrink-0">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackTitle={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#5E5B55] truncate">
                          {item.storefrontCategory}
                        </div>
                        <div className="text-xs font-semibold text-[#1C1B1A] line-clamp-1">
                          {item.title}
                        </div>
                        <div className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5 tabular-nums">
                          {formatINR(item.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Section 6: Campus Need Board & Genuine Reviews */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-[#E4DDD0]">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-semibold text-[#1C1B1A]">
                        Open Campus Need Requests
                      </h2>
                      <p className="text-sm text-[#5E5B55] mt-0.5">
                        Students looking to buy used essentials before ordering new.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('needs')}
                      className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      Open Need Board
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {featuredNeeds.map((need) => (
                      <div
                        key={need._id}
                        onClick={() => setView('needs')}
                        className="cursor-pointer p-4 bg-white border border-[#E4DDD0] hover:border-[#C2410C] rounded-lg flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="text-xs text-[#5E5B55]">
                            {need.category} · {need.urgency} · {need.requester?.name}
                          </div>
                          <h3 className="text-sm font-semibold text-[#1C1B1A] truncate">
                            {need.title}
                          </h3>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-sm font-semibold text-[#C2410C] tabular-nums">
                            {formatINR(need.maxBudget)}
                          </div>
                          <div className="text-[11px] text-[#5E5B55]">
                            {need.offers?.length || 0} offers
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-[#1C1B1A]">
                      Verified Campus Reviews
                    </h2>
                    <p className="text-sm text-[#5E5B55] mt-0.5">
                      Genuine ratings submitted after completed handover orders.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {recentReviews.length === 0 ? (
                      <div className="p-5 bg-white border border-[#E4DDD0] rounded-lg text-xs text-[#5E5B55]">
                        Verified reviews appear here as students complete campus orders.
                      </div>
                    ) : (
                      recentReviews.map((rev) => (
                        <div
                          key={rev._id}
                          className="p-4 bg-white border border-[#E4DDD0] rounded-lg space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#1C1B1A]">
                              {rev.reviewer?.name} → {rev.reviewee?.name}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono font-semibold">
                              <Star className="w-3.5 h-3.5 fill-[#C2410C] text-[#C2410C]" />
                              {rev.rating}.0
                            </span>
                          </div>
                          <p className="text-xs text-[#43403A] leading-relaxed">{rev.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {view === 'needs' && (
          <NeedBoardView
            currentUser={currentUser}
            token={token}
            pickups={pickups}
            myAvailableListings={myAvailableListings}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {view === 'pickups' && (
          <PickupLocationsView
            pickups={pickups}
            onFilterMarketplaceByLocation={handleFilterByLocation}
          />
        )}

        {view === 'dashboard' && (
          <DashboardView
            currentUser={currentUser}
            token={token}
            onRequireAuth={() => setAuthModalOpen(true)}
            onLogout={handleLogout}
            onUserUpdated={(updated) => setCurrentUser(updated)}
            onOpenNewListing={() => handleOpenNewListing()}
            onOpenEditListing={(prod) => {
              setEditingProduct(prod);
              setListingModalOpen(true);
            }}
            onListingsChanged={() => {
              fetchLiveProducts();
              fetchMyAvailableListings(token);
              fetchPickups();
            }}
          />
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#E4DDD0] bg-[#EFE9DF]/60 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5E5B55]">
          <div>
            <strong className="text-[#1C1B1A] font-display">GLA Market</strong> · Student-to-Student
            Campus Exchange
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="hover:text-[#1C1B1A]"
            >
              Shop
            </button>
            <button type="button" onClick={() => setView('needs')} className="hover:text-[#1C1B1A]">
              Need Board
            </button>
            <button
              type="button"
              onClick={() => setView('pickups')}
              className="hover:text-[#1C1B1A]"
            >
              Pickup Zones
            </button>
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className="hover:text-[#1C1B1A]"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <WishlistDrawer
        isOpen={wishlistOpen}
        items={wishlistItems}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleWishlist}
        onViewProduct={handleViewProduct}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <ProductDetailModal
        selectedProduct={selectedProduct}
        allProducts={allProducts}
        currentUser={currentUser}
        token={token}
        pickups={pickups}
        myAvailableListings={myAvailableListings}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onSelectRelated={handleViewProduct}
        onClose={() => setSelectedProduct(null)}
        onRequireAuth={() => {
          setSelectedProduct(null);
          setAuthModalOpen(true);
        }}
        onEditListing={(prod) => {
          setEditingProduct(prod);
          setListingModalOpen(true);
        }}
        onDeleteListing={handleDeleteProduct}
        onPostSimilarListing={(title, cat) => handleOpenNewListing(title, cat)}
        onOpenNeedBoard={() => setView('needs')}
        onOrderCreated={() => {
          fetchLiveProducts();
        }}
        onSwapCreated={() => {
          fetchLiveProducts();
        }}
      />

      {token && (
        <ListingFormModal
          isOpen={listingModalOpen}
          token={token}
          pickups={pickups}
          editingProduct={editingProduct}
          prefillTitle={prefillTitle}
          prefillCategory={prefillCategory}
          onClose={() => {
            setListingModalOpen(false);
            setEditingProduct(null);
            setPrefillTitle(undefined);
            setPrefillCategory(undefined);
          }}
          onSaved={() => {
            fetchLiveProducts();
            fetchMyAvailableListings(token);
            fetchPickups();
          }}
        />
      )}
    </div>
  );
}
