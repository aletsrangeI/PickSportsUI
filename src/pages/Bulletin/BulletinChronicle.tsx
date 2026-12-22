import React, { useState } from 'react';
import {
  Sparkles,
  Newspaper,
  RefreshCw,
  Pencil,
  Check,
  X,
  Share2,
  Cpu,
} from 'lucide-react';
import { toWhatsAppText } from '../../utils/whatsappFormat';

interface BulletinChronicleProps {
  headline?: string | null;
  chronicle?: string | null;
  generatedByAi?: boolean;
  narrativeModel?: string | null;
  weekNumber: number;
  /** Nombre de la jornada para ligas PandaScore; si no se pasa, se usa "Jornada {weekNumber}". */
  weekLabel?: string;
  isOwnerOrAdmin: boolean;
  isEditing: boolean;
  headlineDraft: string;
  chronicleDraft: string;
  isRegenerating: boolean;
  isSaving: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onRegenerate: () => void;
  onChangeHeadlineDraft: (val: string) => void;
  onChangeChronicleDraft: (val: string) => void;
}

export const BulletinChronicle: React.FC<BulletinChronicleProps> = ({
  headline,
  chronicle,
  generatedByAi,
  narrativeModel,
  weekNumber,
  weekLabel,
  isOwnerOrAdmin,
  isEditing,
  headlineDraft,
  chronicleDraft,
  isRegenerating,
  isSaving,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRegenerate,
  onChangeHeadlineDraft,
  onChangeChronicleDraft,
}) => {
  const [copied, setCopied] = useState(false);

  // PandaScore usa el nombre de la jornada; el resto conserva "la Jornada N".
  const weekText = weekLabel ? weekLabel : `la Jornada ${weekNumber}`;
  const defaultHeadline = weekLabel
    ? `El Recuento Oficial · ${weekLabel}`
    : `El Recuento Oficial de la Jornada ${weekNumber}`;

  const handleCopyWhatsApp = () => {
    if (!chronicle) return;
    const copyTitle = weekLabel ? `Crónica · ${weekLabel}` : `Crónica de ${weekText}`;
    // Markdown → formato WhatsApp (negrita *x*, cursiva _x_, viñetas •)
    const textToCopy = toWhatsAppText(`📰 **${headline || copyTitle}**\n\n${chronicle}`);
    navigator.clipboard
      .writeText(textToCopy)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch((err) => console.error('Error al copiar crónica:', err));
  };

  const renderInlineMarkdown = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={pIdx}>{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  /**
   * Convierte el Markdown de la crónica en bloques, línea a línea:
   * - Encabezado "##"/"###" ocupa solo su línea (no depende de líneas en blanco).
   * - Líneas "- " o "* " consecutivas forman una sola lista.
   * - El resto forma párrafos; una línea en blanco los separa.
   */
  const renderFormattedParagraphs = (rawText: string) => {
    type Block =
      | { kind: 'heading'; text: string }
      | { kind: 'list'; items: string[] }
      | { kind: 'paragraph'; lines: string[] };

    const blocks: Block[] = [];
    let startNew = true;

    for (const raw of rawText.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) {
        startNew = true;
        continue;
      }

      const heading = line.match(/^#{2,3}\s+(.*)$/);
      if (heading) {
        blocks.push({ kind: 'heading', text: heading[1] });
        startNew = true;
        continue;
      }

      const bullet = line.match(/^[-*]\s+(.*)$/);
      const last = blocks[blocks.length - 1];
      if (bullet) {
        if (!startNew && last?.kind === 'list') last.items.push(bullet[1]);
        else blocks.push({ kind: 'list', items: [bullet[1]] });
        startNew = false;
        continue;
      }

      if (!startNew && last?.kind === 'paragraph') last.lines.push(line);
      else blocks.push({ kind: 'paragraph', lines: [line] });
      startNew = false;
    }

    return blocks.map((block, idx) => {
      if (block.kind === 'heading') {
        return (
          <h3 key={idx} className="bulletin-chronicle__subheading">
            <span>{renderInlineMarkdown(block.text)}</span>
          </h3>
        );
      }
      if (block.kind === 'list') {
        return (
          <ul key={idx} className="bulletin-chronicle__list">
            {block.items.map((item, lIdx) => (
              <li key={lIdx} className="bulletin-chronicle__list-item">
                {renderInlineMarkdown(item)}
              </li>
            ))}
          </ul>
        );
      }
      return (
        <p key={idx} className="bulletin-chronicle__paragraph">
          {block.lines.map((line, lIdx) => (
            <React.Fragment key={lIdx}>
              {lIdx > 0 && <br />}
              {renderInlineMarkdown(line)}
            </React.Fragment>
          ))}
        </p>
      );
    });
  };

  return (
    <section className="bulletin-paper__section bulletin-chronicle" aria-label="Crónica de la Jornada">
      <div className="bulletin-chronicle__top-bar">
        <div className="bulletin-chronicle__tags">
          <span className="bulletin-chronicle__tag bulletin-chronicle__tag--primary">
            <Newspaper size={13} strokeWidth={2.5} />
            Crónica de la Jornada
          </span>
        </div>

        <div className="bulletin-chronicle__actions">
          {chronicle && !isEditing && (
            <button
              type="button"
              className="bulletin-chronicle__btn bulletin-chronicle__btn--copy"
              onClick={handleCopyWhatsApp}
              title="Copiar texto para compartir en WhatsApp"
            >
              {copied ? (
                <>
                  <Check size={13} strokeWidth={2.5} /> Copiado
                </>
              ) : (
                <>
                  <Share2 size={13} strokeWidth={2} /> WhatsApp
                </>
              )}
            </button>
          )}

          {isOwnerOrAdmin && !isEditing && (
            <>
              <button
                type="button"
                className="bulletin-chronicle__btn bulletin-chronicle__btn--regen"
                onClick={onRegenerate}
                disabled={isRegenerating}
                title="Regenerar la crónica con Gemini"
              >
                <RefreshCw size={13} strokeWidth={2} className={isRegenerating ? 'animate-spin' : ''} />
                {isRegenerating ? 'Generando...' : 'Regenerar con IA'}
              </button>
              <button
                type="button"
                className="bulletin-chronicle__btn bulletin-chronicle__btn--edit"
                onClick={onStartEdit}
                title="Editar titular y crónica manualmente"
              >
                <Pencil size={13} strokeWidth={2} /> Editar
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="bulletin-chronicle__editor">
          <div className="bulletin-chronicle__input-group">
            <label className="bulletin-chronicle__label" htmlFor="chronicle-headline-input">
              Titular de Portada
            </label>
            <input
              id="chronicle-headline-input"
              type="text"
              className="bulletin-chronicle__input"
              maxLength={250}
              value={headlineDraft}
              onChange={(e) => onChangeHeadlineDraft(e.target.value)}
              placeholder="Ej: Masacre en la Jornada: Dani reina en el caos..."
            />
          </div>

          <div className="bulletin-chronicle__input-group">
            <label className="bulletin-chronicle__label" htmlFor="chronicle-textarea">
              Cuerpo de la Crónica (soporta **negritas** y saltos de párrafo)
            </label>
            <textarea
              id="chronicle-textarea"
              className="bulletin-chronicle__textarea"
              rows={8}
              value={chronicleDraft}
              onChange={(e) => onChangeChronicleDraft(e.target.value)}
              placeholder="Escribe o afina la crónica deportiva..."
            />
          </div>

          <div className="bulletin-chronicle__editor-actions">
            <button
              type="button"
              className="bulletin-chronicle__btn bulletin-chronicle__btn--save"
              onClick={onSaveEdit}
              disabled={isSaving}
            >
              <Check size={14} strokeWidth={2.5} /> {isSaving ? 'Guardando...' : 'Guardar Crónica'}
            </button>
            <button
              type="button"
              className="bulletin-chronicle__btn bulletin-chronicle__btn--cancel"
              onClick={onCancelEdit}
              disabled={isSaving}
            >
              <X size={14} strokeWidth={2.5} /> Cancelar
            </button>
          </div>
        </div>
      ) : chronicle ? (
        <article className="bulletin-chronicle__article">
          <h2 className="bulletin-chronicle__headline">
            {headline || defaultHeadline}
          </h2>
          <div className="bulletin-chronicle__body">
            {renderFormattedParagraphs(chronicle)}
          </div>
          {narrativeModel && (
            <footer className="bulletin-chronicle__footer">
              <Cpu size={12} strokeWidth={2} />
              <span>Edición generada por {narrativeModel}</span>
            </footer>
          )}
        </article>
      ) : (
        <div className="bulletin-chronicle__empty">
          <p>Aún no se ha redactado la crónica para esta jornada.</p>
          {isOwnerOrAdmin && (
            <button
              type="button"
              className="bulletin-chronicle__btn bulletin-chronicle__btn--regen"
              onClick={onRegenerate}
              disabled={isRegenerating}
            >
              <Sparkles size={14} /> {isRegenerating ? 'Generando...' : 'Generar Crónica con IA'}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
