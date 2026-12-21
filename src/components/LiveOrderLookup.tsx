import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, Search, Share2, X } from 'lucide-react';
import { apiJson } from '../utils/apiClient';
import { formatNaira } from '../data/menuData';
import { OrderRecord, OrderStatusValue } from '../types/stand';
import { updateSavedOrderStatus } from '../utils/localOrders';
import { shareOrderSummary } from '../utils/shareOrder';

interface LiveOrderLookupProps {
  initialCode?: string;
  compact?: boolean;
  onOrderSynced?: () => void;
  onOpenFullReceipt?: (orderCode: string) => void;
}

const STATUS_DISPLAY: Record<
  OrderStatusValue,
  { label: string; detail: string }
> = {
  pending_transfer: {
    label: 'Order Placed · Pending Check',
    detail: 'Waiting for the kitchen operator to confirm your bank transfer alert.',
  },
  confirmed: {
    label: 'Transfer Confirmed',
    detail: 'Payment verified. Your order is queued for the burner.',
  },
  cooking: {
    label: 'Prep & Fire · On The Stove',
    detail: 'Your Indomie bowl is being stir-fried fresh right now.',
  },
  ready: {
    label: 'Ready for Pickup / Dispatch',
    detail: 'Your hot bowl is packed and ready for collection or hall drop-off.',
  },
  completed: {
    label: 'Completed',
    detail: 'Order delivered or picked up. Enjoy your meal!',
  },
  cancelled: {
    label: 'Cancelled',
    detail: 'This booking was cancelled by the kitchen operator.',
  },
};

const TRACKER_STAGES: {
  key: OrderStatusValue;
  shortLabel: string;
  compactLabel: string;
}[] = [
  { key: 'pending_transfer', shortLabel: '1. Placed', compactLabel: '1. Placed' },
  { key: 'confirmed', shortLabel: '2. Verified', compactLabel: '2. Paid' },
  { key: 'cooking', shortLabel: '3. Cooking', compactLabel: '3. Fire' },
  { key: 'ready', shortLabel: '4. Ready', compactLabel: '4. Ready' },
  { key: 'completed', shortLabel: '5. Collected', compactLabel: '5. Done' },
];

export function LiveOrderLookup({
  initialCode = '',
  compact = false,
  onOrderSynced,
  onOpenFullReceipt,
}: LiveOrderLookupProps) {
  const [inputCode, setInputCode] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);
  const [inputError, setInputError] = useState('');

  const [orderDoc, setOrderDoc] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [shareNotice, setShareNotice] = useState('');

  const onOrderSyncedRef = useRef(onOrderSynced);
  onOrderSyncedRef.current = onOrderSynced;

  useEffect(() => {
    if (!activeCode) {
      setOrderDoc(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    let firstLoad = true;

    const loadOrder = async () => {
      if (firstLoad) {
        setLoading(true);
        setNotFound(false);
      }
      const res = await apiJson<{ order: OrderRecord }>(
        `/api/public/orders/${encodeURIComponent(activeCode)}`
      );
      if (cancelled) return;
      if (firstLoad) {
        setLoading(false);
        firstLoad = false;
      }
      if (res.ok && res.data?.order) {
        setOrderDoc(res.data.order);
        setNotFound(false);
        setInputError('');
        updateSavedOrderStatus(res.data.order.orderCode, res.data.order.status);
        onOrderSyncedRef.current?.();
      } else if (res.status === 404) {
        setOrderDoc(null);
        setNotFound(true);
      } else if (res.error) {
        setInputError(res.error);
      }
    };

    void loadOrder();
    const timer = window.setInterval(() => {
      void loadOrder();
    }, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned || !/^[A-Z0-9_-]{4,24}$/.test(cleaned)) {
      setInputError('Enter a valid booking code such as IND-408219.');
      return;
    }
    setInputError('');
    setActiveCode(cleaned);
  };

  const handleClear = () => {
    setActiveCode('');
    setOrderDoc(null);
    setNotFound(false);
    setInputError('');
  };

  const statusMeta = orderDoc ? STATUS_DISPLAY[orderDoc.status] : null;
  const activeIndex = orderDoc
    ? TRACKER_STAGES.findIndex((s) => s.key === orderDoc.status)
    : -1;

  const handleShareTrackedOrder = async () => {
    if (!orderDoc || !statusMeta) return;
    const result = await shareOrderSummary({
      orderCode: orderDoc.orderCode,
      statusLabel: statusMeta.label,
      fulfillmentType: orderDoc.fulfillmentType,
      campusSpot: orderDoc.campusSpot,
      pickupWindow: orderDoc.pickupWindow,
      totalAmountNaira: orderDoc.totalAmountNaira,
      itemsSummary: orderDoc.itemsSummary || [],
    });
    if (result.message) {
      setShareNotice(result.message);
      window.setTimeout(() => setShareNotice(''), 2800);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor={compact ? 'portal-order-lookup' : 'landing-order-lookup'} className="sr-only">
          Order code
        </label>
        <div className="flex gap-2">
          <input
            id={compact ? 'portal-order-lookup' : 'landing-order-lookup'}
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="e.g. IND-408219"
            className="flex-1 min-w-0 px-4 py-3 text-base font-mono uppercase bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
          />
          <button
            type="submit"
            className="pop-btn px-5 py-3 text-base font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            Track
          </button>
          {activeCode && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear tracked order"
              className="p-3 text-[#52525B] hover:text-[#18181B] bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {inputError && <p className="text-sm font-semibold text-[#EA580C]">{inputError}</p>}
      </form>

      {loading && (
        <div className="p-4 bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl flex items-center gap-2.5 text-sm text-[#52525B]">
          <RefreshCw className="w-4 h-4 animate-spin text-[#047857]" aria-hidden="true" />
          Checking live tracker for <span className="font-mono font-bold text-[#18181B]">{activeCode}</span>...
        </div>
      )}

      {!loading && notFound && activeCode && (
        <div className="p-4 bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-sm text-[#52525B]">
          No order found with code{' '}
          <span className="font-mono font-bold text-[#18181B]">{activeCode}</span>. Check your receipt code and try again.
        </div>
      )}

      {!loading && orderDoc && statusMeta && (
        <div className="p-4 bg-white border border-[#A7F3D0] rounded-2xl shadow-sm space-y-3">
          {orderDoc.status !== 'cancelled' && (
            <div className="grid grid-cols-2 min-[420px]:grid-cols-5 gap-1.5 sm:gap-1">
              {TRACKER_STAGES.map((stage, idx) => {
                const isActive = idx === activeIndex;
                const isDone = idx < activeIndex;
                return (
                  <div
                    key={stage.key}
                    className={`rounded-md py-1.5 px-1 text-center font-display text-[10px] sm:text-[11px] font-bold uppercase leading-tight tracking-tight sm:tracking-wide ${
                      isActive
                        ? 'bg-[#EA580C] text-white'
                        : isDone
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#E5EBE7] text-[#6B7280]'
                    }`}
                  >
                    <span className="sm:hidden">{stage.compactLabel}</span>
                    <span className="hidden sm:inline">{stage.shortLabel}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  orderDoc.status === 'cancelled'
                    ? 'text-[#EA580C]'
                    : orderDoc.status === 'ready' || orderDoc.status === 'completed'
                    ? 'text-[#059669]'
                    : 'text-[#047857]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p className="font-mono text-xs text-[#52525B]">
                  {orderDoc.orderCode} · {orderDoc.pickupWindow}
                </p>
                <p className="font-display text-base font-bold uppercase tracking-wide text-[#18181B]">
                  {statusMeta.label}
                </p>
                <p className="text-sm text-[#52525B] mt-0.5">{statusMeta.detail}</p>
              </div>
            </div>
            <span className="font-mono text-base font-bold text-[#047857] tabular-nums shrink-0">
              {formatNaira(orderDoc.totalAmountNaira)}
            </span>
          </div>

          <div className="pt-2 border-t border-[#DCE4DF] flex flex-wrap items-center justify-between gap-2 text-sm text-[#52525B]">
            <span>{orderDoc.campusSpot}</span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleShareTrackedOrder()}
                className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wide text-[#EA580C] hover:text-[#047857] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Share this Order
              </button>
              {onOpenFullReceipt && (
                <button
                  type="button"
                  onClick={() => onOpenFullReceipt(orderDoc.orderCode)}
                  className="font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
                >
                  View Full Tracker →
                </button>
              )}
            </div>
          </div>
          {shareNotice && (
            <p className="text-xs font-bold text-[#059669]">{shareNotice}</p>
          )}
        </div>
      )}
    </div>
  );
}
