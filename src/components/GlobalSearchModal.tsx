import React, { useMemo, useState } from 'react';
import { Search, Star, X } from 'lucide-react';
import { EntryType, GraceNotesDataState, SearchFilterState } from '../types/journal';
import { compareFrench, formatDisplayDate, searchAndFilterEntries } from '../utils/journalLogic';

interface GlobalSearchModalProps {
  open: boolean;
  data: GraceNotesDataState;
  onClose: () => void;
  onOpenItem: (itemType: EntryType | 'notebook', id: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  data,
  onClose,
  onOpenItem,
}) => {
  const [filters, setFilters] = useState<SearchFilterState>({
    query: '',
    type: 'all',
    category: 'all',
    tag: '',
    favoritesOnly: false,
    date: '',
  });

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    data.prayers.forEach((p) => set.add(p.category));
    data.verses.forEach((v) => set.add(v.category));
    data.reflections.forEach((r) => set.add(r.category));
    return Array.from(set).sort(compareFrench);
  }, [data]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    [...data.prayers, ...data.notes, ...data.verses, ...data.gratitudes, ...data.reflections].forEach((e) =>
      e.tags.forEach((t) => set.add(t))
    );
    return Array.from(set).sort(compareFrench);
  }, [data]);

  const results = useMemo(() => searchAndFilterEntries(data, filters), [data, filters]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale dans GraceNotes"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-start justify-center p-4 sm:pt-16"
    >
      <div className="max-w-3xl w-full rounded-2xl bg-white dark:bg-[#1E1916] border border-[#E5DCCF] dark:border-[#3A302A] overflow-hidden flex flex-col max-h-[82vh]">
        <div className="p-4 border-b border-[#EFE7DA] dark:border-[#322923] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#8A7B70] shrink-0" />
          <input
            type="search"
            autoFocus
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            placeholder="Rechercher prières, notes, carnets, versets bibliques, gratitude, réflexions..."
            aria-label="Requête de recherche globale"
            className="flex-1 bg-transparent text-sm focus:outline-none text-[#2C221E] dark:text-[#F4EFE6]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche globale"
            className="p-1.5 rounded-lg hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filtres */}
        <div className="p-3 bg-[#FAF7F2] dark:bg-[#171311] border-b border-[#EFE7DA] dark:border-[#322923] flex flex-wrap items-center gap-2">
          <select
            value={filters.type}
            onChange={(e) =>
              setFilters({ ...filters, type: e.target.value as SearchFilterState['type'] })
            }
            aria-label="Filtrer par section du journal"
            className="px-2.5 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1E1916] text-xs"
          >
            <option value="all">Toutes les sections</option>
            <option value="prayer">Prières</option>
            <option value="note">Notes Personnelles</option>
            <option value="notebook">Carnets</option>
            <option value="verse">Versets Bibliques</option>
            <option value="gratitude">Gratitude</option>
            <option value="reflection">Réflexions</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            aria-label="Filtrer par catégorie"
            className="px-2.5 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1E1916] text-xs"
          >
            <option value="all">Toutes les catégories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filters.tag}
            onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
            aria-label="Filtrer par mot-clé"
            className="px-2.5 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1E1916] text-xs"
          >
            <option value="">Tous les mots-clés</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            aria-label="Filtrer par date"
            className="px-2.5 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1E1916] text-xs"
          />

          <button
            type="button"
            onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              filters.favoritesOnly
                ? 'border-[#B68D40] bg-[#FAF1DF] text-[#7D5B1C] dark:bg-[#312617] dark:text-[#E7CFA0]'
                : 'border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1E1916]'
            }`}
          >
            <Star className={`w-3 h-3 ${filters.favoritesOnly ? 'fill-current' : ''}`} />
            Favoris
          </button>
        </div>

        {/* Résultats */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#EFE7DA] dark:divide-[#322923] p-4">
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
              Aucune entrée ne correspond à vos critères de recherche.
            </p>
          ) : (
            results.map((r) => (
              <button
                key={`${r.itemType}-${r.id}`}
                type="button"
                onClick={() => {
                  onOpenItem(r.itemType, r.id);
                  onClose();
                }}
                className="w-full text-left py-3 hover:bg-[#FAF7F2] dark:hover:bg-[#251E1A] px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8C6B3F] dark:text-[#D4B26E]">
                  <span>
                    {r.subtitle} · {formatDisplayDate(r.date)}
                  </span>
                  {r.isFavorite && <Star className="w-3 h-3 fill-current" />}
                </div>
                <p className="text-sm font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5">
                  {r.title}
                </p>
                <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] line-clamp-2 mt-0.5">
                  {r.excerpt}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
