import { TemplateId } from '../types/journal';

export interface ChristianTemplate {
  id: TemplateId;
  name: string;
  subtitle: string;
  description: string;
  imageUrl?: string;
  motif: 'cross' | 'jesus' | 'bible' | 'dove' | 'sky' | 'olive' | 'diary' | 'grace';
  lightSurface: string;
  darkSurface: string;
  accentHex: string;
  borderClass: string;
  paperHeaderTint: string;
}

export const CHRISTIAN_TEMPLATES: ChristianTemplate[] = [
  {
    id: 'elegant-cross',
    name: 'La Croix Dorée',
    subtitle: 'Fond crème & croix dorée discrète',
    description: 'Fond crème lumineux orné d’une croix dorée discrète pour écrire vos prières dans le recueillement.',
    imageUrl: '/src/assets/images/golden_cross_parchment_1796460937388.jpg',
    motif: 'cross',
    lightSurface: 'bg-[#FFFDF9]',
    darkSurface: 'dark:bg-[#1E1916]',
    accentHex: '#B68D40',
    borderClass: 'border-[#DFC99B] dark:border-[#534329]',
    paperHeaderTint: 'from-[#F7EFE0]/90 via-[#FFFDF9]/82 to-[#FFFDF9]',
  },
  {
    id: 'heavenly',
    name: 'Lumière Céleste',
    subtitle: 'Soleil doux & nuages apaisants',
    description: 'Rayons de lumière douce, nuages paisibles et atmosphère sereine pour vos moments de méditation.',
    imageUrl: '/src/assets/images/heavenly_dove_sky_1796460936234.jpg',
    motif: 'dove',
    lightSurface: 'bg-[#FBF9FD]',
    darkSurface: 'dark:bg-[#191820]',
    accentHex: '#7C6F8C',
    borderClass: 'border-[#DCD5E6] dark:border-[#3E394B]',
    paperHeaderTint: 'from-[#EFEBF5]/90 via-[#FBF9FD]/82 to-[#FBF9FD]',
  },
  {
    id: 'holy-bible',
    name: 'Le Livre Saint',
    subtitle: 'Bible ouverte & tons chaleureux',
    description: 'Illustration d’une Bible ouverte baignée de lumière dorée avec des couleurs chaudes et apaisantes.',
    imageUrl: '/src/assets/images/holy_bible_light_1796460934463.jpg',
    motif: 'bible',
    lightSurface: 'bg-[#FBF8F1]',
    darkSurface: 'dark:bg-[#1D1815]',
    accentHex: '#6D2932',
    borderClass: 'border-[#DECAB8] dark:border-[#523A3B]',
    paperHeaderTint: 'from-[#F4E9DC]/90 via-[#FBF8F1]/82 to-[#FBF8F1]',
  },
  {
    id: 'scripture',
    name: 'Grâce et Paix',
    subtitle: 'Beige doux, ivoire & or champagne',
    description: 'Mise en page minimaliste et raffinée aux tons beige doux, ivoire et or champagne.',
    motif: 'grace',
    lightSurface: 'bg-[#FCFBF8]',
    darkSurface: 'dark:bg-[#1A1816]',
    accentHex: '#B68D40',
    borderClass: 'border-[#E2D8C5] dark:border-[#443C31]',
    paperHeaderTint: 'from-[#F5EFE3]/95 via-[#FCFBF8]/90 to-[#FCFBF8]',
  },
  {
    id: 'olive-branch',
    name: 'L’Olivier',
    subtitle: 'Rameaux d’olivier & tons naturels',
    description: 'Rameaux d’olivier délicats, verts sauge apaisants et bordures naturelles sur papier coton.',
    imageUrl: '/src/assets/images/olive_branch_cream_1796460935392.jpg',
    motif: 'olive',
    lightSurface: 'bg-[#F8FAF7]',
    darkSurface: 'dark:bg-[#171C18]',
    accentHex: '#5F7464',
    borderClass: 'border-[#CED9CE] dark:border-[#344236]',
    paperHeaderTint: 'from-[#EAF0E8]/90 via-[#F8FAF7]/82 to-[#F8FAF7]',
  },
  {
    id: 'stained-glass',
    name: 'Le Ciel',
    subtitle: 'Ciel paisible, bleu doux & ivoire',
    description: 'Ciel calme aux nuances de bleu ciel léger et d’ivoire pour respirer et écrire librement.',
    motif: 'sky',
    lightSurface: 'bg-[#F8FAFC]',
    darkSurface: 'dark:bg-[#16191D]',
    accentHex: '#667E94',
    borderClass: 'border-[#D4DFEA] dark:border-[#303B47]',
    paperHeaderTint: 'from-[#E8F0F7]/95 via-[#F6F9FC]/85 to-[#F8FAFC]',
  },
  {
    id: 'christian-diary',
    name: 'Le Journal Classique',
    subtitle: 'Typographie traditionnelle de journal',
    description: 'L’élégance d’un journal intime traditionnel sur papier lin ivoire avec typographie littéraire.',
    motif: 'diary',
    lightSurface: 'bg-[#FAF5EB]',
    darkSurface: 'dark:bg-[#1B1612]',
    accentHex: '#5A3E2B',
    borderClass: 'border-[#DFD2BC] dark:border-[#46392E]',
    paperHeaderTint: 'from-[#F2E8D6]/90 via-[#FAF5EB]/85 to-[#FAF5EB]',
  },
  {
    id: 'jesus-christ',
    name: 'Jésus-Christ',
    subtitle: 'Illustration respectueuse & paix',
    description: 'Illustration artistique respectueuse de Jésus-Christ sur un fond doux et paisible.',
    imageUrl: '/src/assets/images/jesus_christ_art_1796460935036.jpg',
    motif: 'jesus',
    lightSurface: 'bg-[#FCF9F3]',
    darkSurface: 'dark:bg-[#1C1814]',
    accentHex: '#8C6B3F',
    borderClass: 'border-[#D9C7A8] dark:border-[#4D3F2E]',
    paperHeaderTint: 'from-[#EFE6D5]/90 via-[#FCF9F3]/82 to-[#FCF9F3]',
  },
];

export const NOTEBOOK_COLORS = [
  { id: 'champagne', name: 'Or Champagne', hex: '#B68D40' },
  { id: 'burgundy', name: 'Bordeaux Sacré', hex: '#6D2932' },
  { id: 'sage', name: 'Vert Olive Doux', hex: '#5F7464' },
  { id: 'lavender', name: 'Lavande Douce', hex: '#7C6F8C' },
  { id: 'umber', name: 'Brun Chaud', hex: '#5A3E2B' },
  { id: 'ivory', name: 'Crème Ivoire', hex: '#CBB99B' },
];

export const NOTEBOOK_COVERS = [
  { id: 'golden-cross', label: 'Croix Dorée Gravée', imageUrl: '/src/assets/images/golden_cross_parchment_1796460937388.jpg' },
  { id: 'holy-bible', label: 'Sainte Bible Ouverte', imageUrl: '/src/assets/images/holy_bible_light_1796460934463.jpg' },
  { id: 'olive-branch', label: 'Rameau d’Olivier Aquarelle', imageUrl: '/src/assets/images/olive_branch_cream_1796460935392.jpg' },
  { id: 'heavenly-dove', label: 'Aube Céleste & Colombe', imageUrl: '/src/assets/images/heavenly_dove_sky_1796460936234.jpg' },
  { id: 'stained-glass', label: 'Vitrail du Sanctuaire', imageUrl: '/src/assets/images/stained_glass_sanctuary_1796460935382.jpg' },
  { id: 'good-shepherd', label: 'Portrait du Bon Berger', imageUrl: '/src/assets/images/jesus_christ_art_1796460935036.jpg' },
];

export function getTemplateById(id?: string): ChristianTemplate {
  return CHRISTIAN_TEMPLATES.find((t) => t.id === id) || CHRISTIAN_TEMPLATES[0];
}
