import { CustomBowlDraft, FavoriteBowl, SignatureCombo } from '../types/stand';

const FAVORITES_STORAGE_KEY = 'ui_indomie_favorites_v1';

export function buildCustomDraftKey(draft: CustomBowlDraft): string {
  const proteins = [...draft.proteinIds].sort().join(',');
  const extras = [...draft.extraIds].sort().join(',');
  const drinks = [...draft.drinkIds].sort().join(',');
  return `custom:${draft.packId}|${draft.baseId}|${draft.spiceId}|p:${proteins}|e:${extras}|d:${drinks}`;
}

export function buildComboFavoriteId(comboId: string): string {
  return `combo:${comboId}`;
}

export function getSavedFavorites(): FavoriteBowl[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FavoriteBowl =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.unitPriceNaira === 'number'
        )
    );
  } catch {
    return [];
  }
}

function persistFavorites(list: FavoriteBowl[]): FavoriteBowl[] {
  const trimmed = list.slice(0, 20);
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
  return trimmed;
}

export function toggleFavoriteCombo(combo: SignatureCombo): FavoriteBowl[] {
  const current = getSavedFavorites();
  const favId = buildComboFavoriteId(combo.id);
  const exists = current.some((f) => f.id === favId);
  if (exists) {
    return persistFavorites(current.filter((f) => f.id !== favId));
  }
  const entry: FavoriteBowl = {
    id: favId,
    kind: 'combo',
    title: combo.name,
    summary: combo.defaultBowlSummary,
    unitPriceNaira: combo.priceNaira,
    comboId: combo.id,
    savedAtIso: new Date().toISOString(),
  };
  return persistFavorites([entry, ...current]);
}

export function toggleFavoriteCustomBowl(
  draft: CustomBowlDraft,
  summary: string,
  unitPriceNaira: number
): FavoriteBowl[] {
  const current = getSavedFavorites();
  const favId = buildCustomDraftKey(draft);
  const exists = current.some((f) => f.id === favId);
  if (exists) {
    return persistFavorites(current.filter((f) => f.id !== favId));
  }
  const entry: FavoriteBowl = {
    id: favId,
    kind: 'custom',
    title: 'Custom Indomie Bowl',
    summary,
    unitPriceNaira,
    customDraft: {
      ...draft,
      proteinIds: [...draft.proteinIds],
      extraIds: [...draft.extraIds],
      drinkIds: [...draft.drinkIds],
    },
    savedAtIso: new Date().toISOString(),
  };
  return persistFavorites([entry, ...current]);
}

export function removeFavoriteById(id: string): FavoriteBowl[] {
  const current = getSavedFavorites();
  return persistFavorites(current.filter((f) => f.id !== id));
}
