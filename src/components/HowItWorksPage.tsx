import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import { UI_CAMPUS_SPOTS } from '../data/menuData';
import { AppRoute, StandConfig } from '../types/stand';
import { StandFooter } from './StandFooter';

interface HowItWorksPageProps {
  standConfig: StandConfig;
  onOrderNow: (initialFulfillment?: 'pickup' | 'delivery') => void;
  onNavigate: (route: AppRoute) => void;
}

export function HowItWorksPage({
  standConfig,
  onOrderNow,
  onNavigate,
}: HowItWorksPageProps) {
  const hasExternalUrl =
    standConfig.useExternalBookingLink &&
    /^https?:\/\//i.test(standConfig.externalBookingUrl.trim());

  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1">
        {/* Clean Page Header */}
        <section className="bg-[#FFFDF8]/78 backdrop-blur-md text-[#18181B] border-b-4 border-[#EA580C]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1.5">
                {standConfig.campusLocation}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-none text-[#18181B]">
                How Ordering &amp; Delivery Work
              </h1>
              <p className="text-sm sm:text-base text-[#3F3F46] font-medium mt-2 max-w-2xl">
                Simple 3-step ordering, direct Indomie Stand carryout, and fast delivery to University of Ibadan halls.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Browse Menus
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 3 Quick Steps */}
        <section
          id="how-it-works"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-4"
        >
          <div className="pop-card p-6 sm:p-10 bg-white">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-2">
                Fast 3-Step Ordering
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#18181B] tracking-wide mb-6">
                From Craving to Hot Bowl in Minutes
              </h2>

              <div className="space-y-5 mb-8">
                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-xl bg-[#047857] font-display font-bold text-xl text-white flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase text-[#18181B] mb-0.5">
                      Pick your menu &amp; toppings
                    </h3>
                    <p className="text-base text-[#52525B] leading-relaxed">
                      Choose Stir Fry or Cooked packs, Spaghettini, Gizdodo, or Toast Bread—add eggs, plantain, Titus fish, turkey, or chilled zobo.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-xl bg-[#EA580C] font-display font-bold text-xl text-white flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase text-[#18181B] mb-0.5">
                      Choose delivery or Indomie Stand carryout
                    </h3>
                    <p className="text-base text-[#52525B] leading-relaxed">
                      Carry out at Indomie Stand, or get fast hall delivery to Zik, Indy, Idia, Awo, Mellanby, Tedder, Bello, or Kuti.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-xl bg-[#059669] font-display font-bold text-xl text-white flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase text-[#18181B] mb-0.5">
                      Transfer &amp; follow the live tracker
                    </h3>
                    <p className="text-base text-[#52525B] leading-relaxed">
                      Copy any of our verified bank accounts, submit your order, and follow the live kitchen progress bar until it&apos;s Ready!
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {hasExternalUrl ? (
                  <a
                    href={standConfig.externalBookingUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pop-btn inline-flex items-center gap-2 px-7 py-3.5 text-base font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl"
                  >
                    Open Booking Website
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOrderNow()}
                    className="pop-btn inline-flex items-center gap-2 px-7 py-3.5 text-base font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer"
                  >
                    Start My Order
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* UI Campus Delivery Zones */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-10">
          <div className="inline-block bg-white/88 backdrop-blur-sm border border-white rounded-2xl px-4 py-3 shadow-xs mb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              UI Campus Delivery Zones
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#18181B] tracking-wide">
              Campus Halls &amp; Pickup Zones
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UI_CAMPUS_SPOTS.map((spot) => (
              <div
                key={spot.id}
                className="bg-white border border-[#DCE4DF] hover:border-[#047857] rounded-xl px-4 py-4 flex items-center justify-between gap-3 transition-colors"
              >
                <span className="text-base font-semibold text-[#18181B]">
                  {spot.label}
                </span>
                <span
                  className={`font-display text-xs font-bold uppercase tracking-wide shrink-0 ${
                    spot.deliveryFeeNaira === 0
                      ? 'text-[#059669]'
                      : 'text-[#047857]'
                  }`}
                >
                  {spot.deliveryFeeNaira === 0
                    ? 'Direct Carryout'
                    : 'Hall Delivery'}
                </span>
              </div>
            ))}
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
