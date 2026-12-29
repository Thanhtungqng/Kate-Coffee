export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export function isMobileLike(): boolean {
  if (typeof window === 'undefined') return false;
  return isIOS() || isAndroid() || window.matchMedia('(pointer: coarse)').matches;
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true
  );
}

export function isInAppWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Zalo|FBAN|FBAV|Messenger|Instagram|Line|TikTok|BytedanceWebview/i.test(navigator.userAgent);
}

export function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isBlobOrigin(): boolean {
  if (typeof location === 'undefined') return false;
  return location.protocol === 'blob:' || location.href.startsWith('blob:');
}

export function triggerHaptic(ms = 12): void {
  if (typeof navigator !== 'undefined' && navigator.vibrate && isAndroid()) {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore unsupported vibration errors
    }
  }
}

export function isCameraPolicyAllowed(): boolean | null {
  try {
    const doc = document as Document & {
      permissionsPolicy?: {allowsFeature?: (feature: string) => boolean};
      featurePolicy?: {allowsFeature?: (feature: string) => boolean};
    };
    const policy = doc.permissionsPolicy || doc.featurePolicy;
    if (policy && typeof policy.allowsFeature === 'function') {
      return policy.allowsFeature('camera');
    }
  } catch {
    // Ignore feature policy check failures
  }
  return null;
}

export async function getCameraPermissionState(): Promise<PermissionState | null> {
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({name: 'camera' as PermissionName});
      return status.state;
    }
  } catch {
    // Safari may not support camera permission query
  }
  return null;
}

export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2400));
  const loader = Promise.allSettled([
    document.fonts.load('400 34px "Playfair Display"'),
    document.fonts.load('700 62px "Playfair Display"'),
    document.fonts.ready,
  ]).then(() => undefined);
  await Promise.race([loader, timeout]);
}

export function downscaleImageIfNeeded(
  img: HTMLImageElement,
  maxDim = 2048,
): HTMLImageElement | HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h || (w <= maxDim && h <= maxDim)) return img;
  const scale = maxDim / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext('2d');
  if (!ctx) return img;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
