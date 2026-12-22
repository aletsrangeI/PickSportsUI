import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Newspaper,
  Pencil,
  PenLine,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';

interface BulletinChronicleProps {
  headline?: string | null;
  chronicle?: string | null;
  generatedByAi?: boolean;
  narrativeModel?: string | null;
  weekNumber: number;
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
  narrativeModel,
  weekNumber,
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

  const handleCopyWhatsApp = () => {
    if (!chronicle) return;
    const textToCopy = `*${headline || `Crónica de la Jornada ${weekNumber}`}*\n\n${chronicle}`;
    navigator.clipboard
      .writeText(textToCopy)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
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

  const renderFormattedParagraphs = (rawText: string) => {
    const blocks = rawText.split(/\n\s*\n/);
    return blocks.map((block, idx) => {
      const trimmed = block.trim();
      if (!trimmed) return null;

      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={idx} className="bulletin-chronicle__subheading">
            {renderInlineMarkdown(trimmed.replace(/^###\s+/, ''))}
          </h3>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h3 key={idx} className="bulletin-chronicle__subheading">
            {renderInlineMarkdown(trimmed.replace(/^##\s+/, ''))}
          </h3>
        );
      }

      const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
      const isBlockquote = lines.length > 0 && lines.every((l) => l.startsWith('> '));
      if (isBlockquote) {
        return (
          <blockquote key={idx} className="bulletin-chronicle__quote">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineMarkdown(line.replace(/^>\s+/, ''))}
              </React.Fragment>
            ))}
          </blockquote>
        );
      }

      const isBulletList =
        lines.length > 0 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

      if (isBulletList) {
        return (
          <ul key={idx} className="bulletin-chronicle__list">
            {lines.map((line, lIdx) => (
              <li key={lIdx} className="bulletin-chronicle__list-item">
                {renderInlineMarkdown(line.replace(/^[-*]\s+/, ''))}
              </li>
            ))}
          </ul>
        );
      }

      return (
        <p key={idx} className="bulletin-chronicle__paragraph">
          {lines.map((line, lIdx) => (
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
    <section className="bulletin-section bulletin-chronicle" aria-label="Crónica de la Jornada">
      <div className="bulletin-chronicle__top-bar">
        <span className="telemetry-tag telemetry-tag--arena">
          <Newspaper size={12} strokeWidth={1.75} aria-hidden="true" />
          Crónica de la Jornada
        </span>

        <div className="bulletin-chronicle__actions">
          {chronicle && !isEditing && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleCopyWhatsApp}
              title="Copiar texto para compartir en WhatsApp"
            >
              {copied ? (
                <>
                  <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Share2 size={14} strokeWidth={1.75} aria-hidden="true" />
                  Copiar texto
                </>
              )}
            </button>
          )}

          {isOwnerOrAdmin && !isEditing && (
            <>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onRegenerate}
                disabled={isRegenerating}
                title="Regenerar la crónica automáticamente"
              >
                <RefreshCw
                  size={14}
                  strokeWidth={1.75}
                  className={isRegenerating ? 'bulletin-spin' : ''}
                  aria-hidden="true"
                />
                {isRegenerating ? 'Generando...' : 'Regenerar'}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onStartEdit}
                title="Editar titular y crónica manualmente"
              >
                <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                Editar
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="bulletin-chronicle__editor">
          <div className="form-group">
            <label className="form-group__label" htmlFor="chronicle-headline-input">
              Titular de Portada
            </label>
            <input
              id="chronicle-headline-input"
              type="text"
              className="form-group__input"
              maxLength={250}
              value={headlineDraft}
              onChange={(e) => onChangeHeadlineDraft(e.target.value)}
              placeholder="Ej: Caos en la Jornada: el líder resiste..."
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="chronicle-textarea">
              Cuerpo de la Crónica (**negritas**, &gt; citas, saltos de párrafo)
            </label>
            <textarea
              id="chronicle-textarea"
              className="form-group__textarea bulletin-chronicle__textarea"
              rows={9}
              value={chronicleDraft}
              onChange={(e) => onChangeChronicleDraft(e.target.value)}
              placeholder="Escribe o afina la crónica deportiva..."
            />
          </div>

          <div className="bulletin-chronicle__editor-actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onCancelEdit}
              disabled={isSaving}
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={onSaveEdit}
              disabled={isSaving}
            >
              <Check size={14} strokeWidth={1.75} aria-hidden="true" />
              {isSaving ? 'Guardando...' : 'Guardar Crónica'}
            </button>
          </div>
        </div>
      ) : chronicle ? (
        <article className="bulletin-chronicle__article">
          <h2 className="bulletin-chronicle__headline">
            {headline || `El Recuento Oficial de la Jornada ${weekNumber}`}
          </h2>
          <div className="bulletin-chronicle__body">
            {renderFormattedParagraphs(chronicle)}
          </div>
          {narrativeModel && (
            <footer className="bulletin-chronicle__footer mono">
              <Cpu size={12} strokeWidth={1.75} aria-hidden="true" />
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
              className="btn btn--primary btn--sm"
              onClick={onRegenerate}
              disabled={isRegenerating}
            >
              <PenLine size={14} strokeWidth={1.75} aria-hidden="true" />
              {isRegenerating ? 'Generando...' : 'Generar Crónica'}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
