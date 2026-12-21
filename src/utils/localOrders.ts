import { LocalOrderSummary, OrderStatusValue } from '../types/stand';
import { syncLoyaltyPointBalance } from './loyalty';

const STORAGE_KEY = 'ui_indomie_my_orders_v1';
export const LOCAL_ORDERS_UPDATED_EVENT = 'ui-orders-updated';

function emitOrdersUpdated() {
  try {
    window.dispatchEvent(new CustomEvent(LOCAL_ORDERS_UPDATED_EVENT));
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function getSavedOrders(): LocalOrderSummary[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalOrderSummary =>
        Boolean(item && typeof item.orderCode === 'string' && Array.isArray(item.itemsSummary))
    );
  } catch {
    return [];
  }
}

export function saveOrderToHistory(summary: LocalOrderSummary): LocalOrderSummary[] {
  const existing = getSavedOrders().filter((o) => o.orderCode !== summary.orderCode);
  const next = [summary, ...existing].slice(0, 30);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    syncLoyaltyPointBalance(next);
    emitOrdersUpdated();
  } catch {
    // Ignore localStorage quota/privacy errors
  }
  return next;
}

export function updateSavedOrderStatus(
  orderCode: string,
  status: OrderStatusValue
): LocalOrderSummary[] {
  const current = getSavedOrders();
  let changed = false;
  const next = current.map((order) => {
    if (order.orderCode === orderCode && order.status !== status) {
      changed = true;
      return { ...order, status, updatedAtIso: new Date().toISOString() };
    }
    return order;
  });
  if (!changed) return current;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    syncLoyaltyPointBalance(next);
    emitOrdersUpdated();
  } catch {
    // Ignore localStorage errors
  }
  return next;
}

export function clearSavedOrders(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    syncLoyaltyPointBalance([]);
    emitOrdersUpdated();
  } catch {
    // Ignore localStorage errors
  }
}

