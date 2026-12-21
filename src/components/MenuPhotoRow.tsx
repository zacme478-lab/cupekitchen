import React from 'react';
import { Check } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface MenuPhotoRowProps {
  imageUrl: string;
  label: string;
  title?: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  selected?: boolean;
  added?: boolean;
  accent?: 'blue' | 'red';
  rightAccessory?: React.ReactNode;
}

export function MenuPhotoRow({
  imageUrl,
  label,
  title,
  onClick,
  href,
  disabled = false,
  selected,
  added = false,
  accent = 'blue',
  rightAccessory,
}: MenuPhotoRowProps) {
  const isSelected = Boolean(selected);
  const ariaPressed = typeof selected === 'boolean' ? selected : undefined;

  const borderClass = added
    ? 'border-2 border-[#059669] ring-2 ring-[#059669]/25 bg-[#F0FDF4]'
    : isSelected
    ? accent === 'red'
      ? 'border-2 border-[#EA580C] ring-2 ring-[#EA580C]/25 bg-[#FFF7ED]'
      : 'border-2 border-[#047857] ring-2 ring-[#047857]/25 bg-[#ECFDF5]'
    : 'border-[#DCE4DF] bg-white hover:border-[#047857] hover:bg-[#FAFCFA]';

  const checkBadgeClass =
    accent === 'red' ? 'bg-[#EA580C]' : 'bg-[#047857]';

  const mediaAndName = (
    <>
      <div className="w-20 h-16 sm:w-24 sm:h-[72px] rounded-lg overflow-hidden bg-[#064E3B] shrink-0">
        <ResilientImage
          src={imageUrl}
          alt={label}
          title={title || label}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex-1 min-w-0 pr-1 text-left">
        <span className="block font-display text-sm sm:text-base font-bold leading-snug text-[#18181B] line-clamp-2">
          {label}
        </span>
      </div>
      {isSelected && (
        <span
          className={`w-5 h-5 rounded-full ${checkBadgeClass} text-white flex items-center justify-center shrink-0 shadow-xs`}
        >
          <Check className="w-3 h-3" aria-hidden="true" />
        </span>
      )}
    </>
  );

  if (rightAccessory) {
    return (
      <div
        className={`group flex items-center gap-2 p-2 rounded-xl border transition-all min-h-[76px] ${borderClass}`}
      >
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={title || label}
            className="flex items-center gap-3 flex-1 min-w-0"
          >
            {mediaAndName}
          </a>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            aria-pressed={ariaPressed}
            title={title || label}
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer disabled:opacity-60"
          >
            {mediaAndName}
          </button>
        )}
        <div className="shrink-0">{rightAccessory}</div>
      </div>
    );
  }

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        title={title || label}
        className={`group flex items-center gap-3 p-2 rounded-xl border transition-all min-h-[76px] ${borderClass}`}
      >
        {mediaAndName}
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      aria-pressed={ariaPressed}
      title={title || label}
      className={`group flex items-center gap-3 p-2 rounded-xl border transition-all min-h-[76px] w-full cursor-pointer disabled:opacity-60 ${borderClass}`}
    >
      {mediaAndName}
    </button>
  );
}
