import React from 'react';
import { Star } from 'lucide-react';
import { EntryType, GraceNotesDataState } from '../../types/journal';
import { formatDisplayDate, searchAndFilterEntries } from '../../utils/journalLogic';

interface FavoritesViewProps {
  data: GraceNotesDataState;
  onOpenEntry: (type: EntryType, id: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({ data, onOpenEntry }) => {
  const favorites = searchAndFilterEntries(data, {
    query: '',
    type: 'all',
    category: 'all',
    tag: '',
    favoritesOnly: true,
    date: '',
  }).filter((item) => item.itemType !== 'notebook');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
          Favoris
        </h1>
        <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
          Vos prières, versets, notes, moments de gratitude et réflexions les plus précieux, gardés tout près du cœur.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white dark:bg-[#1E1916] p-12 text-center">
          <Star className="w-8 h-8 text-[#B68D40] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-semibold">Aucun favori pour le moment</h2>
          <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
            Touchez l’icône d’étoile sur une prière, un verset biblique, une note, une gratitude ou une réflexion pour l’enregistrer ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favorites.map((item) => (
            <button
              key={`${item.itemType}-${item.id}`}
              type="button"
              onClick={() => onOpenEntry(item.itemType as EntryType, item.id)}
              className="text-left p-5 rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white dark:bg-[#1E1916] hover:border-[#B68D40] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#8C6B3F] dark:text-[#D4B26E]">
                <span>
                  {item.subtitle} · {formatDisplayDate(item.date)}
                </span>
                <Star className="w-3.5 h-3.5 fill-current shrink-0" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-1">
                {item.title}
              </h3>
              <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1.5 line-clamp-3 leading-relaxed">
                {item.excerpt}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
