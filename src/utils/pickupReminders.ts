import { PickupReminder } from '../types/stand';

const STORAGE_KEY = 'ui_indomie_pickup_reminders_v1';
export const PICKUP_REMINDERS_UPDATED_EVENT = 'ui-pickup-reminders-updated';
export const REMINDER_LEAD_MINUTES = 5;

function emitRemindersUpdated() {
  try {
    window.dispatchEvent(new CustomEvent(PICKUP_REMINDERS_UPDATED_EVENT));
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function getPickupReminders(): Record<string, PickupReminder> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, PickupReminder>;
  } catch {
    return {};
  }
}

function savePickupReminders(map: Record<string, PickupReminder>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    emitRemindersUpdated();
  } catch {
    // Ignore localStorage quota/privacy errors
  }
}

/**
 * Computes the scheduled pickup timestamp (epoch ms) and the 5-minutes-before
 * notification timestamp from a booking's pickupWindow string and creation ISO time.
 */
export function computePickupReminderSchedule(
  pickupWindow: string,
  createdAtIso: string
): { scheduledPickupMs: number; notifyAtMs: number } | null {
  const createdDate = new Date(createdAtIso);
  const createdMs = Number.isNaN(createdDate.getTime())
    ? Date.now()
    : createdDate.getTime();

  const normalized = pickupWindow.trim();

  // Relative slots: "ASAP (20–25 mins)", "In 30 minutes", "In 1 hour"
  if (/asap/i.test(normalized)) {
    const rangeMatch = normalized.match(/(\d+)\s*[–-]\s*(\d+)\s*min/i);
    const mins = rangeMatch ? Number(rangeMatch[2]) : 25;
    const scheduledPickupMs = createdMs + mins * 60 * 1000;
    return {
      scheduledPickupMs,
      notifyAtMs: scheduledPickupMs - REMINDER_LEAD_MINUTES * 60 * 1000,
    };
  }

  const inMinutesMatch = normalized.match(/in\s+(\d+)\s*min/i);
  if (inMinutesMatch) {
    const mins = Number(inMinutesMatch[1]);
    const scheduledPickupMs = createdMs + mins * 60 * 1000;
    return {
      scheduledPickupMs,
      notifyAtMs: scheduledPickupMs - REMINDER_LEAD_MINUTES * 60 * 1000,
    };
  }

  const inHoursMatch = normalized.match(/in\s+(\d+)\s*hour/i);
  if (inHoursMatch) {
    const hours = Number(inHoursMatch[1]);
    const scheduledPickupMs = createdMs + hours * 60 * 60 * 1000;
    return {
      scheduledPickupMs,
      notifyAtMs: scheduledPickupMs - REMINDER_LEAD_MINUTES * 60 * 1000,
    };
  }

  // Clock-time slots: "Tonight 8:00 PM", "Tonight 9:30 PM", "Late Night 11:00 PM"
  const clockMatch = normalized.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (clockMatch) {
    let hour = Number(clockMatch[1]);
    const minute = Number(clockMatch[2]);
    const meridiem = clockMatch[3].toUpperCase();

    if (meridiem === 'PM' && hour < 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;

    const target = new Date(createdMs);
    target.setHours(hour, minute, 0, 0);

    // If the slot clock time already passed before the order was created, roll to next day
    if (target.getTime() <= createdMs - 60 * 1000) {
      target.setDate(target.getDate() + 1);
    }

    const scheduledPickupMs = target.getTime();
    return {
      scheduledPickupMs,
      notifyAtMs: scheduledPickupMs - REMINDER_LEAD_MINUTES * 60 * 1000,
    };
  }

  // Fallback: 25 mins from order creation
  const fallbackMs = createdMs + 25 * 60 * 1000;
  return {
    scheduledPickupMs: fallbackMs,
    notifyAtMs: fallbackMs - REMINDER_LEAD_MINUTES * 60 * 1000,
  };
}

export function armPickupReminder(
  orderCode: string,
  pickupWindow: string,
  createdAtIso: string
): PickupReminder | null {
  const schedule = computePickupReminderSchedule(pickupWindow, createdAtIso);
  if (!schedule) return null;

  const reminder: PickupReminder = {
    orderCode,
    pickupWindow,
    scheduledPickupIso: new Date(schedule.scheduledPickupMs).toISOString(),
    notifyAtIso: new Date(schedule.notifyAtMs).toISOString(),
    enabled: true,
    triggeredAtIso: null,
  };

  const map = getPickupReminders();
  map[orderCode] = reminder;
  savePickupReminders(map);
  return reminder;
}

export function cancelPickupReminder(orderCode: string): Record<string, PickupReminder> {
  const map = getPickupReminders();
  if (map[orderCode]) {
    delete map[orderCode];
    savePickupReminders(map);
  }
  return map;
}

export function markPickupReminderTriggered(
  orderCode: string
): Record<string, PickupReminder> {
  const map = getPickupReminders();
  if (map[orderCode]) {
    map[orderCode] = {
      ...map[orderCode],
      enabled: false,
      triggeredAtIso: new Date().toISOString(),
    };
    savePickupReminders(map);
  }
  return map;
}

export function clearAllPickupReminders(): void {
  savePickupReminders({});
}
