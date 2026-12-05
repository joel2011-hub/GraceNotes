import React, { useEffect, useRef, useState } from 'react';
import { deleteUser, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BookHeart,
  BookOpen,
  Calendar,
  Feather,
  FolderHeart,
  Heart,
  HelpCircle,
  Home,
  Lock,
  Menu,
  Moon,
  NotebookPen,
  Palette,
  RotateCcw,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { PasscodeLockScreen, WelcomeAuthGate } from './components/AuthAndLockGate';
import { CrossIcon } from './components/ChristianOrnaments';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HelpGuideModal } from './components/HelpGuideModal';
import { OnboardingTour } from './components/OnboardingTour';
import { BibleVersesView } from './components/views/BibleVersesView';
import { CalendarView } from './components/views/CalendarView';
import { FavoritesView } from './components/views/FavoritesView';
import { GratitudeView } from './components/views/GratitudeView';
import { HomeView } from './components/views/HomeView';
import { NotebooksView } from './components/views/NotebooksView';
import { PersonalNotesView } from './components/views/PersonalNotesView';
import { PrayerJournalView, PrayerViewMode } from './components/views/PrayerJournalView';
import { ReflectionsView } from './components/views/ReflectionsView';
import { SettingsView } from './components/views/SettingsView';
import { createDefaultSeedData } from './data/seedData';
import { auth, googleAuthProvider, testConnection } from './lib/firebase';
import {
  SaveResult,
  clearLocalSanctuary,
  cloudDeleteAllUserData,
  cloudDeleteDoc,
  cloudSaveDoc,
  cloudUpdateProfile,
  ensureCloudUserInitialized,
  flushPendingSyncQueue,
  loadLocalSanctuary,
  saveLocalSanctuary,
  subscribeToCloudSanctuary,
} from './services/storageService';
import {
  AttachmentItem,
  BibleVerseEntry,
  EntryType,
  GraceNotesDataState,
  GratitudeEntry,
  NavSection,
  Notebook,
  PersonalNote,
  PrayerEntry,
  ReflectionEntry,
  SettingsTab,
  UserPreferences,
  UserProfile,
} from './types/journal';
import { generateId, getDailyVerse, getTodayIsoDate } from './utils/journalLogic';
import { loadPendingSync, loadPreferences, savePreferences } from './utils/syncQueue';

interface NavGroupItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: () => boolean;
  onSelect: () => void;
}

interface NavGroup {
  heading: string;
  items: NavGroupItem[];
}

function GraceNotesApp() {
  const isAutostart = new URLSearchParams(window.location.search).get('autostart') === '1';

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<'none' | 'cloud' | 'local'>(() =>
    isAutostart ? 'local' : 'none'
  );
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [locked, setLocked] = useState(false);

  const [data, setData] = useState<GraceNotesDataState>(() => loadLocalSanctuary());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [versesFavoritesOnly, setVersesFavoritesOnly] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance');
  const [notebooksCreating, setNotebooksCreating] = useState(false);
  const [prayerViewMode, setPrayerViewMode] = useState<PrayerViewMode>('library');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => loadPendingSync().length);
  const [syncErrorNotice, setSyncErrorNotice] = useState<string>('');

  const [selectedPrayerId, setSelectedPrayerId] = useState<string | null>(null);
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedVerseId, setSelectedVerseId] = useState<string | null>(null);
  const [selectedGratitudeId, setSelectedGratitudeId] = useState<string | null>(null);
  const [selectedReflectionId, setSelectedReflectionId] = useState<string | null>(null);

  const dirtyStateRef = useRef<{ dirty: boolean; flush: (() => Promise<void>) | null }>({
    dirty: false,
    flush: null,
  });

  const handleDirtyChange = (dirty: boolean, flushFn: (() => Promise<void>) | null) => {
    dirtyStateRef.current = { dirty, flush: flushFn };
  };

  const navigateSafely = async (action: () => void) => {
    if (dirtyStateRef.current.dirty && dirtyStateRef.current.flush) {
      await dirtyStateRef.current.flush();
    }
    action();
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyStateRef.current.dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setAuthMode('cloud');
        await ensureCloudUserInitialized(
          user.uid,
          user.email || '',
          user.displayName || 'Bien-aimé(e)'
        );
        if (!isAutostart && !loadPreferences().hasCompletedOnboarding) {
          setShowOnboarding(true);
        }
      }
    });
    return unsub;
  }, []);

  // Subscribe to Firestore when signed into Cloud Sync
  useEffect(() => {
    if (authMode !== 'cloud' || !authReady || !firebaseUser) return;
    const unsub = subscribeToCloudSanctuary(firebaseUser.uid, (updater) => {
      setData((prev) => updater(prev));
    });
    return unsub;
  }, [authMode, authReady, firebaseUser?.uid]);

  // Flush queued writes automatically when browser comes back online
  useEffect(() => {
    const handleOnline = async () => {
      if (authMode === 'cloud' && firebaseUser) {
        const res = await flushPendingSyncQueue(firebaseUser.uid);
        setPendingSyncCount(res.remaining);
        if (res.remaining === 0) setSyncErrorNotice('');
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authMode, firebaseUser?.uid]);

  // Persist local sanctuary whenever data changes in local mode
  useEffect(() => {
    if (authMode === 'local') {
      const res = saveLocalSanctuary(data);
      if (!res.ok) {
        setSyncErrorNotice('Impossible d’enregistrer localement. Vérifiez l’espace disponible.');
      }
    }
  }, [data, authMode]);

  // Sync light/dark mode class onto <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(data.profile.darkMode));
  }, [data.profile.darkMode]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  };

  const handleCompleteOnboarding = () => {
    updatePreferences({ hasCompletedOnboarding: true });
    setShowOnboarding(false);
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleAuthProvider);
      setAuthMode('cloud');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'La connexion avec Google n’a pas pu aboutir. Vous pouvez également utiliser le Sanctuaire Local Privé.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleEnterLocal = () => {
    const localData = loadLocalSanctuary();
    setData(localData);
    setAuthMode('local');
    if (localData.profile.passcodeHash) {
      setLocked(true);
    } else if (!isAutostart && !preferences.hasCompletedOnboarding) {
      setShowOnboarding(true);
    }
  };

  const activeUserId = authMode === 'cloud' && firebaseUser ? firebaseUser.uid : data.profile.uid;

  const updateProfile = (nextProfile: UserProfile) => {
    setData((prev) => ({ ...prev, profile: nextProfile }));
    if (authMode === 'cloud' && firebaseUser) {
      void cloudUpdateProfile(firebaseUser.uid, nextProfile).then((res) => {
        if (!res.ok) setSyncErrorNotice('Impossible d’enregistrer vos préférences. Réessayez.');
      });
    }
  };

  const savePrayer = async (prayer: PrayerEntry, isNew: boolean): Promise<SaveResult> => {
    const nextState: GraceNotesDataState = {
      ...data,
      prayers: isNew
        ? [prayer, ...data.prayers]
        : data.prayers.map((p) => (p.id === prayer.id ? prayer : p)),
    };
    setData(nextState);

    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = prayer;
      const res = await cloudSaveDoc(firebaseUser.uid, 'prayers', id, rest, isNew);
      setPendingSyncCount(loadPendingSync().length);
      if (!res.ok) {
        setSyncErrorNotice('Impossible d’enregistrer sur le serveur. Réessayez.');
      } else {
        setSyncErrorNotice('');
      }
      return res;
    }

    const localRes = saveLocalSanctuary(nextState);
    if (!localRes.ok) {
      setSyncErrorNotice('Impossible d’enregistrer. Réessayez.');
    } else {
      setSyncErrorNotice('');
    }
    return localRes;
  };

  const deletePrayer = (id: string) => {
    setData((prev) => ({
      ...prev,
      prayers: prev.prayers.filter((p) => p.id !== id),
    }));
    if (selectedPrayerId === id) setSelectedPrayerId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'prayers', id);
    }
  };

  const saveNotebook = (nb: Notebook, isNew: boolean) => {
    setData((prev) => ({
      ...prev,
      notebooks: isNew
        ? [nb, ...prev.notebooks]
        : prev.notebooks.map((b) => (b.id === nb.id ? nb : b)),
    }));
    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = nb;
      void cloudSaveDoc(firebaseUser.uid, 'notebooks', id, rest, isNew);
    }
  };

  const deleteNotebook = (id: string) => {
    const updatedNotes = data.notes.filter((n) => n.notebookId === id);
    setData((prev) => ({
      ...prev,
      notebooks: prev.notebooks.filter((b) => b.id !== id),
      notes: prev.notes.map((n) => (n.notebookId === id ? { ...n, notebookId: '' } : n)),
    }));
    if (selectedNotebookId === id) setSelectedNotebookId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'notebooks', id);
      updatedNotes.forEach((n) => {
        const { id: noteId, createdAt: _c, updatedAt: _u, ...rest } = n;
        void cloudSaveDoc(firebaseUser.uid, 'notes', noteId, { ...rest, notebookId: '' }, false);
      });
    }
  };

  const saveNote = async (note: PersonalNote, isNew: boolean): Promise<SaveResult> => {
    const nextState: GraceNotesDataState = {
      ...data,
      notes: isNew
        ? [note, ...data.notes]
        : data.notes.map((n) => (n.id === note.id ? note : n)),
    };
    setData(nextState);

    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = note;
      const res = await cloudSaveDoc(firebaseUser.uid, 'notes', id, rest, isNew);
      setPendingSyncCount(loadPendingSync().length);
      if (!res.ok) setSyncErrorNotice('Impossible d’enregistrer sur le serveur. Réessayez.');
      else setSyncErrorNotice('');
      return res;
    }

    return saveLocalSanctuary(nextState);
  };

  const deleteNote = (id: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (selectedNoteId === id) setSelectedNoteId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'notes', id);
    }
  };

  const saveVerse = (verse: BibleVerseEntry, isNew: boolean) => {
    setData((prev) => ({
      ...prev,
      verses: isNew
        ? [verse, ...prev.verses]
        : prev.verses.map((v) => (v.id === verse.id ? verse : v)),
    }));
    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = verse;
      void cloudSaveDoc(firebaseUser.uid, 'verses', id, rest, isNew);
    }
  };

  const deleteVerse = (id: string) => {
    setData((prev) => ({
      ...prev,
      verses: prev.verses.filter((v) => v.id !== id),
    }));
    if (selectedVerseId === id) setSelectedVerseId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'verses', id);
    }
  };

  const saveGratitude = async (entry: GratitudeEntry, isNew: boolean): Promise<SaveResult> => {
    const nextState: GraceNotesDataState = {
      ...data,
      gratitudes: isNew
        ? [entry, ...data.gratitudes]
        : data.gratitudes.map((g) => (g.id === entry.id ? entry : g)),
    };
    setData(nextState);

    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = entry;
      const res = await cloudSaveDoc(firebaseUser.uid, 'gratitudes', id, rest, isNew);
      setPendingSyncCount(loadPendingSync().length);
      if (!res.ok) setSyncErrorNotice('Impossible d’enregistrer sur le serveur. Réessayez.');
      else setSyncErrorNotice('');
      return res;
    }

    return saveLocalSanctuary(nextState);
  };

  const deleteGratitude = (id: string) => {
    setData((prev) => ({
      ...prev,
      gratitudes: prev.gratitudes.filter((g) => g.id !== id),
    }));
    if (selectedGratitudeId === id) setSelectedGratitudeId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'gratitudes', id);
    }
  };

  const saveReflection = async (entry: ReflectionEntry, isNew: boolean): Promise<SaveResult> => {
    const nextState: GraceNotesDataState = {
      ...data,
      reflections: isNew
        ? [entry, ...data.reflections]
        : data.reflections.map((r) => (r.id === entry.id ? entry : r)),
    };
    setData(nextState);

    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, updatedAt: _u, ...rest } = entry;
      const res = await cloudSaveDoc(firebaseUser.uid, 'reflections', id, rest, isNew);
      setPendingSyncCount(loadPendingSync().length);
      if (!res.ok) setSyncErrorNotice('Impossible d’enregistrer sur le serveur. Réessayez.');
      else setSyncErrorNotice('');
      return res;
    }

    return saveLocalSanctuary(nextState);
  };

  const deleteReflection = (id: string) => {
    setData((prev) => ({
      ...prev,
      reflections: prev.reflections.filter((r) => r.id !== id),
    }));
    if (selectedReflectionId === id) setSelectedReflectionId(null);
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'reflections', id);
    }
  };

  const addAttachment = (att: AttachmentItem) => {
    setData((prev) => ({ ...prev, attachments: [att, ...prev.attachments] }));
    if (authMode === 'cloud' && firebaseUser) {
      const { id, createdAt: _c, ...rest } = att;
      void cloudSaveDoc(firebaseUser.uid, 'attachments', id, rest, true);
    }
  };

  const removeAttachment = (id: string) => {
    setData((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== id),
    }));
    if (authMode === 'cloud' && firebaseUser) {
      void cloudDeleteDoc(firebaseUser.uid, 'attachments', id);
    }
  };

  const openEntryByType = (itemType: EntryType | 'notebook', id: string) => {
    void navigateSafely(() => {
      if (itemType === 'prayer') {
        setPrayerViewMode('reading');
        setSelectedPrayerId(id);
        setActiveSection('prayers');
      } else if (itemType === 'note') {
        setSelectedNoteId(id);
        setActiveSection('notes');
      } else if (itemType === 'notebook') {
        setSelectedNotebookId(id);
        setNotebooksCreating(false);
        setActiveSection('notebooks');
      } else if (itemType === 'verse') {
        setVersesFavoritesOnly(false);
        setSelectedVerseId(id);
        setActiveSection('verses');
      } else if (itemType === 'gratitude') {
        setSelectedGratitudeId(id);
        setActiveSection('gratitude');
      } else if (itemType === 'reflection') {
        setSelectedReflectionId(id);
        setActiveSection('reflections');
      }
    });
  };

  const continueWritingEntry = (
    itemType: 'prayer' | 'note' | 'reflection' | 'gratitude',
    id: string
  ) => {
    void navigateSafely(() => {
      if (itemType === 'prayer') {
        setPrayerViewMode('editing');
        setSelectedPrayerId(id);
        setActiveSection('prayers');
      } else if (itemType === 'note') {
        setSelectedNoteId(id);
        setActiveSection('notes');
      } else if (itemType === 'reflection') {
        setSelectedReflectionId(id);
        setActiveSection('reflections');
      } else if (itemType === 'gratitude') {
        setSelectedGratitudeId(id);
        setActiveSection('gratitude');
      }
    });
  };

  const handleQuickCreatePrayer = async (notebookTag?: string) => {
    const now = new Date().toISOString();
    const fresh: PrayerEntry = {
      id: generateId('pr'),
      userId: activeUserId,
      title: 'Nouvelle prière',
      date: getTodayIsoDate(),
      category: 'Demandes personnelles',
      content: '<p></p>',
      relatedVerses: [],
      personalThoughts: '',
      tags: notebookTag ? [`carnet:${notebookTag}`] : [],
      isFavorite: false,
      isPrivate: true,
      templateId: 'elegant-cross',
      createdAt: now,
      updatedAt: now,
    };
    await savePrayer(fresh, true);
    setPrayerViewMode('editing');
    setSelectedPrayerId(fresh.id);
    setActiveSection('prayers');
  };

  const handleQuickCreateNote = async () => {
    const now = new Date().toISOString();
    const fresh: PersonalNote = {
      id: generateId('note'),
      userId: activeUserId,
      notebookId: data.notebooks[0]?.id || '',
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
    await saveNote(fresh, true);
    setSelectedNoteId(fresh.id);
    setActiveSection('notes');
  };

  const handleQuickCreateGratitude = async () => {
    const now = new Date().toISOString();
    const fresh: GratitudeEntry = {
      id: generateId('gr'),
      userId: activeUserId,
      title: 'Reconnaissant(e) aujourd’hui',
      date: getTodayIsoDate(),
      entryText: '<p></p>',
      reflection: '',
      tags: ['gratitude'],
      isFavorite: false,
      templateId: 'olive-branch',
      createdAt: now,
      updatedAt: now,
    };
    await saveGratitude(fresh, true);
    setSelectedGratitudeId(fresh.id);
    setActiveSection('gratitude');
  };

  const handleSaveDailyVerse = () => {
    const daily = getDailyVerse(getTodayIsoDate());
    const existing = data.verses.find(
      (v) => v.book === daily.book && v.chapter === daily.chapter && v.verse === daily.verse
    );
    if (existing) {
      saveVerse({ ...existing, isFavorite: true, updatedAt: new Date().toISOString() }, false);
      setSelectedVerseId(existing.id);
      setVersesFavoritesOnly(false);
      setActiveSection('verses');
      return;
    }
    const now = new Date().toISOString();
    const entry: BibleVerseEntry = {
      id: generateId('vs'),
      userId: activeUserId,
      book: daily.book,
      chapter: daily.chapter,
      verse: daily.verse,
      scriptureText: daily.text,
      translation: daily.translation,
      translationNotice: daily.notice,
      personalReflection: '',
      category: 'Réconfort et Paix',
      collectionName: 'Versets du jour',
      tags: ['quotidien'],
      isFavorite: true,
      dateSaved: getTodayIsoDate(),
      templateId: 'scripture',
      createdAt: now,
      updatedAt: now,
    };
    saveVerse(entry, true);
    setSelectedVerseId(entry.id);
    setVersesFavoritesOnly(false);
    setActiveSection('verses');
  };

  const handleDeleteAccountAndData = async () => {
    if (authMode === 'cloud' && firebaseUser) {
      await cloudDeleteAllUserData(firebaseUser.uid);
      try {
        await deleteUser(firebaseUser);
      } catch {
        await signOut(auth);
      }
      setAuthMode('none');
      setData(createDefaultSeedData('local-sanctuary'));
    } else {
      const reset = clearLocalSanctuary();
      setData(reset);
      setActiveSection('home');
    }
  };

  const navGroups: NavGroup[] = [
    {
      heading: 'Espace personnel',
      items: [
        {
          key: 'home',
          label: 'Accueil',
          icon: Home,
          isActive: () => activeSection === 'home',
          onSelect: () => void navigateSafely(() => setActiveSection('home')),
        },
        {
          key: 'prayers',
          label: 'Mon journal de prière',
          icon: Heart,
          isActive: () => activeSection === 'prayers',
          onSelect: () =>
            void navigateSafely(() => {
              setPrayerViewMode('library');
              setSelectedPrayerId(null);
              setActiveSection('prayers');
            }),
        },
        {
          key: 'notebooks',
          label: 'Mes carnets',
          icon: FolderHeart,
          isActive: () => activeSection === 'notebooks',
          onSelect: () =>
            void navigateSafely(() => {
              setNotebooksCreating(false);
              setActiveSection('notebooks');
            }),
        },
        {
          key: 'notes',
          label: 'Mes notes personnelles',
          icon: NotebookPen,
          isActive: () => activeSection === 'notes',
          onSelect: () =>
            void navigateSafely(() => {
              setSelectedNoteId(null);
              setActiveSection('notes');
            }),
        },
        {
          key: 'gratitude',
          label: 'Journal de gratitude',
          icon: Sparkles,
          isActive: () => activeSection === 'gratitude',
          onSelect: () => void navigateSafely(() => setActiveSection('gratitude')),
        },
        {
          key: 'reflections',
          label: 'Mes réflexions',
          icon: Feather,
          isActive: () => activeSection === 'reflections',
          onSelect: () =>
            void navigateSafely(() => {
              setSelectedReflectionId(null);
              setActiveSection('reflections');
            }),
        },
      ],
    },
    {
      heading: 'Ma Bible',
      items: [
        {
          key: 'verses-all',
          label: 'Versets bibliques',
          icon: BookOpen,
          isActive: () => activeSection === 'verses' && !versesFavoritesOnly,
          onSelect: () =>
            void navigateSafely(() => {
              setVersesFavoritesOnly(false);
              setActiveSection('verses');
            }),
        },
        {
          key: 'verses-fav',
          label: 'Mes versets favoris',
          icon: BookHeart,
          isActive: () => activeSection === 'verses' && versesFavoritesOnly,
          onSelect: () =>
            void navigateSafely(() => {
              setVersesFavoritesOnly(true);
              setActiveSection('verses');
            }),
        },
      ],
    },
    {
      heading: 'Organisation',
      items: [
        {
          key: 'calendar',
          label: 'Calendrier',
          icon: Calendar,
          isActive: () => activeSection === 'calendar',
          onSelect: () => void navigateSafely(() => setActiveSection('calendar')),
        },
        {
          key: 'favorites',
          label: 'Favoris',
          icon: Star,
          isActive: () => activeSection === 'favorites',
          onSelect: () => void navigateSafely(() => setActiveSection('favorites')),
        },
      ],
    },
    {
      heading: 'Paramètres',
      items: [
        {
          key: 'settings-appearance',
          label: 'Apparence',
          icon: Palette,
          isActive: () => activeSection === 'settings' && settingsTab === 'appearance',
          onSelect: () =>
            void navigateSafely(() => {
              setSettingsTab('appearance');
              setActiveSection('settings');
            }),
        },
        {
          key: 'settings-customization',
          label: 'Personnalisation',
          icon: Sliders,
          isActive: () => activeSection === 'settings' && settingsTab === 'customization',
          onSelect: () =>
            void navigateSafely(() => {
              setSettingsTab('customization');
              setActiveSection('settings');
            }),
        },
        {
          key: 'settings-account',
          label: 'Paramètres du compte',
          icon: Settings,
          isActive: () => activeSection === 'settings' && settingsTab === 'account',
          onSelect: () =>
            void navigateSafely(() => {
              setSettingsTab('account');
              setActiveSection('settings');
            }),
        },
      ],
    },
  ];

  if (authMode === 'none') {
    return (
      <WelcomeAuthGate
        onGoogleSignIn={handleGoogleSignIn}
        onEnterLocalSanctuary={handleEnterLocal}
        authError={authError}
        signingIn={signingIn}
      />
    );
  }

  if (locked && data.profile.passcodeHash) {
    return (
      <PasscodeLockScreen
        expectedHash={data.profile.passcodeHash}
        onUnlock={() => {
          setLocked(false);
          if (!isAutostart && !preferences.hasCompletedOnboarding) {
            setShowOnboarding(true);
          }
        }}
        onForgotPasscodeReset={() => {
          updateProfile({ ...data.profile, passcodeHash: '' });
          setLocked(false);
        }}
      />
    );
  }

  const renderNavContent = (onAfterClick?: () => void) => (
    <div className="space-y-6">
      {navGroups.map((group) => (
        <div key={group.heading}>
          <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6E] dark:text-[#968A80]">
            {group.heading}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = item.isActive();
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    item.onSelect();
                    if (onAfterClick) onAfterClick();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-colors ${
                    active
                      ? 'bg-[#6D2932] text-white dark:bg-[#C9A45C] dark:text-[#1A1412]'
                      : 'text-[#5A4A40] dark:text-[#CFC3B7] hover:bg-[#F3ECE1] dark:hover:bg-[#251E1A]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#15110F] text-[#2C221E] dark:text-[#F4EFE6] flex">
      {/* Barre latérale gauche sur ordinateur */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E5DCCF] dark:border-[#2E2520] bg-[#FDFBF7] dark:bg-[#1A1512]">
        <div className="px-6 py-6 border-b border-[#EFE7DA] dark:border-[#2E2520] flex items-center gap-2.5">
          <CrossIcon className="w-5 h-5 text-[#B68D40] dark:text-[#D4B26E]" />
          <span className="font-display text-2xl font-semibold tracking-tight whitespace-nowrap">
            GraceNotes
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 overflow-y-auto" aria-label="Navigation principale">
          {renderNavContent()}
        </nav>

        <div className="p-4 border-t border-[#EFE7DA] dark:border-[#2E2520] text-xs text-[#6E5E53] dark:text-[#B9ADA2] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-[#4A3525] dark:text-[#E8DEC8] truncate">
              {data.profile.displayName}
            </p>
            <p className="mt-0.5 truncate text-[11px]">
              {authMode === 'cloud' ? 'Synchronisation cloud' : 'Sanctuaire local privé'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Ouvrir l’aide"
            title="Aide"
            className="p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] hover:bg-[#F3ECE1] dark:hover:bg-[#251E1A] shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Tiroir de navigation mobile */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FDFBF7] dark:bg-[#1A1512] border-r border-[#E5DCCF] dark:border-[#2E2520] flex flex-col z-10 pb-safe">
            <div className="px-5 py-4 border-b border-[#EFE7DA] dark:border-[#2E2520] flex items-center justify-between">
              <span className="font-display text-2xl font-semibold flex items-center gap-2">
                <CrossIcon className="w-4 h-4 text-[#B68D40]" />
                GraceNotes
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu de navigation"
                className="p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 overflow-y-auto" aria-label="Navigation mobile">
              {renderNavContent(() => setMobileMenuOpen(false))}
            </nav>
            <div className="p-4 border-t border-[#EFE7DA] dark:border-[#2E2520]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setHelpOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
              >
                <HelpCircle className="w-4 h-4" />
                Aide &amp; Guide d’utilisation
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Colonne principale */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Barre supérieure apaisée */}
        <header className="no-print sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-[#15110F]/95 backdrop-blur border-b border-[#EAE0D2] dark:border-[#2E2520] px-3 sm:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="lg:hidden font-display text-lg sm:text-xl font-semibold whitespace-nowrap shrink-0">
              GraceNotes
            </span>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Rechercher prières, notes et Écriture Sainte"
              className="inline-flex items-center gap-2 p-2 sm:px-4 sm:py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916] text-xs text-[#6E5E53] dark:text-[#B9ADA2] hover:border-[#B68D40] whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden md:inline">Rechercher dans mon journal...</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Aide"
              title="Aide"
              className="hidden sm:inline-flex p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916]"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            {data.profile.passcodeHash && (
              <button
                type="button"
                onClick={() => setLocked(true)}
                aria-label="Verrouiller GraceNotes"
                className="p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916]"
                title="Verrouiller le journal"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                updateProfile({
                  ...data.profile,
                  darkMode: !data.profile.darkMode,
                  updatedAt: new Date().toISOString(),
                })
              }
              aria-label={data.profile.darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FFFDF9] dark:bg-[#1E1916]"
            >
              {data.profile.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void navigateSafely(() => void handleQuickCreatePrayer())}
              className="px-3 sm:px-4 py-2 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Écrire une prière</span>
              <span className="sm:hidden">Écrire</span>
            </button>
          </div>
        </header>

        {/* Bannière en cas d'échec ou d'attente de synchronisation */}
        {(syncErrorNotice || pendingSyncCount > 0) && (
          <div
            role="alert"
            className="no-print bg-[#FDF4F4] dark:bg-[#2B1B1D] border-b border-[#DFB3B6] dark:border-[#6B3338] px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8E2A34] dark:text-[#F4A7AD]"
          >
            <span>
              {syncErrorNotice ||
                `${pendingSyncCount} modification(s) enregistrée(s) localement en attente de synchronisation.`}
            </span>
            {authMode === 'cloud' && firebaseUser && (
              <button
                type="button"
                onClick={async () => {
                  const res = await flushPendingSyncQueue(firebaseUser.uid);
                  setPendingSyncCount(res.remaining);
                  if (res.remaining === 0) setSyncErrorNotice('');
                }}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Réessayer
              </button>
            )}
          </div>
        )}

        {/* Contenu principal */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-10 w-full mx-auto pb-safe">
          {activeSection === 'home' && (
            <HomeView
              data={data}
              onNavigate={(sec) => void navigateSafely(() => setActiveSection(sec))}
              onQuickCreatePrayer={() => void navigateSafely(() => void handleQuickCreatePrayer())}
              onQuickCreateNote={() => void navigateSafely(() => void handleQuickCreateNote())}
              onQuickAddVerse={() =>
                void navigateSafely(() => {
                  setVersesFavoritesOnly(false);
                  setActiveSection('verses');
                })
              }
              onQuickCreateGratitude={() => void navigateSafely(() => void handleQuickCreateGratitude())}
              onQuickCreateNotebook={() =>
                void navigateSafely(() => {
                  setNotebooksCreating(true);
                  setActiveSection('notebooks');
                })
              }
              onOpenEntry={(itemType, id) => openEntryByType(itemType, id)}
              onContinueWriting={(itemType, id) => continueWritingEntry(itemType, id)}
              onSelectNotebook={(nb) =>
                void navigateSafely(() => {
                  setSelectedNotebookId(nb.id);
                  setNotebooksCreating(false);
                  setActiveSection('notebooks');
                })
              }
              onSaveDailyVerse={handleSaveDailyVerse}
            />
          )}

          {activeSection === 'prayers' && (
            <PrayerJournalView
              userId={activeUserId}
              prayers={data.prayers}
              customCategories={data.profile.customCategories}
              attachments={data.attachments}
              selectedId={selectedPrayerId}
              viewMode={prayerViewMode}
              onViewModeChange={setPrayerViewMode}
              preferredFont={preferences.preferredFont}
              preferredFontSize={preferences.preferredFontSize}
              showTemplateBanner={preferences.showTemplateBanner}
              onChangePreferences={updatePreferences}
              onSelectId={setSelectedPrayerId}
              onSavePrayer={savePrayer}
              onDeletePrayer={deletePrayer}
              onAddCustomCategory={(cat) =>
                updateProfile({
                  ...data.profile,
                  customCategories: [...data.profile.customCategories, cat],
                  updatedAt: new Date().toISOString(),
                })
              }
              onAddAttachment={addAttachment}
              onRemoveAttachment={removeAttachment}
              onDirtyChange={handleDirtyChange}
            />
          )}

          {activeSection === 'notebooks' && (
            <NotebooksView
              userId={activeUserId}
              notebooks={data.notebooks}
              notes={data.notes}
              prayers={data.prayers}
              reflections={data.reflections}
              selectedNotebookId={selectedNotebookId}
              initialCreating={notebooksCreating}
              onSelectNotebookId={setSelectedNotebookId}
              onSaveNotebook={saveNotebook}
              onDeleteNotebook={deleteNotebook}
              onSaveNote={(note, isNew) => void saveNote(note, isNew)}
              onDeleteNote={deleteNote}
              onOpenNoteEditor={(note) => {
                setSelectedNoteId(note.id);
                setActiveSection('notes');
              }}
              onCreatePrayerInNotebook={(nb) => void handleQuickCreatePrayer(nb.id)}
              onOpenPrayer={(pr) => openEntryByType('prayer', pr.id)}
              onOpenReflection={(rf) => openEntryByType('reflection', rf.id)}
            />
          )}

          {activeSection === 'notes' && (
            <PersonalNotesView
              userId={activeUserId}
              notes={data.notes}
              notebooks={data.notebooks}
              customBackgrounds={data.profile.customBackgrounds}
              attachments={data.attachments}
              selectedId={selectedNoteId}
              preferredFont={preferences.preferredFont}
              preferredFontSize={preferences.preferredFontSize}
              showTemplateBanner={preferences.showTemplateBanner}
              onChangePreferences={updatePreferences}
              onSelectId={setSelectedNoteId}
              onSaveNote={saveNote}
              onDeleteNote={deleteNote}
              onAddAttachment={addAttachment}
              onRemoveAttachment={removeAttachment}
              onDirtyChange={handleDirtyChange}
            />
          )}

          {activeSection === 'verses' && (
            <BibleVersesView
              userId={activeUserId}
              verses={data.verses}
              selectedId={selectedVerseId}
              favoritesOnlyMode={versesFavoritesOnly}
              showTemplateBanner={preferences.showTemplateBanner}
              onToggleFavoritesMode={setVersesFavoritesOnly}
              onSelectId={setSelectedVerseId}
              onSaveVerse={saveVerse}
              onDeleteVerse={deleteVerse}
            />
          )}

          {activeSection === 'gratitude' && (
            <GratitudeView
              userId={activeUserId}
              gratitudes={data.gratitudes}
              attachments={data.attachments}
              reminderTime={data.profile.dailyGratitudeReminder}
              selectedId={selectedGratitudeId}
              preferredFont={preferences.preferredFont}
              preferredFontSize={preferences.preferredFontSize}
              showTemplateBanner={preferences.showTemplateBanner}
              onChangePreferences={updatePreferences}
              onSelectId={setSelectedGratitudeId}
              onSaveGratitude={saveGratitude}
              onDeleteGratitude={deleteGratitude}
              onUpdateReminder={(time) =>
                updateProfile({
                  ...data.profile,
                  dailyGratitudeReminder: time,
                  updatedAt: new Date().toISOString(),
                })
              }
              onAddAttachment={addAttachment}
              onRemoveAttachment={removeAttachment}
              onDirtyChange={handleDirtyChange}
            />
          )}

          {activeSection === 'reflections' && (
            <ReflectionsView
              userId={activeUserId}
              reflections={data.reflections}
              notebooks={data.notebooks}
              attachments={data.attachments}
              selectedId={selectedReflectionId}
              preferredFont={preferences.preferredFont}
              preferredFontSize={preferences.preferredFontSize}
              showTemplateBanner={preferences.showTemplateBanner}
              onChangePreferences={updatePreferences}
              onSelectId={setSelectedReflectionId}
              onSaveReflection={saveReflection}
              onDeleteReflection={deleteReflection}
              onAddAttachment={addAttachment}
              onRemoveAttachment={removeAttachment}
              onDirtyChange={handleDirtyChange}
            />
          )}

          {activeSection === 'favorites' && (
            <FavoritesView data={data} onOpenEntry={openEntryByType} />
          )}

          {activeSection === 'calendar' && (
            <CalendarView data={data} onOpenEntry={openEntryByType} />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              data={data}
              authMode={authMode === 'cloud' ? 'cloud' : 'local'}
              activeTab={settingsTab}
              preferences={preferences}
              onTabChange={setSettingsTab}
              onUpdatePreferences={updatePreferences}
              onReplayOnboarding={() => setShowOnboarding(true)}
              onUpdateProfile={updateProfile}
              onRestoreBackup={(restored) => {
                setData({
                  ...restored,
                  profile: {
                    ...restored.profile,
                    uid: activeUserId,
                  },
                });
              }}
              onLockApp={() => setLocked(true)}
              onGoogleSignIn={handleGoogleSignIn}
              onSignOut={async () => {
                await signOut(auth);
                setAuthMode('none');
              }}
              onDeleteAccountAndData={handleDeleteAccountAndData}
            />
          )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        data={data}
        onClose={() => setSearchOpen(false)}
        onOpenItem={openEntryByType}
      />

      <OnboardingTour open={showOnboarding} onComplete={handleCompleteOnboarding} />

      <HelpGuideModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        onReplayOnboarding={() => setShowOnboarding(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GraceNotesApp />
    </ErrorBoundary>
  );
}
