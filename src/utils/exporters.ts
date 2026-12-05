import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import { AttachmentItem, EntryType, GraceNotesBackup } from '../types/journal';
import { generateId } from './journalLogic';

export interface StructuredExportBlock {
  kind: 'h1' | 'h2' | 'h3' | 'quote' | 'list' | 'hr' | 'p';
  text: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;/gi, '’')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&ldquo;/gi, '« ')
    .replace(/&rdquo;/gi, ' »')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : _;
    });
}

/**
 * Convertit le HTML complet d'une prière ou note en blocs structurés
 * sans aucune troncature, quel que soit le nombre de mots.
 */
export function htmlToStructuredBlocks(htmlContent: string): StructuredExportBlock[] {
  if (!htmlContent) return [];

  const normalized = htmlContent
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<hr\s*\/?>/gi, '\n[[GRACENOTES_HR]]\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<(h1|h2|h3|blockquote|li|p|div)[^>]*>/gi, (_, tag) => `\n[[TAG:${tag.toLowerCase()}]]`)
    .replace(/<\/(h1|h2|h3|blockquote|li|p|div|ul|ol)>/gi, '\n');

  const lines = normalized.split('\n');
  const blocks: StructuredExportBlock[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed === '[[GRACENOTES_HR]]') {
      blocks.push({ kind: 'hr', text: '────────────────────────────────────────' });
      continue;
    }

    let kind: StructuredExportBlock['kind'] = 'p';
    let body = trimmed;

    const tagMatch = trimmed.match(/^\[\[TAG:(h1|h2|h3|blockquote|li|p|div)\]\](.*)$/i);
    if (tagMatch) {
      const t = tagMatch[1].toLowerCase();
      body = tagMatch[2];
      if (t === 'h1') kind = 'h1';
      else if (t === 'h2') kind = 'h2';
      else if (t === 'h3') kind = 'h3';
      else if (t === 'blockquote') kind = 'quote';
      else if (t === 'li') kind = 'list';
    }

    const cleanText = decodeHtmlEntities(body.replace(/<[^>]+>/g, ''))
      .replace(/[ \t]+/g, ' ')
      .trim();

    if (cleanText) {
      blocks.push({
        kind,
        text: kind === 'list' ? `• ${cleanText}` : cleanText,
      });
    }
  }

  return blocks;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileName(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'gracenotes-entree'
  );
}

function pdfSafeText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/\u2026/g, '...')
    .replace(/[\u2013\u2014]/g, '-');
}

export function exportToTxt(title: string, subtitle: string, htmlContent: string) {
  const blocks = htmlToStructuredBlocks(htmlContent);
  const bodyText = blocks.map((b) => (b.kind === 'quote' ? `« ${b.text} »` : b.text)).join('\n\n');
  const text = `${title}\n${subtitle}\n${'─'.repeat(40)}\n\n${bodyText}\n\n— Exporté depuis GraceNotes`;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${safeFileName(title)}.txt`);
}

export function exportToPdf(title: string, subtitle: string, htmlContent: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const margin = 56;
  const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 64;

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  const titleLines = doc.splitTextToSize(pdfSafeText(title || 'Entrée GraceNotes'), maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 26 + 6;

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(120, 100, 85);
    doc.text(pdfSafeText(subtitle), margin, y);
    y += 22;
  }

  doc.setDrawColor(200, 178, 130);
  doc.line(margin, y, margin + maxWidth, y);
  y += 24;

  const blocks = htmlToStructuredBlocks(htmlContent);
  if (blocks.length === 0) {
    blocks.push({ kind: 'p', text: '' });
  }

  for (const block of blocks) {
    if (block.kind === 'hr') {
      if (y > pageHeight - 64) {
        doc.addPage();
        y = 64;
      }
      doc.setDrawColor(215, 198, 165);
      doc.line(margin, y, margin + maxWidth, y);
      y += 18;
      continue;
    }

    if (block.kind === 'h1' || block.kind === 'h2' || block.kind === 'h3') {
      doc.setFont('times', 'bold');
      doc.setFontSize(block.kind === 'h1' ? 16 : block.kind === 'h2' ? 14 : 13);
      doc.setTextColor(65, 38, 32);
    } else if (block.kind === 'quote') {
      doc.setFont('times', 'italic');
      doc.setFontSize(12.5);
      doc.setTextColor(90, 68, 55);
    } else {
      doc.setFont('times', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(40, 32, 28);
    }

    const wrapped = doc.splitTextToSize(pdfSafeText(block.text), maxWidth);
    for (const line of wrapped) {
      if (y > pageHeight - 64) {
        doc.addPage();
        y = 64;
      }
      doc.text(line, margin, y);
      y += 18;
    }
    y += 8;
  }

  doc.save(`${safeFileName(title)}.pdf`);
}

export async function exportToDocx(title: string, subtitle: string, htmlContent: string) {
  const blocks = htmlToStructuredBlocks(htmlContent);

  const children: Paragraph[] = [
    new Paragraph({
      text: title || 'Entrée GraceNotes',
      heading: HeadingLevel.HEADING_1,
    }),
  ];

  if (subtitle) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: subtitle, italics: true, color: '7A6A5E' })],
        spacing: { after: 200 },
      })
    );
  }

  for (const block of blocks) {
    if (block.kind === 'h1') {
      children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_1, spacing: { before: 160, after: 120 } }));
    } else if (block.kind === 'h2') {
      children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_2, spacing: { before: 140, after: 100 } }));
    } else if (block.kind === 'h3') {
      children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_3, spacing: { before: 120, after: 80 } }));
    } else if (block.kind === 'quote') {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `« ${block.text} »`, italics: true, color: '6D2932' })],
          spacing: { before: 100, after: 160 },
        })
      );
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: block.text })],
          spacing: { after: 160 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${safeFileName(title)}.docx`);
}

export function exportBackupJson(backup: GraceNotesBackup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const datePart = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `gracenotes-sauvegarde-${datePart}.json`);
}

export function printJournalEntry() {
  window.print();
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export async function readAttachmentFile(
  file: File,
  userId: string,
  entryType: EntryType,
  entryId: string
): Promise<AttachmentItem> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Les formats acceptés sont JPG, PNG, WEBP et les documents PDF.');
  }
  if (file.size > 520 * 1024) {
    throw new Error('Veuillez choisir un fichier de moins de 500 Ko pour garantir la synchronisation.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire la pièce jointe.'));
    reader.readAsDataURL(file);
  });

  return {
    id: generateId('att'),
    userId,
    entryType,
    entryId,
    fileName: file.name.slice(0, 190),
    mimeType: file.type as AttachmentItem['mimeType'],
    sizeBytes: file.size,
    dataUrl,
    createdAt: new Date().toISOString(),
  };
}
