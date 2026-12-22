/**
 * Convierte Markdown (el que devuelve la crónica del boletín) al formato de WhatsApp:
 * - `**negrita**` → `*negrita*`
 * - `*cursiva*`   → `_cursiva_`
 * - `## Encabezado` / `### Encabezado` → línea completa en `*negritas*`
 * - `- item` / `* item` → `• item`
 *
 * Las sustituciones de asteriscos se hacen en una sola pasada: así `**x**` pasa a `*x*`
 * y no se vuelve a convertir en `_x_` por la regla de cursiva.
 */

/** Sustituye negrita y cursiva en una sola pasada sobre una línea ya sin prefijos de bloque. */
const convertInline = (text: string): string =>
  text.replace(/\*\*(.+?)\*\*|\*(.+?)\*/g, (_match, bold: string | undefined, italic: string | undefined) =>
    bold !== undefined ? `*${bold}*` : `_${italic}_`
  );

export const toWhatsAppText = (markdown: string): string => {
  if (!markdown) return '';

  return markdown
    .split(/\r?\n/)
    .map((rawLine) => {
      const line = rawLine.trim();

      // Encabezados: todo el texto en negritas de WhatsApp (sin marcadores anidados)
      const heading = line.match(/^#{2,3}\s+(.*)$/);
      if (heading) {
        const plain = heading[1].replace(/\*+/g, '').trim();
        return `*${plain}*`;
      }

      // Viñetas: "- " o "* " al inicio de línea (antes que la cursiva, para no confundirlas)
      const bullet = line.match(/^[-*]\s+(.*)$/);
      if (bullet) {
        return `• ${convertInline(bullet[1])}`;
      }

      return convertInline(line);
    })
    .join('\n');
};
