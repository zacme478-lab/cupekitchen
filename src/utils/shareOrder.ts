import { formatNaira } from '../data/menuData';

export interface ShareOrderPayload {
  orderCode: string;
  standName?: string;
  statusLabel: string;
  fulfillmentType: 'pickup' | 'delivery';
  campusSpot: string;
  pickupWindow: string;
  totalAmountNaira: number;
  itemsSummary: string[];
}

export interface ShareOrderResult {
  outcome: 'shared' | 'copied' | 'cancelled' | 'error';
  message: string;
}

export function buildOrderShareUrl(orderCode: string): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/#/book?track=${encodeURIComponent(orderCode)}`;
}

export async function shareOrderSummary(
  payload: ShareOrderPayload
): Promise<ShareOrderResult> {
  const standName = payload.standName || 'Diamond Cupid Kitchen';
  const shareUrl = buildOrderShareUrl(payload.orderCode);
  const previewItems = payload.itemsSummary.slice(0, 3).join(', ');
  const fulfillmentLabel =
    payload.fulfillmentType === 'pickup' ? 'Indomie Stand Carryout' : 'UI Hall Delivery';

  const summaryParts = [
    `Just ordered ${previewItems || 'a hot wok bowl'} from ${standName} (${payload.orderCode} · ${formatNaira(payload.totalAmountNaira)})!`,
    `Status: ${payload.statusLabel} · ${fulfillmentLabel} (${payload.campusSpot}, ${payload.pickupWindow}).`,
    'Track this bowl or place your own order:',
  ];
  const shareText = summaryParts.join('\n');

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: `${standName} — Order ${payload.orderCode}`,
        text: shareText,
        url: shareUrl,
      });
      return { outcome: 'shared', message: 'Order shared!' };
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { outcome: 'cancelled', message: '' };
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      return {
        outcome: 'copied',
        message: 'Order invite copied to clipboard!',
      };
    }
  } catch {
    // Fallback below
  }

  return {
    outcome: 'error',
    message: 'Unable to share on this browser.',
  };
}
