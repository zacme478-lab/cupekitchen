import { LocalOrderSummary, LoyaltyTier } from '../types/stand';

export const LOYALTY_POINTS_STORAGE_KEY = 'ui_indomie_loyalty_points_v1';
export const LOYALTY_POINTS_UPDATED_EVENT = 'ui-loyalty-points-updated';
const ORDERS_STORAGE_KEY = 'ui_indomie_my_orders_v1';

export const LOYALTY_TIERS: LoyaltyTier[] = [
  {
    id: 'rookie',
    name: 'Indomie Rookie',
    minOrders: 1,
    description: 'Placed your first Indomie Stand booking on campus.',
  },
  {
    id: 'pro',
    name: 'Indomie Pro',
    minOrders: 3,
    description: 'Regular customer with 3+ bowls booked on this device.',
  },
  {
    id: 'legend',
    name: 'Campus Legend',
    minOrders: 6,
    description: 'Top UI Indomie Stand regular with 6+ completed or active orders.',
  },
];

export const ORDER_LOYALTY_POINTS = 25;

export interface StoredLoyaltyState {
  totalPoints: number;
  orderPoints: number;
  referralBonusPoints: number;
  eligibleOrderCount: number;
  updatedAtIso: string;
}

export interface LoyaltyProgress {
  eligibleOrderCount: number;
  orderPoints: number;
  referralBonusPoints: number;
  totalPoints: number;
  currentTier: LoyaltyTier | null;
  nextTier: LoyaltyTier | null;
  ordersToNextTier: number;
  progressPercent: number;
  unlockedTiers: LoyaltyTier[];
}

function emitLoyaltyPointsUpdated() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(LOYALTY_POINTS_UPDATED_EVENT));
  } catch {
    // Ignore environments without CustomEvent
  }
}

function readRawOrdersForFallback(): LocalOrderSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalOrderSummary[]) : [];
  } catch {
    return [];
  }
}

export function readStoredLoyaltyState(): StoredLoyaltyState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOYALTY_POINTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLoyaltyState> | number;
    if (typeof parsed === 'number' && Number.isFinite(parsed)) {
      return {
        totalPoints: Math.max(0, Math.round(parsed)),
        orderPoints: Math.max(0, Math.round(parsed)),
        referralBonusPoints: 0,
        eligibleOrderCount: 0,
        updatedAtIso: new Date().toISOString(),
      };
    }
    if (parsed && typeof parsed === 'object' && typeof parsed.totalPoints === 'number') {
      return {
        totalPoints: Math.max(0, Math.round(parsed.totalPoints)),
        orderPoints: Math.max(0, Math.round(parsed.orderPoints ?? parsed.totalPoints)),
        referralBonusPoints: Math.max(0, Math.round(parsed.referralBonusPoints ?? 0)),
        eligibleOrderCount: Math.max(0, Math.round(parsed.eligibleOrderCount ?? 0)),
        updatedAtIso:
          typeof parsed.updatedAtIso === 'string'
            ? parsed.updatedAtIso
            : new Date().toISOString(),
      };
    }
  } catch {
    // Ignore malformed localStorage state
  }
  return null;
}

export function syncLoyaltyPointBalance(
  orders?: LocalOrderSummary[],
  referralBonusPoints?: number
): number {
  const sourceOrders = orders ?? readRawOrdersForFallback();
  const eligibleOrderCount = sourceOrders.filter((o) => o.status !== 'cancelled').length;
  const orderPoints = eligibleOrderCount * ORDER_LOYALTY_POINTS;
  const prevState = readStoredLoyaltyState();
  const safeBonus =
    typeof referralBonusPoints === 'number'
      ? Math.max(0, Math.round(referralBonusPoints))
      : prevState?.referralBonusPoints ?? 0;
  const totalPoints = orderPoints + safeBonus;

  if (
    prevState &&
    prevState.totalPoints === totalPoints &&
    prevState.orderPoints === orderPoints &&
    prevState.referralBonusPoints === safeBonus &&
    prevState.eligibleOrderCount === eligibleOrderCount
  ) {
    return totalPoints;
  }

  const nextState: StoredLoyaltyState = {
    totalPoints,
    orderPoints,
    referralBonusPoints: safeBonus,
    eligibleOrderCount,
    updatedAtIso: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        LOYALTY_POINTS_STORAGE_KEY,
        JSON.stringify(nextState)
      );
      emitLoyaltyPointsUpdated();
    } catch {
      // Ignore localStorage quota/privacy errors
    }
  }

  return totalPoints;
}

export function getStoredLoyaltyBalance(): number {
  const stored = readStoredLoyaltyState();
  if (stored) return stored.totalPoints;
  const orders = readRawOrdersForFallback();
  if (orders.length > 0) {
    return syncLoyaltyPointBalance(orders, 0);
  }
  return 0;
}

export function computeLoyaltyProgress(
  orders: LocalOrderSummary[],
  referralBonusPoints = 0
): LoyaltyProgress {
  const eligibleOrderCount = orders.filter((o) => o.status !== 'cancelled').length;
  const orderPoints = eligibleOrderCount * ORDER_LOYALTY_POINTS;
  const safeBonus = Math.max(0, Math.round(referralBonusPoints));
  const totalPoints = orderPoints + safeBonus;

  const unlockedTiers = LOYALTY_TIERS.filter(
    (tier) => eligibleOrderCount >= tier.minOrders
  );
  const currentTier =
    unlockedTiers.length > 0 ? unlockedTiers[unlockedTiers.length - 1] : null;
  const nextTier =
    LOYALTY_TIERS.find((tier) => eligibleOrderCount < tier.minOrders) || null;

  if (!nextTier) {
    return {
      eligibleOrderCount,
      orderPoints,
      referralBonusPoints: safeBonus,
      totalPoints,
      currentTier,
      nextTier: null,
      ordersToNextTier: 0,
      progressPercent: 100,
      unlockedTiers,
    };
  }

  const prevThreshold = currentTier ? currentTier.minOrders : 0;
  const span = Math.max(1, nextTier.minOrders - prevThreshold);
  const progressPercent = Math.min(
    100,
    Math.round(((eligibleOrderCount - prevThreshold) / span) * 100)
  );

  return {
    eligibleOrderCount,
    orderPoints,
    referralBonusPoints: safeBonus,
    totalPoints,
    currentTier,
    nextTier,
    ordersToNextTier: Math.max(0, nextTier.minOrders - eligibleOrderCount),
    progressPercent,
    unlockedTiers,
  };
}
