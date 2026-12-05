import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Feather,
  FolderHeart,
  Heart,
  NotebookPen,
  Plus,
  Sparkles,
  Star,
} from 'lucide-react';
import { NOTEBOOK_COVERS } from '../../data/templates';
import {
  BibleVerseEntry,
  EntryType,
  GraceNotesDataState,
  NavSection,
  Notebook,
  PersonalNote,
  PrayerEntry,
} from '../../types/journal';
import {
  formatDisplayDate,
  getDailyVerse,
  getTodayIsoDate,
  stripHtml,
} from '../../utils/journalLogic';
import { CrossIcon, SafeArtImage } from '../ChristianOrnaments';

interface HomeViewProps {
  data: GraceNotesDataState;
  onNavigate: (section: NavSection) => void;
  onQuickCreatePrayer: () => void;
  onQuickCreateNote: () => void;
  onQuickAddVerse: () => void;
  onQuickCreateGratitude: () => void;
  onQuickCreateNotebook: () => void;
  onOpenEntry: (itemType: EntryType, id: string) => void;
  onContinueWriting: (itemType: 'prayer' | 'note' | 'reflection' | 'gratitude', id: string) => void;
  onSelectNotebook: (notebook: Notebook) => void;
  onSaveDailyVerse: () => void;
  onSelectPrayer?: (prayer: PrayerEntry) => void;
  onSelectNote?: (note: PersonalNote) => void;
  onSelectVerse?: (verse: BibleVerseEntry) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  onNavigate,
  onQuickCreatePrayer,
  onQuickCreateNote,
  onQuickAddVerse,
  onQuickCreateGratitude,
  onQuickCreateNotebook,
  onOpenEntry,
  onContinueWriting,
  onSelectNotebook,
  onSaveDailyVerse,
}) => {
  const today = getTodayIsoDate();
  const dailyVerse = getDailyVerse(today);

  const isDailyVerseSaved = data.verses.some(
    (v) =>
      v.book === dailyVerse.book &&
      v.chapter === dailyVerse.chapter &&
      v.verse === dailyVerse.verse
  );

  // Entrées récentes pour la section « Mon journal »
  const recentJournalEntries = [
    ...data.prayers.map((p) => ({
      id: p.id,
      type: 'prayer' as const,
      label: p.category || 'Prière',
      title: p.title,
      date: p.date,
      updatedAt: p.updatedAt,
      preview: stripHtml(p.content) || p.personalThoughts,
    })),
    ...data.notes.map((n) => {
      const nb = data.notebooks.find((b) => b.id === n.notebookId);
      return {
        id: n.id,
        type: 'note' as const,
        label: nb ? nb.title : 'Note personnelle',
        title: n.title,
        date: n.date,
        updatedAt: n.updatedAt,
        preview: stripHtml(n.content),
      };
    }),
    ...data.gratitudes.map((g) => ({
      id: g.id,
      type: 'gratitude' as const,
      label: 'Gratitude',
      title: g.title,
      date: g.date,
      updatedAt: g.updatedAt,
      preview: stripHtml(g.entryText) || g.reflection,
    })),
    ...data.reflections.map((r) => ({
      id: r.id,
      type: 'reflection' as const,
      label: r.category || 'Réflexion',
      title: r.title,
      date: r.date,
      updatedAt: r.updatedAt,
      preview: stripHtml(r.content) || r.lessonsLearned,
    })),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const resumeEntries = [
    ...data.prayers.map((p) => ({
      id: p.id,
      type: 'prayer' as const,
      kindLabel: 'Prière',
      title: p.title,
      updatedAt: p.updatedAt,
      preview: stripHtml(p.content),
    })),
    ...data.notes.map((n) => ({
      id: n.id,
      type: 'note' as const,
      kindLabel: 'Note personnelle',
      title: n.title,
      updatedAt: n.updatedAt,
      preview: stripHtml(n.content),
    })),
  ]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  return (
    <div className="space-y-12 max-w-6xl mx-auto">
      {/* En-tête éditorial chaleureux */}
      <section className="pt-2 pb-2 border-b border-[#EAE0D2] dark:border-[#2E2520]">
        <p className="text-xs font-medium text-[#8C6B3F] dark:text-[#D4B26E]">
          {formatDisplayDate(today)} · Sanctuaire personnel
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-2 text-balance leading-[1.12]">
          Bonjour et bienvenue dans votre espace personnel.
        </h1>
        <p className="mt-3 text-base text-[#5A4A40] dark:text-[#C5B9AD] max-w-2xl leading-relaxed">
          Un espace paisible pour écrire vos prières, garder vos pensées et conserver les paroles qui vous inspirent.
        </p>
      </section>

      {/* Section A — Que souhaitez-vous écrire aujourd'hui ? */}
      <section aria-labelledby="section-a-heading">
        <div className="mb-5">
          <h2
            id="section-a-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]"
          >
            Que souhaitez-vous écrire aujourd’hui ?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Écrire une prière',
              desc: 'Prenez un moment pour écrire vos prières personnelles.',
              icon: Heart,
              accent: 'text-[#6D2932] dark:text-[#E7CFA0]',
              onClick: onQuickCreatePrayer,
            },
            {
              title: 'Créer une note',
              desc: 'Notez librement vos pensées, vos idées et les choses importantes.',
              icon: NotebookPen,
              accent: 'text-[#5A3E2B] dark:text-[#D4B26E]',
              onClick: onQuickCreateNote,
            },
            {
              title: 'Exprimer ma gratitude',
              desc: 'Prenez le temps de noter les choses pour lesquelles vous êtes reconnaissante.',
              icon: Sparkles,
              accent: 'text-[#5F7464] dark:text-[#98B49E]',
              onClick: onQuickCreateGratitude,
            },
            {
              title: 'Ajouter un verset',
              desc: 'Conservez un passage biblique qui vous touche.',
              icon: BookOpen,
              accent: 'text-[#7C6F8C] dark:text-[#B9ADD0]',
              onClick: onQuickAddVerse,
            },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                type="button"
                onClick={action.onClick}
                className="text-left p-6 rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] hover:border-[#B68D40] dark:hover:border-[#C9A45C] transition-colors flex flex-col justify-between gap-5 group"
              >
                <div>
                  <Icon className={`w-5 h-5 ${action.accent} mb-4`} />
                  <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] group-hover:text-[#6D2932] dark:group-hover:text-[#D4B26E] transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-2 leading-relaxed">
                    {action.desc}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D2932] dark:text-[#D4B26E]">
                  Commencer
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section D — Un mot pour aujourd'hui (Verset biblique du jour) */}
      <section aria-labelledby="section-d-heading">
        <div className="rounded-3xl border border-[#E2D6C3] dark:border-[#3A3029] bg-[#FFFDF9] dark:bg-[#1E1916] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8C6B3F] dark:text-[#D4B26E]">
                <CrossIcon className="w-3.5 h-3.5" />
                <span id="section-d-heading">Un mot pour aujourd’hui</span>
              </div>

              <blockquote className="font-display italic text-2xl sm:text-3xl text-[#2C221E] dark:text-[#F4EFE6] mt-4 leading-snug">
                « {dailyVerse.text} »
              </blockquote>

              <p className="text-sm font-medium text-[#6D2932] dark:text-[#D4B26E] mt-3">
                {dailyVerse.reference} · {dailyVerse.translation}
              </p>

              <p className="text-sm text-[#5A4A40] dark:text-[#C5B9AD] mt-4 leading-relaxed max-w-xl">
                {dailyVerse.devotionalThought}
              </p>
              <p className="text-[11px] text-[#8A7B70] dark:text-[#968A80] mt-2">
                {dailyVerse.notice}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSaveDailyVerse}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap"
              >
                <Star className={`w-3.5 h-3.5 ${isDailyVerseSaved ? 'fill-current' : ''}`} />
                {isDailyVerseSaved ? 'Déjà enregistré dans Ma Bible' : 'Ajouter aux favoris'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('verses')}
                className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap"
              >
                Ouvrir Ma Bible
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px]">
            <SafeArtImage
              src="/src/assets/images/jesus_christ_art_1796460935036.jpg"
              alt="Illustration paisible de Jésus-Christ dans la lumière dorée"
              fallbackLabel="Un mot pour aujourd’hui"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent flex items-end p-6 text-white">
              <p className="font-display italic text-lg text-[#F8EFE0]">
                « Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos. »
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section B (Mon journal) + Section E (Continuer mes écritures) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                Mon journal
              </h2>
              <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5">
                Vos pages récemment écrites ou modifiées
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="text-xs font-medium text-[#6D2932] dark:text-[#D4B26E] hover:underline whitespace-nowrap"
            >
              Ouvrir mon journal de prière
            </button>
          </div>

          <div className="rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] divide-y divide-[#EFE7DA] dark:divide-[#2E2520]">
            {recentJournalEntries.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
                  Votre journal attend vos premiers mots.
                </p>
                <button
                  type="button"
                  onClick={onQuickCreatePrayer}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
                >
                  Écrire ma première prière
                </button>
              </div>
            ) : (
              recentJournalEntries.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => onOpenEntry(item.type, item.id)}
                  className="w-full text-left p-5 sm:px-6 hover:bg-[#FAF6EE] dark:hover:bg-[#251E1A] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                    <span>
                      {item.label} · {formatDisplayDate(item.date)}
                    </span>
                    <span className="text-[11px] text-[#8A7B70] dark:text-[#9C9086]">
                      Modifié le {formatDisplayDate(item.updatedAt.slice(0, 10))}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2 leading-relaxed">
                    {item.preview || 'Page prête à être complétée.'}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Section E — Continuer mes écritures */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              Continuer mes écritures
            </h2>
            <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5">
              Reprenez là où vous vous êtes arrêtée
            </p>
          </div>

          <div className="space-y-3">
            {resumeEntries.length === 0 ? (
              <div className="rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
                Vos prières et notes commencées apparaîtront ici pour reprendre facilement.
              </div>
            ) : (
              resumeEntries.map((item) => (
                <div
                  key={`resume-${item.type}-${item.id}`}
                  className="rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                      {item.kindLabel}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] truncate mt-0.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] line-clamp-1 mt-1">
                      {item.preview || 'Page en cours'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onContinueWriting(item.type, item.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] hover:border-[#6D2932] dark:hover:border-[#C9A45C] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] whitespace-nowrap shrink-0"
                  >
                    <Feather className="w-3.5 h-3.5" />
                    Continuer à écrire
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Section C — Mes carnets */}
      <section aria-labelledby="section-c-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="section-c-heading"
              className="font-display text-2xl sm:text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]"
            >
              Mes carnets
            </h2>
            <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5">
              Vos carnets personnels pour organiser vos prières, notes et réflexions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('notebooks')}
              className="px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap"
            >
              Voir tous les carnets
            </button>
            <button
              type="button"
              onClick={onQuickCreateNotebook}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Créer un carnet
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.notebooks.slice(0, 4).map((nb) => {
            const cover = NOTEBOOK_COVERS.find((c) => c.id === nb.coverId) || NOTEBOOK_COVERS[0];
            const count =
              data.notes.filter((n) => n.notebookId === nb.id).length +
              data.prayers.filter((p) => p.tags.includes(`carnet:${nb.id}`)).length +
              data.reflections.filter((r) => r.notebookId === nb.id).length;
            return (
              <button
                key={nb.id}
                type="button"
                onClick={() => onSelectNotebook(nb)}
                className="text-left rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] hover:border-[#B68D40] transition-colors overflow-hidden group"
              >
                <div className="h-24 w-full relative overflow-hidden">
                  <SafeArtImage src={cover.imageUrl} alt={nb.title} />
                  <span
                    className="absolute top-0 left-0 bottom-0 w-2"
                    style={{ backgroundColor: nb.color }}
                    aria-hidden="true"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] truncate group-hover:text-[#6D2932] dark:group-hover:text-[#D4B26E]">
                      {nb.title}
                    </h3>
                    <FolderHeart className="w-4 h-4 text-[#8C6B3F] dark:text-[#D4B26E] shrink-0" />
                  </div>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2 min-h-[2rem]">
                    {nb.description || 'Carnet personnel'}
                  </p>
                  <p className="text-xs font-medium text-[#8C6B3F] dark:text-[#D4B26E] mt-2 tabular-nums">
                    {count} {count <= 1 ? 'page' : 'pages'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
