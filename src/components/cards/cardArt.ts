import type { CardDto } from '../../types';
import { RARITY_META } from './rarity';

/** Tamaño lógico del lienzo, igual que en el demo (63:88). */
export const CARD_ART_WIDTH = 660;
export const CARD_ART_HEIGHT = 919;

const W = CARD_ART_WIDTH;
const H = CARD_ART_HEIGHT;
const FAMILY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const FONT_WAIT_MS = 1500;

/** Variantes que el demo y los textos de la carta necesitan. */
const FONT_SPECS = [
  'italic 900 60px "Barlow Condensed"',
  'italic 800 28px "Barlow Condensed"',
  '700 30px "Barlow Condensed"',
  '500 30px "Barlow Condensed"',
];

const GOLD_FRAME = ['#fff1ad', '#a97a12', '#ffe58a', '#8a5c05', '#fff4bd', '#b98a1c'];
const SILVER_FRAME = ['#f7f8fa', '#9ea6b4', '#eef0f4', '#8b93a3', '#fff', '#a9b0bd'];
const COMMON_FRAME = ['#fff3b8', '#f2cf4a', '#dfae25'];

type Ctx = CanvasRenderingContext2D;

interface TextFit {
  size: number;
  lines: string[];
}

function font(spec: string): string {
  return `${spec} ${FAMILY}`;
}

let fontsReady: Promise<void> | null = null;

/**
 * Espera las fuentes de la carta, con límite de 1.5 s (como en el demo).
 * Si el navegador no carga las fuentes a tiempo, se dibuja con las de respaldo.
 */
export function cardFontsReady(): Promise<void> {
  if (!fontsReady) {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    const loading: Promise<void> = fonts
      ? Promise.all(FONT_SPECS.map((spec) => fonts.load(spec))).then(
          () => undefined,
          () => undefined,
        )
      : Promise.resolve();
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, FONT_WAIT_MS));
    fontsReady = Promise.race([loading, timeout]);
  }
  return fontsReady;
}

/** Carga una imagen ya descargada (object URL). Resuelve null si falla. */
export function loadCardImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function linearGradient(g: Ctx, x0: number, y0: number, x1: number, y1: number, stops: string[]): CanvasGradient {
  const gradient = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
  return gradient;
}

function roundRect(g: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Recorte tipo «cover»; `top` (0 a 1) decide qué parte vertical se conserva. */
function drawCover(g: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number, top: number): void {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  g.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) * top, sw, sh, x, y, w, h);
}

function wrapLines(g: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && g.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Añade «…» al final de la línea hasta que quepa en `maxWidth`. */
function ellipsize(g: Ctx, text: string, maxWidth: number): string {
  let trimmed = text;
  while (trimmed.length > 1 && g.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1).trimEnd();
  }
  return `${trimmed}…`;
}

/** Una sola línea: baja el tamaño desde `maxSize` hasta que quepa. */
function fitLine(
  g: Ctx,
  text: string,
  spec: (size: number) => string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
): TextFit {
  for (let size = maxSize; size >= minSize; size -= 2) {
    g.font = font(spec(size));
    if (g.measureText(text).width <= maxWidth) return { size, lines: [text] };
  }
  g.font = font(spec(minSize));
  return { size: minSize, lines: [ellipsize(g, text, maxWidth)] };
}

/** Varias líneas: baja el tamaño hasta que quepan en la altura y en el número de líneas. */
function fitBlock(
  g: Ctx,
  text: string,
  spec: (size: number) => string,
  maxWidth: number,
  maxHeight: number,
  maxSize: number,
  minSize: number,
  lineRatio: number,
  maxLines = Number.POSITIVE_INFINITY,
): TextFit {
  for (let size = maxSize; size >= minSize; size -= 2) {
    g.font = font(spec(size));
    const lines = wrapLines(g, text, maxWidth);
    if (lines.length <= maxLines && lines.length * size * lineRatio <= maxHeight) {
      return { size, lines };
    }
  }
  g.font = font(spec(minSize));
  const lines = wrapLines(g, text, maxWidth);
  const fitting = Math.max(1, Math.min(maxLines, Math.floor(maxHeight / (minSize * lineRatio))));
  if (lines.length <= fitting) return { size: minSize, lines };
  const kept = lines.slice(0, fitting);
  kept[fitting - 1] = ellipsize(g, kept[fitting - 1], maxWidth);
  return { size: minSize, lines: kept };
}

function drawLines(g: Ctx, lines: string[], x: number, top: number, size: number, lineRatio: number): void {
  lines.forEach((line, index) => g.fillText(line, x, top + index * size * lineRatio));
}

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter((part) => /\p{L}/u.test(part))
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('');
  return letters.toUpperCase() || '?';
}

/** Sin foto: campo de cancha con rayas, degradado según el número base e iniciales grandes. */
function drawPlaceholder(g: Ctx, x: number, y: number, w: number, h: number, card: CardDto): void {
  const hue = (card.baseNumber * 47) % 360;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();

  g.fillStyle = linearGradient(g, x, y, x + w, y + h, [`hsl(${hue} 38% 30%)`, `hsl(${(hue + 40) % 360} 42% 16%)`]);
  g.fillRect(x, y, w, h);

  g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  g.lineWidth = 6;
  for (let offset = -h; offset < w; offset += 64) {
    g.beginPath();
    g.moveTo(x + offset, y + h);
    g.lineTo(x + offset + h, y);
    g.stroke();
  }
  g.beginPath();
  g.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  g.stroke();

  g.font = font('italic 900 170px');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255, 255, 255, 0.9)';
  g.fillText(initialsOf(card.name), x + w / 2, y + h / 2);
  g.restore();

  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
}

/**
 * Dibuja la carta completa en un lienzo de 660x919. La imagen es opcional:
 * sin ella se usa un fondo dibujado por código con las iniciales.
 */
export function drawCollectibleCard(canvas: HTMLCanvasElement, card: CardDto, image: HTMLImageElement | null): void {
  const g = canvas.getContext('2d');
  if (!g) return;

  const gold = card.rarity === 'GOLD';
  const full = RARITY_META[card.rarity].order > 0;
  const name = card.name.toUpperCase();

  g.save();
  g.clearRect(0, 0, W, H);

  // Marco
  g.fillStyle = gold ? linearGradient(g, 0, 0, W, H, GOLD_FRAME) : linearGradient(g, 0, 0, W, H, SILVER_FRAME);
  g.fillRect(0, 0, W, H);

  g.save();
  roundRect(g, 24, 24, W - 48, H - 48, 22);
  g.clip();
  if (!full) {
    g.fillStyle = linearGradient(g, 0, 0, W, H, COMMON_FRAME);
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#cfd5de';
    g.fillRect(46, 106, W - 92, 450);
    if (image) drawCover(g, image, 56, 116, W - 112, 430, 0.08);
    else drawPlaceholder(g, 56, 116, W - 112, 430, card);
  } else {
    if (image) drawCover(g, image, 24, 24, W - 48, H - 48, 0.1);
    else drawPlaceholder(g, 24, 24, W - 48, H - 48, card);

    if (card.rarity === 'SPECIAL_ILLUSTRATION') {
      g.globalCompositeOperation = 'color';
      g.globalAlpha = 0.8;
      g.fillStyle = linearGradient(g, 0, 0, W * 0.4, H, ['#3a1c8f', '#c9457d', '#ff9e5e', '#2b1650']);
      g.fillRect(0, 0, W, H);
    }
    if (gold) {
      g.globalCompositeOperation = 'color';
      g.fillStyle = '#d9a520';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = linearGradient(g, 0, 0, W, H, ['#fff3b0', '#b8860b', '#ffe680']);
      g.fillRect(0, 0, W, H);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = linearGradient(g, 0, 0, 0, 170, ['#000b', '#0000']);
    g.fillRect(0, 0, W, 170);
    g.fillStyle = linearGradient(g, 0, H * 0.55, 0, H, ['#0000', '#000d']);
    g.fillRect(0, H * 0.55, W, H * 0.45);
  }
  g.restore();

  // Nombre, ajustado al ancho
  g.shadowColor = full ? '#000' : 'transparent';
  g.shadowBlur = full ? 10 : 0;
  g.fillStyle = full ? (gold ? '#ffe58a' : '#fff') : '#14161b';
  const nameFit = fitLine(g, name, (size) => `italic 900 ${size}px`, W - 96, 60, 24);
  g.font = font(`italic 900 ${nameFit.size}px`);
  g.textBaseline = 'alphabetic';
  g.fillText(nameFit.lines[0], 48, 86);
  g.shadowBlur = 0;
  g.shadowColor = 'transparent';

  // Grito vertical (solo Mega)
  if (card.rarity === 'MEGA' && card.shout) {
    const shout = fitLine(g, card.shout.toUpperCase(), (size) => `italic 900 ${size}px`, 470, 92, 30);
    g.save();
    g.translate(W - 72, 120);
    g.rotate(Math.PI / 2);
    g.font = font(`italic 900 ${shout.size}px`);
    g.lineWidth = 12;
    g.strokeStyle = '#d6007a';
    g.strokeText(shout.lines[0], 0, 0);
    g.fillStyle = '#7cfbff';
    g.fillText(shout.lines[0], 0, 0);
    g.restore();
  }

  // Caja del efecto y la frase
  const boxX = 46;
  const boxY = 608;
  const boxW = card.rarity === 'MEGA' ? W - 200 : W - 92;
  const boxH = 236;
  const padX = 20;
  const innerW = boxW - padX * 2;

  if (gold) g.fillStyle = linearGradient(g, boxX, boxY, boxX + boxW, boxY + boxH, ['#fff6c8ee', '#e9c25aee', '#fff1aeee']);
  else g.fillStyle = full ? '#0b0d12c8' : '#fffc';
  roundRect(g, boxX, boxY, boxW, boxH, 18);
  g.fill();

  const ink = full && !gold ? '#fff' : '#20160a';
  g.fillStyle = ink;
  g.textBaseline = 'top';
  g.textAlign = 'left';

  const flavor = fitBlock(g, card.flavor, (size) => `italic 800 ${size}px`, innerW, 66, 28, 18, 1.15, 2);
  const flavorHeight = flavor.lines.length * flavor.size * 1.15;
  const flavorTop = boxY + boxH - 18 - flavorHeight;

  const effectName = fitLine(g, card.effectName.toUpperCase(), (size) => `italic 900 ${size}px`, innerW, 52, 26);
  const effectNameTop = boxY + 14;
  g.font = font(`italic 900 ${effectName.size}px`);
  g.fillText(effectName.lines[0], boxX + padX, effectNameTop);

  const effectTextTop = effectNameTop + effectName.size * 1.1 + 6;
  const effectTextMaxHeight = flavorTop - 12 - effectTextTop;
  const effectText = fitBlock(g, card.effectText, (size) => `500 ${size}px`, innerW, effectTextMaxHeight, 32, 20, 1.1);
  g.font = font(`500 ${effectText.size}px`);
  drawLines(g, effectText.lines, boxX + padX, effectTextTop, effectText.size, 1.1);

  g.globalAlpha = 0.8;
  g.font = font(`italic 800 ${flavor.size}px`);
  drawLines(g, flavor.lines, boxX + padX, flavorTop, flavor.size, 1.15);
  g.globalAlpha = 1;

  // Pie: número y símbolo de rareza
  g.fillStyle = full ? '#fff' : '#14161b';
  g.font = font('700 26px');
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillText(`LMX1 · ${String(card.number).padStart(3, '0')}/060`, 48, H - 42);
  g.textAlign = 'right';
  g.fillText(RARITY_META[card.rarity].symbol, W - 48, H - 42);
  g.restore();
}
