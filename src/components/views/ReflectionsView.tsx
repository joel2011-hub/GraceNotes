import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Palette, Plus, Search, Star, Trash2 } from 'lucide-react';
import { REFLECTION_CATEGORIES } from '../../data/bibleData';
import { getTemplateById } from '../../data/templates';
import { SaveResult } from '../../services/storageService';
import {
  AttachmentItem,
  EditorFont,
  Notebook,
  ReflectionEntry,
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
import { AttachmentPanel } from '../AttachmentPanel';
import { TemplatePageBanner } from '../ChristianOrnaments';
import { ConfirmModal } from '../ConfirmModal';
import { ExportBar } from '../ExportBar';
import { RichTextEditor } from '../RichTextEditor';
import { TemplateSelector } from '../TemplateSelector';

interface ReflectionsViewProps {
  userId: string;
  reflections: ReflectionEntry[];
  notebooks: Notebook[];
  attachments: AttachmentItem[];
  selectedId: string | null;
  preferredFont: EditorFont;
  preferredFontSize: '15px' | '17px' | '19px';
  showTemplateBanner: boolean;
  onChangePreferences: (patch: {
    preferredFont?: EditorFont;
    preferredFontSize?: '15px' | '17px' | '19px';
    showTemplateBanner?: boolean;
  }) => void;
  onSelectId: (id: string | null) => void;
  onSaveReflection: (entry: ReflectionEntry, isNew: boolean) => Promise<SaveResult>;
  onDeleteReflection: (id: string) => void;
  onAddAttachment: (att: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
  onDirtyChange?: (dirty: boolean, flushFn: (() => Promise<void>) | null) => void;
}

export const ReflectionsView: React.FC<ReflectionsViewProps> = ({
  userId,
  reflections,
  notebooks,
  attachments,
  selectedId,
  preferredFont,
  preferredFontSize,
  showTemplateBanner,
  onChangePreferences,
  onSelectId,
  onSaveReflection,
  onDeleteReflection,
  onAddAttachment,
  onRemoveAttachment,
  onDirtyChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Toutes');
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReflectionEntry | null>(null);

  const activeEntry = reflections.find((r) => r.id === selectedId) || null;
  const [draft, setDraft] = useState<ReflectionEntry | null>(activeEntry);

  const draftRef = useRef<ReflectionEntry | null>(null);
  const activeRef = useRef<ReflectionEntry | null>(null);
  draftRef.current = draft;
  activeRef.current = activeEntry;

  useEffect(() => {
    setDraft(activeEntry);
  }, [activeEntry?.id]);

  const isDirty = (candidate: ReflectionEntry | null, baseline: ReflectionEntry | null) => {
    if (!candidate || !baseline) return false;
    return (
      candidate.title !== baseline.title ||
      candidate.date !== baseline.date ||
      candidate.category !== baseline.category ||
      candidate.notebookId !== baseline.notebookId ||
      candidate.content !== baseline.content ||
      candidate.lessonsLearned !== baseline.lessonsLearned ||
      candidate.personalGoals !== baseline.personalGoals ||
      candidate.isFavorite !== baseline.isFavorite ||
      candidate.templateId !== baseline.templateId ||
      JSON.stringify(candidate.tags) !== JSON.stringify(baseline.tags)
    );
  };

  const commitSave = async (target: ReflectionEntry | null) => {
    if (!target || !target.title.trim()) return;
    setSaveStatus('saving');
    const nowIso = new Date().toISOString();
    const res = await onSaveReflection({ ...target, updatedAt: nowIso }, false);
    if (res.ok) {
      setSaveStatus('saved');
      setLastSavedAt(res.savedAt || nowIso);
    } else {
      setSaveStatus('error');
    }
  };

  useEffect(() => {
    const dirty = isDirty(draft, activeEntry);
    if (onDirtyChange) {
      onDirtyChange(dirty, async () => {
        if (draftRef.current && isDirty(draftRef.current, activeRef.current)) {
          await commitSave(draftRef.current);
        }
      });
    }
    return () => {
      if (onDirtyChange) onDirtyChange(false, null);
    };
  }, [draft, activeEntry]);

  useEffect(() => {
    if (!draft || !activeEntry) return;
    if (!isDirty(draft, activeEntry)) return;
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      void commitSave(draft);
    }, 550);
    return () => clearTimeout(timer);
  }, [draft]);

  const handleCreate = async () => {
    if (draft && isDirty(draft, activeEntry)) {
      await commitSave(draft);
    }
    const now = new Date().toISOString();
    const fresh: ReflectionEntry = {
      id: generateId('ref'),
      userId,
      title: 'Réflexion personnelle',
      date: getTodayIsoDate(),
      category: REFLECTION_CATEGORIES[0],
      notebookId:
        notebooks.find((n) => n.title.toLowerCase().includes('réflexion'))?.id ||
        notebooks[0]?.id ||
        '',
      content: '<p></p>',
      lessonsLearned: '',
      personalGoals: '',
      tags: [],
      isFavorite: false,
      templateId: 'christian-diary',
      createdAt: now,
      updatedAt: now,
    };
    await onSaveReflection(fresh, true);
    onSelectId(fresh.id);
    setDraft(fresh);
    setSaveStatus('saved');
    setLastSavedAt(now);
  };

  const filtered = reflections
    .filter((r) => {
      if (categoryFilter !== 'Toutes' && r.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = normalizeFrenchText(searchQuery);
        const hay = normalizeFrenchText(
          `${r.title} ${r.category} ${stripHtml(r.content)} ${r.lessonsLearned} ${r.personalGoals}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const tpl = getTemplateById(draft?.templateId || 'christian-diary');

  if (!draft) {
    return (
      <div className="space-y-8 max-w-6xl mx-auto">
        <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              Mes réflexions
            </h1>
            <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
              Un espace personnel pour prendre du recul et conserver vos pensées et vos expériences.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Écrire une réflexion
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#8A7B70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher dans mes réflexions..."
              aria-label="Rechercher dans mes réflexions"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrer les réflexions par catégorie"
            className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs font-medium"
          >
            <option value="Toutes">Tous les thèmes ({reflections.length})</option>
            {REFLECTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-12 text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl font-semibold">Prenez un temps de calme</h2>
            <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-2">
              Notez ici ce que vous apprenez sur le chemin de la foi, vos expériences et vos aspirations.
            </p>
            <button
              type="button"
              onClick={handleCreate}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#6D2932] text-white text-sm font-medium"
            >
              Écrire une réflexion
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectId(r.id)}
                className="text-left p-6 rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] hover:border-[#B68D40] transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#7C6F8C] dark:text-[#A699B8]">
                    <span>
                      {r.category} · {formatDisplayDate(r.date)}
                    </span>
                    {r.isFavorite && <Star className="w-3.5 h-3.5 fill-current text-[#B68D40]" />}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-1.5">
                    {r.title}
                  </h2>
                  <p className="font-reading text-sm text-[#5A4A40] dark:text-[#C5B9AD] mt-2 line-clamp-3 leading-relaxed">
                    {stripHtml(r.content) || r.lessonsLearned || 'Réflexion prête à être complétée.'}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6D2932] dark:text-[#D4B26E]">
                  Ouvrir et écrire →
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-40 overflow-y-auto bg-[#FAF7F2] dark:bg-[#15110F] px-4 sm:px-8 py-6'
    : 'max-w-4xl mx-auto space-y-5';

  return (
    <div className={wrapperClass}>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={async () => {
              if (draft && isDirty(draft, activeEntry)) await commitSave(draft);
              setIsFullscreen(false);
              onSelectId(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5A4A40] dark:text-[#CFC3B7] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à mes réflexions
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, isFavorite: !draft.isFavorite })}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                draft.isFavorite
                  ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                  : 'border-[#DFD4C4] dark:border-[#3C312B]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${draft.isFavorite ? 'fill-current' : ''}`} />
              Favori
            </button>
            <button
              type="button"
              onClick={() => setShowThemePicker((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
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
                <TemplateSelector
                  value={draft.templateId}
                  onChange={(tid: TemplateId) => setDraft({ ...draft, templateId: tid })}
                  showBanner={showTemplateBanner}
                  onToggleBanner={(show) => onChangePreferences({ showTemplateBanner: show })}
                  compact
                />
              </div>
            )}

            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              aria-label="Titre de la réflexion"
              className="w-full font-display text-3xl sm:text-4xl font-semibold bg-transparent border-0 border-b border-[#EFE7DA] dark:border-[#322923] focus:border-[#C9A45C] focus:outline-none text-[#2C221E] dark:text-[#F4EFE6] pb-2"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="ref-date" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Date
                </label>
                <input
                  id="ref-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ref-cat" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Catégorie
                </label>
                <select
                  id="ref-cat"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                >
                  {REFLECTION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ref-nb" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Organiser dans un carnet
                </label>
                <select
                  id="ref-nb"
                  value={draft.notebookId}
                  onChange={(e) => setDraft({ ...draft, notebookId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                >
                  <option value="">Aucun</option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <RichTextEditor
              value={draft.content}
              onChange={(html) => setDraft((prev) => (prev ? { ...prev, content: html } : prev))}
              placeholder="Prenez votre temps. Écrivez librement sur ce que vous vivez, ressentez et apprenez..."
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ref-lessons" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                  Leçons apprises
                </label>
                <textarea
                  id="ref-lessons"
                  rows={3}
                  value={draft.lessonsLearned}
                  onChange={(e) => setDraft({ ...draft, lessonsLearned: e.target.value })}
                  placeholder="Quelle sagesse ou vérité souhaitez-vous garder en mémoire ?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm font-reading"
                />
              </div>
              <div>
                <label htmlFor="ref-goals" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                  Croissance et objectifs personnels
                </label>
                <textarea
                  id="ref-goals"
                  rows={3}
                  value={draft.personalGoals}
                  onChange={(e) => setDraft({ ...draft, personalGoals: e.target.value })}
                  placeholder="Démarches ou habitudes spirituelles à cultiver..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm font-reading"
                />
              </div>
            </div>

            <div className="no-print">
              <label htmlFor="ref-tag" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                Étiquettes
              </label>
              <div className="flex gap-2 max-w-sm">
                <input
                  id="ref-tag"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="ex. persévérance"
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
              {draft.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                  {draft.tags.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1">
                      #{t}
                      <button
                        type="button"
                        aria-label={`Retirer l’étiquette ${t}`}
                        onClick={() => setDraft({ ...draft, tags: draft.tags.filter((x) => x !== t) })}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <AttachmentPanel
              entryType="reflection"
              entryId={draft.id}
              userId={userId}
              attachments={attachments}
              onAddAttachment={onAddAttachment}
              onRemoveAttachment={onRemoveAttachment}
            />

            <div className="pt-4 border-t border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                {saveStatus === 'saving'
                  ? 'Enregistrement en cours...'
                  : saveStatus === 'error'
                  ? 'Impossible d’enregistrer. Réessayez.'
                  : 'Enregistré.'}
              </span>
              <ExportBar
                title={draft.title}
                subtitle={`Réflexion personnelle · ${draft.category} · ${formatDisplayDate(draft.date)}`}
                htmlContent={`${draft.content}${draft.lessonsLearned ? `<p><strong>Leçons apprises :</strong> ${draft.lessonsLearned}</p>` : ''}${draft.personalGoals ? `<p><strong>Objectifs personnels :</strong> ${draft.personalGoals}</p>` : ''}`}
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer cette réflexion ?"
        message={`Voulez-vous vraiment supprimer « ${deleteTarget?.title} » ? Cette action ne pourra pas être annulée.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteReflection(deleteTarget.id);
            setDeleteTarget(null);
            setIsFullscreen(false);
          }
        }}
      />
    </div>
  );
};
