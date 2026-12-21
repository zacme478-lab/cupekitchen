import type {
  BankAccountOption,
  GramPricelistRow,
  IndomiePricelistRow,
  MenuCatalogItem,
  OptionItem,
  SignatureCombo,
  StandConfig,
  ToastBreadAddon,
} from '../types/stand.ts';

export const STAND_CONTACT_PHONE = '08141877743';
export const PRICELIST_UPDATED_DATE = '03/03/2026';

export const BANK_ACCOUNTS: BankAccountOption[] = [
  {
    id: 'opay',
    bankName: 'OPay',
    accountNumber: '8024281793',
    accountName: 'SOTONWA MICHAEL OLUFEMI',
  },
  {
    id: 'first-bank',
    bankName: 'First Bank',
    accountNumber: '3057893436',
    accountName: 'SOTONWA MICHAEL OLUFEMI',
  },
  {
    id: 'moniepoint',
    bankName: 'Moniepoint',
    accountNumber: '5601720408',
    accountName: 'DIAMOND CUPID KITCHEN',
  },
];

export const DEFAULT_STAND_CONFIG: StandConfig = {
  standName: 'Diamond Cupid Kitchen',
  campusLocation: 'Indomie Stand, University of Ibadan',
  isOpen: true,
  prepTimeMinutes: 20,
  bankName: 'OPay',
  accountNumber: '8024281793',
  accountName: 'SOTONWA MICHAEL OLUFEMI',
  useExternalBookingLink: false,
  externalBookingUrl: '',
  ownerUid: 'bootstrap',
};

export const HERO_IMAGE_PATH = '/src/assets/images/hero_slider_stirfry_indomie_1796747718784.jpg';
export const TOPPINGS_SPREAD_IMAGE_PATH = '/src/assets/images/custom_toppings_spread_1795264671414.jpg';
export const PROTEIN_GRILL_IMAGE_PATH = '/src/assets/images/dish_extras_protein_grill_1796475504853.jpg';

export interface HeroSlideItem {
  id: string;
  tabLabel: string;
  kicker: string;
  title: string;
  subtitle: string;
  priceNaira: number;
  imageUrl: string;
  alt: string;
  comboId?: string;
  catalogEntry?: {
    id: string;
    title: string;
    summary: string;
    priceNaira: number;
  };
}

export const HERO_SLIDER_ITEMS: HeroSlideItem[] = [
  {
    id: 'slide-stirfry-indomie',
    tabLabel: 'Stir-Fry Indomie',
    kicker: '#1 Campus Feast · Wok-Tossed Fresh',
    title: 'Stir-Fry Indomie Full Works',
    subtitle: 'Smoky noodles · Crispy-edged eggs · Shredded chicken · Caramelized dodo & sausage',
    priceNaira: 5000,
    imageUrl: '/src/assets/images/hero_slider_stirfry_indomie_1796747718784.jpg',
    alt: 'Steaming smoky Nigerian stir-fry Indomie noodles with double crispy-edged eggs, shredded chicken, caramelized plantain, and beef sausage',
    comboId: 'suya-double-egg',
  },
  {
    id: 'slide-gizdodo',
    tabLabel: 'Sizzling Gizdodo',
    kicker: 'Sweet & Fiery · Caramelized Dodo',
    title: 'Sizzling Gizdodo Bowl',
    subtitle: 'Golden caramelized plantain cubes · Spicy peppered gizzard · Sautéed onions & peppers',
    priceNaira: 4000,
    imageUrl: '/src/assets/images/hero_slider_gizdodo_1796747718843.jpg',
    alt: 'Sizzling Nigerian gizdodo with caramelized golden fried plantain cubes, spicy peppered gizzard, red onions, and vibrant bell peppers',
    comboId: 'gizdodo-medium-bowl',
  },
  {
    id: 'slide-toast-bread',
    tabLabel: 'Loaded Toast',
    kicker: 'Crispy Morning & Late-Night Crunch',
    title: 'Golden Toast Bread Combo',
    subtitle: 'Crisp buttered toast · Seasoned egg, flaked sardine & sausage · Pairs with chilled zobo',
    priceNaira: 1500,
    imageUrl: '/src/assets/images/hero_slider_toast_bread_1796747720993.jpg',
    alt: 'Golden crispy grilled Nigerian toast bread stuffed with seasoned egg, flaked sardine, and sausage beside chilled ruby-red zobo',
    catalogEntry: {
      id: 'toast-combo-slider',
      title: 'Loaded Cafe Toast Bread (Egg, Sardine & Sausage)',
      summary: 'Toast Bread Combo · Crispy Buttered Toast',
      priceNaira: 1500,
    },
  },
];

export const HERO_BUBBLE_PHOTOS = [
  {
    src: '/src/assets/images/hero_slider_stirfry_indomie_1796747718784.jpg',
    label: 'Stir-Fry Indomie',
  },
  {
    src: '/src/assets/images/hero_slider_gizdodo_1796747718843.jpg',
    label: 'Sizzling Gizdodo',
  },
  {
    src: '/src/assets/images/hero_slider_toast_bread_1796747720993.jpg',
    label: 'Loaded Toast Bread',
  },
];

export type PricelistTabId =
  | 'stir-fry'
  | 'cooked'
  | 'plain-garnished'
  | 'diamond-grams'
  | 'spaghettini'
  | 'toast'
  | 'gizdodo'
  | 'attraction'
  | 'extras';

export interface PricelistCategoryMeta {
  id: PricelistTabId;
  shortLabel: string;
  label: string;
  tagline: string;
  imageUrl: string;
  accentBg: string;
}

export const PRICELIST_CATEGORIES: PricelistCategoryMeta[] = [
  {
    id: 'stir-fry',
    shortLabel: 'Stir Fry',
    label: 'Stir Fry Indomie',
    tagline: 'Diamond Package — Smoky, saucy & wok-tossed over high flame',
    imageUrl: '/src/assets/images/hero_sizzling_feast_1796475504042.jpg',
    accentBg: 'bg-[#ECFDF5]',
  },
  {
    id: 'cooked',
    shortLabel: 'Cooked',
    label: 'Cooked Indomie',
    tagline: 'Steaming savory broth bowls with jammy egg & golden dodo',
    imageUrl: '/src/assets/images/dish_cooked_indomie_comfort_1796475504873.jpg',
    accentBg: 'bg-[#FEF2F2]',
  },
  {
    id: 'plain-garnished',
    shortLabel: 'Plain & Garnished',
    label: 'Plain & Garnished (70g–140g)',
    tagline: 'Main Menu Table (28/08/2025) by exact noodle gram weight',
    imageUrl: '/src/assets/images/combo_sardine_egg_1795264671802.jpg',
    accentBg: 'bg-[#FEF3C7]',
  },
  {
    id: 'diamond-grams',
    shortLabel: 'Diamond Grams',
    label: 'Diamond Stir Fried (70g–140g)',
    tagline: 'Stir-fried 70g, 100g & 140g noodle size favorites',
    imageUrl: '/src/assets/images/combo_suya_special_1795264671378.jpg',
    accentBg: 'bg-[#ECFDF5]',
  },
  {
    id: 'spaghettini',
    shortLabel: 'Spaghettini',
    label: 'Stir Fry Spaghettini',
    tagline: 'Fiery Nigerian-style stir-fry spaghetti with big proteins',
    imageUrl: '/src/assets/images/dish_spaghettini_turkey_1796475502824.jpg',
    accentBg: 'bg-[#FEF2F2]',
  },
  {
    id: 'toast',
    shortLabel: 'Toast Bread',
    label: 'Toast Bread',
    tagline: 'Golden crunchy toast + butter, choco, sausage, sardine or egg',
    imageUrl: '/src/assets/images/dish_toast_egg_zobo_1796475504830.jpg',
    accentBg: 'bg-[#FEF3C7]',
  },
  {
    id: 'gizdodo',
    shortLabel: 'Gizdodo',
    label: 'Gizdodo',
    tagline: 'Sweet caramelized plantain + tender peppered gizzard glaze',
    imageUrl: '/src/assets/images/dish_gizdodo_platter_1796475504662.jpg',
    accentBg: 'bg-[#ECFDF5]',
  },
  {
    id: 'attraction',
    shortLabel: 'Attraction',
    label: 'Other Attraction',
    tagline: 'Golden plantain plates paired with egg or tender chicken',
    imageUrl: '/src/assets/images/hero_indomie_bowl_1795264670673.jpg',
    accentBg: 'bg-[#ECFDF5]',
  },
  {
    id: 'extras',
    shortLabel: 'Extras',
    label: 'Extras',
    tagline: 'Top up your bowl with extra turkey, chicken, titus, veggies & more',
    imageUrl: '/src/assets/images/dish_extras_protein_grill_1796475504853.jpg',
    accentBg: 'bg-[#FEF2F2]',
  },
];

export const SIGNATURE_COMBOS: SignatureCombo[] = [
  {
    id: 'suya-double-egg',
    name: 'Diamond Full Works (Shredded Chicken)',
    kicker: 'Stir Fry Diamond Package · Big Pack',
    description:
      'Smoky wok-tossed Indomie loaded with crispy-edged egg, sweet caramelized plantain, seared beef sausage, and tender shredded chicken.',
    priceNaira: 5000,
    heatLabel: 'Stir Fry Special',
    prepMinutes: 22,
    imageUrl: '/src/assets/images/combo_chicken_loaded_1795264671514.jpg',
    defaultBowlSummary:
      'Big Pack Stir Fry Indomie · Egg · Plantain · Sausage · Big Shredded Chicken',
  },
  {
    id: 'titus-sardine-dodo',
    name: 'Stir Fry Indomie + Titus Fish',
    kicker: 'Hall Classic · Medium Pack',
    description:
      'Rich Diamond Package stir-fried Indomie glazed with flaked Titus fish, jammy yolk egg, sweet golden dodo, and fresh ata rodo.',
    priceNaira: 2500,
    heatLabel: 'Medium Pepper',
    prepMinutes: 20,
    imageUrl: '/src/assets/images/combo_sardine_egg_1795264671802.jpg',
    defaultBowlSummary: 'Medium Pack Stir Fry Indomie · Titus Fish',
  },
  {
    id: 'loaded-chicken-sausage',
    name: 'Stir Fry Egg, Plantain & Sausage',
    kicker: 'Campus Favorite · Medium Pack',
    description:
      'Wok-seared medium pack Indomie finished with crispy fried egg, charred beef bites, caramelized dodo, and savory sausage.',
    priceNaira: 2600,
    heatLabel: 'Campus Classic',
    prepMinutes: 20,
    imageUrl: '/src/assets/images/combo_suya_special_1795264671378.jpg',
    defaultBowlSummary: 'Medium Pack Stir Fry Indomie · Egg · Plantain · Sausage',
  },
  {
    id: 'spaghettini-big-turkey',
    name: 'Stir Fry Spaghettini + Big Turkey',
    kicker: 'Street Fire · Big Portion',
    description:
      'Glossy tomato-pepper Nigerian stir-fry spaghettini paired with a crispy golden fried turkey piece and sweet fried plantain.',
    priceNaira: 4500,
    heatLabel: 'Extra Pepper Kick',
    prepMinutes: 24,
    imageUrl: '/src/assets/images/dish_spaghettini_turkey_1796475502824.jpg',
    defaultBowlSummary: 'Stir Fry Spaghettini · Big Crispy Peppered Turkey',
  },
  {
    id: 'gizdodo-medium-bowl',
    name: 'Gizdodo Party Bowl (Medium)',
    kicker: 'Sweet & Spicy · Party Favorite',
    description:
      'Caramelized ripe plantain cubes tossed with tender spicy gizzard, red onions, and vibrant bell peppers in rich pepper glaze.',
    priceNaira: 4000,
    heatLabel: 'Smoky Pepper',
    prepMinutes: 20,
    imageUrl: '/src/assets/images/dish_gizdodo_platter_1796475504662.jpg',
    defaultBowlSummary: 'Gizdodo — Medium Pack · Plantain & Peppered Gizzard',
  },
  {
    id: 'classic-hunger-fix',
    name: 'Cooked Indomie + Egg & Plantain',
    kicker: 'Quick Bite · Small Pack',
    description:
      'Steaming hot comfort Indomie served in rich savory broth with a jammy egg and sweet golden fried plantain between lectures.',
    priceNaira: 1800,
    heatLabel: 'Medium Pepper',
    prepMinutes: 18,
    imageUrl: '/src/assets/images/dish_cooked_indomie_comfort_1796475504873.jpg',
    defaultBowlSummary: 'Small Pack Cooked Indomie · Egg · Plantain',
  },
];

// Custom Bowl Builder Options (synced with 03/03/2026 Diamond Cupid Kitchen pricelist)
export const PACK_OPTIONS: OptionItem[] = [
  { id: 'pack-1', label: 'Small Pack', priceNaira: 1150, caloriesKcal: 350, proteinGrams: 8 },
  { id: 'pack-2', label: 'Medium Pack', priceNaira: 1350, caloriesKcal: 520, proteinGrams: 12 },
  { id: 'pack-3', label: 'Big Pack', priceNaira: 1550, caloriesKcal: 740, proteinGrams: 17 },
];

export const NOODLE_BASE_OPTIONS: OptionItem[] = [
  { id: 'base-onion-chicken', label: 'Stir Fry (Diamond Package)', priceNaira: 0, caloriesKcal: 40, proteinGrams: 0 },
  { id: 'base-super-chicken', label: 'Cooked Indomie Style', priceNaira: 0, caloriesKcal: 0, proteinGrams: 0 },
  { id: 'base-spaghetti', label: 'Stir Fry Spaghettini Base', priceNaira: 300, caloriesKcal: 60, proteinGrams: 2 },
];

export const SPICE_LEVELS: OptionItem[] = [
  { id: 'spice-mild', label: 'Mild Pepper', priceNaira: 0, caloriesKcal: 15, proteinGrams: 0 },
  { id: 'spice-classic', label: 'Campus Classic (Medium)', priceNaira: 0, caloriesKcal: 25, proteinGrams: 0 },
  { id: 'spice-hot', label: 'Extra Ata Rodo (Hot)', priceNaira: 0, caloriesKcal: 35, proteinGrams: 1 },
];

export const PROTEIN_OPTIONS: OptionItem[] = [
  { id: 'prot-fried-egg', label: 'Egg (1 pc)', priceNaira: 350, caloriesKcal: 110, proteinGrams: 6 },
  { id: 'prot-sausage', label: 'Hot Dog / Sausage', priceNaira: 350, caloriesKcal: 130, proteinGrams: 6 },
  { id: 'prot-gizzard', label: 'Gizzard (1 pc)', priceNaira: 250, caloriesKcal: 75, proteinGrams: 9 },
  { id: 'prot-beef', label: 'Beef (1 pc)', priceNaira: 250, caloriesKcal: 90, proteinGrams: 10 },
  { id: 'prot-titus-half', label: 'Titus Fish (Half)', priceNaira: 600, caloriesKcal: 140, proteinGrams: 14 },
  { id: 'prot-titus-full', label: 'Titus Fish (Full)', priceNaira: 1200, caloriesKcal: 280, proteinGrams: 28 },
  { id: 'prot-chicken-small', label: 'Chicken (Small)', priceNaira: 1000, caloriesKcal: 195, proteinGrams: 24 },
  { id: 'prot-chicken-big', label: 'Chicken (Big)', priceNaira: 2000, caloriesKcal: 360, proteinGrams: 42 },
  { id: 'prot-shredded-small', label: 'Shredded Chicken (Small)', priceNaira: 1100, caloriesKcal: 205, proteinGrams: 25 },
  { id: 'prot-shredded-big', label: 'Shredded Chicken (Big)', priceNaira: 2200, caloriesKcal: 380, proteinGrams: 45 },
  { id: 'prot-turkey-small', label: 'Turkey (Small)', priceNaira: 1500, caloriesKcal: 240, proteinGrams: 28 },
  { id: 'prot-turkey-big', label: 'Turkey (Big)', priceNaira: 3000, caloriesKcal: 430, proteinGrams: 50 },
];

export const EXTRA_OPTIONS: OptionItem[] = [
  { id: 'extra-dodo', label: 'Plantain (Dodo)', priceNaira: 500, caloriesKcal: 210, proteinGrams: 1 },
  { id: 'extra-coleslaw', label: 'Coleslaw / Salad', priceNaira: 600, caloriesKcal: 165, proteinGrams: 2 },
  { id: 'extra-veg', label: 'Extra-Vegetable (Carrot, Cabbage & Cucumber)', priceNaira: 300, caloriesKcal: 45, proteinGrams: 2 },
  { id: 'extra-indomie', label: 'Extra Indomie Pack', priceNaira: 500, caloriesKcal: 330, proteinGrams: 7 },
];

export const DRINK_OPTIONS: OptionItem[] = [
  { id: 'drink-water', label: 'Chilled Bottled Water', priceNaira: 300, caloriesKcal: 0, proteinGrams: 0 },
  { id: 'drink-malt', label: 'Cold Malt Drink', priceNaira: 700, caloriesKcal: 180, proteinGrams: 2 },
];

// ---------------------------------------------------------------------------
// COMPLETE DIAMOND CUPID KITCHEN & EVENTS SERVICE PRICELIST (03/03/2026)
// ---------------------------------------------------------------------------

export const STIR_FRY_INDOMIE_PACKAGES: IndomiePricelistRow[] = [
  { id: 'sf-1', sn: '1', name: 'Indomie + Egg', prices: { small: 1500, medium: 1700, big: 1900 } },
  { id: 'sf-2', sn: '2', name: 'Indomie + Egg + Plantain', prices: { small: 1900, medium: 2100, big: 2300 } },
  { id: 'sf-3', sn: '3', name: 'Indomie + Egg + Sausage + Plantain', prices: { small: 2400, medium: 2600, big: 2800 } },
  { id: 'sf-4', sn: '4', name: 'Indomie + Egg + Plantain + Sausage + Small Shredded Chicken', prices: { small: 3500, medium: 3700, big: 3900 } },
  { id: 'sf-5', sn: '5', name: 'Indomie + Egg + Plantain + Sausage + Big Shredded Chicken', prices: { small: 4600, medium: 4800, big: 5000 } },
  { id: 'sf-6', sn: '6', name: 'Indomie + Egg + Plantain + Sausage + Small Chicken', prices: { small: 3400, medium: 3600, big: 3800 } },
  { id: 'sf-7', sn: '7', name: 'Indomie + Egg + Plantain + Sausage + Big Chicken', prices: { small: 4400, medium: 4600, big: 4800 } },
  { id: 'sf-8', sn: '8', name: 'Indomie + Small Turkey', prices: { small: 2800, medium: 3000, big: 3200 } },
  { id: 'sf-9', sn: '9', name: 'Indomie + Big Turkey', prices: { small: 4300, medium: 4500, big: 4700 } },
  { id: 'sf-10', sn: '10', name: 'Indomie + Sausage', prices: { small: 1600, medium: 1800, big: 2000 } },
  { id: 'sf-11', sn: '11', name: 'Indomie + Plantain', prices: { small: 1700, medium: 1900, big: 2100 } },
  { id: 'sf-15', sn: '15', name: 'Indomie + Small Chicken', prices: { small: 2300, medium: 2500, big: 2700 } },
  { id: 'sf-16', sn: '16', name: 'Indomie + Big Chicken', prices: { small: 3300, medium: 3500, big: 3700 } },
  { id: 'sf-17', sn: '17', name: 'Indomie + Small Shredded Chicken', prices: { small: 2400, medium: 2600, big: 2800 } },
  { id: 'sf-18', sn: '18', name: 'Indomie + Big Shredded Chicken', prices: { small: 3500, medium: 3700, big: 3900 } },
  { id: 'sf-19', sn: '19', name: 'Indomie + Titus', prices: { small: 2300, medium: 2500, big: 2700 } },
  { id: 'sf-20', sn: '20', name: 'Indomie + 1 Gizzard', prices: { small: 1450, medium: 1650, big: 1850 } },
  { id: 'sf-21', sn: '21', name: 'Indomie + 1 Beef', prices: { small: 1450, medium: 1650, big: 1850 } },
];

export const COOKED_INDOMIE_PACKAGES: IndomiePricelistRow[] = [
  { id: 'ck-1', sn: '1', name: 'Indomie + Egg', prices: { small: 1300, medium: 1500, big: 1700 } },
  { id: 'ck-2', sn: '2', name: 'Indomie + Egg + Plantain', prices: { small: 1800, medium: 2000, big: 2200 } },
  { id: 'ck-3', sn: '3', name: 'Indomie + Egg + Plantain + Sausage', prices: { small: 2200, medium: 2400, big: 2600 } },
  { id: 'ck-4', sn: '4', name: 'Indomie + Egg + Plantain + Sausage + Small Shredded Chicken', prices: { small: 3300, medium: 3500, big: 3700 } },
  { id: 'ck-5', sn: '5', name: 'Indomie + Egg + Plantain + Sausage + Big Shredded Chicken', prices: { small: 4400, medium: 4600, big: 4800 } },
  { id: 'ck-6', sn: '6', name: 'Indomie + Egg + Plantain + Sausage + Small Chicken', prices: { small: 3200, medium: 3400, big: 3600 } },
  { id: 'ck-7', sn: '7', name: 'Indomie + Egg + Plantain + Sausage + Big Chicken', prices: { small: 4200, medium: 4400, big: 4600 } },
  { id: 'ck-8', sn: '8', name: 'Indomie + Small Turkey', prices: { small: 2500, medium: 2700, big: 2900 } },
  { id: 'ck-9', sn: '9', name: 'Indomie + Big Turkey', prices: { small: 4000, medium: 4200, big: 4400 } },
  { id: 'ck-10', sn: '10', name: 'Indomie + Sausage', prices: { small: 1400, medium: 1600, big: 1800 } },
  { id: 'ck-11', sn: '11', name: 'Indomie + Plantain', prices: { small: 1500, medium: 1700, big: 1900 } },
  { id: 'ck-12', sn: '12', name: 'Indomie + Small Chicken', prices: { small: 2200, medium: 2400, big: 2600 } },
  { id: 'ck-13', sn: '13', name: 'Indomie + Big Chicken', prices: { small: 3200, medium: 3400, big: 3600 } },
  { id: 'ck-14', sn: '14', name: 'Indomie + Small Shredded Chicken', prices: { small: 2300, medium: 2500, big: 2700 } },
  { id: 'ck-15', sn: '15', name: 'Indomie + Big Shredded Chicken', prices: { small: 3400, medium: 3600, big: 3800 } },
  { id: 'ck-16', sn: '16', name: 'Indomie + Titus', prices: { small: 2200, medium: 2400, big: 2600 } },
  { id: 'ck-17', sn: '17', name: 'Indomie + 1 Gizzard', prices: { small: 1300, medium: 1500, big: 1700 } },
  { id: 'ck-18', sn: '18', name: 'Indomie + 1 Beef', prices: { small: 1300, medium: 1500, big: 1700 } },
];

// Reference Gram-Size Menu (70g / 100g / 140g from 28/08/2025 board)
export const INDOMIE_GRAM_PACKAGES_2025: GramPricelistRow[] = [
  {
    id: 'gr-1',
    sn: '1',
    name: 'Indomie (Base)',
    plain: { g70: 600, g100: 800, g140: 1000 },
    garnished: { g70: 650, g100: 850, g140: 1100 },
    diamondStirFry: { g70: 700, g100: 950, g140: 1200 },
  },
  {
    id: 'gr-2',
    sn: '2',
    name: 'Indomie + Egg',
    plain: { g70: 900, g100: 1100, g140: 1300 },
    garnished: { g70: 950, g100: 1150, g140: 1400 },
    diamondStirFry: { g70: 1000, g100: 1250, g140: 1500 },
  },
  {
    id: 'gr-3',
    sn: '3',
    name: 'Indomie + Egg + Plantain',
    plain: { g70: 1200, g100: 1400, g140: 1600 },
    garnished: { g70: 1250, g100: 1450, g140: 1700 },
    diamondStirFry: { g70: 1300, g100: 1550, g140: 1800 },
  },
  {
    id: 'gr-4',
    sn: '4',
    name: 'Indomie + Plantain',
    plain: { g70: 900, g100: 1100, g140: 1300 },
    garnished: { g70: 950, g100: 1150, g140: 1400 },
    diamondStirFry: { g70: 1000, g100: 1250, g140: 1700 },
  },
  {
    id: 'gr-5',
    sn: '5',
    name: 'Indomie + Plantain + Sausage',
    plain: { g70: 1200, g100: 1400, g140: 1600 },
    garnished: { g70: 1250, g100: 1450, g140: 1700 },
    diamondStirFry: { g70: 1300, g100: 1550, g140: 1800 },
  },
  {
    id: 'gr-6',
    sn: '6',
    name: 'Indomie + Plantain + Chicken',
    plain: { g70: 1500, g100: 1700, g140: 1900 },
    garnished: { g70: 1550, g100: 1800, g140: 2100 },
    diamondStirFry: { g70: 1600, g100: 1850, g140: 2100 },
  },
  {
    id: 'gr-7',
    sn: '7',
    name: 'Indomie + Chicken',
    plain: { g70: 1200, g100: 1400, g140: 1600 },
    garnished: { g70: 1250, g100: 1450, g140: 1700 },
    diamondStirFry: { g70: 1300, g100: 1550, g140: 1800 },
  },
  {
    id: 'gr-8',
    sn: '8',
    name: 'Indomie + Egg + Sausage',
    plain: { g70: 1200, g100: 1400, g140: 1600 },
    garnished: { g70: 1250, g100: 1500, g140: 1700 },
    diamondStirFry: { g70: 1300, g100: 1550, g140: 1800 },
  },
  {
    id: 'gr-9',
    sn: '9',
    name: 'Indomie + Sausage',
    plain: { g70: 900, g100: 1100, g140: 1300 },
    garnished: { g70: 950, g100: 1200, g140: 1400 },
    diamondStirFry: { g70: 1000, g100: 1250, g140: 1500 },
  },
  {
    id: 'gr-10',
    sn: '10',
    name: 'Indomie + Egg + Plantain + Sausage',
    plain: { g70: 1500, g100: 1700, g140: 1900 },
    garnished: { g70: 1600, g100: 1800, g140: 2000 },
    diamondStirFry: { g70: 1600, g100: 1850, g140: 2100 },
  },
  {
    id: 'gr-11',
    sn: '11',
    name: 'Indomie + Egg + Plantain + Sausage + Chicken',
    plain: { g70: 2100, g100: 2300, g140: 2500 },
    garnished: { g70: 2200, g100: 2400, g140: 2600 },
    diamondStirFry: { g70: 2200, g100: 2450, g140: 2700 },
  },
];

export const STIR_FRY_SPAGHETTINI_ITEMS: MenuCatalogItem[] = [
  { id: 'spag-1', sn: '1', category: 'spaghettini', name: 'Spaghetti + Big Chicken', priceNaira: 3500 },
  { id: 'spag-2', sn: '2', category: 'spaghettini', name: 'Spaghetti + Small Chicken', priceNaira: 2500 },
  { id: 'spag-3', sn: '3', category: 'spaghettini', name: 'Spaghetti + Egg', priceNaira: 1800 },
  { id: 'spag-4', sn: '4', category: 'spaghettini', name: 'Spaghetti + Plantain', priceNaira: 2000 },
  { id: 'spag-5', sn: '5', category: 'spaghettini', name: 'Spaghetti + Plantain + Sausage', priceNaira: 2400 },
  { id: 'spag-6', sn: '6', category: 'spaghettini', name: 'Spaghetti + Big Turkey', priceNaira: 4500 },
  { id: 'spag-7', sn: '7', category: 'spaghettini', name: 'Spaghetti + Small Turkey', priceNaira: 3000 },
  { id: 'spag-8', sn: '8', category: 'spaghettini', name: 'Spaghetti + 1 Beef', priceNaira: 1800 },
  { id: 'spag-9', sn: '9', category: 'spaghettini', name: 'Spaghetti + Sausage', priceNaira: 1900 },
  { id: 'spag-10', sn: '10', category: 'spaghettini', name: 'Spaghetti + Gizzard', priceNaira: 1700 },
];

export const GIZDODO_PACKS: MenuCatalogItem[] = [
  { id: 'giz-small', category: 'gizdodo', name: 'Gizdodo — Small Pack', priceNaira: 3000 },
  { id: 'giz-medium', category: 'gizdodo', name: 'Gizdodo — Medium Pack', priceNaira: 4000 },
  { id: 'giz-big', category: 'gizdodo', name: 'Gizdodo — Big Pack', priceNaira: 6000 },
];

export const OTHER_ATTRACTION_ITEMS: MenuCatalogItem[] = [
  { id: 'att-1', sn: '1', category: 'attraction', name: 'Plantain and Egg', priceNaira: 2700 },
  { id: 'att-2', sn: '2', category: 'attraction', name: 'Big Chicken and Plantain', priceNaira: 4000 },
  { id: 'att-3', sn: '3', category: 'attraction', name: 'Big Shredded Chicken and Plantain', priceNaira: 4200 },
  { id: 'att-4', sn: '4', category: 'attraction', name: 'Small Chicken and Plantain', priceNaira: 3000 },
  { id: 'att-5', sn: '5', category: 'attraction', name: 'Small Shredded Chicken and Plantain', priceNaira: 3100 },
  { id: 'att-6', sn: '6', category: 'attraction', name: '2 Eggs', priceNaira: 700 },
];

export const TOAST_BREAD_SIZES: number[] = [400, 500, 700, 1000];

export const TOAST_BREAD_ADDONS: ToastBreadAddon[] = [
  { id: 'toast-butter', sn: '1', name: 'Butter', priceNaira: 100 },
  { id: 'toast-mayo', sn: '2', name: 'Mayonnaise', priceNaira: 100 },
  { id: 'toast-choco', sn: '3', name: 'Chocolate Spread', priceNaira: 100 },
  { id: 'toast-sausage', sn: '4', name: 'Sausage', priceNaira: 350 },
  { id: 'toast-jam', sn: '5', name: 'Jam', priceNaira: 400 },
  { id: 'toast-sardine-half', sn: '6a', name: 'Sardine (Half)', priceNaira: 600 },
  { id: 'toast-sardine-full', sn: '6b', name: 'Sardine (Full)', priceNaira: 1200 },
  { id: 'toast-egg', sn: '7', name: 'Egg (each)', priceNaira: 350 },
  { id: 'toast-veg', sn: '8', name: 'Vegetable (Carrot, Cabbage & Cucumber)', priceNaira: 300 },
];

export const STANDALONE_EXTRAS_PRICELIST: MenuCatalogItem[] = [
  { id: 'ext-1', sn: '1', category: 'extra', name: 'Egg (1 pc)', priceNaira: 350 },
  { id: 'ext-2', sn: '2', category: 'extra', name: 'Plantain', priceNaira: 500 },
  { id: 'ext-3', sn: '3', category: 'extra', name: 'Hot Dog / Sausage', priceNaira: 350 },
  { id: 'ext-4a', sn: '4a', category: 'extra', name: 'Titus (Half)', priceNaira: 600 },
  { id: 'ext-4b', sn: '4b', category: 'extra', name: 'Titus (Full)', priceNaira: 1200 },
  { id: 'ext-5a', sn: '5a', category: 'extra', name: 'Chicken (Small)', priceNaira: 1000 },
  { id: 'ext-5b', sn: '5b', category: 'extra', name: 'Chicken (Big)', priceNaira: 2000 },
  { id: 'ext-6a', sn: '6a', category: 'extra', name: 'Shredded Chicken (Small)', priceNaira: 1100 },
  { id: 'ext-6b', sn: '6b', category: 'extra', name: 'Shredded Chicken (Big)', priceNaira: 2200 },
  { id: 'ext-7', sn: '7', category: 'extra', name: 'Gizzard (1 pc)', priceNaira: 250 },
  { id: 'ext-8', sn: '8', category: 'extra', name: 'Coleslaw / Salad', priceNaira: 600 },
  { id: 'ext-9', sn: '9', category: 'extra', name: 'Extra Indomie Pack', priceNaira: 500 },
  { id: 'ext-10', sn: '10', category: 'extra', name: 'Beef (1 pc)', priceNaira: 250 },
  { id: 'ext-11a', sn: '11a', category: 'extra', name: 'Turkey (Small)', priceNaira: 1500 },
  { id: 'ext-11b', sn: '11b', category: 'extra', name: 'Turkey (Medium)', priceNaira: 2000 },
  { id: 'ext-11c', sn: '11c', category: 'extra', name: 'Turkey (Large)', priceNaira: 3000 },
  { id: 'ext-11d', sn: '11d', category: 'extra', name: 'Turkey (Jumbo)', priceNaira: 4000 },
  { id: 'ext-12', sn: '12', category: 'extra', name: 'Extra-Vegetable (Carrot, Cabbage & Cucumber)', priceNaira: 300 },
];

export interface CampusSpotOption {
  id: string;
  label: string;
  fulfillmentType: 'pickup' | 'delivery';
  deliveryFeeNaira: number;
}

export const UI_CAMPUS_SPOTS: CampusSpotOption[] = [
  {
    id: 'sub-pickup',
    label: 'Indomie Stand (Direct Pickup)',
    fulfillmentType: 'pickup',
    deliveryFeeNaira: 0,
  },
  {
    id: 'zik-hall',
    label: 'Nnamdi Azikiwe Hall (Zik)',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 300,
  },
  {
    id: 'indy-hall',
    label: 'Independence Hall (Indy)',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 300,
  },
  {
    id: 'idia-hall',
    label: 'Queen Idia Hall',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 300,
  },
  {
    id: 'awo-hall',
    label: 'Obafemi Awolowo Hall (Awo)',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 400,
  },
  {
    id: 'mellanby-tedder-bello',
    label: 'Mellanby / Tedder / Sultan Bello Axis',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 250,
  },
  {
    id: 'kuti-queens',
    label: 'Kuti Hall / Queen Elizabeth II Hall',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 250,
  },
  {
    id: 'kenneth-dike',
    label: 'Kenneth Dike Library / Faculty Drop',
    fulfillmentType: 'delivery',
    deliveryFeeNaira: 350,
  },
];

export const PICKUP_TIME_SLOTS: string[] = [
  'ASAP (20–25 mins)',
  'In 30 minutes',
  'In 1 hour',
  'Tonight 8:00 PM',
  'Tonight 9:30 PM',
  'Late Night 11:00 PM',
];

export function getToastBreadSizeLabel(size: number): string {
  switch (size) {
    case 400:
      return 'Regular';
    case 500:
      return 'Medium';
    case 700:
      return 'Large';
    case 1000:
      return 'Jumbo';
    default:
      return 'Standard';
  }
}

export function getDishImageUrl(label: string, category?: string): string {
  const text = `${category || ''} ${label}`.toLowerCase();

  if (text.includes('zobo') || text.includes('malt') || text.includes('water') || text.includes('juice') || text.includes('5-alive') || text.includes('drink')) {
    return '/src/assets/images/dish_drinks_zobo_malt_1796899763640.jpg';
  }
  if (text.includes('toast') || text.includes('bread') || text.includes('butter') || text.includes('mayonnaise') || text.includes('chocolate') || text.includes('jam')) {
    if (text.includes('sardine') || text.includes('egg') || text.includes('sausage')) {
      return '/src/assets/images/hero_slider_toast_bread_1796747720993.jpg';
    }
    return '/src/assets/images/dish_toast_egg_zobo_1796475504830.jpg';
  }
  if (text.includes('gizdodo')) {
    if (text.includes('medium') || text.includes('big')) {
      return '/src/assets/images/hero_slider_gizdodo_1796747718843.jpg';
    }
    return '/src/assets/images/dish_gizdodo_platter_1796475504662.jpg';
  }
  if (text.includes('spaghet')) {
    if (text.includes('turkey') || text.includes('chicken')) {
      return '/src/assets/images/dish_spaghettini_turkey_1796475502824.jpg';
    }
    return '/src/assets/images/dish_spaghettini_egg_plantain_1796899762164.jpg';
  }
  if (text.includes('turkey')) {
    return '/src/assets/images/dish_indomie_turkey_1796899759713.jpg';
  }
  if (text.includes('gizzard') || text.includes('beef')) {
    return '/src/assets/images/dish_indomie_gizzard_beef_1796899761102.jpg';
  }
  if (text.includes('titus') || text.includes('sardine')) {
    return '/src/assets/images/combo_sardine_egg_1795264671802.jpg';
  }
  if (text.includes('shredded chicken')) {
    return '/src/assets/images/combo_chicken_loaded_1795264671514.jpg';
  }
  if (text.includes('chicken') && text.includes('sausage')) {
    return '/src/assets/images/hero_slider_stirfry_indomie_1796747718784.jpg';
  }
  if (text.includes('chicken')) {
    return '/src/assets/images/combo_chicken_loaded_1795264671514.jpg';
  }
  if (text.includes('cooked')) {
    return '/src/assets/images/dish_cooked_indomie_comfort_1796475504873.jpg';
  }
  if (text.includes('plain') || text.includes('garnished') || text.includes('veg') || text.includes('coleslaw')) {
    return '/src/assets/images/dish_plain_garnished_indomie_1796899761818.jpg';
  }
  if (text.includes('egg') && text.includes('plantain') && text.includes('sausage')) {
    return '/src/assets/images/combo_suya_special_1795264671378.jpg';
  }
  if (text.includes('egg') && text.includes('plantain')) {
    return '/src/assets/images/dish_indomie_egg_plantain_1796899762069.jpg';
  }
  if (text.includes('attraction') || text.includes('2 eggs')) {
    return '/src/assets/images/hero_indomie_bowl_1795264670673.jpg';
  }
  if (text.includes('extra')) {
    return '/src/assets/images/dish_extras_protein_grill_1796475504853.jpg';
  }
  if (text.includes('sausage')) {
    return '/src/assets/images/combo_suya_special_1795264671378.jpg';
  }
  if (text.includes('plantain') || text.includes('dodo')) {
    return '/src/assets/images/dish_indomie_egg_plantain_1796899762069.jpg';
  }
  if (text.includes('egg')) {
    return '/src/assets/images/restaurant_hero_indomie_1795277759706.jpg';
  }
  if (text.includes('spice') || text.includes('pepper')) {
    return '/src/assets/images/custom_toppings_spread_1795264671414.jpg';
  }
  return '/src/assets/images/hero_sizzling_feast_1796475504042.jpg';
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}
