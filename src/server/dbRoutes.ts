import crypto from 'crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import { getPgDb } from './pgStore.ts';
import { getSupabaseAdmin } from './supabase.ts';
import { getLocalDb } from './localStore.ts';
import { verifyVendorBearerToken } from './vendorAuth.ts';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_ORDER_CODE_RE = /^[a-zA-Z0-9_-]{4,24}$/;
const VALID_PHONE_RE = /^[0-9+\-\s]{7,20}$/;
const VALID_DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const VALID_ACCOUNT_NUM_RE = /^[0-9]{10}$/;

const VALID_STATUSES = new Set([
  'pending_transfer',
  'confirmed',
  'cooking',
  'ready',
  'completed',
  'cancelled',
]);

const VALID_DAYS = new Set([
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

function requireDb(_res: Response) {
  return (getPgDb() || getSupabaseAdmin() || getLocalDb()) as any;
}

function requireVendorAuth(req: Request, res: Response, next: NextFunction): void {
  const session = verifyVendorBearerToken(req);
  if (!session) {
    res.status(401).json({
      error: 'Please sign in with your phone number and PIN first.',
    });
    return;
  }
  next();
}

function cleanString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function mapStandConfig(row: Record<string, unknown>) {
  return {
    standName: String(row.stand_name || ''),
    campusLocation: String(row.campus_location || ''),
    isOpen: Boolean(row.is_open),
    prepTimeMinutes: Number(row.prep_time_minutes || 15),
    bankName: String(row.bank_name || ''),
    accountNumber: String(row.account_number || ''),
    accountName: String(row.account_name || ''),
    useExternalBookingLink: Boolean(row.use_external_booking_link),
    externalBookingUrl: String(row.external_booking_url || ''),
    ownerUid: String(row.owner_uid || 'vendor'),
    updatedAt: row.updated_at || null,
  };
}

function mapOrder(row: Record<string, unknown>) {
  return {
    id: String(row.order_code || ''),
    orderCode: String(row.order_code || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    fulfillmentType: row.fulfillment_type === 'delivery' ? 'delivery' : 'pickup',
    campusSpot: String(row.campus_spot || ''),
    pickupWindow: String(row.pickup_window || ''),
    itemsSummary: Array.isArray(row.items_summary) ? row.items_summary : [],
    totalAmountNaira: Number(row.total_amount_naira || 0),
    status: String(row.status || 'pending_transfer'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapOrderContact(row: Record<string, unknown>) {
  return {
    orderCode: String(row.order_code || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    customerName: String(row.customer_name || ''),
    customerPhone: String(row.customer_phone || ''),
    transferSenderName: String(row.transfer_sender_name || ''),
    transferNote: String(row.transfer_note || ''),
    createdAt: row.created_at || null,
  };
}

function mapSpecial(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    description: String(row.description || ''),
    tag: String(row.tag || ''),
    priceNaira: Number(row.price_naira || 0),
    isActive: Boolean(row.is_active),
    ownerUid: String(row.owner_uid || 'vendor'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapDailySpecial(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    dayOfWeek: Number(row.day_of_week || 0),
    dayLabel: String(row.day_label || 'Sunday'),
    title: String(row.title || ''),
    subtitle: String(row.subtitle || ''),
    description: String(row.description || ''),
    badge: String(row.badge || ''),
    priceNaira: Number(row.price_naira || 0),
    originalPriceNaira: Number(row.original_price_naira || 0),
    imageUrl: String(row.image_url || ''),
    isActive: Boolean(row.is_active),
    ownerUid: String(row.owner_uid || 'vendor'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapVendorMenu(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    subtitle: String(row.subtitle || ''),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order || 0),
    ownerUid: String(row.owner_uid || 'vendor'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapVendorMenuItem(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    menuId: String(row.menu_id || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
    portionLabel: String(row.portion_label || ''),
    priceNaira: Number(row.price_naira || 0),
    isActive: Boolean(row.is_active),
    ownerUid: String(row.owner_uid || 'vendor'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapReferral(row: Record<string, unknown>) {
  return {
    referralCode: String(row.referral_code || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    completedReferralsCount: Number(row.completed_referrals_count || 0),
    bonusPoints: Number(row.bonus_points || 0),
    lastCompletedOrderCode: String(row.last_completed_order_code || ''),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapReferralClaim(row: Record<string, unknown>) {
  return {
    orderCode: String(row.order_code || ''),
    referralCode: String(row.referral_code || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    bonusPoints: Number(row.bonus_points || 50),
    status: String(row.status || 'pending'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapGroupOrder(row: Record<string, unknown>) {
  return {
    groupId: String(row.group_id || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    hostName: String(row.host_name || ''),
    status: row.status === 'checked_out' ? 'checked_out' : 'open',
    checkoutOrderCode: String(row.checkout_order_code || ''),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapGroupOrderItem(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    groupId: String(row.group_id || ''),
    title: String(row.title || ''),
    summary: String(row.summary || ''),
    unitPriceNaira: Number(row.unit_price_naira || 0),
    quantity: Number(row.quantity || 1),
    kind: row.kind === 'custom' ? 'custom' : 'combo',
    addedBy: String(row.added_by || ''),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapOrderRating(row: Record<string, unknown>) {
  return {
    orderCode: String(row.order_code || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    rating: Number(row.rating || 5),
    comment: String(row.comment || ''),
    itemsSummary: String(row.items_summary || ''),
    createdAt: row.created_at || null,
  };
}

function mapSiteVisit(row: Record<string, unknown>) {
  return {
    sessionId: String(row.session_id || ''),
    standOwnerUid: String(row.stand_owner_uid || 'vendor'),
    dateKey: String(row.date_key || ''),
    hasOrdered: Boolean(row.has_ordered),
    orderCode: String(row.order_code || ''),
    entryRoute: String(row.entry_route || 'landing'),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function handleServerError(res: Response, label: string, err: unknown): void {
  console.error(`[dbRoutes] ${label}:`, err);
  res.status(500).json({ error: 'Database request failed. Please try again.' });
}

export function registerDbRoutes(app: Express): void {
  // ---------------- PUBLIC STOREFRONT & CUSTOMER ROUTES ----------------

  app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    try {
      const [configRes, specialsRes, dailyRes, menusRes, itemsRes] = await Promise.all([
        supabase.from('stand_config').select('*').eq('id', 'main').maybeSingle(),
        supabase.from('specials').select('*').eq('is_active', true).order('created_at', { ascending: false }),
        supabase.from('daily_specials').select('*').eq('is_active', true).order('day_of_week', { ascending: true }),
        supabase.from('vendor_menus').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('vendor_menu_items').select('*').eq('is_active', true).order('created_at', { ascending: true }),
      ]);

      const firstErr =
        configRes.error || specialsRes.error || dailyRes.error || menusRes.error || itemsRes.error;
      if (firstErr) {
        handleServerError(res, 'public/bootstrap', firstErr);
        return;
      }

      res.json({
        standConfig: configRes.data ? mapStandConfig(configRes.data) : null,
        specials: (specialsRes.data || []).map(mapSpecial),
        dailySpecials: (dailyRes.data || []).map(mapDailySpecial),
        vendorMenus: (menusRes.data || []).map(mapVendorMenu),
        vendorMenuItems: (itemsRes.data || []).map(mapVendorMenuItem),
      });
    } catch (err) {
      handleServerError(res, 'public/bootstrap', err);
    }
  });

  app.get('/api/public/orders/:orderCode', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const orderCode = cleanString(req.params.orderCode, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(orderCode)) {
      res.status(400).json({ error: 'Invalid order code.' });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('order_code', orderCode)
        .maybeSingle();
      if (error) {
        handleServerError(res, 'public/orders/get', error);
        return;
      }
      if (!data) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ order: mapOrder(data) });
    } catch (err) {
      handleServerError(res, 'public/orders/get', err);
    }
  });

  app.post('/api/public/orders', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;

    const body = req.body as Record<string, unknown>;
    const orderCode = cleanString(body?.orderCode, 24).toUpperCase();
    const fulfillmentType = body?.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
    const campusSpot = cleanString(body?.campusSpot, 100);
    const pickupWindow = cleanString(body?.pickupWindow, 60);
    const itemsSummaryRaw = Array.isArray(body?.itemsSummary) ? body.itemsSummary : [];
    const itemsSummary = itemsSummaryRaw
      .filter((x): x is string => typeof x === 'string' && x.trim().length >= 2)
      .slice(0, 15)
      .map((s) => s.trim().slice(0, 240));
    const totalAmountNaira = Number(body?.totalAmountNaira);
    const itemCount = Math.min(50, Math.max(1, Math.round(Number(body?.itemCount) || itemsSummary.length || 1)));
    const customerName = cleanString(body?.customerName, 80);
    const customerPhone = cleanString(body?.customerPhone, 20);
    const transferSenderName = cleanString(body?.transferSenderName, 80);
    const transferNote = cleanString(body?.transferNote, 200);
    const referralCode = cleanString(body?.referralCode, 24).toUpperCase();
    const groupId = cleanString(body?.groupId, 24).toUpperCase();
    const visitSessionId = cleanString(body?.visitSessionId, 64);
    const visitDateKey = cleanString(body?.visitDateKey, 10);

    if (
      !VALID_ORDER_CODE_RE.test(orderCode) ||
      campusSpot.length < 2 ||
      pickupWindow.length < 2 ||
      itemsSummary.length === 0 ||
      !Number.isFinite(totalAmountNaira) ||
      totalAmountNaira < 100 ||
      totalAmountNaira > 500000 ||
      customerName.length < 2 ||
      !VALID_PHONE_RE.test(customerPhone) ||
      transferSenderName.length < 2
    ) {
      res.status(400).json({ error: 'Please fill in all order and transfer details correctly.' });
      return;
    }

    const nowIso = new Date().toISOString();
    try {
      const { error: orderErr } = await supabase.from('orders').insert({
        order_code: orderCode,
        stand_owner_uid: 'vendor',
        fulfillment_type: fulfillmentType,
        campus_spot: campusSpot,
        pickup_window: pickupWindow,
        items_summary: itemsSummary,
        total_amount_naira: totalAmountNaira,
        status: 'pending_transfer',
        created_at: nowIso,
        updated_at: nowIso,
      });
      if (orderErr) {
        if (orderErr.code === '23505') {
          res.status(409).json({ error: 'That order code already exists. Please try submitting again.' });
          return;
        }
        handleServerError(res, 'public/orders/insert', orderErr);
        return;
      }

      const [contactRes, statusRes] = await Promise.all([
        supabase.from('order_contacts').insert({
          order_code: orderCode,
          stand_owner_uid: 'vendor',
          customer_name: customerName,
          customer_phone: customerPhone,
          transfer_sender_name: transferSenderName,
          transfer_note: transferNote,
          created_at: nowIso,
        }),
        supabase.from('order_status').insert({
          order_code: orderCode,
          stand_owner_uid: 'vendor',
          status: 'pending_transfer',
          total_amount_naira: totalAmountNaira,
          item_count: itemCount,
          fulfillment_type: fulfillmentType,
          pickup_window: pickupWindow,
          updated_at: nowIso,
        }),
      ]);

      if (contactRes.error || statusRes.error) {
        await supabase.from('orders').delete().eq('order_code', orderCode);
        handleServerError(res, 'public/orders/child-insert', contactRes.error || statusRes.error);
        return;
      }

      if (referralCode && VALID_ORDER_CODE_RE.test(referralCode)) {
        await supabase.from('referral_claims').insert({
          order_code: orderCode,
          referral_code: referralCode,
          stand_owner_uid: 'vendor',
          bonus_points: 50,
          status: 'pending',
          created_at: nowIso,
          updated_at: nowIso,
        });
      }

      if (groupId && VALID_ORDER_CODE_RE.test(groupId)) {
        await supabase
          .from('group_orders')
          .update({
            status: 'checked_out',
            checkout_order_code: orderCode,
            updated_at: nowIso,
          })
          .eq('group_id', groupId)
          .eq('status', 'open');
      }

      if (visitSessionId && VALID_ID_RE.test(visitSessionId) && VALID_DATE_KEY_RE.test(visitDateKey)) {
        await supabase.from('site_visits').upsert(
          {
            session_id: visitSessionId,
            stand_owner_uid: 'vendor',
            date_key: visitDateKey,
            has_ordered: true,
            order_code: orderCode,
            entry_route: 'book',
            updated_at: nowIso,
          },
          { onConflict: 'session_id' }
        );
      }

      res.status(201).json({
        order: {
          id: orderCode,
          orderCode,
          standOwnerUid: 'vendor',
          fulfillmentType,
          campusSpot,
          pickupWindow,
          itemsSummary,
          totalAmountNaira,
          status: 'pending_transfer',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      });
    } catch (err) {
      handleServerError(res, 'public/orders/create', err);
    }
  });

  app.get('/api/public/orders/:orderCode/rating', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const orderCode = cleanString(req.params.orderCode, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(orderCode)) {
      res.status(400).json({ error: 'Invalid order code.' });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('order_ratings')
        .select('*')
        .eq('order_code', orderCode)
        .maybeSingle();
      if (error) {
        handleServerError(res, 'public/ratings/get', error);
        return;
      }
      res.json({ rating: data ? mapOrderRating(data) : null });
    } catch (err) {
      handleServerError(res, 'public/ratings/get', err);
    }
  });

  app.post('/api/public/orders/:orderCode/rating', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const orderCode = cleanString(req.params.orderCode, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(orderCode)) {
      res.status(400).json({ error: 'Invalid order code.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const ratingNum = Math.round(Number(body?.rating));
    const comment = cleanString(body?.comment, 240);
    const itemsSummary = cleanString(body?.itemsSummary, 240) || 'Indomie Bowl';
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    try {
      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .select('status')
        .eq('order_code', orderCode)
        .maybeSingle();
      if (orderErr) {
        handleServerError(res, 'public/ratings/check-order', orderErr);
        return;
      }
      if (!orderRow || orderRow.status !== 'completed') {
        res.status(409).json({ error: 'You can only rate an order after it is completed.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from('order_ratings').insert({
        order_code: orderCode,
        stand_owner_uid: 'vendor',
        rating: ratingNum,
        comment,
        items_summary: itemsSummary,
        created_at: nowIso,
      });
      if (error) {
        if (error.code === '23505') {
          res.status(409).json({ error: 'This order has already been rated.' });
          return;
        }
        handleServerError(res, 'public/ratings/create', error);
        return;
      }
      res.status(201).json({
        rating: {
          orderCode,
          standOwnerUid: 'vendor',
          rating: ratingNum,
          comment,
          itemsSummary,
          createdAt: nowIso,
        },
      });
    } catch (err) {
      handleServerError(res, 'public/ratings/create', err);
    }
  });

  app.get('/api/public/referrals/:referralCode', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const referralCode = cleanString(req.params.referralCode, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(referralCode)) {
      res.status(400).json({ error: 'Invalid referral code.' });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('referral_code', referralCode)
        .maybeSingle();
      if (error) {
        handleServerError(res, 'public/referrals/get', error);
        return;
      }
      res.json({ referral: data ? mapReferral(data) : null });
    } catch (err) {
      handleServerError(res, 'public/referrals/get', err);
    }
  });

  app.get('/api/public/referral-claims/:orderCode', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const orderCode = cleanString(req.params.orderCode, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(orderCode)) {
      res.status(400).json({ error: 'Invalid order code.' });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('referral_claims')
        .select('*')
        .eq('order_code', orderCode)
        .maybeSingle();
      if (error) {
        handleServerError(res, 'public/referral-claims/get', error);
        return;
      }
      res.json({ claim: data ? mapReferralClaim(data) : null });
    } catch (err) {
      handleServerError(res, 'public/referral-claims/get', err);
    }
  });

  app.post('/api/public/group-orders', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as {
      groupId?: unknown;
      hostName?: unknown;
      initialItems?: unknown[];
    };
    const groupId = cleanString(body?.groupId, 24).toUpperCase();
    const hostName = cleanString(body?.hostName, 80);
    if (!VALID_ORDER_CODE_RE.test(groupId) || hostName.length < 2) {
      res.status(400).json({ error: 'Provide a valid group ID and host name.' });
      return;
    }
    const nowIso = new Date().toISOString();
    try {
      const { error } = await supabase.from('group_orders').insert({
        group_id: groupId,
        stand_owner_uid: 'vendor',
        host_name: hostName,
        status: 'open',
        checkout_order_code: '',
        created_at: nowIso,
        updated_at: nowIso,
      });
      if (error) {
        handleServerError(res, 'public/group-orders/create', error);
        return;
      }
      const items = Array.isArray(body?.initialItems) ? body.initialItems.slice(0, 20) : [];
      for (const raw of items) {
        const it = raw as Record<string, unknown>;
        const id = cleanString(it?.id, 64);
        const title = cleanString(it?.title, 120);
        const summary = cleanString(it?.summary, 260);
        const unitPriceNaira = Number(it?.unitPriceNaira);
        const quantity = Math.min(20, Math.max(1, Math.round(Number(it?.quantity) || 1)));
        const kind = it?.kind === 'custom' ? 'custom' : 'combo';
        const addedBy = cleanString(it?.addedBy, 40) || hostName.slice(0, 40);
        if (
          VALID_ID_RE.test(id) &&
          title.length >= 2 &&
          summary.length >= 2 &&
          Number.isFinite(unitPriceNaira) &&
          unitPriceNaira >= 100 &&
          unitPriceNaira <= 200000
        ) {
          await supabase.from('group_order_items').insert({
            id,
            group_id: groupId,
            title,
            summary,
            unit_price_naira: unitPriceNaira,
            quantity,
            kind,
            added_by: addedBy,
            created_at: nowIso,
            updated_at: nowIso,
          });
        }
      }
      res.status(201).json({
        groupOrder: {
          groupId,
          standOwnerUid: 'vendor',
          hostName,
          status: 'open',
          checkoutOrderCode: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      });
    } catch (err) {
      handleServerError(res, 'public/group-orders/create', err);
    }
  });

  app.get('/api/public/group-orders/:groupId', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const groupId = cleanString(req.params.groupId, 24).toUpperCase();
    if (!VALID_ORDER_CODE_RE.test(groupId)) {
      res.status(400).json({ error: 'Invalid group order ID.' });
      return;
    }
    try {
      const [groupRes, itemsRes] = await Promise.all([
        supabase.from('group_orders').select('*').eq('group_id', groupId).maybeSingle(),
        supabase.from('group_order_items').select('*').eq('group_id', groupId).order('created_at', { ascending: true }),
      ]);
      if (groupRes.error || itemsRes.error) {
        handleServerError(res, 'public/group-orders/get', groupRes.error || itemsRes.error);
        return;
      }
      if (!groupRes.data) {
        res.status(404).json({ error: 'Group order not found.' });
        return;
      }
      res.json({
        groupOrder: mapGroupOrder(groupRes.data),
        items: (itemsRes.data || []).map(mapGroupOrderItem),
      });
    } catch (err) {
      handleServerError(res, 'public/group-orders/get', err);
    }
  });

  app.post('/api/public/group-orders/:groupId/items', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const groupId = cleanString(req.params.groupId, 24).toUpperCase();
    const body = req.body as Record<string, unknown>;
    const id = cleanString(body?.id, 64) || `gi_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const title = cleanString(body?.title, 120);
    const summary = cleanString(body?.summary, 260);
    const unitPriceNaira = Number(body?.unitPriceNaira);
    const quantity = Math.min(20, Math.max(1, Math.round(Number(body?.quantity) || 1)));
    const kind = body?.kind === 'custom' ? 'custom' : 'combo';
    const addedBy = cleanString(body?.addedBy, 40) || 'Friend';

    if (
      !VALID_ORDER_CODE_RE.test(groupId) ||
      !VALID_ID_RE.test(id) ||
      title.length < 2 ||
      summary.length < 2 ||
      !Number.isFinite(unitPriceNaira) ||
      unitPriceNaira < 100 ||
      unitPriceNaira > 200000
    ) {
      res.status(400).json({ error: 'Invalid group item details.' });
      return;
    }

    try {
      const { data: groupRow } = await supabase
        .from('group_orders')
        .select('status')
        .eq('group_id', groupId)
        .maybeSingle();
      if (!groupRow || groupRow.status !== 'open') {
        res.status(409).json({ error: 'This group order is already closed.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('group_order_items')
        .insert({
          id,
          group_id: groupId,
          title,
          summary,
          unit_price_naira: unitPriceNaira,
          quantity,
          kind,
          added_by: addedBy,
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'public/group-orders/add-item', error);
        return;
      }
      res.status(201).json({ item: mapGroupOrderItem(data) });
    } catch (err) {
      handleServerError(res, 'public/group-orders/add-item', err);
    }
  });

  app.patch('/api/public/group-orders/:groupId/items/:itemId', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const groupId = cleanString(req.params.groupId, 24).toUpperCase();
    const itemId = cleanString(req.params.itemId, 64);
    const quantity = Math.min(20, Math.max(1, Math.round(Number((req.body as { quantity?: unknown })?.quantity) || 1)));
    if (!VALID_ORDER_CODE_RE.test(groupId) || !VALID_ID_RE.test(itemId)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    try {
      const { data: groupRow } = await supabase
        .from('group_orders')
        .select('status')
        .eq('group_id', groupId)
        .maybeSingle();
      if (!groupRow || groupRow.status !== 'open') {
        res.status(409).json({ error: 'This group order is already closed.' });
        return;
      }
      const { error } = await supabase
        .from('group_order_items')
        .update({ quantity, updated_at: new Date().toISOString() })
        .eq('id', itemId)
        .eq('group_id', groupId);
      if (error) {
        handleServerError(res, 'public/group-orders/update-item', error);
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'public/group-orders/update-item', err);
    }
  });

  app.delete('/api/public/group-orders/:groupId/items/:itemId', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const groupId = cleanString(req.params.groupId, 24).toUpperCase();
    const itemId = cleanString(req.params.itemId, 64);
    if (!VALID_ORDER_CODE_RE.test(groupId) || !VALID_ID_RE.test(itemId)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    try {
      const { data: groupRow } = await supabase
        .from('group_orders')
        .select('status')
        .eq('group_id', groupId)
        .maybeSingle();
      if (!groupRow || groupRow.status !== 'open') {
        res.status(409).json({ error: 'This group order is already closed.' });
        return;
      }
      const { error } = await supabase
        .from('group_order_items')
        .delete()
        .eq('id', itemId)
        .eq('group_id', groupId);
      if (error) {
        handleServerError(res, 'public/group-orders/delete-item', error);
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'public/group-orders/delete-item', err);
    }
  });

  app.post('/api/public/site-visits', async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as Record<string, unknown>;
    const sessionId = cleanString(body?.sessionId, 64);
    const dateKey = cleanString(body?.dateKey, 10);
    const entryRoute = cleanString(body?.entryRoute, 40).replace(/[^a-zA-Z0-9_-]/g, '') || 'landing';
    if (!VALID_ID_RE.test(sessionId) || !VALID_DATE_KEY_RE.test(dateKey)) {
      res.status(400).json({ error: 'Invalid visit payload.' });
      return;
    }
    try {
      const nowIso = new Date().toISOString();
      await supabase.from('site_visits').upsert(
        {
          session_id: sessionId,
          stand_owner_uid: 'vendor',
          date_key: dateKey,
          has_ordered: false,
          order_code: '',
          entry_route: entryRoute,
          created_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'session_id', ignoreDuplicates: true }
      );
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'public/site-visits', err);
    }
  });

  // ---------------- VENDOR-PROTECTED ROUTES (Phone + PIN Bearer Token) ----------------

  app.get('/api/vendor/dashboard-data', requireVendorAuth, async (_req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    try {
      const [
        configRes,
        ordersRes,
        contactsRes,
        specialsRes,
        ratingsRes,
        visitsRes,
        menusRes,
        itemsRes,
        dailyRes,
      ] = await Promise.all([
        supabase.from('stand_config').select('*').eq('id', 'main').maybeSingle(),
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
        supabase.from('order_contacts').select('*').limit(500),
        supabase.from('specials').select('*').order('created_at', { ascending: false }),
        supabase.from('order_ratings').select('*').order('created_at', { ascending: false }).limit(500),
        supabase.from('site_visits').select('*').limit(500),
        supabase.from('vendor_menus').select('*').order('sort_order', { ascending: true }),
        supabase.from('vendor_menu_items').select('*').order('created_at', { ascending: true }),
        supabase.from('daily_specials').select('*').order('day_of_week', { ascending: true }),
      ]);

      const firstErr =
        configRes.error ||
        ordersRes.error ||
        contactsRes.error ||
        specialsRes.error ||
        ratingsRes.error ||
        visitsRes.error ||
        menusRes.error ||
        itemsRes.error ||
        dailyRes.error;
      if (firstErr) {
        handleServerError(res, 'vendor/dashboard-data', firstErr);
        return;
      }

      const contactsByCode: Record<string, ReturnType<typeof mapOrderContact>> = {};
      for (const row of contactsRes.data || []) {
        const mapped = mapOrderContact(row);
        contactsByCode[mapped.orderCode] = mapped;
      }

      res.json({
        standConfig: configRes.data ? mapStandConfig(configRes.data) : null,
        orders: (ordersRes.data || []).map(mapOrder),
        contactsByCode,
        specials: (specialsRes.data || []).map(mapSpecial),
        ratings: (ratingsRes.data || []).map(mapOrderRating),
        siteVisits: (visitsRes.data || []).map(mapSiteVisit),
        vendorMenus: (menusRes.data || []).map(mapVendorMenu),
        vendorMenuItems: (itemsRes.data || []).map(mapVendorMenuItem),
        dailySpecials: (dailyRes.data || []).map(mapDailySpecial),
      });
    } catch (err) {
      handleServerError(res, 'vendor/dashboard-data', err);
    }
  });

  app.patch(
    '/api/vendor/orders/:orderCode/status',
    requireVendorAuth,
    async (req: Request, res: Response) => {
      const supabase = requireDb(res);
      if (!supabase) return;
      const orderCode = cleanString(req.params.orderCode, 24).toUpperCase();
      const nextStatus = cleanString((req.body as { status?: unknown })?.status, 30);
      if (!VALID_ORDER_CODE_RE.test(orderCode) || !VALID_STATUSES.has(nextStatus)) {
        res.status(400).json({ error: 'Invalid order code or status.' });
        return;
      }
      const nowIso = new Date().toISOString();
      try {
        const [orderUpd, statusUpd] = await Promise.all([
          supabase
            .from('orders')
            .update({ status: nextStatus, updated_at: nowIso })
            .eq('order_code', orderCode),
          supabase
            .from('order_status')
            .update({ status: nextStatus, updated_at: nowIso })
            .eq('order_code', orderCode),
        ]);
        if (orderUpd.error || statusUpd.error) {
          handleServerError(res, 'vendor/orders/status', orderUpd.error || statusUpd.error);
          return;
        }

        if (nextStatus === 'completed' || nextStatus === 'cancelled') {
          const { data: claim } = await supabase
            .from('referral_claims')
            .select('*')
            .eq('order_code', orderCode)
            .maybeSingle();
          if (claim && claim.status === 'pending') {
            if (nextStatus === 'completed') {
              await supabase
                .from('referral_claims')
                .update({ status: 'awarded', updated_at: nowIso })
                .eq('order_code', orderCode);
              const { data: refRow } = await supabase
                .from('referrals')
                .select('*')
                .eq('referral_code', claim.referral_code)
                .maybeSingle();
              if (refRow) {
                await supabase
                  .from('referrals')
                  .update({
                    completed_referrals_count: Number(refRow.completed_referrals_count || 0) + 1,
                    bonus_points: Number(refRow.bonus_points || 0) + Number(claim.bonus_points || 50),
                    last_completed_order_code: orderCode,
                    updated_at: nowIso,
                  })
                  .eq('referral_code', claim.referral_code);
              } else {
                await supabase.from('referrals').insert({
                  referral_code: claim.referral_code,
                  stand_owner_uid: 'vendor',
                  completed_referrals_count: 1,
                  bonus_points: Number(claim.bonus_points || 50),
                  last_completed_order_code: orderCode,
                  created_at: nowIso,
                  updated_at: nowIso,
                });
              }
            } else {
              await supabase
                .from('referral_claims')
                .update({ status: 'cancelled', updated_at: nowIso })
                .eq('order_code', orderCode);
            }
          }
        }

        res.json({ ok: true, status: nextStatus, updatedAt: nowIso });
      } catch (err) {
        handleServerError(res, 'vendor/orders/status', err);
      }
    }
  );

  app.put('/api/vendor/stand-config', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as Record<string, unknown>;
    const standName = cleanString(body?.standName, 80);
    const campusLocation = cleanString(body?.campusLocation, 120);
    const isOpen = Boolean(body?.isOpen);
    const prepTimeMinutes = Math.min(120, Math.max(1, Math.round(Number(body?.prepTimeMinutes) || 15)));
    const bankName = cleanString(body?.bankName, 80);
    const accountNumber = cleanString(body?.accountNumber, 10);
    const accountName = cleanString(body?.accountName, 100);
    const useExternalBookingLink = Boolean(body?.useExternalBookingLink);
    const externalBookingUrl = cleanString(body?.externalBookingUrl, 300);

    if (
      standName.length < 2 ||
      campusLocation.length < 3 ||
      bankName.length < 2 ||
      !VALID_ACCOUNT_NUM_RE.test(accountNumber) ||
      accountName.length < 2
    ) {
      res.status(400).json({ error: 'Please enter valid shop and 10-digit bank account details.' });
      return;
    }

    const nowIso = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('stand_config')
        .upsert(
          {
            id: 'main',
            stand_name: standName,
            campus_location: campusLocation,
            is_open: isOpen,
            prep_time_minutes: prepTimeMinutes,
            bank_name: bankName,
            account_number: accountNumber,
            account_name: accountName,
            use_external_booking_link: useExternalBookingLink,
            external_booking_url: externalBookingUrl,
            owner_uid: 'vendor',
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/stand-config', error);
        return;
      }
      res.json({ standConfig: mapStandConfig(data) });
    } catch (err) {
      handleServerError(res, 'vendor/stand-config', err);
    }
  });

  // Specials CRUD
  app.post('/api/vendor/specials', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as Record<string, unknown>;
    const title = cleanString(body?.title, 80);
    const description = cleanString(body?.description, 200);
    const tag = cleanString(body?.tag, 40) || 'Special';
    const priceNaira = Number(body?.priceNaira);
    const isActive = body?.isActive !== false;
    if (title.length < 2 || description.length < 4 || !Number.isFinite(priceNaira) || priceNaira < 50 || priceNaira > 50000) {
      res.status(400).json({ error: 'Enter a valid title, description, and price (₦50–₦50,000).' });
      return;
    }
    const id = `sp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('specials')
        .insert({
          id,
          title,
          description,
          tag,
          price_naira: priceNaira,
          is_active: isActive,
          owner_uid: 'vendor',
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/specials/create', error);
        return;
      }
      res.status(201).json({ special: mapSpecial(data) });
    } catch (err) {
      handleServerError(res, 'vendor/specials/create', err);
    }
  });

  app.patch('/api/vendor/specials/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 128);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid special ID.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
    if (typeof body.title === 'string') updates.title = cleanString(body.title, 80);
    if (typeof body.description === 'string') updates.description = cleanString(body.description, 200);
    if (typeof body.tag === 'string') updates.tag = cleanString(body.tag, 40);
    if (typeof body.priceNaira === 'number' && body.priceNaira >= 50 && body.priceNaira <= 50000) {
      updates.price_naira = body.priceNaira;
    }
    try {
      const { data, error } = await supabase.from('specials').update(updates).eq('id', id).select('*').single();
      if (error) {
        handleServerError(res, 'vendor/specials/update', error);
        return;
      }
      res.json({ special: mapSpecial(data) });
    } catch (err) {
      handleServerError(res, 'vendor/specials/update', err);
    }
  });

  app.delete('/api/vendor/specials/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 128);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid special ID.' });
      return;
    }
    try {
      const { error } = await supabase.from('specials').delete().eq('id', id);
      if (error) {
        handleServerError(res, 'vendor/specials/delete', error);
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'vendor/specials/delete', err);
    }
  });

  // Daily Specials
  app.post('/api/vendor/daily-specials/seed', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const presets = Array.isArray((req.body as { presets?: unknown[] })?.presets)
      ? (req.body as { presets: Record<string, unknown>[] }).presets.slice(0, 7)
      : [];
    const nowIso = new Date().toISOString();
    try {
      const rows = presets
        .map((p) => {
          const id = cleanString(p.id, 64);
          const dayOfWeek = Math.round(Number(p.dayOfWeek));
          const dayLabel = cleanString(p.dayLabel, 20);
          const title = cleanString(p.title, 80);
          const subtitle = cleanString(p.subtitle, 140);
          const description = cleanString(p.description, 240);
          const badge = cleanString(p.badge, 40) || 'Today';
          const priceNaira = Number(p.priceNaira);
          const originalPriceNaira = Math.max(0, Number(p.originalPriceNaira) || 0);
          const imageUrl = cleanString(p.imageUrl, 300);
          if (
            !VALID_ID_RE.test(id) ||
            dayOfWeek < 0 ||
            dayOfWeek > 6 ||
            !VALID_DAYS.has(dayLabel) ||
            title.length < 2 ||
            description.length < 4 ||
            !Number.isFinite(priceNaira) ||
            priceNaira < 50
          ) {
            return null;
          }
          return {
            id,
            day_of_week: dayOfWeek,
            day_label: dayLabel,
            title,
            subtitle,
            description,
            badge,
            price_naira: priceNaira,
            original_price_naira: originalPriceNaira,
            image_url: imageUrl,
            is_active: p.isActive !== false,
            owner_uid: 'vendor',
            created_at: nowIso,
            updated_at: nowIso,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (rows.length > 0) {
        const { error } = await supabase.from('daily_specials').upsert(rows, { onConflict: 'id' });
        if (error) {
          handleServerError(res, 'vendor/daily-specials/seed', error);
          return;
        }
      }
      const { data } = await supabase.from('daily_specials').select('*').order('day_of_week', { ascending: true });
      res.json({ dailySpecials: (data || []).map(mapDailySpecial) });
    } catch (err) {
      handleServerError(res, 'vendor/daily-specials/seed', err);
    }
  });

  app.put('/api/vendor/daily-specials/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const dayOfWeek = Math.round(Number(body?.dayOfWeek));
    const dayLabel = cleanString(body?.dayLabel, 20);
    const title = cleanString(body?.title, 80);
    const subtitle = cleanString(body?.subtitle, 140);
    const description = cleanString(body?.description, 240);
    const badge = cleanString(body?.badge, 40) || 'Today';
    const priceNaira = Number(body?.priceNaira);
    const originalPriceNaira = Math.max(0, Number(body?.originalPriceNaira) || 0);
    const imageUrl = cleanString(body?.imageUrl, 300);
    const isActive = body?.isActive !== false;
    if (
      !VALID_ID_RE.test(id) ||
      dayOfWeek < 0 ||
      dayOfWeek > 6 ||
      !VALID_DAYS.has(dayLabel) ||
      title.length < 2 ||
      description.length < 4 ||
      !Number.isFinite(priceNaira) ||
      priceNaira < 50 ||
      priceNaira > 200000
    ) {
      res.status(400).json({ error: 'Enter valid daily special details.' });
      return;
    }
    const nowIso = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('daily_specials')
        .upsert(
          {
            id,
            day_of_week: dayOfWeek,
            day_label: dayLabel,
            title,
            subtitle,
            description,
            badge,
            price_naira: priceNaira,
            original_price_naira: originalPriceNaira,
            image_url: imageUrl,
            is_active: isActive,
            owner_uid: 'vendor',
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/daily-specials/put', error);
        return;
      }
      res.json({ dailySpecial: mapDailySpecial(data) });
    } catch (err) {
      handleServerError(res, 'vendor/daily-specials/put', err);
    }
  });

  app.patch('/api/vendor/daily-specials/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid daily special ID.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    try {
      const { data, error } = await supabase
        .from('daily_specials')
        .update({
          is_active: Boolean(body.isActive),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/daily-specials/patch', error);
        return;
      }
      res.json({ dailySpecial: mapDailySpecial(data) });
    } catch (err) {
      handleServerError(res, 'vendor/daily-specials/patch', err);
    }
  });

  // Vendor Menus CRUD
  app.post('/api/vendor/menus', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as Record<string, unknown>;
    const title = cleanString(body?.title, 80);
    const subtitle = cleanString(body?.subtitle, 160);
    const sortOrder = Math.min(1000, Math.max(0, Math.round(Number(body?.sortOrder) || 0)));
    if (title.length < 2) {
      res.status(400).json({ error: 'Menu title must be at least 2 characters.' });
      return;
    }
    const id = `vm_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('vendor_menus')
        .insert({
          id,
          title,
          subtitle,
          is_active: true,
          sort_order: sortOrder,
          owner_uid: 'vendor',
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/menus/create', error);
        return;
      }
      res.status(201).json({ menu: mapVendorMenu(data) });
    } catch (err) {
      handleServerError(res, 'vendor/menus/create', err);
    }
  });

  app.patch('/api/vendor/menus/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid menu ID.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
    if (typeof body.title === 'string') updates.title = cleanString(body.title, 80);
    if (typeof body.subtitle === 'string') updates.subtitle = cleanString(body.subtitle, 160);
    try {
      const { data, error } = await supabase.from('vendor_menus').update(updates).eq('id', id).select('*').single();
      if (error) {
        handleServerError(res, 'vendor/menus/update', error);
        return;
      }
      res.json({ menu: mapVendorMenu(data) });
    } catch (err) {
      handleServerError(res, 'vendor/menus/update', err);
    }
  });

  app.delete('/api/vendor/menus/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid menu ID.' });
      return;
    }
    try {
      const { error } = await supabase.from('vendor_menus').delete().eq('id', id);
      if (error) {
        handleServerError(res, 'vendor/menus/delete', error);
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'vendor/menus/delete', err);
    }
  });

  // Vendor Menu Items CRUD
  app.post('/api/vendor/menu-items', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const body = req.body as Record<string, unknown>;
    const menuId = cleanString(body?.menuId, 64);
    const name = cleanString(body?.name, 100);
    const description = cleanString(body?.description, 200);
    const portionLabel = cleanString(body?.portionLabel, 40);
    const priceNaira = Number(body?.priceNaira);
    if (
      !VALID_ID_RE.test(menuId) ||
      name.length < 2 ||
      !Number.isFinite(priceNaira) ||
      priceNaira < 50 ||
      priceNaira > 200000
    ) {
      res.status(400).json({ error: 'Enter a valid dish name and price (₦50–₦200,000).' });
      return;
    }
    const id = `vmi_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const nowIso = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('vendor_menu_items')
        .insert({
          id,
          menu_id: menuId,
          name,
          description,
          portion_label: portionLabel,
          price_naira: priceNaira,
          is_active: true,
          owner_uid: 'vendor',
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/menu-items/create', error);
        return;
      }
      res.status(201).json({ item: mapVendorMenuItem(data) });
    } catch (err) {
      handleServerError(res, 'vendor/menu-items/create', err);
    }
  });

  app.patch('/api/vendor/menu-items/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid menu item ID.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
    if (typeof body.name === 'string') updates.name = cleanString(body.name, 100);
    if (typeof body.description === 'string') updates.description = cleanString(body.description, 200);
    if (typeof body.portionLabel === 'string') updates.portion_label = cleanString(body.portionLabel, 40);
    if (typeof body.priceNaira === 'number' && body.priceNaira >= 50 && body.priceNaira <= 200000) {
      updates.price_naira = body.priceNaira;
    }
    try {
      const { data, error } = await supabase
        .from('vendor_menu_items')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) {
        handleServerError(res, 'vendor/menu-items/update', error);
        return;
      }
      res.json({ item: mapVendorMenuItem(data) });
    } catch (err) {
      handleServerError(res, 'vendor/menu-items/update', err);
    }
  });

  app.delete('/api/vendor/menu-items/:id', requireVendorAuth, async (req: Request, res: Response) => {
    const supabase = requireDb(res);
    if (!supabase) return;
    const id = cleanString(req.params.id, 64);
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid menu item ID.' });
      return;
    }
    try {
      const { error } = await supabase.from('vendor_menu_items').delete().eq('id', id);
      if (error) {
        handleServerError(res, 'vendor/menu-items/delete', error);
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleServerError(res, 'vendor/menu-items/delete', err);
    }
  });
}
