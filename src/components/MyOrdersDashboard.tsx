import { useMemo } from 'react';
import {
  ArrowRight,
  Flame,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatNaira } from '../data/menuData';
import { LocalOrderSummary } from '../types/stand';

interface MyOrdersDashboardProps {
  orders: LocalOrderSummary[];
  onOrderNow: () => void;
}

function buildLast30DaysAnalytics(orders: LocalOrderSummary[]) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start30d = new Date(todayStart);
  start30d.setDate(start30d.getDate() - 29);

  const prevStart30d = new Date(start30d);
  prevStart30d.setDate(prevStart30d.getDate() - 30);

  const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekdayBuckets = weekdayLabels.map((day) => ({
    day,
    orders: 0,
    spendNaira: 0,
  }));

  const activeDayKeys = new Set<string>();
  let totalSpent30d = 0;
  let orderCount30d = 0;
  let prevTotalSpent30d = 0;

  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');

  nonCancelled.forEach((order) => {
    const parsed = new Date(order.createdAtIso);
    if (Number.isNaN(parsed.getTime())) return;
    const orderDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    const amount = order.totalAmountNaira || 0;

    if (orderDay >= start30d && orderDay <= todayStart) {
      orderCount30d += 1;
      totalSpent30d += amount;
      activeDayKeys.add(
        `${orderDay.getFullYear()}-${String(orderDay.getMonth() + 1).padStart(2, '0')}-${String(orderDay.getDate()).padStart(2, '0')}`
      );

      const jsDay = orderDay.getDay();
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      weekdayBuckets[monIdx].orders += 1;
      weekdayBuckets[monIdx].spendNaira += amount;
    } else if (orderDay >= prevStart30d && orderDay < start30d) {
      prevTotalSpent30d += amount;
    }
  });

  const favoriteWeekday = weekdayBuckets.reduce(
    (best, curr) =>
      curr.orders > best.orders ||
      (curr.orders === best.orders && curr.spendNaira > best.spendNaira)
        ? curr
        : best,
    weekdayBuckets[0]
  );

  const avgOrderValue30d =
    orderCount30d > 0 ? Math.round(totalSpent30d / orderCount30d) : 0;
  const ordersPerWeek30d = Number(((orderCount30d / 30) * 7).toFixed(1));
  const spendDeltaPct =
    prevTotalSpent30d > 0
      ? Math.round(((totalSpent30d - prevTotalSpent30d) / prevTotalSpent30d) * 100)
      : null;

  return {
    kpis: {
      totalSpent30d,
      orderCount30d,
      activeDays30d: activeDayKeys.size,
      avgOrderValue30d,
      ordersPerWeek30d,
      favoriteWeekday,
      spendDeltaPct,
    },
  };
}

export function MyOrdersDashboard({
  orders,
  onOrderNow,
}: MyOrdersDashboardProps) {
  const { kpis } = useMemo(() => buildLast30DaysAnalytics(orders), [orders]);
  const hasMonthOrders = kpis.orderCount30d > 0;

  return (
    <section
      aria-label="Last 30 days summary"
      className="space-y-6 mb-6 sm:mb-8"
    >
      {/* Top 30-Day Dashboard Hero & KPI Cards */}
      <div className="pop-card p-4 sm:p-6 bg-white">
        {!hasMonthOrders && (
          <div className="flex justify-end pb-4 mb-4 sm:pb-5 sm:mb-5 border-b border-[#DCE4DF]">
            <button
              type="button"
              onClick={onOrderNow}
              className="pop-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Place an Order
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 4 Summary KPI Tiles */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="p-3 sm:p-4 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#6B7280] truncate">30-Day Spend</span>
              <Wallet className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold text-[#EA580C] tabular-nums truncate">
              {formatNaira(kpis.totalSpent30d)}
            </p>
            <p className="text-[11px] sm:text-xs text-[#52525B] mt-1 leading-snug">
              {kpis.spendDeltaPct !== null
                ? `${kpis.spendDeltaPct >= 0 ? '+' : ''}${kpis.spendDeltaPct}% vs prior 30d`
                : 'Last 30 calendar days'}
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#6B7280] truncate">Orders (30d)</span>
              <ShoppingBag className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold text-[#18181B] tabular-nums">
              {kpis.orderCount30d}
            </p>
            <p className="text-[11px] sm:text-xs text-[#047857] font-semibold mt-1 tabular-nums leading-snug">
              {kpis.ordersPerWeek30d} orders / week avg
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#6B7280] truncate">Avg Order Size</span>
              <TrendingUp className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold text-[#18181B] tabular-nums truncate">
              {formatNaira(kpis.avgOrderValue30d)}
            </p>
            <p className="text-[11px] sm:text-xs text-[#52525B] mt-1 tabular-nums leading-snug">
              Across {kpis.activeDays30d} active {kpis.activeDays30d === 1 ? 'day' : 'days'}
            </p>
          </div>

          <div className="p-3 sm:p-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#047857] truncate">Top Habit Day</span>
              <Flame className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
            </div>
            <p className="font-display text-lg sm:text-2xl font-bold uppercase text-[#18181B]">
              {hasMonthOrders ? kpis.favoriteWeekday.day : '—'}
            </p>
            <p className="text-[11px] sm:text-xs text-[#52525B] mt-1 tabular-nums leading-snug">
              {hasMonthOrders
                ? `${kpis.favoriteWeekday.orders} ${
                    kpis.favoriteWeekday.orders === 1 ? 'order' : 'orders'
                  } · ${formatNaira(kpis.favoriteWeekday.spendNaira)}`
                : 'No 30-day orders yet'}
            </p>
          </div>
        </div>
      </div>


    </section>
  );
}
