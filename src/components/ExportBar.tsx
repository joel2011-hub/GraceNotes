import React from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { exportToDocx, exportToPdf, exportToTxt, printJournalEntry } from '../utils/exporters';

interface ExportBarProps {
  title: string;
  subtitle: string;
  htmlContent: string;
}

export const ExportBar: React.FC<ExportBarProps> = ({ title, subtitle, htmlContent }) => {
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => exportToPdf(title, subtitle, htmlContent)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DCCF] dark:border-[#3A302A] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        Exporter PDF
      </button>
      <button
        type="button"
        onClick={() => exportToDocx(title, subtitle, htmlContent)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DCCF] dark:border-[#3A302A] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap shrink-0"
      >
        <FileText className="w-3.5 h-3.5" />
        Exporter DOCX
      </button>
      <button
        type="button"
        onClick={() => exportToTxt(title, subtitle, htmlContent)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DCCF] dark:border-[#3A302A] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap shrink-0"
      >
        Exporter TXT
      </button>
      <button
        type="button"
        onClick={printJournalEntry}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DCCF] dark:border-[#3A302A] text-xs font-medium text-[#4A3525] dark:text-[#E8DEC8] hover:bg-[#F5EFE5] dark:hover:bg-[#2A211C] whitespace-nowrap shrink-0"
      >
        <Printer className="w-3.5 h-3.5" />
        Imprimer
      </button>
    </div>
  );
};
