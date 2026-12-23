import { useEffect, useState } from 'react';

/** Tamaño de la imagen: miniatura para la rejilla, completa para el foil. */
export type CardImageSize = 'thumb' | 'full';

/** Máximo de descargas simultáneas (una rejilla de 91 cartas no debe saturar la red). */
const MAX_CONCURRENT_DOWNLOADS = 6;
const TOKEN_KEY = 'picksports_token';

/** Object URLs ya descargados. Nunca se revocan: la caché vive mientras la página viva. */
const urlCache = new Map<string, string>();
/** Descargas en curso, para compartir la misma promesa entre pedidos iguales. */
const inFlight = new Map<string, Promise<string | null>>();

let activeDownloads = 0;
const waitingQueue: Array<() => void> = [];

function cacheKey(cardNumber: number, size: CardImageSize): string {
  return `${cardNumber}:${size}`;
}

function acquireSlot(): Promise<void> {
  if (activeDownloads < MAX_CONCURRENT_DOWNLOADS) {
    activeDownloads += 1;
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    waitingQueue.push(() => {
      activeDownloads += 1;
      resolve();
    });
  });
}

function releaseSlot(): void {
  activeDownloads -= 1;
  const next = waitingQueue.shift();
  if (next) next();
}

async function downloadCardImage(cardNumber: number, size: CardImageSize): Promise<string | null> {
  await acquireSlot();
  try {
    const query = size === 'thumb' ? '?thumb=true' : '';
    const token = localStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`/api/cards/images/${cardNumber}${query}`, { headers });
    if (!response.ok) return null;

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    releaseSlot();
  }
}

/**
 * Devuelve un object URL de la imagen de una carta, descargada con el token.
 * Un fallo resuelve null y no se guarda, para poder reintentar más tarde.
 */
export function loadCardImageUrl(cardNumber: number, size: CardImageSize): Promise<string | null> {
  const key = cacheKey(cardNumber, size);

  const cached = urlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = downloadCardImage(cardNumber, size).then((url) => {
    inFlight.delete(key);
    if (url) urlCache.set(key, url);
    return url;
  });
  inFlight.set(key, request);
  return request;
}

/**
 * Imagen de una carta lista para `<img src>` o para dibujarla. Devuelve null
 * mientras carga, si la carta no tiene imagen o si la descarga falla.
 */
export function useCardImage(cardNumber: number, hasImage: boolean, size: CardImageSize): string | null {
  const key = cacheKey(cardNumber, size);
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!hasImage) return;
    let alive = true;
    loadCardImageUrl(cardNumber, size).then((url) => {
      if (alive && url) setLoaded({ key, url });
    });
    return () => {
      alive = false;
    };
  }, [cardNumber, hasImage, size, key]);

  if (!hasImage) return null;
  if (loaded && loaded.key === key) return loaded.url;
  return urlCache.get(key) ?? null;
}
