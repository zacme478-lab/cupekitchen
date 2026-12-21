import {
  COOKED_INDOMIE_PACKAGES,
  GIZDODO_PACKS,
  INDOMIE_GRAM_PACKAGES_2025,
  OTHER_ATTRACTION_ITEMS,
  SIGNATURE_COMBOS,
  STANDALONE_EXTRAS_PRICELIST,
  STIR_FRY_INDOMIE_PACKAGES,
  STIR_FRY_SPAGHETTINI_ITEMS,
  TOAST_BREAD_ADDONS,
} from '../data/menuData.ts';

export interface SearchableDish {
  id: string;
  name: string;
  category: string;
  priceNaira: number;
  summary: string;
  searchableText: string;
}

export function buildStaticSearchCatalog(): SearchableDish[] {
  const items: SearchableDish[] = [];

  for (const combo of SIGNATURE_COMBOS) {
    items.push({
      id: `combo-${combo.id}`,
      name: combo.name,
      category: 'Signature Combo',
      priceNaira: combo.priceNaira,
      summary: combo.defaultBowlSummary,
      searchableText: `${combo.name} | Signature Combo | ${combo.kicker} | ${combo.description} | ${combo.defaultBowlSummary} | ₦${combo.priceNaira}`,
    });
  }

  for (const row of STIR_FRY_INDOMIE_PACKAGES) {
    items.push({
      id: `stirfry-${row.id}`,
      name: `Stir Fry ${row.name}`,
      category: 'Stir Fry Indomie',
      priceNaira: row.prices.medium,
      summary: `Small ₦${row.prices.small.toLocaleString('en-NG')} · Medium ₦${row.prices.medium.toLocaleString('en-NG')} · Big ₦${row.prices.big.toLocaleString('en-NG')}`,
      searchableText: `Stir Fry Indomie Diamond Package | ${row.name} | smoky wok fried noodles | Small ₦${row.prices.small} Medium ₦${row.prices.medium} Big ₦${row.prices.big}`,
    });
  }

  for (const row of COOKED_INDOMIE_PACKAGES) {
    items.push({
      id: `cooked-${row.id}`,
      name: `Cooked ${row.name}`,
      category: 'Cooked Indomie',
      priceNaira: row.prices.medium,
      summary: `Small ₦${row.prices.small.toLocaleString('en-NG')} · Medium ₦${row.prices.medium.toLocaleString('en-NG')} · Big ₦${row.prices.big.toLocaleString('en-NG')}`,
      searchableText: `Cooked Indomie Classic Broth | ${row.name} | warm boiled classic noodles | Small ₦${row.prices.small} Medium ₦${row.prices.medium} Big ₦${row.prices.big}`,
    });
  }

  for (const row of INDOMIE_GRAM_PACKAGES_2025) {
    items.push({
      id: `gram-${row.id}`,
      name: `${row.name} (70g / 100g / 140g)`,
      category: 'Gram Size Menu',
      priceNaira: row.diamondStirFry.g100,
      summary: `Plain ₦${row.plain.g70}–₦${row.plain.g140} · Garnished ₦${row.garnished.g70}–₦${row.garnished.g140} · Diamond Stir Fry ₦${row.diamondStirFry.g70}–₦${row.diamondStirFry.g140}`,
      searchableText: `70g 100g 140g Noodle Menu | ${row.name} | Plain Garnished Diamond Stir Fry | budget noodle meal from ₦${row.plain.g70}`,
    });
  }

  for (const spag of STIR_FRY_SPAGHETTINI_ITEMS) {
    items.push({
      id: `spag-${spag.id}`,
      name: spag.name,
      category: 'Stir Fry Spaghettini',
      priceNaira: spag.priceNaira,
      summary: `Fiery Nigerian-style stir-fry spaghetti · ₦${spag.priceNaira.toLocaleString('en-NG')}`,
      searchableText: `Stir Fry Spaghettini | ${spag.name} | Nigerian jollof stir fry pasta spaghetti | ₦${spag.priceNaira}`,
    });
  }

  for (const giz of GIZDODO_PACKS) {
    items.push({
      id: `giz-${giz.id}`,
      name: giz.name,
      category: 'Gizdodo',
      priceNaira: giz.priceNaira,
      summary: `Sweet fried plantain + peppered gizzard party pack · ₦${giz.priceNaira.toLocaleString('en-NG')}`,
      searchableText: `Gizdodo | ${giz.name} | fried dodo plantain peppered gizzard party tray snack | ₦${giz.priceNaira}`,
    });
  }

  for (const att of OTHER_ATTRACTION_ITEMS) {
    items.push({
      id: `att-${att.id}`,
      name: att.name,
      category: 'Other Attraction',
      priceNaira: att.priceNaira,
      summary: `Plantain & protein platter · ₦${att.priceNaira.toLocaleString('en-NG')}`,
      searchableText: `Other Attraction | ${att.name} | plantain chicken egg combo platter | ₦${att.priceNaira}`,
    });
  }

  for (const addon of TOAST_BREAD_ADDONS) {
    items.push({
      id: `toast-${addon.id}`,
      name: `Toast Bread + ${addon.name}`,
      category: 'Toast Bread',
      priceNaira: 400 + addon.priceNaira,
      summary: `Crunchy golden toasted bread (from ₦400) + ${addon.name} (₦${addon.priceNaira.toLocaleString('en-NG')})`,
      searchableText: `Toast Bread | ${addon.name} | toasted sandwich breakfast snack bread | ₦${400 + addon.priceNaira}`,
    });
  }

  for (const ext of STANDALONE_EXTRAS_PRICELIST) {
    items.push({
      id: `ext-${ext.id}`,
      name: ext.name,
      category: 'Extras & Proteins',
      priceNaira: ext.priceNaira,
      summary: `Standalone protein or side add-on · ₦${ext.priceNaira.toLocaleString('en-NG')}`,
      searchableText: `Extras & Proteins | ${ext.name} | add-on topping turkey chicken egg titus gizzard coleslaw plantain | ₦${ext.priceNaira}`,
    });
  }

  return items;
}
