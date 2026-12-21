/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { apiJson, timestampToSeconds } from './utils/apiClient';
import { DEFAULT_STAND_CONFIG } from './data/menuData';
import {
  DEFAULT_DAILY_SPECIALS,
  WEEKDAY_SLUGS,
} from './data/dailySpecialsDefaults';
import {
  AppRoute,
  CartItem,
  DailySpecial,
  LocalOrderSummary,
  OrderRecord,
  OrderStatusValue,
  PickupReminder,
  ReadyAlert,
  SeasonalSpecial,
  SignatureCombo,
  StandConfig,
  VendorMenu,
  VendorMenuItem,
} from './types/stand';
import {
  LOCAL_ORDERS_UPDATED_EVENT,
  getSavedOrders,
  updateSavedOrderStatus,
} from './utils/localOrders';
import {
  PICKUP_REMINDERS_UPDATED_EVENT,
  cancelPickupReminder,
  getPickupReminders,
  markPickupReminderTriggered,
} from './utils/pickupReminders';
import { captureReferralFromLocation } from './utils/referrals';
import { extractGroupIdFromLocation } from './utils/groupOrders';
import { recordVisitorSession } from './utils/visitorTracking';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { OfflineIndicator } from './components/PWAInstallButton';

const MenuPage = lazy(() =>
  import('./components/MenuPage').then((m) => ({ default: m.MenuPage }))
);
const HowItWorksPage = lazy(() =>
  import('./components/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const TrackerPage = lazy(() =>
  import('./components/TrackerPage').then((m) => ({ default: m.TrackerPage }))
);
const BookingPortal = lazy(() =>
  import('./components/BookingPortal').then((m) => ({ default: m.BookingPortal }))
);
const MyOrdersPage = lazy(() =>
  import('./components/MyOrdersPage').then((m) => ({ default: m.MyOrdersPage }))
);
const VendorDashboard = lazy(() =>
  import('./components/VendorDashboard').then((m) => ({ default: m.VendorDashboard }))
);

const CACHED_STAND_CONFIG_KEY = 'ui_indomie_cached_stand_config_v1';
const CACHED_SPECIALS_KEY = 'ui_indomie_cached_specials_v1';
const CACHED_DAILY_SPECIALS_KEY = 'ui_indomie_cached_daily_specials_v1';
const CACHED_VENDOR_MENUS_KEY = 'ui_indomie_cached_vendor_menus_v1';
const CACHED_VENDOR_MENU_ITEMS_KEY = 'ui_indomie_cached_vendor_menu_items_v1';

function normalizeStandConfig(raw: Partial<StandConfig>): StandConfig {
  const isLegacyName =
    raw.standName === "Mama T's Indomie & Grill" ||
    raw.standName === 'Indomie Stand';
  const isLegacyBank =
    raw.accountNumber === '8034912750' ||
    raw.accountName === 'Taiwo Adeyemi — UI Indomie Stand' ||
    raw.accountName === 'Indomie Stand — UI Campus';

  const isLegacyLocation =
    !raw.campusLocation || /\bSUB\b/i.test(raw.campusLocation);

  return {
    ...DEFAULT_STAND_CONFIG,
    ...raw,
    standName: isLegacyName || !raw.standName ? DEFAULT_STAND_CONFIG.standName : raw.standName,
    campusLocation:
      isLegacyLocation || !raw.campusLocation
        ? DEFAULT_STAND_CONFIG.campusLocation
        : raw.campusLocation,
    bankName: isLegacyBank || !raw.bankName ? DEFAULT_STAND_CONFIG.bankName : raw.bankName,
    accountNumber:
      isLegacyBank || !raw.accountNumber
        ? DEFAULT_STAND_CONFIG.accountNumber
        : raw.accountNumber,
    accountName:
      isLegacyBank || !raw.accountName
        ? DEFAULT_STAND_CONFIG.accountName
        : raw.accountName,
    prepTimeMinutes:
      raw.prepTimeMinutes === 12
        ? DEFAULT_STAND_CONFIG.prepTimeMinutes
        : raw.prepTimeMinutes ?? DEFAULT_STAND_CONFIG.prepTimeMinutes,
  };
}

function readCachedStandConfig(): StandConfig {
  try {
    const raw = window.localStorage.getItem(CACHED_STAND_CONFIG_KEY);
    if (!raw) return DEFAULT_STAND_CONFIG;
    const parsed = JSON.parse(raw) as Partial<StandConfig>;
    if (parsed && typeof parsed.standName === 'string') {
      return normalizeStandConfig(parsed);
    }
  } catch {
    // Ignore localStorage read errors
  }
  return DEFAULT_STAND_CONFIG;
}

function readCachedSpecials(): SeasonalSpecial[] {
  try {
    const raw = window.localStorage.getItem(CACHED_SPECIALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SeasonalSpecial[]) : [];
  } catch {
    return [];
  }
}

function readCachedArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function extractTrackCodeFromLocation(): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromSearch = searchParams.get('track');
    if (fromSearch && /^[a-zA-Z0-9_-]{4,24}$/.test(fromSearch.trim())) {
      return fromSearch.trim().toUpperCase();
    }
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(qIdx + 1));
      const fromHash = hashParams.get('track');
      if (fromHash && /^[a-zA-Z0-9_-]{4,24}$/.test(fromHash.trim())) {
        return fromHash.trim().toUpperCase();
      }
    }
  } catch {
    // Ignore malformed query string
  }
  return null;
}

function clearTrackParamFromLocation(): void {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('track')) return;
    url.searchParams.delete('track');
    const clean = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, '', clean);
  } catch {
    // Ignore URL manipulation issues
  }
}

function parseRouteFromLocation(): AppRoute {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash.startsWith('#/vendor') || path === '/vendor') {
    return 'vendor';
  }
  if (hash.startsWith('#/my-orders') || path === '/my-orders') {
    return 'my-orders';
  }
  if (
    hash.startsWith('#/book') ||
    path === '/book' ||
    extractGroupIdFromLocation() ||
    extractTrackCodeFromLocation()
  ) {
    return 'book';
  }
  if (hash.startsWith('#/menu') || hash.startsWith('#/#menu') || path === '/menu') {
    return 'menu';
  }
  if (
    hash.startsWith('#/how-it-works') ||
    hash.startsWith('#/#how-it-works') ||
    path === '/how-it-works'
  ) {
    return 'how-it-works';
  }
  if (
    hash.startsWith('#/tracker') ||
    hash.startsWith('#/#campus') ||
    path === '/tracker'
  ) {
    return 'tracker';
  }
  return 'landing';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [standConfig, setStandConfig] = useState<StandConfig>(() =>
    readCachedStandConfig()
  );
  const [standConfigExistsInDb, setStandConfigExistsInDb] = useState(false);
  const [standConfigLoaded, setStandConfigLoaded] = useState(false);
  const [specials, setSpecials] = useState<SeasonalSpecial[]>(() =>
    readCachedSpecials()
  );
  const [dailySpecials, setDailySpecials] = useState<DailySpecial[]>(() =>
    readCachedArray<DailySpecial>(CACHED_DAILY_SPECIALS_KEY)
  );
  const [vendorMenus, setVendorMenus] = useState<VendorMenu[]>(() =>
    readCachedArray<VendorMenu>(CACHED_VENDOR_MENUS_KEY)
  );
  const [vendorMenuItems, setVendorMenuItems] = useState<VendorMenuItem[]>(() =>
    readCachedArray<VendorMenuItem>(CACHED_VENDOR_MENU_ITEMS_KEY)
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lookupOrderCode, setLookupOrderCode] = useState<string | null>(() =>
    extractTrackCodeFromLocation()
  );
  const [preferredFulfillment, setPreferredFulfillment] = useState<
    'pickup' | 'delivery' | null
  >(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(() =>
    extractGroupIdFromLocation()
  );
  const [openBagOrCheckoutKey, setOpenBagOrCheckoutKey] = useState(0);

  // Tracked My Orders & Real-Time Ready Notification Bell State
  const [trackedOrders, setTrackedOrders] = useState<LocalOrderSummary[]>(() =>
    getSavedOrders()
  );
  const [readyAlerts, setReadyAlerts] = useState<ReadyAlert[]>([]);
  const [activeToastAlert, setActiveToastAlert] = useState<ReadyAlert | null>(null);
  const [bellPulseKey, setBellPulseKey] = useState(0);
  const prevStatusMapRef = useRef<Record<string, OrderStatusValue>>({});
  const toastTimerRef = useRef<number | null>(null);

  // Scheduled 5-minutes-before pickup reminders
  const [pickupReminders, setPickupReminders] = useState<
    Record<string, PickupReminder>
  >(() => getPickupReminders());
  const [activeReminderToast, setActiveReminderToast] = useState<{
    orderCode: string;
    pickupWindow: string;
    status: OrderStatusValue;
  } | null>(null);
  const reminderToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const map: Record<string, OrderStatusValue> = {};
    getSavedOrders().forEach((o) => {
      map[o.orderCode] = o.status;
    });
    prevStatusMapRef.current = map;

    const handleLocalSync = () => {
      const latest = getSavedOrders();
      latest.forEach((o) => {
        if (!prevStatusMapRef.current[o.orderCode]) {
          prevStatusMapRef.current[o.orderCode] = o.status;
        }
      });
      setTrackedOrders(latest);
    };

    const handleRemindersSync = () => {
      setPickupReminders(getPickupReminders());
    };

    window.addEventListener(LOCAL_ORDERS_UPDATED_EVENT, handleLocalSync);
    window.addEventListener(PICKUP_REMINDERS_UPDATED_EVENT, handleRemindersSync);
    window.addEventListener('storage', handleLocalSync);
    window.addEventListener('storage', handleRemindersSync);
    return () => {
      window.removeEventListener(LOCAL_ORDERS_UPDATED_EVENT, handleLocalSync);
      window.removeEventListener(PICKUP_REMINDERS_UPDATED_EVENT, handleRemindersSync);
      window.removeEventListener('storage', handleLocalSync);
      window.removeEventListener('storage', handleRemindersSync);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (reminderToastTimerRef.current) window.clearTimeout(reminderToastTimerRef.current);
    };
  }, []);

  // Schedule global browser + in-app reminder timers (5 mins before pickup window)
  useEffect(() => {
    const activeTimers: number[] = [];
    const trackedMap = new Map(trackedOrders.map((o) => [o.orderCode, o]));

    const isPendingPreReady = (status: OrderStatusValue) =>
      status === 'pending_transfer' || status === 'confirmed' || status === 'cooking';

    Object.values(pickupReminders).forEach((reminder) => {
      if (!reminder.enabled || reminder.triggeredAtIso) return;
      const localOrder = trackedMap.get(reminder.orderCode);
      if (!localOrder || !isPendingPreReady(localOrder.status)) {
        cancelPickupReminder(reminder.orderCode);
        return;
      }

      const notifyAtMs = new Date(reminder.notifyAtIso).getTime();
      const scheduledPickupMs = new Date(reminder.scheduledPickupIso).getTime();
      const nowMs = Date.now();

      if (Number.isNaN(notifyAtMs) || Number.isNaN(scheduledPickupMs)) {
        return;
      }

      // If pickup window already passed cleanly, retire stale reminder
      if (nowMs > scheduledPickupMs + 60 * 1000) {
        cancelPickupReminder(reminder.orderCode);
        return;
      }

      const delayMs = Math.max(0, notifyAtMs - nowMs);
      const timerId = window.setTimeout(async () => {
        let liveStatus: OrderStatusValue = localOrder.status;
        try {
          const res = await apiJson<{ order: OrderRecord }>(
            `/api/public/orders/${encodeURIComponent(reminder.orderCode)}`
          );
          if (res.ok && res.data?.order) {
            liveStatus = res.data.order.status;
            updateSavedOrderStatus(reminder.orderCode, liveStatus);
          }
        } catch {
          // Fallback to latest synced local status
        }

        if (!isPendingPreReady(liveStatus)) {
          cancelPickupReminder(reminder.orderCode);
          return;
        }

        markPickupReminderTriggered(reminder.orderCode);

        const bodyText =
          liveStatus === 'pending_transfer'
            ? `Your pickup window (${reminder.pickupWindow}) is in 5 minutes and your transfer is still pending verification.`
            : `Your pickup window (${reminder.pickupWindow}) is in 5 minutes and your bowl is still being prepared.`;

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`Indomie Stand Reminder · ${reminder.orderCode}`, {
              body: bodyText,
              tag: `pickup-reminder-${reminder.orderCode}`,
            });
          } catch {
            // Fallback to in-app toast below
          }
        }

        setActiveReminderToast({
          orderCode: reminder.orderCode,
          pickupWindow: reminder.pickupWindow,
          status: liveStatus,
        });
        if (reminderToastTimerRef.current) {
          window.clearTimeout(reminderToastTimerRef.current);
        }
        reminderToastTimerRef.current = window.setTimeout(() => {
          setActiveReminderToast(null);
        }, 10000);
      }, delayMs);

      activeTimers.push(timerId);
    });

    return () => {
      activeTimers.forEach((id) => window.clearTimeout(id));
    };
  }, [pickupReminders, trackedOrders]);

  // Stable key of active (non-terminal) tracked order codes to avoid re-subscribing unnecessarily
  const activeTrackedCodesKey = useMemo(() => {
    return trackedOrders
      .filter(
        (o) =>
          o.status !== 'completed' &&
          o.status !== 'cancelled' &&
          /^[a-zA-Z0-9_-]{4,24}$/.test(o.orderCode)
      )
      .map((o) => o.orderCode)
      .sort()
      .join(',');
  }, [trackedOrders]);

  // Poll server orders API for tracked My Orders to detect transitions to 'ready'
  useEffect(() => {
    if (!activeTrackedCodesKey) return;
    const codes = activeTrackedCodesKey.split(',').filter(Boolean);
    let cancelled = false;

    const pollTrackedOrders = async () => {
      await Promise.all(
        codes.map(async (orderCode) => {
          const res = await apiJson<{ order: OrderRecord }>(
            `/api/public/orders/${encodeURIComponent(orderCode)}`
          );
          if (cancelled || !res.ok || !res.data?.order) return;
          const live = res.data.order;
          const prevStatus = prevStatusMapRef.current[orderCode];
          const nextStatus = live.status;

          if (prevStatus !== nextStatus) {
            prevStatusMapRef.current[orderCode] = nextStatus;
            updateSavedOrderStatus(orderCode, nextStatus);

            const wasPreReady =
              prevStatus === 'pending_transfer' ||
              prevStatus === 'confirmed' ||
              prevStatus === 'cooking';

            if (wasPreReady && nextStatus === 'ready') {
              const alert: ReadyAlert = {
                id: `${orderCode}-${Date.now()}`,
                orderCode,
                campusSpot: live.campusSpot,
                fulfillmentType: live.fulfillmentType,
                pickupWindow: live.pickupWindow,
                read: false,
                triggeredAtIso: new Date().toISOString(),
              };

              setBellPulseKey((k) => k + 1);
              setReadyAlerts((prev) => [
                alert,
                ...prev.filter((a) => a.orderCode !== orderCode),
              ]);
              setActiveToastAlert(alert);

              if (toastTimerRef.current) {
                window.clearTimeout(toastTimerRef.current);
              }
              toastTimerRef.current = window.setTimeout(() => {
                setActiveToastAlert(null);
              }, 8000);
            }
          }
        })
      );
    };

    void pollTrackedOrders();
    const timer = window.setInterval(() => {
      void pollTrackedOrders();
    }, 12000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeTrackedCodesKey]);

  // Sync browser hash navigation and capture incoming referral / group order codes
  useEffect(() => {
    captureReferralFromLocation(getSavedOrders().length);
    const handleHashChange = () => {
      setRoute(parseRouteFromLocation());
      captureReferralFromLocation(getSavedOrders().length);
      const urlGroup = extractGroupIdFromLocation();
      if (urlGroup) {
        setActiveGroupId(urlGroup);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  // Load public storefront configuration, specials, daily specials, and vendor menus from Express API
  useEffect(() => {
    let cancelled = false;
    const loadBootstrap = async () => {
      const res = await apiJson<{
        standConfig: StandConfig | null;
        specials: SeasonalSpecial[];
        dailySpecials: DailySpecial[];
        vendorMenus: VendorMenu[];
        vendorMenuItems: VendorMenuItem[];
      }>('/api/public/bootstrap');
      if (cancelled) return;
      if (res.ok && res.data) {
        if (res.data.standConfig) {
          const normalized = normalizeStandConfig(res.data.standConfig);
          setStandConfig(normalized);
          setStandConfigExistsInDb(true);
          try {
            window.localStorage.setItem(
              CACHED_STAND_CONFIG_KEY,
              JSON.stringify(normalized)
            );
          } catch {
            // Ignore storage errors
          }
        } else {
          setStandConfig(DEFAULT_STAND_CONFIG);
          setStandConfigExistsInDb(false);
        }

        const nextSpecials = [...(res.data.specials || [])].sort(
          (a, b) => timestampToSeconds(b.createdAt) - timestampToSeconds(a.createdAt)
        );
        setSpecials(nextSpecials);
        try {
          window.localStorage.setItem(CACHED_SPECIALS_KEY, JSON.stringify(nextSpecials));
        } catch {
          // Ignore storage errors
        }

        const nextDaily = [...(res.data.dailySpecials || [])];
        setDailySpecials(nextDaily);
        try {
          window.localStorage.setItem(
            CACHED_DAILY_SPECIALS_KEY,
            JSON.stringify(nextDaily)
          );
        } catch {
          // Ignore storage errors
        }

        const nextMenus = [...(res.data.vendorMenus || [])].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        );
        setVendorMenus(nextMenus);
        try {
          window.localStorage.setItem(CACHED_VENDOR_MENUS_KEY, JSON.stringify(nextMenus));
        } catch {
          // Ignore storage errors
        }

        const nextItems = [...(res.data.vendorMenuItems || [])].sort(
          (a, b) => timestampToSeconds(a.createdAt) - timestampToSeconds(b.createdAt)
        );
        setVendorMenuItems(nextItems);
        try {
          window.localStorage.setItem(
            CACHED_VENDOR_MENU_ITEMS_KEY,
            JSON.stringify(nextItems)
          );
        } catch {
          // Ignore storage errors
        }
      }
      setStandConfigLoaded(true);
    };

    void loadBootstrap();
    return () => {
      cancelled = true;
    };
  }, [route]);

  // Record anonymous browsing session after initial paint once standConfig resolves
  useEffect(() => {
    if (!standConfigLoaded || route === 'vendor') return;
    const timerId = window.setTimeout(() => {
      void recordVisitorSession(standConfig.ownerUid || 'vendor', route);
    }, 1500);
    return () => window.clearTimeout(timerId);
  }, [standConfigLoaded, standConfig.ownerUid, route]);

  const navigate = useCallback((target: AppRoute, sectionId?: string) => {
    setRoute(target);
    const nextHash =
      target === 'book'
        ? '#/book'
        : target === 'menu'
        ? '#/menu'
        : target === 'how-it-works'
        ? '#/how-it-works'
        : target === 'tracker'
        ? '#/tracker'
        : target === 'my-orders'
        ? '#/my-orders'
        : target === 'vendor'
        ? '#/vendor'
        : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const clearLookupOrder = useCallback(() => {
    setLookupOrderCode(null);
    clearTrackParamFromLocation();
  }, []);

  const handleOrderNow = useCallback(
    (initialFulfillment?: 'pickup' | 'delivery') => {
      clearLookupOrder();
      if (initialFulfillment) {
        setPreferredFulfillment(initialFulfillment);
      }
      navigate('book');
    },
    [clearLookupOrder, navigate]
  );

  const handleOpenBagOrCheckout = useCallback(() => {
    clearLookupOrder();
    setOpenBagOrCheckoutKey((prev) => prev + 1);
    navigate('book');
  }, [clearLookupOrder, navigate]);

  const handleQuickOrderCombo = useCallback(
    (combo: SignatureCombo) => {
      clearLookupOrder();
      setCart((prev) => {
        const existing = prev.find(
          (item) => item.kind === 'combo' && item.id === combo.id
        );
        if (existing) {
          return prev.map((item) =>
            item.id === combo.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [
          ...prev,
          {
            id: combo.id,
            title: combo.name,
            summary: combo.defaultBowlSummary,
            unitPriceNaira: combo.priceNaira,
            quantity: 1,
            kind: 'combo',
          },
        ];
      });
      navigate('book');
    },
    [clearLookupOrder, navigate]
  );

  const handleQuickAddSpecial = useCallback(
    (special: SeasonalSpecial) => {
      clearLookupOrder();
      const itemId = `special-${special.id}`;
      setCart((prev) => {
        const existing = prev.find((item) => item.id === itemId);
        if (existing) {
          return prev.map((item) =>
            item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            title: special.title,
            summary: `Seasonal Special · ${special.tag}`,
            unitPriceNaira: special.priceNaira,
            quantity: 1,
            kind: 'combo',
          },
        ];
      });
      navigate('book');
    },
    [clearLookupOrder, navigate]
  );

  const handleQuickAddVendorMenuItem = useCallback(
    (item: VendorMenuItem, menuTitle: string) => {
      clearLookupOrder();
      const itemId = `vitem-${item.id}`;
      const portionText = item.portionLabel ? ` · ${item.portionLabel}` : '';
      setCart((prev) => {
        const existing = prev.find((curr) => curr.id === itemId);
        if (existing) {
          return prev.map((curr) =>
            curr.id === itemId ? { ...curr, quantity: curr.quantity + 1 } : curr
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            title: item.name,
            summary: `${menuTitle}${portionText}`,
            unitPriceNaira: item.priceNaira,
            quantity: 1,
            kind: 'combo',
          },
        ];
      });
      navigate('book');
    },
    [clearLookupOrder, navigate]
  );

  const handleQuickAddCatalogItem = useCallback(
    (entry: { id: string; title: string; summary: string; priceNaira: number }) => {
      clearLookupOrder();
      const itemId = `cat-${entry.id}`;
      setCart((prev) => {
        const existing = prev.find((curr) => curr.id === itemId);
        if (existing) {
          return prev.map((curr) =>
            curr.id === itemId ? { ...curr, quantity: curr.quantity + 1 } : curr
          );
        }
        return [
          ...prev,
          {
            id: itemId,
            title: entry.title,
            summary: entry.summary,
            unitPriceNaira: entry.priceNaira,
            quantity: 1,
            kind: 'combo',
          },
        ];
      });
      navigate('book');
    },
    [clearLookupOrder, navigate]
  );

  const handleTrackOrderCode = useCallback(
    (orderCode: string) => {
      setLookupOrderCode(orderCode);
      setActiveToastAlert(null);
      navigate('book');
    },
    [navigate]
  );

  const handleMarkAlertsRead = useCallback(() => {
    setReadyAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const handleClearAlerts = useCallback(() => {
    setReadyAlerts([]);
  }, []);

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
        >
          <img
            src="/assets/aistudio/Gemini_Generated_Image_ygv66sygv66sygv6_455303f3.jpeg"
            alt=""
            decoding="async"
            fetchPriority="high"
            className="w-full h-full object-cover object-right-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FFF9EE]/20 via-[#FFF9EE]/10 to-[#FFF9EE]/25" />
        </div>
        <div className="relative z-10 min-h-screen bg-transparent text-[#18181B] flex flex-col">
          <Header
            route={route}
            standConfig={standConfig}
            cartCount={totalBagCount}
            readyAlerts={readyAlerts}
            bellPulseKey={bellPulseKey}
            onNavigate={navigate}
            onOrderNow={handleOrderNow}
            onOpenBagOrCheckout={handleOpenBagOrCheckout}
            onTrackOrderCode={handleTrackOrderCode}
            onMarkAlertsRead={handleMarkAlertsRead}
            onClearAlerts={handleClearAlerts}
          />

          {/* Ready Order Toast Notification */}
          <AnimatePresence>
            {activeToastAlert && (
              <motion.div
                key={activeToastAlert.id}
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="fixed top-20 right-4 sm:right-6 z-50 w-[min(24rem,calc(100vw-2rem))] bg-white border-2 border-[#047857] rounded-xl shadow-xl p-4 flex items-start gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#047857] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm font-bold uppercase tracking-wide text-[#18181B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                    Order Ready · {activeToastAlert.orderCode}
                  </p>
                  <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">
                    Your hot bowl is ready for{' '}
                    {activeToastAlert.fulfillmentType === 'pickup'
                      ? 'carryout at Indomie Stand'
                      : `delivery (${activeToastAlert.campusSpot})`}
                    .
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleTrackOrderCode(activeToastAlert.orderCode)}
                      className="text-xs font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
                    >
                      Open Live Tracker →
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveToastAlert(null)}
                  aria-label="Dismiss notification"
                  className="p-1 text-[#52525B] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scheduled Pickup Window Reminder Toast */}
          <AnimatePresence>
            {activeReminderToast && (
              <motion.div
                key={`rem-${activeReminderToast.orderCode}`}
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="fixed top-20 left-4 sm:left-6 z-50 w-[min(24rem,calc(100vw-2rem))] bg-white border-2 border-[#047857] rounded-xl shadow-xl p-4 flex items-start gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-[#047857] text-white flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm font-bold uppercase tracking-wide text-[#18181B]">
                    Pickup Reminder · {activeReminderToast.orderCode}
                  </p>
                  <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">
                    {activeReminderToast.status === 'pending_transfer'
                      ? `5 mins before "${activeReminderToast.pickupWindow}" — transfer is still pending check.`
                      : `5 mins before "${activeReminderToast.pickupWindow}" — bowl is still being prepared.`}
                  </p>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const code = activeReminderToast.orderCode;
                        setActiveReminderToast(null);
                        handleTrackOrderCode(code);
                      }}
                      className="text-xs font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
                    >
                      Check Live Status →
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReminderToast(null)}
                  aria-label="Dismiss pickup reminder"
                  className="p-1 text-[#52525B] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 flex flex-col">
            <Suspense
              fallback={
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 flex justify-center">
                  <div className="pop-card px-5 py-3 text-sm font-display font-bold uppercase tracking-wider text-[#047857]">
                    Loading page...
                  </div>
                </div>
              }
            >
              {route === 'landing' && (
                <LandingPage
                  standConfig={standConfig}
                  todaySpecial={(() => {
                    const dayIdx = new Date().getDay();
                    const slug = WEEKDAY_SLUGS[dayIdx];
                    const matched = dailySpecials.find(
                      (d) => d.isActive && (d.dayOfWeek === dayIdx || d.id === slug)
                    );
                    return matched || DEFAULT_DAILY_SPECIALS[dayIdx];
                  })()}
                  specials={specials}
                  onOrderNow={handleOrderNow}
                  onQuickOrderCombo={handleQuickOrderCombo}
                  onQuickAddSpecial={handleQuickAddSpecial}
                  onQuickAddCatalogItem={handleQuickAddCatalogItem}
                  onNavigate={navigate}
                />
              )}

              {route === 'menu' && (
                <MenuPage
                  standConfig={standConfig}
                  vendorMenus={vendorMenus}
                  vendorMenuItems={vendorMenuItems}
                  onOrderNow={handleOrderNow}
                  onQuickAddVendorItem={handleQuickAddVendorMenuItem}
                  onQuickAddCatalogItem={handleQuickAddCatalogItem}
                  onNavigate={navigate}
                />
              )}

              {route === 'how-it-works' && (
                <HowItWorksPage
                  standConfig={standConfig}
                  onOrderNow={handleOrderNow}
                  onNavigate={navigate}
                />
              )}

              {route === 'tracker' && (
                <TrackerPage
                  standConfig={standConfig}
                  onOrderNow={handleOrderNow}
                  onTrackOrderCode={handleTrackOrderCode}
                  onNavigate={navigate}
                />
              )}

              {route === 'book' && (
                <BookingPortal
                  standConfig={standConfig}
                  specials={specials}
                  vendorMenus={vendorMenus}
                  vendorMenuItems={vendorMenuItems}
                  cart={cart}
                  setCart={setCart}
                  initialLookupOrderCode={lookupOrderCode}
                  initialFulfillment={preferredFulfillment}
                  initialGroupId={activeGroupId}
                  openBagOrCheckoutKey={openBagOrCheckoutKey}
                  onGroupIdChange={setActiveGroupId}
                  onClearLookupOrderCode={clearLookupOrder}
                  onBackToStand={() => navigate('landing')}
                  onOpenMyOrders={() => navigate('my-orders')}
                />
              )}

              {route === 'my-orders' && (
                <MyOrdersPage
                  onOrderNow={() => handleOrderNow()}
                  onTrackOrderCode={handleTrackOrderCode}
                />
              )}

              {route === 'vendor' && (
                <VendorDashboard
                  standConfig={standConfig}
                  standConfigExistsInDb={standConfigExistsInDb}
                  onBackToStand={() => navigate('landing')}
                />
              )}
            </Suspense>
          </div>

          <OfflineIndicator />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
