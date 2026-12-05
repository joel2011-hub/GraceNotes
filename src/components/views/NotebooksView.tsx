import React, { useEffect, useState } from 'react';
import { Copy, FolderInput, Heart, Palette, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { NOTEBOOK_COLORS, NOTEBOOK_COVERS } from '../../data/templates';
import { Notebook, PersonalNote, PrayerEntry, ReflectionEntry, TemplateId } from '../../types/journal';
import { formatDisplayDate, generateId, getTodayIsoDate, stripHtml } from '../../utils/journalLogic';
import { SafeArtImage } from '../ChristianOrnaments';
import { ConfirmModal } from '../ConfirmModal';
import { TemplateSelector } from '../TemplateSelector';

interface NotebooksViewProps {
  userId: string;
  notebooks: Notebook[];
  notes: PersonalNote[];
  prayers?: PrayerEntry[];
  reflections?: ReflectionEntry[];
  selectedNotebookId: string | null;
  initialCreating?: boolean;
  onSelectNotebookId: (id: string | null) => void;
  onSaveNotebook: (nb: Notebook, isNew: boolean) => void;
  onDeleteNotebook: (id: string) => void;
  onSaveNote: (note: PersonalNote, isNew: boolean) => void;
  onDeleteNote: (id: string) => void;
  onOpenNoteEditor: (note: PersonalNote) => void;
  onCreatePrayerInNotebook?: (notebook: Notebook) => void;
  onOpenPrayer?: (prayer: PrayerEntry) => void;
  onOpenReflection?: (reflection: ReflectionEntry) => void;
}

export const NotebooksView: React.FC<NotebooksViewProps> = ({
  userId,
  notebooks,
  notes,
  prayers = [],
  reflections = [],
  selectedNotebookId,
  initialCreating = false,
  onSelectNotebookId,
  onSaveNotebook,
  onDeleteNotebook,
  onSaveNote,
  onDeleteNote,
  onOpenNoteEditor,
  onCreatePrayerInNotebook,
  onOpenPrayer,
  onOpenReflection,
}) => {
  const [creating, setCreating] = useState(initialCreating);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState(NOTEBOOK_COLORS[0].hex);
  const [newCoverId, setNewCoverId] = useState(NOTEBOOK_COVERS[0].id);
  const [newTemplateId, setNewTemplateId] = useState<TemplateId>('elegant-cross');
  const [editingNb, setEditingNb] = useState<Notebook | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Notebook | null>(null);
  const [movingNoteId, setMovingNoteId] = useState<string | null>(null);

  useEffect(() => {
    if (initialCreating) setCreating(true);
  }, [initialCreating]);

  const selectedNb = notebooks.find((n) => n.id === selectedNotebookId) || notebooks[0] || null;
  const nbNotes = selectedNb
    ? notes
        .filter((n) => n.notebookId === selectedNb.id)
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt))
    : [];
  const nbReflections = selectedNb
    ? reflections.filter((r) => r.notebookId === selectedNb.id)
    : [];
  const nbPrayers = selectedNb
    ? prayers.filter((p) => p.tags.includes(`carnet:${selectedNb.id}`))
    : [];

  const handleCreateNotebook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    const fresh: Notebook = {
      id: generateId('nb'),
      userId,
      title: newTitle.trim(),
      description: newDesc.trim(),
      color: newColor,
      coverId: newCoverId,
      templateId: newTemplateId,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveNotebook(fresh, true);
    onSelectNotebookId(fresh.id);
    setNewTitle('');
    setNewDesc('');
    setCreating(false);
  };

  const handleCreateNoteInNotebook = () => {
    if (!selectedNb) return;
    const now = new Date().toISOString();
    const fresh: PersonalNote = {
      id: generateId('note'),
      userId,
      notebookId: selectedNb.id,
      title: 'Note sans titre',
      date: getTodayIsoDate(),
      content: '<p></p>',
      tags: [],
      isPinned: false,
      isFavorite: false,
      templateId: selectedNb.templateId,
      customBackground: '',
      createdAt: now,
      updatedAt: now,
    };
    onSaveNote(fresh, true);
    onOpenNoteEditor(fresh);
  };

  const handleDuplicateNote = (note: PersonalNote) => {
    const now = new Date().toISOString();
    const copy: PersonalNote = {
      ...note,
      id: generateId('note'),
      title: `${note.title} (Copie)`,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveNote(copy, true);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* En-tête à 3 éléments */}
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
            Mes carnets
          </h1>
          <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
            Organisez vos prières, vos notes et vos réflexions dans différents carnets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Créer un carnet
        </button>
      </header>

      {creating && (
        <form
          onSubmit={handleCreateNotebook}
          className="rounded-3xl border border-[#DFC99B] dark:border-[#4D3F2E] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">Créer un nouveau carnet</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="nb-title" className="block text-xs font-medium mb-1">
                Nom du carnet
              </label>
              <input
                id="nb-title"
                required
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="ex. Bontés du matin"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>
            <div>
              <label htmlFor="nb-desc" className="block text-xs font-medium mb-1">
                Description
              </label>
              <input
                id="nb-desc"
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Que souhaitez-vous conserver ici ?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-medium mb-2">Couleur de reliure</p>
              <div className="flex flex-wrap gap-2.5">
                {NOTEBOOK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setNewColor(c.hex)}
                    aria-label={`Sélectionner la couleur ${c.name}`}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${
                      newColor === c.hex ? 'border-[#2C221E] dark:border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium mb-2">Couverture du carnet</p>
              <div className="flex flex-wrap gap-2">
                {NOTEBOOK_COVERS.map((cov) => (
                  <button
                    key={cov.id}
                    type="button"
                    onClick={() => setNewCoverId(cov.id)}
                    aria-label={`Sélectionner la couverture ${cov.label}`}
                    className={`w-16 h-11 rounded-xl overflow-hidden border-2 ${
                      newCoverId === cov.id
                        ? 'border-[#6D2932] dark:border-[#D4B26E]'
                        : 'border-transparent opacity-80'
                    }`}
                  >
                    <SafeArtImage src={cov.imageUrl} alt={cov.label} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium mb-2">Thème de page par défaut</p>
            <TemplateSelector value={newTemplateId} onChange={setNewTemplateId} compact />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
            >
              Créer le carnet
            </button>
          </div>
        </form>
      )}

      {/* Grille des carnets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {notebooks.map((nb) => {
          const cover = NOTEBOOK_COVERS.find((c) => c.id === nb.coverId) || NOTEBOOK_COVERS[0];
          const count =
            notes.filter((n) => n.notebookId === nb.id).length +
            reflections.filter((r) => r.notebookId === nb.id).length +
            prayers.filter((p) => p.tags.includes(`carnet:${nb.id}`)).length;
          const active = selectedNb?.id === nb.id;

          return (
            <div
              key={nb.id}
              className={`rounded-2xl border overflow-hidden transition-all bg-[#FFFDF9] dark:bg-[#1E1916] ${
                active
                  ? 'border-[#6D2932] dark:border-[#D4B26E] ring-1 ring-[#6D2932] dark:ring-[#D4B26E]'
                  : 'border-[#E5DCCF] dark:border-[#352C26] hover:border-[#B68D40]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectNotebookId(nb.id)}
                className="w-full text-left block"
              >
                <div className="h-28 w-full relative overflow-hidden">
                  <SafeArtImage src={cover.imageUrl} alt={nb.title} />
                  <span
                    className="absolute top-0 left-0 bottom-0 w-2.5"
                    style={{ backgroundColor: nb.color }}
                    aria-hidden="true"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] truncate">
                    {nb.title}
                  </h3>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2 min-h-[2rem]">
                    {nb.description || 'Carnet personnel'}
                  </p>
                  <p className="text-xs font-medium text-[#8C6B3F] dark:text-[#D4B26E] mt-2 tabular-nums">
                    {count} {count <= 1 ? 'page' : 'pages'}
                  </p>
                </div>
              </button>
              <div className="px-4 py-2.5 border-t border-[#EFE7DA] dark:border-[#2E2520] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setEditingNb(nb)}
                  aria-label={`Renommer ou personnaliser ${nb.title}`}
                  className="inline-flex items-center gap-1 text-[#6E5E53] hover:text-[#2C221E] dark:text-[#B9ADA2] dark:hover:text-white"
                >
                  <Palette className="w-3.5 h-3.5" />
                  Personnaliser
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(nb)}
                  aria-label={`Supprimer le carnet ${nb.title}`}
                  className="inline-flex items-center gap-1 text-[#8E2A34] dark:text-[#F4A7AD]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Supprimer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fenêtre de personnalisation du carnet */}
      {editingNb && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Modifier ${editingNb.title}`}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-3xl bg-[#FFFDF9] dark:bg-[#201A17] border border-[#E5DCCF] dark:border-[#3A302A] p-6 sm:p-7 space-y-4">
            <h3 className="font-display text-2xl font-semibold">Renommer et personnaliser le carnet</h3>
            <div>
              <label htmlFor="edit-nb-title" className="block text-xs font-medium mb-1">
                Nom du carnet
              </label>
              <input
                id="edit-nb-title"
                type="text"
                value={editingNb.title}
                onChange={(e) => setEditingNb({ ...editingNb, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-nb-desc" className="block text-xs font-medium mb-1">
                Description
              </label>
              <input
                id="edit-nb-desc"
                type="text"
                value={editingNb.description}
                onChange={(e) => setEditingNb({ ...editingNb, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>
            <div>
              <p className="text-xs font-medium mb-2">Couleur de reliure</p>
              <div className="flex flex-wrap gap-2">
                {NOTEBOOK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setEditingNb({ ...editingNb, color: c.hex })}
                    aria-label={`Couleur ${c.name}`}
                    className={`w-7 h-7 rounded-full border-2 ${
                      editingNb.color === c.hex ? 'border-[#2C221E] dark:border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium mb-2">Changer la couverture</p>
              <div className="flex flex-wrap gap-2">
                {NOTEBOOK_COVERS.map((cov) => (
                  <button
                    key={cov.id}
                    type="button"
                    onClick={() => setEditingNb({ ...editingNb, coverId: cov.id })}
                    className={`w-14 h-10 rounded-lg overflow-hidden border-2 ${
                      editingNb.coverId === cov.id ? 'border-[#6D2932] dark:border-[#D4B26E]' : 'border-transparent'
                    }`}
                  >
                    <SafeArtImage src={cov.imageUrl} alt={cov.label} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingNb(null)}
                className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingNb.title.trim()) return;
                  onSaveNotebook({ ...editingNb, updatedAt: new Date().toISOString() }, false);
                  setEditingNb(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
              >
                Enregistrer les modifications
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Détail du carnet sélectionné */}
      {selectedNb && (
        <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EFE7DA] dark:border-[#2E2520]">
            <div>
              <p className="text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                Créé le {formatDisplayDate(selectedNb.createdAt.slice(0, 10))}
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-1">
                {selectedNb.title}
              </h2>
              {selectedNb.description && (
                <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                  {selectedNb.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCreateNoteInNotebook}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter une note
              </button>
              {onCreatePrayerInNotebook && (
                <button
                  type="button"
                  onClick={() => onCreatePrayerInNotebook(selectedNb)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Écrire une prière dans ce carnet
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingNb(selectedNb)}
                className="px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#5A4A40] dark:text-[#CFC3B7] whitespace-nowrap"
              >
                Changer la couverture
              </button>
            </div>
          </div>

          {nbNotes.length === 0 && nbPrayers.length === 0 && nbReflections.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#DFD4C4] dark:border-[#3C312B] rounded-2xl">
              <p className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                Ce carnet est prêt à recevoir vos écrits.
              </p>
              <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                Ajoutez une première note ou écrivez une prière dans ce carnet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE7DA] dark:divide-[#2E2520]">
              {nbPrayers.map((pr) => (
                <div key={pr.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenPrayer && onOpenPrayer(pr)}
                    className="text-left flex-1 min-w-[220px]"
                  >
                    <p className="text-xs text-[#6D2932] dark:text-[#D4B26E]">
                      Prière · {pr.category} · {formatDisplayDate(pr.date)}
                    </p>
                    <p className="font-display text-xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5 hover:text-[#6D2932] dark:hover:text-[#D4B26E]">
                      {pr.title}
                    </p>
                    <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2">
                      {stripHtml(pr.content) || 'Prière en cours'}
                    </p>
                  </button>
                </div>
              ))}

              {nbReflections.map((ref) => (
                <div key={ref.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenReflection && onOpenReflection(ref)}
                    className="text-left flex-1 min-w-[220px]"
                  >
                    <p className="text-xs text-[#7C6F8C] dark:text-[#A699B8]">
                      Réflexion · {ref.category} · {formatDisplayDate(ref.date)}
                    </p>
                    <p className="font-display text-xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5 hover:text-[#6D2932] dark:hover:text-[#D4B26E]">
                      {ref.title}
                    </p>
                    <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2">
                      {stripHtml(ref.content) || ref.lessonsLearned}
                    </p>
                  </button>
                </div>
              ))}

              {nbNotes.map((note) => (
                <div key={note.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenNoteEditor(note)}
                    className="text-left flex-1 min-w-[220px]"
                  >
                    <p className="text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                      {note.isPinned ? 'Épinglée · ' : ''}
                      Note · {formatDisplayDate(note.date)}
                      {note.tags.length > 0 ? ` · ${note.tags.map((t) => `#${t}`).join(' ')}` : ''}
                    </p>
                    <p className="font-display text-xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5 hover:text-[#6D2932] dark:hover:text-[#D4B26E]">
                      {note.title}
                    </p>
                    <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1 line-clamp-2">
                      {stripHtml(note.content) || 'Note vide'}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenNoteEditor(note)}
                      aria-label={`Modifier ${note.title}`}
                      className="p-2 rounded-xl border border-[#EFE7DA] dark:border-[#322923] text-xs hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
                      title="Ouvrir la note"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveNote({ ...note, isPinned: !note.isPinned, updatedAt: new Date().toISOString() }, false)}
                      aria-label={note.isPinned ? `Désépingler ${note.title}` : `Épingler ${note.title}`}
                      className={`p-2 rounded-xl border text-xs ${
                        note.isPinned
                          ? 'border-[#B68D40] text-[#8C6B3F] dark:text-[#D4B26E]'
                          : 'border-[#EFE7DA] dark:border-[#322923]'
                      }`}
                      title="Épingler la note"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateNote(note)}
                      aria-label={`Dupliquer ${note.title}`}
                      className="p-2 rounded-xl border border-[#EFE7DA] dark:border-[#322923] text-xs"
                      title="Dupliquer la note"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovingNoteId(movingNoteId === note.id ? null : note.id)}
                      aria-label={`Déplacer ${note.title} vers un autre carnet`}
                      className="p-2 rounded-xl border border-[#EFE7DA] dark:border-[#322923] text-xs"
                      title="Déplacer vers un autre carnet"
                    >
                      <FolderInput className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label={`Supprimer la note ${note.title}`}
                      className="p-2 rounded-xl border border-[#EFE7DA] dark:border-[#322923] text-xs text-[#8E2A34] dark:text-[#F4A7AD]"
                      title="Supprimer la note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {movingNoteId === note.id && (
                    <div className="w-full pt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#6E5E53] dark:text-[#B9ADA2]">Déplacer vers :</span>
                      {notebooks
                        .filter((other) => other.id !== note.notebookId)
                        .map((other) => (
                          <button
                            key={other.id}
                            type="button"
                            onClick={() => {
                              onSaveNote(
                                { ...note, notebookId: other.id, updatedAt: new Date().toISOString() },
                                false
                              );
                              setMovingNoteId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
                          >
                            {other.title}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer ce carnet ?"
        message={`La suppression du carnet « ${deleteTarget?.title} » le retirera de votre liste. Les notes qu’il contient deviendront des notes personnelles indépendantes afin que rien ne soit perdu.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteNotebook(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
