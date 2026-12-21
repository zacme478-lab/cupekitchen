import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Flame,
  Gift,
  Lock,
  PackageCheck,
  Receipt,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiJson } from '../utils/apiClient';
import { formatNaira } from '../data/menuData';
import { shareOrderSummary } from '../utils/shareOrder';
import {
  LocalOrderSummary,
  LoyaltyTier,
  OrderRating,
  OrderRecord,
  OrderStatusValue,
  PickupReminder,
  ReferralSummary,
} from '../types/stand';
import {
  LOCAL_ORDERS_UPDATED_EVENT,
  getSavedOrders,
  updateSavedOrderStatus,
} from '../utils/localOrders';
import {
  LOYALTY_TIERS,
  computeLoyaltyProgress,
  syncLoyaltyPointBalance,
} from '../utils/loyalty';
import { getLocalDateKey } from '../utils/visitorTracking';
import {
  REFERRAL_BONUS_POINTS,
  buildReferralLink,
  getOrCreateMyReferralCode,
} from '../utils/referrals';
import {
  PICKUP_REMINDERS_UPDATED_EVENT,
  armPickupReminder,
  cancelPickupReminder,
  computePickupReminderSchedule,
  getPickupReminders,
} from '../utils/pickupReminders';
import { MyOrdersDashboard } from './MyOrdersDashboard';

interface MyOrdersPageProps {
  onOrderNow: () => void;
  onTrackOrderCode: (orderCode: string) => void;
}

const WEEKLY_CHART_MARGIN = { top: 8, right: 12, left: -18, bottom: 0 };
const DISMISSED_RATINGS_STORAGE_KEY = 'ui_indomie_dismissed_ratings_v1';
const RATING_LABELS = ['', 'Needs work', 'Okay', 'Good', 'Very tasty', 'Campus favorite!'];

function readDismissedRatingCodes(): string[] {
  try {
    const raw = window.localStorage.getItem(DISMISSED_RATINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((c): c is string => typeof c === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveDismissedRatingCode(orderCode: string): string[] {
  const existing = readDismissedRatingCodes().filter((c) => c !== orderCode);
  const next = [orderCode, ...existing].slice(0, 40);
  try {
    window.localStorage.setItem(DISMISSED_RATINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

const STATUS_TEXT: Record<OrderStatusValue, string> = {
  pending_transfer: 'Pending Transfer Check',
  confirmed: 'Confirmed',
  cooking: 'Cooking on the Stove',
  ready: 'Ready for Pickup / Drop',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const ORDER_PROGRESS_STEPS: {
  key: Exclude<OrderStatusValue, 'cancelled'>;
  label: string;
  mobileLabel: string;
  readyDeliveryLabel?: string;
  detail: string;
}[] = [
  {
    key: 'pending_transfer',
    label: 'Placed',
    mobileLabel: 'Placed',
    detail: 'Order sent · awaiting transfer check',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    mobileLabel: 'Confirmed',
    detail: 'Payment verified by kitchen',
  },
  {
    key: 'cooking',
    label: 'Cooking',
    mobileLabel: 'Cooking',
    detail: 'Stir-frying fresh on the burner',
  },
  {
    key: 'ready',
    label: 'Ready for Pickup',
    mobileLabel: 'Ready',
    readyDeliveryLabel: 'Ready for Delivery',
    detail: 'Hot bowl packed and waiting',
  },
  {
    key: 'completed',
    label: 'Completed',
    mobileLabel: 'Done',
    detail: 'Collected / delivered',
  },
];


function StepNodeIcon({
  stepKey,
  className,
}: {
  stepKey: Exclude<OrderStatusValue, 'cancelled'>;
  className: string;
}) {
  if (stepKey === 'pending_transfer') {
    return <Receipt className={className} aria-hidden="true" />;
  }
  if (stepKey === 'confirmed') {
    return <ShieldCheck className={className} aria-hidden="true" />;
  }
  if (stepKey === 'cooking') {
    return <Flame className={className} aria-hidden="true" />;
  }
  if (stepKey === 'ready') {
    return <PackageCheck className={className} aria-hidden="true" />;
  }
  return <CheckCircle2 className={className} aria-hidden="true" />;
}

function OrderStepProgressBar({
  status,
  fulfillmentType,
}: {
  status: OrderStatusValue;
  fulfillmentType: 'pickup' | 'delivery';
}) {
  if (status === 'cancelled') {
    return (
      <div
        role="status"
        className="mb-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2.5 text-sm text-[#DC2626]"
      >
        <XCircle className="w-5 h-5 text-[#EA580C] shrink-0" aria-hidden="true" />
        <div>
          <p className="font-display font-bold uppercase tracking-wide text-[#18181B]">
            Order Cancelled
          </p>
          <p className="text-xs text-[#52525B]">
            This booking was cancelled and stopped before completion.
          </p>
        </div>
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    ORDER_PROGRESS_STEPS.findIndex((s) => s.key === status)
  );
  const currentStep = ORDER_PROGRESS_STEPS[activeIdx];
  const fillPercent = (activeIdx / (ORDER_PROGRESS_STEPS.length - 1)) * 100;
  const isCompleted = status === 'completed';
  const isReady = status === 'ready';
  const activeHeadline =
    currentStep.key === 'ready' && fulfillmentType === 'delivery' && currentStep.readyDeliveryLabel
      ? currentStep.readyDeliveryLabel
      : currentStep.label;

  return (
    <div
      className="mb-4 p-3 sm:p-4 rounded-xl bg-[#F4F7F5] border border-[#DCE4DF]"
      aria-label={`Order progress: Step ${activeIdx + 1} of ${ORDER_PROGRESS_STEPS.length}, ${activeHeadline}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          {!isCompleted ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EA580C] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#EA580C]" />
            </span>
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
          )}
          <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-[#18181B] break-words">
            Step {activeIdx + 1} of {ORDER_PROGRESS_STEPS.length}: {activeHeadline}
          </span>
        </div>
        <span className="text-xs font-medium text-[#52525B]">
          {currentStep.detail}
        </span>
      </div>

      {/* Visual Step-by-Step Progress Bar */}
      <div className="relative pt-1">
        {/* Background track */}
        <div
          className="absolute top-3.5 sm:top-[18px] left-[10%] right-[10%] h-1.5 bg-[#DCE4DF] rounded-full overflow-hidden"
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              isCompleted || isReady ? 'bg-[#059669]' : 'bg-[#047857]'
            }`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>

        <ol className="relative z-10 grid grid-cols-5 gap-0.5 sm:gap-1">
          {ORDER_PROGRESS_STEPS.map((step, idx) => {
            const done = idx < activeIdx;
            const current = idx === activeIdx;
            const stepLabel =
              step.key === 'ready' && fulfillmentType === 'delivery' && step.readyDeliveryLabel
                ? step.readyDeliveryLabel
                : step.label;

            return (
              <li
                key={step.key}
                aria-current={current ? 'step' : undefined}
                className="flex flex-col items-center text-center min-w-0"
              >
                <span
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    current
                      ? isCompleted || isReady
                        ? 'bg-[#059669] border-[#059669] text-white shadow-sm ring-4 ring-[#059669]/20'
                        : 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm ring-4 ring-[#EA580C]/20'
                      : done
                      ? 'bg-[#047857] border-[#047857] text-white'
                      : 'bg-white border-[#D1D5DB] text-[#9CA3AF]'
                  }`}
                >
                  {done ? (
                    <Check className="w-3 h-3 sm:w-4 sm:h-4" aria-hidden="true" />
                  ) : (
                    <StepNodeIcon stepKey={step.key} className="w-3 h-3 sm:w-4 sm:h-4" />
                  )}
                </span>
                <span
                  className={`mt-1.5 text-[9px] min-[380px]:text-[10px] sm:text-xs font-display font-bold uppercase tracking-tight sm:tracking-wide leading-tight text-center break-words max-w-full px-0.5 ${
                    current
                      ? isCompleted || isReady
                        ? 'text-[#059669]'
                        : 'text-[#EA580C]'
                      : done
                      ? 'text-[#047857]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  <span className="sm:hidden">{step.mobileLabel}</span>
                  <span className="hidden sm:inline">{stepLabel}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

interface WeeklyBucket {
  weekKey: string;
  weekLabel: string;
  orders: number;
  totalSpentNaira: number;
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildWeeklyOrderBreakdown(orders: LocalOrderSummary[]): WeeklyBucket[] {
  const currentWeekStart = getMondayStart(new Date());
  const weeksToShow = 6;
  const buckets: WeeklyBucket[] = [];
  const bucketMap = new Map<string, WeeklyBucket>();

  for (let i = weeksToShow - 1; i >= 0; i--) {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - i * 7);
    const key = getLocalDateKey(start);
    const label =
      i === 0
        ? 'This Week'
        : start.toLocaleDateString('en-NG', {
            month: 'short',
            day: 'numeric',
          });
    const entry: WeeklyBucket = {
      weekKey: key,
      weekLabel: label,
      orders: 0,
      totalSpentNaira: 0,
    };
    buckets.push(entry);
    bucketMap.set(key, entry);
  }

  orders.forEach((order) => {
    const parsed = new Date(order.createdAtIso);
    if (Number.isNaN(parsed.getTime())) return;
    const weekStart = getMondayStart(parsed);
    const key = getLocalDateKey(weekStart);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.orders += 1;
      if (order.status !== 'cancelled') {
        bucket.totalSpentNaira += order.totalAmountNaira || 0;
      }
    }
  });

  return buckets;
}

function TierIcon({
  tierId,
  unlocked,
}: {
  tierId: LoyaltyTier['id'];
  unlocked: boolean;
}) {
  const colorClass = unlocked ? 'text-white' : 'text-[#9CA3AF]';
  if (tierId === 'rookie') {
    return <Flame className={`w-4 h-4 ${colorClass}`} aria-hidden="true" />;
  }
  if (tierId === 'pro') {
    return <Award className={`w-4 h-4 ${colorClass}`} aria-hidden="true" />;
  }
  return <Crown className={`w-4 h-4 ${colorClass}`} aria-hidden="true" />;
}

export function MyOrdersPage({
  onOrderNow,
  onTrackOrderCode,
}: MyOrdersPageProps) {
  const [savedOrders, setSavedOrders] = useState<LocalOrderSummary[]>(() =>
    getSavedOrders()
  );
  const [viewMode, setViewMode] = useState<'all' | 'orders'>('all');
  const [syncingCode, setSyncingCode] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);

  const [myReferralCode] = useState<string>(() => getOrCreateMyReferralCode());
  const [referralSummary, setReferralSummary] = useState<ReferralSummary | null>(
    null
  );
  const [copiedReferral, setCopiedReferral] = useState(false);

  const [ratingsByCode, setRatingsByCode] = useState<Record<string, OrderRating>>({});
  const [standOwnerUidByCode, setStandOwnerUidByCode] = useState<Record<string, string>>({});
  const [ratingDrafts, setRatingDrafts] = useState<
    Record<
      string,
      {
        stars: number;
        hoverStars: number;
        comment: string;
        submitting: boolean;
        error: string;
      }
    >
  >({});

  const [remindersMap, setRemindersMap] = useState<Record<string, PickupReminder>>(() =>
    getPickupReminders()
  );
  const [reminderNotices, setReminderNotices] = useState<Record<string, string>>({});
  const [refreshNotices, setRefreshNotices] = useState<Record<string, string>>({});
  const [shareOrderNotices, setShareOrderNotices] = useState<Record<string, string>>({});
  const [ratingModalOrderCode, setRatingModalOrderCode] = useState<string | null>(null);
  const [ratingsLoadedKey, setRatingsLoadedKey] = useState('');
  const [ratingSuccessNotice, setRatingSuccessNotice] = useState('');
  const [dismissedRatingCodes, setDismissedRatingCodes] = useState<string[]>(() =>
    readDismissedRatingCodes()
  );
  const prevOrderStatusRef = useRef<Record<string, OrderStatusValue>>({});

  useEffect(() => {
    let cancelled = false;
    const loadReferral = async () => {
      const res = await apiJson<{ referral: ReferralSummary | null }>(
        `/api/public/referrals/${encodeURIComponent(myReferralCode)}`
      );
      if (cancelled) return;
      if (res.ok) {
        setReferralSummary(res.data?.referral || null);
      }
    };
    void loadReferral();
    return () => {
      cancelled = true;
    };
  }, [myReferralCode]);

  useEffect(() => {
    const syncFromStorage = () => {
      setSavedOrders(getSavedOrders());
    };
    window.addEventListener(LOCAL_ORDERS_UPDATED_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(LOCAL_ORDERS_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  useEffect(() => {
    const syncReminders = () => {
      setRemindersMap(getPickupReminders());
    };
    window.addEventListener(PICKUP_REMINDERS_UPDATED_EVENT, syncReminders);
    window.addEventListener('storage', syncReminders);
    return () => {
      window.removeEventListener(PICKUP_REMINDERS_UPDATED_EVENT, syncReminders);
      window.removeEventListener('storage', syncReminders);
    };
  }, []);

  const completedCodesKey = useMemo(
    () =>
      savedOrders
        .filter(
          (o) =>
            o.status === 'completed' &&
            /^[a-zA-Z0-9_-]{4,24}$/.test(o.orderCode)
        )
        .map((o) => o.orderCode)
        .sort()
        .join(','),
    [savedOrders]
  );

  useEffect(() => {
    if (!completedCodesKey) {
      setRatingsLoadedKey('');
      return;
    }
    const codes = completedCodesKey.split(',').filter(Boolean);
    let cancelled = false;

    const loadRatings = async () => {
      const fetched: Record<string, OrderRating> = {};
      await Promise.all(
        codes.map(async (code) => {
          const res = await apiJson<{ rating: OrderRating | null }>(
            `/api/public/orders/${encodeURIComponent(code)}/rating`
          );
          if (res.ok && res.data?.rating) {
            fetched[code] = res.data.rating;
          }
        })
      );
      if (!cancelled) {
        if (Object.keys(fetched).length > 0) {
          setRatingsByCode((prev) => ({ ...prev, ...fetched }));
        }
        setRatingsLoadedKey(completedCodesKey);
      }
    };

    void loadRatings();
    return () => {
      cancelled = true;
    };
  }, [completedCodesKey]);

  // Trigger the 'Rate Your Bowl' modal automatically when an order transitions to 'completed'
  // or when completed unrated orders finish checking against Firestore 'orderRatings'
  useEffect(() => {
    const prevMap = prevOrderStatusRef.current;
    const newlyCompleted = savedOrders.find((order) => {
      const prev = prevMap[order.orderCode];
      return Boolean(prev) && prev !== 'completed' && order.status === 'completed';
    });

    const nextMap: Record<string, OrderStatusValue> = {};
    savedOrders.forEach((order) => {
      nextMap[order.orderCode] = order.status;
    });
    prevOrderStatusRef.current = nextMap;

    if (newlyCompleted && !ratingsByCode[newlyCompleted.orderCode]) {
      setRatingModalOrderCode(newlyCompleted.orderCode);
      return;
    }

    if (
      completedCodesKey &&
      ratingsLoadedKey === completedCodesKey &&
      !ratingModalOrderCode
    ) {
      const candidate = savedOrders.find(
        (order) =>
          order.status === 'completed' &&
          !ratingsByCode[order.orderCode] &&
          !dismissedRatingCodes.includes(order.orderCode)
      );
      if (candidate) {
        setRatingModalOrderCode(candidate.orderCode);
      }
    }
  }, [
    savedOrders,
    ratingsByCode,
    completedCodesKey,
    ratingsLoadedKey,
    dismissedRatingCodes,
    ratingModalOrderCode,
  ]);

  useEffect(() => {
    if (!ratingModalOrderCode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const updated = saveDismissedRatingCode(ratingModalOrderCode);
        setDismissedRatingCodes(updated);
        setRatingModalOrderCode(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ratingModalOrderCode]);

  const activeOrderCodesKey = useMemo(
    () =>
      savedOrders
        .filter(
          (o) =>
            o.status !== 'completed' &&
            o.status !== 'cancelled' &&
            /^[a-zA-Z0-9_-]{4,24}$/.test(o.orderCode)
        )
        .slice(0, 15)
        .map((o) => o.orderCode)
        .sort()
        .join(','),
    [savedOrders]
  );

  // Poll Express API so the step-by-step progress bar updates automatically
  useEffect(() => {
    if (!activeOrderCodesKey) {
      setSyncingAll(false);
      return;
    }
    const codes = activeOrderCodesKey.split(',').filter(Boolean);
    let cancelled = false;
    setSyncingAll(true);

    const pollOrders = async () => {
      await Promise.all(
        codes.map(async (orderCode) => {
          const res = await apiJson<{ order: OrderRecord }>(
            `/api/public/orders/${encodeURIComponent(orderCode)}`
          );
          if (cancelled || !res.ok || !res.data?.order) return;
          const live = res.data.order;
          setStandOwnerUidByCode((prev) =>
            prev[orderCode] === live.standOwnerUid
              ? prev
              : { ...prev, [orderCode]: live.standOwnerUid }
          );
          updateSavedOrderStatus(orderCode, live.status);
        })
      );
      if (!cancelled) {
        setSyncingAll(false);
      }
    };

    void pollOrders();
    const timer = window.setInterval(() => {
      void pollOrders();
    }, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeOrderCodesKey]);

  const referralBonusPoints = referralSummary?.bonusPoints ?? 0;
  const completedReferralsCount = referralSummary?.completedReferralsCount ?? 0;
  const referralLink = useMemo(
    () => buildReferralLink(myReferralCode),
    [myReferralCode]
  );

  const loyalty = useMemo(
    () => computeLoyaltyProgress(savedOrders, referralBonusPoints),
    [savedOrders, referralBonusPoints]
  );

  useEffect(() => {
    syncLoyaltyPointBalance(savedOrders, referralBonusPoints);
  }, [savedOrders, referralBonusPoints]);

  const weeklyData = useMemo(
    () => buildWeeklyOrderBreakdown(savedOrders),
    [savedOrders]
  );

  const historyMetrics = useMemo(() => {
    const totalSpent = savedOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (o.totalAmountNaira || 0), 0);
    const activeCount = savedOrders.filter(
      (o) => o.status !== 'completed' && o.status !== 'cancelled'
    ).length;
    const thisWeekOrders =
      weeklyData[weeklyData.length - 1]?.orders ?? 0;

    return {
      totalSpent,
      activeCount,
      thisWeekOrders,
    };
  }, [savedOrders, weeklyData]);

  const handleRefreshOne = async (orderCode: string) => {
    setSyncingCode(orderCode);
    setRefreshNotices((prev) => {
      if (!prev[orderCode]) return prev;
      const next = { ...prev };
      delete next[orderCode];
      return next;
    });
    try {
      const res = await apiJson<{ order: OrderRecord }>(
        `/api/public/orders/${encodeURIComponent(orderCode)}`
      );
      if (res.ok && res.data?.order) {
        const live = res.data.order;
        setStandOwnerUidByCode((prev) =>
          prev[orderCode] === live.standOwnerUid
            ? prev
            : { ...prev, [orderCode]: live.standOwnerUid }
        );
        const next = updateSavedOrderStatus(orderCode, live.status);
        setSavedOrders(next);
      } else if (res.error) {
        setRefreshNotices((prev) => ({
          ...prev,
          [orderCode]: res.error,
        }));
        window.setTimeout(() => {
          setRefreshNotices((prev) => {
            const next = { ...prev };
            delete next[orderCode];
            return next;
          });
        }, 4000);
      }
    } finally {
      setSyncingCode(null);
    }
  };


  const handleCopyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopiedReferral(true);
      window.setTimeout(() => setCopiedReferral(false), 2200);
    } catch {
      setCopiedReferral(false);
    }
  };


  const getDraftForOrder = (orderCode: string) =>
    ratingDrafts[orderCode] || {
      stars: 0,
      hoverStars: 0,
      comment: '',
      submitting: false,
      error: '',
    };

  const updateRatingDraft = (
    orderCode: string,
    patch: Partial<{
      stars: number;
      hoverStars: number;
      comment: string;
      submitting: boolean;
      error: string;
    }>
  ) => {
    setRatingDrafts((prev) => ({
      ...prev,
      [orderCode]: {
        ...(prev[orderCode] || {
          stars: 0,
          hoverStars: 0,
          comment: '',
          submitting: false,
          error: '',
        }),
        ...patch,
      },
    }));
  };

  const handleSubmitBowlRating = async (order: LocalOrderSummary) => {
    const current = getDraftForOrder(order.orderCode);
    if (current.stars < 1 || current.stars > 5) {
      updateRatingDraft(order.orderCode, {
        error: 'Tap 1 to 5 stars to rate your bowl.',
      });
      return;
    }

    updateRatingDraft(order.orderCode, { submitting: true, error: '' });
    const cleanComment = current.comment.trim().slice(0, 240);
    const summaryLine =
      order.itemsSummary.join(' · ').slice(0, 240) || 'Indomie Bowl';
    const safeSummary = summaryLine.length >= 2 ? summaryLine : 'Indomie Bowl';

    const res = await apiJson<{ rating: OrderRating }>(
      `/api/public/orders/${encodeURIComponent(order.orderCode)}/rating`,
      {
        method: 'POST',
        body: JSON.stringify({
          rating: Math.round(current.stars),
          comment: cleanComment,
          itemsSummary: safeSummary,
        }),
      }
    );

    if (!res.ok || !res.data?.rating) {
      updateRatingDraft(order.orderCode, {
        submitting: false,
        error: res.error || 'Could not save your rating right now.',
      });
      return;
    }

    const savedRating = res.data.rating;
    setRatingsByCode((prev) => ({
      ...prev,
      [order.orderCode]: savedRating,
    }));
    if (ratingModalOrderCode === order.orderCode) {
      setRatingModalOrderCode(null);
    }
    setRatingSuccessNotice(
      `Thanks! Your ${Math.round(current.stars)}/5 rating for ${order.orderCode} was saved.`
    );
    window.setTimeout(() => setRatingSuccessNotice(''), 3500);
    updateRatingDraft(order.orderCode, { submitting: false });
  };

  const handleDismissRatingModal = (orderCode: string) => {
    const updated = saveDismissedRatingCode(orderCode);
    setDismissedRatingCodes(updated);
    setRatingModalOrderCode(null);
  };

  const handleToggleRemindMe = async (order: LocalOrderSummary) => {
    const existing = remindersMap[order.orderCode];
    if (existing?.enabled) {
      cancelPickupReminder(order.orderCode);
      setRemindersMap(getPickupReminders());
      setReminderNotices((prev) => ({
        ...prev,
        [order.orderCode]: 'Pickup reminder cancelled.',
      }));
      return;
    }

    const schedule = computePickupReminderSchedule(
      order.pickupWindow,
      order.createdAtIso
    );
    if (!schedule || Date.now() >= schedule.scheduledPickupMs) {
      setReminderNotices((prev) => ({
        ...prev,
        [order.orderCode]: 'This pickup window has already passed.',
      }));
      return;
    }

    let permission: NotificationPermission | 'unsupported' = 'unsupported';
    if (typeof window !== 'undefined' && 'Notification' in window) {
      permission = Notification.permission;
      if (permission === 'default') {
        try {
          permission = await Notification.requestPermission();
        } catch {
          permission = Notification.permission;
        }
      }
    }

    const armed = armPickupReminder(
      order.orderCode,
      order.pickupWindow,
      order.createdAtIso
    );
    setRemindersMap(getPickupReminders());

    if (armed) {
      const notifyTimeLabel = new Date(armed.notifyAtIso).toLocaleTimeString(
        'en-NG',
        { hour: 'numeric', minute: '2-digit' }
      );
      const permNote =
        permission === 'granted'
          ? `Browser alert set for ${notifyTimeLabel} (5 mins before pickup) if still pending.`
          : permission === 'denied'
          ? `Browser notifications blocked — in-app alert armed for ${notifyTimeLabel}.`
          : `In-app reminder armed for ${notifyTimeLabel} (5 mins before pickup).`;
      setReminderNotices((prev) => ({
        ...prev,
        [order.orderCode]: permNote,
      }));
    }
  };

  return (
    <main className="max-w-[1000px] w-full mx-auto px-3 sm:px-6 pt-6 sm:pt-8 pb-24 lg:py-10 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 p-4 sm:p-6 mb-6 sm:mb-8 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-sm">
        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#18181B] tracking-wide">
            My Orders
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOrderNow}
            className="pop-btn w-full sm:w-auto justify-center inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 text-sm sm:text-base font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer"
          >
            New Booking
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {ratingSuccessNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 px-4 py-2.5 rounded-xl bg-[#DCFCE7] border border-[#059669]/30 text-sm font-semibold text-[#059669] flex sm:inline-flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{ratingSuccessNotice}</span>
        </div>
      )}

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-7">
        <div
          role="tablist"
          aria-label="My Orders view selector"
          className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex gap-1.5 bg-white p-1.5 rounded-xl border border-[#DCE4DF]"
        >
          {(
            [
              ['all', 'Full Overview'],
              ['orders', 'Orders & Rewards'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={viewMode === id}
              onClick={() => setViewMode(id)}
              className={`px-3 sm:px-4 py-2 min-h-[42px] text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors text-center truncate cursor-pointer ${
                viewMode === id
                  ? 'bg-[#047857] text-white'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Last 30 Days Spending Habits & Order Frequency Dashboard (Recharts) */}
      {viewMode !== 'orders' && (
        <MyOrdersDashboard orders={savedOrders} onOrderNow={onOrderNow} />
      )}

      {/* Campus Loyalty & Badges Section */}
      {true && (
        <>
          <section
            aria-labelledby="loyalty-heading"
            className="pop-card p-4 sm:p-6 mb-6 sm:mb-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DCE4DF]">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C] mb-1">
                  Campus Loyalty Rewards
                </p>
                <h2
                  id="loyalty-heading"
                  className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#18181B] break-words"
                >
                  {loyalty.currentTier
                    ? `Current Rank: ${loyalty.currentTier.name}`
                    : 'Start Earning Campus Badges'}
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  {loyalty.nextTier
                    ? `Place ${loyalty.ordersToNextTier} more ${
                        loyalty.ordersToNextTier === 1 ? 'order' : 'orders'
                      } to unlock ${loyalty.nextTier.name}.`
                    : 'You have unlocked every Diamond Cupid Kitchen loyalty badge on this device!'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-6 w-full sm:w-auto sm:text-right shrink-0">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-0.5">Loyalty Points</p>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-[#EA580C] tabular-nums">
                    {loyalty.totalPoints} <span className="text-sm font-sans font-bold">pts</span>
                  </p>
                  {loyalty.referralBonusPoints > 0 && (
                    <p className="text-xs text-[#047857] font-semibold">
                      Includes +{loyalty.referralBonusPoints} referral pts
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-0.5">Total Orders</p>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-[#18181B] tabular-nums">
                    {loyalty.eligibleOrderCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 mb-5">
              <div
                className="w-full h-3 bg-[#E5EBE7] rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={loyalty.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Loyalty badge progress"
              >
                <div
                  className="h-full bg-[#047857] transition-all duration-300"
                  style={{ width: `${loyalty.progressPercent}%` }}
                />
              </div>
            </div>

            {/* Badge Tiers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
              {LOYALTY_TIERS.map((tier) => {
                const unlocked = loyalty.eligibleOrderCount >= tier.minOrders;
                const isCurrent = loyalty.currentTier?.id === tier.id;
                return (
                  <div
                    key={tier.id}
                    className={`rounded-xl border p-4 transition-colors min-w-0 ${
                      unlocked
                        ? 'bg-[#ECFDF5] border-[#047857]'
                        : 'bg-[#F4F7F5] border-[#DCE4DF] opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            unlocked
                              ? 'bg-[#047857]'
                              : 'bg-white border border-[#DCE4DF]'
                          }`}
                        >
                          <TierIcon tierId={tier.id} unlocked={unlocked} />
                        </span>
                        <span className="font-display text-base font-bold uppercase text-[#18181B] break-words">
                          {tier.name}
                        </span>
                      </div>

                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {isCurrent ? 'Active' : 'Earned'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B7280] shrink-0">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          {tier.minOrders}+ orders
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-[#52525B] leading-relaxed">
                      {tier.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Refer a Friend Section */}
          <section
            aria-labelledby="refer-friend-heading"
            className="pop-card p-4 sm:p-6 mb-6 sm:mb-8 bg-white"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-8 h-8 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                    Refer a Friend · +{REFERRAL_BONUS_POINTS} Bonus Points
                  </p>
                </div>
                <h2
                  id="refer-friend-heading"
                  className="font-display text-xl sm:text-2xl font-bold uppercase text-[#18181B]"
                >
                  Invite Your Squad &amp; Stack Bonus Points
                </h2>
                <p className="text-sm text-[#52525B] mt-1 max-w-2xl leading-relaxed">
                  Share your link below. Whenever a new student uses your link and completes their first booking, you earn +{REFERRAL_BONUS_POINTS} bonus loyalty points!
                </p>

                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl font-mono text-xs sm:text-sm text-[#18181B] truncate">
                    {referralLink}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleCopyReferralLink}
                      className="pop-btn w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-display font-bold uppercase tracking-wide text-white bg-[#047857] hover:bg-[#065F46] rounded-xl cursor-pointer"
                    >
                      {copiedReferral ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" aria-hidden="true" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 sm:gap-3 lg:w-56 shrink-0 pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-[#DCE4DF]">
                <div className="bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl p-3 min-w-0">
                  <p className="text-xs text-[#6B7280]">Your Code</p>
                  <p className="font-mono text-base font-bold text-[#18181B] mt-0.5 truncate">
                    {myReferralCode}
                  </p>
                </div>
                <div className="bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl p-3 min-w-0">
                  <p className="text-xs text-[#6B7280]">Friends Completed</p>
                  <p className="font-mono text-base font-bold text-[#18181B] tabular-nums mt-0.5">
                    {completedReferralsCount}
                  </p>
                </div>
                <div className="bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl p-3 min-w-0">
                  <p className="text-xs text-[#6B7280]">Bonus Points</p>
                  <p className="font-mono text-base font-bold text-[#EA580C] tabular-nums mt-0.5">
                    +{referralBonusPoints} pts
                  </p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Order Analytics Dashboards (Recharts) */}
      {viewMode !== 'orders' && savedOrders.length > 0 && (
        <div className="grid grid-cols-1 gap-6 mb-8">
          <section
            aria-labelledby="weekly-history-heading"
            className="pop-card p-4 sm:p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#DCE4DF]">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="weekly-history-heading"
                    className="font-display text-lg sm:text-xl font-bold uppercase text-[#18181B]"
                  >
                    Weekly Order Breakdown
                  </h2>
                  <p className="text-sm text-[#52525B]">
                    Bookings placed per week over the past 6 weeks.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-4 w-full sm:w-auto text-left sm:text-right">
                <div className="min-w-0">
                  <p className="text-xs text-[#6B7280]">This Week</p>
                  <p className="font-mono text-sm sm:text-base font-bold text-[#18181B] tabular-nums">
                    {historyMetrics.thisWeekOrders}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6B7280]">Active</p>
                  <p className="font-mono text-sm sm:text-base font-bold text-[#EA580C] tabular-nums">
                    {historyMetrics.activeCount}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#6B7280]">Spent</p>
                  <p className="font-mono text-sm sm:text-base font-bold text-[#047857] tabular-nums truncate">
                    {formatNaira(historyMetrics.totalSpent)}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-48 sm:h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" debounce={50}>
                <BarChart
                  data={weeklyData}
                  margin={WEEKLY_CHART_MARGIN}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#DCE4DF"
                  />
                  <XAxis
                    dataKey="weekLabel"
                    interval="preserveStartEnd"
                    minTickGap={8}
                    tick={{ fill: '#52525B', fontSize: 10 }}
                    axisLine={{ stroke: '#DCE4DF' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#52525B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F7F5' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as WeeklyBucket;
                      return (
                        <div className="bg-white border border-[#DCE4DF] rounded-xl px-3.5 py-2.5 shadow-md text-xs">
                          <p className="font-display font-bold uppercase text-[#18181B] mb-1">
                            {item.weekLabel}
                          </p>
                          <p className="text-[#52525B]">
                            Orders Placed:{' '}
                            <strong className="font-mono text-[#047857] tabular-nums">
                              {item.orders}
                            </strong>
                          </p>
                          <p className="text-[#52525B]">
                            Total Spent:{' '}
                            <strong className="font-mono text-[#EA580C] tabular-nums">
                              {formatNaira(item.totalSpentNaira)}
                            </strong>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    fill="#047857"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

        </div>
      )}

      {true && (
        <>
          {syncingAll && (
            <div className="mb-5 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 backdrop-blur-sm border border-white text-xs font-medium text-[#52525B] shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#047857]" aria-hidden="true" />
              Syncing latest order statuses...
            </div>
          )}

          {savedOrders.length === 0 ? (
            <div className="pop-card p-6 sm:p-10 text-center">
              <h2 className="font-display text-xl font-bold uppercase text-[#18181B] mb-2">
                No saved orders on this device yet
              </h2>
              <p className="text-sm text-[#52525B] max-w-md mx-auto mb-6">
                Whenever you submit a booking, your order summary, loyalty badge progress, and live tracker status show up right here.
              </p>
              <button
                type="button"
                onClick={onOrderNow}
                className="pop-btn w-full sm:w-auto min-h-[44px] justify-center inline-flex items-center gap-2 px-6 py-3 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer"
              >
                Order Now
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {savedOrders.map((order) => {
                const placedDate = new Date(order.createdAtIso).toLocaleString(
                  'en-NG',
                  {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }
                );
                const isSyncing = syncingCode === order.orderCode;
                const isPendingOrder =
                  order.status === 'pending_transfer' ||
                  order.status === 'confirmed' ||
                  order.status === 'cooking';
                const reminder = remindersMap[order.orderCode];
                const schedule = isPendingOrder
                  ? computePickupReminderSchedule(order.pickupWindow, order.createdAtIso)
                  : null;
                const windowPassed =
                  Boolean(schedule) && Date.now() >= (schedule?.scheduledPickupMs ?? 0);
                const reminderTimeLabel = reminder
                  ? new Date(reminder.notifyAtIso).toLocaleTimeString('en-NG', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })
                  : schedule
                  ? new Date(schedule.notifyAtMs).toLocaleTimeString('en-NG', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })
                  : '';

                const existingRating = ratingsByCode[order.orderCode];
                const draft = getDraftForOrder(order.orderCode);
                const activeStars = draft.hoverStars || draft.stars;
                const ratingLabels = RATING_LABELS;

                return (
                  <article
                    key={order.orderCode}
                    className="pop-card p-4 sm:p-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#DCE4DF] mb-4">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm text-[#52525B] mb-1 break-words">
                          <span className="font-mono font-bold text-[#047857]">
                            {order.orderCode}
                          </span>{' '}
                          · {placedDate}
                        </p>
                        <h2 className="font-display text-lg sm:text-xl font-bold uppercase text-[#18181B]">
                          {STATUS_TEXT[order.status]}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#52525B] mt-0.5 break-words">
                          {order.fulfillmentType === 'pickup'
                            ? 'Carryout (Indomie Stand Pickup)'
                            : 'UI Hall Delivery'}{' '}
                          · {order.campusSpot} · {order.pickupWindow}
                        </p>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <p className="font-mono text-xl sm:text-2xl font-bold text-[#EA580C] tabular-nums">
                          {formatNaira(order.totalAmountNaira)}
                        </p>
                      </div>
                    </div>

                    <OrderStepProgressBar
                      status={order.status}
                      fulfillmentType={order.fulfillmentType}
                    />

                    <ul className="pb-4 space-y-1.5 text-sm sm:text-base text-[#18181B] break-words">
                      {order.itemsSummary.map((line, idx) => (
                        <li key={idx}>• {line}</li>
                      ))}
                    </ul>

                    {order.status === 'completed' && (
                      <div className="mb-4 p-3.5 sm:p-4 rounded-xl bg-[#F4F7F5] border border-[#DCE4DF]">
                        {existingRating ? (
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-1" aria-label={`Rated ${existingRating.rating} out of 5 stars`}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-4 h-4 ${
                                      star <= existingRating.rating
                                        ? 'text-[#F59E0B] fill-[#F59E0B]'
                                        : 'text-[#D1D5DB]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                ))}
                                <span className="ml-1.5 font-mono text-sm font-bold text-[#18181B]">
                                  {existingRating.rating}/5
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#059669]">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Rated · Sent to {standConfigNameFallback()}
                              </span>
                            </div>
                            {existingRating.comment && (
                              <p className="text-sm text-[#52525B] leading-relaxed italic">
                                &ldquo;{existingRating.comment}&rdquo;
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <div>
                                <p className="font-display text-base font-bold uppercase text-[#18181B]">
                                  Rate Your Bowl
                                </p>
                                <p className="text-sm text-[#52525B]">
                                  Let the stand know how tasty your bowl was!
                                </p>
                              </div>
                              {activeStars > 0 && (
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-[#EA580C]">
                                    {activeStars}/5 · {ratingLabels[activeStars]}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 mb-3">
                              {[1, 2, 3, 4, 5].map((star) => {
                                const filled = star <= activeStars;
                                return (
                                    <button
                                      key={star}
                                      type="button"
                                      onMouseEnter={() =>
                                        updateRatingDraft(order.orderCode, { hoverStars: star })
                                      }
                                      onMouseLeave={() =>
                                        updateRatingDraft(order.orderCode, { hoverStars: 0 })
                                      }
                                      onClick={() =>
                                        updateRatingDraft(order.orderCode, {
                                          stars: star,
                                          error: '',
                                        })
                                      }
                                      aria-label={`Rate ${star} out of 5 stars`}
                                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md hover:scale-110 transition-transform cursor-pointer"
                                    >
                                      <Star
                                        className={`w-6 h-6 transition-colors ${
                                          filled
                                            ? 'text-[#F59E0B] fill-[#F59E0B]'
                                            : 'text-[#D1D5DB] hover:text-amber-400'
                                        }`}
                                        aria-hidden="true"
                                      />
                                    </button>
                                  );
                                })}
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                maxLength={240}
                                value={draft.comment}
                                onChange={(e) =>
                                  updateRatingDraft(order.orderCode, {
                                    comment: e.target.value,
                                  })
                                }
                                placeholder="Optional short note (e.g. chicken & plantain was fire!)"
                                aria-label={`Comment for order ${order.orderCode}`}
                                className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm bg-white border border-[#DCE4DF] rounded-xl focus:outline-none focus:border-[#047857]"
                              />
                              <button
                                type="button"
                                disabled={draft.submitting}
                                onClick={() => void handleSubmitBowlRating(order)}
                                className="pop-btn w-full sm:w-auto min-h-[44px] px-4 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] disabled:opacity-50 rounded-xl shrink-0 cursor-pointer"
                              >
                                {draft.submitting ? 'Sending...' : 'Submit Rating'}
                              </button>
                            </div>

                            {draft.error && (
                              <p className="text-sm text-[#EA580C] mt-2 font-semibold">
                                {draft.error}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-4 border-t border-[#DCE4DF] grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onTrackOrderCode(order.orderCode)}
                        className="pop-btn w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center px-4 py-2.5 text-sm font-display font-bold uppercase tracking-wide text-white bg-[#047857] hover:bg-[#065F46] rounded-xl cursor-pointer"
                      >
                        Open Live Tracker
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void shareOrderSummary({
                            orderCode: order.orderCode,
                            statusLabel: STATUS_TEXT[order.status],
                            fulfillmentType: order.fulfillmentType,
                            campusSpot: order.campusSpot,
                            pickupWindow: order.pickupWindow,
                            totalAmountNaira: order.totalAmountNaira,
                            itemsSummary: order.itemsSummary,
                          }).then((res) => {
                            if (res.message) {
                              setShareOrderNotices((prev) => ({
                                ...prev,
                                [order.orderCode]: res.message,
                              }));
                              window.setTimeout(() => {
                                setShareOrderNotices((prev) => {
                                  const next = { ...prev };
                                  delete next[order.orderCode];
                                  return next;
                                });
                              }, 2800);
                            }
                          });
                        }}
                        className="w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-display font-bold uppercase tracking-wide text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl transition-colors cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Share this Order
                      </button>
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={() => handleRefreshOne(order.orderCode)}
                        className="w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#52525B] hover:text-[#18181B] bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        {isSyncing ? 'Checking...' : 'Refresh Status'}
                      </button>

                      {isPendingOrder && (
                        windowPassed ? (
                          <span className="w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#6B7280] bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-center">
                            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Pickup window passed
                          </span>
                        ) : reminder?.triggeredAtIso ? (
                          <span className="w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-bold text-[#059669] bg-[#DCFCE7] border border-[#059669]/30 rounded-xl text-center">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            5-min reminder triggered
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleToggleRemindMe(order)}
                            className={`w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold rounded-xl border transition-colors text-center cursor-pointer ${
                              reminder?.enabled
                                ? 'bg-[#ECFDF5] text-[#047857] border-[#047857] hover:bg-[#D1FAE5]'
                                : 'bg-[#F4F7F5] text-[#18181B] border-[#DCE4DF] hover:border-[#047857]'
                            }`}
                          >
                            {reminder?.enabled ? (
                              <>
                                <BellRing className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                                Reminder Set ({reminderTimeLabel}) · Cancel
                              </>
                            ) : (
                              <>
                                <Bell className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                                Remind Me (5m before)
                              </>
                            )}
                          </button>
                        )
                      )}
                    </div>

                    {shareOrderNotices[order.orderCode] && (
                      <p className="mt-2.5 text-xs font-bold text-[#059669]">
                        {shareOrderNotices[order.orderCode]}
                      </p>
                    )}

                    {refreshNotices[order.orderCode] && (
                      <p className="mt-2.5 text-xs font-semibold text-[#047857]">
                        {refreshNotices[order.orderCode]}
                      </p>
                    )}

                    {isPendingOrder && (reminder?.enabled || reminderNotices[order.orderCode]) && !windowPassed && (
                      <p className="mt-2.5 text-xs text-[#52525B]">
                        {reminderNotices[order.orderCode] ||
                          `Notification scheduled for ${reminderTimeLabel} (5 mins before ${order.pickupWindow}) if order is still pending.`}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Auto-Triggered 'Rate Your Bowl' Modal for Completed Orders */}
      {(() => {
        const modalOrder = ratingModalOrderCode
          ? savedOrders.find(
              (o) =>
                o.orderCode === ratingModalOrderCode &&
                o.status === 'completed' &&
                !ratingsByCode[o.orderCode]
            )
          : null;
        if (!modalOrder) return null;
        const modalDraft = getDraftForOrder(modalOrder.orderCode);
        const modalStars = modalDraft.hoverStars || modalDraft.stars;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#064E3B]/65 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                handleDismissRatingModal(modalOrder.orderCode);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="rate-bowl-modal-title"
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border-2 border-[#047857] shadow-2xl"
            >
              <div className="bg-[#047857] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#FDE68A] truncate">
                    Order Completed · {modalOrder.orderCode}
                  </p>
                  <h2
                    id="rate-bowl-modal-title"
                    className="font-display text-xl font-bold uppercase tracking-wide"
                  >
                    Rate Your Bowl
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleDismissRatingModal(modalOrder.orderCode)}
                  aria-label="Close rating modal"
                  className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F4F7F5] border border-[#DCE4DF]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                    Your Bowl Summary · {formatNaira(modalOrder.totalAmountNaira)}
                  </p>
                  <p className="text-sm font-semibold text-[#18181B] leading-snug break-words">
                    {modalOrder.itemsSummary.join(' · ')}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
                      Tap to Rate (1–5 Stars)
                    </span>
                    {modalStars > 0 && (
                      <span className="text-xs font-bold text-[#EA580C]">
                        {modalStars}/5 · {RATING_LABELS[modalStars]}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between sm:justify-start gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= modalStars;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() =>
                            updateRatingDraft(modalOrder.orderCode, { hoverStars: star })
                          }
                          onMouseLeave={() =>
                            updateRatingDraft(modalOrder.orderCode, { hoverStars: 0 })
                          }
                          onClick={() =>
                            updateRatingDraft(modalOrder.orderCode, {
                              stars: star,
                              error: '',
                            })
                          }
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] hover:border-[#F59E0B] hover:scale-105 transition-transform cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              filled
                                ? 'text-[#F59E0B] fill-[#F59E0B]'
                                : 'text-[#D1D5DB]'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="modal-bowl-comment"
                      className="text-xs font-bold uppercase tracking-wider text-[#18181B]"
                    >
                      Comment for {standConfigNameFallback()} (Optional)
                    </label>
                    <span className="font-mono text-[11px] text-[#6B7280]">
                      {modalDraft.comment.length}/240
                    </span>
                  </div>
                  <textarea
                    id="modal-bowl-comment"
                    rows={3}
                    maxLength={240}
                    value={modalDraft.comment}
                    onChange={(e) =>
                      updateRatingDraft(modalOrder.orderCode, {
                        comment: e.target.value,
                      })
                    }
                    placeholder="How was the spice, plantain, chicken, or delivery speed?"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                  />
                </div>

                {modalDraft.error && (
                  <p className="text-sm font-semibold text-[#EA580C]">
                    {modalDraft.error}
                  </p>
                )}

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => handleDismissRatingModal(modalOrder.orderCode)}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#52525B] hover:text-[#18181B] bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl cursor-pointer"
                  >
                    Maybe Later
                  </button>
                  <button
                    type="button"
                    disabled={modalDraft.submitting}
                    onClick={() => void handleSubmitBowlRating(modalOrder)}
                    className="pop-btn min-h-[44px] px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] disabled:opacity-50 rounded-xl cursor-pointer"
                  >
                    {modalDraft.submitting ? 'Submitting...' : 'Submit Rating'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}

function standConfigNameFallback() {
  return 'Diamond Cupid Kitchen';
}
