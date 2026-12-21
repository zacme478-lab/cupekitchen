import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Flame,
  Menu,
  X,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { AppRoute, ReadyAlert, StandConfig } from '../types/stand';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  route: AppRoute;
  standConfig: StandConfig;
  cartCount: number;
  readyAlerts: ReadyAlert[];
  bellPulseKey: number;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOrderNow: (initialFulfillment?: 'pickup' | 'delivery') => void;
  onOpenBagOrCheckout?: () => void;
  onTrackOrderCode: (orderCode: string) => void;
  onMarkAlertsRead: () => void;
  onClearAlerts: () => void;
}

export function Header({
  route,
  standConfig,
  cartCount,
  readyAlerts,
  bellPulseKey,
  onNavigate,
  onOrderNow,
  onOpenBagOrCheckout,
  onTrackOrderCode,
  onMarkAlertsRead,
  onClearAlerts,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = readyAlerts.filter((a) => !a.read).length;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        alertsRef.current &&
        !alertsRef.current.contains(event.target as Node)
      ) {
        setAlertsOpen(false);
      }
    };
    if (alertsOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [alertsOpen]);

  const hasValidExternalUrl =
    standConfig.useExternalBookingLink &&
    /^https?:\/\//i.test(standConfig.externalBookingUrl.trim());

  const handleLinkClick = (targetRoute: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    setAlertsOpen(false);
    onNavigate(targetRoute, sectionId);
  };

  const handleToggleAlerts = () => {
    const nextOpen = !alertsOpen;
    setAlertsOpen(nextOpen);
    if (nextOpen && unreadCount > 0) {
      onMarkAlertsRead();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md text-[#18181B] border-b-4 border-[#EA580C] shadow-[0_4px_16px_rgba(124,45,18,0.1)]">
        <div className="max-w-[1200px] w-full mx-auto px-2.5 sm:px-6 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-3 lg:gap-4">
          {/* Zone 1: Uppercase display wordmark (always single-line and mobile-safe) */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('landing');
            }}
            className="flex items-center min-w-0 flex-1 lg:flex-none text-[#064E3B] hover:text-[#047857] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#047857]"
          >
            <span className="block font-display text-[13px] min-[375px]:text-[15px] sm:text-xl xl:text-2xl font-bold uppercase tracking-normal sm:tracking-wide leading-tight truncate">
              {standConfig.standName}
            </span>
          </a>

          {/* Zone 2: Single-line crisp uppercase page links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-xs xl:text-sm font-display font-bold uppercase tracking-wider text-[#52525B]"
          >
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('landing');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'landing'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              Home
            </a>
            <a
              href="#/menu"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('menu');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'menu'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              Menu
            </a>
            <a
              href="#/how-it-works"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('how-it-works');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'how-it-works'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              How It Works
            </a>
            <a
              href="#/tracker"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('tracker');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'tracker'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              Tracker
            </a>
            <a
              href="#/my-orders"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('my-orders');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'my-orders'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              My Orders
            </a>
            <a
              href="#/vendor"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('vendor');
              }}
              className={`hover:text-[#047857] py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                route === 'vendor'
                  ? 'text-[#047857] border-[#047857]'
                  : 'border-transparent hover:border-[#047857]'
              }`}
            >
              Vendor
            </a>
          </nav>

          {/* Zone 3: Install PWA (xl) + Alerts + Flame Orange Order CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden xl:block">
              <PWAInstallButton />
            </div>

            <div ref={alertsRef} className="relative">
              <motion.button
                key={`bell-${bellPulseKey}`}
                type="button"
                onClick={handleToggleAlerts}
                initial={
                  bellPulseKey > 0
                    ? { rotate: 0, scale: 1 }
                    : false
                }
                animate={
                  bellPulseKey > 0
                    ? {
                        rotate: [0, -16, 16, -12, 12, -6, 0],
                        scale: [1, 1.12, 1],
                      }
                    : undefined
                }
                transition={{ duration: 0.55 }}
                aria-label={
                  unreadCount > 0
                    ? `${unreadCount} ready order notifications`
                    : 'Order status notifications'
                }
                aria-expanded={alertsOpen}
                className={`relative p-2 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  unreadCount > 0
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-[#F4F7F5] border-[#DCE4DF] text-[#064E3B] hover:bg-[#ECFDF5]'
                }`}
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#EA580C] border border-[#EA580C] font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </motion.button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] bg-white border border-[#DCE4DF] rounded-xl shadow-[0_12px_30px_rgba(6,78,59,0.14)] p-4 z-50 text-[#18181B]">
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#DCE4DF]">
                    <p className="font-display text-base font-bold uppercase tracking-wide text-[#18181B]">
                      Order Ready Alerts
                    </p>
                    {readyAlerts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearAlerts();
                          setAlertsOpen(false);
                        }}
                        className="text-xs font-semibold text-[#52525B] hover:text-[#EA580C] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {readyAlerts.length === 0 ? (
                    <p className="text-sm text-[#52525B] leading-relaxed py-2">
                      No ready alerts yet! Once a tracked bowl turns Ready, this bell rings right away.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {readyAlerts.map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            onTrackOrderCode(alert.orderCode);
                          }}
                          className="w-full text-left p-2.5 rounded-lg bg-[#F4F7F5] hover:bg-[#ECFDF5] border border-[#DCE4DF] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 text-sm font-bold text-[#047857] mb-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Order Ready · {alert.orderCode}</span>
                          </div>
                          <p className="text-xs text-[#52525B]">
                            {alert.fulfillmentType === 'pickup'
                              ? 'Carryout / Indomie Stand Pickup'
                              : 'UI Hall Delivery'}{' '}
                            · {alert.campusSpot}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="pt-2.5 mt-2.5 border-t border-[#DCE4DF]">
                    <button
                      type="button"
                      onClick={() => handleLinkClick('my-orders')}
                      className="text-sm font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
                    >
                      Open My Orders →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {hasValidExternalUrl ? (
              <a
                href={standConfig.externalBookingUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="animate-hungry-pulse px-2.5 sm:px-4 py-2 min-h-[40px] sm:min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-lg whitespace-nowrap shrink-0 border border-[#EA580C]/20 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FDE68A] shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Order</span>
                <span className="hidden sm:inline">Hungry Now?</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAlertsOpen(false);
                  if (onOpenBagOrCheckout) {
                    onOpenBagOrCheckout();
                  } else {
                    onOrderNow();
                  }
                }}
                className="animate-hungry-pulse px-2.5 sm:px-4 py-2 min-h-[40px] sm:min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-lg whitespace-nowrap shrink-0 border border-[#EA580C]/20 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FDE68A] shrink-0" aria-hidden="true" />
                {cartCount > 0 ? (
                  <>
                    <span className="sm:hidden">Bag ({cartCount})</span>
                    <span className="hidden sm:inline">Hungry Now? · Bag ({cartCount})</span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Order</span>
                    <span className="hidden sm:inline">Hungry Now?</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center text-[#064E3B] rounded-lg border border-[#DCE4DF] bg-[#F4F7F5] hover:bg-[#ECFDF5] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet navigation drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#DCE4DF] bg-white px-4 py-4 max-h-[calc(100dvh-4rem)] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
            <nav className="flex flex-col gap-1.5 text-base font-display font-bold uppercase tracking-wide text-[#18181B]">
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('landing');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'landing' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                Home
              </a>
              <a
                href="#/menu"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('menu');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'menu' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                Menu
              </a>
              <a
                href="#/how-it-works"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('how-it-works');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'how-it-works' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                How It Works
              </a>
              <a
                href="#/tracker"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('tracker');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'tracker' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                Order Tracker
              </a>
              <a
                href="#/my-orders"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('my-orders');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'my-orders' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                My Orders
              </a>
              <a
                href="#/vendor"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('vendor');
                }}
                className={`py-2.5 px-3 rounded-lg hover:bg-[#F4F7F5] ${
                  route === 'vendor' ? 'bg-[#ECFDF5] text-[#047857]' : ''
                }`}
              >
                Vendor Dashboard
              </a>

              <div className="pt-2.5 mt-1.5 border-t border-[#DCE4DF] space-y-2.5">
                <div className="xl:hidden">
                  <PWAInstallButton showLabelOnMobile />
                </div>
              </div>
            </nav>
          </div>
        )}
      </header>
    </MotionConfig>
  );
}
