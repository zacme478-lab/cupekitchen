import { DailySpecial, DayOfWeekLabel } from '../types/stand';

export const WEEKDAY_LABELS: DayOfWeekLabel[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const WEEKDAY_SLUGS: string[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export const DEFAULT_DAILY_SPECIALS: Omit<DailySpecial, 'ownerUid' | 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sunday',
    dayOfWeek: 0,
    dayLabel: 'Sunday',
    title: 'Sunday Chill Diamond Pot',
    subtitle: 'Big Pack Stir Fry · Boiled Egg · Plantain · Crispy Fish',
    description:
      'Slow-simmered Sunday comfort stir-fry with sweet golden dodo, smoky peppered fish, and a chilled soft drink pairing.',
    badge: 'Sunday Feast',
    priceNaira: 3400,
    originalPriceNaira: 4000,
    imageUrl: '/src/assets/images/hero_sizzling_feast_1796475504042.jpg',
    isActive: true,
  },
  {
    id: 'monday',
    dayOfWeek: 1,
    dayLabel: 'Monday',
    title: 'Monday Morning Lecture Fuel',
    subtitle: 'Medium Stir Fry · 2 Eggs · Jumbo Sausage',
    description:
      'Fast morning-to-afternoon energy bowl tossed in ginger-garlic suya spice so you breeze through 8 AM lectures.',
    badge: 'Monday Kickstart',
    priceNaira: 2200,
    originalPriceNaira: 2600,
    imageUrl: '/src/assets/images/combo_suya_special_1795264671378.jpg',
    isActive: true,
  },
  {
    id: 'tuesday',
    dayOfWeek: 2,
    dayLabel: 'Tuesday',
    title: 'Tuesday Toast & Noodle Crunch',
    subtitle: '70g Stir Fry + Golden Egg & Sardine Toast Slice',
    description:
      'Crunchy toasted butter bread with savoury sardine-egg spread alongside piping-hot garnished noodles.',
    badge: 'Tuesday Crunch',
    priceNaira: 2500,
    originalPriceNaira: 2950,
    imageUrl: '/src/assets/images/dish_toast_egg_zobo_1796475504830.jpg',
    isActive: true,
  },
  {
    id: 'wednesday',
    dayOfWeek: 3,
    dayLabel: 'Wednesday',
    title: 'Midweek Gizdodo Fire Bowl',
    subtitle: 'Stir Fry Indomie · Peppered Gizzard · Sweet Dodo',
    description:
      'Tender peppered gizzard and caramelized plantain cubes wok-tossed directly into Diamond signature Indomie.',
    badge: 'Midweek Special',
    priceNaira: 3200,
    originalPriceNaira: 3750,
    imageUrl: '/src/assets/images/dish_gizdodo_platter_1796475504662.jpg',
    isActive: true,
  },
  {
    id: 'thursday',
    dayOfWeek: 4,
    dayLabel: 'Thursday',
    title: 'Thursday Spaghettini Street Heat',
    subtitle: 'Diamond Stir-Fry Spaghettini · Shredded Chicken · Coleslaw',
    description:
      'Fiery Nigerian-style stir-fry spaghettini loaded with shredded peppered chicken and fresh crunchy veggies.',
    badge: 'Thursday Heat',
    priceNaira: 2900,
    originalPriceNaira: 3400,
    imageUrl: '/src/assets/images/dish_spaghettini_turkey_1796475502824.jpg',
    isActive: true,
  },
  {
    id: 'friday',
    dayOfWeek: 5,
    dayLabel: 'Friday',
    title: 'TGIF Hall Party Combo',
    subtitle: 'Big Diamond Works · Double Chicken · Extra Plantain',
    description:
      'End-of-week hall celebration pack piled high with shredded chicken, crispy sausage, egg, and golden plantain.',
    badge: 'Friday Turn-Up',
    priceNaira: 3900,
    originalPriceNaira: 4600,
    imageUrl: '/src/assets/images/combo_chicken_loaded_1795264671514.jpg',
    isActive: true,
  },
  {
    id: 'saturday',
    dayOfWeek: 6,
    dayLabel: 'Saturday',
    title: 'Saturday Weekend Full Works',
    subtitle: '140g Diamond Stir Fry · Egg · Chicken · Plantain · Sausage',
    description:
      'All-out Saturday weekend feast cooked fresh on high flame with every signature topping and extra pepper kick.',
    badge: 'Saturday Drop',
    priceNaira: 3600,
    originalPriceNaira: 4300,
    imageUrl: '/src/assets/images/hero_indomie_bowl_1795264670673.jpg',
    isActive: true,
  },
];
