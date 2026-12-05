export type NavSection =
  | 'home'
  | 'prayers'
  | 'notebooks'
  | 'notes'
  | 'verses'
  | 'gratitude'
  | 'reflections'
  | 'favorites'
  | 'calendar'
  | 'settings';

export type SettingsTab = 'appearance' | 'customization' | 'account';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export type EditorFont = 'reading' | 'display' | 'sans';

export type TemplateId =
  | 'elegant-cross'
  | 'jesus-christ'
  | 'holy-bible'
  | 'heavenly'
  | 'stained-glass'
  | 'olive-branch'
  | 'christian-diary'
  | 'scripture';

export type EntryType = 'prayer' | 'note' | 'gratitude' | 'reflection' | 'verse';

export interface UserPreferences {
  hasCompletedOnboarding: boolean;
  preferredFont: EditorFont;
  preferredFontSize: '15px' | '17px' | '19px';
  showTemplateBanner: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  darkMode: boolean;
  passcodeHash: string;
  dailyGratitudeReminder: string;
  customCategories: string[];
  customBackgrounds: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PrayerEntry {
  id: string;
  userId: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: string;
  content: string;
  relatedVerses: string[];
  personalThoughts: string;
  tags: string[];
  isFavorite: boolean;
  isPrivate: boolean;
  templateId: TemplateId;
  createdAt: string;
  updatedAt: string;
}

export interface Notebook {
  id: string;
  userId: string;
  title: string;
  description: string;
  color: string;
  coverId: string;
  templateId: TemplateId;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalNote {
  id: string;
  userId: string;
  notebookId: string;
  title: string;
  date: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  isFavorite: boolean;
  templateId: TemplateId;
  customBackground: string;
  createdAt: string;
  updatedAt: string;
}

export interface BibleVerseEntry {
  id: string;
  userId: string;
  book: string;
  chapter: number;
  verse: string;
  scriptureText: string;
  translation: string;
  translationNotice: string;
  personalReflection: string;
  category: string;
  collectionName: string;
  tags: string[];
  isFavorite: boolean;
  dateSaved: string;
  templateId: TemplateId;
  createdAt: string;
  updatedAt: string;
}

export interface GratitudeEntry {
  id: string;
  userId: string;
  title: string;
  date: string;
  entryText: string;
  reflection: string;
  tags: string[];
  isFavorite: boolean;
  templateId: TemplateId;
  createdAt: string;
  updatedAt: string;
}

export interface ReflectionEntry {
  id: string;
  userId: string;
  title: string;
  date: string;
  category: string;
  notebookId: string;
  content: string;
  lessonsLearned: string;
  personalGoals: string;
  tags: string[];
  isFavorite: boolean;
  templateId: TemplateId;
  createdAt: string;
  updatedAt: string;
}

export interface AttachmentItem {
  id: string;
  userId: string;
  entryType: EntryType;
  entryId: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  sizeBytes: number;
  dataUrl: string;
  createdAt: string;
}

export interface GraceNotesDataState {
  profile: UserProfile;
  prayers: PrayerEntry[];
  notebooks: Notebook[];
  notes: PersonalNote[];
  verses: BibleVerseEntry[];
  gratitudes: GratitudeEntry[];
  reflections: ReflectionEntry[];
  attachments: AttachmentItem[];
}

export interface SearchFilterState {
  query: string;
  type: 'all' | EntryType | 'notebook';
  category: string;
  tag: string;
  favoritesOnly: boolean;
  date: string;
}

export interface UnifiedSearchResult {
  id: string;
  itemType: EntryType | 'notebook';
  title: string;
  subtitle: string;
  excerpt: string;
  date: string;
  category: string;
  tags: string[];
  isFavorite: boolean;
}

export interface GraceNotesBackup {
  app: 'GraceNotes';
  version: number;
  exportedAt: string;
  data: GraceNotesDataState;
}
