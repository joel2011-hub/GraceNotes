import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EntryType, GraceNotesDataState } from '../../types/journal';
import { formatDisplayDate, getTodayIsoDate, groupEntriesByDate } from '../../utils/journalLogic';

interface CalendarViewProps {
  data: GraceNotesDataState;
  onOpenEntry: (type: EntryType, id: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ data, onOpenEntry }) => {
  const today = getTodayIsoDate();
  const [selectedDate, setSelectedDate] = useState(today);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const dateMap = useMemo(() => groupEntriesByDate(data), [data]);

  const rawMonthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  const monthLabel = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1);

  const cells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1);
    // Semaine française commençant le lundi (Lun=0 .. Dim=6)
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const list: (null | { day: number; iso: string })[] = [];

    for (let i = 0; i < startWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(cursor.month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      list.push({ day: d, iso: `${cursor.year}-${m}-${dd}` });
    }
    return list;
  }, [cursor]);

  const shiftMonth = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const selectedItems = dateMap[selectedDate] || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
          Calendrier
        </h1>
        <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
          Sélectionnez une date pour retrouver vos prières, gratitudes, notes, réflexions et versets bibliques enregistrés.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white dark:bg-[#1E1916] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mois précédent"
                className="p-2 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursor({ year: now.getFullYear(), month: now.getMonth() });
                  setSelectedDate(today);
                }}
                className="px-3 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
              >
                Aujourd’hui
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Mois suivant"
                className="p-2 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[#6E5E53] dark:text-[#B9ADA2] mb-2">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              const items = dateMap[cell.iso] || [];
              const isSelected = selectedDate === cell.iso;
              const isToday = today === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  aria-label={`${formatDisplayDate(cell.iso)} (${items.length} ${items.length <= 1 ? 'entrée' : 'entrées'})`}
                  className={`h-14 sm:h-16 rounded-xl border p-1.5 flex flex-col items-center justify-between transition-colors ${
                    isSelected
                      ? 'border-[#6D2932] bg-[#FAF3EF] dark:border-[#D4B26E] dark:bg-[#2A211C]'
                      : 'border-[#EFE7DA] dark:border-[#322923] hover:border-[#B68D40]'
                  }`}
                >
                  <span
                    className={`text-xs tabular-nums font-medium ${
                      isToday ? 'text-[#6D2932] dark:text-[#D4B26E] font-bold' : ''
                    }`}
                  >
                    {cell.day}
                  </span>
                  <span className="text-[10px] tabular-nums text-[#8C6B3F] dark:text-[#D4B26E]">
                    {items.length > 0 ? `${items.length}` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-white dark:bg-[#1E1916] p-6">
          <h3 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
            {formatDisplayDate(selectedDate)}
          </h3>
          <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5 tabular-nums">
            {selectedItems.length}{' '}
            {selectedItems.length <= 1 ? 'entrée enregistrée' : 'entrées enregistrées'}
          </p>

          {selectedItems.length === 0 ? (
            <p className="mt-8 text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
              Aucune entrée enregistrée à cette date.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#EFE7DA] dark:divide-[#322923]">
              {selectedItems.map((item) => (
                <button
                  key={`${item.itemType}-${item.id}`}
                  type="button"
                  onClick={() => onOpenEntry(item.itemType as EntryType, item.id)}
                  className="w-full text-left py-3.5 hover:opacity-85 transition-opacity"
                >
                  <p className="text-[11px] font-medium text-[#8C6B3F] dark:text-[#D4B26E]">
                    {item.subtitle}
                  </p>
                  <p className="text-sm font-semibold text-[#2C221E] dark:text-[#F4EFE6] mt-0.5">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] line-clamp-2 mt-0.5">
                    {item.excerpt}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
