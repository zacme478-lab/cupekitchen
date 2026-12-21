import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Express, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const STORE_PATH = path.resolve(PROJECT_ROOT, '.vendor-pin-store.json');

export const VENDOR_PHONE_CANONICAL = '08141877743';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 5 * 60 * 1000;

// In-memory random fallback signing secret when VENDOR_SESSION_SECRET env var is unset
const IN_MEMORY_SIGNING_SECRET = crypto.randomBytes(32);

interface StoredVendorPinRecord {
  saltHex: string;
  hashHex: string;
  pinVersion: number;
  updatedAt: string;
}

interface VendorTokenPayload {
  sub: string;
  jti: string;
  pinVersion: number;
  iat: number;
  exp: number;
}

interface RateLimitState {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
}

const attemptTracker = new Map<string, RateLimitState>();
const revokedTokenJtis = new Set<string>();

function getSigningKey(): Buffer {
  const envSecret = process.env.VENDOR_SESSION_SECRET?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return IN_MEMORY_SIGNING_SECRET;
}

function getEnvPinOverride(): string | null {
  const raw = process.env.VENDOR_PIN?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function normalizeNigerianStandPhone(rawInput: string): string {
  const digits = rawInput.replace(/\D/g, '');
  if (digits.startsWith('234') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  if (digits.length === 10 && digits.startsWith('8')) {
    return `0${digits}`;
  }
  return digits;
}

function getExpectedVendorPhone(): string {
  return (
    normalizeNigerianStandPhone(process.env.VENDOR_PHONE?.trim() || '') ||
    VENDOR_PHONE_CANONICAL
  );
}

function isExpectedVendorPhone(rawPhone: unknown): boolean {
  if (typeof rawPhone !== 'string') return false;
  const normalizedInput = normalizeNigerianStandPhone(rawPhone);
  const expected = getExpectedVendorPhone();
  if (normalizedInput.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(normalizedInput, 'utf8'),
    Buffer.from(expected, 'utf8')
  );
}

function isValidPinFormat(rawPin: unknown): rawPin is string {
  return typeof rawPin === 'string' && /^\d{4,8}$/.test(rawPin.trim());
}

function readStoredPinRecord(): StoredVendorPinRecord | null {
  try {
    if (!fs.existsSync(STORE_PATH)) return null;
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredVendorPinRecord>;
    if (
      typeof parsed?.saltHex === 'string' &&
      typeof parsed?.hashHex === 'string' &&
      typeof parsed?.pinVersion === 'number' &&
      /^[0-9a-f]+$/i.test(parsed.saltHex) &&
      /^[0-9a-f]+$/i.test(parsed.hashHex)
    ) {
      return {
        saltHex: parsed.saltHex,
        hashHex: parsed.hashHex,
        pinVersion: parsed.pinVersion,
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
  } catch {
    // Corrupt or unreadable store treated as unconfigured
  }
  return null;
}

function writeStoredPinRecord(record: StoredVendorPinRecord): void {
  const serialized = JSON.stringify(record, null, 2);
  fs.writeFileSync(STORE_PATH, serialized, { encoding: 'utf8', mode: 0o600 });
}

function hashPinWithScrypt(pin: string): { saltHex: string; hashHex: string } {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(pin, salt, 64);
  return {
    saltHex: salt.toString('hex'),
    hashHex: derived.toString('hex'),
  };
}

function verifyPinAgainstStore(pin: string, record: StoredVendorPinRecord): boolean {
  try {
    const salt = Buffer.from(record.saltHex, 'hex');
    const expectedHash = Buffer.from(record.hashHex, 'hex');
    const candidateHash = crypto.scryptSync(pin, salt, expectedHash.length);
    if (candidateHash.length !== expectedHash.length) return false;
    return crypto.timingSafeEqual(candidateHash, expectedHash);
  } catch {
    return false;
  }
}

function verifyPinConstantTimeString(candidate: string, target: string): boolean {
  const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
  const targetDigest = crypto.createHash('sha256').update(target).digest();
  return crypto.timingSafeEqual(candidateDigest, targetDigest);
}

function getActivePinVersion(): number {
  if (getEnvPinOverride()) return 0;
  const stored = readStoredPinRecord();
  if (stored) return stored.pinVersion;
  return 0;
}

function signVendorToken(pinVersion: number): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: VendorTokenPayload = {
    sub: getExpectedVendorPhone(),
    jti: crypto.randomBytes(12).toString('hex'),
    pinVersion,
    iat: now,
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(encodedPayload)
    .digest('base64url');
  return {
    token: `${encodedPayload}.${sig}`,
    expiresAt,
  };
}

export function verifyVendorBearerToken(req: Request): VendorTokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<VendorTokenPayload>;

    if (
      payload.sub !== getExpectedVendorPhone() ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number' ||
      typeof payload.pinVersion !== 'number'
    ) {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    if (revokedTokenJtis.has(payload.jti)) return null;
    if (payload.pinVersion !== getActivePinVersion()) return null;

    return payload as VendorTokenPayload;
  } catch {
    return null;
  }
}

function getClientRateKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(key: string): number | null {
  const state = attemptTracker.get(key);
  if (!state) return null;
  const now = Date.now();
  if (state.lockedUntil > now) {
    return Math.ceil((state.lockedUntil - now) / 1000);
  }
  if (now - state.firstFailureAt > LOCKOUT_WINDOW_MS) {
    attemptTracker.delete(key);
  }
  return null;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const prev = attemptTracker.get(key);
  if (!prev || now - prev.firstFailureAt > LOCKOUT_WINDOW_MS) {
    attemptTracker.set(key, {
      failures: 1,
      firstFailureAt: now,
      lockedUntil: 0,
    });
    return;
  }
  const failures = prev.failures + 1;
  attemptTracker.set(key, {
    failures,
    firstFailureAt: prev.firstFailureAt,
    lockedUntil: failures >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : 0,
  });
}

function clearRateLimit(key: string): void {
  attemptTracker.delete(key);
}

export function registerVendorAuthRoutes(app: Express): void {
  app.get('/api/vendor/auth-status', (req: Request, res: Response) => {
    const envPin = getEnvPinOverride();
    const stored = readStoredPinRecord();
    const isConfigured = Boolean(envPin || stored);
    const verifiedSession = verifyVendorBearerToken(req);

    res.json({
      isConfigured,
      envOverrideActive: Boolean(envPin),
      authenticated: Boolean(verifiedSession),
    });
  });

  app.post('/api/vendor/bootstrap-pin', (req: Request, res: Response) => {
    if (getEnvPinOverride() || readStoredPinRecord()) {
      res.status(409).json({
        error: 'A PIN is already set. Sign in with your phone number and PIN.',
      });
      return;
    }

    const body = req.body as { phone?: unknown; pin?: unknown };
    if (!isExpectedVendorPhone(body?.phone)) {
      res.status(401).json({
        error: 'Wrong phone number. Enter the shop phone number.',
      });
      return;
    }
    if (!isValidPinFormat(body?.pin)) {
      res.status(400).json({
        error: 'PIN must be 4 to 8 numbers.',
      });
      return;
    }

    const pin = body.pin.trim();
    const { saltHex, hashHex } = hashPinWithScrypt(pin);
    const record: StoredVendorPinRecord = {
      saltHex,
      hashHex,
      pinVersion: 1,
      updatedAt: new Date().toISOString(),
    };
    writeStoredPinRecord(record);

    const { token, expiresAt } = signVendorToken(record.pinVersion);
    res.json({
      token,
      expiresAt,
      phone: getExpectedVendorPhone(),
    });
  });

  app.post('/api/vendor/login', (req: Request, res: Response) => {
    const rateKey = getClientRateKey(req);
    const retryAfterSec = checkRateLimit(rateKey);
    if (retryAfterSec !== null) {
      res.status(429).json({
        error: `Too many wrong tries. Try again in ${retryAfterSec}s.`,
      });
      return;
    }

    const envPin = getEnvPinOverride();
    const stored = readStoredPinRecord();
    if (!envPin && !stored) {
      res.status(409).json({
        error: 'No PIN is set yet. Create your PIN first.',
      });
      return;
    }

    const body = req.body as { phone?: unknown; pin?: unknown };
    if (!isExpectedVendorPhone(body?.phone)) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        error: 'Wrong phone number or PIN.',
      });
      return;
    }

    if (!isValidPinFormat(body?.pin)) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        error: 'Wrong phone number or PIN.',
      });
      return;
    }

    const candidatePin = body.pin.trim();
    const matches = envPin
      ? verifyPinConstantTimeString(candidatePin, envPin)
      : Boolean(stored && verifyPinAgainstStore(candidatePin, stored));

    if (!matches) {
      recordFailedAttempt(rateKey);
      res.status(401).json({
        error: 'Wrong phone number or PIN.',
      });
      return;
    }

    clearRateLimit(rateKey);
    const activeVersion = envPin ? 0 : stored ? stored.pinVersion : 0;
    const { token, expiresAt } = signVendorToken(activeVersion);
    res.json({
      token,
      expiresAt,
      phone: getExpectedVendorPhone(),
    });
  });

  app.post('/api/vendor/change-pin', (req: Request, res: Response) => {
    const session = verifyVendorBearerToken(req);
    if (!session) {
      res.status(401).json({
        error: 'Session expired. Please sign in with your phone number and PIN again.',
      });
      return;
    }

    const envPin = getEnvPinOverride();
    if (envPin) {
      res.status(409).json({
        error:
          'Your PIN is set in your server settings (VENDOR_PIN). Update it there and redeploy.',
      });
      return;
    }

    const stored = readStoredPinRecord();
    if (!stored) {
      res.status(409).json({
        error: 'No current PIN configured yet.',
      });
      return;
    }

    const body = req.body as { currentPin?: unknown; newPin?: unknown };
    if (
      typeof body?.currentPin !== 'string' ||
      body.currentPin.trim().length === 0 ||
      !isValidPinFormat(body?.newPin)
    ) {
      res.status(400).json({
        error: 'Enter your current PIN and a new 4 to 8 number PIN.',
      });
      return;
    }

    const currentPin = body.currentPin.trim();
    const newPin = body.newPin.trim();

    if (!verifyPinAgainstStore(currentPin, stored)) {
      res.status(401).json({
        error: 'Current PIN is wrong.',
      });
      return;
    }

    if (currentPin === newPin) {
      res.status(400).json({
        error: 'Pick a new PIN that is different from your current PIN.',
      });
      return;
    }

    const { saltHex, hashHex } = hashPinWithScrypt(newPin);
    const nextRecord: StoredVendorPinRecord = {
      saltHex,
      hashHex,
      pinVersion: stored.pinVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    writeStoredPinRecord(nextRecord);
    revokedTokenJtis.add(session.jti);

    const { token, expiresAt } = signVendorToken(nextRecord.pinVersion);
    res.json({
      token,
      expiresAt,
      phone: getExpectedVendorPhone(),
    });
  });

  app.post('/api/vendor/logout', (req: Request, res: Response) => {
    const session = verifyVendorBearerToken(req);
    if (session) {
      revokedTokenJtis.add(session.jti);
    }
    res.json({ ok: true });
  });
}
