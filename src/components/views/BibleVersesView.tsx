import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Plus, Search, Star, Trash2 } from 'lucide-react';
import { BIBLE_BOOKS, BIBLE_TRANSLATIONS, VERSE_CATEGORIES } from '../../data/bibleData';
import { BibleVerseEntry, TemplateId } from '../../types/journal';
import {
  formatDisplayDate,
  generateId,
  getTodayIsoDate,
  normalizeFrenchText,
} from '../../utils/journalLogic';
import { TemplatePageBanner } from '../ChristianOrnaments';
import { ConfirmModal } from '../ConfirmModal';
import { ExportBar } from '../ExportBar';

interface BibleVersesViewProps {
  userId: string;
  verses: BibleVerseEntry[];
  selectedId: string | null;
  favoritesOnlyMode?: boolean;
  showTemplateBanner?: boolean;
  onToggleFavoritesMode?: (favoritesOnly: boolean) => void;
  onSelectId: (id: string | null) => void;
  onSaveVerse: (verse: BibleVerseEntry, isNew: boolean) => void;
  onDeleteVerse: (id: string) => void;
}

export const BibleVersesView: React.FC<BibleVersesViewProps> = ({
  userId,
  verses,
  selectedId,
  favoritesOnlyMode = false,
  showTemplateBanner = true,
  onToggleFavoritesMode,
  onSelectId,
  onSaveVerse,
  onDeleteVerse,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('Toutes');
  const [favoritesOnly, setFavoritesOnly] = useState(favoritesOnlyMode);
  const [showAddForm, setShowAddForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BibleVerseEntry | null>(null);

  useEffect(() => {
    setFavoritesOnly(favoritesOnlyMode);
  }, [favoritesOnlyMode]);

  const [book, setBook] = useState('Psaumes');
  const [chapter, setChapter] = useState(23);
  const [verseNum, setVerseNum] = useState('1');
  const [scriptureText, setScriptureText] = useState('');
  const [translation, setTranslation] = useState('LSG');
  const [personalReflection, setPersonalReflection] = useState('');
  const [category, setCategory] = useState(VERSE_CATEGORIES[0]);
  const [collectionName, setCollectionName] = useState('Psaumes de réconfort');
  const [formError, setFormError] = useState('');

  const selectedBookMeta = useMemo(
    () => BIBLE_BOOKS.find((b) => b.name === book) || BIBLE_BOOKS[0],
    [book]
  );

  const selectedTranslationMeta = useMemo(
    () => BIBLE_TRANSLATIONS.find((t) => t.code === translation) || BIBLE_TRANSLATIONS[0],
    [translation]
  );

  const collections = useMemo(() => {
    const set = new Set<string>(['Versets enregistrés']);
    verses.forEach((v) => {
      if (v.collectionName) set.add(v.collectionName);
    });
    return Array.from(set);
  }, [verses]);

  const filteredVerses = verses
    .filter((v) => {
      if (favoritesOnly && !v.isFavorite) return false;
      if (collectionFilter !== 'Toutes' && v.collectionName !== collectionFilter) return false;
      if (searchQuery.trim()) {
        const q = normalizeFrenchText(searchQuery);
        const hay = normalizeFrenchText(
          `${v.book} ${v.chapter}:${v.verse} ${v.scriptureText} ${v.personalReflection} ${v.collectionName} ${v.category}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.dateSaved.localeCompare(a.dateSaved));

  const activeVerse =
    filteredVerses.find((v) => v.id === selectedId) ||
    verses.find((v) => v.id === selectedId) ||
    filteredVerses[0] ||
    null;

  const handleSaveNewVerse = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!scriptureText.trim()) {
      setFormError('Veuillez saisir le texte du verset biblique.');
      return;
    }
    const now = new Date().toISOString();
    const entry: BibleVerseEntry = {
      id: generateId('vs'),
      userId,
      book,
      chapter: Math.min(Math.max(1, Number(chapter) || 1), selectedBookMeta.chapters),
      verse: verseNum.trim() || '1',
      scriptureText: scriptureText.trim(),
      translation,
      translationNotice: selectedTranslationMeta.attributionNotice,
      personalReflection: personalReflection.trim(),
      category,
      collectionName: collectionName.trim() || 'Versets enregistrés',
      tags: [],
      isFavorite: favoritesOnly,
      dateSaved: getTodayIsoDate(),
      templateId: 'scripture' as TemplateId,
      createdAt: now,
      updatedAt: now,
    };
    onSaveVerse(entry, true);
    onSelectId(entry.id);
    setScriptureText('');
    setPersonalReflection('');
    setShowAddForm(false);
  };

  const handleCopyReference = async (v: BibleVerseEntry) => {
    const refText = `${v.book} ${v.chapter}:${v.verse} (${v.translation}) — « ${v.scriptureText} »`;
    try {
      await navigator.clipboard.writeText(refText);
      setCopiedId(v.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignorer
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* En-tête à 3 éléments */}
      <header className="no-print flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#EAE0D2] dark:border-[#2E2520]">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
            {favoritesOnly ? 'Mes versets favoris' : 'Versets bibliques'}
          </h1>
          <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5 leading-relaxed">
            Enregistrez les passages de la Bible que vous souhaitez garder et retrouver facilement.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !favoritesOnly;
              setFavoritesOnly(next);
              if (onToggleFavoritesMode) onToggleFavoritesMode(next);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium whitespace-nowrap ${
              favoritesOnly
                ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                : 'border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-[#4A3525] dark:text-[#E8DEC8]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            Mes versets favoris
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Ajouter un verset
          </button>
        </div>
      </header>

      {showAddForm && (
        <form
          onSubmit={handleSaveNewVerse}
          className="no-print rounded-3xl border border-[#DFC99B] dark:border-[#4D3F2E] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">Ajouter un verset biblique</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="bible-book-select" className="block text-xs font-medium mb-1">
                Livre biblique (66 livres)
              </label>
              <select
                id="bible-book-select"
                value={book}
                onChange={(e) => {
                  setBook(e.target.value);
                  setChapter(1);
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              >
                <optgroup label="Ancien Testament (39 livres)">
                  {BIBLE_BOOKS.filter((b) => b.testament === 'Ancien Testament').map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Nouveau Testament (27 livres)">
                  {BIBLE_BOOKS.filter((b) => b.testament === 'Nouveau Testament').map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label htmlFor="bible-chapter-input" className="block text-xs font-medium mb-1">
                Chapitre (1–{selectedBookMeta.chapters})
              </label>
              <input
                id="bible-chapter-input"
                type="number"
                min={1}
                max={selectedBookMeta.chapters}
                value={chapter}
                onChange={(e) => setChapter(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="bible-verse-input" className="block text-xs font-medium mb-1">
                Verset(s)
              </label>
              <input
                id="bible-verse-input"
                type="text"
                value={verseNum}
                onChange={(e) => setVerseNum(e.target.value)}
                placeholder="ex. 1-3 ou 16"
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>

            <div>
              <label htmlFor="bible-translation-select" className="block text-xs font-medium mb-1">
                Traduction biblique
              </label>
              <select
                id="bible-translation-select"
                value={translation}
                onChange={(e) => setTranslation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              >
                {BIBLE_TRANSLATIONS.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code} — {t.name} ({t.licenseStatus})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-[11px] text-[#6E5E53] dark:text-[#B9ADA2]">
            Mention légale : {selectedTranslationMeta.attributionNotice}
          </p>

          <div>
            <label htmlFor="bible-text-input" className="block text-xs font-medium mb-1">
              Texte du passage biblique
            </label>
            <textarea
              id="bible-text-input"
              rows={3}
              required
              value={scriptureText}
              onChange={(e) => setScriptureText(e.target.value)}
              placeholder="Saisissez le texte exact de la traduction choisie..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bible-category-select" className="block text-xs font-medium mb-1">
                Thème
              </label>
              <select
                id="bible-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              >
                {VERSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bible-collection-input" className="block text-xs font-medium mb-1">
                Collection
              </label>
              <input
                id="bible-collection-input"
                type="text"
                value={collectionName}
                onChange={(e) => setCollectionName(e.target.value)}
                placeholder="ex. Promesses de paix"
                className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bible-reflection-input" className="block text-xs font-medium mb-1">
              Méditation personnelle
            </label>
            <textarea
              id="bible-reflection-input"
              rows={2}
              value={personalReflection}
              onChange={(e) => setPersonalReflection(e.target.value)}
              placeholder="Qu’est-ce que ce passage dépose dans votre cœur aujourd’hui ?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
            />
          </div>

          {formError && <p className="text-xs text-[#8E2A34]">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
            >
              Enregistrer le verset
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="no-print lg:col-span-5 rounded-2xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A7B70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher dans mes versets..."
              aria-label="Rechercher dans mes versets"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
            />
          </div>

          <select
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
            aria-label="Filtrer par collection"
            className="w-full px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-xs font-medium"
          >
            <option value="Toutes">Toutes les collections ({verses.length})</option>
            {collections.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>

          <div className="divide-y divide-[#EFE7DA] dark:divide-[#2E2520] max-h-[540px] overflow-y-auto">
            {filteredVerses.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                {favoritesOnly
                  ? 'Aucun verset favori pour le moment.'
                  : 'Aucun verset biblique ne correspond à votre recherche.'}
              </p>
            ) : (
              filteredVerses.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectId(v.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-xl transition-colors ${
                    activeVerse?.id === v.id
                      ? 'bg-[#F5EFE5] dark:bg-[#2A211C]'
                      : 'hover:bg-[#FAF7F2] dark:hover:bg-[#231C18]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#8C6B3F] dark:text-[#D4B26E]">
                    <span>
                      {v.collectionName} · {v.translation}
                    </span>
                    {v.isFavorite && <Star className="w-3.5 h-3.5 fill-current" />}
                  </div>
                  <p className="font-display text-lg font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5">
                    {v.book} {v.chapter}:{v.verse}
                  </p>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] line-clamp-2 mt-0.5">
                    {v.scriptureText}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {!activeVerse ? (
            <div className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-12 text-center">
              <BookOpen className="w-8 h-8 text-[#B68D40] mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold">
                {favoritesOnly ? 'Votre sélection de versets favoris est vide' : 'Enregistrez votre premier verset'}
              </h2>
              <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                Rassemblez les Écritures qui ancrent votre cœur et notez vos méditations personnelles.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E2D8C5] dark:border-[#443C31] bg-[#FCFBF8] dark:bg-[#1A1816] overflow-hidden">
              <TemplatePageBanner
                templateId={activeVerse.templateId}
                title={`${activeVerse.book} ${activeVerse.chapter}:${activeVerse.verse}`}
                visible={showTemplateBanner}
              />
              <div className="p-6 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                    {activeVerse.category} · {activeVerse.collectionName} · Enregistré le{' '}
                    {formatDisplayDate(activeVerse.dateSaved)}
                  </span>

                  <div className="no-print flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyReference(activeVerse)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                    >
                      {copiedId === activeVerse.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#5F7464]" />
                          Copié
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copier le verset
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveVerse(
                          {
                            ...activeVerse,
                            isFavorite: !activeVerse.isFavorite,
                            updatedAt: new Date().toISOString(),
                          },
                          false
                        )
                      }
                      aria-label={
                        activeVerse.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                        activeVerse.isFavorite
                          ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                          : 'border-[#DFD4C4] dark:border-[#3C312B]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${activeVerse.isFavorite ? 'fill-current' : ''}`} />
                      {activeVerse.isFavorite ? 'Favori' : 'Ajouter aux favoris'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeVerse)}
                      aria-label={`Supprimer ${activeVerse.book} ${activeVerse.chapter}:${activeVerse.verse}`}
                      className="p-2 rounded-xl border border-[#E5C6C8] dark:border-[#5D3437] text-[#8E2A34] dark:text-[#F4A7AD]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                    {activeVerse.book} {activeVerse.chapter}:{activeVerse.verse}{' '}
                    <span className="text-lg font-normal text-[#8C6B3F] dark:text-[#D4B26E]">
                      ({activeVerse.translation})
                    </span>
                  </h2>
                  <blockquote className="font-display italic text-2xl sm:text-3xl leading-relaxed text-[#2C221E] dark:text-[#F4EFE6] mt-4 py-5 border-y border-[#E5DCCF] dark:border-[#382E28]">
                    « {activeVerse.scriptureText} »
                  </blockquote>
                  {activeVerse.translationNotice && (
                    <p className="text-[11px] text-[#8A7B70] dark:text-[#9A8E84] mt-2">
                      {activeVerse.translationNotice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="verse-personal-notes"
                    className="block text-xs font-semibold text-[#6E5E53] dark:text-[#B9ADA2] mb-1.5"
                  >
                    Méditation personnelle et notes d’étude
                  </label>
                  <textarea
                    id="verse-personal-notes"
                    rows={4}
                    value={activeVerse.personalReflection}
                    onChange={(e) =>
                      onSaveVerse(
                        {
                          ...activeVerse,
                          personalReflection: e.target.value,
                          updatedAt: new Date().toISOString(),
                        },
                        false
                      )
                    }
                    placeholder="Ajoutez votre méditation ou votre prière inspirée par ce passage..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#15110F] text-sm font-reading leading-relaxed"
                  />
                </div>

                <div className="pt-3 border-t border-[#E5DCCF] dark:border-[#382E28] flex justify-end">
                  <ExportBar
                    title={`${activeVerse.book} ${activeVerse.chapter}:${activeVerse.verse} (${activeVerse.translation})`}
                    subtitle={`Verset biblique enregistré · ${activeVerse.collectionName}`}
                    htmlContent={`<p>« ${activeVerse.scriptureText} »</p><p>${activeVerse.translationNotice}</p><p><strong>Réflexion personnelle :</strong> ${activeVerse.personalReflection}</p>`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Supprimer ce verset enregistré ?"
        message={`Voulez-vous vraiment retirer ${deleteTarget?.book} ${deleteTarget?.chapter}:${deleteTarget?.verse} de votre collection ?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteVerse(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
