import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Flame,
  MapPin,
  Star,
  Utensils,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  HERO_SLIDER_ITEMS,
  SIGNATURE_COMBOS,
  STAND_CONTACT_PHONE,
} from '../data/menuData';
import {
  AppRoute,
  DailySpecial,
  SeasonalSpecial,
  SignatureCombo,
  StandConfig,
} from '../types/stand';
import { ResilientImage } from './ResilientImage';
import { StandFooter } from './StandFooter';

interface LandingPageProps {
  standConfig: StandConfig;
  todaySpecial?: DailySpecial | Omit<DailySpecial, 'ownerUid' | 'createdAt' | 'updatedAt'>;
  specials?: SeasonalSpecial[];
  onOrderNow: (initialFulfillment?: 'pickup' | 'delivery') => void;
  onQuickOrderCombo: (combo: SignatureCombo) => void;
  onQuickAddSpecial?: (special: SeasonalSpecial) => void;
  onQuickAddCatalogItem: (entry: {
    id: string;
    title: string;
    summary: string;
    priceNaira: number;
  }) => void;
  onNavigate: (route: AppRoute) => void;
}

type ReviewFilter = 'all' | 'indomie' | 'sides' | 'delivery';

interface StudentTestimonial {
  id: string;
  rating: number;
  dishLabel: string;
  comboId: string;
  categories: Exclude<ReviewFilter, 'all'>[];
  quote: string;
}

const UI_STUDENT_TESTIMONIALS: StudentTestimonial[] = [
  {
    id: 'rev-tolu',
    rating: 5.0,
    dishLabel: 'Diamond Full Works (Shredded Chicken)',
    comboId: 'suya-double-egg',
    categories: ['indomie'],
    quote:
      'I used to lose half my break waiting in line between 2 PM lectures. Now I book ahead on my phone, transfer via OPay, and pick up a steaming smoky wok bowl in 20 minutes flat.',
  },
  {
    id: 'rev-chidinma',
    rating: 5.0,
    dishLabel: 'Gizdodo Party Bowl (Medium)',
    comboId: 'gizdodo-medium-bowl',
    categories: ['sides', 'delivery'],
    quote:
      'Sweet caramelized dodo and tender peppered gizzard still sizzling on arrival. Watching the live 5-stage tracker move from Cooking to Ready lets everyone head out right on time.',
  },
  {
    id: 'rev-ibrahim',
    rating: 5.0,
    dishLabel: 'Stir Fry Indomie + Titus Fish',
    comboId: 'titus-sardine-dodo',
    categories: ['indomie', 'delivery'],
    quote:
      'During late-night reading sessions, delivery saved our entire study table. Rich ata rodo pepper aroma, generous flaked Titus fish, and crispy-edged egg—delivered piping hot.',
  },
  {
    id: 'rev-kemi',
    rating: 4.9,
    dishLabel: 'Stir Fry Spaghettini + Big Turkey',
    comboId: 'spaghettini-big-turkey',
    categories: ['sides', 'delivery'],
    quote:
      'Coming back late from classes, walking far for dinner is tough. Big golden peppered turkey over glossy stir-fry spaghettini arrives hearty enough for the whole evening.',
  },
  {
    id: 'rev-damilola',
    rating: 5.0,
    dishLabel: 'Cooked Indomie + Egg & Plantain',
    comboId: 'classic-hunger-fix',
    categories: ['indomie', 'delivery'],
    quote:
      'Whenever I need quick comfort noodles before an evening session, the warm broth bowl with jammy egg and sweet fried plantain hits the spot every single time.',
  },
];

const REVIEW_FILTERS: { id: ReviewFilter; label: string }[] = [
  { id: 'all', label: 'All Reviews' },
  { id: 'indomie', label: 'Indomie Bowls' },
  { id: 'sides', label: 'Gizdodo & Spaghettini' },
  { id: 'delivery', label: 'Hall Delivery' },
];

const RATING_BREAKDOWN = [
  { stars: 5, percent: 89 },
  { stars: 4, percent: 9 },
  { stars: 3, percent: 2 },
];

export function LandingPage({
  standConfig,
  todaySpecial,
  specials = [],
  onOrderNow,
  onQuickOrderCombo,
  onQuickAddSpecial,
  onQuickAddCatalogItem,
  onNavigate,
}: LandingPageProps) {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    if (HERO_SLIDER_ITEMS.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDER_ITEMS.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  const activeHeroSlide =
    HERO_SLIDER_ITEMS[heroSlideIdx] || HERO_SLIDER_ITEMS[0];

  const hasExternalUrl =
    standConfig.useExternalBookingLink &&
    /^https?:\/\//i.test(standConfig.externalBookingUrl.trim());

  const handleHeroSlideOrder = () => {
    if (activeHeroSlide.comboId) {
      const matched = SIGNATURE_COMBOS.find(
        (c) => c.id === activeHeroSlide.comboId
      );
      if (matched) {
        onQuickOrderCombo(matched);
        return;
      }
    }
    if (activeHeroSlide.catalogEntry) {
      onQuickAddCatalogItem(activeHeroSlide.catalogEntry);
      return;
    }
    onOrderNow();
  };

  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1">
        {/* 1. Dedicated Home Hero Stage */}
        <section className="relative bg-gradient-to-r from-[#FFFDF8]/88 via-[#FFF8EB]/68 to-[#FFF8EB]/20 backdrop-blur-[2px] text-[#18181B] border-b-4 border-[#EA580C] overflow-hidden">
          <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-8 lg:pt-12 lg:pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#064E3B] mb-2.5">
                  {standConfig.campusLocation} ·{' '}
                  <span className={standConfig.isOpen ? 'text-[#047857]' : 'text-[#DC2626]'}>
                    {standConfig.isOpen ? 'Sizzling Open Now · Mon–Fri 11 AM–9 PM · Sat 3–9 PM · Sun 5–9 PM' : 'Kitchen Paused'}
                  </span>
                </p>

                <h1
                  className="font-display font-bold uppercase text-[#18181B] tracking-tight leading-[1.01] mb-3.5"
                  style={{
                    fontSize: 'clamp(2.2rem, 4.9vw, 4.15rem)',
                    textWrap: 'balance',
                  }}
                >
                  SMOKY WOK INDOMIE, SIZZLING TO YOUR UI HALL.
                </h1>

                <p className="text-sm sm:text-base text-[#3F3F46] font-medium leading-relaxed mb-5 max-w-xl">
                  Wok-tossed noodles glistening in spiced pepper sauce, crispy-edged amber eggs, sweet caramelized dodo, and charred chicken—cooked fresh to order.
                </p>

                <div className="bg-white/95 backdrop-blur-md text-[#18181B] rounded-2xl p-4 sm:p-5 border border-white shadow-[0_14px_34px_rgba(124,45,18,0.14)] mb-5">
                  {hasExternalUrl && (
                    <a
                      href={standConfig.externalBookingUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pop-btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-base font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl"
                    >
                      Order Online Now
                      <ExternalLink className="w-5 h-5" aria-hidden="true" />
                    </a>
                  )}

                  <div
                    className={`${
                      hasExternalUrl ? 'mt-3 pt-3 border-t border-[#DCE4DF] ' : ''
                    }flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#52525B]`}
                  >
                    <span>
                      Hot in {standConfig.prepTimeMinutes}–{standConfig.prepTimeMinutes + 5} mins
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('menu')}
                      className="font-display font-bold uppercase tracking-wide text-[#047857] hover:text-[#EA580C] inline-flex items-center gap-1 cursor-pointer"
                    >
                      See All 9 Menus
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Interactive Dish Selector Synced With Hero Slider */}
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5 items-stretch">
                  {HERO_SLIDER_ITEMS.map((slide, idx) => {
                    const isCurrent = idx === heroSlideIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setHeroSlideIdx(idx)}
                        aria-pressed={isCurrent}
                        className={`rounded-xl px-2.5 py-2.5 min-h-[44px] text-center transition-all cursor-pointer border flex items-center justify-center ${
                          isCurrent
                            ? 'bg-[#EA580C] border-[#EA580C] ring-2 ring-[#FBBF24] text-white shadow-md'
                            : 'bg-white/90 border-white hover:border-[#EA580C] text-[#18181B] shadow-sm'
                        }`}
                      >
                        <span className="font-display text-[11px] sm:text-xs font-bold uppercase tracking-wide leading-tight">
                          {slide.tabLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Interactive Appetite Hero Slider */}
              <div className="lg:col-span-6">
                <MotionConfig reducedMotion="user">
                  <div
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Featured dishes showcase"
                    className="relative h-full min-h-[360px] sm:min-h-[430px] lg:min-h-[500px] rounded-2xl overflow-hidden border-2 border-white/85 shadow-[0_22px_50px_rgba(124,45,18,0.28)] bg-[#18181B] flex flex-col justify-end"
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeHeroSlide.id}
                        initial={{ opacity: 0.35, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.35 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0"
                      >
                        <ResilientImage
                          src={activeHeroSlide.imageUrl}
                          alt={activeHeroSlide.alt}
                          title={activeHeroSlide.title}
                          priority={heroSlideIdx === 0}
                          className="w-full h-full object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15 pointer-events-none" />

                    {/* Bottom Scrim Dish Copy & 1-Tap Order */}
                    <div className="relative z-10 p-4 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold uppercase tracking-widest text-[#FBBF24] mb-1">
                          {activeHeroSlide.kicker}
                        </p>
                        <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-wide text-white leading-none">
                          {activeHeroSlide.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#F4F4F5] mt-1.5">
                          {activeHeroSlide.subtitle}
                        </p>
                      </div>

                      {!hasExternalUrl && (
                        <button
                          type="button"
                          onClick={handleHeroSlideOrder}
                          className="pop-btn inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#EA580C] hover:bg-[#D9480F] text-white rounded-xl self-start sm:self-auto shrink-0 cursor-pointer"
                        >
                          <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap">
                            Order Now →
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </MotionConfig>
              </div>
            </div>

            {/* Crisp Freshness & Campus Promise Bar */}
            <div className="mt-7 bg-white/88 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
              <div>
                <p className="font-display text-sm sm:text-base font-bold uppercase text-[#EA580C]">
                  Cooked Fresh Over Flame
                </p>
                <p className="text-[#52525B]">Zero cold pots—tossed per order</p>
              </div>
              <div>
                <p className="font-display text-sm sm:text-base font-bold uppercase text-[#18181B] tabular-nums">
                  {standConfig.prepTimeMinutes}–{standConfig.prepTimeMinutes + 5} Mins Hot
                </p>
                <p className="text-[#52525B]">Live 5-stage kitchen tracker</p>
              </div>
              <div>
                <p className="font-display text-sm sm:text-base font-bold uppercase text-[#18181B] tabular-nums">
                  Call / WhatsApp {STAND_CONTACT_PHONE}
                </p>
                <p className="text-[#52525B]">Indomie Stand · Direct pickup</p>
              </div>
              <div>
                <p className="font-display text-sm sm:text-base font-bold uppercase text-[#047857]">
                  +25 Loyalty Pts Per Bowl
                </p>
                <p className="text-[#52525B]">Earned automatically per order</p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Quick Page Directory — Clean Routes Into Dedicated Pages */}
        <section
          aria-label="Explore kitchen pages"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="pop-card p-5 bg-white text-left hover:border-[#047857] transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div>
                <span className="w-10 h-10 rounded-xl bg-[#047857] text-white flex items-center justify-center mb-3">
                  <Utensils className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold uppercase text-[#18181B]">
                  Kitchen Menus
                </h2>
                <p className="text-sm text-[#52525B] mt-1 leading-relaxed">
                  Signature bowls, all 9 Indomie &amp; street-food picture menus, and chef menus.
                </p>
              </div>
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#047857] inline-flex items-center gap-1">
                Open Menu Page
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('how-it-works')}
              className="pop-card p-5 bg-white text-left hover:border-[#047857] transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div>
                <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center mb-3">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold uppercase text-[#18181B]">
                  How It Works
                </h2>
                <p className="text-sm text-[#52525B] mt-1 leading-relaxed">
                  3-step ordering guide, Indomie Stand carryout, and all UI campus hall delivery zones.
                </p>
              </div>
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#047857] inline-flex items-center gap-1">
                Open Delivery Guide
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="pop-card p-5 bg-white text-left hover:border-[#F59E0B] transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div>
                <span className="w-10 h-10 rounded-xl bg-[#064E3B] text-[#FBBF24] flex items-center justify-center mb-3">
                  <Flame className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-xl font-bold uppercase text-[#18181B]">
                  Order Tracker
                </h2>
                <p className="text-sm text-[#52525B] mt-1 leading-relaxed">
                  Follow your live 5-stage cooking progress and view verified transfer accounts.
                </p>
              </div>
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#047857] inline-flex items-center gap-1">
                Open Tracker Page
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>

          {todaySpecial && (
            <div className="mt-6 pop-card overflow-hidden bg-white grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-4 min-h-[190px] bg-[#18181B]">
                <ResilientImage
                  src={todaySpecial.imageUrl}
                  alt={todaySpecial.title}
                  title={todaySpecial.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] mb-1">
                    {todaySpecial.dayLabel}&apos;s Featured Special · {todaySpecial.badge}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#18181B]">
                    {todaySpecial.title}
                  </h2>
                  <p className="text-xs font-semibold text-[#047857] mt-1">
                    {todaySpecial.subtitle}
                  </p>
                  <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                    {todaySpecial.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCE4DF]">
                  {specials.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {specials.slice(0, 3).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          disabled={hasExternalUrl}
                          onClick={() => onQuickAddSpecial?.(sp)}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#047857] bg-[#ECFDF5] hover:bg-[#047857] hover:text-white border border-[#A7F3D0] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        >
                          + {sp.title}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-[#52525B]">
                      Freshly cooked to order · UI Campus
                    </span>
                  )}

                  {!hasExternalUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onQuickAddCatalogItem({
                          id: `daily-${todaySpecial.id}`,
                          title: todaySpecial.title,
                          summary: `${todaySpecial.dayLabel} Special · ${todaySpecial.subtitle}`,
                          priceNaira: todaySpecial.priceNaira,
                        })
                      }
                      className="pop-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap cursor-pointer"
                    >
                      Order Today&apos;s Special
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. UI Student Reviews & Campus Ratings */}
        <section
          aria-labelledby="student-reviews-heading"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12"
        >
          <div className="pop-card p-5 sm:p-7 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-1.5">
                UI Student Reviews · Verified Campus Orders
              </p>
              <h2
                id="student-reviews-heading"
                className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#18181B]"
                style={{ textWrap: 'balance' }}
              >
                Loved Across UI Halls &amp; Faculties
              </h2>
              <p className="text-sm text-[#52525B] mt-1.5 max-w-2xl leading-relaxed">
                From quick Indomie Stand carryout between lectures to hot late-night hall deliveries in Zik, Indy, Idia, Awo, and Mellanby.
              </p>

              <div
                role="tablist"
                aria-label="Filter student reviews"
                className="mt-4 inline-flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl"
              >
                {REVIEW_FILTERS.map((tab) => {
                  const isActive = reviewFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setReviewFilter(tab.id)}
                      className={`px-3 py-2 min-h-[40px] text-xs font-display font-bold uppercase tracking-wide rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#047857] text-white shadow-xs'
                          : 'text-[#52525B] hover:text-[#18181B] hover:bg-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:w-[340px] shrink-0 pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-[#DCE4DF]">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-4xl sm:text-5xl font-bold text-[#18181B] tabular-nums leading-none">
                  4.9
                </span>
                <div>
                  <div
                    className="flex items-center gap-0.5 text-[#F59E0B]"
                    aria-label="Rated 4.9 out of 5 stars"
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-[#52525B] mt-1 tabular-nums">
                    4.9 / 5.0 average · 184 UI bowl ratings
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-1.5">
                {RATING_BREAKDOWN.map((row) => (
                  <div
                    key={row.stars}
                    className="flex items-center gap-2.5 text-xs text-[#52525B]"
                  >
                    <span className="font-mono font-bold text-[#18181B] w-7 tabular-nums">
                      {row.stars}★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#E5EBE7] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#EA580C]"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    <span className="font-mono font-semibold w-9 text-right tabular-nums">
                      {row.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {UI_STUDENT_TESTIMONIALS.filter((item) =>
              reviewFilter === 'all' ? true : item.categories.includes(reviewFilter)
            ).map((review, index) => {
              const matchedCombo = SIGNATURE_COMBOS.find(
                (c) => c.id === review.comboId
              );
              const spanClass =
                reviewFilter === 'all'
                  ? index === 0
                    ? 'md:col-span-7'
                    : index === 1
                    ? 'md:col-span-5'
                    : 'md:col-span-4'
                  : 'md:col-span-6';

              return (
                <article
                  key={review.id}
                  className={`pop-card p-5 sm:p-6 flex flex-col justify-between gap-4 ${spanClass}`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 mb-3">
                      <div
                        className="flex items-center gap-0.5 text-[#F59E0B]"
                        aria-label={`Rated ${review.rating.toFixed(1)} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="font-mono text-xs font-bold text-[#18181B] tabular-nums">
                        {review.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-sm sm:text-[15px] text-[#18181B] leading-relaxed font-medium">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-[#DCE4DF] flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-[#EA580C]">
                        Ordered: {review.dishLabel}
                      </p>
                    </div>

                    {!hasExternalUrl && matchedCombo && (
                      <button
                        type="button"
                        onClick={() => onQuickOrderCombo(matchedCombo)}
                        className="inline-flex items-center gap-1 min-h-[40px] px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#047857] hover:text-white bg-[#ECFDF5] hover:bg-[#047857] border border-[#A7F3D0] rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        Order Bowl
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-5 pop-card-soft px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#18181B] font-medium">
              Already picked up a bowl recently? Rate your order directly in My Orders to help fellow UI students pick their favorite.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('my-orders')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#047857] bg-white hover:bg-[#ECFDF5] border border-[#DCE4DF] rounded-xl whitespace-nowrap cursor-pointer transition-colors"
              >
                Rate a Past Order
              </button>
              <button
                type="button"
                onClick={() => onOrderNow()}
                className="pop-btn inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap cursor-pointer"
              >
                Order Fresh Now
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <StandFooter
        standConfig={standConfig}
        onNavigate={onNavigate}
        onOrderNow={() => onOrderNow()}
      />
    </div>
  );
}
