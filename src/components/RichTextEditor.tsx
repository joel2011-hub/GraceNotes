import React, { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  CheckSquare,
  Eye,
  Heading1,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import { EditorFont, SaveState } from '../types/journal';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  saveStatus?: SaveState;
  lastSavedAt?: string | null;
  onManualSave?: () => void;
  onRetrySave?: () => void;
  fontChoice?: EditorFont;
  onFontChoiceChange?: (font: EditorFont) => void;
  fontSize?: '15px' | '17px' | '19px';
  onFontSizeChange?: (size: '15px' | '17px' | '19px') => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const TEXT_COLORS = [
  { label: 'Encre par défaut', value: '' },
  { label: 'Brun espresso', value: '#4A3525' },
  { label: 'Bordeaux sacré', value: '#6D2932' },
  { label: 'Or champagne', value: '#9A742B' },
  { label: 'Vert olive doux', value: '#4C6452' },
  { label: 'Lavande douce', value: '#6B5D7B' },
];

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Prenez votre temps. Écrivez librement tout ce que vous souhaitez exprimer...',
  saveStatus = 'saved',
  lastSavedAt,
  onManualSave,
  onRetrySave,
  fontChoice: controlledFont,
  onFontChoiceChange,
  fontSize: controlledFontSize,
  onFontSizeChange,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const [localFontSize, setLocalFontSize] = useState<'15px' | '17px' | '19px'>('17px');
  const [localFont, setLocalFont] = useState<EditorFont>('reading');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  const fontSize = controlledFontSize || localFontSize;
  const setFontSize = onFontSizeChange || setLocalFontSize;
  const fontChoice = controlledFont || localFont;
  const setFontChoice = onFontChoiceChange || setLocalFont;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
        },
        underline: {},
      }),
      Highlight.configure({ multicolor: false }),
      TextStyle,
      Color,
      Image.configure({ inline: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else if (/^https?:\/\//i.test(trimmed)) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    }
    setLinkUrl('');
    setLinkOpen(false);
  };

  const applyImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = imageUrl.trim();
    if (trimmed && (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/src/assets/'))) {
      editor.chain().focus().setImage({ src: trimmed }).run();
    }
    setImageUrl('');
    setImageOpen(false);
  };

  const handleLocalImageInsert = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return;
    if (file.size > 400 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor.chain().focus().setImage({ src: reader.result }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const btnClass = (active: boolean) =>
    `p-1.5 rounded-lg text-xs transition-colors ${
      active
        ? 'bg-[#6D2932] text-white dark:bg-[#C9A45C] dark:text-[#1A1412]'
        : 'text-[#5A4A40] dark:text-[#C8BCB0] hover:bg-[#EFE7DA] dark:hover:bg-[#312823]'
    }`;

  const renderStatus = () => {
    if (saveStatus === 'saving') {
      return (
        <span className="text-xs font-medium text-[#8C6B3F] dark:text-[#D4B26E]" data-testid="autosave-status">
          Enregistrement en cours...
        </span>
      );
    }
    if (saveStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#8E2A34] dark:text-[#F4A7AD]" data-testid="autosave-status">
          Impossible d’enregistrer. Réessayez.
          {onRetrySave && (
            <button
              type="button"
              onClick={onRetrySave}
              className="inline-flex items-center gap-1 underline underline-offset-2 font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              Réessayer
            </button>
          )}
        </span>
      );
    }
    const timeSuffix = lastSavedAt
      ? ` (${new Date(lastSavedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})`
      : '';
    return (
      <span className="text-xs font-medium text-[#5F7464] dark:text-[#98B49E]" data-testid="autosave-status">
        Enregistré.{timeSuffix}
      </span>
    );
  };

  return (
    <div className="rounded-2xl border border-[#E5DCCF] dark:border-[#382E28] bg-[#FFFDF9] dark:bg-[#1C1613] overflow-hidden">
      {/* Barre d'outils claire et apaisée */}
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-[#EFE7DA] dark:border-[#322923] bg-[#FAF6EF] dark:bg-[#231C18]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className={`${btnClass(false)} disabled:opacity-35`}
            aria-label="Annuler"
            title="Annuler"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className={`${btnClass(false)} disabled:opacity-35`}
            aria-label="Rétablir"
            title="Rétablir"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#DFD4C4] dark:bg-[#3C312B] mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={btnClass(editor.isActive('heading', { level: 1 }))}
            aria-label="Titre"
            title="Titre"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={btnClass(editor.isActive('heading', { level: 2 }))}
            aria-label="Sous-titre"
            title="Sous-titre"
          >
            <Heading2 className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#DFD4C4] dark:bg-[#3C312B] mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btnClass(editor.isActive('bold'))}
            aria-label="Gras"
            title="Gras"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btnClass(editor.isActive('italic'))}
            aria-label="Italique"
            title="Italique"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={btnClass(editor.isActive('underline'))}
            aria-label="Souligner"
            title="Souligner"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            className={btnClass(editor.isActive('highlight'))}
            aria-label="Surligner un passage"
            title="Surligner"
          >
            <Highlighter className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#DFD4C4] dark:bg-[#3C312B] mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btnClass(editor.isActive('bulletList'))}
            aria-label="Liste à puces"
            title="Liste à puces"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btnClass(editor.isActive('orderedList'))}
            aria-label="Liste numérotée"
            title="Liste numérotée"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={btnClass(editor.isActive('taskList'))}
            aria-label="Liste de points de prière"
            title="Liste à cocher"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={btnClass(editor.isActive('blockquote'))}
            aria-label="Citation"
            title="Citation"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className={btnClass(false)}
            aria-label="Insérer un séparateur"
            title="Insérer un séparateur"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setImageOpen(false);
              setLinkOpen((o) => !o);
            }}
            className={btnClass(editor.isActive('link') || linkOpen)}
            aria-label="Ajouter un lien"
            title="Ajouter un lien"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setLinkOpen(false);
              setImageOpen((o) => !o);
            }}
            className={btnClass(imageOpen)}
            aria-label="Insérer une image"
            title="Insérer une image"
          >
            <ImagePlus className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#DFD4C4] dark:bg-[#3C312B] mx-1" />

          <select
            value={fontChoice}
            onChange={(e) => setFontChoice(e.target.value as EditorFont)}
            className="text-xs rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1B1512] text-[#4A3A30] dark:text-[#E8DEC8] px-2 py-1"
            aria-label="Style d’écriture"
          >
            <option value="reading">Écriture Livre (Lora)</option>
            <option value="display">Journal Classique</option>
            <option value="sans">Épurée Moderne</option>
          </select>

          <select
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value as '15px' | '17px' | '19px')}
            className="text-xs rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1B1512] text-[#4A3A30] dark:text-[#E8DEC8] px-2 py-1"
            aria-label="Taille de texte"
          >
            <option value="15px">Compact</option>
            <option value="17px">Confortable</option>
            <option value="19px">Grand</option>
          </select>

          <select
            value=""
            onChange={(e) => {
              const c = e.target.value;
              if (!c) editor.chain().focus().unsetColor().run();
              else editor.chain().focus().setColor(c).run();
            }}
            className="text-xs rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1B1512] text-[#4A3A30] dark:text-[#E8DEC8] px-2 py-1"
            aria-label="Couleur de l’encre"
          >
            {TEXT_COLORS.map((c) => (
              <option key={c.label} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {renderStatus()}

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${
              previewMode
                ? 'border-[#6D2932] bg-[#FAF1ED] text-[#6D2932] dark:border-[#C9A45C] dark:bg-[#2E251C] dark:text-[#E7CFA0]'
                : 'border-[#DFD4C4] dark:border-[#3C312B] text-[#5A4A40] dark:text-[#CFC3B7]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Aperçu
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] text-xs font-medium text-[#5A4A40] dark:text-[#CFC3B7] whitespace-nowrap"
              aria-label={isFullscreen ? 'Quitter le plein écran' : 'Mode plein écran'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {isFullscreen ? 'Réduire' : 'Plein écran'}
            </button>
          )}

          {onManualSave && (
            <button
              type="button"
              onClick={onManualSave}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#6D2932] hover:bg-[#582028] text-white text-xs font-medium whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Enregistrer
            </button>
          )}
        </div>
      </div>

      {linkOpen && (
        <form
          onSubmit={applyLink}
          className="no-print flex items-center gap-2 px-4 py-2.5 bg-[#F5EFE5] dark:bg-[#29211D] border-b border-[#E5DCCF] dark:border-[#382E28]"
        >
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1B1512]"
            aria-label="URL du lien"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#6D2932] text-white text-xs font-medium whitespace-nowrap"
          >
            Appliquer le lien
          </button>
        </form>
      )}

      {imageOpen && (
        <form
          onSubmit={applyImageUrl}
          className="no-print flex flex-wrap items-center gap-2 px-4 py-2.5 bg-[#F5EFE5] dark:bg-[#29211D] border-b border-[#E5DCCF] dark:border-[#382E28]"
        >
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Coller l’URL de l’image (https://...)"
            className="flex-1 min-w-[180px] text-xs px-3 py-1.5 rounded-lg border border-[#DFD4C4] dark:border-[#3C312B] bg-white dark:bg-[#1B1512]"
            aria-label="URL de l’image"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#6D2932] text-white text-xs font-medium whitespace-nowrap"
          >
            Insérer l’URL
          </button>
          <label className="px-3 py-1.5 rounded-lg border border-[#CBB99B] dark:border-[#4D3F2E] text-xs font-medium cursor-pointer hover:bg-white/60 dark:hover:bg-[#1B1512] whitespace-nowrap">
            Téléverser une image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLocalImageInsert}
              className="hidden"
            />
          </label>
        </form>
      )}

      {previewMode ? (
        <div
          className="journal-prose p-6 sm:p-10 max-w-3xl mx-auto min-h-[320px]"
          style={{ fontSize }}
          dangerouslySetInnerHTML={{ __html: value || '<p>Aucun contenu écrit pour le moment.</p>' }}
        />
      ) : (
        <div
          className="tiptap-editor p-6 sm:p-10 max-w-3xl mx-auto"
          data-font={fontChoice}
          style={{ fontSize }}
        >
          <EditorContent editor={editor} />
        </div>
      )}
    </div>
  );
};
