import React, { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { CHRISTIAN_TEMPLATES, ChristianTemplate } from '../data/templates';
import { TemplateId } from '../types/journal';
import { CrossIcon, SafeArtImage, TemplatePageBanner } from './ChristianOrnaments';

interface TemplateSelectorProps {
  value: TemplateId;
  onChange: (templateId: TemplateId) => void;
  customBackgrounds?: string[];
  customBackground?: string;
  onCustomBackgroundChange?: (bg: string) => void;
  compact?: boolean;
  showBanner?: boolean;
  onToggleBanner?: (show: boolean) => void;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  value,
  onChange,
  customBackgrounds = [],
  customBackground = '',
  onCustomBackgroundChange,
  compact = false,
  showBanner,
  onToggleBanner,
}) => {
  const [previewTpl, setPreviewTpl] = useState<ChristianTemplate | null>(null);

  return (
    <div className="space-y-3">
      {typeof showBanner === 'boolean' && onToggleBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EFE7DA] dark:border-[#322923]">
          <span className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
            Afficher l’en-tête illustré sur la page d’écriture
          </span>
          <button
            type="button"
            onClick={() => onToggleBanner(!showBanner)}
            className="px-3 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
          >
            {showBanner ? 'Passer en papier épuré' : 'Afficher l’illustration'}
          </button>
        </div>
      )}

      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
        {CHRISTIAN_TEMPLATES.map((tpl) => {
          const active = value === tpl.id && !customBackground;
          return (
            <div
              key={tpl.id}
              className={`rounded-xl border overflow-hidden transition-all ${
                active
                  ? 'border-[#6D2932] dark:border-[#D4B26E] ring-1 ring-[#6D2932] dark:ring-[#D4B26E]'
                  : 'border-[#E5DCCF] dark:border-[#382E28] hover:border-[#B68D40]'
              } bg-white dark:bg-[#1E1916] flex flex-col`}
            >
              <button
                type="button"
                onClick={() => {
                  onChange(tpl.id);
                  if (onCustomBackgroundChange) onCustomBackgroundChange('');
                }}
                className="text-left flex-1"
              >
                <div className="h-16 w-full overflow-hidden relative">
                  {tpl.imageUrl ? (
                    <SafeArtImage src={tpl.imageUrl} alt={tpl.name} fallbackLabel={tpl.name} />
                  ) : tpl.motif === 'sky' ? (
                    <div className="w-full h-full bg-gradient-to-br from-[#DCE8F2] via-[#EFF5FA] to-[#FAF7F2] dark:from-[#1A242E] dark:to-[#16191D] flex items-center justify-center text-[#667E94]">
                      <CrossIcon className="w-4 h-4 opacity-70" />
                    </div>
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#F4ECDE] to-[#E6D9C2] dark:from-[#261E19] dark:to-[#1C1613] flex items-center justify-center text-[#8C6B3F] dark:text-[#D4B26E]">
                      <CrossIcon className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="p-2.5 pb-1.5">
                  <p className="text-xs font-semibold text-[#2C221E] dark:text-[#F4EFE6] truncate">
                    {tpl.name}
                  </p>
                  <p className="text-[11px] text-[#6E5E53] dark:text-[#B9ADA2] truncate">
                    {tpl.subtitle}
                  </p>
                </div>
              </button>
              <div className="px-2.5 pb-2 flex items-center justify-between text-[11px]">
                <span className={active ? 'font-semibold text-[#6D2932] dark:text-[#D4B26E]' : 'text-[#8A7B70]'}>
                  {active ? 'Appliqué' : 'Cliquer pour choisir'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewTpl(tpl)}
                  aria-label={`Aperçu du modèle ${tpl.name}`}
                  className="inline-flex items-center gap-1 text-[#6E5E53] dark:text-[#B9ADA2] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
                >
                  <Eye className="w-3 h-3" />
                  Aperçu
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {onCustomBackgroundChange && customBackgrounds.length > 0 && (
        <div className="pt-2">
          <p className="text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-2">
            Vos arrière-plans importés
          </p>
          <div className="flex flex-wrap gap-2">
            {customBackgrounds.map((bg, idx) => (
              <button
                key={`${bg.slice(0, 24)}-${idx}`}
                type="button"
                onClick={() => onCustomBackgroundChange(bg)}
                className={`w-20 h-12 rounded-lg overflow-hidden border transition-all ${
                  customBackground === bg
                    ? 'border-[#6D2932] ring-1 ring-[#6D2932] dark:border-[#D4B26E]'
                    : 'border-[#E5DCCF] dark:border-[#382E28]'
                }`}
                aria-label={`Appliquer l’arrière-plan personnalisé ${idx + 1}`}
              >
                <img src={bg} alt={`Thème personnalisé ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {previewTpl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu du modèle ${previewTpl.name}`}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <div className={`max-w-lg w-full rounded-2xl border ${previewTpl.borderClass} ${previewTpl.lightSurface} ${previewTpl.darkSurface} overflow-hidden shadow-xl`}>
            <TemplatePageBanner templateId={previewTpl.id} title={previewTpl.name} />
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                    {previewTpl.name}
                  </h3>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5">
                    {previewTpl.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  aria-label="Fermer l’aperçu"
                  className="p-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 rounded-xl border border-[#EFE7DA] dark:border-[#322923] font-reading text-sm leading-relaxed text-[#4A3A30] dark:text-[#DDD4C9]">
                « Seigneur, merci pour ce moment de paix. Aide-moi à déposer mes pensées devant Toi avec confiance et sérénité. »
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(previewTpl.id);
                    if (onCustomBackgroundChange) onCustomBackgroundChange('');
                    setPreviewTpl(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
                >
                  Appliquer ce modèle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
