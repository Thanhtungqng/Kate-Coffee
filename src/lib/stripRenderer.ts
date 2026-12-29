import {
  ColorAdjustState,
  DEFAULT_TEXTS,
  FILTERS,
  FRAME_THEMES,
  FrameTexts,
  FrameTheme,
  STRIP_FOOTER_HEIGHT,
  STRIP_HEADER_HEIGHT,
  STRIP_SLOT_GAP,
  STRIP_SLOT_HEIGHT,
  STRIP_SLOT_WIDTH,
  STRIP_WIDTH,
} from '../types/photobooth';
import {createGoldGradient, drawKateLogo} from './frameRenderer';
import {
  applyPixelFiltersToCanvas,
  buildCssFilterString,
  detectCanvasFilterSupport,
  getFilterKey,
} from './imageFilters';

export type StripSlotSource = HTMLImageElement | HTMLCanvasElement | null;

export function getStripHeight(slotCount: 3 | 4): number {
  return (
    STRIP_HEADER_HEIGHT +
    slotCount * STRIP_SLOT_HEIGHT +
    (slotCount - 1) * STRIP_SLOT_GAP +
    STRIP_FOOTER_HEIGHT
  );
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  trackingPx: number,
): void {
  if (!text) return;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);
  let cursorX = cx - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + trackingPx;
  });
}

function drawMiniBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  theme: FrameTheme,
): void {
  const strokeHex = theme.id === 'ivory' ? '#A67E33' : '#E5CE90';
  const petalFill = theme.id === 'ivory' ? 'rgba(244, 234, 210, 0.92)' : theme.holeBg;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeHex;
  ctx.fillStyle = petalFill;
  ctx.lineWidth = 1.8;

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-radius * 0.55, -radius * 0.45, -radius * 0.42, -radius * 1.05, 0, -radius);
    ctx.bezierCurveTo(radius * 0.42, -radius * 1.05, radius * 0.55, -radius * 0.45, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#F3E3B3';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniCoffeeBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  holeBg: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const g = ctx.createLinearGradient(-12, -16, 12, 16);
  g.addColorStop(0, '#F4E3AD');
  g.addColorStop(0.55, '#D7B363');
  g.addColorStop(1, '#A47E35');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = holeBg;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.8, -12);
  ctx.bezierCurveTo(4.5, -4, -4.5, 4, 0.8, 12);
  ctx.stroke();
  ctx.restore();
}

function drawMiniLuckyKnot(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 0.65): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#A12726';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-12, -12, 24, 24);
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();

  const loops: [number, number][] = [
    [0, -21],
    [0, 21],
    [-21, 0],
    [21, 0],
  ];
  loops.forEach(([lx, ly]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.fillStyle = '#B8322E';
  ctx.beginPath();
  ctx.arc(0, -32, 4.5, 0, Math.PI * 2);
  ctx.arc(0, 32, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number,
  stroke: string | CanvasGradient,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8, 26);
  ctx.lineTo(8, 8);
  ctx.lineTo(26, 8);
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverPhotoInSlot(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number,
  color: ColorAdjustState,
  mirror: boolean,
  isCircle: boolean,
  pixelCache?: Map<object, {key: string; canvas: HTMLCanvasElement}>,
): void {
  const isVideo = typeof HTMLVideoElement !== 'undefined' && source instanceof HTMLVideoElement;
  const useNativeFilter = detectCanvasFilterSupport();
  let drawSource: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement = source;

  if (!isVideo && !useNativeFilter) {
    const key = getFilterKey(color);
    const cached = pixelCache?.get(source);
    if (cached && cached.key === key) {
      drawSource = cached.canvas;
    } else {
      const processed = applyPixelFiltersToCanvas(
        source as HTMLImageElement | HTMLCanvasElement,
        color,
      );
      pixelCache?.set(source, {key, canvas: processed});
      drawSource = processed;
    }
  }

  const sw = isVideo
    ? (drawSource as HTMLVideoElement).videoWidth
    : drawSource instanceof HTMLImageElement
      ? drawSource.naturalWidth || drawSource.width
      : drawSource.width;
  const sh = isVideo
    ? (drawSource as HTMLVideoElement).videoHeight
    : drawSource instanceof HTMLImageElement
      ? drawSource.naturalHeight || drawSource.height
      : drawSource.height;

  if (!sw || !sh) return;

  const targetW = isCircle ? h : w;
  const targetH = h;
  const scale = Math.max(targetW / sw, targetH / sh);
  const dw = sw * scale;
  const dh = sh * scale;

  ctx.save();
  if (isCircle) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, h / 2 - 6, 0, Math.PI * 2);
    ctx.clip();
  } else {
    drawRoundedRectPath(ctx, x, y, w, h, 14);
    ctx.clip();
  }

  ctx.translate(x + w / 2, y + h / 2);
  if (mirror) ctx.scale(-1, 1);

  if (useNativeFilter) {
    ctx.filter = buildCssFilterString(color);
  }
  ctx.drawImage(drawSource, -dw / 2, -dh / 2, dw, dh);
  ctx.filter = 'none';

  const preset = FILTERS.find((f) => f.id === color.filterId);
  if (preset && preset.tint) {
    ctx.fillStyle = preset.tint;
    ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
  }

  if (isVideo && !useNativeFilter && color.brightness > 100) {
    const alpha = Math.min(0.32, ((color.brightness - 100) / 60) * 0.25);
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
  }

  ctx.restore();
}

export interface RenderStripOptions {
  slotCount: 3 | 4;
  slots: StripSlotSource[];
  frameThemeId: string;
  texts: FrameTexts;
  color: ColorAdjustState;
  slotShape?: 'circle' | 'rect';
  transparentEmptySlots?: boolean;
  liveVideo?: HTMLVideoElement | null;
  activeLiveSlotIndex?: number | null;
  mirrorLive?: boolean;
  pixelCache?: Map<object, {key: string; canvas: HTMLCanvasElement}>;
  isExport?: boolean;
}

export function renderPhotoStrip(
  ctx: CanvasRenderingContext2D,
  options: RenderStripOptions,
): void {
  const {
    slotCount,
    slots,
    frameThemeId,
    texts,
    color,
    slotShape = 'circle',
    transparentEmptySlots = true,
    liveVideo = null,
    activeLiveSlotIndex = null,
    mirrorLive = false,
    pixelCache,
    isExport = false,
  } = options;

  const isCircle = slotShape === 'circle';
  const width = STRIP_WIDTH;
  const height = getStripHeight(slotCount);
  const theme = FRAME_THEMES.find((t) => t.id === frameThemeId) || FRAME_THEMES[0];
  const goldGrad = createGoldGradient(ctx, 40, 40, width - 40, height - 40);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // Festive studio backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, theme.bg1);
  bgGrad.addColorStop(0.5, theme.bg2);
  bgGrad.addColorStop(1, theme.bg3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft warm ambient glows top & bottom
  const topGlow = ctx.createRadialGradient(width / 2, 180, 30, width / 2, 180, 440);
  topGlow.addColorStop(0, theme.glow);
  topGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, 540);

  const bottomGlow = ctx.createRadialGradient(
    width / 2,
    height - 160,
    30,
    width / 2,
    height - 160,
    440,
  );
  bottomGlow.addColorStop(0, theme.glow);
  bottomGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, height - 540, width, 540);

  // Decorative outer hairline border + 4 festive corners
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, 22, 22, width - 44, height - 44, 24);
  ctx.stroke();

  ctx.strokeStyle = theme.id === 'ivory' ? 'rgba(166, 126, 51, 0.35)' : 'rgba(216, 184, 114, 0.32)';
  ctx.lineWidth = 1.4;
  drawRoundedRectPath(ctx, 32, 32, width - 64, height - 64, 18);
  ctx.stroke();

  drawCornerFlourish(ctx, 42, 42, 1, 1, goldGrad);
  drawCornerFlourish(ctx, width - 42, 42, -1, 1, goldGrad);
  drawCornerFlourish(ctx, 42, height - 42, 1, -1, goldGrad);
  drawCornerFlourish(ctx, width - 42, height - 42, -1, -1, goldGrad);

  // Subtle decorative blossom accents in top header margins
  drawMiniBlossom(ctx, 130, 108, 22, 0.35, theme);
  drawMiniBlossom(ctx, width - 130, 108, 22, -0.35, theme);
  drawMiniCoffeeBean(ctx, 182, 134, -0.5, 0.78, theme.holeBg);
  drawMiniCoffeeBean(ctx, width - 182, 134, 0.5, 0.78, theme.holeBg);

  // Header: Kate Coffee KK Monogram + Brand Name + Tet Subtitle
  const logoGrad = createGoldGradient(ctx, width / 2 - 44, 46, width / 2 + 44, 126);
  drawKateLogo(ctx, width / 2, 46, logoGrad, 0.88);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.textMain;
  ctx.font = '700 26px "Playfair Display", Georgia, serif';
  drawTrackedText(ctx, (texts.brand || DEFAULT_TEXTS.brand).toUpperCase(), width / 2, 144, 5.5);

  ctx.fillStyle = theme.textSub;
  ctx.font = '500 18px "Playfair Display", Georgia, serif';
  drawTrackedText(ctx, (texts.sub || DEFAULT_TEXTS.sub).toUpperCase(), width / 2, 178, 3.2);

  // Photo Slots
  const slotX = (width - STRIP_SLOT_WIDTH) / 2;
  for (let i = 0; i < slotCount; i++) {
    const slotY = STRIP_HEADER_HEIGHT + i * (STRIP_SLOT_HEIGHT + STRIP_SLOT_GAP);
    const slotPhoto = slots[i] ?? null;
    const isLiveTarget =
      !isExport &&
      activeLiveSlotIndex === i &&
      liveVideo !== null &&
      liveVideo.readyState >= 2;
    const slotCx = width / 2;
    const slotCy = slotY + STRIP_SLOT_HEIGHT / 2;
    const circleRadius = STRIP_SLOT_HEIGHT / 2 - 6;

    // Punch a genuine transparent cutout in each photo slot
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (isCircle) {
      ctx.beginPath();
      ctx.arc(slotCx, slotCy, circleRadius, 0, Math.PI * 2);
    } else {
      drawRoundedRectPath(ctx, slotX, slotY, STRIP_SLOT_WIDTH, STRIP_SLOT_HEIGHT, 14);
    }
    ctx.fill();
    ctx.restore();

    if (isLiveTarget && liveVideo) {
      drawCoverPhotoInSlot(
        ctx,
        liveVideo,
        slotX,
        slotY,
        STRIP_SLOT_WIDTH,
        STRIP_SLOT_HEIGHT,
        color,
        mirrorLive,
        isCircle,
      );
    } else if (slotPhoto) {
      drawCoverPhotoInSlot(
        ctx,
        slotPhoto,
        slotX,
        slotY,
        STRIP_SLOT_WIDTH,
        STRIP_SLOT_HEIGHT,
        color,
        false,
        isCircle,
        pixelCache,
      );
    } else if (!transparentEmptySlots) {
      // Optional solid dark fill if caller explicitly disables transparent cutouts
      ctx.save();
      if (isCircle) {
        ctx.beginPath();
        ctx.arc(slotCx, slotCy, circleRadius, 0, Math.PI * 2);
      } else {
        drawRoundedRectPath(ctx, slotX, slotY, STRIP_SLOT_WIDTH, STRIP_SLOT_HEIGHT, 14);
      }
      const slotBg = ctx.createLinearGradient(slotX, slotY, slotX, slotY + STRIP_SLOT_HEIGHT);
      slotBg.addColorStop(0, theme.id === 'ivory' ? '#1A4433' : '#183C2E');
      slotBg.addColorStop(1, theme.id === 'ivory' ? '#102C21' : '#0D241B');
      ctx.fillStyle = slotBg;
      ctx.fill();
      ctx.restore();
    }

    // Preview-only subtle guide inside hollow slots (never drawn on exported transparent PNGs)
    if (!isLiveTarget && !slotPhoto && !isExport) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 184, 114, 0.38)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      if (isCircle) {
        ctx.beginPath();
        ctx.arc(slotCx, slotCy, circleRadius - 14, 0, Math.PI * 2);
      } else {
        drawRoundedRectPath(
          ctx,
          slotX + 18,
          slotY + 18,
          STRIP_SLOT_WIDTH - 36,
          STRIP_SLOT_HEIGHT - 36,
          10,
        );
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(243, 229, 190, 0.85)';
      ctx.font = '700 44px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${i + 1}`, slotCx, slotCy - 18);

      ctx.fillStyle = 'rgba(216, 184, 114, 0.82)';
      ctx.font = '500 19px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText(`Vùng rỗng · Ảnh ${i + 1}`, slotCx, slotCy + 26);
      ctx.restore();
    }

    // Gold frame around each photo slot
    ctx.save();
    ctx.strokeStyle = isLiveTarget && !isExport ? '#F8ECC8' : goldGrad;
    if (isCircle) {
      ctx.lineWidth = isLiveTarget && !isExport ? 5.5 : 4.2;
      ctx.beginPath();
      ctx.arc(slotCx, slotCy, circleRadius + 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(slotCx, slotCy, circleRadius + 11, 0, Math.PI * 2);
      ctx.stroke();

      // Flanking Kate Coffee festive accents on left & right of circular cutout
      drawMiniBlossom(ctx, 112, slotCy - 36, 15, i * 0.6, theme);
      drawMiniCoffeeBean(ctx, 118, slotCy + 34, -0.45, 0.85, theme.holeBg);
      drawMiniBlossom(ctx, width - 112, slotCy + 36, 15, -i * 0.6, theme);
      drawMiniCoffeeBean(ctx, width - 118, slotCy - 34, 0.45, 0.85, theme.holeBg);
    } else {
      ctx.lineWidth = isLiveTarget && !isExport ? 5 : 3.4;
      drawRoundedRectPath(ctx, slotX, slotY, STRIP_SLOT_WIDTH, STRIP_SLOT_HEIGHT, 14);
      ctx.stroke();
    }
    ctx.restore();

    // Small festive divider dot / blossom between slots
    if (i < slotCount - 1) {
      const midY = slotY + STRIP_SLOT_HEIGHT + STRIP_SLOT_GAP / 2;
      ctx.save();
      ctx.strokeStyle =
        theme.id === 'ivory' ? 'rgba(166, 126, 51, 0.35)' : 'rgba(216, 184, 114, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(slotX + 140, midY);
      ctx.lineTo(width / 2 - 22, midY);
      ctx.moveTo(width / 2 + 22, midY);
      ctx.lineTo(slotX + STRIP_SLOT_WIDTH - 140, midY);
      ctx.stroke();

      ctx.fillStyle = '#D8B872';
      ctx.beginPath();
      ctx.arc(width / 2, midY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Footer section
  const footerTop =
    STRIP_HEADER_HEIGHT + slotCount * STRIP_SLOT_HEIGHT + (slotCount - 1) * STRIP_SLOT_GAP;

  // Decorative red lucky knots on left & right of footer
  drawMiniLuckyKnot(ctx, 98, footerTop + 138, 0.62);
  drawMiniLuckyKnot(ctx, width - 98, footerTop + 138, 0.62);
  drawMiniBlossom(ctx, 165, footerTop + 74, 15, 0.2, theme);
  drawMiniBlossom(ctx, width - 165, footerTop + 74, 15, -0.2, theme);

  // Subtle horizontal divider bar
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, footerTop + 56);
  ctx.lineTo(width - 220, footerTop + 56);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const line1Text = (texts.line1 || DEFAULT_TEXTS.line1).toUpperCase();
  ctx.fillStyle = theme.textMain;
  ctx.font = '700 40px "Playfair Display", Georgia, serif';
  ctx.fillText(line1Text, width / 2, footerTop + 114);

  const line2Text = (texts.line2 || DEFAULT_TEXTS.line2).toUpperCase();
  ctx.fillStyle = theme.textMain;
  ctx.font = '700 32px "Playfair Display", Georgia, serif';
  ctx.fillText(line2Text, width / 2, footerTop + 168);

  // Elegant year stamp at bottom
  ctx.fillStyle = theme.textSub;
  ctx.font = '500 18px "Playfair Display", Georgia, serif';
  drawTrackedText(ctx, 'XUÂN ĐINH MÙI · 2027', width / 2, footerTop + 230, 4);

  ctx.restore();
}
