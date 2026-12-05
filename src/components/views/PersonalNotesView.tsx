import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Palette, Pin, Plus, Search, Star, Trash2 } from 'lucide-react';
import { getTemplateById } from '../../data/templates';
import { SaveResult } from '../../services/storageService';
import {
  AttachmentItem,
  EditorFont,
  Notebook,
  PersonalNote,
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

interface PersonalNotesViewProps {
  userId: string;
  notes: PersonalNote[];
  notebooks: Notebook[];
  customBackgrounds: string[];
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
  onSaveNote: (note: PersonalNote, isNew: boolean) => Promise<SaveResult>;
  onDeleteNote: (id: string) => void;
  onAddAttachment: (att: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
  onDirtyChange?: (dirty: boolean, flushFn: (() => Promise<void>) | null) => void;
}

export const PersonalNotesView: React.FC<PersonalNotesViewProps> = ({
  userId,
  notes,
  notebooks,
  customBackgrounds,
  attachments,
  selectedId,
  preferredFont,
  preferredFontSize,
  showTemplateBanner,
  onChangePreferences,
  onSelectId,
  onSaveNote,
  onDeleteNote,
  onAddAttachment,
  onRemoveAttachment,
  onDirtyChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [notebookFilter, setNotebookFilter] = useState('All');
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PersonalNote | null>(null);

  const activeNote = notes.find((n) => n.id === selectedId) || null;
  const [draft, setDraft] = useState<PersonalNote | null>(activeNote);

  const draftRef = useRef<PersonalNote | null>(null);
  const activeRef = useRef<PersonalNote | null>(null);
  draftRef.current = draft;
  activeRef.current = activeNote;

  useEffect(() => {
    setDraft(activeNote);
  }, [activeNote?.id]);

  const isDirty = (candidate: PersonalNote | null, baseline: PersonalNote | null) => {
    if (!candidate || !baseline) return false;
    return (
      candidate.title !== baseline.title ||
      candidate.date !== baseline.date ||
      candidate.notebookId !== baseline.notebookId ||
      candidate.content !== baseline.content ||
      candidate.isPinned !== baseline.isPinned ||
      candidate.isFavorite !== baseline.isFavorite ||
      candidate.templateId !== baseline.templateId ||
      candidate.customBackground !== baseline.customBackground ||
      JSON.stringify(candidate.tags) !== JSON.stringify(baseline.tags)
    );
  };

  const commitSave = async (target: PersonalNote | null) => {
    if (!target || !target.title.trim()) return;
    setSaveStatus('saving');
    const nowIso = new Date().toISOString();
    const res = await onSaveNote({ ...target, updatedAt: nowIso }, false);
    if (res.ok) {
      setSaveStatus('saved');
      setLastSavedAt(res.savedAt || nowIso);
    } else {
      setSaveStatus('error');
    }
  };

  useEffect(() => {
    const dirty = isDirty(draft, activeNote);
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
  }, [draft, activeNote]);

  useEffect(() => {
    if (!draft || !activeNote) return;
    if (!isDirty(draft, activeNote)) return;
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      void commitSave(draft);
    }, 550);
    return () => clearTimeout(timer);
  }, [draft]);

  const handleCreateNote = async () => {
    if (draft && isDirty(draft, activeNote)) {
      await commitSave(draft);
    }
    const now = new Date().toISOString();
    const fresh: PersonalNote = {
      id: generateId('note'),
      userId,
      notebookId: notebookFilter !== 'All' && notebookFilter !== 'Standalone' ? notebookFilter : notebooks[0]?.id || '',
      title: 'Nouvelle note',
      date: getTodayIsoDate(),
      content: '<p></p>',
      tags: [],
      isPinned: false,
      isFavorite: false,
      templateId: 'christian-diary',
      customBackground: '',
      createdAt: now,
      updatedAt: now,
    };
    await onSaveNote(fresh, true);
    onSelectId(fresh.id);
    setDraft(fresh);
    setSaveStatus('saved');
    setLastSavedAt(now);
  };

  const handleDuplicate = async () => {
    if (!draft) return;
    const now = new Date().toISOString();
    const copy: PersonalNote = {
      ...draft,
      id: generateId('note'),
      title: `${draft.title} (Copie)`,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await onSaveNote(copy, true);
    onSelectId(copy.id);
  };

  const filteredNotes = notes
    .filter((n) => {
      if (notebookFilter === 'Standalone' && n.notebookId !== '') return false;
      if (notebookFilter !== 'All' && notebookFilter !== 'Standalone' && n.notebookId !== notebookFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = normalizeFrenchText(searchQuery.trim());
        const hay = normalizeFrenchText(`${n.title} ${stripHtml(n.content)} ${n.tags.join(' ')}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt));

  const tpl = getTemplateById(draft?.templateId);

  // Mode bibliothèque si aucune note sélectionnée
  if (!draft) {
    return (
      <div className="space-y-8 max-w-6xl mx-auto">
        <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              Mes notes personnelles
            </h1>
            <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
              Un espace pour écrire librement toutes les idées et pensées que vous souhaitez conserver.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateNote}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Créer une note
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#8A7B70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une note personnelle..."
              aria-label="Rechercher une note personnelle"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-sm"
            />
          </div>

          <select
            value={notebookFilter}
            onChange={(e) => setNotebookFilter(e.target.value)}
            aria-label="Filtrer les notes par carnet"
            className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs font-medium"
          >
            <option value="All">Tous les carnets ({notes.length})</option>
            {notebooks.map((nb) => (
              <option key={nb.id} value={nb.id}>
                {nb.title}
              </option>
            ))}
            <option value="Standalone">Notes indépendantes</option>
          </select>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-12 text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl font-semibold">Vos pensées trouvent ici leur refuge</h2>
            <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-2">
              Créez votre première note personnelle ou organisez-la dans l’un de vos carnets.
            </p>
            <button
              type="button"
              onClick={handleCreateNote}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#6D2932] text-white text-sm font-medium"
            >
              Créer ma première note
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredNotes.map((n) => {
              const nb = notebooks.find((b) => b.id === n.notebookId);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectId(n.id)}
                  className="text-left p-6 rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] hover:border-[#B68D40] transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                      <span className="truncate">
                        {n.isPinned ? 'Épinglée · ' : ''}
                        {nb ? nb.title : 'Note indépendante'} · {formatDisplayDate(n.date)}
                      </span>
                      {n.isFavorite && <Star className="w-3.5 h-3.5 fill-current shrink-0" />}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-1.5 line-clamp-2">
                      {n.title}
                    </h2>
                    <p className="font-reading text-sm text-[#5A4A40] dark:text-[#C5B9AD] mt-2 line-clamp-3 leading-relaxed">
                      {stripHtml(n.content) || 'Page prête à être complétée.'}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#6D2932] dark:text-[#D4B26E]">
                    Ouvrir la note →
                  </span>
                </button>
              );
            })}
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
              if (draft && isDirty(draft, activeNote)) await commitSave(draft);
              setIsFullscreen(false);
              onSelectId(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5A4A40] dark:text-[#CFC3B7] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à mes notes personnelles
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, isPinned: !draft.isPinned })}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                draft.isPinned
                  ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                  : 'border-[#DFD4C4] dark:border-[#3C312B]'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              {draft.isPinned ? 'Épinglée' : 'Épingler'}
            </button>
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
              {draft.isFavorite ? 'En favoris' : 'Favori'}
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
            >
              <Copy className="w-3.5 h-3.5" />
              Dupliquer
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
            customBackground={draft.customBackground}
            title={draft.title}
            visible={showTemplateBanner}
          />

          <div className="p-6 sm:p-10 space-y-6">
            {showThemePicker && (
              <div className="no-print p-5 rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white/85 dark:bg-[#171311]">
                <TemplateSelector
                  value={draft.templateId}
                  onChange={(tid: TemplateId) => setDraft({ ...draft, templateId: tid })}
                  customBackgrounds={customBackgrounds}
                  customBackground={draft.customBackground}
                  onCustomBackgroundChange={(bg) => setDraft({ ...draft, customBackground: bg })}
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
              aria-label="Titre de la note"
              placeholder="Donnez un titre à votre note..."
              className="w-full font-display text-3xl sm:text-4xl font-semibold bg-transparent border-0 border-b border-[#EFE7DA] dark:border-[#322923] focus:border-[#C9A45C] focus:outline-none text-[#2C221E] dark:text-[#F4EFE6] pb-2"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="note-notebook" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Carnet
                </label>
                <select
                  id="note-notebook"
                  value={draft.notebookId}
                  onChange={(e) => setDraft({ ...draft, notebookId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                >
                  <option value="">Note indépendante</option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="note-date" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Date
                </label>
                <input
                  id="note-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                />
              </div>

              <div className="no-print">
                <label htmlFor="note-tag-input" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                  Ajouter un mot-clé
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="note-tag-input"
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="ex. méditation"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-xs"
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
              </div>
            </div>

            {draft.tags.length > 0 && (
              <div className="flex flex-wrap gap-3 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                {draft.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1">
                    #{t}
                    <button
                      type="button"
                      aria-label={`Retirer le mot-clé ${t}`}
                      onClick={() => setDraft({ ...draft, tags: draft.tags.filter((x) => x !== t) })}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <RichTextEditor
              value={draft.content}
              onChange={(html) => setDraft((prev) => (prev ? { ...prev, content: html } : prev))}
              placeholder="Prenez votre temps. Écrivez librement vos notes, pensées ou lectures..."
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

            <AttachmentPanel
              entryType="note"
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
                subtitle={`Note personnelle · ${formatDisplayDate(draft.date)}`}
                htmlContent={draft.content}
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer cette note personnelle ?"
        message={`Voulez-vous vraiment supprimer « ${deleteTarget?.title} » ? Cette action ne pourra pas être annulée.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteNote(deleteTarget.id);
            setDeleteTarget(null);
            setIsFullscreen(false);
          }
        }}
      />
    </div>
  );
};
