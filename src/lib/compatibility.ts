export interface BrowserCapabilities {
  webCryptoSubtle: boolean;
  randomUUID: boolean;
  getRandomValues: boolean;
  canvasToBlob: boolean;
  webpEncode: boolean;
  webWorker: boolean;
  clipboardApi: boolean;
  localStorage: boolean;
  indexedDB: boolean;
  isIosWebKit: boolean;
  isAndroid: boolean;
  isLowMemoryDevice: boolean;
  deviceMemoryGB: number | null;
}

function detectWebpEncode(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const dataUrl = canvas.toDataURL('image/webp');
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl.startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function detectStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = '__tl_probe__';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      webCryptoSubtle: false,
      randomUUID: false,
      getRandomValues: false,
      canvasToBlob: false,
      webpEncode: false,
      webWorker: false,
      clipboardApi: false,
      localStorage: false,
      indexedDB: false,
      isIosWebKit: false,
      isAndroid: false,
      isLowMemoryDevice: false,
      deviceMemoryGB: null,
    };
  }

  const ua = navigator.userAgent || '';
  const isIosWebKit =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1);
  const isAndroid = /Android/i.test(ua);
  const navWithMem = navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryGB =
    typeof navWithMem.deviceMemory === 'number' ? navWithMem.deviceMemory : null;
  const isLowMemoryDevice =
    (deviceMemoryGB !== null && deviceMemoryGB <= 4) || isIosWebKit || isAndroid;

  return {
    webCryptoSubtle: typeof window.crypto !== 'undefined' && typeof window.crypto.subtle !== 'undefined',
    randomUUID: typeof window.crypto !== 'undefined' && typeof window.crypto.randomUUID === 'function',
    getRandomValues: typeof window.crypto !== 'undefined' && typeof window.crypto.getRandomValues === 'function',
    canvasToBlob:
      typeof HTMLCanvasElement !== 'undefined' &&
      typeof HTMLCanvasElement.prototype.toBlob === 'function',
    webpEncode: detectWebpEncode(),
    webWorker: typeof Worker !== 'undefined',
    clipboardApi: typeof navigator.clipboard !== 'undefined' && typeof navigator.clipboard.writeText === 'function',
    localStorage: detectStorage(),
    indexedDB: typeof window.indexedDB !== 'undefined',
    isIosWebKit,
    isAndroid,
    isLowMemoryDevice,
    deviceMemoryGB,
  };
}

/**
 * Returns conservative recommended file size limits (in MB) scaled for device RAM / mobile WebKit.
 */
export function getRecommendedMaxMB(desktopMaxMB: number): number {
  const caps = detectBrowserCapabilities();
  if (caps.deviceMemoryGB !== null && caps.deviceMemoryGB <= 2) {
    return Math.min(desktopMaxMB, 12);
  }
  if (caps.isLowMemoryDevice) {
    return Math.min(desktopMaxMB, Math.round(desktopMaxMB * 0.6));
  }
  return desktopMaxMB;
}

/**
 * Safely encodes an HTMLCanvasElement to a Blob with fallback for browsers lacking
 * HTMLCanvasElement.prototype.toBlob or WebP encoding.
 */
export function canvasToBlobSafe(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<{ blob: Blob; actualMime: string }> {
  const fallbackDataUrl = (): { blob: Blob; actualMime: string } => {
    const dataUrl = canvas.toDataURL(mime, quality);
    const actualMimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
    const actualMime = actualMimeMatch ? actualMimeMatch[1] : 'image/png';
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return { blob: new Blob([bytes], { type: actualMime }), actualMime };
  };

  if (typeof canvas.toBlob !== 'function') {
    return Promise.resolve(fallbackDataUrl());
  }

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, actualMime: blob.type || mime });
          } else {
            try {
              resolve(fallbackDataUrl());
            } catch (e) {
              reject(e);
            }
          }
        },
        mime,
        quality
      );
    } catch {
      try {
        resolve(fallbackDataUrl());
      } catch (e) {
        reject(e);
      }
    }
  });
}

/**
 * Frees GPU/RAM backing store used by large canvas bitmaps—especially important on iOS Safari
 * and budget Android browsers with strict per-tab canvas memory limits.
 */
export function releaseCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  try {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Ignore teardown failures
  }
}

/**
 * Generates cryptographically strong random bytes with graceful error if unavailable.
 */
export function getCryptoBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
    return arr;
  }
  throw new Error('Secure OS randomness (Web Crypto API) is unavailable in this browser context.');
}
