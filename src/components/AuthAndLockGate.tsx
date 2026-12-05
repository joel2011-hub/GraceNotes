import React, { useState } from 'react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { sha256Hex } from '../utils/journalLogic';
import { CrossIcon, SafeArtImage } from './ChristianOrnaments';

interface WelcomeGateProps {
  onGoogleSignIn: () => Promise<void>;
  onEnterLocalSanctuary: () => void;
  authError: string;
  signingIn: boolean;
}

export const WelcomeAuthGate: React.FC<WelcomeGateProps> = ({
  onGoogleSignIn,
  onEnterLocalSanctuary,
  authError,
  signingIn,
}) => {
  const [showRecoveryInfo, setShowRecoveryInfo] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#15110F] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-[#E5DCCF] dark:border-[#382E28] bg-white dark:bg-[#201A17]">
        <div className="relative min-h-[260px] lg:min-h-[560px]">
          <SafeArtImage
            src="/src/assets/images/holy_bible_light_1796460934463.jpg"
            alt="Sainte Bible ouverte avec un rameau d’olivier dans la douce lumière du matin"
            fallbackLabel="Sanctuaire GraceNotes"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex flex-col justify-end p-8 text-white">
            <p className="text-xs tracking-wide text-[#E7CFA0] font-medium">
              Journal de Prière Chrétien Personnel
            </p>
            <h1 className="font-display text-4xl font-semibold mt-1 text-balance">
              GraceNotes
            </h1>
            <p className="text-sm text-white/85 mt-2 max-w-sm leading-relaxed">
              Un sanctuaire paisible et privé pour vos prières personnelles, votre gratitude quotidienne, vos versets bibliques et vos réflexions.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 text-[#B68D40] dark:text-[#D4B26E] mb-4">
            <CrossIcon className="w-5 h-5" />
            <span className="text-xs font-semibold tracking-wide">Sanctuaire Privé</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C221E] dark:text-[#F4EFE6] text-balance">
            Bienvenue dans votre lieu de recueillement avec Dieu
          </h2>
          <p className="mt-3 text-sm text-[#6E5E53] dark:text-[#B9ADA2] leading-relaxed">
            Chaque prière, réflexion et carnet dans GraceNotes reste privé par défaut. Connectez-vous pour synchroniser vos écrits entre vos appareils, ou commencez en toute confidentialité sur cet appareil.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-xl border border-[#DFB3B6] bg-[#FDF4F4] dark:bg-[#2B1B1D] dark:border-[#6B3338] text-xs text-[#8E2A34] dark:text-[#F4A7AD]"
            >
              {authError}
            </div>
          )}

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {signingIn ? 'Connexion en cours...' : 'Se connecter avec Google (Synchronisation Cloud)'}
            </button>

            <button
              type="button"
              onClick={onEnterLocalSanctuary}
              className="w-full px-5 py-3 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] text-sm font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] transition-colors"
            >
              Continuer dans le Sanctuaire Local Privé
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EFE7DA] dark:border-[#322923]">
            <button
              type="button"
              onClick={() => setShowRecoveryInfo((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-[#6E5E53] dark:text-[#B9ADA2] hover:text-[#6D2932] dark:hover:text-[#D4B26E]"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Aide à la récupération du compte et du mot de passe
            </button>
            {showRecoveryInfo && (
              <p className="mt-2 text-xs text-[#6E5E53] dark:text-[#B9ADA2] leading-relaxed">
                Les comptes synchronisés utilisent la sécurité de Google ; vous pouvez récupérer votre mot de passe à tout moment via la récupération de compte Google. Si vous activez un code de verrouillage dans les Paramètres, exportez une sauvegarde JSON avant de le réinitialiser.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PasscodeLockScreenProps {
  expectedHash: string;
  onUnlock: () => void;
  onForgotPasscodeReset: () => void;
}

export const PasscodeLockScreen: React.FC<PasscodeLockScreenProps> = ({
  expectedHash,
  onUnlock,
  onForgotPasscodeReset,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pin.trim()) {
      setError('Veuillez saisir votre code de confidentialité.');
      return;
    }
    const hashed = await sha256Hex(pin.trim());
    if (hashed === expectedHash) {
      setPin('');
      onUnlock();
    } else {
      setError('Code incorrect. Veuillez réessayer.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#15110F] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="max-w-sm w-full rounded-2xl bg-white dark:bg-[#201A17] border border-[#E5DCCF] dark:border-[#3A302A] p-7 text-center"
      >
        <div className="w-11 h-11 rounded-full bg-[#F5EFE5] dark:bg-[#2C231D] flex items-center justify-center mx-auto text-[#6D2932] dark:text-[#D4B26E]">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="font-display text-2xl font-semibold mt-4 text-[#2C221E] dark:text-[#F4EFE6]">
          GraceNotes verrouillé
        </h2>
        <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2] mt-1.5">
          Saisissez votre code personnel pour ouvrir votre journal de prière privé.
        </p>

        <input
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Saisir le code"
          aria-label="Code de confidentialité"
          className="mt-5 w-full px-4 py-2.5 rounded-xl border border-[#DFD4C4] dark:border-[#3C312B] bg-[#FAF7F2] dark:bg-[#15110F] text-center text-sm"
        />

        {error && (
          <p role="alert" className="mt-2 text-xs text-[#8E2A34] dark:text-[#F4A7AD]">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="mt-4 w-full py-2.5 rounded-xl bg-[#6D2932] hover:bg-[#582028] text-white text-sm font-medium"
        >
          Déverrouiller le journal
        </button>

        <button
          type="button"
          onClick={onForgotPasscodeReset}
          className="mt-4 text-xs text-[#6E5E53] dark:text-[#B9ADA2] underline underline-offset-2"
        >
          Supprimer le verrouillage par code pour cette session
        </button>
      </form>
    </div>
  );
};
