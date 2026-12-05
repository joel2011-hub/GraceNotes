import React from 'react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Supprimer',
  destructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#201A17] border border-[#E5DCCF] dark:border-[#3A302A] p-6">
        <h3
          id="confirm-modal-title"
          className="font-display text-2xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#6E5E53] dark:text-[#B9ADA2] leading-relaxed">
          {message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] text-sm font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2B221D]"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors ${
              destructive
                ? 'bg-[#8E2A34] hover:bg-[#752129]'
                : 'bg-[#6D2932] hover:bg-[#582028]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
