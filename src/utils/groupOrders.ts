const PARTICIPANT_NAME_KEY = 'ui_indomie_group_name_v1';
const GROUP_ID_REGEX = /^[a-zA-Z0-9_-]{4,24}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateGroupId(): string {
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
  return `GRP-${chars.join('')}`;
}

export function extractGroupIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;

  const searchGroup = new URLSearchParams(window.location.search)
    .get('group')
    ?.trim();
  if (searchGroup && GROUP_ID_REGEX.test(searchGroup)) {
    return searchGroup;
  }

  const hash = window.location.hash || '';
  const qIndex = hash.indexOf('?');
  if (qIndex !== -1) {
    const hashQuery = hash.slice(qIndex + 1);
    const hashGroup = new URLSearchParams(hashQuery).get('group')?.trim();
    if (hashGroup && GROUP_ID_REGEX.test(hashGroup)) {
      return hashGroup;
    }
  }

  return null;
}

export function buildGroupOrderLink(groupId: string): string {
  if (typeof window === 'undefined') {
    return `/?group=${encodeURIComponent(groupId)}#/book`;
  }
  return `${window.location.origin}/?group=${encodeURIComponent(groupId)}#/book`;
}

export function updateLocationGroupParam(groupId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (groupId) {
      url.searchParams.set('group', groupId);
      if (!url.hash || url.hash === '#/' || url.hash === '#') {
        url.hash = '#/book';
      }
    } else {
      url.searchParams.delete('group');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history errors in restricted frames
  }
}

export function getSavedParticipantName(): string {
  try {
    const stored = window.localStorage.getItem(PARTICIPANT_NAME_KEY);
    if (stored && stored.trim().length >= 2) {
      return stored.trim().slice(0, 40);
    }
  } catch {
    // Ignore storage errors
  }
  return 'Student';
}

export function saveParticipantName(name: string): void {
  const clean = name.trim().slice(0, 40);
  if (clean.length < 2) return;
  try {
    window.localStorage.setItem(PARTICIPANT_NAME_KEY, clean);
  } catch {
    // Ignore storage errors
  }
}
