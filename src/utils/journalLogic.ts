import { DAILY_VERSES, DailyScripture } from '../data/bibleData';
import {
  GraceNotesBackup,
  GraceNotesDataState,
  SearchFilterState,
  UnifiedSearchResult,
} from '../types/journal';

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function normalizeFrenchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function compareFrench(a: string, b: string): number {
  return a.localeCompare(b, 'fr', { sensitivity: 'base' });
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?(p|div|h[1-6]|li|blockquote|br|hr|tr)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getDailyVerse(dateStr: string = getTodayIsoDate()): DailyScripture {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return DAILY_VERSES[hash % DAILY_VERSES.length];
}

export function searchAndFilterEntries(
  data: GraceNotesDataState,
  filters: SearchFilterState
): UnifiedSearchResult[] {
  const q = normalizeFrenchText(filters.query.trim());
  const catFilter = normalizeFrenchText(filters.category.trim());
  const tagFilter = normalizeFrenchText(filters.tag.trim());
  const dateFilter = filters.date.trim();

  const items: UnifiedSearchResult[] = [];

  for (const p of data.prayers) {
    items.push({
      id: p.id,
      itemType: 'prayer',
      title: p.title,
      subtitle: `Prière · ${p.category}`,
      excerpt: stripHtml(p.content) || p.personalThoughts,
      date: p.date,
      category: p.category,
      tags: p.tags,
      isFavorite: p.isFavorite,
    });
  }

  for (const n of data.notes) {
    const nb = data.notebooks.find((b) => b.id === n.notebookId);
    items.push({
      id: n.id,
      itemType: 'note',
      title: n.title,
      subtitle: nb ? `Note · ${nb.title}` : 'Note Personnelle',
      excerpt: stripHtml(n.content),
      date: n.date,
      category: nb ? nb.title : 'Notes Personnelles',
      tags: n.tags,
      isFavorite: n.isFavorite,
    });
  }

  for (const nb of data.notebooks) {
    items.push({
      id: nb.id,
      itemType: 'notebook',
      title: nb.title,
      subtitle: 'Carnet',
      excerpt: nb.description,
      date: nb.updatedAt.slice(0, 10),
      category: 'Carnet',
      tags: [],
      isFavorite: nb.isPinned,
    });
  }

  for (const v of data.verses) {
    items.push({
      id: v.id,
      itemType: 'verse',
      title: `${v.book} ${v.chapter}:${v.verse} (${v.translation})`,
      subtitle: `Verset Biblique · ${v.collectionName || v.category}`,
      excerpt: `${v.scriptureText} ${v.personalReflection}`.trim(),
      date: v.dateSaved,
      category: v.category,
      tags: v.tags,
      isFavorite: v.isFavorite,
    });
  }

  for (const g of data.gratitudes) {
    items.push({
      id: g.id,
      itemType: 'gratitude',
      title: g.title,
      subtitle: 'Journal de Gratitude',
      excerpt: `${stripHtml(g.entryText)} ${g.reflection}`.trim(),
      date: g.date,
      category: 'Gratitude',
      tags: g.tags,
      isFavorite: g.isFavorite,
    });
  }

  for (const r of data.reflections) {
    items.push({
      id: r.id,
      itemType: 'reflection',
      title: r.title,
      subtitle: `Réflexion · ${r.category}`,
      excerpt: `${stripHtml(r.content)} ${r.lessonsLearned} ${r.personalGoals}`.trim(),
      date: r.date,
      category: r.category,
      tags: r.tags,
      isFavorite: r.isFavorite,
    });
  }

  return items
    .filter((item) => {
      if (filters.type !== 'all' && item.itemType !== filters.type) return false;
      if (filters.favoritesOnly && !item.isFavorite) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (
        catFilter &&
        catFilter !== 'all' &&
        catFilter !== 'toutes' &&
        normalizeFrenchText(item.category) !== catFilter
      ) {
        return false;
      }
      if (tagFilter && !item.tags.some((t) => normalizeFrenchText(t) === tagFilter)) {
        return false;
      }
      if (q) {
        const haystack = normalizeFrenchText(
          [item.title, item.subtitle, item.excerpt, item.category, ...item.tags].join(' ')
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function groupEntriesByDate(
  data: GraceNotesDataState
): Record<string, UnifiedSearchResult[]> {
  const map: Record<string, UnifiedSearchResult[]> = {};
  const add = (date: string, item: UnifiedSearchResult) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if (!map[date]) map[date] = [];
    map[date].push(item);
  };

  for (const p of data.prayers) {
    add(p.date, {
      id: p.id,
      itemType: 'prayer',
      title: p.title,
      subtitle: `Prière · ${p.category}`,
      excerpt: stripHtml(p.content),
      date: p.date,
      category: p.category,
      tags: p.tags,
      isFavorite: p.isFavorite,
    });
  }

  for (const g of data.gratitudes) {
    add(g.date, {
      id: g.id,
      itemType: 'gratitude',
      title: g.title,
      subtitle: 'Entrée de Gratitude',
      excerpt: stripHtml(g.entryText),
      date: g.date,
      category: 'Gratitude',
      tags: g.tags,
      isFavorite: g.isFavorite,
    });
  }

  for (const n of data.notes) {
    add(n.date, {
      id: n.id,
      itemType: 'note',
      title: n.title,
      subtitle: 'Note Personnelle',
      excerpt: stripHtml(n.content),
      date: n.date,
      category: 'Notes Personnelles',
      tags: n.tags,
      isFavorite: n.isFavorite,
    });
  }

  for (const r of data.reflections) {
    add(r.date, {
      id: r.id,
      itemType: 'reflection',
      title: r.title,
      subtitle: `Réflexion · ${r.category}`,
      excerpt: stripHtml(r.content),
      date: r.date,
      category: r.category,
      tags: r.tags,
      isFavorite: r.isFavorite,
    });
  }

  for (const v of data.verses) {
    add(v.dateSaved, {
      id: v.id,
      itemType: 'verse',
      title: `${v.book} ${v.chapter}:${v.verse}`,
      subtitle: `Verset Biblique · ${v.translation}`,
      excerpt: v.scriptureText,
      date: v.dateSaved,
      category: v.category,
      tags: v.tags,
      isFavorite: v.isFavorite,
    });
  }

  return map;
}

export function validateBackupPayload(raw: unknown): raw is GraceNotesBackup {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<GraceNotesBackup>;
  if (candidate.app !== 'GraceNotes') return false;
  if (!candidate.data || typeof candidate.data !== 'object') return false;
  const d = candidate.data as Partial<GraceNotesDataState>;
  return (
    !!d.profile &&
    Array.isArray(d.prayers) &&
    Array.isArray(d.notebooks) &&
    Array.isArray(d.notes) &&
    Array.isArray(d.verses) &&
    Array.isArray(d.gratitudes) &&
    Array.isArray(d.reflections) &&
    Array.isArray(d.attachments)
  );
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
