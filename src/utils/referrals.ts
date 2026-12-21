const MY_REFERRAL_CODE_KEY = 'ui_indomie_my_referral_code_v1';
const PENDING_REFERRAL_CODE_KEY = 'ui_indomie_pending_referral_v1';
const CLAIMED_REFERRAL_KEY = 'ui_indomie_claimed_referral_v1';

export const REFERRAL_BONUS_POINTS = 50;
export const REFERRAL_UPDATED_EVENT = 'ui-referral-updated';

const CODE_REGEX = /^[a-zA-Z0-9_-]{4,24}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function emitReferralUpdated(): void {
  try {
    window.dispatchEvent(new CustomEvent(REFERRAL_UPDATED_EVENT));
  } catch {
    // Ignore environments without CustomEvent
  }
}

function generateReferralCode(): string {
  const chars: string[] = [];
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(6);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      chars.push(ALPHABET[bytes[i] % ALPHABET.length]);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      chars.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
    }
  }
  return `REF-${chars.join('')}`;
}

export function getOrCreateMyReferralCode(): string {
  try {
    const existing = window.localStorage.getItem(MY_REFERRAL_CODE_KEY);
    if (existing && CODE_REGEX.test(existing)) {
      return existing;
    }
    const created = generateReferralCode();
    window.localStorage.setItem(MY_REFERRAL_CODE_KEY, created);
    return created;
  } catch {
    return generateReferralCode();
  }
}

export function buildReferralLink(referralCode: string): string {
  if (typeof window === 'undefined') {
    return `/?ref=${encodeURIComponent(referralCode)}#/book`;
  }
  const cleanOrigin = window.location.origin;
  return `${cleanOrigin}/?ref=${encodeURIComponent(referralCode)}#/book`;
}

export function extractReferralCodeFromLocation(): string | null {
  if (typeof window === 'undefined') return null;

  const searchCode = new URLSearchParams(window.location.search).get('ref')?.trim();
  if (searchCode && CODE_REGEX.test(searchCode)) {
    return searchCode;
  }

  const hash = window.location.hash || '';
  const qIndex = hash.indexOf('?');
  if (qIndex !== -1) {
    const hashQuery = hash.slice(qIndex + 1);
    const hashCode = new URLSearchParams(hashQuery).get('ref')?.trim();
    if (hashCode && CODE_REGEX.test(hashCode)) {
      return hashCode;
    }
  }

  return null;
}

export interface ClaimedReferralInfo {
  orderCode: string;
  referralCode: string;
  claimedAtIso: string;
}

export function getClaimedReferral(): ClaimedReferralInfo | null {
  try {
    const raw = window.localStorage.getItem(CLAIMED_REFERRAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClaimedReferralInfo>;
    if (
      typeof parsed.orderCode === 'string' &&
      typeof parsed.referralCode === 'string' &&
      CODE_REGEX.test(parsed.referralCode)
    ) {
      return {
        orderCode: parsed.orderCode,
        referralCode: parsed.referralCode,
        claimedAtIso: parsed.claimedAtIso || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getPendingReferralCode(savedOrdersCount: number): string | null {
  if (savedOrdersCount > 0) return null;
  if (getClaimedReferral()) return null;
  const ownCode = getOrCreateMyReferralCode();
  try {
    const stored = window.localStorage.getItem(PENDING_REFERRAL_CODE_KEY);
    if (!stored || !CODE_REGEX.test(stored) || stored === ownCode) {
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

export type ReferralCaptureStatus =
  | 'none'
  | 'applied'
  | 'self'
  | 'existing_customer'
  | 'already_claimed';

export function captureReferralFromLocation(savedOrdersCount: number): {
  status: ReferralCaptureStatus;
  code: string | null;
} {
  const code = extractReferralCodeFromLocation();
  if (!code) {
    return { status: 'none', code: null };
  }

  const ownCode = getOrCreateMyReferralCode();
  if (code === ownCode) {
    return { status: 'self', code };
  }

  if (getClaimedReferral()) {
    return { status: 'already_claimed', code };
  }

  if (savedOrdersCount > 0) {
    return { status: 'existing_customer', code };
  }

  try {
    window.localStorage.setItem(PENDING_REFERRAL_CODE_KEY, code);
    emitReferralUpdated();
  } catch {
    // Ignore storage errors
  }

  return { status: 'applied', code };
}

export function clearPendingReferralCode(): void {
  try {
    window.localStorage.removeItem(PENDING_REFERRAL_CODE_KEY);
    emitReferralUpdated();
  } catch {
    // Ignore storage errors
  }
}

export function markReferralOrderSubmitted(
  orderCode: string,
  referralCode: string
): void {
  try {
    const payload: ClaimedReferralInfo = {
      orderCode,
      referralCode,
      claimedAtIso: new Date().toISOString(),
    };
    window.localStorage.setItem(CLAIMED_REFERRAL_KEY, JSON.stringify(payload));
    window.localStorage.removeItem(PENDING_REFERRAL_CODE_KEY);
    emitReferralUpdated();
  } catch {
    // Ignore storage errors
  }
}
