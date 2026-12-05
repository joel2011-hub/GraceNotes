import React, { useState } from 'react';
import { FileText, Paperclip, Trash2, X } from 'lucide-react';
import { AttachmentItem, EntryType } from '../types/journal';
import { readAttachmentFile } from '../utils/exporters';

interface AttachmentPanelProps {
  entryType: EntryType;
  entryId: string;
  userId: string;
  attachments: AttachmentItem[];
  onAddAttachment: (item: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
}

export const AttachmentPanel: React.FC<AttachmentPanelProps> = ({
  entryType,
  entryId,
  userId,
  attachments,
  onAddAttachment,
  onRemoveAttachment,
}) => {
  const [error, setError] = useState('');
  const [previewItem, setPreviewItem] = useState<AttachmentItem | null>(null);

  const entryAttachments = attachments.filter(
    (a) => a.entryType === entryType && a.entryId === entryId
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const item = await readAttachmentFile(file, userId, entryType, entryId);
      onAddAttachment(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de joindre le fichier.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="no-print pt-4 border-t border-[#E5DCCF] dark:border-[#382E28]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
            Photos et pièces jointes
          </h4>
          <p className="text-xs text-[#6E5E53] dark:text-[#B9ADA2]">
            Ajoutez des images JPG, PNG, WEBP ou des documents PDF d’étude biblique à votre page.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D4C3AA] dark:border-[#4A3C32] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] cursor-pointer transition-colors whitespace-nowrap shrink-0">
          <Paperclip className="w-3.5 h-3.5" />
          Joindre un fichier
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#9E2A2B] dark:text-[#F28B82]">
          {error}
        </p>
      )}

      {entryAttachments.length > 0 && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {entryAttachments.map((att) => (
            <div
              key={att.id}
              className="group relative rounded-xl border border-[#E5DCCF] dark:border-[#382E28] bg-[#FAF6EF] dark:bg-[#221B17] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setPreviewItem(att)}
                className="w-full text-left block"
                aria-label={`Aperçu de ${att.fileName}`}
              >
                {att.mimeType === 'application/pdf' ? (
                  <div className="h-28 flex flex-col items-center justify-center gap-1.5 px-3 text-[#6D2932] dark:text-[#D4B26E]">
                    <FileText className="w-7 h-7" />
                    <span className="text-xs font-medium truncate max-w-full">
                      {att.fileName}
                    </span>
                    <span className="text-[11px] text-[#6E5E53] dark:text-[#B9ADA2]">
                      PDF · {Math.round(att.sizeBytes / 1024)} Ko
                    </span>
                  </div>
                ) : (
                  <div className="h-28 w-full overflow-hidden">
                    <img
                      src={att.dataUrl}
                      alt={att.fileName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                    />
                  </div>
                )}
              </button>
              <div className="flex items-center justify-between px-3 py-2 border-t border-[#E5DCCF] dark:border-[#382E28]">
                <span className="text-xs truncate text-[#4A3525] dark:text-[#E8DEC8]">
                  {att.fileName}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Supprimer ${att.fileName}`}
                  className="p-1 rounded text-[#8C6B3F] hover:text-[#9E2A2B] dark:hover:text-[#F28B82]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu de ${previewItem.fileName}`}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="max-w-3xl w-full max-h-[88vh] bg-white dark:bg-[#1E1815] rounded-2xl border border-[#DFD4C4] dark:border-[#3D312B] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5DCCF] dark:border-[#382E28]">
              <h5 className="text-sm font-semibold truncate">{previewItem.fileName}</h5>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Fermer l’aperçu de la pièce jointe"
                className="p-1.5 rounded-lg hover:bg-[#F3ECE1] dark:hover:bg-[#2C231D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-[#FAF7F2] dark:bg-[#15110F]">
              {previewItem.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewItem.dataUrl}
                  title={previewItem.fileName}
                  className="w-full h-[68vh] rounded-lg border border-[#E5DCCF] dark:border-[#382E28]"
                />
              ) : (
                <img
                  src={previewItem.dataUrl}
                  alt={previewItem.fileName}
                  referrerPolicy="no-referrer"
                  className="max-h-[70vh] w-auto rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
