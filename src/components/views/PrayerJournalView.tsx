import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Copy,
  Feather,
  LayoutGrid,
  List as ListIcon,
  Lock,
  Palette,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { DEFAULT_PRAYER_CATEGORIES } from '../../data/bibleData';
import { getTemplateById } from '../../data/templates';
import { SaveResult } from '../../services/storageService';
import {
  AttachmentItem,
  EditorFont,
  PrayerEntry,
  SaveState,
  TemplateId,
} from '../../types/journal';
import {
  formatDisplayDate,
  generateId,
  getTodayIsoDate,
  normalizeFrenchText,
  stripHtml,
} from '../../utils/journalLogic';
import { joinPrayerPersonalNotes, splitPrayerPersonalNotes } from '../../utils/syncQueue';
import { AttachmentPanel } from '../AttachmentPanel';
import { CrossIcon, TemplatePageBanner } from '../ChristianOrnaments';
import { ConfirmModal } from '../ConfirmModal';
import { ExportBar } from '../ExportBar';
import { RichTextEditor } from '../RichTextEditor';
import { TemplateSelector } from '../TemplateSelector';

export type PrayerViewMode = 'library' | 'reading' | 'editing';

interface PrayerJournalViewProps {
  userId: string;
  prayers: PrayerEntry[];
  customCategories: string[];
  attachments: AttachmentItem[];
  selectedId: string | null;
  viewMode: PrayerViewMode;
  onViewModeChange: (mode: PrayerViewMode) => void;
  preferredFont: EditorFont;
  preferredFontSize: '15px' | '17px' | '19px';
  showTemplateBanner: boolean;
  onChangePreferences: (patch: {
    preferredFont?: EditorFont;
    preferredFontSize?: '15px' | '17px' | '19px';
    showTemplateBanner?: boolean;
  }) => void;
  onSelectId: (id: string | null) => void;
  onSavePrayer: (prayer: PrayerEntry, isNew: boolean) => Promise<SaveResult>;
  onDeletePrayer: (id: string) => void;
  onAddCustomCategory: (cat: string) => void;
  onAddAttachment: (att: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
  onDirtyChange?: (dirty: boolean, flushFn: (() => Promise<void>) | null) => void;
}

export const PrayerJournalView: React.FC<PrayerJournalViewProps> = ({
  userId,
  prayers,
  customCategories,
  attachments,
  selectedId,
  viewMode,
  onViewModeChange,
  preferredFont,
  preferredFontSize,
  showTemplateBanner,
  onChangePreferences,
  onSelectId,
  onSavePrayer,
  onDeletePrayer,
  onAddCustomCategory,
  onAddAttachment,
  onRemoveAttachment,
  onDirtyChange,
}) => {
  const allCategories = Array.from(new Set([...DEFAULT_PRAYER_CATEGORIES, ...customCategories]));

  const [libraryLayout, setLibraryLayout] = useState<'journal' | 'grid'>('journal');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showDetailsDrawer, setShowDetailsDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [verseInput, setVerseInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrayerEntry | null>(null);

  const activePrayer = prayers.find((p) => p.id === selectedId) || null;
  const [draft, setDraft] = useState<PrayerEntry | null>(activePrayer);
  const [thoughtsDraft, setThoughtsDraft] = useState('');
  const [additionalNotesDraft, setAdditionalNotesDraft] = useState('');

  const draftRef = useRef<PrayerEntry | null>(null);
  const activeRef = useRef<PrayerEntry | null>(null);
  draftRef.current = draft;
  activeRef.current = activePrayer;

  // Sync draft when selected prayer changes
  useEffect(() => {
    if (selectedId) {
      const found = prayers.find((p) => p.id === selectedId) || null;
      if (found) {
        setDraft(found);
        const split = splitPrayerPersonalNotes(found.personalThoughts);
        setThoughtsDraft(split.thoughts);
        setAdditionalNotesDraft(split.additionalNotes);
      }
    } else {
      setDraft(null);
    }
  }, [selectedId]);

  const isDraftDirty = (candidate: PrayerEntry | null, baseline: PrayerEntry | null): boolean => {
    if (!candidate || !baseline) return false;
    return (
      candidate.title !== baseline.title ||
      candidate.date !== baseline.date ||
      candidate.category !== baseline.category ||
      candidate.content !== baseline.content ||
      candidate.personalThoughts !== baseline.personalThoughts ||
      candidate.isFavorite !== baseline.isFavorite ||
      candidate.templateId !== baseline.templateId ||
      JSON.stringify(candidate.relatedVerses) !== JSON.stringify(baseline.relatedVerses) ||
      JSON.stringify(candidate.tags) !== JSON.stringify(baseline.tags)
    );
  };

  const commitSave = async (target: PrayerEntry | null): Promise<void> => {
    if (!target || !target.title.trim()) return;
    setSaveStatus('saving');
    const nowIso = new Date().toISOString();
    const res = await onSavePrayer({ ...target, updatedAt: nowIso }, false);
    if (res.ok) {
      setSaveStatus('saved');
      setLastSavedAt(res.savedAt || nowIso);
    } else {
      setSaveStatus('error');
    }
  };

  // Report dirty state & flush handler to parent App for safe navigation
  useEffect(() => {
    const dirty = isDraftDirty(draft, activePrayer);
    if (onDirtyChange) {
      onDirtyChange(dirty, async () => {
        if (draftRef.current && isDraftDirty(draftRef.current, activeRef.current)) {
          await commitSave(draftRef.current);
        }
      });
    }
    return () => {
      if (onDirtyChange) onDirtyChange(false, null);
    };
  }, [draft, activePrayer]);

  // Autosave with 550ms debounce
  useEffect(() => {
    if (!draft || !activePrayer) return;
    if (!isDraftDirty(draft, activePrayer)) return;
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      void commitSave(draft);
    }, 550);
    return () => clearTimeout(timer);
  }, [draft]);

  const updateThoughtsAndExtra = (nextThoughts: string, nextExtra: string) => {
    setThoughtsDraft(nextThoughts);
    setAdditionalNotesDraft(nextExtra);
    const combined = joinPrayerPersonalNotes(nextThoughts, nextExtra);
    setDraft((prev) => (prev ? { ...prev, personalThoughts: combined } : prev));
  };

  const handleCreateNew = async () => {
    if (draft && isDraftDirty(draft, activePrayer)) {
      await commitSave(draft);
    }
    const nowIso = new Date().toISOString();
    const fresh: PrayerEntry = {
      id: generateId('pr'),
      userId,
      title: '',
      date: getTodayIsoDate(),
      category: categoryFilter !== 'All' ? categoryFilter : 'Demandes personnelles',
      content: '<p></p>',
      relatedVerses: [],
      personalThoughts: '',
      tags: [],
      isFavorite: false,
      isPrivate: true,
      templateId: 'elegant-cross',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const savePayload = { ...fresh, title: 'Nouvelle prière' };
    await onSavePrayer(savePayload, true);
    onSelectId(fresh.id);
    setDraft(savePayload);
    setThoughtsDraft('');
    setAdditionalNotesDraft('');
    setSaveStatus('saved');
    setLastSavedAt(nowIso);
    onViewModeChange('editing');
  };

  const handleDuplicate = async (source: PrayerEntry) => {
    const nowIso = new Date().toISOString();
    const copy: PrayerEntry = {
      ...source,
      id: generateId('pr'),
      title: `${source.title || 'Prière'} (Copie)`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await onSavePrayer(copy, true);
    onSelectId(copy.id);
    setDraft(copy);
    const split = splitPrayerPersonalNotes(copy.personalThoughts);
    setThoughtsDraft(split.thoughts);
    setAdditionalNotesDraft(split.additionalNotes);
    onViewModeChange('reading');
  };

  const handleBackToLibrary = async () => {
    if (draft && isDraftDirty(draft, activePrayer)) {
      await commitSave(draft);
    }
    setIsFullscreen(false);
    onSelectId(null);
    onViewModeChange('library');
  };

  const filteredPrayers = prayers
    .filter((p) => {
      if (favoritesOnly && !p.isFavorite) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (dateFilter && p.date !== dateFilter) return false;
      if (searchQuery.trim()) {
        const q = normalizeFrenchText(searchQuery.trim());
        const hay = normalizeFrenchText(
          `${p.title} ${p.category} ${stripHtml(p.content)} ${p.personalThoughts} ${p.tags.join(' ')} ${p.relatedVerses.join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCategoryInput.trim();
    if (!cleaned) return;
    if (!allCategories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      onAddCustomCategory(cleaned);
    }
    if (draft) setDraft({ ...draft, category: cleaned });
    setNewCategoryInput('');
  };

  const tpl = getTemplateById(draft?.templateId || activePrayer?.templateId);
  const categoryOptions =
    draft && !allCategories.includes(draft.category)
      ? [...allCategories, draft.category]
      : allCategories;

  // =========================================================================
  // VUE 1 : BIBLIOTHÈQUE DU JOURNAL DE PRIÈRE
  // =========================================================================
  if (viewMode === 'library' || !activePrayer || !draft) {
    const hasFilters = Boolean(searchQuery.trim() || categoryFilter !== 'All' || dateFilter || favoritesOnly);

    return (
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* En-tête à 3 éléments */}
        <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              Mon journal de prière
            </h1>
            <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
              Un espace personnel pour écrire librement vos prières, exprimer vos pensées et garder une trace de votre cheminement spirituel.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Écrire une nouvelle prière
          </button>
        </header>

        {/* Barre de recherche, filtres et mode d'affichage */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[210px] max-w-sm">
              <Search className="w-4 h-4 text-[#8A7B70] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher dans mes prières..."
                aria-label="Rechercher une prière"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-sm"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrer par catégorie"
              className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs font-medium"
            >
              <option value="All">Toutes les catégories ({prayers.length})</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filtrer par date"
              className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs"
            />

            <button
              type="button"
              onClick={() => setFavoritesOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium whitespace-nowrap ${
                favoritesOnly
                  ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                  : 'border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-[#5A4A40] dark:text-[#CFC3B7]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
              Favoris
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                  setDateFilter('');
                  setFavoritesOnly(false);
                }}
                className="text-xs font-medium text-[#6D2932] dark:text-[#D4B26E] hover:underline px-2"
              >
                Réinitialiser
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] p-1">
            <button
              type="button"
              onClick={() => setLibraryLayout('journal')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                libraryLayout === 'journal'
                  ? 'bg-[#6D2932] text-white dark:bg-[#C9A45C] dark:text-[#1A1412]'
                  : 'text-[#6E5E53] dark:text-[#B9ADA2]'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              Vue Journal
            </button>
            <button
              type="button"
              onClick={() => setLibraryLayout('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                libraryLayout === 'grid'
                  ? 'bg-[#6D2932] text-white dark:bg-[#C9A45C] dark:text-[#1A1412]'
                  : 'text-[#6E5E53] dark:text-[#B9ADA2]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Vue Grille
            </button>
          </div>
        </div>

        {/* Liste des prières ou état vide chaleureux */}
        {filteredPrayers.length === 0 ? (
          <div className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-12 text-center max-w-2xl mx-auto">
            <CrossIcon className="w-7 h-7 text-[#B68D40] mx-auto mb-4" />
            <h2 className="font-display text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              {prayers.length === 0 ? 'Votre journal commence ici.' : 'Aucune prière trouvée.'}
            </h2>
            <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-2 leading-relaxed max-w-md mx-auto">
              {prayers.length === 0
                ? 'Prenez votre temps pour écrire votre première prière. Vous pourrez la retrouver ici à tout moment.'
                : 'Aucune prière ne correspond aux filtres sélectionnés. Modifiez votre recherche ou écrivez une nouvelle prière.'}
            </p>
            <button
              type="button"
              onClick={handleCreateNew}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-sm font-medium"
            >
              Écrire ma première prière
            </button>
          </div>
        ) : libraryLayout === 'journal' ? (
          <div className="space-y-4">
            {filteredPrayers.map((p) => {
              const preview = stripHtml(p.content);
              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-7 hover:border-[#C9A45C] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{p.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDisplayDate(p.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#6E5E53] dark:text-[#B9ADA2]">
                        <Lock className="w-3 h-3" /> Privée
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {p.isFavorite && (
                        <Star className="w-3.5 h-3.5 fill-[#B68D40] text-[#B68D40]" />
                      )}
                      <span className="text-[11px] text-[#8A7B70] dark:text-[#9C9086]">
                        Modifié le {formatDisplayDate(p.updatedAt.slice(0, 10))}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectId(p.id);
                      onViewModeChange('reading');
                    }}
                    className="text-left block w-full mt-2 group"
                  >
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] group-hover:text-[#6D2932] dark:group-hover:text-[#D4B26E] transition-colors">
                      {p.title}
                    </h2>
                    <p className="mt-2 font-reading text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] line-clamp-3 leading-relaxed">
                      {preview || p.personalThoughts || 'Page prête à être complétée.'}
                    </p>
                  </button>

                  <div className="mt-5 pt-4 border-t border-[#EFE7DA] dark:border-[#2E2520] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectId(p.id);
                          onViewModeChange('reading');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D2932] dark:text-[#D4B26E] hover:underline"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Lire la prière complète
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectId(p.id);
                          onViewModeChange('editing');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A4A40] dark:text-[#CFC3B7] hover:text-[#2C221E] dark:hover:text-white"
                      >
                        <Feather className="w-3.5 h-3.5" />
                        Continuer à écrire
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Supprimer « ${p.title} »`}
                      className="text-xs text-[#8E2A34] dark:text-[#F4A7AD] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPrayers.map((p) => {
              const cardTpl = getTemplateById(p.templateId);
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border ${cardTpl.borderClass} ${cardTpl.lightSurface} ${cardTpl.darkSurface} p-5 flex flex-col justify-between gap-4`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectId(p.id);
                      onViewModeChange('reading');
                    }}
                    className="text-left block"
                  >
                    <div className="flex items-center justify-between text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                      <span>{p.category}</span>
                      {p.isFavorite && <Star className="w-3.5 h-3.5 fill-current" />}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-2 line-clamp-2">
                      {p.title}
                    </h2>
                    <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                      {formatDisplayDate(p.date)}
                    </p>
                    <p className="font-reading text-sm text-[#5A4A40] dark:text-[#C5B9AD] mt-3 line-clamp-4 leading-relaxed">
                      {stripHtml(p.content) || p.personalThoughts || 'Page prête à être complétée.'}
                    </p>
                  </button>
                  <div className="pt-3 border-t border-[#EFE7DA] dark:border-[#322923] flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectId(p.id);
                        onViewModeChange('reading');
                      }}
                      className="font-semibold text-[#6D2932] dark:text-[#D4B26E] hover:underline"
                    >
                      Lire la suite
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectId(p.id);
                        onViewModeChange('editing');
                      }}
                      className="text-[#5A4A40] dark:text-[#CFC3B7] hover:underline"
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmModal
          open={!!deleteTarget}
          title="Supprimer cette prière ?"
          message="Voulez-vous vraiment supprimer cette prière ? Cette action ne pourra pas être annulée."
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) {
              onDeletePrayer(deleteTarget.id);
              setDeleteTarget(null);
            }
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // VUE 2 : LECTURE COMPLÈTE DE LA PRIÈRE
  // =========================================================================
  if (viewMode === 'reading') {
    const entryAttachments = attachments.filter(
      (a) => a.entryType === 'prayer' && a.entryId === activePrayer.id
    );
    const { thoughts, additionalNotes } = splitPrayerPersonalNotes(activePrayer.personalThoughts);

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToLibrary}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5A4A40] dark:text-[#CFC3B7] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au journal de prière
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onViewModeChange('editing')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              Continuer à écrire
            </button>
            <button
              type="button"
              onClick={() => handleDuplicate(activePrayer)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Dupliquer
            </button>
            <button
              type="button"
              onClick={() =>
                onSavePrayer(
                  {
                    ...activePrayer,
                    isFavorite: !activePrayer.isFavorite,
                    updatedAt: new Date().toISOString(),
                  },
                  false
                )
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap ${
                activePrayer.isFavorite
                  ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                  : 'border-[#DFD4C4] dark:border-[#3C312B] text-[#4A3525] dark:text-[#E8DEC8]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${activePrayer.isFavorite ? 'fill-current' : ''}`} />
              {activePrayer.isFavorite ? 'En favoris' : 'Favori'}
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(activePrayer)}
              aria-label={`Supprimer « ${activePrayer.title} »`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5C6C8] dark:border-[#5D3437] text-xs font-medium text-[#8E2A34] dark:text-[#F4A7AD] whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Supprimer
            </button>
          </div>
        </div>

        <article
          className={`rounded-3xl border ${tpl.borderClass} ${tpl.lightSurface} ${tpl.darkSurface} overflow-hidden`}
        >
          <TemplatePageBanner
            templateId={activePrayer.templateId}
            title={activePrayer.title}
            visible={showTemplateBanner}
          />

          <div className="p-7 sm:p-12 max-w-3xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
              <span className="inline-flex items-center gap-1 text-[#6E5E53] dark:text-[#B9ADA2]">
                <Lock className="w-3.5 h-3.5" /> Prière privée
              </span>
              <span aria-hidden="true">·</span>
              <span>{activePrayer.category}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDisplayDate(activePrayer.date)}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] text-balance leading-[1.15]">
              {activePrayer.title}
            </h1>

            <div
              className="journal-prose pt-4 border-t border-[#EFE7DA] dark:border-[#322923]"
              dangerouslySetInnerHTML={{
                __html:
                  activePrayer.content ||
                  '<p class="italic text-[#8A7B70]">Cette prière est encore vierge. Cliquez sur « Continuer à écrire » pour commencer.</p>',
              }}
            />

            {activePrayer.relatedVerses.length > 0 && (
              <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#322923]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8C6B3F] dark:text-[#D4B26E] mb-2">
                  Versets bibliques associés
                </h2>
                <p className="font-reading text-sm text-[#4A3A30] dark:text-[#DDD4C9]">
                  {activePrayer.relatedVerses.join(' · ')}
                </p>
              </div>
            )}

            {(thoughts || additionalNotes) && (
              <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#322923] space-y-4">
                {thoughts && (
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8C6B3F] dark:text-[#D4B26E] mb-1.5">
                      Pensées personnelles
                    </h2>
                    <p className="font-reading text-sm sm:text-base text-[#4A3A30] dark:text-[#DDD4C9] whitespace-pre-wrap leading-relaxed">
                      {thoughts}
                    </p>
                  </div>
                )}
                {additionalNotes && (
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8C6B3F] dark:text-[#D4B26E] mb-1.5">
                      Notes supplémentaires
                    </h2>
                    <p className="font-reading text-sm sm:text-base text-[#4A3A30] dark:text-[#DDD4C9] whitespace-pre-wrap leading-relaxed">
                      {additionalNotes}
                    </p>
                  </div>
                )}
              </div>
            )}

            {entryAttachments.length > 0 && (
              <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#322923] space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8C6B3F] dark:text-[#D4B26E]">
                  Images et pièces jointes
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {entryAttachments.map((att) =>
                    att.mimeType.startsWith('image/') ? (
                      <img
                        key={att.id}
                        src={att.dataUrl}
                        alt={att.fileName}
                        className="rounded-xl border border-[#E5DCCF] dark:border-[#382E28] max-h-72 w-full object-cover"
                      />
                    ) : (
                      <a
                        key={att.id}
                        href={att.dataUrl}
                        download={att.fileName}
                        className="p-3 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:underline"
                      >
                        Document PDF : {att.fileName}
                      </a>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="no-print pt-6 border-t border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onViewModeChange('editing')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium"
              >
                <Pencil className="w-3.5 h-3.5" />
                Modifier cette prière
              </button>

              <ExportBar
                title={activePrayer.title}
                subtitle={`Prière personnelle · ${activePrayer.category} · ${formatDisplayDate(activePrayer.date)}`}
                htmlContent={`${activePrayer.content}${
                  thoughts ? `<p><strong>Pensées personnelles :</strong> ${thoughts}</p>` : ''
                }${
                  additionalNotes
                    ? `<p><strong>Notes supplémentaires :</strong> ${additionalNotes}</p>`
                    : ''
                }`}
              />
            </div>
          </div>
        </article>

        <ConfirmModal
          open={!!deleteTarget}
          title="Supprimer cette prière ?"
          message="Voulez-vous vraiment supprimer cette prière ? Cette action ne pourra pas être annulée."
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) {
              onDeletePrayer(deleteTarget.id);
              setDeleteTarget(null);
              onViewModeChange('library');
            }
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // VUE 3 : ÉDITION SANS DISTRACTION (PLEINE PAGE OU PLEIN ÉCRAN)
  // =========================================================================
  const containerClass = isFullscreen
    ? 'fixed inset-0 z-40 overflow-y-auto bg-[#FAF7F2] dark:bg-[#15110F] px-4 sm:px-8 py-6'
    : 'max-w-4xl mx-auto space-y-5';

  return (
    <div className={containerClass}>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                if (draft && isDraftDirty(draft, activePrayer)) {
                  await commitSave(draft);
                }
                setIsFullscreen(false);
                onViewModeChange('reading');
              }}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5A4A40] dark:text-[#CFC3B7] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
            >
              <ArrowLeft className="w-4 h-4" />
              Terminer et lire
            </button>
            <button
              type="button"
              onClick={handleBackToLibrary}
              className="text-xs text-[#8A7B70] dark:text-[#9C9086] hover:underline"
            >
              Retour au journal
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, isFavorite: !draft.isFavorite })}
              aria-label={draft.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                draft.isFavorite
                  ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                  : 'border-[#DFD4C4] dark:border-[#3C312B] text-[#5A4A40] dark:text-[#C8BCB0]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${draft.isFavorite ? 'fill-current' : ''}`} />
              {draft.isFavorite ? 'En favoris' : 'Favori'}
            </button>

            <button
              type="button"
              onClick={() => setShowThemePicker((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8]"
            >
              <Palette className="w-3.5 h-3.5" />
              Thème de page
            </button>

            <button
              type="button"
              onClick={() => setDeleteTarget(draft)}
              aria-label={`Supprimer « ${draft.title} »`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E5C6C8] dark:border-[#5D3437] text-xs font-medium text-[#8E2A34] dark:text-[#F4A7AD]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Supprimer
            </button>
          </div>
        </div>

        <div className={`rounded-3xl border ${tpl.borderClass} ${tpl.lightSurface} ${tpl.darkSurface} overflow-hidden`}>
          <TemplatePageBanner
            templateId={draft.templateId}
            title={draft.title}
            visible={showTemplateBanner}
          />

          <div className="p-6 sm:p-10 space-y-6">
            {showThemePicker && (
              <div className="no-print p-5 rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white/85 dark:bg-[#171311]">
                <p className="text-xs font-semibold mb-3 text-[#2C221E] dark:text-[#F4EFE6]">
                  Choisir un modèle de page chrétien
                </p>
                <TemplateSelector
                  value={draft.templateId}
                  onChange={(tid: TemplateId) => setDraft({ ...draft, templateId: tid })}
                  showBanner={showTemplateBanner}
                  onToggleBanner={(show) => onChangePreferences({ showTemplateBanner: show })}
                  compact
                />
              </div>
            )}

            {/* Titre */}
            <div>
              <label htmlFor="prayer-title-input" className="sr-only">
                Titre de la prière
              </label>
              <input
                id="prayer-title-input"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Donnez un titre à votre prière..."
                className="w-full font-display text-3xl sm:text-4xl font-semibold bg-transparent border-0 border-b border-[#EFE7DA] dark:border-[#322923] focus:border-[#C9A45C] focus:outline-none text-[#2C221E] dark:text-[#F4EFE6] pb-2"
              />
            </div>

            {/* Date & Catégorie */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="prayer-date" className="flex items-center gap-1 text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Date de la prière
                </label>
                <input
                  id="prayer-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                />
              </div>

              <div>
                <label htmlFor="prayer-category" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Catégorie
                </label>
                <select
                  id="prayer-category"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleAddCategory} className="no-print">
                <label htmlFor="custom-prayer-cat" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Nouvelle catégorie personnelle
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="custom-prayer-cat"
                    type="text"
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="ex. Intercession"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
                  >
                    Ajouter
                  </button>
                </div>
              </form>
            </div>

            {/* Éditeur principal spacieux et illimité */}
            <RichTextEditor
              value={draft.content}
              onChange={(html) => setDraft((prev) => (prev ? { ...prev, content: html } : prev))}
              placeholder="Prenez votre temps. Écrivez librement tout ce que vous souhaitez exprimer..."
              saveStatus={saveStatus}
              lastSavedAt={lastSavedAt}
              onManualSave={() => void commitSave(draft)}
              onRetrySave={() => void commitSave(draft)}
              fontChoice={preferredFont}
              onFontChoiceChange={(f) => onChangePreferences({ preferredFont: f })}
              fontSize={preferredFontSize}
              onFontSizeChange={(s) => onChangePreferences({ preferredFontSize: s })}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen((f) => !f)}
            />

            {/* Détails optionnels repliables */}
            <div className="no-print pt-2">
              <button
                type="button"
                onClick={() => setShowDetailsDrawer((o) => !o)}
                className="text-xs font-semibold text-[#6D2932] dark:text-[#D4B26E] hover:underline"
              >
                {showDetailsDrawer
                  ? '− Masquer les détails personnels (versets, pensées, pièces jointes)'
                  : '+ Ajouter des versets bibliques, pensées personnelles, notes ou pièces jointes'}
              </button>

              {showDetailsDrawer && (
                <div className="mt-4 pt-5 border-t border-[#EFE7DA] dark:border-[#322923] space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="related-verse-input" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                        Versets bibliques associés
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="related-verse-input"
                          type="text"
                          value={verseInput}
                          onChange={(e) => setVerseInput(e.target.value)}
                          placeholder="ex. Psaumes 23:1"
                          className="flex-1 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const v = verseInput.trim();
                            if (!v || draft.relatedVerses.includes(v)) return;
                            setDraft({ ...draft, relatedVerses: [...draft.relatedVerses, v].slice(0, 20) });
                            setVerseInput('');
                          }}
                          className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                        >
                          Associer
                        </button>
                      </div>
                      {draft.relatedVerses.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#6D2932] dark:text-[#D4B26E]">
                          {draft.relatedVerses.map((v) => (
                            <span key={v} className="inline-flex items-center gap-1">
                              {v}
                              <button
                                type="button"
                                aria-label={`Retirer le verset ${v}`}
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    relatedVerses: draft.relatedVerses.filter((item) => item !== v),
                                  })
                                }
                                className="text-[#8A7B70] hover:text-[#8E2A34]"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="prayer-tag-input" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                        Mots-clés
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="prayer-tag-input"
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          placeholder="ex. matin, paix"
                          className="flex-1 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const t = tagInput.trim().toLowerCase();
                            if (!t || draft.tags.includes(t)) return;
                            setDraft({ ...draft, tags: [...draft.tags, t].slice(0, 15) });
                            setTagInput('');
                          }}
                          className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                        >
                          Ajouter
                        </button>
                      </div>
                      {draft.tags.filter((t) => !t.startsWith('carnet:')).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                          {draft.tags
                            .filter((t) => !t.startsWith('carnet:'))
                            .map((t) => (
                              <span key={t} className="inline-flex items-center gap-1">
                                #{t}
                                <button
                                  type="button"
                                  aria-label={`Retirer le mot-clé ${t}`}
                                  onClick={() =>
                                    setDraft({ ...draft, tags: draft.tags.filter((x) => x !== t) })
                                  }
                                  className="hover:text-[#8E2A34]"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prayer-thoughts" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                      Pensées personnelles
                    </label>
                    <textarea
                      id="prayer-thoughts"
                      rows={3}
                      value={thoughtsDraft}
                      onChange={(e) => updateThoughtsAndExtra(e.target.value, additionalNotesDraft)}
                      placeholder="Notez vos réflexions intérieures ou ce que vous avez ressenti en priant..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="prayer-extra-notes" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                      Notes supplémentaires (réponses aux prières, suites...)
                    </label>
                    <textarea
                      id="prayer-extra-notes"
                      rows={3}
                      value={additionalNotesDraft}
                      onChange={(e) => updateThoughtsAndExtra(thoughtsDraft, e.target.value)}
                      placeholder="Ajoutez ici des notes de suivi au fil des jours..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                    />
                  </div>

                  <AttachmentPanel
                    entryType="prayer"
                    entryId={draft.id}
                    userId={userId}
                    attachments={attachments}
                    onAddAttachment={onAddAttachment}
                    onRemoveAttachment={onRemoveAttachment}
                  />
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                {saveStatus === 'saving'
                  ? 'Enregistrement en cours...'
                  : saveStatus === 'error'
                  ? 'Impossible d’enregistrer. Réessayez.'
                  : 'Enregistré.'}
              </span>
              <ExportBar
                title={draft.title || 'Prière personnelle'}
                subtitle={`Prière personnelle · ${draft.category} · ${formatDisplayDate(draft.date)}`}
                htmlContent={`${draft.content}${
                  thoughtsDraft ? `<p><strong>Pensées personnelles :</strong> ${thoughtsDraft}</p>` : ''
                }${
                  additionalNotesDraft
                    ? `<p><strong>Notes supplémentaires :</strong> ${additionalNotesDraft}</p>`
                    : ''
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer cette prière ?"
        message="Voulez-vous vraiment supprimer cette prière ? Cette action ne pourra pas être annulée."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeletePrayer(deleteTarget.id);
            setDeleteTarget(null);
            setIsFullscreen(false);
            onViewModeChange('library');
          }
        }}
      />
    </div>
  );
};
