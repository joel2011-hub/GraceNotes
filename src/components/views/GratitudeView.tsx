import React, { useEffect, useRef, useState } from 'react';
import { Bell, Plus, Sparkles, Star, Trash2 } from 'lucide-react';
import { getTemplateById } from '../../data/templates';
import { SaveResult } from '../../services/storageService';
import {
  AttachmentItem,
  EditorFont,
  GratitudeEntry,
  SaveState,
} from '../../types/journal';
import { formatDisplayDate, generateId, getTodayIsoDate, stripHtml } from '../../utils/journalLogic';
import { AttachmentPanel } from '../AttachmentPanel';
import { TemplatePageBanner } from '../ChristianOrnaments';
import { ConfirmModal } from '../ConfirmModal';
import { ExportBar } from '../ExportBar';
import { RichTextEditor } from '../RichTextEditor';

interface GratitudeViewProps {
  userId: string;
  gratitudes: GratitudeEntry[];
  attachments: AttachmentItem[];
  reminderTime: string;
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
  onSaveGratitude: (entry: GratitudeEntry, isNew: boolean) => Promise<SaveResult>;
  onDeleteGratitude: (id: string) => void;
  onUpdateReminder: (time: string) => void;
  onAddAttachment: (att: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
  onDirtyChange?: (dirty: boolean, flushFn: (() => Promise<void>) | null) => void;
}

const GENTLE_PROMPTS = [
  'Qu’est-ce qui vous a apporté de la joie aujourd’hui ?',
  'Quelle chose aimeriez-vous garder en mémoire ?',
];

export const GratitudeView: React.FC<GratitudeViewProps> = ({
  userId,
  gratitudes,
  attachments,
  reminderTime,
  selectedId,
  preferredFont,
  preferredFontSize,
  showTemplateBanner,
  onChangePreferences,
  onSelectId,
  onSaveGratitude,
  onDeleteGratitude,
  onUpdateReminder,
  onAddAttachment,
  onRemoveAttachment,
  onDirtyChange,
}) => {
  const [dateFilter, setDateFilter] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GratitudeEntry | null>(null);

  const activeEntry = gratitudes.find((g) => g.id === selectedId) || gratitudes[0] || null;
  const [draft, setDraft] = useState<GratitudeEntry | null>(activeEntry);

  const draftRef = useRef<GratitudeEntry | null>(null);
  const activeRef = useRef<GratitudeEntry | null>(null);
  draftRef.current = draft;
  activeRef.current = activeEntry;

  useEffect(() => {
    setDraft(activeEntry);
  }, [activeEntry?.id]);

  const isDirty = (candidate: GratitudeEntry | null, baseline: GratitudeEntry | null) => {
    if (!candidate || !baseline) return false;
    return (
      candidate.title !== baseline.title ||
      candidate.date !== baseline.date ||
      candidate.entryText !== baseline.entryText ||
      candidate.reflection !== baseline.reflection ||
      candidate.isFavorite !== baseline.isFavorite
    );
  };

  const commitSave = async (target: GratitudeEntry | null) => {
    if (!target || !target.title.trim()) return;
    setSaveStatus('saving');
    const nowIso = new Date().toISOString();
    const res = await onSaveGratitude({ ...target, updatedAt: nowIso }, false);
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
    const fresh: GratitudeEntry = {
      id: generateId('gr'),
      userId,
      title: 'Aujourd’hui, je rends grâce pour...',
      date: dateFilter || getTodayIsoDate(),
      entryText: '<p></p>',
      reflection: '',
      tags: ['gratitude'],
      isFavorite: false,
      templateId: 'olive-branch',
      createdAt: now,
      updatedAt: now,
    };
    await onSaveGratitude(fresh, true);
    onSelectId(fresh.id);
    setDraft(fresh);
    setSaveStatus('saved');
    setLastSavedAt(now);
  };

  const handleInsertPrompt = (prompt: string) => {
    if (!draft) return;
    const current = draft.entryText || '';
    const addition = `<p><em>${prompt}</em></p><p></p>`;
    const next = current === '<p></p>' || !stripHtml(current) ? addition : `${current}${addition}`;
    setDraft({ ...draft, entryText: next });
  };

  const filtered = gratitudes
    .filter((g) => (!dateFilter ? true : g.date === dateFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const tpl = getTemplateById(draft?.templateId || 'olive-branch');

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* En-tête à 3 éléments */}
      <header className="no-print flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
            Journal de gratitude
          </h1>
          <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
            Notez les petites et grandes choses pour lesquelles vous souhaitez exprimer votre reconnaissance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs">
            <Bell className="w-3.5 h-3.5 text-[#5F7464] dark:text-[#8FA996]" />
            <label htmlFor="daily-gratitude-reminder" className="text-[#6E5E53] dark:text-[#B9ADA2]">
              Rappel quotidien :
            </label>
            <input
              id="daily-gratitude-reminder"
              type="time"
              value={reminderTime}
              onChange={(e) => onUpdateReminder(e.target.value)}
              className="bg-transparent font-medium tabular-nums focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nouvelle entrée
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="no-print lg:col-span-4 rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-4 space-y-3">
          <div>
            <label htmlFor="gratitude-calendar-browse" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
              Parcourir par date
            </label>
            <div className="flex gap-2">
              <input
                id="gratitude-calendar-browse"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-xs"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="px-2.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs"
                >
                  Toutes
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#EFE7DA] dark:divide-[#2E2520] max-h-[540px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                Aucune entrée de gratitude pour cette date.
              </p>
            ) : (
              filtered.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectId(g.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-xl transition-colors ${
                    draft?.id === g.id
                      ? 'bg-[#F5EFE5] dark:bg-[#2A211C]'
                      : 'hover:bg-[#FAF7F2] dark:hover:bg-[#231C18]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#5F7464] dark:text-[#8FA996]">
                    <span>{formatDisplayDate(g.date)}</span>
                    {g.isFavorite && <Star className="w-3.5 h-3.5 fill-current text-[#B68D40]" />}
                  </div>
                  <p className="font-display text-lg font-semibold text-[#2C221E] dark:text-[#F4EFE6] truncate mt-0.5">
                    {g.title}
                  </p>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] truncate mt-0.5">
                    {stripHtml(g.entryText) || g.reflection}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className={isFullscreen ? 'fixed inset-0 z-40 overflow-y-auto bg-[#FAF7F2] dark:bg-[#15110F] px-4 sm:px-8 py-6' : 'lg:col-span-8'}>
          {!draft ? (
            <div className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-12 text-center">
              <h2 className="font-display text-3xl font-semibold">Votre journal de gratitude vous attend</h2>
              <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-2">
                Prenez le temps de noter les petites lumières et les bienfaits de votre journée.
              </p>
              <button
                type="button"
                onClick={handleCreate}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#6D2932] text-white text-sm font-medium"
              >
                Nouvelle entrée
              </button>
            </div>
          ) : (
            <div className={`max-w-4xl mx-auto rounded-3xl border ${tpl.borderClass} ${tpl.lightSurface} ${tpl.darkSurface} overflow-hidden`}>
              <TemplatePageBanner
                templateId={draft.templateId}
                title={draft.title}
                visible={showTemplateBanner}
              />

              <div className="p-6 sm:p-10 space-y-6">
                <div className="no-print flex items-center justify-between gap-2">
                  <span className="text-xs text-[#5F7464] dark:text-[#8FA996]">
                    Entrée de gratitude · {formatDisplayDate(draft.date)}
                  </span>
                  <div className="flex items-center gap-2">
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
                      onClick={() => setDeleteTarget(draft)}
                      aria-label={`Supprimer « ${draft.title} »`}
                      className="p-2 rounded-xl border border-[#E5C6C8] dark:border-[#5D3437] text-[#8E2A34] dark:text-[#F4A7AD]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  aria-label="Titre de gratitude"
                  className="w-full font-display text-3xl sm:text-4xl font-semibold bg-transparent border-0 border-b border-[#EFE7DA] dark:border-[#322923] focus:border-[#C9A45C] focus:outline-none text-[#2C221E] dark:text-[#F4EFE6] pb-2"
                />

                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="w-48">
                    <label htmlFor="gratitude-date" className="block text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-1">
                      Date
                    </label>
                    <input
                      id="gratitude-date"
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm"
                    />
                  </div>

                  {/* Pistes douces optionnelles */}
                  <div className="no-print flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                      <Sparkles className="w-3.5 h-3.5 text-[#5F7464]" />
                      Pistes optionnelles :
                    </span>
                    {GENTLE_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleInsertPrompt(prompt)}
                        className="text-xs text-[#5F7464] dark:text-[#98B49E] hover:underline text-left"
                      >
                        « {prompt} »
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-2">
                    Ce dont je suis reconnaissant(e)
                  </label>
                  <RichTextEditor
                    value={draft.entryText}
                    onChange={(html) => setDraft((prev) => (prev ? { ...prev, entryText: html } : prev))}
                    placeholder="Prenez le temps de noter les choses pour lesquelles vous êtes reconnaissante..."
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
                </div>

                <div>
                  <label htmlFor="gratitude-reflection" className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5">
                    Réflexion personnelle
                  </label>
                  <textarea
                    id="gratitude-reflection"
                    rows={3}
                    value={draft.reflection}
                    onChange={(e) => setDraft({ ...draft, reflection: e.target.value })}
                    placeholder="Comment la gratitude a-t-elle nourri votre cœur aujourd’hui ?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#171311] text-sm font-reading"
                  />
                </div>

                <AttachmentPanel
                  entryType="gratitude"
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
                    subtitle={`Journal de gratitude · ${formatDisplayDate(draft.date)}`}
                    htmlContent={`${draft.entryText}${draft.reflection ? `<p><strong>Réflexion personnelle :</strong> ${draft.reflection}</p>` : ''}`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer cette gratitude ?"
        message={`Voulez-vous vraiment supprimer « ${deleteTarget?.title} » ? Cette action ne pourra pas être annulée.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteGratitude(deleteTarget.id);
            setDeleteTarget(null);
            setIsFullscreen(false);
          }
        }}
      />
    </div>
  );
};
