import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createDefaultSeedData } from '../data/seedData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  AttachmentItem,
  BibleVerseEntry,
  GraceNotesDataState,
  GratitudeEntry,
  Notebook,
  PersonalNote,
  PrayerEntry,
  ReflectionEntry,
  UserProfile,
} from '../types/journal';
import {
  PendingSyncOp,
  SyncCollectionName,
  enqueuePendingSync,
  loadPendingSync,
  mergeRemoteWithPending,
  removePendingSync,
  savePendingSync,
} from '../utils/syncQueue';

const LOCAL_STORAGE_KEY = 'gracenotes_local_sanctuary_v1';

export interface SaveResult {
  ok: boolean;
  savedAt?: string;
  error?: string;
}

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function loadLocalSanctuary(): GraceNotesDataState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GraceNotesDataState;
      if (parsed && parsed.profile && Array.isArray(parsed.prayers)) {
        const isUntouchedEnglishSeed =
          parsed.profile.displayName === 'Beloved Friend' &&
          parsed.prayers.length === 2 &&
          parsed.prayers[0]?.title === 'Morning Prayer for Quiet Trust' &&
          parsed.notebooks.length === 7 &&
          parsed.notebooks[0]?.title === 'My Daily Prayers';
        if (!isUntouchedEnglishSeed) {
          return parsed;
        }
      }
    }
  } catch {
    // Fall back to fresh seed data if local storage is corrupt
  }
  const fresh = createDefaultSeedData('local-sanctuary');
  saveLocalSanctuary(fresh);
  return fresh;
}

export function saveLocalSanctuary(data: GraceNotesDataState): SaveResult {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (err) {
    console.error('Impossible d’enregistrer le sanctuaire local :', err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Échec de l’enregistrement local.',
    };
  }
}

export function clearLocalSanctuary(): GraceNotesDataState {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
  const fresh = createDefaultSeedData('local-sanctuary');
  saveLocalSanctuary(fresh);
  return fresh;
}

export async function ensureCloudUserInitialized(
  uid: string,
  email: string,
  displayName: string
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) return;

    const seed = createDefaultSeedData(uid, email, displayName || 'Bien-aimé(e)');
    const batch = writeBatch(db);

    batch.set(userRef, {
      uid,
      displayName: (displayName || 'Bien-aimé(e)').slice(0, 120),
      email: email.slice(0, 200),
      darkMode: false,
      passcodeHash: '',
      dailyGratitudeReminder: '08:00',
      customCategories: [],
      customBackgrounds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const nb of seed.notebooks) {
      batch.set(doc(db, 'users', uid, 'notebooks', nb.id), {
        userId: uid,
        title: nb.title.slice(0, 140),
        description: nb.description.slice(0, 500),
        color: nb.color.slice(0, 40),
        coverId: nb.coverId.slice(0, 80),
        templateId: nb.templateId.slice(0, 60),
        isPinned: nb.isPinned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const pr of seed.prayers) {
      batch.set(doc(db, 'users', uid, 'prayers', pr.id), {
        userId: uid,
        title: pr.title.slice(0, 200),
        date: pr.date,
        category: pr.category.slice(0, 60),
        content: pr.content.slice(0, 200000),
        relatedVerses: pr.relatedVerses.slice(0, 20),
        personalThoughts: pr.personalThoughts.slice(0, 50000),
        tags: pr.tags.slice(0, 15),
        isFavorite: pr.isFavorite,
        isPrivate: true,
        templateId: pr.templateId.slice(0, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const nt of seed.notes) {
      batch.set(doc(db, 'users', uid, 'notes', nt.id), {
        userId: uid,
        notebookId: nt.notebookId.slice(0, 128),
        title: nt.title.slice(0, 200),
        date: nt.date,
        content: nt.content.slice(0, 200000),
        tags: nt.tags.slice(0, 15),
        isPinned: nt.isPinned,
        isFavorite: nt.isFavorite,
        templateId: nt.templateId.slice(0, 60),
        customBackground: nt.customBackground.slice(0, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const vs of seed.verses) {
      batch.set(doc(db, 'users', uid, 'verses', vs.id), {
        userId: uid,
        book: vs.book.slice(0, 60),
        chapter: vs.chapter,
        verse: vs.verse.slice(0, 30),
        scriptureText: vs.scriptureText.slice(0, 10000),
        translation: vs.translation.slice(0, 40),
        translationNotice: vs.translationNotice.slice(0, 300),
        personalReflection: vs.personalReflection.slice(0, 50000),
        category: vs.category.slice(0, 60),
        collectionName: vs.collectionName.slice(0, 80),
        tags: vs.tags.slice(0, 15),
        isFavorite: vs.isFavorite,
        dateSaved: vs.dateSaved,
        templateId: vs.templateId.slice(0, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const gr of seed.gratitudes) {
      batch.set(doc(db, 'users', uid, 'gratitudes', gr.id), {
        userId: uid,
        title: gr.title.slice(0, 200),
        date: gr.date,
        entryText: gr.entryText.slice(0, 100000),
        reflection: gr.reflection.slice(0, 50000),
        tags: gr.tags.slice(0, 15),
        isFavorite: gr.isFavorite,
        templateId: gr.templateId.slice(0, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const rf of seed.reflections) {
      batch.set(doc(db, 'users', uid, 'reflections', rf.id), {
        userId: uid,
        title: rf.title.slice(0, 200),
        date: rf.date,
        category: rf.category.slice(0, 60),
        notebookId: rf.notebookId.slice(0, 128),
        content: rf.content.slice(0, 200000),
        lessonsLearned: rf.lessonsLearned.slice(0, 50000),
        personalGoals: rf.personalGoals.slice(0, 50000),
        tags: rf.tags.slice(0, 15),
        isFavorite: rf.isFavorite,
        templateId: rf.templateId.slice(0, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeToCloudSanctuary(
  uid: string,
  onUpdate: (updater: (prev: GraceNotesDataState) => GraceNotesDataState) => void
): () => void {
  const unsubscribers: (() => void)[] = [];

  const profilePath = `users/${uid}`;
  unsubscribers.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const remoteProfile: UserProfile = {
            uid: d.uid,
            displayName: d.displayName || 'Bien-aimé(e)',
            email: d.email || '',
            darkMode: Boolean(d.darkMode),
            passcodeHash: d.passcodeHash || '',
            dailyGratitudeReminder: d.dailyGratitudeReminder || '08:00',
            customCategories: Array.isArray(d.customCategories) ? d.customCategories : [],
            customBackgrounds: Array.isArray(d.customBackgrounds) ? d.customBackgrounds : [],
            createdAt: toIso(d.createdAt),
            updatedAt: toIso(d.updatedAt),
          };
          onUpdate((prev) => ({ ...prev, profile: remoteProfile }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, profilePath)
    )
  );

  const subCol = <T extends { id: string; updatedAt?: string }>(
    name: SyncCollectionName,
    mapper: (id: string, raw: Record<string, any>) => T
  ) => {
    const colPath = `users/${uid}/${name}`;
    const q = query(collection(db, 'users', uid, name), where('userId', '==', uid), limit(250));
    unsubscribers.push(
      onSnapshot(
        q,
        (snap) => {
          const remoteList = snap.docs.map((d) => mapper(d.id, d.data()));
          const pending = loadPendingSync();
          onUpdate((prev) => {
            const currentList = prev[name] as unknown as T[];
            const merged = mergeRemoteWithPending(currentList, remoteList, pending, name);
            return { ...prev, [name]: merged };
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, colPath)
      )
    );
  };

  subCol<PrayerEntry>('prayers', (id, d) => ({
    id,
    userId: d.userId,
    title: d.title,
    date: d.date,
    category: d.category,
    content: d.content,
    relatedVerses: Array.isArray(d.relatedVerses) ? d.relatedVerses : [],
    personalThoughts: d.personalThoughts || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    isFavorite: Boolean(d.isFavorite),
    isPrivate: d.isPrivate !== false,
    templateId: d.templateId || 'elegant-cross',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<Notebook>('notebooks', (id, d) => ({
    id,
    userId: d.userId,
    title: d.title,
    description: d.description || '',
    color: d.color || '#B68D40',
    coverId: d.coverId || 'golden-cross',
    templateId: d.templateId || 'elegant-cross',
    isPinned: Boolean(d.isPinned),
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<PersonalNote>('notes', (id, d) => ({
    id,
    userId: d.userId,
    notebookId: d.notebookId || '',
    title: d.title,
    date: d.date,
    content: d.content || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    isPinned: Boolean(d.isPinned),
    isFavorite: Boolean(d.isFavorite),
    templateId: d.templateId || 'elegant-cross',
    customBackground: d.customBackground || '',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<BibleVerseEntry>('verses', (id, d) => ({
    id,
    userId: d.userId,
    book: d.book,
    chapter: Number(d.chapter) || 1,
    verse: String(d.verse || '1'),
    scriptureText: d.scriptureText || '',
    translation: d.translation || 'LSG',
    translationNotice: d.translationNotice || '',
    personalReflection: d.personalReflection || '',
    category: d.category || 'Réconfort et Paix',
    collectionName: d.collectionName || 'Versets enregistrés',
    tags: Array.isArray(d.tags) ? d.tags : [],
    isFavorite: Boolean(d.isFavorite),
    dateSaved: d.dateSaved,
    templateId: d.templateId || 'scripture',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<GratitudeEntry>('gratitudes', (id, d) => ({
    id,
    userId: d.userId,
    title: d.title,
    date: d.date,
    entryText: d.entryText || '',
    reflection: d.reflection || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    isFavorite: Boolean(d.isFavorite),
    templateId: d.templateId || 'olive-branch',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<ReflectionEntry>('reflections', (id, d) => ({
    id,
    userId: d.userId,
    title: d.title,
    date: d.date,
    category: d.category || 'Croissance Spirituelle',
    notebookId: d.notebookId || '',
    content: d.content || '',
    lessonsLearned: d.lessonsLearned || '',
    personalGoals: d.personalGoals || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    isFavorite: Boolean(d.isFavorite),
    templateId: d.templateId || 'christian-diary',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  }));

  subCol<AttachmentItem>('attachments', (id, d) => ({
    id,
    userId: d.userId,
    entryType: d.entryType,
    entryId: d.entryId,
    fileName: d.fileName,
    mimeType: d.mimeType,
    sizeBytes: Number(d.sizeBytes) || 0,
    dataUrl: d.dataUrl,
    createdAt: toIso(d.createdAt),
  }));

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

export async function cloudUpdateProfile(uid: string, profile: UserProfile): Promise<SaveResult> {
  const path = `users/${uid}`;
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, error: 'Connexion hors ligne.' };
    }
    await updateDoc(doc(db, 'users', uid), {
      displayName: profile.displayName.slice(0, 120),
      email: profile.email.slice(0, 200),
      darkMode: Boolean(profile.darkMode),
      passcodeHash: profile.passcodeHash.slice(0, 128),
      dailyGratitudeReminder: profile.dailyGratitudeReminder.slice(0, 10),
      customCategories: profile.customCategories.slice(0, 30).map((c) => c.slice(0, 60)),
      customBackgrounds: profile.customBackgrounds.slice(0, 10).map((b) => b.slice(0, 2000)),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (err) {
    console.error(`Firestore error (${OperationType.UPDATE} ${path}):`, err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Impossible d’enregistrer le profil.',
    };
  }
}

export async function cloudSaveDoc(
  uid: string,
  colName: SyncCollectionName,
  id: string,
  payload: Record<string, any>,
  isNew: boolean
): Promise<SaveResult> {
  const path = `users/${uid}/${colName}/${id}`;
  const opKey = `${colName}:${id}`;

  const queueOp: PendingSyncOp = {
    key: opKey,
    uid,
    colName,
    id,
    action: 'save',
    isNew,
    payload,
    queuedAt: new Date().toISOString(),
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    savePendingSync(enqueuePendingSync(loadPendingSync(), queueOp));
    return { ok: false, error: 'Hors ligne — enregistré en attente de synchronisation.' };
  }

  try {
    const ref = doc(db, 'users', uid, colName, id);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        userId: uid,
        createdAt: serverTimestamp(),
        ...(colName === 'attachments' ? {} : { updatedAt: serverTimestamp() }),
      });
    } else {
      const { userId: _u, id: _i, createdAt: _c, ...rest } = payload;
      await updateDoc(ref, {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
    savePendingSync(removePendingSync(loadPendingSync(), opKey));
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (err) {
    console.error(`Firestore save failed (${path}):`, err);
    savePendingSync(enqueuePendingSync(loadPendingSync(), queueOp));
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Impossible d’enregistrer.',
    };
  }
}

export async function cloudDeleteDoc(
  uid: string,
  colName: SyncCollectionName,
  id: string
): Promise<SaveResult> {
  const path = `users/${uid}/${colName}/${id}`;
  const opKey = `${colName}:${id}`;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    savePendingSync(
      enqueuePendingSync(loadPendingSync(), {
        key: opKey,
        uid,
        colName,
        id,
        action: 'delete',
        queuedAt: new Date().toISOString(),
      })
    );
    return { ok: false, error: 'Hors ligne.' };
  }

  try {
    await deleteDoc(doc(db, 'users', uid, colName, id));
    savePendingSync(removePendingSync(loadPendingSync(), opKey));
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (err) {
    console.error(`Firestore delete failed (${path}):`, err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Impossible de supprimer.',
    };
  }
}

export async function flushPendingSyncQueue(uid: string): Promise<{ remaining: number; synced: number }> {
  const ops = loadPendingSync().filter((op) => op.uid === uid);
  if (ops.length === 0) return { remaining: 0, synced: 0 };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { remaining: ops.length, synced: 0 };
  }

  let synced = 0;
  for (const op of ops) {
    if (op.action === 'save' && op.payload) {
      const res = await cloudSaveDoc(uid, op.colName, op.id, op.payload, Boolean(op.isNew));
      if (res.ok) synced++;
    } else if (op.action === 'delete') {
      const res = await cloudDeleteDoc(uid, op.colName, op.id);
      if (res.ok) synced++;
    }
  }
  const remaining = loadPendingSync().filter((op) => op.uid === uid).length;
  return { remaining, synced };
}

export async function cloudDeleteAllUserData(uid: string): Promise<void> {
  const subcollections = [
    'prayers',
    'notebooks',
    'notes',
    'verses',
    'gratitudes',
    'reflections',
    'attachments',
  ] as const;

  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, sub), where('userId', '==', uid), limit(250))
      );
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}
