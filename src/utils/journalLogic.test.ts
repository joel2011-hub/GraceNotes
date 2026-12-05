import test from 'node:test';
import assert from 'node:assert/strict';
import { BIBLE_BOOKS, BIBLE_TRANSLATIONS, DEFAULT_PRAYER_CATEGORIES } from '../data/bibleData';
import { CHRISTIAN_TEMPLATES } from '../data/templates';
import { createDefaultSeedData } from '../data/seedData';
import { htmlToStructuredBlocks } from './exporters';
import {
  enqueuePendingSync,
  joinPrayerPersonalNotes,
  mergeRemoteWithPending,
  PendingSyncOp,
  removePendingSync,
  splitPrayerPersonalNotes,
} from './syncQueue';
import {
  compareFrench,
  formatDisplayDate,
  getDailyVerse,
  groupEntriesByDate,
  searchAndFilterEntries,
  sha256Hex,
  stripHtml,
  validateBackupPayload,
} from './journalLogic';

test('inclut les 66 livres canoniques de la Bible en français (39 AT + 27 NT)', () => {
  assert.equal(BIBLE_BOOKS.length, 66);
  const ot = BIBLE_BOOKS.filter((b) => b.testament === 'Ancien Testament');
  const nt = BIBLE_BOOKS.filter((b) => b.testament === 'Nouveau Testament');
  assert.equal(ot.length, 39);
  assert.equal(nt.length, 27);
  assert.equal(BIBLE_BOOKS[0].name, 'Genèse');
  assert.equal(BIBLE_BOOKS[65].name, 'Apocalypse');
});

test('inclut les 14 catégories de prière en français et les mentions de traductions', () => {
  assert.equal(DEFAULT_PRAYER_CATEGORIES.length, 14);
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Remerciement'));
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Foi'));
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Paix'));
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Demandes personnelles'));
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Action de Grâce'));
  assert.ok(DEFAULT_PRAYER_CATEGORIES.includes('Croissance Spirituelle'));
  assert.equal(BIBLE_TRANSLATIONS[0].code, 'LSG');
  assert.ok(BIBLE_TRANSLATIONS.every((t) => t.attributionNotice.length > 10));
});

test('stripHtml supprime les balises tout en préservant les accents français', () => {
  const html = '<h2>Matin</h2><p>Prière &amp; <strong>sérénité</strong> à l’aube.</p>';
  assert.equal(stripHtml(html), 'Matin Prière & sérénité à l’aube.');
});

test('getDailyVerse retourne un verset déterministe en français (LSG) pour une date donnée', () => {
  const a = getDailyVerse('2026-12-05');
  const b = getDailyVerse('2026-12-05');
  assert.equal(a.reference, b.reference);
  assert.equal(a.translation, 'LSG');
  assert.ok(a.text.length > 20);
});

test('searchAndFilterEntries recherche sans sensibilité aux accents sur toutes les sections', () => {
  const seed = createDefaultSeedData('user-1');

  const prayerHits = searchAndFilterEntries(seed, {
    query: 'priere du matin',
    type: 'all',
    category: 'all',
    tag: '',
    favoritesOnly: false,
    date: '',
  });
  assert.ok(prayerHits.some((r) => r.itemType === 'prayer' && r.id === 'pr-morning-peace'));

  const favVerses = searchAndFilterEntries(seed, {
    query: '',
    type: 'verse',
    category: 'all',
    tag: '',
    favoritesOnly: true,
    date: '',
  });
  assert.equal(favVerses.length, 2);

  const tagHits = searchAndFilterEntries(seed, {
    query: '',
    type: 'all',
    category: 'all',
    tag: 'patience',
    favoritesOnly: false,
    date: '',
  });
  assert.equal(tagHits.length, 1);
  assert.equal(tagHits[0].itemType, 'reflection');
});

test('compareFrench trie correctement les mots français accentués', () => {
  const words = ['Écoute', 'Action de Grâce', 'Paix', 'Amour'].sort(compareFrench);
  assert.deepEqual(words, ['Action de Grâce', 'Amour', 'Écoute', 'Paix']);
});

test('groupEntriesByDate regroupe correctement les entrées par date YYYY-MM-DD', () => {
  const seed = createDefaultSeedData('user-1');
  const today = seed.prayers[0].date;
  const grouped = groupEntriesByDate(seed);
  assert.ok(Array.isArray(grouped[today]));
  assert.ok(grouped[today].length >= 6);
});

test('validateBackupPayload rejette un JSON invalide et accepte une sauvegarde GraceNotes', () => {
  assert.equal(validateBackupPayload(null), false);
  assert.equal(validateBackupPayload({ app: 'OtherApp' }), false);
  const seed = createDefaultSeedData('user-1');
  assert.equal(
    validateBackupPayload({
      app: 'GraceNotes',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: seed,
    }),
    true
  );
});

test('sha256Hex produit un hachage déterministe et formatDisplayDate formate les dates en français', async () => {
  const hash1 = await sha256Hex('2468');
  const hash2 = await sha256Hex('2468');
  const hash3 = await sha256Hex('1357');
  assert.equal(hash1, hash2);
  assert.notEqual(hash1, hash3);
  assert.equal(hash1.length, 64);
  assert.equal(formatDisplayDate('2026-12-05'), '5 décembre 2026');
});

test('inclut les 8 modèles chrétiens en français avec leurs noms exacts', () => {
  const names = CHRISTIAN_TEMPLATES.map((t) => t.name);
  assert.deepEqual(names, [
    'La Croix Dorée',
    'Lumière Céleste',
    'Le Livre Saint',
    'Grâce et Paix',
    'L’Olivier',
    'Le Ciel',
    'Le Journal Classique',
    'Jésus-Christ',
  ]);
});

test('htmlToStructuredBlocks préserve une très longue prière (> 5 000 mots) sans aucune troncature', () => {
  const longSentence = 'Seigneur merci pour Ta grâce fidèle à chaque instant de notre marche quotidienne. ';
  const bigParagraph = longSentence.repeat(40); // ~520 words per paragraph
  const html = [
    '<h1>Prière de persévérance &amp; d’espérance</h1>',
    ...Array.from({ length: 10 }, (_, idx) => `<p>Paragraphe ${idx + 1} : ${bigParagraph}</p>`),
    '<blockquote>&laquo; Ta parole est une lampe à mes pieds &raquo;</blockquote>',
    '<ul><li>Gratitude du matin</li><li>Paix du soir &rsquo; amen</li></ul>',
    '<p>Dernier mot de bénédiction finale : Amen.</p>',
  ].join('');

  const blocks = htmlToStructuredBlocks(html);
  assert.equal(blocks[0].kind, 'h1');
  assert.equal(blocks[0].text, 'Prière de persévérance & d’espérance');
  assert.equal(blocks.filter((b) => b.kind === 'p').length, 11);
  assert.equal(blocks.find((b) => b.kind === 'quote')?.text, '« Ta parole est une lampe à mes pieds »');
  assert.ok(blocks.some((b) => b.kind === 'list' && b.text === '• Paix du soir ’ amen'));
  assert.equal(blocks[blocks.length - 1].text, 'Dernier mot de bénédiction finale : Amen.');

  const totalWords = blocks.map((b) => b.text).join(' ').trim().split(/\s+/).length;
  assert.ok(totalWords > 5000, `Attendu > 5000 mots, reçu ${totalWords}`);
});

test('syncQueue protège les écritures locales récentes contre les instantanés serveur anciens', () => {
  const op1: PendingSyncOp = {
    key: 'prayers:pr-1',
    uid: 'user-1',
    colName: 'prayers',
    id: 'pr-1',
    action: 'save',
    isNew: true,
    queuedAt: '2026-12-05T09:00:00.000Z',
  };
  let queue = enqueuePendingSync([], op1);
  queue = enqueuePendingSync(queue, { ...op1, isNew: false, queuedAt: '2026-12-05T09:05:00.000Z' });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].isNew, true);

  const localItems = [
    { id: 'pr-1', title: 'Prière modifiée localement', updatedAt: '2026-12-05T09:05:00.000Z' },
    { id: 'pr-2', title: 'Prière plus récente localement', updatedAt: '2026-12-05T10:00:00.000Z' },
  ];
  const remoteItems = [
    { id: 'pr-1', title: 'Ancienne version serveur', updatedAt: '2026-12-05T08:00:00.000Z' },
    { id: 'pr-2', title: 'Version serveur obsolète', updatedAt: '2026-12-05T09:30:00.000Z' },
    { id: 'pr-3', title: 'Entrée supprimée localement', updatedAt: '2026-12-05T09:00:00.000Z' },
  ];

  queue = enqueuePendingSync(queue, {
    key: 'prayers:pr-3',
    uid: 'user-1',
    colName: 'prayers',
    id: 'pr-3',
    action: 'delete',
    queuedAt: '2026-12-05T10:05:00.000Z',
  });

  const merged = mergeRemoteWithPending(localItems, remoteItems, queue, 'prayers');
  assert.equal(merged.length, 2);
  assert.equal(merged.find((p) => p.id === 'pr-1')?.title, 'Prière modifiée localement');
  assert.equal(merged.find((p) => p.id === 'pr-2')?.title, 'Prière plus récente localement');

  const cleared = removePendingSync(queue, 'prayers:pr-1');
  assert.equal(cleared.length, 1);
  assert.equal(cleared[0].id, 'pr-3');
});

test('splitPrayerPersonalNotes et joinPrayerPersonalNotes séparent et préservent pensées et notes supplémentaires', () => {
  const combined = joinPrayerPersonalNotes('Paix intérieure profonde.', 'Relire ce texte dimanche.');
  const split = splitPrayerPersonalNotes(combined);
  assert.equal(split.thoughts, 'Paix intérieure profonde.');
  assert.equal(split.additionalNotes, 'Relire ce texte dimanche.');

  const legacy = splitPrayerPersonalNotes('Une pensée simple sans note supplémentaire.');
  assert.equal(legacy.thoughts, 'Une pensée simple sans note supplémentaire.');
  assert.equal(legacy.additionalNotes, '');
});

