import { useCallback, useState } from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import {
  BANK_ACCOUNTS,
  STAND_CONTACT_PHONE,
  formatNaira,
} from '../data/menuData';
import { AppRoute, LocalOrderSummary, StandConfig } from '../types/stand';
import { getSavedOrders } from '../utils/localOrders';
import { LiveOrderLookup } from './LiveOrderLookup';
import { StandFooter } from './StandFooter';

interface TrackerPageProps {
  standConfig: StandConfig;
  onOrderNow: (initialFulfillment?: 'pickup' | 'delivery') => void;
  onTrackOrderCode: (orderCode: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function TrackerPage({
  standConfig,
  onOrderNow,
  onTrackOrderCode,
  onNavigate,
}: TrackerPageProps) {
  const [recentOrders, setRecentOrders] = useState<LocalOrderSummary[]>(() =>
    getSavedOrders().slice(0, 5)
  );

  const handleOrderSynced = useCallback(() => {
    setRecentOrders(getSavedOrders().slice(0, 5));
  }, []);

  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1">
        {/* Clean Page Header */}
        <section className="bg-[#FFFDF8]/78 backdrop-blur-md text-[#18181B] border-b-4 border-[#EA580C]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1.5">
                Real-Time 5-Stage Kitchen Progress
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-none text-[#18181B]">
                Live Order Tracker &amp; Bank Accounts
              </h1>
              <p className="text-sm sm:text-base text-[#3F3F46] font-medium mt-2 max-w-2xl">
                Track any booking code live from Order Placed to Ready, or copy our verified transfer details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOrderNow()}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Start New Order
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section
          id="campus"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Live Order Lookup + Recent Orders */}
            <div className="lg:col-span-7 pop-card p-6 sm:p-8 bg-white space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1.5 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  Live Kitchen Tracker
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#18181B] mb-2">
                  Track Your Bowl Live
                </h2>
                <p className="text-base text-[#52525B] leading-relaxed mb-5">
                  Enter your booking code (like IND-408219) to watch all 5 live stages from Order Placed to Ready.
                </p>

                <LiveOrderLookup
                  onOrderSynced={handleOrderSynced}
                  onOpenFullReceipt={onTrackOrderCode}
                />
              </div>

              {recentOrders.length > 0 && (
                <div className="pt-5 border-t border-[#DCE4DF]">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-bold text-[#18181B]">
                      My Recent Orders
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('my-orders')}
                      className="text-sm font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {recentOrders.map((order) => (
                      <button
                        key={order.orderCode}
                        type="button"
                        onClick={() => onTrackOrderCode(order.orderCode)}
                        className="w-full px-3.5 py-2.5 text-left bg-[#FAFCFA] hover:bg-[#ECFDF5] border border-[#DCE4DF] rounded-xl flex items-center justify-between text-sm transition-colors cursor-pointer"
                      >
                        <span className="font-mono font-bold text-[#18181B]">
                          {order.orderCode}
                        </span>
                        <span className="text-[#52525B] font-medium capitalize">
                          {order.status.replace('_', ' ')} ·{' '}
                          {formatNaira(order.totalAmountNaira)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Verified Bank Transfer Accounts */}
            <div className="lg:col-span-5 pop-card p-6 sm:p-8 bg-white space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1">
                  Transfer Details
                </p>
                <h2 className="font-display text-2xl font-bold uppercase text-[#18181B]">
                  Verified Bank Accounts
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  Need transfer help? Call or WhatsApp{' '}
                  <span className="font-mono font-bold text-[#18181B]">
                    {STAND_CONTACT_PHONE}
                  </span>
                </p>
              </div>

              <div className="space-y-3">
                {BANK_ACCOUNTS.map((acct) => (
                  <div
                    key={acct.id}
                    className="px-4 py-3.5 rounded-xl bg-[#FAFCFA] border border-[#DCE4DF] text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#18181B]">
                        {acct.bankName}
                      </span>
                      <span className="font-mono font-bold text-[#047857] tabular-nums">
                        {acct.accountNumber}
                      </span>
                    </div>
                    <p className="text-xs text-[#52525B] break-words mt-0.5">
                      {acct.accountName}
                    </p>
                  </div>
                ))}
              </div>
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
