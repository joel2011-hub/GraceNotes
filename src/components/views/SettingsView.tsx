import React, { useState } from 'react';
import {
  Download,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  EditorFont,
  GraceNotesBackup,
  GraceNotesDataState,
  SettingsTab,
  UserPreferences,
  UserProfile,
} from '../../types/journal';
import { exportBackupJson } from '../../utils/exporters';
import { sha256Hex, validateBackupPayload } from '../../utils/journalLogic';
import { ConfirmModal } from '../ConfirmModal';

interface SettingsViewProps {
  data: GraceNotesDataState;
  authMode: 'cloud' | 'local';
  activeTab: SettingsTab;
  preferences: UserPreferences;
  onTabChange: (tab: SettingsTab) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onReplayOnboarding: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onRestoreBackup: (backupData: GraceNotesDataState) => void;
  onLockApp: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAccountAndData: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  authMode,
  activeTab,
  preferences,
  onTabChange,
  onUpdatePreferences,
  onReplayOnboarding,
  onUpdateProfile,
  onRestoreBackup,
  onLockApp,
  onGoogleSignIn,
  onSignOut,
  onDeleteAccountAndData,
}) => {
  const { profile } = data;
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    onUpdateProfile({
      ...profile,
      displayName: displayName.trim(),
      updatedAt: new Date().toISOString(),
    });
    setStatusMessage('Nom du profil mis à jour.');
  };

  const handleSetPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (passcodeInput.trim().length < 4) {
      setErrorMessage('Veuillez saisir un code d’au moins 4 caractères.');
      return;
    }
    const hashed = await sha256Hex(passcodeInput.trim());
    onUpdateProfile({
      ...profile,
      passcodeHash: hashed,
      updatedAt: new Date().toISOString(),
    });
    setPasscodeInput('');
    setStatusMessage('Code de confidentialité optionnel activé.');
  };

  const handleClearPasscode = () => {
    onUpdateProfile({
      ...profile,
      passcodeHash: '',
      updatedAt: new Date().toISOString(),
    });
    setStatusMessage('Code de confidentialité supprimé.');
  };

  const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Les arrière-plans doivent être des images JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > 400 * 1024) {
      setErrorMessage('Veuillez choisir une image de fond inférieure à 400 Ko.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const next = [reader.result, ...profile.customBackgrounds].slice(0, 8);
        onUpdateProfile({
          ...profile,
          customBackgrounds: next,
          updatedAt: new Date().toISOString(),
        });
        setStatusMessage('Arrière-plan personnalisé ajouté à votre bibliothèque de modèles.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadBackup = () => {
    const backup: GraceNotesBackup = {
      app: 'GraceNotes',
      version: 1,
      exportedAt: new Date().toISOString(),
      data,
    };
    exportBackupJson(backup);
    setStatusMessage('Sauvegarde JSON complète téléchargée.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        throw new Error('Fichier de sauvegarde GraceNotes invalide.');
      }
      onRestoreBackup(parsed.data);
      setStatusMessage('Sauvegarde restaurée avec succès.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Impossible de restaurer le fichier de sauvegarde.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const tabClass = (tab: SettingsTab) =>
    `px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
      activeTab === tab
        ? 'bg-[#6D2932] text-white dark:bg-[#C9A45C] dark:text-[#1A1412]'
        : 'text-[#5A4A40] dark:text-[#CFC3B7] hover:bg-[#F3ECE1] dark:hover:bg-[#251E1A]'
    }`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="pb-5 border-b border-[#EAE0D2] dark:border-[#2E2520]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
          Paramètres
        </h1>
        <p className="text-sm sm:text-base text-[#5A4A40] dark:text-[#C5B9AD] mt-1.5">
          Ajustez l’apparence de votre journal, personnalisez votre espace d’écriture et gérez votre compte en toute confidentialité.
        </p>

        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Sections des paramètres">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'appearance'}
            onClick={() => onTabChange('appearance')}
            className={tabClass('appearance')}
          >
            Apparence
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'customization'}
            onClick={() => onTabChange('customization')}
            className={tabClass('customization')}
          >
            Personnalisation
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            onClick={() => onTabChange('account')}
            className={tabClass('account')}
          >
            Paramètres du compte
          </button>
        </div>
      </header>

      {statusMessage && (
        <div className="p-3.5 rounded-xl border border-[#CED9CE] bg-[#F3F7F3] dark:bg-[#1B241D] dark:border-[#364739] text-xs text-[#435947] dark:text-[#A9C4AE]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="p-3.5 rounded-xl border border-[#DFB3B6] bg-[#FDF4F4] dark:bg-[#2B1B1D] dark:border-[#6B3338] text-xs text-[#8E2A34] dark:text-[#F4A7AD]">
          {errorMessage}
        </div>
      )}

      {/* ONGLET 1 : APPARENCE */}
      {activeTab === 'appearance' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">Mode clair et mode sombre</h2>
                <p className="text-xs sm:text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                  Passez des pages ivoire lumineuses du matin au mode sombre apaisant du soir.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    darkMode: !profile.darkMode,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                {profile.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {profile.darkMode ? 'Passer au mode clair' : 'Passer au mode sombre'}
              </button>
            </div>

            <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#2E2520] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pref-font" className="flex items-center gap-1.5 text-xs font-semibold mb-1.5">
                  <Type className="w-3.5 h-3.5 text-[#8C6B3F]" />
                  Police d’écriture par défaut
                </label>
                <select
                  id="pref-font"
                  value={preferences.preferredFont}
                  onChange={(e) => onUpdatePreferences({ preferredFont: e.target.value as EditorFont })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
                >
                  <option value="reading">Écriture Livre (Lora)</option>
                  <option value="display">Journal Classique (Cormorant)</option>
                  <option value="sans">Épurée Moderne</option>
                </select>
              </div>

              <div>
                <label htmlFor="pref-size" className="flex items-center gap-1.5 text-xs font-semibold mb-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#8C6B3F]" />
                  Taille de texte confortable
                </label>
                <select
                  id="pref-size"
                  value={preferences.preferredFontSize}
                  onChange={(e) =>
                    onUpdatePreferences({ preferredFontSize: e.target.value as '15px' | '17px' | '19px' })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
                >
                  <option value="15px">Compact</option>
                  <option value="17px">Confortable</option>
                  <option value="19px">Grand</option>
                </select>
              </div>
            </div>

            <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#2E2520] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Illustrations décoratives sur les pages</p>
                <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                  Choisissez si les bannières illustrées s’affichent au-dessus de vos pages d’écriture ou si vous préférez un papier épuré.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ showTemplateBanner: !preferences.showTemplateBanner })}
                className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                {preferences.showTemplateBanner ? 'Affichées (passer en épuré)' : 'Papier épuré (afficher)'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ONGLET 2 : PERSONNALISATION */}
      {activeTab === 'customization' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold">Arrière-plans de page personnalisés</h2>
                <p className="text-xs sm:text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-1">
                  Importez vos propres photographies ou illustrations paisibles pour habiller vos notes personnelles.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium cursor-pointer hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]">
                <ImagePlus className="w-3.5 h-3.5" />
                Importer un arrière-plan
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleBackgroundUpload}
                  className="hidden"
                />
              </label>
            </div>

            {profile.customBackgrounds.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {profile.customBackgrounds.map((bg, i) => (
                  <div key={i} className="relative w-24 h-16 rounded-xl overflow-hidden border border-[#DFD4C4] dark:border-[#3C312B]">
                    <img src={bg} alt={`Arrière-plan personnalisé ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Supprimer l’arrière-plan ${i + 1}`}
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          customBackgrounds: profile.customBackgrounds.filter((_, idx) => idx !== i),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="absolute top-1 right-1 p-1 rounded bg-black/60 text-white text-[10px]"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-5 border-t border-[#EFE7DA] dark:border-[#2E2520] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-gratitude-time" className="block text-xs font-medium mb-1">
                  Heure du rappel quotidien de gratitude
                </label>
                <input
                  id="settings-gratitude-time"
                  type="time"
                  value={profile.dailyGratitudeReminder}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      dailyGratitudeReminder: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="settings-new-cat" className="block text-xs font-medium mb-1">
                  Catégories de prière personnalisées
                </label>
                <div className="flex gap-2">
                  <input
                    id="settings-new-cat"
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Ajouter une catégorie..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const c = newCategory.trim();
                      if (!c || profile.customCategories.includes(c)) return;
                      onUpdateProfile({
                        ...profile,
                        customCategories: [...profile.customCategories, c],
                        updatedAt: new Date().toISOString(),
                      });
                      setNewCategory('');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                  >
                    Ajouter
                  </button>
                </div>
                {profile.customCategories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
                    {profile.customCategories.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1">
                        {c}
                        <button
                          type="button"
                          aria-label={`Supprimer la catégorie ${c}`}
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              customCategories: profile.customCategories.filter((x) => x !== c),
                              updatedAt: new Date().toISOString(),
                            })
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFE7DA] dark:border-[#2E2520]">
              <button
                type="button"
                onClick={onReplayOnboarding}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D2932] dark:text-[#D4B26E] hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Revoir le guide de bienvenue GraceNotes
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ONGLET 3 : PARAMÈTRES DU COMPTE */}
      {activeTab === 'account' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold">Compte privé et synchronisation</h2>
                <p className="text-xs sm:text-sm text-[#6E5E53] dark:text-[#B9ADA2] mt-0.5">
                  {authMode === 'cloud'
                    ? `Connecté(e) en toute confidentialité en tant que ${profile.email || profile.displayName}`
                    : 'Sanctuaire privé local sur cet appareil. Connectez-vous avec Google pour synchroniser entre vos appareils.'}
                </p>
              </div>
              {authMode === 'cloud' ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Se déconnecter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Se connecter avec Google
                </button>
              )}
            </div>

            <form onSubmit={handleSaveName} className="flex flex-wrap items-end gap-3 pt-2">
              <div className="flex-1 min-w-[220px]">
                <label htmlFor="settings-display-name" className="block text-xs font-medium mb-1">
                  Nom d’accueil
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                Enregistrer le nom
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#6D2932] dark:text-[#D4B26E]" />
              <h2 className="font-display text-2xl font-semibold">Verrouillage par code confidentiel</h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6E5E53] dark:text-[#B9ADA2]">
              Ajoutez un code personnel optionnel pour protéger l’intimité de votre journal lorsque vous vous absentez.
            </p>

            <form onSubmit={handleSetPasscode} className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={
                  profile.passcodeHash ? 'Modifier le code...' : 'Définir un code (4+ caractères)...'
                }
                aria-label="Définir un code de verrouillage"
                className="px-3.5 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#6D2932] text-white text-xs font-medium"
              >
                {profile.passcodeHash ? 'Mettre à jour le code' : 'Activer le code'}
              </button>
              {profile.passcodeHash && (
                <>
                  <button
                    type="button"
                    onClick={onLockApp}
                    className="px-4 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium"
                  >
                    Verrouiller maintenant
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPasscode}
                    className="px-3 py-2 rounded-xl text-xs text-[#8E2A34] dark:text-[#F4A7AD]"
                  >
                    Supprimer le code
                  </button>
                </>
              )}
            </form>

            <div className="pt-2 flex items-start gap-2 text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Récupération du compte : les comptes Google utilisent votre mot de passe Google et la validation en deux étapes pour la récupération sécurisée.
              </span>
            </div>
          </section>

          <section className="rounded-3xl border border-[#E5DCCF] dark:border-[#352C26] bg-[#FFFDF9] dark:bg-[#1E1916] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Sauvegarde, restauration et suppression du compte</h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]"
              >
                <Download className="w-4 h-4" />
                Télécharger la sauvegarde JSON complète
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium cursor-pointer hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C]">
                <Upload className="w-4 h-4" />
                Restaurer depuis une sauvegarde JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5C6C8] dark:border-[#5D3437] text-xs font-medium text-[#8E2A34] dark:text-[#F4A7AD]"
              >
                <Trash2 className="w-4 h-4" />
                Supprimer le compte et toutes les données
              </button>
            </div>
          </section>
        </div>
      )}

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Supprimer le compte et toutes les données ?"
        message="Cette action effacera définitivement toutes vos prières, carnets, notes, versets bibliques, entrées de gratitude et réflexions. Veuillez télécharger une sauvegarde JSON au préalable si vous souhaitez conserver une copie."
        confirmLabel="Supprimer définitivement"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          setConfirmDeleteOpen(false);
          await onDeleteAccountAndData();
        }}
      />
    </div>
  );
};
