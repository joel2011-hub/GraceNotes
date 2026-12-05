export interface BibleBook {
  name: string;
  testament: 'Ancien Testament' | 'Nouveau Testament';
  chapters: number;
}

export const BIBLE_BOOKS: BibleBook[] = [
  // Ancien Testament (39 livres)
  { name: 'Genèse', testament: 'Ancien Testament', chapters: 50 },
  { name: 'Exode', testament: 'Ancien Testament', chapters: 40 },
  { name: 'Lévitique', testament: 'Ancien Testament', chapters: 27 },
  { name: 'Nombres', testament: 'Ancien Testament', chapters: 36 },
  { name: 'Deutéronome', testament: 'Ancien Testament', chapters: 34 },
  { name: 'Josué', testament: 'Ancien Testament', chapters: 24 },
  { name: 'Juges', testament: 'Ancien Testament', chapters: 21 },
  { name: 'Ruth', testament: 'Ancien Testament', chapters: 4 },
  { name: '1 Samuel', testament: 'Ancien Testament', chapters: 31 },
  { name: '2 Samuel', testament: 'Ancien Testament', chapters: 24 },
  { name: '1 Rois', testament: 'Ancien Testament', chapters: 22 },
  { name: '2 Rois', testament: 'Ancien Testament', chapters: 25 },
  { name: '1 Chroniques', testament: 'Ancien Testament', chapters: 29 },
  { name: '2 Chroniques', testament: 'Ancien Testament', chapters: 36 },
  { name: 'Esdras', testament: 'Ancien Testament', chapters: 10 },
  { name: 'Néhémie', testament: 'Ancien Testament', chapters: 13 },
  { name: 'Esther', testament: 'Ancien Testament', chapters: 10 },
  { name: 'Job', testament: 'Ancien Testament', chapters: 42 },
  { name: 'Psaumes', testament: 'Ancien Testament', chapters: 150 },
  { name: 'Proverbes', testament: 'Ancien Testament', chapters: 31 },
  { name: 'Ecclésiaste', testament: 'Ancien Testament', chapters: 12 },
  { name: 'Cantique des Cantiques', testament: 'Ancien Testament', chapters: 8 },
  { name: 'Ésaïe', testament: 'Ancien Testament', chapters: 66 },
  { name: 'Jérémie', testament: 'Ancien Testament', chapters: 52 },
  { name: 'Lamentations', testament: 'Ancien Testament', chapters: 5 },
  { name: 'Ézéchiel', testament: 'Ancien Testament', chapters: 48 },
  { name: 'Daniel', testament: 'Ancien Testament', chapters: 12 },
  { name: 'Osée', testament: 'Ancien Testament', chapters: 14 },
  { name: 'Joël', testament: 'Ancien Testament', chapters: 3 },
  { name: 'Amos', testament: 'Ancien Testament', chapters: 9 },
  { name: 'Abdias', testament: 'Ancien Testament', chapters: 1 },
  { name: 'Jonas', testament: 'Ancien Testament', chapters: 4 },
  { name: 'Michée', testament: 'Ancien Testament', chapters: 7 },
  { name: 'Nahum', testament: 'Ancien Testament', chapters: 3 },
  { name: 'Habacuc', testament: 'Ancien Testament', chapters: 3 },
  { name: 'Sophonie', testament: 'Ancien Testament', chapters: 3 },
  { name: 'Aggée', testament: 'Ancien Testament', chapters: 2 },
  { name: 'Zacharie', testament: 'Ancien Testament', chapters: 14 },
  { name: 'Malachie', testament: 'Ancien Testament', chapters: 4 },
  // Nouveau Testament (27 livres)
  { name: 'Matthieu', testament: 'Nouveau Testament', chapters: 28 },
  { name: 'Marc', testament: 'Nouveau Testament', chapters: 16 },
  { name: 'Luc', testament: 'Nouveau Testament', chapters: 24 },
  { name: 'Jean', testament: 'Nouveau Testament', chapters: 21 },
  { name: 'Actes', testament: 'Nouveau Testament', chapters: 28 },
  { name: 'Romains', testament: 'Nouveau Testament', chapters: 16 },
  { name: '1 Corinthiens', testament: 'Nouveau Testament', chapters: 16 },
  { name: '2 Corinthiens', testament: 'Nouveau Testament', chapters: 13 },
  { name: 'Galates', testament: 'Nouveau Testament', chapters: 6 },
  { name: 'Éphésiens', testament: 'Nouveau Testament', chapters: 6 },
  { name: 'Philippiens', testament: 'Nouveau Testament', chapters: 4 },
  { name: 'Colossiens', testament: 'Nouveau Testament', chapters: 4 },
  { name: '1 Thessaloniciens', testament: 'Nouveau Testament', chapters: 5 },
  { name: '2 Thessaloniciens', testament: 'Nouveau Testament', chapters: 3 },
  { name: '1 Timothée', testament: 'Nouveau Testament', chapters: 6 },
  { name: '2 Timothée', testament: 'Nouveau Testament', chapters: 4 },
  { name: 'Tite', testament: 'Nouveau Testament', chapters: 3 },
  { name: 'Philémon', testament: 'Nouveau Testament', chapters: 1 },
  { name: 'Hébreux', testament: 'Nouveau Testament', chapters: 13 },
  { name: 'Jacques', testament: 'Nouveau Testament', chapters: 5 },
  { name: '1 Pierre', testament: 'Nouveau Testament', chapters: 5 },
  { name: '2 Pierre', testament: 'Nouveau Testament', chapters: 3 },
  { name: '1 Jean', testament: 'Nouveau Testament', chapters: 5 },
  { name: '2 Jean', testament: 'Nouveau Testament', chapters: 1 },
  { name: '3 Jean', testament: 'Nouveau Testament', chapters: 1 },
  { name: 'Jude', testament: 'Nouveau Testament', chapters: 1 },
  { name: 'Apocalypse', testament: 'Nouveau Testament', chapters: 22 },
];

export interface BibleTranslationInfo {
  code: string;
  name: string;
  licenseStatus: 'Domaine public' | 'Sous licence / Étude personnelle';
  attributionNotice: string;
}

export const BIBLE_TRANSLATIONS: BibleTranslationInfo[] = [
  {
    code: 'LSG',
    name: 'Louis Segond (1910)',
    licenseStatus: 'Domaine public',
    attributionNotice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
  },
  {
    code: 'DARBY',
    name: 'Bible Darby (français)',
    licenseStatus: 'Domaine public',
    attributionNotice: 'La Sainte Bible, traduction John Nelson Darby en français — Domaine public.',
  },
  {
    code: 'OST',
    name: 'Bible Ostervald',
    licenseStatus: 'Domaine public',
    attributionNotice: 'La Sainte Bible, version Jean-Frédéric Ostervald — Domaine public.',
  },
  {
    code: 'MAR',
    name: 'Bible Martin (1744)',
    licenseStatus: 'Domaine public',
    attributionNotice: 'La Sainte Bible, traduction David Martin (1744) — Domaine public.',
  },
  {
    code: 'BDS',
    name: 'Bible du Semeur',
    licenseStatus: 'Sous licence / Étude personnelle',
    attributionNotice: 'La Bible du Semeur® (BDS), Biblica, Inc. Pour l’étude biblique et la méditation personnelle.',
  },
  {
    code: 'S21',
    name: 'Segond 21',
    licenseStatus: 'Sous licence / Étude personnelle',
    attributionNotice: 'La Bible Segond 21 (S21), Société Biblique de Genève. Pour l’étude et la méditation personnelle.',
  },
  {
    code: 'NEG79',
    name: 'Nouvelle Édition de Genève (1979)',
    licenseStatus: 'Sous licence / Étude personnelle',
    attributionNotice: 'Nouvelle Édition de Genève (NEG 1979), Société Biblique de Genève. Pour la méditation personnelle.',
  },
  {
    code: 'TOB',
    name: 'Traduction Œcuménique de la Bible',
    licenseStatus: 'Sous licence / Étude personnelle',
    attributionNotice: 'Traduction Œcuménique de la Bible (TOB), Éditions du Cerf / Bibli’O. Pour l’étude personnelle.',
  },
];

export const DEFAULT_PRAYER_CATEGORIES: string[] = [
  'Remerciement',
  'Action de Grâce',
  'Famille',
  'Santé',
  'Protection',
  'Pardon',
  'Foi',
  'Paix',
  'Guidance',
  'Demandes personnelles',
  'Sujets de Prière',
  'Croissance Spirituelle',
  'Amis',
  'Autre',
];

export const VERSE_CATEGORIES: string[] = [
  'Réconfort et Paix',
  'Foi et Confiance',
  'Gratitude',
  'Sagesse et Guidance',
  'Force et Courage',
  'Amour et Grâce',
  'Prière et Dévotion',
  'Espérance et Renouveau',
];

export const REFLECTION_CATEGORIES: string[] = [
  'Croissance Spirituelle',
  'Leçons Apprises',
  'Objectifs Personnels',
  'Temps Calme',
  'Prières Exaucées',
  'Moments de Vie',
];

export interface DailyScripture {
  reference: string;
  book: string;
  chapter: number;
  verse: string;
  text: string;
  translation: string;
  notice: string;
  devotionalThought: string;
}

export const DAILY_VERSES: DailyScripture[] = [
  {
    reference: 'Psaumes 23:1-3',
    book: 'Psaumes',
    chapter: 23,
    verse: '1-3',
    text: "L'Éternel est mon berger: je ne manquerai de rien. Il me fait reposer dans de verts pâturages, Il me dirige près des eaux paisibles. Il restaure mon âme, Il me conduit dans les sentiers de la justice, à cause de son nom.",
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Aujourd’hui, déposez votre fatigue entre Ses mains et laissez Sa présence apaiser votre cœur.',
  },
  {
    reference: 'Philippiens 4:6-7',
    book: 'Philippiens',
    chapter: 4,
    verse: '6-7',
    text: "Ne vous inquiétez de rien; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces. Et la paix de Dieu, qui surpasse toute intelligence, gardera vos cœurs et vos pensées en Jésus Christ.",
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Chaque inquiétude peut devenir une prière sincère confiée avec reconnaissance.',
  },
  {
    reference: 'Matthieu 11:28',
    book: 'Matthieu',
    chapter: 11,
    verse: '28',
    text: 'Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.',
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Prenez quelques instants de silence pour recevoir le repos promis par le Christ.',
  },
  {
    reference: 'Lamentations 3:22-23',
    book: 'Lamentations',
    chapter: 3,
    verse: '22-23',
    text: "Les bontés de l'Éternel ne sont pas épuisées, Ses compassions ne sont pas à leur terme; Elles se renouvellent chaque matin. Oh! Que ta fidélité est grande!",
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Chaque nouveau matin est une invitation à contempler la fidélité silencieuse de Dieu.',
  },
  {
    reference: 'Proverbes 3:5-6',
    book: 'Proverbes',
    chapter: 3,
    verse: '5-6',
    text: "Confie-toi en l'Éternel de tout ton cœur, Et ne t'appuie pas sur ta sagesse; Reconnais-le dans toutes tes voies, Et il aplanira tes sentiers.",
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Lorsque le chemin semble incertain, la confiance reste la plus douce des prières.',
  },
  {
    reference: 'Psaumes 46:11',
    book: 'Psaumes',
    chapter: 46,
    verse: '11',
    text: 'Arrêtez, et sachez que je suis Dieu: Je domine sur les nations, je domine sur la terre.',
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'Ralentissez un instant le rythme de la journée pour écouter dans le calme.',
  },
  {
    reference: 'Ésaïe 40:31',
    book: 'Ésaïe',
    chapter: 40,
    verse: '31',
    text: "Mais ceux qui se confient en l'Éternel renouvellent leur force. Ils prennent le vol comme les aigles; Ils courent, et ne se lassent point, Ils marchent, et ne se fatiguent point.",
    translation: 'LSG',
    notice: 'La Sainte Bible, version Louis Segond (1910) — Domaine public.',
    devotionalThought: 'L’espérance en Dieu redonne un souffle nouveau même dans les saisons exigeantes.',
  },
];
