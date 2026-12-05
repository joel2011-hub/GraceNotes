import React from 'react';
import { getTemplateById } from '../data/templates';

export const CrossIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 2.5v19" />
    <path d="M6.5 8h11" />
  </svg>
);

export const OliveSprigSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-6' }) => (
  <svg
    viewBox="0 0 120 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.2"
    className={className}
    aria-hidden="true"
  >
    <path d="M8 16c28-6 68-6 104 0" strokeLinecap="round" />
    <path d="M32 13c-4-7-12-9-16-6 3 6 10 8 16 6z" />
    <path d="M56 11c-3-7-11-9-15-6 3 6 9 8 15 6z" />
    <path d="M82 12c-3-7-11-9-15-6 3 6 9 8 15 6z" />
    <path d="M44 15c3 7 11 9 15 6-3-6-9-8-15-6z" />
    <path d="M72 15c3 7 11 9 15 6-3-6-9-8-15-6z" />
  </svg>
);

export const OrnamentalDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-4 my-4 text-[#B68D40]/70 dark:text-[#D4B26E]/60 ${className}`}>
    <span className="h-px flex-1 bg-[#E5DCCF] dark:bg-[#3A302A]" />
    <CrossIcon className="w-3.5 h-3.5" />
    <span className="h-px flex-1 bg-[#E5DCCF] dark:bg-[#3A302A]" />
  </div>
);

interface SafeArtImageProps {
  src?: string;
  alt: string;
  fallbackLabel?: string;
  className?: string;
}

export const SafeArtImage: React.FC<SafeArtImageProps> = ({
  src,
  alt,
  fallbackLabel = 'Sanctuaire GraceNotes',
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F3ECE1] via-[#FAF7F2] to-[#E9DFCE] dark:from-[#261E19] dark:via-[#1C1613] dark:to-[#2C231D] text-[#8C6B3F] dark:text-[#D4B26E] p-4 text-center">
        <CrossIcon className="w-6 h-6 mb-1.5 opacity-80" />
        <span className="font-display text-sm italic">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const TemplatePageBanner: React.FC<{
  templateId?: string;
  customBackground?: string;
  title?: string;
  visible?: boolean;
}> = ({ templateId, customBackground, title, visible = true }) => {
  if (!visible) return null;

  const tpl = getTemplateById(templateId);
  const bgSrc = customBackground || tpl.imageUrl;

  return (
    <div className="relative h-24 sm:h-32 w-full overflow-hidden rounded-t-2xl border-b border-[#E5DCCF] dark:border-[#382E28]">
      {bgSrc ? (
        <SafeArtImage
          src={bgSrc}
          alt={title ? `Illustration du thème pour ${title}` : tpl.name}
          fallbackLabel={tpl.name}
          className="w-full h-full object-cover object-center"
        />
      ) : tpl.motif === 'sky' ? (
        <div className="w-full h-full bg-gradient-to-br from-[#DCE8F2] via-[#EFF5FA] to-[#FAF7F2] dark:from-[#1A242E] dark:via-[#171D24] dark:to-[#16191D] flex items-center justify-center">
          <OliveSprigSvg className="w-32 h-8 text-[#667E94]/35 dark:text-[#9BB5CC]/35" />
        </div>
      ) : tpl.motif === 'grace' ? (
        <div className="w-full h-full bg-gradient-to-r from-[#F6EFE2] via-[#FCF9F3] to-[#F3E9D7] dark:from-[#251E18] dark:via-[#1E1915] dark:to-[#29211A] flex items-center justify-center">
          <CrossIcon className="w-6 h-6 text-[#B68D40]/45 dark:text-[#D4B26E]/45" />
        </div>
      ) : (
        <div className="w-full h-full bg-gradient-to-r from-[#F4ECDE] via-[#FAF6EE] to-[#EFE5D2] dark:from-[#261E19] dark:via-[#1F1815] dark:to-[#2B221B] flex items-center justify-center">
          <OliveSprigSvg className="w-36 h-10 text-[#B68D40]/45" />
        </div>
      )}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${tpl.paperHeaderTint} dark:from-black/45 dark:via-black/25 dark:to-[#1E1916]`}
      />
      <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs text-[#5A473A] dark:text-[#E8DEC8]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <CrossIcon className="w-3.5 h-3.5 text-[#B68D40] dark:text-[#D4B26E]" />
          {tpl.name}
        </span>
        <span className="hidden sm:inline opacity-80">{tpl.subtitle}</span>
      </div>
    </div>
  );
};
