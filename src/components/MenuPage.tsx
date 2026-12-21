import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ExternalLink } from 'lucide-react';
import {
  COOKED_INDOMIE_PACKAGES,
  GIZDODO_PACKS,
  INDOMIE_GRAM_PACKAGES_2025,
  OTHER_ATTRACTION_ITEMS,
  PRICELIST_CATEGORIES,
  PricelistTabId,
  STANDALONE_EXTRAS_PRICELIST,
  STIR_FRY_INDOMIE_PACKAGES,
  STIR_FRY_SPAGHETTINI_ITEMS,
  TOAST_BREAD_ADDONS,
  TOAST_BREAD_SIZES,
  getDishImageUrl,
  getToastBreadSizeLabel,
} from '../data/menuData';
import {
  AppRoute,
  StandConfig,
  VendorMenu,
  VendorMenuItem,
} from '../types/stand';
import { MenuPhotoRow } from './MenuPhotoRow';
import { ResilientImage } from './ResilientImage';
import { StandFooter } from './StandFooter';

interface MenuPageProps {
  standConfig: StandConfig;
  vendorMenus: VendorMenu[];
  vendorMenuItems: VendorMenuItem[];
  onOrderNow: (initialFulfillment?: 'pickup' | 'delivery') => void;
  onQuickAddVendorItem: (item: VendorMenuItem, menuTitle: string) => void;
  onQuickAddCatalogItem: (entry: {
    id: string;
    title: string;
    summary: string;
    priceNaira: number;
  }) => void;
  onNavigate: (route: AppRoute) => void;
}

export function MenuPage({
  standConfig,
  vendorMenus,
  vendorMenuItems,
  onOrderNow,
  onQuickAddVendorItem,
  onQuickAddCatalogItem,
  onNavigate,
}: MenuPageProps) {
  const [collapsedMenus, setCollapsedMenus] = useState<Partial<Record<PricelistTabId, boolean>>>({});
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);

  const hasExternalUrl =
    standConfig.useExternalBookingLink &&
    /^https?:\/\//i.test(standConfig.externalBookingUrl.trim());

  const activeVendorMenus = useMemo(() => {
    const grouped = new Map<string, VendorMenuItem[]>();
    vendorMenuItems.forEach((item) => {
      if (!item.isActive) return;
      const list = grouped.get(item.menuId) || [];
      list.push(item);
      grouped.set(item.menuId, list);
    });
    return vendorMenus
      .filter((menu) => menu.isActive)
      .map((menu) => ({
        menu,
        items: grouped.get(menu.id) || [],
      }))
      .filter((entry) => entry.items.length > 0);
  }, [vendorMenus, vendorMenuItems]);

  const toggleMenuSection = (tabId: PricelistTabId) => {
    setCollapsedMenus((prev) => ({
      ...prev,
      [tabId]: !prev[tabId],
    }));
  };

  const triggerPhotoQuickAdd = (entry: {
    id: string;
    title: string;
    summary: string;
    priceNaira: number;
  }) => {
    onQuickAddCatalogItem(entry);
    setQuickAddedId(entry.id);
    window.setTimeout(() => {
      setQuickAddedId((curr) => (curr === entry.id ? null : curr));
    }, 1100);
  };

  const renderCategoryItems = (catId: PricelistTabId) => {
    if (catId === 'stir-fry' || catId === 'cooked') {
      const styleLabel =
        catId === 'stir-fry' ? 'Stir Fry Diamond Package' : 'Cooked Indomie';
      const rows =
        catId === 'stir-fry' ? STIR_FRY_INDOMIE_PACKAGES : COOKED_INDOMIE_PACKAGES;
      return rows.map((row) => {
        const entryId = `${row.id}-medium`;
        return (
          <MenuPhotoRow
            key={row.id}
            imageUrl={getDishImageUrl(row.name, catId)}
            label={row.name}
            title={`${row.name} — ${styleLabel}`}
            disabled={hasExternalUrl}
            added={quickAddedId === entryId}
            onClick={() =>
              triggerPhotoQuickAdd({
                id: entryId,
                title: `${row.name} (Medium)`,
                summary: `${styleLabel} · Medium Pack`,
                priceNaira: row.prices.medium,
              })
            }
          />
        );
      });
    }

    if (catId === 'plain-garnished') {
      return INDOMIE_GRAM_PACKAGES_2025.map((row) => {
        const entryId = `${row.id}-plain-100g`;
        return (
          <MenuPhotoRow
            key={row.id}
            imageUrl={getDishImageUrl(row.name, 'plain-garnished')}
            label={row.name}
            title={`${row.name} — Plain 100g`}
            disabled={hasExternalUrl}
            added={quickAddedId === entryId}
            onClick={() =>
              triggerPhotoQuickAdd({
                id: entryId,
                title: `${row.name} (Plain 100g)`,
                summary: 'Plain Indomie · 100g',
                priceNaira: row.plain.g100,
              })
            }
          />
        );
      });
    }

    if (catId === 'diamond-grams') {
      return INDOMIE_GRAM_PACKAGES_2025.map((row) => {
        const entryId = `${row.id}-diamond-100g`;
        return (
          <MenuPhotoRow
            key={row.id}
            imageUrl={getDishImageUrl(row.name, 'diamond-grams')}
            label={row.name}
            title={`${row.name} — Diamond Stir Fried 100g`}
            disabled={hasExternalUrl}
            added={quickAddedId === entryId}
            onClick={() =>
              triggerPhotoQuickAdd({
                id: entryId,
                title: `${row.name} (Diamond 100g)`,
                summary: 'Diamond Stir Fried · 100g',
                priceNaira: row.diamondStirFry.g100,
              })
            }
          />
        );
      });
    }

    if (catId === 'spaghettini') {
      return STIR_FRY_SPAGHETTINI_ITEMS.map((item) => (
        <MenuPhotoRow
          key={item.id}
          imageUrl={getDishImageUrl(item.name, 'spaghettini')}
          label={item.name}
          disabled={hasExternalUrl}
          added={quickAddedId === item.id}
          onClick={() =>
            triggerPhotoQuickAdd({
              id: item.id,
              title: item.name,
              summary: 'Stir Fry Spaghettini',
              priceNaira: item.priceNaira,
            })
          }
        />
      ));
    }

    if (catId === 'toast') {
      return (
        <>
          {TOAST_BREAD_SIZES.map((size) => {
            const sizeLabel = getToastBreadSizeLabel(size);
            const entryId = `toast-base-${size}`;
            return (
              <MenuPhotoRow
                key={entryId}
                imageUrl={getDishImageUrl('Golden Toast Bread', 'toast')}
                label={`Toast (${sizeLabel})`}
                title={`Golden Toast Bread (${sizeLabel} Base)`}
                disabled={hasExternalUrl}
                added={quickAddedId === entryId}
                onClick={() =>
                  triggerPhotoQuickAdd({
                    id: entryId,
                    title: `Golden Toast Bread (${sizeLabel} Base)`,
                    summary: 'Toast Bread Base',
                    priceNaira: size,
                  })
                }
              />
            );
          })}
          {TOAST_BREAD_ADDONS.map((addon) => (
            <MenuPhotoRow
              key={addon.id}
              imageUrl={getDishImageUrl(addon.name, 'toast')}
              label={addon.name}
              disabled={hasExternalUrl}
              added={quickAddedId === addon.id}
              onClick={() =>
                triggerPhotoQuickAdd({
                  id: addon.id,
                  title: `Toast Add-On: ${addon.name}`,
                  summary: 'Toast Bread Topping',
                  priceNaira: addon.priceNaira,
                })
              }
            />
          ))}
        </>
      );
    }

    if (catId === 'gizdodo') {
      return GIZDODO_PACKS.map((item) => (
        <MenuPhotoRow
          key={item.id}
          imageUrl={getDishImageUrl(item.name, 'gizdodo')}
          label={item.name}
          disabled={hasExternalUrl}
          added={quickAddedId === item.id}
          onClick={() =>
            triggerPhotoQuickAdd({
              id: item.id,
              title: item.name,
              summary: 'Gizdodo Party Pack',
              priceNaira: item.priceNaira,
            })
          }
        />
      ));
    }

    if (catId === 'attraction') {
      return OTHER_ATTRACTION_ITEMS.map((item) => (
        <MenuPhotoRow
          key={item.id}
          imageUrl={getDishImageUrl(item.name, 'attraction')}
          label={item.name}
          disabled={hasExternalUrl}
          added={quickAddedId === item.id}
          onClick={() =>
            triggerPhotoQuickAdd({
              id: item.id,
              title: item.name,
              summary: 'Other Attraction Plate',
              priceNaira: item.priceNaira,
            })
          }
        />
      ));
    }

    return STANDALONE_EXTRAS_PRICELIST.map((item) => (
      <MenuPhotoRow
        key={item.id}
        imageUrl={getDishImageUrl(item.name, 'extras')}
        label={item.name}
        disabled={hasExternalUrl}
        added={quickAddedId === item.id}
        onClick={() =>
          triggerPhotoQuickAdd({
            id: item.id,
            title: `Extra: ${item.name}`,
            summary: 'Protein / Extra Side',
            priceNaira: item.priceNaira,
          })
        }
      />
    ));
  };

  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1">
        {/* Clean Page Header */}
        <section className="bg-[#FFFDF8]/78 backdrop-blur-md text-[#18181B] border-b-4 border-[#EA580C]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#047857] mb-1.5">
                {standConfig.standName} · Fresh Wok Kitchen
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-none text-[#18181B]">
                Kitchen Picture Menu
              </h1>
              <p className="text-sm sm:text-base text-[#3F3F46] font-medium mt-2 max-w-2xl">
                Tap any dish to add it straight to your bag—item prices are revealed at checkout.
              </p>
            </div>
            {hasExternalUrl ? (
              <a
                href={standConfig.externalBookingUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="pop-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Order Online
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onOrderNow()}
                className="pop-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#EA580C] hover:bg-[#D9480F] rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
              >
                Custom Bowl Builder
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        {/* Kitchen Menus With Dishes Directly Under Each Menu */}
        <section
          id="menu"
          aria-label="Kitchen picture menus"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-5"
        >
          <h2 className="inline-block bg-white/88 backdrop-blur-sm border border-white px-4 py-1.5 rounded-xl shadow-xs font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#18181B]">
            Kitchen Menus
          </h2>

          <div className="space-y-4">
            {PRICELIST_CATEGORIES.map((cat) => {
              const isOpen = !collapsedMenus[cat.id];
              return (
                <div
                  key={cat.id}
                  id={`menu-${cat.id}`}
                  className="pop-card bg-white overflow-hidden scroll-mt-24"
                >
                  <button
                    type="button"
                    onClick={() => toggleMenuSection(cat.id)}
                    aria-expanded={isOpen}
                    className="w-full px-4 sm:px-5 py-3.5 bg-[#FAFCFA] hover:bg-[#ECFDF5] border-b border-[#DCE4DF] flex items-center gap-3.5 text-left cursor-pointer transition-colors"
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#064E3B] shrink-0">
                      <ResilientImage
                        src={cat.imageUrl}
                        alt={cat.label}
                        title={cat.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#18181B] leading-tight">
                        {cat.label}
                      </h3>
                      <p className="text-xs text-[#52525B] mt-0.5 line-clamp-1">
                        {cat.tagline}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#52525B] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div className="p-3 sm:p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {renderCategoryItems(cat.id)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Dedicated Chef's Custom Menus */}
          {activeVendorMenus.length > 0 && (
            <div id="custom-menus" className="pt-2 space-y-4">
              <h2 className="inline-block bg-white/88 backdrop-blur-sm border border-white px-4 py-1.5 rounded-xl shadow-xs font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#18181B]">
                Chef&apos;s Custom Menus
              </h2>
              {activeVendorMenus.map(({ menu, items }) => (
                <div key={menu.id} className="pop-card bg-white overflow-hidden">
                  <div className="px-4 sm:px-5 py-3 bg-[#FAFCFA] border-b border-[#DCE4DF]">
                    <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[#18181B]">
                      {menu.title}
                    </h3>
                  </div>
                  <div className="p-3 sm:p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {items.map((item) => {
                        const titleLabel = item.portionLabel
                          ? `${item.name} (${item.portionLabel})`
                          : item.name;
                        return (
                          <MenuPhotoRow
                            key={item.id}
                            imageUrl={getDishImageUrl(item.name, menu.title)}
                            label={titleLabel}
                            title={`${menu.title}: ${titleLabel}`}
                            disabled={hasExternalUrl}
                            onClick={() => onQuickAddVendorItem(item, menu.title)}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <StandFooter
        standConfig={standConfig}
        onNavigate={onNavigate}
        onOrderNow={() => onOrderNow()}
      />
    </div>
  );
}
