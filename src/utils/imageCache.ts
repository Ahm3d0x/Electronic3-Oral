export const FIGURE_CACHE_NAME = 'e3-lab-figures-v1';

const decodedImageCache = new Map<string, HTMLImageElement>();
const preloadedUrls = new Set<string>();

function decodeBlobIntoMemory(url: string, blob: Blob): Promise<void> {
  if (decodedImageCache.has(url)) return Promise.resolve();

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      decodedImageCache.set(url, img);
      URL.revokeObjectURL(objectUrl);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve();
    };
    img.src = objectUrl;
  });
}

async function warmSingleFigure(url: string, cache: Cache | null): Promise<void> {
  if (preloadedUrls.has(url)) return;
  preloadedUrls.add(url);

  try {
    if (cache) {
      const cached = await cache.match(url);
      if (cached) {
        const blob = await cached.blob();
        await decodeBlobIntoMemory(url, blob);
        return;
      }

      const response = await fetch(url);
      if (response.ok) {
        await cache.put(url, response.clone());
        const blob = await response.blob();
        await decodeBlobIntoMemory(url, blob);
      }
      return;
    }

    // Fallback when CacheStorage is unavailable (e.g. non-secure context)
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        decodedImageCache.set(url, img);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = url;
    });
  } catch {
    // Non-fatal: individual figure will still load normally when rendered
  }
}

export async function registerFigureServiceWorker(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch {
    // Graceful no-op if browser blocks SW registration
  }
}

export function preloadFigureImages(urls: string[]): void {
  if (typeof window === 'undefined') return;

  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  if (uniqueUrls.length === 0) return;

  const runPreload = async () => {
    let cache: Cache | null = null;
    if ('caches' in window) {
      try {
        cache = await caches.open(FIGURE_CACHE_NAME);
      } catch {
        cache = null;
      }
    }

    // Warm in small batches so initial UI stays completely responsive
    const batchSize = 4;
    for (let i = 0; i < uniqueUrls.length; i += batchSize) {
      const batch = uniqueUrls.slice(i, i + batchSize);
      await Promise.all(batch.map((url) => warmSingleFigure(url, cache)));
    }
  };

  if ('requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
      () => {
        void runPreload();
      },
      { timeout: 1200 }
    );
  } else {
    setTimeout(() => {
      void runPreload();
    }, 250);
  }
}
