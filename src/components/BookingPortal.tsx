import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Gift,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { apiJson, timestampToSeconds } from '../utils/apiClient';
import {
  BANK_ACCOUNTS,
  COOKED_INDOMIE_PACKAGES,
  DRINK_OPTIONS,
  EXTRA_OPTIONS,
  GIZDODO_PACKS,
  INDOMIE_GRAM_PACKAGES_2025,
  NOODLE_BASE_OPTIONS,
  OTHER_ATTRACTION_ITEMS,
  PACK_OPTIONS,
  PICKUP_TIME_SLOTS,
  PRICELIST_CATEGORIES,
  PricelistTabId,
  PROTEIN_OPTIONS,
  SIGNATURE_COMBOS,
  SPICE_LEVELS,
  STANDALONE_EXTRAS_PRICELIST,
  STAND_CONTACT_PHONE,
  STIR_FRY_INDOMIE_PACKAGES,
  STIR_FRY_SPAGHETTINI_ITEMS,
  TOAST_BREAD_ADDONS,
  TOAST_BREAD_SIZES,
  UI_CAMPUS_SPOTS,
  formatNaira,
  getDishImageUrl,
  getToastBreadSizeLabel,
} from '../data/menuData';
import {
  BankAccountOption,
  CartItem,
  CustomBowlDraft,
  FavoriteBowl,
  GroupOrder,
  GroupOrderItem,
  OrderRecord,
  OrderStatusValue,
  ReferralClaim,
  SeasonalSpecial,
  SignatureCombo,
  StandConfig,
  VendorMenu,
  VendorMenuItem,
} from '../types/stand';
import {
  LOCAL_ORDERS_UPDATED_EVENT,
  getSavedOrders,
  saveOrderToHistory,
  updateSavedOrderStatus,
} from '../utils/localOrders';
import {
  REFERRAL_BONUS_POINTS,
  REFERRAL_UPDATED_EVENT,
  clearPendingReferralCode,
  getPendingReferralCode,
  markReferralOrderSubmitted,
} from '../utils/referrals';
import {
  buildGroupOrderLink,
  generateGroupId,
  getSavedParticipantName,
  saveParticipantName,
  updateLocationGroupParam,
} from '../utils/groupOrders';
import {
  buildComboFavoriteId,
  buildCustomDraftKey,
  getSavedFavorites,
  removeFavoriteById,
  toggleFavoriteCombo,
  toggleFavoriteCustomBowl,
} from '../utils/favorites';
import {
  ORDER_LOYALTY_POINTS,
  getStoredLoyaltyBalance,
} from '../utils/loyalty';
import { shareOrderSummary } from '../utils/shareOrder';
import { getOrCreateVisitSession } from '../utils/visitorTracking';
import { LiveOrderLookup } from './LiveOrderLookup';
import { MenuPhotoRow } from './MenuPhotoRow';
import { ResilientImage } from './ResilientImage';

interface BookingPortalProps {
  standConfig: StandConfig;
  specials: SeasonalSpecial[];
  vendorMenus: VendorMenu[];
  vendorMenuItems: VendorMenuItem[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  initialLookupOrderCode: string | null;
  initialFulfillment?: 'pickup' | 'delivery' | null;
  initialGroupId?: string | null;
  openBagOrCheckoutKey?: number;
  onGroupIdChange?: (groupId: string | null) => void;
  onClearLookupOrderCode: () => void;
  onBackToStand: () => void;
  onOpenMyOrders: () => void;
}

interface StoredReceipt {
  orderCode: string;
  customerName: string;
  campusSpot: string;
  pickupWindow: string;
  fulfillmentType: 'pickup' | 'delivery';
  itemsSummary: string[];
  totalAmountNaira: number;
  transferSenderName: string;
  bankName?: string;
  accountNumber?: string;
}

const STATUS_LABELS: Record<OrderStatusValue, { title: string; detail: string }> = {
  pending_transfer: {
    title: 'Pending Transfer Verification',
    detail: 'We have logged your booking and are checking for your bank transfer alert.',
  },
  confirmed: {
    title: 'Transfer Confirmed',
    detail: 'Your payment is verified and your bowl is queued for the stove.',
  },
  cooking: {
    title: 'On the Stove (Cooking)',
    detail: 'Your Indomie is being stir-fried fresh right now.',
  },
  ready: {
    title: 'Ready for Pickup / Dispatch',
    detail: 'Your hot bowl is packed and ready at the stand or on its way to your hall.',
  },
  completed: {
    title: 'Completed',
    detail: 'Order handed over. Enjoy your meal!',
  },
  cancelled: {
    title: 'Cancelled',
    detail: 'This booking was cancelled by the stand operator.',
  },
};

export function BookingPortal({
  standConfig,
  specials,
  vendorMenus,
  vendorMenuItems,
  cart,
  setCart,
  initialLookupOrderCode,
  initialFulfillment = null,
  initialGroupId = null,
  openBagOrCheckoutKey = 0,
  onGroupIdChange,
  onClearLookupOrderCode,
  onBackToStand,
  onOpenMyOrders,
}: BookingPortalProps) {
  const [menuTab, setMenuTab] = useState<
    'custom' | 'pricelist' | 'combos' | 'vendor-menus' | 'favorites'
  >('custom');
  const [collapsedMenus, setCollapsedMenus] = useState<
    Partial<Record<PricelistTabId, boolean>>
  >({});
  const [toastSize, setToastSize] = useState<number>(500);
  const [toastAddonIds, setToastAddonIds] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<FavoriteBowl[]>(() => getSavedFavorites());
  const [addedBanner, setAddedBanner] = useState<string>('');
  const [lastAddedKey, setLastAddedKey] = useState<string | null>(null);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const [isCheckoutStage, setIsCheckoutStage] = useState(false);
  const [showLookupPanel, setShowLookupPanel] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const buttonTimerRef = useRef<number | null>(null);
  const confettiTimersRef = useRef<number[]>([]);

  // Group Order shared cart state
  const [activeGroupId, setActiveGroupId] = useState<string | null>(initialGroupId);
  const [groupMeta, setGroupMeta] = useState<GroupOrder | null>(null);
  const [groupItems, setGroupItems] = useState<CartItem[]>([]);
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupCreating, setGroupCreating] = useState(false);
  const [groupNotFound, setGroupNotFound] = useState(false);
  const [participantName, setParticipantName] = useState<string>(() =>
    getSavedParticipantName()
  );
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);
  const [shareGroupFeedback, setShareGroupFeedback] = useState('');

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      if (buttonTimerRef.current) window.clearTimeout(buttonTimerRef.current);
      confettiTimersRef.current.forEach((id) => window.clearTimeout(id));
      confettiTimersRef.current = [];
    };
  }, []);

  const triggerBookingCelebration = () => {
    try {
      const colors = ['#047857', '#EA580C', '#FFFFFF', '#059669'];
      void confetti({
        particleCount: 85,
        spread: 75,
        startVelocity: 42,
        origin: { y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });

      const leftCannonTimer = window.setTimeout(() => {
        void confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.7 },
          colors,
          disableForReducedMotion: true,
        });
      }, 180);

      const rightCannonTimer = window.setTimeout(() => {
        void confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.7 },
          colors,
          disableForReducedMotion: true,
        });
      }, 320);

      confettiTimersRef.current.push(leftCannonTimer, rightCannonTimer);
    } catch {
      // Ignore canvas errors in headless or restricted environments
    }
  };

  // Custom bowl draft state
  const [draft, setDraft] = useState<CustomBowlDraft>({
    packId: 'pack-2',
    baseId: 'base-onion-chicken',
    spiceId: 'spice-classic',
    proteinIds: ['prot-fried-egg'],
    extraIds: [],
    drinkIds: [],
  });

  // Checkout & bank transfer form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [campusSpotId, setCampusSpotId] = useState(UI_CAMPUS_SPOTS[0].id);
  const [pickupWindow, setPickupWindow] = useState(PICKUP_TIME_SLOTS[0]);
  const [selectedBankId, setSelectedBankId] = useState('stand-primary');
  const [transferSenderName, setTransferSenderName] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Active order receipt & live status tracking
  const [activeOrderCode, setActiveOrderCode] = useState<string | null>(initialLookupOrderCode);
  const [receiptDetails, setReceiptDetails] = useState<StoredReceipt | null>(null);
  const [liveOrder, setLiveOrder] = useState<OrderRecord | null>(null);
  const [liveReferralClaim, setLiveReferralClaim] = useState<ReferralClaim | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusNotFound, setStatusNotFound] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [pendingReferralCode, setPendingReferralCode] = useState<string | null>(() =>
    getPendingReferralCode(getSavedOrders().length)
  );

  useEffect(() => {
    const syncReferral = () => {
      setPendingReferralCode(getPendingReferralCode(getSavedOrders().length));
    };
    window.addEventListener(REFERRAL_UPDATED_EVENT, syncReferral);
    window.addEventListener(LOCAL_ORDERS_UPDATED_EVENT, syncReferral);
    return () => {
      window.removeEventListener(REFERRAL_UPDATED_EVENT, syncReferral);
      window.removeEventListener(LOCAL_ORDERS_UPDATED_EVENT, syncReferral);
    };
  }, []);

  useEffect(() => {
    if (initialLookupOrderCode) {
      setActiveOrderCode(initialLookupOrderCode);
    }
  }, [initialLookupOrderCode]);

  useEffect(() => {
    if (initialGroupId) {
      setActiveGroupId(initialGroupId);
    }
  }, [initialGroupId]);

  useEffect(() => {
    if (initialFulfillment === 'pickup') {
      setCampusSpotId('sub-pickup');
    } else if (initialFulfillment === 'delivery') {
      setCampusSpotId((prev) => (prev === 'sub-pickup' ? 'zik-hall' : prev));
    }
  }, [initialFulfillment]);

  const effectiveCartCount = (activeGroupId ? groupItems : cart).length;
  const effectiveCartCountRef = useRef(effectiveCartCount);
  effectiveCartCountRef.current = effectiveCartCount;
  const lastHandledBagKeyRef = useRef(0);

  useEffect(() => {
    if (!openBagOrCheckoutKey || openBagOrCheckoutKey === lastHandledBagKeyRef.current) {
      return;
    }
    lastHandledBagKeyRef.current = openBagOrCheckoutKey;
    setActiveOrderCode(null);
    setShowLookupPanel(false);
    onClearLookupOrderCode();
    if (effectiveCartCountRef.current > 0) {
      setIsCheckoutStage(true);
      window.setTimeout(() => {
        const checkoutEl = document.getElementById('checkout-form');
        if (checkoutEl) {
          checkoutEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 90);
    } else {
      setIsCheckoutStage(false);
      window.setTimeout(() => {
        const bagEl = document.getElementById('booking-bag');
        if (bagEl) {
          bagEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    }
  }, [openBagOrCheckoutKey, onClearLookupOrderCode]);

  // Poll shared Group Order metadata and items from Express API
  useEffect(() => {
    if (!activeGroupId) {
      setGroupMeta(null);
      setGroupItems([]);
      setGroupNotFound(false);
      setGroupLoading(false);
      return;
    }

    let cancelled = false;
    let firstLoad = true;

    const loadGroup = async () => {
      if (firstLoad) {
        setGroupLoading(true);
        setGroupNotFound(false);
      }
      const res = await apiJson<{ groupOrder: GroupOrder; items: GroupOrderItem[] }>(
        `/api/public/group-orders/${encodeURIComponent(activeGroupId)}`
      );
      if (cancelled) return;
      if (firstLoad) {
        setGroupLoading(false);
        firstLoad = false;
      }
      if (res.ok && res.data?.groupOrder) {
        setGroupMeta(res.data.groupOrder);
        setGroupNotFound(false);
        const docs = [...(res.data.items || [])].sort(
          (a, b) => timestampToSeconds(a.createdAt) - timestampToSeconds(b.createdAt)
        );
        setGroupItems(
          docs.map((d) => ({
            id: d.id,
            title: d.title,
            summary: d.summary,
            unitPriceNaira: d.unitPriceNaira,
            quantity: d.quantity,
            kind: d.kind,
            addedBy: d.addedBy,
          }))
        );
      } else if (res.status === 404) {
        setGroupMeta(null);
        setGroupNotFound(true);
      }
    };

    void loadGroup();
    const timer = window.setInterval(() => {
      void loadGroup();
    }, 8000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeGroupId]);

  // Load saved local receipt details if available and poll Express API for live order status & referral claim
  useEffect(() => {
    if (!activeOrderCode) {
      setLiveOrder(null);
      setStatusNotFound(false);
      return;
    }

    try {
      const saved = sessionStorage.getItem(`ui_indomie_receipt_${activeOrderCode}`);
      if (saved) {
        setReceiptDetails(JSON.parse(saved) as StoredReceipt);
      } else {
        setReceiptDetails(null);
      }
    } catch {
      setReceiptDetails(null);
    }

    let cancelled = false;
    let firstLoad = true;

    const loadOrderAndClaim = async () => {
      if (firstLoad) {
        setStatusLoading(true);
        setStatusNotFound(false);
      }
      const [orderRes, claimRes] = await Promise.all([
        apiJson<{ order: OrderRecord }>(
          `/api/public/orders/${encodeURIComponent(activeOrderCode)}`
        ),
        apiJson<{ claim: ReferralClaim | null }>(
          `/api/public/referral-claims/${encodeURIComponent(activeOrderCode)}`
        ),
      ]);
      if (cancelled) return;
      if (firstLoad) {
        setStatusLoading(false);
        firstLoad = false;
      }
      if (orderRes.ok && orderRes.data?.order) {
        setLiveOrder(orderRes.data.order);
        setStatusNotFound(false);
        updateSavedOrderStatus(orderRes.data.order.orderCode, orderRes.data.order.status);
      } else if (orderRes.status === 404) {
        setLiveOrder(null);
        setStatusNotFound(true);
      }
      if (claimRes.ok) {
        setLiveReferralClaim(claimRes.data?.claim || null);
      }
    };

    void loadOrderAndClaim();
    const timer = window.setInterval(() => {
      void loadOrderAndClaim();
    }, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeOrderCode]);

  // Calculate custom bowl price, summary, and estimated nutritional info
  const customBowlPricing = useMemo(() => {
    const pack = PACK_OPTIONS.find((p) => p.id === draft.packId) || PACK_OPTIONS[0];
    const base = NOODLE_BASE_OPTIONS.find((b) => b.id === draft.baseId) || NOODLE_BASE_OPTIONS[0];
    const spice = SPICE_LEVELS.find((s) => s.id === draft.spiceId) || SPICE_LEVELS[0];
    const proteins = PROTEIN_OPTIONS.filter((p) => draft.proteinIds.includes(p.id));
    const extras = EXTRA_OPTIONS.filter((e) => draft.extraIds.includes(e.id));
    const drinks = DRINK_OPTIONS.filter((d) => draft.drinkIds.includes(d.id));

    const total =
      pack.priceNaira +
      base.priceNaira +
      spice.priceNaira +
      proteins.reduce((sum, p) => sum + p.priceNaira, 0) +
      extras.reduce((sum, e) => sum + e.priceNaira, 0) +
      drinks.reduce((sum, d) => sum + d.priceNaira, 0);

    const selectedItems = [pack, base, spice, ...proteins, ...extras, ...drinks];
    const totalCaloriesKcal = selectedItems.reduce(
      (sum, item) => sum + (item.caloriesKcal || 0),
      0
    );
    const totalProteinGrams = selectedItems.reduce(
      (sum, item) => sum + (item.proteinGrams || 0),
      0
    );

    const parts = [
      pack.label,
      base.label,
      spice.label,
      ...proteins.map((p) => p.label),
      ...extras.map((e) => e.label),
      ...drinks.map((d) => d.label),
    ];

    return {
      unitPriceNaira: total,
      summary: parts.join(' · '),
      totalCaloriesKcal,
      totalProteinGrams,
    };
  }, [draft]);

  const availableBankAccounts = useMemo<BankAccountOption[]>(() => {
    const exists = BANK_ACCOUNTS.some(
      (b) => b.accountNumber === standConfig.accountNumber
    );
    if (!exists && standConfig.accountNumber) {
      return [
        {
          id: 'stand-primary',
          bankName: standConfig.bankName,
          accountNumber: standConfig.accountNumber,
          accountName: standConfig.accountName,
        },
        ...BANK_ACCOUNTS,
      ];
    }
    return BANK_ACCOUNTS;
  }, [standConfig.accountName, standConfig.accountNumber, standConfig.bankName]);

  const activeBankAccount = useMemo<BankAccountOption>(() => {
    return (
      availableBankAccounts.find((b) => b.id === selectedBankId) ||
      availableBankAccounts[0]
    );
  }, [availableBankAccounts, selectedBankId]);

  const toastPricing = useMemo(() => {
    const selectedAddons = TOAST_BREAD_ADDONS.filter((a) =>
      toastAddonIds.includes(a.id)
    );
    const total =
      toastSize + selectedAddons.reduce((sum, item) => sum + item.priceNaira, 0);
    const sizeLabel = getToastBreadSizeLabel(toastSize);
    const summary =
      selectedAddons.length > 0
        ? `${sizeLabel} Bread + ${selectedAddons.map((a) => a.name).join(', ')}`
        : `Plain Toast Bread (${sizeLabel})`;
    return { total, summary };
  }, [toastAddonIds, toastSize]);

  const activeVendorMenus = useMemo(() => {
    const itemsByMenu = new Map<string, VendorMenuItem[]>();
    vendorMenuItems.forEach((item) => {
      if (!item.isActive) return;
      const existing = itemsByMenu.get(item.menuId) || [];
      existing.push(item);
      itemsByMenu.set(item.menuId, existing);
    });
    return vendorMenus
      .filter((menu) => menu.isActive)
      .map((menu) => ({
        menu,
        items: itemsByMenu.get(menu.id) || [],
      }))
      .filter((entry) => entry.items.length > 0);
  }, [vendorMenus, vendorMenuItems]);

  const isGroupMode = Boolean(activeGroupId);
  const isGroupLocked = isGroupMode && groupMeta?.status === 'checked_out';
  const effectiveCart = isGroupMode ? groupItems : cart;
  const showCheckout = isCheckoutStage && effectiveCart.length > 0;

  useEffect(() => {
    if (effectiveCart.length === 0 && isCheckoutStage) {
      setIsCheckoutStage(false);
    }
  }, [effectiveCart.length, isCheckoutStage]);

  const selectedSpot =
    UI_CAMPUS_SPOTS.find((s) => s.id === campusSpotId) || UI_CAMPUS_SPOTS[0];

  const subtotalNaira = effectiveCart.reduce(
    (sum, item) => sum + item.unitPriceNaira * item.quantity,
    0
  );
  const deliveryFeeNaira = effectiveCart.length > 0 ? selectedSpot.deliveryFeeNaira : 0;
  const grandTotalNaira = subtotalNaira + deliveryFeeNaira;

  const toggleDraftSelection = (
    key: 'proteinIds' | 'extraIds' | 'drinkIds',
    id: string
  ) => {
    setDraft((prev) => {
      const current = prev[key];
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return { ...prev, [key]: next };
    });
  };

  const triggerAddFeedback = (message: string, sourceKey: string) => {
    setAddedBanner(message);
    setLastAddedKey(sourceKey);
    setBagPulseKey((prev) => prev + 1);

    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    if (buttonTimerRef.current) window.clearTimeout(buttonTimerRef.current);

    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedBanner('');
    }, 2600);
    buttonTimerRef.current = window.setTimeout(() => {
      setLastAddedKey((curr) => (curr === sourceKey ? null : curr));
    }, 1100);
  };

  const cleanParticipantName = useMemo(() => {
    const trimmed = participantName.trim().slice(0, 40);
    return trimmed.length >= 2 ? trimmed : 'Student';
  }, [participantName]);

  const groupShareLink = useMemo(
    () => (activeGroupId ? buildGroupOrderLink(activeGroupId) : ''),
    [activeGroupId]
  );

  const handleToggleGroupMode = async () => {
    if (activeGroupId) {
      setActiveGroupId(null);
      onGroupIdChange?.(null);
      updateLocationGroupParam(null);
      return;
    }

    const newGroupId = generateGroupId();
    const hostName = (customerName.trim() || cleanParticipantName || 'Group Host').slice(0, 80);
    const safeHostName = hostName.length >= 2 ? hostName : 'Group Host';

    setGroupCreating(true);
    try {
      const initialItems = cart.slice(0, 15).map((item, idx) => ({
        id: `itm_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        title: item.title.slice(0, 120),
        summary: item.summary.slice(0, 260),
        unitPriceNaira: Math.min(200000, Math.max(100, Math.round(item.unitPriceNaira))),
        quantity: Math.min(20, Math.max(1, Math.round(item.quantity))),
        kind: item.kind,
        addedBy: cleanParticipantName,
      }));
      const res = await apiJson<{ groupOrder: GroupOrder }>('/api/public/group-orders', {
        method: 'POST',
        body: JSON.stringify({
          groupId: newGroupId,
          hostName: safeHostName,
          initialItems,
        }),
      });
      if (!res.ok) {
        setFormError(res.error || 'Cannot start a shared group bag right now.');
        return;
      }
      setActiveGroupId(newGroupId);
      onGroupIdChange?.(newGroupId);
      updateLocationGroupParam(newGroupId);
    } finally {
      setGroupCreating(false);
    }
  };

  const handleCopyGroupLink = async () => {
    if (!groupShareLink) return;
    try {
      await navigator.clipboard.writeText(groupShareLink);
      setCopiedGroupLink(true);
      window.setTimeout(() => setCopiedGroupLink(false), 2200);
    } catch {
      setCopiedGroupLink(false);
    }
  };

  const handleShareGroupLink = async () => {
    if (!groupShareLink || !activeGroupId) return;
    const text = `Join my ${standConfig.standName} Group Order (${activeGroupId}) and add your bowl to our shared bag:`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${standConfig.standName} Group Order`,
          text,
          url: groupShareLink,
        });
        setShareGroupFeedback('Group link shared.');
        window.setTimeout(() => setShareGroupFeedback(''), 2500);
        return;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(`${text} ${groupShareLink}`);
      setShareGroupFeedback('Group invite copied to clipboard.');
      window.setTimeout(() => setShareGroupFeedback(''), 2500);
    } catch {
      setShareGroupFeedback('Copy the link above to share.');
      window.setTimeout(() => setShareGroupFeedback(''), 2500);
    }
  };

  const addItemToEffectiveCart = async (
    item: Omit<CartItem, 'id' | 'quantity' | 'addedBy'> & { soloId: string },
    feedbackMessage: string,
    sourceKey: string
  ) => {
    if (isGroupMode && activeGroupId) {
      if (isGroupLocked) {
        setFormError('This group order has already been checked out.');
        return;
      }

      const itemId = `itm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const res = await apiJson<{ item: GroupOrderItem }>(
        `/api/public/group-orders/${encodeURIComponent(activeGroupId)}/items`,
        {
          method: 'POST',
          body: JSON.stringify({
            id: itemId,
            title: item.title.slice(0, 120),
            summary: item.summary.slice(0, 260),
            unitPriceNaira: Math.min(200000, Math.max(100, Math.round(item.unitPriceNaira))),
            quantity: 1,
            kind: item.kind,
            addedBy: cleanParticipantName,
          }),
        }
      );
      if (!res.ok) {
        setFormError(res.error || 'Could not add item to the shared group bag.');
        return;
      }
      if (res.data?.item) {
        const added = res.data.item;
        setGroupItems((prev) => [
          ...prev,
          {
            id: added.id,
            title: added.title,
            summary: added.summary,
            unitPriceNaira: added.unitPriceNaira,
            quantity: added.quantity,
            kind: added.kind,
            addedBy: added.addedBy,
          },
        ]);
      }
      triggerAddFeedback(`${feedbackMessage} (Shared Bag)`, sourceKey);
      return;
    }

    setCart((prev) => {
      if (item.kind === 'combo') {
        const existing = prev.find(
          (curr) => curr.kind === 'combo' && curr.id === item.soloId
        );
        if (existing) {
          return prev.map((curr) =>
            curr.id === item.soloId ? { ...curr, quantity: curr.quantity + 1 } : curr
          );
        }
      }
      return [
        ...prev,
        {
          id: item.soloId,
          title: item.title,
          summary: item.summary,
          unitPriceNaira: item.unitPriceNaira,
          quantity: 1,
          kind: item.kind,
        },
      ];
    });
    triggerAddFeedback(feedbackMessage, sourceKey);
  };

  const handleAddCustomBowl = () => {
    const soloId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    void addItemToEffectiveCart(
      {
        soloId,
        title: 'Custom Indomie Bowl',
        summary: customBowlPricing.summary,
        unitPriceNaira: customBowlPricing.unitPriceNaira,
        kind: 'custom',
      },
      'Custom bowl added to your booking.',
      'custom'
    );
  };

  const handleAddCombo = (combo: SignatureCombo) => {
    void addItemToEffectiveCart(
      {
        soloId: combo.id,
        title: combo.name,
        summary: combo.defaultBowlSummary,
        unitPriceNaira: combo.priceNaira,
        kind: 'combo',
      },
      `${combo.name} added to your booking.`,
      combo.id
    );
  };

  const handleAddSeasonalSpecial = (special: SeasonalSpecial) => {
    const itemId = `special-${special.id}`;
    void addItemToEffectiveCart(
      {
        soloId: itemId,
        title: special.title,
        summary: `Seasonal Special · ${special.tag}`,
        unitPriceNaira: special.priceNaira,
        kind: 'combo',
      },
      `${special.title} added to your booking.`,
      itemId
    );
  };

  const handleAddPricelistItem = (
    itemId: string,
    title: string,
    summary: string,
    priceNaira: number
  ) => {
    void addItemToEffectiveCart(
      {
        soloId: itemId,
        title,
        summary,
        unitPriceNaira: priceNaira,
        kind: 'combo',
      },
      `${title} added to your booking.`,
      itemId
    );
  };

  const handleAddVendorMenuItem = (
    item: VendorMenuItem,
    menuTitle: string
  ) => {
    const itemId = `vitem-${item.id}`;
    const summary = item.portionLabel
      ? `${menuTitle} · ${item.portionLabel}`
      : menuTitle;
    void addItemToEffectiveCart(
      {
        soloId: itemId,
        title: item.name,
        summary,
        unitPriceNaira: item.priceNaira,
        kind: 'combo',
      },
      `${item.name} added to your booking.`,
      itemId
    );
  };

  const handleAddToastBread = () => {
    const soloId = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const sizeLabel = getToastBreadSizeLabel(toastSize);
    void addItemToEffectiveCart(
      {
        soloId,
        title: `Toast Bread (${sizeLabel})`,
        summary: toastPricing.summary,
        unitPriceNaira: toastPricing.total,
        kind: 'custom',
      },
      'Custom Toast Bread added to your booking.',
      'toast-custom'
    );
  };

  const currentCustomFavId = buildCustomDraftKey(draft);
  const isCurrentCustomFavorited = favorites.some((f) => f.id === currentCustomFavId);

  const handleToggleFavoriteCustom = () => {
    const next = toggleFavoriteCustomBowl(
      draft,
      customBowlPricing.summary,
      customBowlPricing.unitPriceNaira
    );
    setFavorites(next);
  };

  const handleToggleFavoriteCombo = (combo: SignatureCombo) => {
    const next = toggleFavoriteCombo(combo);
    setFavorites(next);
  };

  const handleReorderFavorite = (fav: FavoriteBowl) => {
    if (fav.kind === 'combo' && fav.comboId) {
      const matchingCombo = SIGNATURE_COMBOS.find((c) => c.id === fav.comboId);
      if (matchingCombo) {
        handleAddCombo(matchingCombo);
        return;
      }
    }

    const soloId = `${fav.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    void addItemToEffectiveCart(
      {
        soloId,
        title: fav.title,
        summary: fav.summary,
        unitPriceNaira: fav.unitPriceNaira,
        kind: fav.kind,
      },
      `${fav.title} added from Favorites.`,
      fav.id
    );
  };

  const handleLoadFavoriteInBuilder = (fav: FavoriteBowl) => {
    if (!fav.customDraft) return;
    setDraft({
      ...fav.customDraft,
      proteinIds: [...fav.customDraft.proteinIds],
      extraIds: [...fav.customDraft.extraIds],
      drinkIds: [...fav.customDraft.drinkIds],
    });
    setMenuTab('custom');
  };

  const handleRemoveFavorite = (id: string) => {
    setFavorites(removeFavoriteById(id));
  };

  const handleUpdateQty = async (id: string, delta: number) => {
    if (isGroupMode && activeGroupId) {
      if (isGroupLocked) return;
      const target = groupItems.find((item) => item.id === id);
      if (!target) return;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        const res = await apiJson(
          `/api/public/group-orders/${encodeURIComponent(activeGroupId)}/items/${encodeURIComponent(id)}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          setFormError(res.error || 'Could not remove item from the shared bag.');
          return;
        }
        setGroupItems((prev) => prev.filter((item) => item.id !== id));
      } else {
        const clamped = Math.min(20, nextQty);
        const res = await apiJson(
          `/api/public/group-orders/${encodeURIComponent(activeGroupId)}/items/${encodeURIComponent(id)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ quantity: clamped }),
          }
        );
        if (!res.ok) {
          setFormError(res.error || 'Could not update quantity in the shared bag.');
          return;
        }
        setGroupItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, quantity: clamped } : item))
        );
      }
      return;
    }

    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(activeBankAccount.accountNumber);
      setCopiedAccount(true);
      window.setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      setCopiedAccount(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!standConfig.isOpen) {
      setFormError('The stand is currently closed for new bookings.');
      return;
    }
    if (isGroupLocked) {
      setFormError('This group order has already been checked out.');
      return;
    }
    if (effectiveCart.length === 0) {
      setFormError('Add at least one Indomie bowl before confirming your transfer.');
      return;
    }

    const cleanName = customerName.trim().slice(0, 80);
    const cleanPhone = customerPhone.trim().slice(0, 20);
    const cleanSender = transferSenderName.trim().slice(0, 80);
    const cleanNote = transferNote.trim().slice(0, 200);

    if (cleanName.length < 2) {
      setFormError('Enter your name (at least 2 characters).');
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(cleanPhone)) {
      setFormError('Enter a valid Nigerian phone or WhatsApp number (7–20 digits).');
      return;
    }
    if (!transferConfirmed) {
      setFormError('Please send the bank transfer and tick the transfer confirmation box.');
      return;
    }
    if (cleanSender.length < 2) {
      setFormError('Enter the account sender name shown on your bank transfer alert.');
      return;
    }
    if (grandTotalNaira < 100 || grandTotalNaira > 500000) {
      setFormError('Order total must be between ₦100 and ₦500,000.');
      return;
    }

    const itemsSummary = effectiveCart.slice(0, 14).map((item) => {
      const ownerTag = item.addedBy ? ` [${item.addedBy}]` : '';
      const line = `${item.quantity}x ${item.title}${ownerTag} (${item.summary}) — ${formatNaira(
        item.unitPriceNaira * item.quantity
      )}`;
      return line.slice(0, 240);
    });

    if (selectedSpot.deliveryFeeNaira > 0 && itemsSummary.length < 15) {
      itemsSummary.push(
        `Campus Delivery (${selectedSpot.label}) — ${formatNaira(
          selectedSpot.deliveryFeeNaira
        )}`.slice(0, 240)
      );
    }

    const orderCode = `IND-${Math.floor(100000 + Math.random() * 900000)}`;
    const itemCount = effectiveCart.reduce((sum, item) => sum + item.quantity, 0);
    const activeReferralCode = getPendingReferralCode(getSavedOrders().length);
    const visitSession = getOrCreateVisitSession();

    setSubmitting(true);
    try {
      const res = await apiJson<{ order: OrderRecord }>('/api/public/orders', {
        method: 'POST',
        body: JSON.stringify({
          orderCode,
          fulfillmentType: selectedSpot.fulfillmentType,
          campusSpot: selectedSpot.label.slice(0, 100),
          pickupWindow: pickupWindow.slice(0, 60),
          itemsSummary,
          totalAmountNaira: grandTotalNaira,
          itemCount: Math.min(50, Math.max(1, itemCount)),
          customerName: cleanName,
          customerPhone: cleanPhone,
          transferSenderName: cleanSender,
          transferNote: cleanNote,
          referralCode: activeReferralCode || '',
          groupId: isGroupMode && activeGroupId ? activeGroupId : '',
          visitSessionId: visitSession.sessionId,
          visitDateKey: visitSession.dateKey,
        }),
      });

      if (!res.ok || !res.data?.order) {
        setFormError(res.error || 'Could not submit your booking. Please try again.');
        return;
      }

      if (isGroupMode) {
        setActiveGroupId(null);
        onGroupIdChange?.(null);
        updateLocationGroupParam(null);
      }

      if (activeReferralCode) {
        markReferralOrderSubmitted(orderCode, activeReferralCode);
        setPendingReferralCode(null);
      }

      const nowIso = new Date().toISOString();
      saveOrderToHistory({
        orderCode,
        fulfillmentType: selectedSpot.fulfillmentType,
        campusSpot: selectedSpot.label,
        pickupWindow,
        itemsSummary,
        totalAmountNaira: grandTotalNaira,
        status: 'pending_transfer',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      });

      const stored: StoredReceipt = {
        orderCode,
        customerName: cleanName,
        campusSpot: selectedSpot.label,
        pickupWindow,
        fulfillmentType: selectedSpot.fulfillmentType,
        itemsSummary,
        totalAmountNaira: grandTotalNaira,
        transferSenderName: cleanSender,
        bankName: activeBankAccount.bankName,
        accountNumber: activeBankAccount.accountNumber,
      };
      try {
        sessionStorage.setItem(
          `ui_indomie_receipt_${orderCode}`,
          JSON.stringify(stored)
        );
      } catch {
        // Ignore storage errors in private mode
      }

      setReceiptDetails(stored);
      setActiveOrderCode(orderCode);
      setCart([]);
      setTransferConfirmed(false);
      triggerBookingCelebration();
    } finally {
      setSubmitting(false);
    }
  };

  // --- Receipt & Live Status View ---
  if (activeOrderCode) {
    const currentStatus = liveOrder?.status || 'pending_transfer';
    const statusCopy = STATUS_LABELS[currentStatus];
    const progressSteps: OrderStatusValue[] = [
      'pending_transfer',
      'confirmed',
      'cooking',
      'ready',
      'completed',
    ];
    const currentStepIdx = progressSteps.indexOf(currentStatus);

    const totalAmount =
      liveOrder?.totalAmountNaira ?? receiptDetails?.totalAmountNaira ?? 0;
    const fulfillmentKind =
      liveOrder?.fulfillmentType || receiptDetails?.fulfillmentType || 'pickup';
    const campusSpotLabel =
      liveOrder?.campusSpot || receiptDetails?.campusSpot || standConfig.campusLocation;
    const slotLabel =
      liveOrder?.pickupWindow || receiptDetails?.pickupWindow || 'ASAP';
    const bookedItems =
      liveOrder?.itemsSummary || receiptDetails?.itemsSummary || [];

    const handleShareOrder = async () => {
      const result = await shareOrderSummary({
        orderCode: activeOrderCode,
        standName: standConfig.standName,
        statusLabel: statusCopy.title,
        fulfillmentType: fulfillmentKind,
        campusSpot: campusSpotLabel,
        pickupWindow: slotLabel,
        totalAmountNaira: totalAmount,
        itemsSummary: bookedItems,
      });
      if (result.message) {
        setShareFeedback(result.message);
        window.setTimeout(() => setShareFeedback(''), 3000);
      }
    };

    return (
      <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 p-3.5 sm:p-4 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-sm">
          <button
            type="button"
            onClick={() => {
              setActiveOrderCode(null);
              onClearLookupOrderCode();
            }}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#18181B] bg-white hover:bg-[#ECFDF5] rounded-xl cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            Place another booking
          </button>

          <button
            type="button"
            onClick={onOpenMyOrders}
            className="text-sm font-display font-bold uppercase tracking-wide text-[#047857] hover:text-[#EA580C] cursor-pointer"
          >
            View My Orders History →
          </button>
        </div>

        <div className="pop-card p-6 sm:p-8 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DF]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-1">
                Booking Reference
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] font-mono tabular-nums">
                {activeOrderCode}
              </h1>
            </div>
            <div className="flex flex-col sm:items-end gap-2">
              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold text-[#52525B] mb-1">Total Transferred</p>
                <p className="font-mono text-2xl font-bold text-[#059669] tabular-nums">
                  {formatNaira(totalAmount)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleShareOrder}
                  className="pop-btn inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Share this Order
                </button>
                {shareFeedback && (
                  <span className="text-xs font-bold text-[#059669]">
                    {shareFeedback}
                  </span>
                )}
              </div>
            </div>
          </div>

          {statusLoading ? (
            <div className="py-10 flex items-center gap-3 text-sm font-medium text-[#52525B]">
              <RefreshCw className="w-4 h-4 animate-spin text-[#047857]" aria-hidden="true" />
              Loading live tracker status...
            </div>
          ) : statusNotFound ? (
            <div className="py-8">
              <h2 className="font-display text-lg font-bold uppercase text-[#18181B] mb-2">
                No booking found for code {activeOrderCode}
              </h2>
              <p className="text-sm text-[#52525B] mb-4">
                Double-check the code on your receipt and try again.
              </p>
              <button
                type="button"
                onClick={onBackToStand}
                className="pop-btn px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-xl cursor-pointer"
              >
                Return to Stand Home
              </button>
            </div>
          ) : (
            <div className="pt-6 space-y-8">
              {/* Domino's-inspired Live Kitchen Tracker */}
              <div className="bg-[#F4F7F5] border border-[#A7F3D0] rounded-2xl p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      currentStatus === 'cancelled'
                        ? 'text-[#EA580C]'
                        : currentStatus === 'ready' || currentStatus === 'completed'
                        ? 'text-[#059669]'
                        : 'text-[#047857]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#047857] mb-0.5">
                      Live Order Tracker
                    </p>
                    <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#18181B]">
                      {statusCopy.title}
                    </h2>
                    <p className="text-sm text-[#52525B] mt-1">{statusCopy.detail}</p>
                  </div>
                </div>

                {currentStatus !== 'cancelled' && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-5 pt-4 border-t border-[#DCE4DF]">
                    {progressSteps.map((step, idx) => {
                      const isDone = currentStepIdx > idx;
                      const isActive = currentStepIdx === idx;
                      const labels: Record<OrderStatusValue, string> = {
                        pending_transfer: 'Placed',
                        confirmed: 'Verified',
                        cooking: 'Cooking',
                        ready: 'Ready',
                        completed: 'Collected',
                        cancelled: 'Cancelled',
                      };
                      return (
                        <div
                          key={step}
                          className={`px-3 py-2.5 rounded-lg text-center text-xs font-display font-bold uppercase tracking-wide transition-colors ${
                            isActive
                              ? 'bg-[#EA580C] text-white shadow-sm'
                              : isDone
                              ? 'bg-[#047857] text-white'
                              : 'bg-[#E5EBE7] text-[#6B7280]'
                          }`}
                        >
                          {idx + 1}. {labels[step]}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Order Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    Fulfillment
                  </p>
                  <p className="font-display text-base font-bold uppercase text-[#18181B]">
                    {(liveOrder?.fulfillmentType || receiptDetails?.fulfillmentType) ===
                    'pickup'
                      ? 'Carryout · Indomie Stand Pickup (₦0 Fee)'
                      : 'UI Campus Hall Delivery'}
                  </p>
                  {(liveOrder?.campusSpot || receiptDetails?.campusSpot) && (
                    <p className="text-[#52525B]">
                      {liveOrder?.campusSpot || receiptDetails?.campusSpot}
                    </p>
                  )}
                  <p className="text-[#52525B]">
                    Time Slot: {liveOrder?.pickupWindow || receiptDetails?.pickupWindow}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    Bank Transfer Info
                  </p>
                  <p className="font-display text-base font-bold uppercase text-[#18181B]">
                    {receiptDetails?.bankName || standConfig.bankName}
                  </p>
                  <p className="font-mono font-bold text-[#047857] tabular-nums">
                    {receiptDetails?.accountNumber || standConfig.accountNumber}
                  </p>
                  {receiptDetails?.transferSenderName && (
                    <p className="text-[#52525B]">
                      Sender: {receiptDetails.transferSenderName}
                    </p>
                  )}
                  <p className="text-xs text-[#52525B]">
                    Kitchen Contact:{' '}
                    <span className="font-mono font-bold text-[#EA580C]">
                      {STAND_CONTACT_PHONE}
                    </span>
                  </p>
                </div>
              </div>

              {(liveOrder?.itemsSummary || receiptDetails?.itemsSummary)?.length ? (
                <div className="pt-5 border-t border-[#DCE4DF]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mb-3">
                    Booked Bowls
                  </p>
                  <ul className="space-y-2 text-sm text-[#18181B]">
                    {(liveOrder?.itemsSummary || receiptDetails?.itemsSummary || []).map(
                      (line, i) => (
                        <li
                          key={i}
                          className="py-2.5 px-3.5 bg-[#F4F7F5] rounded-xl border border-[#DCE4DF] font-medium"
                        >
                          {line}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              ) : null}
              <div className="pt-5 border-t border-[#DCE4DF]">
                <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
                    <p className="text-sm font-bold text-[#18181B]">
                      +{ORDER_LOYALTY_POINTS} Loyalty Points Earned for this order
                    </p>
                  </div>
                  <p className="font-mono text-xs font-bold text-[#047857] tabular-nums">
                    Total Balance: {getStoredLoyaltyBalance()} pts
                  </p>
                </div>
              </div>
              {liveReferralClaim && (
                <div className="pt-5 border-t border-[#DCE4DF]">
                  <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-start gap-3">
                    <Gift className="w-4 h-4 text-[#EA580C] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="text-xs leading-relaxed text-[#52525B]">
                      {liveReferralClaim.status === 'awarded' ? (
                        <p>
                          <strong className="text-[#18181B]">Referral Reward Awarded:</strong>{' '}
                          +{liveReferralClaim.bonusPoints} bonus loyalty points were credited to{' '}
                          <span className="font-mono font-bold text-[#18181B]">
                            {liveReferralClaim.referralCode}
                          </span>
                          .
                        </p>
                      ) : liveReferralClaim.status === 'cancelled' ? (
                        <p>
                          Referral claim ({liveReferralClaim.referralCode}) was cancelled with this order.
                        </p>
                      ) : (
                        <p>
                          <strong className="text-[#18181B]">Friend Referral Active:</strong>{' '}
                          Referred by{' '}
                          <span className="font-mono font-bold text-[#18181B]">
                            {liveReferralClaim.referralCode}
                          </span>
                          . Your friend earns +{liveReferralClaim.bonusPoints} bonus loyalty points once your order is completed.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-28 lg:pb-12">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6 mb-6 rounded-2xl bg-white/90 backdrop-blur-md border border-white shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-4 mb-2">
              <button
                type="button"
                onClick={onBackToStand}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#52525B] hover:text-[#047857] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Stand Website
              </button>
              <button
                type="button"
                onClick={onOpenMyOrders}
                className="text-sm font-bold text-[#52525B] hover:text-[#047857] cursor-pointer"
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => setShowLookupPanel((prev) => !prev)}
                className="text-sm font-bold text-[#EA580C] hover:text-[#D9480F] cursor-pointer"
              >
                {showLookupPanel ? 'Hide Order Tracker' : 'Track Existing Order'}
              </button>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#18181B]">
              Build Your Bowl &amp; Book Fresh
            </h1>
            <p className="text-sm sm:text-base font-medium text-[#52525B] mt-1.5">
              Direct carryout at Indomie Stand · 4 instant transfer banks · Ready in {standConfig.prepTimeMinutes}–{standConfig.prepTimeMinutes + 5} mins
            </p>
          </div>

          <div className="text-left sm:text-right bg-[#047857] text-white rounded-xl px-4 py-3 shadow-sm shrink-0">
            <p className="text-xs sm:text-sm font-medium text-[#FDE68A]">
              {standConfig.campusLocation} · Tel:{' '}
              <span className="font-mono font-bold text-white">{STAND_CONTACT_PHONE}</span>
            </p>
            <p className="font-display text-base font-bold uppercase tracking-wide text-white mt-0.5">
              {standConfig.isOpen
                ? `Cooking Hot · ${standConfig.prepTimeMinutes}–${standConfig.prepTimeMinutes + 5} mins prep`
                : 'Stand Currently Closed'}
            </p>
          </div>
        </div>

        {showLookupPanel && (
          <section
            aria-label="Live order code lookup"
            className="mb-8 pop-card p-5 bg-white"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[#18181B]">
                  Track your existing booking in real time
                </h2>
                <p className="text-xs text-[#52525B]">
                  Enter your order code (e.g. IND-408219) to pull live status updates from the stand.
                </p>
              </div>
            </div>
            <LiveOrderLookup
              compact
              onOpenFullReceipt={(code) => setActiveOrderCode(code)}
            />
          </section>
        )}

        {!standConfig.isOpen && (
          <div className="mb-6 p-4 bg-[#FEF2F2] border border-[#EA580C] rounded-xl text-sm text-[#18181B] font-medium">
            <strong className="text-[#EA580C]">Stand Paused:</strong> The kitchen has temporarily paused new bookings. You can preview bowl combinations, and ordering will reopen shortly.
          </div>
        )}

        {pendingReferralCode && (
          <div className="mb-6 p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-sm font-bold uppercase tracking-wide text-[#18181B]">
                  Friend referral applied ({pendingReferralCode})
                </p>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Complete your first Diamond Cupid Kitchen order to unlock +{REFERRAL_BONUS_POINTS} bonus loyalty points for your friend.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                clearPendingReferralCode();
                setPendingReferralCode(null);
              }}
              aria-label="Remove referral code"
              className="p-1.5 text-[#52525B] hover:text-[#18181B] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Group Order Toggle & Shared Cart Controls */}
        <section
          aria-labelledby="group-order-heading"
          className="mb-8 pop-card p-5 bg-white"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#047857] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="group-order-heading"
                  className="font-display text-lg font-bold uppercase tracking-wide text-[#18181B]"
                >
                  Group Order (Shared Hall Bag)
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  {isGroupMode
                    ? `Session ${activeGroupId} active — share this link so friends can drop bowls into one bag.`
                    : 'Toggle on to share a link where roommates or hall friends can add their bowls before checkout.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isGroupMode}
              disabled={groupCreating}
              onClick={() => void handleToggleGroupMode()}
              className="inline-flex items-center gap-3 self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-50"
            >
              <span className="text-xs font-display font-bold uppercase tracking-wide text-[#18181B]">
                {groupCreating
                  ? 'Creating...'
                  : isGroupMode
                  ? 'Group Mode On'
                  : 'Group Mode Off'}
              </span>
              <span
                className={`w-12 h-7 rounded-full p-0.5 border transition-colors flex items-center ${
                  isGroupMode
                    ? 'bg-[#059669] border-[#059669] justify-end'
                    : 'bg-[#E5EBE7] border-[#A7F3D0] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
              </span>
            </button>
          </div>

          {isGroupMode && (
            <div className="mt-4 pt-4 border-t border-[#DCE4DF] space-y-4">
              {groupLoading ? (
                <p className="text-xs text-[#52525B] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#047857]" aria-hidden="true" />
                  Connecting to shared group cart...
                </p>
              ) : groupNotFound ? (
                <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#EA580C] text-xs text-[#EA580C] flex items-center justify-between gap-3 font-medium">
                  <span>
                    Group order {activeGroupId} could not be found. Start a fresh group order or return to solo mode.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleGroupMode()}
                    className="pop-btn px-3 py-1.5 font-bold bg-white rounded-lg text-[#18181B] cursor-pointer shrink-0"
                  >
                    Exit Group
                  </button>
                </div>
              ) : isGroupLocked && groupMeta?.checkoutOrderCode ? (
                <div className="p-4 rounded-xl bg-[#DCFCE7] border border-[#059669] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold uppercase text-[#18181B]">
                      Group order submitted! Reference: {groupMeta.checkoutOrderCode}
                    </p>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      This shared bag has been checked out. Track the live kitchen progress below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const code = groupMeta.checkoutOrderCode;
                      setActiveGroupId(null);
                      onGroupIdChange?.(null);
                      updateLocationGroupParam(null);
                      setActiveOrderCode(code);
                    }}
                    className="pop-btn px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-lg cursor-pointer shrink-0"
                  >
                    Track {groupMeta.checkoutOrderCode}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                  <div className="lg:col-span-4">
                    <label
                      htmlFor="group-participant-name"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#18181B] mb-1"
                    >
                      Your Name (tags bowls you add)
                    </label>
                    <input
                      id="group-participant-name"
                      type="text"
                      maxLength={40}
                      value={participantName}
                      onChange={(e) => {
                        setParticipantName(e.target.value);
                        saveParticipantName(e.target.value);
                      }}
                      placeholder="e.g. Chidi"
                      className="w-full px-3 py-2 text-xs bg-[#F4F7F5] border border-[#DCE4DF] rounded-lg text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                    />
                  </div>

                  <div className="lg:col-span-8">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#18181B] mb-1">
                      Shared Group Cart Link
                    </p>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="flex-1 min-w-0 px-3 py-2 bg-[#F4F7F5] border border-[#DCE4DF] rounded-lg font-mono text-xs text-[#18181B] truncate">
                        {groupShareLink}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyGroupLink}
                          className="pop-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-lg cursor-pointer"
                        >
                          {copiedGroupLink ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy Link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleShareGroupLink}
                          className="pop-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-lg cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Share
                        </button>
                      </div>
                    </div>
                    {shareGroupFeedback && (
                      <p className="text-[11px] font-bold text-[#059669] mt-1">
                        {shareGroupFeedback}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <AnimatePresence>
          {addedBanner && (
            <motion.div
              key={bagPulseKey}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-20 right-3 sm:right-6 z-40 max-w-[calc(100vw-1.5rem)] sm:max-w-sm px-4 py-3 bg-[#047857] text-white text-sm font-display font-bold rounded-xl shadow-xl border-2 border-white flex items-center gap-2.5"
            >
              <span className="w-6 h-6 rounded-full bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-snug">{addedBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Main Flow */}
        <div className="lg:col-span-8 space-y-10">
          {!showCheckout ? (
          /* Step 1: Compact Pure-Photo Menu Selection (No Words in Menu) */
          <section aria-label="Menu selection">
            <div className="mb-4">
              <div className="flex max-w-full overflow-x-auto sm:inline-flex sm:flex-wrap p-1.5 bg-[#ECFDF5] rounded-xl border border-[#A7F3D0] gap-1.5">
                <button
                  type="button"
                  onClick={() => setMenuTab('custom')}
                  className={`min-h-[44px] shrink-0 px-3.5 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    menuTab === 'custom'
                      ? 'bg-[#047857] text-white shadow-sm'
                      : 'text-[#18181B] hover:bg-white'
                  }`}
                >
                  Custom
                </button>
                <button
                  type="button"
                  onClick={() => setMenuTab('pricelist')}
                  className={`min-h-[44px] shrink-0 px-3.5 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    menuTab === 'pricelist'
                      ? 'bg-[#047857] text-white shadow-sm'
                      : 'text-[#18181B] hover:bg-white'
                  }`}
                >
                  9 Menus
                </button>
                <button
                  type="button"
                  onClick={() => setMenuTab('combos')}
                  className={`min-h-[44px] shrink-0 px-3.5 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    menuTab === 'combos'
                      ? 'bg-[#047857] text-white shadow-sm'
                      : 'text-[#18181B] hover:bg-white'
                  }`}
                >
                  Combos
                </button>
                {activeVendorMenus.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMenuTab('vendor-menus')}
                    className={`min-h-[44px] shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      menuTab === 'vendor-menus'
                        ? 'bg-[#047857] text-white shadow-sm'
                        : 'text-[#18181B] hover:bg-white'
                    }`}
                  >
                    <UtensilsCrossed
                      className={`w-4 h-4 ${menuTab === 'vendor-menus' ? 'text-white' : 'text-[#EA580C]'}`}
                      aria-hidden="true"
                    />
                    Chef&apos;s
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMenuTab('favorites')}
                  aria-label="Favorites"
                  className={`min-h-[44px] shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    menuTab === 'favorites'
                      ? 'bg-[#047857] text-white shadow-sm'
                      : 'text-[#18181B] hover:bg-white'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      favorites.length > 0 ? 'fill-[#F59E0B] text-[#F59E0B]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>({favorites.length})</span>
                </button>
              </div>
            </div>

            {menuTab === 'custom' ? (
              <div className="pop-card p-3 sm:p-4 bg-white space-y-3">
                {/* Vertical Picture + Name Rows for Custom Bowl Builder */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PACK_OPTIONS.map((pack) => (
                    <MenuPhotoRow
                      key={pack.id}
                      imageUrl={getDishImageUrl(pack.label, 'stir-fry')}
                      label={pack.label}
                      selected={draft.packId === pack.id}
                      onClick={() => setDraft((prev) => ({ ...prev, packId: pack.id }))}
                    />
                  ))}
                  {NOODLE_BASE_OPTIONS.map((base) => (
                    <MenuPhotoRow
                      key={base.id}
                      imageUrl={getDishImageUrl(base.label, 'plain-garnished')}
                      label={base.label}
                      selected={draft.baseId === base.id}
                      onClick={() => setDraft((prev) => ({ ...prev, baseId: base.id }))}
                    />
                  ))}
                  {SPICE_LEVELS.map((spice) => (
                    <MenuPhotoRow
                      key={spice.id}
                      imageUrl={getDishImageUrl(spice.label, 'pepper')}
                      label={spice.label}
                      selected={draft.spiceId === spice.id}
                      accent="red"
                      onClick={() => setDraft((prev) => ({ ...prev, spiceId: spice.id }))}
                    />
                  ))}
                  {PROTEIN_OPTIONS.map((protein) => (
                    <MenuPhotoRow
                      key={protein.id}
                      imageUrl={getDishImageUrl(protein.label, 'extras')}
                      label={protein.label}
                      selected={draft.proteinIds.includes(protein.id)}
                      onClick={() => toggleDraftSelection('proteinIds', protein.id)}
                    />
                  ))}
                  {EXTRA_OPTIONS.map((extra) => (
                    <MenuPhotoRow
                      key={extra.id}
                      imageUrl={getDishImageUrl(extra.label, 'extras')}
                      label={extra.label}
                      selected={draft.extraIds.includes(extra.id)}
                      onClick={() => toggleDraftSelection('extraIds', extra.id)}
                    />
                  ))}
                  {DRINK_OPTIONS.map((drink) => (
                    <MenuPhotoRow
                      key={drink.id}
                      imageUrl={getDishImageUrl(drink.label, 'toast')}
                      label={drink.label}
                      selected={draft.drinkIds.includes(drink.id)}
                      onClick={() => toggleDraftSelection('drinkIds', drink.id)}
                    />
                  ))}
                  {specials.map((special) => (
                    <MenuPhotoRow
                      key={special.id}
                      imageUrl={getDishImageUrl(special.title, special.tag)}
                      label={special.title}
                      added={lastAddedKey === `special-${special.id}`}
                      onClick={() => handleAddSeasonalSpecial(special)}
                    />
                  ))}
                </div>

                {/* Compact Add Custom Bowl Action Row */}
                <div className="pt-3 border-t border-[#DCE4DF] flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleFavoriteCustom}
                    aria-label={
                      isCurrentCustomFavorited
                        ? 'Remove custom bowl from favorites'
                        : 'Star custom bowl as favorite'
                    }
                    className={`pop-btn min-h-[44px] px-3.5 py-2.5 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                      isCurrentCustomFavorited
                        ? 'bg-[#ECFDF5] text-[#047857] border-[#047857]'
                        : 'bg-white text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        isCurrentCustomFavorited
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    onClick={handleAddCustomBowl}
                    className={`pop-btn min-h-[44px] px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white rounded-xl whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                      lastAddedKey === 'custom'
                        ? 'bg-[#059669]'
                        : 'bg-[#EA580C] hover:bg-[#D9480F]'
                    }`}
                  >
                    {lastAddedKey === 'custom' ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        Added!
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        Add Bowl
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            ) : menuTab === 'pricelist' ? (
              <div className="space-y-4">
                {PRICELIST_CATEGORIES.map((cat) => {
                  const isOpen = !collapsedMenus[cat.id];
                  return (
                    <div key={cat.id} className="pop-card bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedMenus((prev) => ({
                            ...prev,
                            [cat.id]: !prev[cat.id],
                          }))
                        }
                        aria-expanded={isOpen}
                        className="w-full px-4 py-3 bg-[#FAFCFA] hover:bg-[#ECFDF5] border-b border-[#DCE4DF] flex items-center gap-3 text-left cursor-pointer transition-colors"
                      >
                        <div className="w-14 h-11 rounded-lg overflow-hidden bg-[#064E3B] shrink-0">
                          <ResilientImage
                            src={cat.imageUrl}
                            alt={cat.label}
                            title={cat.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[#18181B] leading-tight">
                            {cat.label}
                          </h3>
                          <p className="text-xs text-[#52525B] mt-0.5 line-clamp-1">
                            {cat.tagline}
                          </p>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-[#52525B] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-0' : '-rotate-90'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isOpen && (
                        <div className="p-3 sm:p-4">
                          {(cat.id === 'stir-fry' || cat.id === 'cooked') && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {(cat.id === 'stir-fry'
                                ? STIR_FRY_INDOMIE_PACKAGES
                                : COOKED_INDOMIE_PACKAGES
                              ).map((row) => {
                                const styleLabel =
                                  cat.id === 'stir-fry'
                                    ? 'Stir Fry (Diamond Package)'
                                    : 'Cooked Indomie';
                                const btnId = `${row.id}-md`;
                                return (
                                  <MenuPhotoRow
                                    key={row.id}
                                    imageUrl={getDishImageUrl(row.name, cat.id)}
                                    label={row.name}
                                    title={`${row.name} — ${styleLabel}`}
                                    added={lastAddedKey === btnId}
                                    onClick={() =>
                                      handleAddPricelistItem(
                                        btnId,
                                        `${row.name} (Medium Pack)`,
                                        `${styleLabel} · Medium Pack`,
                                        row.prices.medium
                                      )
                                    }
                                  />
                                );
                              })}
                            </div>
                          )}

                          {cat.id === 'plain-garnished' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {INDOMIE_GRAM_PACKAGES_2025.map((row) => {
                                const btnId = `${row.id}-plain-100g`;
                                return (
                                  <MenuPhotoRow
                                    key={row.id}
                                    imageUrl={getDishImageUrl(row.name, 'plain-garnished')}
                                    label={row.name}
                                    title={`${row.name} — Plain 100g`}
                                    added={lastAddedKey === btnId}
                                    onClick={() =>
                                      handleAddPricelistItem(
                                        btnId,
                                        `${row.name} (100g Plain Indomie)`,
                                        'Plain Indomie · 100g',
                                        row.plain.g100
                                      )
                                    }
                                  />
                                );
                              })}
                            </div>
                          )}

                          {cat.id === 'diamond-grams' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {INDOMIE_GRAM_PACKAGES_2025.map((row) => {
                                const btnId = `${row.id}-diamondStirFry-100g`;
                                return (
                                  <MenuPhotoRow
                                    key={row.id}
                                    imageUrl={getDishImageUrl(row.name, 'diamond-grams')}
                                    label={row.name}
                                    title={`${row.name} — Diamond Stir Fried 100g`}
                                    added={lastAddedKey === btnId}
                                    onClick={() =>
                                      handleAddPricelistItem(
                                        btnId,
                                        `${row.name} (100g Diamond Stir Fried)`,
                                        'Diamond Package (Stir Fried) · 100g',
                                        row.diamondStirFry.g100
                                      )
                                    }
                                  />
                                );
                              })}
                            </div>
                          )}

                          {cat.id === 'spaghettini' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {STIR_FRY_SPAGHETTINI_ITEMS.map((item) => (
                                <MenuPhotoRow
                                  key={item.id}
                                  imageUrl={getDishImageUrl(item.name, 'spaghettini')}
                                  label={item.name}
                                  added={lastAddedKey === item.id}
                                  onClick={() =>
                                    handleAddPricelistItem(
                                      item.id,
                                      item.name,
                                      'Stir Fry Spaghettini · Prepared Fresh',
                                      item.priceNaira
                                    )
                                  }
                                />
                              ))}
                            </div>
                          )}

                          {cat.id === 'toast' && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {TOAST_BREAD_SIZES.map((size) => {
                                  const sizeLabel = getToastBreadSizeLabel(size);
                                  return (
                                    <MenuPhotoRow
                                      key={size}
                                      imageUrl={getDishImageUrl('Golden Toast Bread', 'toast')}
                                      label={`Toast (${sizeLabel})`}
                                      title={`Toast Bread (${sizeLabel})`}
                                      selected={toastSize === size}
                                      onClick={() => setToastSize(size)}
                                    />
                                  );
                                })}
                                {TOAST_BREAD_ADDONS.map((addon) => (
                                  <MenuPhotoRow
                                    key={addon.id}
                                    imageUrl={getDishImageUrl(addon.name, 'toast')}
                                    label={addon.name}
                                    selected={toastAddonIds.includes(addon.id)}
                                    onClick={() =>
                                      setToastAddonIds((prev) =>
                                        prev.includes(addon.id)
                                          ? prev.filter((id) => id !== addon.id)
                                          : [...prev, addon.id]
                                      )
                                    }
                                  />
                                ))}
                              </div>

                              <div className="pt-3 border-t border-[#DCE4DF] flex justify-end">
                                <button
                                  type="button"
                                  onClick={handleAddToastBread}
                                  className={`pop-btn min-h-[44px] px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer ${
                                    lastAddedKey === 'toast-custom'
                                      ? 'bg-[#059669]'
                                      : 'bg-[#EA580C] hover:bg-[#D9480F]'
                                  }`}
                                >
                                  {lastAddedKey === 'toast-custom' ? (
                                    <>
                                      <Check className="w-4 h-4" aria-hidden="true" />
                                      Added!
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-4 h-4" aria-hidden="true" />
                                      Add Toast
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}

                          {cat.id === 'gizdodo' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {GIZDODO_PACKS.map((item) => (
                                <MenuPhotoRow
                                  key={item.id}
                                  imageUrl={getDishImageUrl(item.name, 'gizdodo')}
                                  label={item.name}
                                  added={lastAddedKey === item.id}
                                  onClick={() =>
                                    handleAddPricelistItem(
                                      item.id,
                                      item.name,
                                      'Gizdodo Special Pack',
                                      item.priceNaira
                                    )
                                  }
                                />
                              ))}
                            </div>
                          )}

                          {cat.id === 'attraction' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {OTHER_ATTRACTION_ITEMS.map((item) => (
                                <MenuPhotoRow
                                  key={item.id}
                                  imageUrl={getDishImageUrl(item.name, 'attraction')}
                                  label={item.name}
                                  added={lastAddedKey === item.id}
                                  onClick={() =>
                                    handleAddPricelistItem(
                                      item.id,
                                      item.name,
                                      'Other Attraction Side Plate',
                                      item.priceNaira
                                    )
                                  }
                                />
                              ))}
                            </div>
                          )}

                          {cat.id === 'extras' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {STANDALONE_EXTRAS_PRICELIST.map((item) => (
                                <MenuPhotoRow
                                  key={item.id}
                                  imageUrl={getDishImageUrl(item.name, 'extras')}
                                  label={item.name}
                                  added={lastAddedKey === item.id}
                                  onClick={() =>
                                    handleAddPricelistItem(
                                      item.id,
                                      `Extra: ${item.name}`,
                                      'Standalone Kitchen Extra',
                                      item.priceNaira
                                    )
                                  }
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : menuTab === 'combos' ? (
              <div className="pop-card p-3 sm:p-4 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SIGNATURE_COMBOS.map((combo) => {
                    const favId = buildComboFavoriteId(combo.id);
                    const isStarred = favorites.some((f) => f.id === favId);
                    return (
                      <MenuPhotoRow
                        key={combo.id}
                        imageUrl={combo.imageUrl}
                        label={combo.name}
                        added={lastAddedKey === combo.id}
                        onClick={() => handleAddCombo(combo)}
                        rightAccessory={
                          <button
                            type="button"
                            onClick={() => handleToggleFavoriteCombo(combo)}
                            aria-label={
                              isStarred
                                ? `Remove ${combo.name} from favorites`
                                : `Star ${combo.name} as favorite`
                            }
                            className="w-9 h-9 rounded-lg border border-[#DCE4DF] bg-[#F4F7F5] hover:bg-[#ECFDF5] text-[#18181B] flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isStarred
                                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                                  : 'text-[#52525B]'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        }
                      />
                    );
                  })}
                </div>
              </div>
            ) : menuTab === 'vendor-menus' ? (
              <div className="space-y-4">
                {activeVendorMenus.length === 0 ? (
                  <div className="pop-card p-3 sm:p-4 bg-white py-8 text-center">
                    <h3 className="font-display text-lg font-bold uppercase text-[#18181B]">
                      No custom vendor menus active right now
                    </h3>
                  </div>
                ) : (
                  activeVendorMenus.map(({ menu, items }) => (
                    <div key={menu.id} className="pop-card bg-white overflow-hidden">
                      <div className="px-4 py-3 bg-[#FAFCFA] border-b border-[#DCE4DF]">
                        <h3 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[#18181B]">
                          {menu.title}
                        </h3>
                      </div>
                      <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {items.map((item) => {
                          const btnId = `vitem-${item.id}`;
                          const label = item.portionLabel
                            ? `${item.name} (${item.portionLabel})`
                            : item.name;
                          return (
                            <MenuPhotoRow
                              key={item.id}
                              imageUrl={getDishImageUrl(item.name, menu.title)}
                              label={label}
                              title={`${menu.title}: ${label}`}
                              added={lastAddedKey === btnId}
                              onClick={() => handleAddVendorMenuItem(item, menu.title)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="pop-card p-6 bg-white">
                {favorites.length === 0 ? (
                  <div className="py-8 text-center">
                    <Star
                      className="w-7 h-7 text-[#F59E0B] fill-[#F59E0B] mx-auto mb-2"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-base font-bold uppercase text-[#18181B] mb-1">
                      No starred bowls yet
                    </h3>
                    <p className="text-xs text-[#52525B] max-w-md mx-auto mb-4">
                      Tap the Star button on any Custom Bowl configuration or Signature Combo to save it here for one-tap re-ordering.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMenuTab('custom')}
                      className="pop-btn px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-xl cursor-pointer"
                    >
                      Build a Custom Bowl
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {favorites.map((fav) => {
                      const justAdded = lastAddedKey === fav.id;
                      return (
                        <div
                          key={fav.id}
                          className="p-4 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Star
                                className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] shrink-0"
                                aria-hidden="true"
                              />
                              <p className="font-display text-sm font-bold uppercase text-[#18181B]">
                                {fav.title}
                              </p>
                            </div>
                            <p className="text-xs text-[#52525B] leading-relaxed">
                              {fav.summary}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {fav.kind === 'custom' && fav.customDraft && (
                              <button
                                type="button"
                                onClick={() => handleLoadFavoriteInBuilder(fav)}
                                className="pop-btn px-3 py-2 text-xs font-display font-bold uppercase tracking-wider text-[#18181B] bg-white hover:bg-[#ECFDF5] rounded-lg cursor-pointer"
                              >
                                Edit in Builder
                              </button>
                            )}
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.97 }}
                              transition={{ duration: 0.12 }}
                              onClick={() => handleReorderFavorite(fav)}
                              className={`pop-btn px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider text-white rounded-lg cursor-pointer inline-flex items-center gap-1.5 ${
                                justAdded
                                  ? 'bg-[#059669]'
                                  : 'bg-[#047857] hover:bg-[#065F46]'
                              }`}
                            >
                              {justAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  Added!
                                </>
                              ) : (
                                'Re-Order'
                              )}
                            </motion.button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFavorite(fav.id)}
                              aria-label={`Remove ${fav.title} from favorites`}
                              className="p-2 text-[#52525B] hover:text-[#EA580C] bg-white border border-[#DCE4DF] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
          ) : (
          /* Step 2 & 3: Pickup / Delivery Details + Bank Transfer (Prices Revealed at Checkout) */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsCheckoutStage(false)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:text-[#EA580C] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Menu
              </button>
              <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                Checkout · Full Pricing Unlocked
              </span>
            </div>

          <form id="checkout-form" onSubmit={handleSubmitBooking} className="space-y-8 scroll-mt-24">
            <section
              aria-labelledby="step-2-heading"
              className="pop-card p-6 bg-white space-y-5"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] mb-1">
                  Step 02
                </p>
                <h2
                  id="step-2-heading"
                  className="font-display text-2xl font-bold uppercase tracking-tight text-[#18181B]"
                >
                  Student details &amp; fulfillment mode
                </h2>
              </div>

              {/* Domino's-inspired Carryout vs Campus Delivery Mode Switcher */}
              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCampusSpotId('sub-pickup')}
                  className={`p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    campusSpotId === 'sub-pickup'
                      ? 'border-[#047857] bg-[#047857] text-white shadow-sm'
                      : 'border-[#DCE4DF] bg-[#F4F7F5] text-[#18181B] hover:border-[#047857]'
                  }`}
                >
                  <p className="font-display text-sm font-bold uppercase tracking-wide">
                    Carryout · Indomie Stand
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      campusSpotId === 'sub-pickup' ? 'text-[#FDE68A]' : 'text-[#52525B]'
                    }`}
                  >
                    ₦0 pickup fee at Indomie Stand
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCampusSpotId((prev) =>
                      prev === 'sub-pickup' ? 'zik-hall' : prev
                    )
                  }
                  className={`p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    campusSpotId !== 'sub-pickup'
                      ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-sm'
                      : 'border-[#DCE4DF] bg-[#F4F7F5] text-[#18181B] hover:border-[#EA580C]'
                  }`}
                >
                  <p className="font-display text-sm font-bold uppercase tracking-wide">
                    Campus Delivery
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      campusSpotId !== 'sub-pickup' ? 'text-[#FEF2F2]' : 'text-[#52525B]'
                    }`}
                  >
                    Hot drop-off to UI halls &amp; faculties
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="student-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tunde Bakare"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="student-phone"
                    className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                  >
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="student-phone"
                    type="tel"
                    required
                    maxLength={20}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 08031234567"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="campus-spot"
                    className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                  >
                    Pickup Stand or UI Campus Hall
                  </label>
                  <select
                    id="campus-spot"
                    value={campusSpotId}
                    onChange={(e) => setCampusSpotId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                  >
                    {UI_CAMPUS_SPOTS.map((spot) => (
                      <option key={spot.id} value={spot.id}>
                        {spot.label}{' '}
                        {spot.deliveryFeeNaira === 0
                          ? '(Free Carryout)'
                          : `(+${formatNaira(spot.deliveryFeeNaira)})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pickup-window"
                    className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                  >
                    Preferred Ready Time
                  </label>
                  <select
                    id="pickup-window"
                    value={pickupWindow}
                    onChange={(e) => setPickupWindow(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                  >
                    {PICKUP_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="order-note"
                  className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                >
                  Optional Prep or Hall Room Note
                </label>
                <input
                  id="order-note"
                  type="text"
                  maxLength={200}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="e.g. Block B room 14, or make egg yolk soft"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                />
              </div>
            </section>

            {/* Step 3: Bank Transfer */}
            <section
              aria-labelledby="step-3-heading"
              className="pop-card p-6 bg-white space-y-5"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] mb-1">
                  Step 03
                </p>
                <h2
                  id="step-3-heading"
                  className="font-display text-2xl font-bold uppercase tracking-tight text-[#18181B]"
                >
                  Instant Bank Transfer
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  Pick any verified Diamond Cupid Kitchen account below, send your exact total, and drop your sender name so we confirm immediately.
                </p>
              </div>

              {/* Selectable Bank Accounts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {availableBankAccounts.map((acct) => {
                  const selected = acct.id === activeBankAccount.id;
                  return (
                    <button
                      key={acct.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(acct.id);
                        setCopiedAccount(false);
                      }}
                      className={`p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#047857] bg-[#ECFDF5] shadow-sm'
                          : 'border-[#DCE4DF] bg-[#F4F7F5] hover:border-[#047857]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold uppercase tracking-wider text-[#18181B]">
                          {acct.bankName}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#047857] tabular-nums">
                          {acct.accountNumber}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#52525B] mt-0.5 break-words">
                        {acct.accountName}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#ECFDF5] border-2 border-[#047857] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <p className="text-xs font-semibold text-[#52525B] mb-1">Selected Bank</p>
                  <p className="font-display text-base font-bold uppercase text-[#18181B]">
                    {activeBankAccount.bankName}
                  </p>
                  <p className="text-xs text-[#52525B] mt-0.5 break-words">
                    {activeBankAccount.accountName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#52525B] mb-1">Account Number</p>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg font-bold text-[#18181B] tabular-nums">
                      {activeBankAccount.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="pop-btn px-2.5 py-1 text-xs font-display font-bold uppercase tracking-wider bg-[#047857] hover:bg-[#065F46] text-white rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedAccount ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold text-[#52525B] mb-1">Amount to Send</p>
                  <p className="font-mono text-xl font-bold text-[#EA580C] tabular-nums">
                    {formatNaira(grandTotalNaira)}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#52525B] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                Need transfer help? Call or WhatsApp{' '}
                <span className="font-mono font-bold text-[#18181B]">{STAND_CONTACT_PHONE}</span>
              </p>

              <div>
                <label
                  htmlFor="sender-name"
                  className="block text-xs font-bold uppercase tracking-wider text-[#18181B] mb-1.5"
                >
                  Bank Account Sender Name (as shown on alert)
                </label>
                <input
                  id="sender-name"
                  type="text"
                  required
                  maxLength={80}
                  value={transferSenderName}
                  onChange={(e) => setTransferSenderName(e.target.value)}
                  placeholder="e.g. Babatunde O. Bakare"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7F5] border border-[#DCE4DF] rounded-xl text-[#18181B] focus:outline-none focus:border-[#047857] focus:bg-white"
                />
              </div>

              <label className="flex items-start gap-3 text-sm font-medium text-[#18181B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={transferConfirmed}
                  onChange={(e) => setTransferConfirmed(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#047857]"
                />
                <span>
                  I have transferred{' '}
                  <strong className="font-mono tabular-nums text-[#EA580C]">
                    {formatNaira(grandTotalNaira)}
                  </strong>{' '}
                  to {activeBankAccount.bankName} ({activeBankAccount.accountNumber}).
                </span>
              </label>

              {formError && (
                <p
                  role="alert"
                  className="text-sm font-bold text-[#EA580C] bg-[#FEF2F2] border border-[#EA580C] px-4 py-3 rounded-xl"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !standConfig.isOpen}
                className="pop-btn w-full py-4 px-6 text-base font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] disabled:opacity-50 rounded-xl cursor-pointer"
              >
                {submitting
                  ? 'Confirming Booking...'
                  : `Confirm Booking & Submit Transfer (${formatNaira(grandTotalNaira)})`}
              </button>
            </section>
          </form>
          </div>
          )}
        </div>

        {/* Right Sticky Booking Bag */}
        <aside
          id="booking-bag"
          className="lg:col-span-4 lg:sticky lg:top-24 scroll-mt-24 pop-card bg-white p-6 relative overflow-hidden"
        >
          {bagPulseKey > 0 && (
            <motion.div
              key={`ring-${bagPulseKey}`}
              aria-hidden="true"
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 rounded-[0.875rem] border-4 border-[#047857]"
            />
          )}

          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#DCE4DF]">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#047857] text-white flex items-center justify-center shrink-0">
                {isGroupMode ? (
                  <Users className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[#18181B]">
                  {showCheckout
                    ? 'Checkout Summary'
                    : isGroupMode
                    ? 'Shared Group Bag'
                    : 'Your Order Bag'}
                </h2>
                {isGroupMode && (
                  <p className="text-[11px] font-mono text-[#52525B]">
                    {activeGroupId}
                  </p>
                )}
              </div>
            </div>
            <motion.span
              key={effectiveCart.reduce((sum, i) => sum + i.quantity, 0)}
              initial={bagPulseKey > 0 ? { scale: 1.22, opacity: 0.7 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-xs font-bold text-[#047857] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0] tabular-nums"
            >
              {effectiveCart.reduce((sum, i) => sum + i.quantity, 0)} items
            </motion.span>
          </div>

          {effectiveCart.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#52525B]">
              {isGroupMode
                ? 'This shared group bag is empty. Share the group link or add a bowl on the left.'
                : 'Your bag is empty! Add a custom bowl or any menu pack on the left to start your booking.'}
            </div>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-[#DCE4DF]">
                <AnimatePresence initial={false}>
                  {effectiveCart.map((item) => (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, y: -8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="py-3 first:pt-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold text-[#18181B]">
                            {item.title}
                          </p>
                          {item.addedBy && (
                            <p className="text-[11px] font-bold text-[#EA580C] mt-0.5">
                              Added by {item.addedBy}
                            </p>
                          )}
                          <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isGroupLocked}
                          onClick={() => void handleUpdateQty(item.id, -item.quantity)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1 text-[#52525B] hover:text-[#EA580C] disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#A7F3D0] bg-[#F4F7F5] rounded-lg overflow-hidden">
                          <button
                            type="button"
                            disabled={isGroupLocked}
                            onClick={() => void handleUpdateQty(item.id, -1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-[#18181B] hover:bg-[#047857] hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="px-2.5 text-xs font-mono font-bold text-[#18181B] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isGroupLocked}
                            onClick={() => void handleUpdateQty(item.id, 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 text-[#18181B] hover:bg-[#047857] hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        {showCheckout && (
                          <span className="font-mono text-sm font-bold text-[#18181B] tabular-nums">
                            {formatNaira(item.unitPriceNaira * item.quantity)}
                          </span>
                        )}
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>

              {showCheckout ? (
                <div className="pt-4 border-t border-[#DCE4DF] space-y-2 text-sm">
                  <div className="flex justify-between text-[#52525B]">
                    <span>Bowls Subtotal</span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatNaira(subtotalNaira)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#52525B]">
                    <span>{selectedSpot.fulfillmentType === 'pickup' ? 'Carryout (Indomie Stand)' : 'Campus Delivery'}</span>
                    <span className="font-mono font-bold tabular-nums text-[#059669]">
                      {deliveryFeeNaira === 0 ? 'Free' : formatNaira(deliveryFeeNaira)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#DCE4DF] text-base font-display font-bold uppercase text-[#18181B]">
                    <span>Total Transfer</span>
                    <span className="font-mono tabular-nums text-[#EA580C]">
                      {formatNaira(grandTotalNaira)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCheckoutStage(false)}
                    className="mt-2 w-full py-2.5 px-4 text-xs font-display font-bold uppercase tracking-wider text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] rounded-xl cursor-pointer transition-colors"
                  >
                    ← Edit / Add More Items
                  </button>
                </div>
              ) : (
                <div className="pt-4 border-t border-[#DCE4DF] space-y-3">
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Item prices and order total are revealed when you proceed to checkout.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCheckoutStage(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="pop-btn w-full py-3.5 px-4 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    Proceed to Checkout
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Sticky Quick-Checkout Bar */}
      {!showCheckout && effectiveCart.length > 0 && (
        <div className="lg:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-6 sm:w-auto z-40">
          <button
            type="button"
            onClick={() => {
              setIsCheckoutStage(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="pop-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] w-full sm:w-auto text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
            <span>
              Proceed to Checkout ({effectiveCart.reduce((sum, i) => sum + i.quantity, 0)})
            </span>
          </button>
        </div>
      )}
    </main>
    </MotionConfig>
  );
}
