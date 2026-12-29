import {
  CIRCLE_CX,
  CIRCLE_CY,
  CustomHole,
  DEFAULT_TEXTS,
  DESIGN_SIZE,
  FRAME_THEMES,
  FrameTexts,
  FrameTheme,
  PHOTO_CLIP_RADIUS,
  RING_INNER_RADIUS,
  RING_OUTER_RADIUS,
} from '../types/photobooth';

export function createGoldGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, '#C5A052');
  g.addColorStop(0.32, '#F1DDA4');
  g.addColorStop(0.55, '#D7B56A');
  g.addColorStop(0.78, '#EFE0AE');
  g.addColorStop(1, '#AC863E');
  return g;
}

function drawCoffeeBranchSilhouette(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  angle: number,
  scale: number,
  theme: FrameTheme,
): void {
  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(scale, scale);
  ctx.rotate(angle);

  ctx.strokeStyle = theme.leafStroke;
  ctx.fillStyle = theme.leafFill;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(110, -35, 250, -25);
  ctx.quadraticCurveTo(320, -20, 385, -45);
  ctx.stroke();

  const drawLeaf = (lx: number, ly: number, la: number, lw: number, ll: number) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(la);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(ll * 0.25, -lw, ll * 0.72, -lw * 0.85, ll, 0);
    ctx.bezierCurveTo(ll * 0.72, lw * 0.85, ll * 0.25, lw, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ll * 0.92, 0);
    for (let i = 1; i <= 4; i++) {
      const px = ll * (i * 0.18);
      ctx.moveTo(px, 0);
      ctx.lineTo(px + ll * 0.12, -lw * 0.46);
      ctx.moveTo(px, 0);
      ctx.lineTo(px + ll * 0.12, lw * 0.46);
    }
    ctx.stroke();
    ctx.restore();
  };

  drawLeaf(68, -20, -0.95, 34, 128);
  drawLeaf(98, -24, 0.88, 32, 120);
  drawLeaf(170, -29, -0.82, 36, 138);
  drawLeaf(198, -27, 0.74, 30, 112);
  drawLeaf(268, -27, -0.68, 28, 108);
  drawLeaf(294, -29, 0.62, 26, 98);
  drawLeaf(365, -40, -0.2, 22, 82);

  const berries: [number, number, number, number][] = [
    [148, -24, 13, 17],
    [166, -10, 12, 16],
    [135, -8, 11, 15],
    [242, -20, 11, 15],
    [258, -8, 10, 14],
  ];
  berries.forEach(([bx, by, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

export function drawKateLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  goldGrad: CanvasGradient | string,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(scale, scale);
  ctx.fillStyle = goldGrad;

  const drawK = (offsetX: number, offsetY: number, flipX: number, flipY: number) => {
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(flipX, flipY);
    ctx.fillRect(0, 0, 5.5, 40);
    ctx.beginPath();
    ctx.moveTo(5.5, 19);
    ctx.lineTo(29, 0);
    ctx.lineTo(36.5, 0);
    ctx.lineTo(11, 20.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5.5, 20);
    ctx.lineTo(11.5, 18.5);
    ctx.lineTo(37, 40);
    ctx.lineTo(28.5, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-3.5, 0, 12.5, 2.2);
    ctx.fillRect(-3.5, 37.8, 12.5, 2.2);
    ctx.fillRect(25, 0, 14, 2.2);
    ctx.fillRect(25, 37.8, 14, 2.2);
    ctx.restore();
  };

  drawK(-8, 0, -1, 1);
  drawK(8, 0, 1, 1);
  drawK(-8, 40, -1, 1);
  drawK(8, 40, 1, 1);
  ctx.restore();
}

function drawGoldenCoffeeBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale = 1,
  holeBg = '#113224',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const g = ctx.createLinearGradient(-16, -22, 16, 22);
  g.addColorStop(0, '#F4E3AD');
  g.addColorStop(0.55, '#D7B363');
  g.addColorStop(1, '#A47E35');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13.5, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = holeBg;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, -17);
  ctx.bezierCurveTo(6, -6, -6, 6, 1, 17);
  ctx.stroke();
  ctx.restore();
}

function drawLuckyKnot(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#A12726';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-14, -14, 28, 28);
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();

  const loops: [number, number, number][] = [
    [0, -24, 0],
    [0, 24, Math.PI],
    [-24, 0, -Math.PI / 2],
    [24, 0, Math.PI / 2],
  ];
  loops.forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = '#B8322E';
  ctx.beginPath();
  ctx.arc(0, -37, 5, 0, Math.PI * 2);
  ctx.arc(0, 37, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8F2120';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  ctx.lineTo(0, 56);
  ctx.stroke();
  ctx.restore();
}

function drawLineArtBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation = 0,
  petalFill = 'rgba(18,52,38,0.72)',
  strokeHex = '#E5CE90',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeHex;
  ctx.fillStyle = petalFill;
  ctx.lineWidth = 2;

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

  ctx.strokeStyle = '#F3E3B3';
  ctx.fillStyle = '#F3E3B3';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const r = radius * 0.36;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLineArtBud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size = 10,
  fill = 'rgba(18,52,38,0.85)',
  strokeHex = '#E5CE90',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.5, size * 0.48, size * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.35, 0);
  ctx.lineTo(0, -size * 0.15);
  ctx.lineTo(size * 0.35, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBlossomClusterOnArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  theme: FrameTheme,
): void {
  const strokeHex = theme.id === 'ivory' ? '#A67E33' : '#DFC37E';
  const petalFill = theme.id === 'ivory' ? 'rgba(244, 234, 210, 0.9)' : theme.holeBg;

  ctx.save();
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, startAngle, endAngle, false);
  ctx.stroke();

  const span = endAngle - startAngle;
  const p = (t: number, dr = 14) => {
    const a = startAngle + span * t;
    return {x: cx + Math.cos(a) * (r + dr), y: cy + Math.sin(a) * (r + dr), a};
  };

  const b1 = p(0.18, 12);
  const b1End = p(0.05, 58);
  ctx.beginPath();
  ctx.moveTo(b1.x, b1.y);
  ctx.lineTo(b1End.x, b1End.y);
  ctx.stroke();
  drawLineArtBud(ctx, b1End.x, b1End.y, b1End.a + Math.PI * 0.42, 11, petalFill, strokeHex);

  const b2 = p(0.55, 14);
  const b2End = p(0.68, 66);
  ctx.beginPath();
  ctx.moveTo(b2.x, b2.y);
  ctx.lineTo(b2End.x, b2End.y);
  ctx.stroke();
  drawLineArtBud(ctx, b2End.x, b2End.y, b2End.a + Math.PI * 0.55, 10, petalFill, strokeHex);

  const b3 = p(0.84, 12);
  const b3End = p(0.95, 50);
  ctx.beginPath();
  ctx.moveTo(b3.x, b3.y);
  ctx.lineTo(b3End.x, b3End.y);
  ctx.stroke();
  drawLineArtBud(ctx, b3End.x, b3End.y, b3End.a + Math.PI * 0.65, 9, petalFill, strokeHex);

  const f1 = p(0.32, 8);
  const f2 = p(0.52, -2);
  const f3 = p(0.72, 18);
  drawLineArtBlossom(ctx, f1.x, f1.y, 28, f1.a + 0.4, petalFill, strokeHex);
  drawLineArtBlossom(ctx, f2.x, f2.y, 21, f2.a + 1.1, petalFill, strokeHex);
  drawLineArtBlossom(ctx, f3.x, f3.y, 18, f3.a + 0.2, petalFill, strokeHex);

  const l1 = p(0.42, 34);
  ctx.save();
  ctx.translate(l1.x, l1.y);
  ctx.rotate(l1.a + 0.8);
  ctx.fillStyle = petalFill;
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(14, -10, 28, 0);
  ctx.quadraticCurveTo(14, 10, 0, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawTextSideSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  theme: FrameTheme,
): void {
  const strokeHex = theme.id === 'ivory' ? '#A67E33' : '#DFC37E';
  const petalFill = theme.id === 'ivory' ? 'rgba(244, 234, 210, 0.9)' : theme.holeBg;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(26, -12, 54, -22);
  ctx.stroke();

  const leaf = (lx: number, ly: number, la: number, lw: number, ll: number) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(la);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(ll * 0.25, -lw, ll * 0.75, -lw * 0.75, ll, 0);
    ctx.bezierCurveTo(ll * 0.75, lw * 0.75, ll * 0.25, lw, 0, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ll * 0.88, 0);
    ctx.stroke();
    ctx.restore();
  };

  leaf(14, -6, -1.05, 11, 42);
  leaf(26, -12, -0.35, 10, 38);
  leaf(20, -4, 0.45, 9, 34);
  drawLineArtBlossom(ctx, 42, -16, 12, 0.3, petalFill, strokeHex);
  drawLineArtBud(ctx, 74, 4, 0.7, 9, petalFill, strokeHex);
  ctx.restore();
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

export function buildDefaultOverlayCanvas(
  frameThemeId: string,
  texts: FrameTexts,
): HTMLCanvasElement {
  const theme = FRAME_THEMES.find((t) => t.id === frameThemeId) || FRAME_THEMES[0];
  const c = document.createElement('canvas');
  c.width = DESIGN_SIZE;
  c.height = DESIGN_SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const bgGrad = ctx.createLinearGradient(0, 0, DESIGN_SIZE, DESIGN_SIZE);
  bgGrad.addColorStop(0, theme.bg1);
  bgGrad.addColorStop(0.45, theme.bg2);
  bgGrad.addColorStop(1, theme.bg3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, DESIGN_SIZE, DESIGN_SIZE);

  const radGlow = ctx.createRadialGradient(CIRCLE_CX, CIRCLE_CY, 260, CIRCLE_CX, CIRCLE_CY, 680);
  radGlow.addColorStop(0, theme.glow);
  radGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, DESIGN_SIZE, DESIGN_SIZE);

  ctx.fillStyle = theme.wave;
  ctx.beginPath();
  ctx.moveTo(0, 650);
  ctx.bezierCurveTo(180, 560, 220, 740, 420, 790);
  ctx.lineTo(0, 920);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(DESIGN_SIZE, 440);
  ctx.bezierCurveTo(1040, 410, 980, 590, 860, 640);
  ctx.lineTo(DESIGN_SIZE, 640);
  ctx.closePath();
  ctx.fill();

  drawCoffeeBranchSilhouette(ctx, 1210, 65, 2.38, 1.08, theme);
  drawCoffeeBranchSilhouette(ctx, -15, 1145, -0.78, 1.05, theme);

  // Punch transparent circular cutout for camera/photo
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, PHOTO_CLIP_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const goldGrad = createGoldGradient(ctx, 210, 190, 990, 970);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, RING_INNER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, RING_OUTER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  const beanAngles = [-2.42, -2.14, 0.72, 1.0];
  ctx.fillStyle = theme.bg2;
  beanAngles.forEach((a) => {
    ctx.beginPath();
    ctx.arc(
      CIRCLE_CX + Math.cos(a) * RING_OUTER_RADIUS,
      CIRCLE_CY + Math.sin(a) * RING_OUTER_RADIUS,
      21,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });

  drawGoldenCoffeeBean(
    ctx,
    CIRCLE_CX + Math.cos(-2.42) * RING_OUTER_RADIUS,
    CIRCLE_CY + Math.sin(-2.42) * RING_OUTER_RADIUS,
    -0.45,
    0.96,
    theme.holeBg,
  );
  drawGoldenCoffeeBean(
    ctx,
    CIRCLE_CX + Math.cos(-2.14) * RING_OUTER_RADIUS,
    CIRCLE_CY + Math.sin(-2.14) * RING_OUTER_RADIUS,
    0.65,
    1.0,
    theme.holeBg,
  );
  drawGoldenCoffeeBean(
    ctx,
    CIRCLE_CX + Math.cos(0.72) * RING_OUTER_RADIUS,
    CIRCLE_CY + Math.sin(0.72) * RING_OUTER_RADIUS,
    -0.55,
    0.96,
    theme.holeBg,
  );
  drawGoldenCoffeeBean(
    ctx,
    CIRCLE_CX + Math.cos(1.0) * RING_OUTER_RADIUS,
    CIRCLE_CY + Math.sin(1.0) * RING_OUTER_RADIUS,
    0.48,
    1.0,
    theme.holeBg,
  );

  drawBlossomClusterOnArc(ctx, CIRCLE_CX, CIRCLE_CY, RING_OUTER_RADIUS, -1.08, -0.18, theme);
  drawBlossomClusterOnArc(ctx, CIRCLE_CX, CIRCLE_CY, RING_OUTER_RADIUS, 2.04, 2.94, theme);

  drawLuckyKnot(ctx, CIRCLE_CX - RING_INNER_RADIUS - 9, CIRCLE_CY, 0.88);
  drawLuckyKnot(ctx, CIRCLE_CX + RING_INNER_RADIUS + 9, CIRCLE_CY, 0.88);

  // Final clean alpha punch inside the inner gold ring so no blossom petal leaks into the photo hole
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(CIRCLE_CX, CIRCLE_CY, PHOTO_CLIP_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const logoGrad = createGoldGradient(ctx, 560, 38, 640, 120);
  drawKateLogo(ctx, CIRCLE_CX, 38, logoGrad);

  ctx.fillStyle = theme.textSub;
  ctx.font = '600 22px "Playfair Display", Georgia, serif';
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, (texts.brand || DEFAULT_TEXTS.brand).toUpperCase(), CIRCLE_CX, 148, 5);

  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.textSub;
  ctx.font = '400 32px "Playfair Display", Georgia, serif';
  drawTrackedText(ctx, (texts.sub || DEFAULT_TEXTS.sub).toUpperCase(), CIRCLE_CX, 1006, 2.5);

  const line1Text = (texts.line1 || DEFAULT_TEXTS.line1).toUpperCase();
  ctx.fillStyle = theme.textMain;
  ctx.font = '700 58px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1Text, CIRCLE_CX, 1072);

  const l1Half = Math.min(340, ctx.measureText(line1Text).width / 2 + 24);
  drawTextSideSprig(ctx, CIRCLE_CX - l1Half, 1076, -1, theme);
  drawTextSideSprig(ctx, CIRCLE_CX + l1Half, 1076, 1, theme);

  const line2Text = (texts.line2 || DEFAULT_TEXTS.line2).toUpperCase();
  ctx.fillStyle = theme.textMain;
  ctx.font = '700 50px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(line2Text, CIRCLE_CX, 1138);

  return c;
}

export type CustomCutoutMode = 'auto' | 'circle';

export interface CustomCutoutOptions {
  mode?: CustomCutoutMode;
  threshold: number;
  feather: number;
  circleRadius?: number;
  circleOffsetY?: number;
}

function punchGeometricCircleHole(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  feather: number,
): CustomHole {
  const f = Math.max(0, Math.min(20, feather));
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  if (f > 0) {
    const innerR = Math.max(10, radius - f);
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, radius + f);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + f, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return {cx, cy, r: radius};
}

export function processCustomFrame(
  img: HTMLImageElement,
  options: CustomCutoutOptions,
): {canvas: HTMLCanvasElement; hole: CustomHole; ok: boolean; methodUsed: 'alpha' | 'flood' | 'circle'} {
  const {
    mode = 'auto',
    threshold,
    feather,
    circleRadius = PHOTO_CLIP_RADIUS,
    circleOffsetY = CIRCLE_CY - DESIGN_SIZE / 2,
  } = options;

  const c = document.createElement('canvas');
  c.width = DESIGN_SIZE;
  c.height = DESIGN_SIZE;
  const ctx = c.getContext('2d', {willReadFrequently: true});
  const defaultHole: CustomHole = {
    cx: CIRCLE_CX,
    cy: DESIGN_SIZE / 2 + circleOffsetY,
    r: circleRadius,
  };
  if (!ctx) return {canvas: c, hole: defaultHole, ok: false, methodUsed: 'circle'};

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(DESIGN_SIZE / iw, DESIGN_SIZE / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (DESIGN_SIZE - dw) / 2, (DESIGN_SIZE - dh) / 2, dw, dh);

  // Explicit geometric circular cutout right through the center
  if (mode === 'circle') {
    const hole = punchGeometricCircleHole(
      ctx,
      CIRCLE_CX,
      DESIGN_SIZE / 2 + circleOffsetY,
      circleRadius,
      feather,
    );
    return {canvas: c, hole, ok: true, methodUsed: 'circle'};
  }

  const imgData = ctx.getImageData(0, 0, DESIGN_SIZE, DESIGN_SIZE);
  const data = imgData.data;
  const total = DESIGN_SIZE * DESIGN_SIZE;
  const centerX = Math.floor(DESIGN_SIZE / 2);
  const centerY = Math.floor(DESIGN_SIZE / 2 + circleOffsetY * 0.5);
  const centerIdx = centerY * DESIGN_SIZE + centerX;

  // 1. If the uploaded PNG already has a transparent center, preserve it & detect its hole bounds
  if (data[centerIdx * 4 + 3] < 32) {
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;
    queue[tail++] = centerIdx;
    visited[centerIdx] = 1;
    let minX = DESIGN_SIZE;
    let maxX = 0;
    let minY = DESIGN_SIZE;
    let maxY = 0;

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % DESIGN_SIZE;
      const cy = (curr - cx) / DESIGN_SIZE;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      if (cx > 0 && !visited[curr - 1] && data[(curr - 1) * 4 + 3] < 40) {
        visited[curr - 1] = 1;
        queue[tail++] = curr - 1;
      }
      if (cx < DESIGN_SIZE - 1 && !visited[curr + 1] && data[(curr + 1) * 4 + 3] < 40) {
        visited[curr + 1] = 1;
        queue[tail++] = curr + 1;
      }
      if (cy > 0 && !visited[curr - DESIGN_SIZE] && data[(curr - DESIGN_SIZE) * 4 + 3] < 40) {
        visited[curr - DESIGN_SIZE] = 1;
        queue[tail++] = curr - DESIGN_SIZE;
      }
      if (
        cy < DESIGN_SIZE - 1 &&
        !visited[curr + DESIGN_SIZE] &&
        data[(curr + DESIGN_SIZE) * 4 + 3] < 40
      ) {
        visited[curr + DESIGN_SIZE] = 1;
        queue[tail++] = curr + DESIGN_SIZE;
      }
    }

    const w = maxX - minX;
    const h = maxY - minY;
    if (w > 180 && h > 180 && w < DESIGN_SIZE * 0.96 && h < DESIGN_SIZE * 0.96) {
      return {
        canvas: c,
        hole: {cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, r: Math.max(w, h) / 2 + 4},
        ok: true,
        methodUsed: 'alpha',
      };
    }
  }

  // 2. Smart center-color flood fill (works for black, white, gray, or any solid-color center circle)
  const seedR = data[centerIdx * 4];
  const seedG = data[centerIdx * 4 + 1];
  const seedB = data[centerIdx * 4 + 2];
  const colorTolSq = Math.pow(Math.max(18, threshold * 2.1), 2);
  const visited = new Uint8Array(total);
  const matchesSeed = (idx: number) => {
    const p = idx * 4;
    const dr = data[p] - seedR;
    const dg = data[p + 1] - seedG;
    const db = data[p + 2] - seedB;
    return dr * dr + dg * dg + db * db <= colorTolSq;
  };

  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  queue[tail++] = centerIdx;
  visited[centerIdx] = 1;

  let minX = DESIGN_SIZE;
  let maxX = 0;
  let minY = DESIGN_SIZE;
  let maxY = 0;
  let touchedEdge = false;

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % DESIGN_SIZE;
    const cy = (curr - cx) / DESIGN_SIZE;
    if (cx === 0 || cy === 0 || cx === DESIGN_SIZE - 1 || cy === DESIGN_SIZE - 1) {
      touchedEdge = true;
    }
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;

    if (cx > 0 && !visited[curr - 1] && matchesSeed(curr - 1)) {
      visited[curr - 1] = 1;
      queue[tail++] = curr - 1;
    }
    if (cx < DESIGN_SIZE - 1 && !visited[curr + 1] && matchesSeed(curr + 1)) {
      visited[curr + 1] = 1;
      queue[tail++] = curr + 1;
    }
    if (cy > 0 && !visited[curr - DESIGN_SIZE] && matchesSeed(curr - DESIGN_SIZE)) {
      visited[curr - DESIGN_SIZE] = 1;
      queue[tail++] = curr - DESIGN_SIZE;
    }
    if (cy < DESIGN_SIZE - 1 && !visited[curr + DESIGN_SIZE] && matchesSeed(curr + DESIGN_SIZE)) {
      visited[curr + DESIGN_SIZE] = 1;
      queue[tail++] = curr + DESIGN_SIZE;
    }
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const validFloodHole =
    !touchedEdge && w > 200 && h > 200 && w < DESIGN_SIZE * 0.94 && h < DESIGN_SIZE * 0.94;

  if (!validFloodHole) {
    // Clean geometric circular center cutout fallback so the center is ALWAYS hollowed out
    const hole = punchGeometricCircleHole(
      ctx,
      CIRCLE_CX,
      DESIGN_SIZE / 2 + circleOffsetY,
      circleRadius,
      feather,
    );
    return {canvas: c, hole, ok: true, methodUsed: 'circle'};
  }

  // Apply transparent alpha to the flood-filled center
  for (let i = 0; i < tail; i++) {
    data[queue[i] * 4 + 3] = 0;
  }

  // Feather perimeter pixels smoothly
  if (feather > 0) {
    const softBand = Math.max(36, threshold * 1.4);
    for (
      let y = Math.max(feather, minY - feather);
      y <= Math.min(DESIGN_SIZE - 1 - feather, maxY + feather);
      y++
    ) {
      for (
        let x = Math.max(feather, minX - feather);
        x <= Math.min(DESIGN_SIZE - 1 - feather, maxX + feather);
        x++
      ) {
        const idx = y * DESIGN_SIZE + x;
        if (visited[idx]) continue;
        let near = false;
        for (let d = 1; d <= feather; d++) {
          if (
            visited[idx - d] ||
            visited[idx + d] ||
            visited[idx - d * DESIGN_SIZE] ||
            visited[idx + d * DESIGN_SIZE]
          ) {
            near = true;
            break;
          }
        }
        if (near) {
          const p = idx * 4;
          const dist = Math.hypot(data[p] - seedR, data[p + 1] - seedG, data[p + 2] - seedB);
          const edgeDist = dist - Math.sqrt(colorTolSq);
          if (edgeDist < softBand) {
            data[p + 3] = Math.round(data[p + 3] * Math.max(0.15, Math.max(0, edgeDist) / softBand));
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const hole: CustomHole = {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    r: Math.max(w, h) / 2 + 4,
  };
  return {canvas: c, hole, ok: true, methodUsed: 'flood'};
}

export function drawFaceGuideOverlay(ctx: CanvasRenderingContext2D, hole: CustomHole): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(hole.cx, hole.cy, hole.r, 0, Math.PI * 2);
  ctx.clip();

  ctx.strokeStyle = 'rgba(243, 229, 190, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  for (const frac of [-1 / 3, 1 / 3]) {
    const ox = hole.cx + hole.r * frac;
    const oy = hole.cy + hole.r * frac;
    ctx.beginPath();
    ctx.moveTo(ox, hole.cy - hole.r);
    ctx.lineTo(ox, hole.cy + hole.r);
    ctx.moveTo(hole.cx - hole.r, oy);
    ctx.lineTo(hole.cx + hole.r, oy);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(216, 184, 114, 0.65)';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.ellipse(hole.cx, hole.cy - hole.r * 0.05, hole.r * 0.36, hole.r * 0.48, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
