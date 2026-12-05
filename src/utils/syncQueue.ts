import { UserPreferences } from '../types/journal';

export type SyncCollectionName =
  | 'prayers'
  | 'notebooks'
  | 'notes'
  | 'verses'
  | 'gratitudes'
  | 'reflections'
  | 'attachments';

export interface PendingSyncOp {
  key: string; // `${colName}:${id}`
  uid: string;
  colName: SyncCollectionName;
  id: string;
  action: 'save' | 'delete';
  isNew?: boolean;
  payload?: Record<string, any>;
  queuedAt: string;
}

const PENDING_SYNC_KEY = 'gracenotes_pending_sync_v1';
const PREFERENCES_KEY = 'gracenotes_preferences_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  hasCompletedOnboarding: false,
  preferredFont: 'reading',
  preferredFontSize: '17px',
  showTemplateBanner: true,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
      preferredFont:
        parsed.preferredFont === 'display' || parsed.preferredFont === 'sans'
          ? parsed.preferredFont
          : 'reading',
      preferredFontSize:
        parsed.preferredFontSize === '15px' || parsed.preferredFontSize === '19px'
          ? parsed.preferredFontSize
          : '17px',
      showTemplateBanner: parsed.showTemplateBanner !== false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for UI preferences
  }
}

export function loadPendingSync(): PendingSyncOp[] {
  try {
    const raw = localStorage.getItem(PENDING_SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingSync(ops: PendingSyncOp[]): void {
  try {
    localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(ops));
  } catch {
    // Ignore
  }
}

export function enqueuePendingSync(queue: PendingSyncOp[], op: PendingSyncOp): PendingSyncOp[] {
  const existing = queue.find((item) => item.key === op.key);
  const nextOp: PendingSyncOp =
    existing && existing.isNew && op.action === 'save'
      ? { ...op, isNew: true }
      : op;
  return [...queue.filter((item) => item.key !== op.key), nextOp];
}

export function removePendingSync(queue: PendingSyncOp[], key: string): PendingSyncOp[] {
  return queue.filter((item) => item.key !== key);
}

/**
 * Protège les modifications locales récentes ou en attente de synchronisation
 * afin qu'un instantané serveur plus ancien n'écrase jamais un écrit non encore synchronisé.
 */
export function mergeRemoteWithPending<T extends { id: string; updatedAt?: string }>(
  localList: T[],
  remoteList: T[],
  pendingQueue: PendingSyncOp[],
  colName: SyncCollectionName
): T[] {
  const relevantOps = pendingQueue.filter((op) => op.colName === colName);
  const deletedIds = new Set(relevantOps.filter((o) => o.action === 'delete').map((o) => o.id));
  const pendingSaveIds = new Set(relevantOps.filter((o) => o.action === 'save').map((o) => o.id));

  const localMap = new Map(localList.map((item) => [item.id, item]));
  const mergedMap = new Map<string, T>();

  for (const remoteItem of remoteList) {
    if (deletedIds.has(remoteItem.id)) continue;
    const localItem = localMap.get(remoteItem.id);
    if (localItem && pendingSaveIds.has(remoteItem.id)) {
      mergedMap.set(remoteItem.id, localItem);
    } else if (
      localItem &&
      localItem.updatedAt &&
      remoteItem.updatedAt &&
      localItem.updatedAt > remoteItem.updatedAt
    ) {
      mergedMap.set(remoteItem.id, localItem);
    } else {
      mergedMap.set(remoteItem.id, remoteItem);
    }
  }

  for (const localItem of localList) {
    if (deletedIds.has(localItem.id)) continue;
    if (!mergedMap.has(localItem.id) && pendingSaveIds.has(localItem.id)) {
      mergedMap.set(localItem.id, localItem);
    }
  }

  return Array.from(mergedMap.values());
}

const EXTRA_NOTES_MARKER = '\n\n--- Notes supplémentaires ---\n';

export function splitPrayerPersonalNotes(raw: string): {
  thoughts: string;
  additionalNotes: string;
} {
  if (!raw) return { thoughts: '', additionalNotes: '' };
  const idx = raw.indexOf(EXTRA_NOTES_MARKER);
  if (idx === -1) {
    return { thoughts: raw, additionalNotes: '' };
  }
  return {
    thoughts: raw.slice(0, idx),
    additionalNotes: raw.slice(idx + EXTRA_NOTES_MARKER.length),
  };
}

export function joinPrayerPersonalNotes(thoughts: string, additionalNotes: string): string {
  const cleanThoughts = thoughts.trimEnd();
  const cleanExtra = additionalNotes.trim();
  if (!cleanExtra) return cleanThoughts;
  return `${cleanThoughts}${EXTRA_NOTES_MARKER}${cleanExtra}`;
}
