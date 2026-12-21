import { Heart, Utensils } from 'lucide-react';
import { STAND_CONTACT_PHONE } from '../data/menuData';
import { AppRoute, StandConfig } from '../types/stand';

interface StandFooterProps {
  standConfig: StandConfig;
  onNavigate: (route: AppRoute) => void;
  onOrderNow: () => void;
}

export function StandFooter({
  standConfig,
  onNavigate,
  onOrderNow,
}: StandFooterProps) {
  return (
    <footer className="bg-[#064E3B]/92 backdrop-blur-md text-white border-t-4 border-[#F59E0B] mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-24 lg:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="font-display text-2xl font-bold uppercase tracking-wide text-white flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#FBBF24] shrink-0" aria-hidden="true" />
            <span>{standConfig.standName}</span>
          </p>
          <p className="text-sm text-[#E2EFE8] mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span>{standConfig.campusLocation} · Contact:</span>
            <span className="font-mono font-bold text-white">
              {STAND_CONTACT_PHONE}
            </span>
            <Heart
              className="w-4 h-4 text-[#F97316] fill-[#F97316] shrink-0"
              aria-hidden="true"
            />
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm font-display font-bold uppercase tracking-wider"
        >
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => onNavigate('how-it-works')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Tracker
          </button>
          <button
            type="button"
            onClick={onOrderNow}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Order Portal
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-orders')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            My Orders
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vendor')}
            className="hover:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Vendor Dashboard
          </button>
        </nav>
      </div>
    </footer>
  );
}
