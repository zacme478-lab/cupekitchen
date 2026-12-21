export type AppRoute =
  | 'landing'
  | 'menu'
  | 'how-it-works'
  | 'tracker'
  | 'book'
  | 'my-orders'
  | 'vendor';

export type OrderStatusValue =
  | 'pending_transfer'
  | 'confirmed'
  | 'cooking'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface StandConfig {
  standName: string;
  campusLocation: string;
  isOpen: boolean;
  prepTimeMinutes: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  useExternalBookingLink: boolean;
  externalBookingUrl: string;
  ownerUid: string;
  updatedAt?: unknown;
}

export interface SignatureCombo {
  id: string;
  name: string;
  kicker: string;
  description: string;
  priceNaira: number;
  heatLabel: string;
  prepMinutes: number;
  imageUrl: string;
  defaultBowlSummary: string;
}

export interface OptionItem {
  id: string;
  label: string;
  priceNaira: number;
  caloriesKcal?: number;
  proteinGrams?: number;
}

export interface CustomBowlDraft {
  packId: string;
  baseId: string;
  spiceId: string;
  proteinIds: string[];
  extraIds: string[];
  drinkIds: string[];
}

export interface CartItem {
  id: string;
  title: string;
  summary: string;
  unitPriceNaira: number;
  quantity: number;
  kind: 'combo' | 'custom';
  addedBy?: string;
}

export interface OrderRecord {
  id?: string;
  orderCode: string;
  standOwnerUid: string;
  fulfillmentType: 'pickup' | 'delivery';
  campusSpot: string;
  pickupWindow: string;
  itemsSummary: string[];
  totalAmountNaira: number;
  status: OrderStatusValue;
  createdAt?: unknown;
  updatedAt?: unknown;
  // Merged client-side in VendorDashboard from /orderContacts
  customerName?: string;
  customerPhone?: string;
  transferSenderName?: string;
  transferNote?: string;
}

export interface OrderContactRecord {
  orderCode: string;
  standOwnerUid: string;
  customerName: string;
  customerPhone: string;
  transferSenderName: string;
  transferNote: string;
  createdAt?: unknown;
}

export interface OrderStatusRecord {
  orderCode: string;
  standOwnerUid: string;
  status: OrderStatusValue;
  totalAmountNaira: number;
  itemCount: number;
  fulfillmentType: 'pickup' | 'delivery';
  pickupWindow: string;
  updatedAt?: unknown;
}

export interface LocalOrderSummary {
  orderCode: string;
  fulfillmentType: 'pickup' | 'delivery';
  campusSpot: string;
  pickupWindow: string;
  itemsSummary: string[];
  totalAmountNaira: number;
  status: OrderStatusValue;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ReadyAlert {
  id: string;
  orderCode: string;
  campusSpot: string;
  fulfillmentType: 'pickup' | 'delivery';
  pickupWindow: string;
  read: boolean;
  triggeredAtIso: string;
}

export interface LoyaltyTier {
  id: 'rookie' | 'pro' | 'legend';
  name: string;
  minOrders: number;
  description: string;
}

export interface SeasonalSpecial {
  id: string;
  title: string;
  description: string;
  tag: string;
  priceNaira: number;
  isActive: boolean;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FavoriteBowl {
  id: string;
  kind: 'combo' | 'custom';
  title: string;
  summary: string;
  unitPriceNaira: number;
  comboId?: string;
  customDraft?: CustomBowlDraft;
  savedAtIso: string;
}

export type ReferralClaimStatus = 'pending' | 'awarded' | 'cancelled';

export interface ReferralSummary {
  referralCode: string;
  standOwnerUid: string;
  completedReferralsCount: number;
  bonusPoints: number;
  lastCompletedOrderCode: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReferralClaim {
  orderCode: string;
  referralCode: string;
  standOwnerUid: string;
  bonusPoints: number;
  status: ReferralClaimStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GroupOrderStatus = 'open' | 'checked_out';

export interface GroupOrder {
  groupId: string;
  standOwnerUid: string;
  hostName: string;
  status: GroupOrderStatus;
  checkoutOrderCode: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupOrderItem {
  id: string;
  groupId: string;
  title: string;
  summary: string;
  unitPriceNaira: number;
  quantity: number;
  kind: 'combo' | 'custom';
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRating {
  orderCode: string;
  standOwnerUid: string;
  rating: number;
  comment: string;
  itemsSummary: string;
  createdAt?: unknown;
}

export interface PickupReminder {
  orderCode: string;
  pickupWindow: string;
  scheduledPickupIso: string;
  notifyAtIso: string;
  enabled: boolean;
  triggeredAtIso: string | null;
}

export interface BankAccountOption {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface PricelistPackPrices {
  small: number;
  medium: number;
  big: number;
}

export interface IndomiePricelistRow {
  id: string;
  sn: string;
  name: string;
  prices: PricelistPackPrices;
}

export interface GramSizePrices {
  g70: number;
  g100: number;
  g140: number;
}

export interface GramPricelistRow {
  id: string;
  sn: string;
  name: string;
  plain: GramSizePrices;
  garnished: GramSizePrices;
  diamondStirFry: GramSizePrices;
}

export interface MenuCatalogItem {
  id: string;
  sn?: string;
  category: 'spaghettini' | 'gizdodo' | 'attraction' | 'extra';
  name: string;
  description?: string;
  priceNaira: number;
}

export interface ToastBreadAddon {
  id: string;
  sn: string;
  name: string;
  priceNaira: number;
}

export interface SiteVisitRecord {
  sessionId: string;
  standOwnerUid: string;
  dateKey: string;
  hasOrdered: boolean;
  orderCode: string;
  entryRoute: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VendorMenu {
  id: string;
  title: string;
  subtitle: string;
  isActive: boolean;
  sortOrder: number;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VendorMenuItem {
  id: string;
  menuId: string;
  name: string;
  description: string;
  portionLabel: string;
  priceNaira: number;
  isActive: boolean;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DayOfWeekLabel =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export interface DailySpecial {
  id: string;
  dayOfWeek: number;
  dayLabel: DayOfWeekLabel;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  priceNaira: number;
  originalPriceNaira: number;
  imageUrl: string;
  isActive: boolean;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
