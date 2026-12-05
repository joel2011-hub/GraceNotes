import React from 'react';
import {
  BookOpen,
  Download,
  FolderHeart,
  Heart,
  HelpCircle,
  Palette,
  Pencil,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
  onReplayOnboarding: () => void;
}

const GUIDE_TOPICS = [
  {
    icon: Heart,
    title: 'Comment écrire une prière',
    text: 'Ouvrez « Mon journal de prière » dans le menu, cliquez sur « Écrire une nouvelle prière », donnez-lui un titre et écrivez librement sans limite de longueur. Chaque prière est enregistrée automatiquement et reste strictement privée.',
  },
  {
    icon: FolderHeart,
    title: 'Comment créer un carnet',
    text: 'Rendez-vous dans « Mes carnets » puis cliquez sur « Créer un carnet ». Choisissez un nom, une couleur de reliure et une couverture chrétienne pour rassembler vos notes et réflexions.',
  },
  {
    icon: BookOpen,
    title: 'Comment enregistrer un verset biblique',
    text: 'Dans « Versets bibliques », cliquez sur « Ajouter un verset », sélectionnez le livre, le chapitre et la traduction souhaitée, puis notez votre méditation personnelle. Touchez l’étoile pour l’ajouter à « Mes versets favoris ».',
  },
  {
    icon: Pencil,
    title: 'Comment modifier une note ou une prière',
    text: 'Cliquez sur n’importe quel écrit pour lire son texte complet, puis cliquez sur « Continuer à écrire » ou « Modifier » pour reprendre votre écriture en plein écran ou sur la page.',
  },
  {
    icon: Palette,
    title: 'Comment changer de modèle de page',
    text: 'Dans l’éditeur d’une prière, d’une note ou d’une réflexion, cliquez sur « Thème de page ». Vous pouvez prévisualiser les 8 modèles chrétiens ou choisir une page blanche épurée.',
  },
  {
    icon: Search,
    title: 'Comment retrouver d’anciens écrits',
    text: 'Utilisez la barre de recherche en haut de l’écran pour chercher par mot-clé (même sans accent), ou ouvrez « Calendrier » pour parcourir vos prières et notes par date.',
  },
  {
    icon: Download,
    title: 'Comment exporter ou sauvegarder vos écrits',
    text: 'En bas de chaque prière, note ou réflexion, utilisez les boutons d’export PDF, DOCX, TXT ou Imprimer : le texte complet est toujours préservé. Dans « Paramètres du compte », vous pouvez aussi télécharger une sauvegarde complète en JSON.',
  },
];

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  open,
  onClose,
  onReplayOnboarding,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aide et guide d’utilisation de GraceNotes"
      className="no-print fixed inset-0 z-50 bg-[#1B1512]/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-2xl w-full max-h-[85vh] flex flex-col rounded-3xl bg-[#FFFDF9] dark:bg-[#1E1916] border border-[#E5DCCF] dark:border-[#3A302A] shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#EFE7DA] dark:border-[#322923] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#6D2932] dark:text-[#D4B26E]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                Aide &amp; Guide d’utilisation
              </h2>
              <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                Tout ce qu’il faut savoir pour profiter sereinement de GraceNotes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’aide"
            className="p-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {GUIDE_TOPICS.map((topic) => {
            const Icon = topic.icon;
            return (
              <div
                key={topic.title}
                className="flex items-start gap-3.5 pb-5 border-b border-[#EFE7DA] dark:border-[#2E2520] last:border-b-0 last:pb-0"
              >
                <div className="w-9 h-9 rounded-xl bg-[#F5EFE5] dark:bg-[#2A211C] flex items-center justify-center shrink-0 text-[#6D2932] dark:text-[#D4B26E]">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
                    {topic.title}
                  </h3>
                  <p className="text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1 leading-relaxed">
                    {topic.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-[#EFE7DA] dark:border-[#322923] bg-[#FAF7F2] dark:bg-[#181310] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayOnboarding();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D2932] dark:text-[#D4B26E] hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Revoir le guide de bienvenue
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium hover:bg-[#582028]"
          >
            J’ai compris
          </button>
        </div>
      </div>
    </div>
  );
};
