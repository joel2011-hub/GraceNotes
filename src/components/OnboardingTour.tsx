import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, FolderHeart, Heart, Sparkles, X } from 'lucide-react';
import { CrossIcon, SafeArtImage } from './ChristianOrnaments';

interface OnboardingTourProps {
  open: boolean;
  onComplete: () => void;
}

const TOUR_STEPS = [
  {
    id: 'welcome',
    badge: 'Bienvenue',
    title: 'Bienvenue dans GraceNotes',
    description:
      'Votre espace personnel pour écrire vos prières, conserver vos pensées et garder vos versets bibliques préférés.',
    image: '/src/assets/images/holy_bible_light_1796460934463.jpg',
    imageAlt: 'Sainte Bible ouverte baignée de lumière matinale',
    icon: CrossIcon,
    primaryLabel: 'Découvrir mon espace',
  },
  {
    id: 'prayer',
    badge: 'Étape 1 sur 4',
    title: 'Mon journal de prière',
    description:
      'Écrivez vos prières librement et retrouvez-les quand vous le souhaitez.',
    image: '/src/assets/images/golden_cross_parchment_1796460937388.jpg',
    imageAlt: 'Croix dorée sur parchemin crème',
    icon: Heart,
    primaryLabel: 'Suivant',
  },
  {
    id: 'notebooks',
    badge: 'Étape 2 sur 4',
    title: 'Mes carnets',
    description:
      'Organisez vos écrits dans différents carnets personnalisés.',
    image: '/src/assets/images/olive_branch_cream_1796460935392.jpg',
    imageAlt: 'Rameau d’olivier sur papier coton',
    icon: FolderHeart,
    primaryLabel: 'Suivant',
  },
  {
    id: 'verses',
    badge: 'Étape 3 sur 4',
    title: 'Mes versets bibliques',
    description:
      'Enregistrez les passages bibliques qui vous inspirent.',
    image: '/src/assets/images/heavenly_dove_sky_1796460936234.jpg',
    imageAlt: 'Aube céleste et colombe paisible',
    icon: BookOpen,
    primaryLabel: 'Suivant',
  },
  {
    id: 'personal',
    badge: 'Étape 4 sur 4',
    title: 'Mon espace personnel',
    description:
      'Personnalisez vos pages avec de magnifiques thèmes et arrière-plans.',
    image: '/src/assets/images/jesus_christ_art_1796460935036.jpg',
    imageAlt: 'Illustration paisible du Bon Berger',
    icon: Sparkles,
    primaryLabel: 'Commencer à écrire',
  },
];

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ open, onComplete }) => {
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx] || TOUR_STEPS[0];
  const Icon = step.icon;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guide de bienvenue GraceNotes"
      className="no-print fixed inset-0 z-50 bg-[#1B1512]/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-3xl w-full rounded-3xl overflow-hidden bg-[#FFFDF9] dark:bg-[#1E1916] border border-[#E5DCCF] dark:border-[#3A302A] shadow-xl grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 relative min-h-[210px] md:min-h-[420px]">
          <SafeArtImage
            src={step.image}
            alt={step.imageAlt}
            fallbackLabel={step.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="text-xs font-medium text-[#E7CFA0]">{step.badge}</p>
          </div>
        </div>

        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C6B3F] dark:text-[#D4B26E]">
                <Icon className="w-4 h-4" />
                GraceNotes
              </span>
              <button
                type="button"
                onClick={onComplete}
                aria-label="Passer l’introduction"
                className="inline-flex items-center gap-1 text-xs text-[#6E5E53] dark:text-[#B9ADA2] hover:text-[#2C221E] dark:hover:text-white px-2 py-1 rounded-lg"
              >
                Passer
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-5 text-balance">
              {step.title}
            </h2>
            <p className="mt-3 text-base text-[#5A4A40] dark:text-[#CFC3B7] leading-relaxed">
              {step.description}
            </p>
          </div>

          <div className="mt-8 pt-5 border-t border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" aria-label="Progression de la visite">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  aria-label={`Aller à l’étape ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIdx
                      ? 'w-6 bg-[#6D2932] dark:bg-[#C9A45C]'
                      : 'w-2 bg-[#DFD4C4] dark:bg-[#3C312B]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {stepIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Précédent
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    onComplete();
                  } else {
                    setStepIdx((i) => i + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] dark:bg-[#C9A45C] dark:text-[#1A1412] text-white text-xs font-semibold whitespace-nowrap"
              >
                {step.primaryLabel}
                {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
