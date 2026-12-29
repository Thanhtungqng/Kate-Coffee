import {ColorAdjustState, FILTERS} from '../types/photobooth';

let cachedFilterSupport: boolean | null = null;

export function detectCanvasFilterSupport(): boolean {
  if (cachedFilterSupport !== null) return cachedFilterSupport;
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const ctx = c.getContext('2d');
    if (!ctx) {
      cachedFilterSupport = false;
      return false;
    }
    ctx.fillStyle = 'rgb(100,100,100)';
    ctx.fillRect(0, 0, 2, 2);
    ctx.filter = 'brightness(200%)';
    ctx.fillRect(0, 0, 2, 2);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    cachedFilterSupport = d[0] > 160;
  } catch {
    cachedFilterSupport = false;
  }
  return cachedFilterSupport;
}

export function buildCssFilterString(color: ColorAdjustState): string {
  const preset = FILTERS.find((f) => f.id === color.filterId);
  const parts: string[] = [];
  if (preset && preset.css) parts.push(preset.css);
  if (color.brightness !== 100) parts.push(`brightness(${color.brightness}%)`);
  if (color.contrast !== 100) parts.push(`contrast(${color.contrast}%)`);
  if (color.saturation !== 100) parts.push(`saturate(${color.saturation}%)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function getFilterKey(color: ColorAdjustState): string {
  return `${color.filterId}_${color.brightness}_${color.contrast}_${color.saturation}`;
}

export function applyPixelFiltersToCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  color: ColorAdjustState,
): HTMLCanvasElement {
  const sw = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d', {willReadFrequently: true});
  if (!ctx) return c;
  ctx.drawImage(source, 0, 0, sw, sh);

  const preset = FILTERS.find((f) => f.id === color.filterId) || FILTERS[0];
  const bri = (color.brightness / 100) * preset.params.bri;
  const con = (color.contrast / 100) * preset.params.con;
  const sat = (color.saturation / 100) * preset.params.sat;
  const sepia = preset.params.sepia;
  const gray = preset.params.gray;

  if (bri === 1 && con === 1 && sat === 1 && sepia === 0 && gray === 0) return c;

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (gray > 0) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = r * (1 - gray) + l * gray;
      g = g * (1 - gray) + l * gray;
      b = b * (1 - gray) + l * gray;
    }

    if (sepia > 0) {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r * (1 - sepia) + sr * sepia;
      g = g * (1 - sepia) + sg * sepia;
      b = b * (1 - sepia) + sb * sepia;
    }

    if (sat !== 1) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;
    }

    if (bri !== 1) {
      r *= bri;
      g *= bri;
      b *= bri;
    }

    if (con !== 1) {
      r = (r - 128) * con + 128;
      g = (g - 128) * con + 128;
      b = (b - 128) * con + 128;
    }

    d[i] = clamp(r);
    d[i + 1] = clamp(g);
    d[i + 2] = clamp(b);
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}
