import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Camera,
  Circle,
  Download,
  Eye,
  FlipHorizontal2,
  Grid3x3,
  Image as ImageIcon,
  LayoutList,
  RefreshCw,
  Rows3,
  Rows4,
  Search,
  Share2,
  Smartphone,
  Square,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {ControlDeck} from './components/ControlDeck';
import {InstallModal} from './components/InstallModal';
import {SaveModal} from './components/SaveModal';
import {StripSlotTray} from './components/StripSlotTray';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {usePWAInstall} from './hooks/usePWAInstall';
import {
  downscaleImageIfNeeded,
  ensureFontsLoaded,
  getCameraPermissionState,
  isBlobOrigin,
  isCameraPolicyAllowed,
  isIOS,
  isInAppWebView,
  isInIframe,
  isMobileLike,
  triggerHaptic,
} from './lib/device';
import {
  buildDefaultOverlayCanvas,
  CustomCutoutMode,
  drawFaceGuideOverlay,
  processCustomFrame,
} from './lib/frameRenderer';
import {
  applyPixelFiltersToCanvas,
  buildCssFilterString,
  detectCanvasFilterSupport,
  getFilterKey,
} from './lib/imageFilters';
import {playCountdownBeep, playShutterSound, unlockAudio} from './lib/sound';
import {getStripHeight, renderPhotoStrip, StripSlotSource} from './lib/stripRenderer';
import {
  BoothLayoutMode,
  CIRCLE_CX,
  CIRCLE_CY,
  CameraBlockReason,
  ColorAdjustState,
  ControlTab,
  CustomHole,
  DEFAULT_TEXTS,
  DESIGN_SIZE,
  FILTERS,
  FRAME_THEMES,
  FrameMode,
  FrameTexts,
  GalleryItem,
  PHOTO_CLIP_RADIUS,
  PhotoboothMode,
  RING_OUTER_RADIUS,
  STORAGE_KEY,
  STRIP_WIDTH,
  ToastKind,
  ToastMessage,
  TransformState,
} from './types/photobooth';

interface SavedPrefs {
  soundEnabled?: boolean;
  timerSeconds?: number;
  filterId?: string;
  frameThemeId?: string;
  focusCircleView?: boolean;
  showFaceGuide?: boolean;
  texts?: Partial<FrameTexts>;
}

function loadSavedPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPrefs;
  } catch {
    return {};
  }
}

function createThumbDataUrl(source: HTMLImageElement | HTMLCanvasElement): string {
  const thumb = document.createElement('canvas');
  thumb.width = 240;
  thumb.height = 180;
  const ctx = thumb.getContext('2d');
  if (!ctx) return '';
  const sw = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  if (!sw || !sh) return '';
  const scale = Math.max(thumb.width / sw, thumb.height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, (thumb.width - dw) / 2, (thumb.height - dh) / 2, dw, dh);
  return thumb.toDataURL('image/jpeg', 0.8);
}

export default function App() {
  const initialPrefs = useRef<SavedPrefs>(loadSavedPrefs()).current;

  // Layout mode: circular 1:1 or 3/4-shot vertical photo strip
  const [layoutMode, setLayoutMode] = useState<BoothLayoutMode>('single');
  const [stripView, setStripView] = useState<'strip' | 'camera'>('strip');
  const [stripCircleCutout, setStripCircleCutout] = useState<boolean>(true);
  const [stripPreviews, setStripPreviews] = useState<(string | null)[]>([null, null, null, null]);
  const [activeSequenceSlot, setActiveSequenceSlot] = useState<number | null>(null);
  const [isSequencing, setIsSequencing] = useState<boolean>(false);
  const [sequenceStatusText, setSequenceStatusText] = useState<string | null>(null);

  // Core UI state
  const [mode, setMode] = useState<PhotoboothMode>('empty');
  const [activeTab, setActiveTab] = useState<ControlTab>('adjust');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrorCamera, setMirrorCamera] = useState<boolean>(true);
  const [timerSeconds, setTimerSeconds] = useState<number>(
    [0, 3, 5].includes(initialPrefs.timerSeconds ?? -1) ? (initialPrefs.timerSeconds as number) : 0,
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    typeof initialPrefs.soundEnabled === 'boolean' ? initialPrefs.soundEnabled : true,
  );

  // Transform & color controls
  const [transform, setTransform] = useState<TransformState>({
    panX: 0,
    panY: 0,
    zoom: 1,
    rotate: 0,
  });
  const [color, setColor] = useState<ColorAdjustState>({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    filterId:
      typeof initialPrefs.filterId === 'string' &&
      FILTERS.some((f) => f.id === initialPrefs.filterId)
        ? initialPrefs.filterId
        : 'normal',
  });

  // Frame & text controls
  const [frameMode, setFrameMode] = useState<FrameMode>('default');
  const [frameThemeId, setFrameThemeId] = useState<string>(
    typeof initialPrefs.frameThemeId === 'string' &&
      FRAME_THEMES.some((t) => t.id === initialPrefs.frameThemeId)
      ? initialPrefs.frameThemeId
      : 'emerald',
  );
  const [texts, setTexts] = useState<FrameTexts>({
    brand: String(initialPrefs.texts?.brand || DEFAULT_TEXTS.brand).slice(0, 28),
    sub: String(initialPrefs.texts?.sub || DEFAULT_TEXTS.sub).slice(0, 36),
    line1: String(initialPrefs.texts?.line1 || DEFAULT_TEXTS.line1).slice(0, 32),
    line2: String(initialPrefs.texts?.line2 || DEFAULT_TEXTS.line2).slice(0, 36),
  });
  const [customFrameStatus, setCustomFrameStatus] = useState<string>(
    'Chưa tải khung tùy chỉnh nào.',
  );
  const [customCutoutMode, setCustomCutoutMode] = useState<CustomCutoutMode>('auto');
  const [blackThreshold, setBlackThreshold] = useState<number>(32);
  const [edgeFeather, setEdgeFeather] = useState<number>(3);
  const [customCircleRadius, setCustomCircleRadius] = useState<number>(PHOTO_CLIP_RADIUS);
  const [customCircleOffsetY, setCustomCircleOffsetY] = useState<number>(
    CIRCLE_CY - DESIGN_SIZE / 2,
  );

  // View helpers
  const [focusCircleView, setFocusCircleView] = useState<boolean>(false);
  const [ghostFrame, setGhostFrame] = useState<boolean>(false);
  const [showFaceGuide, setShowFaceGuide] = useState<boolean>(
    typeof initialPrefs.showFaceGuide === 'boolean' ? initialPrefs.showFaceGuide : false,
  );

  // Camera fallback & WebView banners
  const [liveCameraBlocked, setLiveCameraBlocked] = useState<boolean>(false);
  const [cameraBlockReason, setCameraBlockReason] = useState<CameraBlockReason>(null);
  const [showFallbackBanner, setShowFallbackBanner] = useState<boolean>(false);
  const [showInAppTip, setShowInAppTip] = useState<boolean>(() => isInAppWebView());

  // Transient stage UI
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [gestureHintVisible, setGestureHintVisible] = useState<boolean>(false);
  const [isDraggingStage, setIsDraggingStage] = useState<boolean>(false);
  const [isDropActive, setIsDropActive] = useState<boolean>(false);

  // Export, gallery, modals & toasts
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [saveModalData, setSaveModalData] = useState<{
    isOpen: boolean;
    blob: Blob | null;
    url: string | null;
    filename: string;
    title: string;
    isTransparentTemplate: boolean;
  }>({
    isOpen: false,
    blob: null,
    url: null,
    filename: 'kate-coffee-tet-2027.png',
    title: 'Ảnh Kate Coffee 1200×1200',
    isTransparentTemplate: false,
  });
  const [installModalOpen, setInstallModalOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // PWA & Connectivity hooks
  const {
    canNativePrompt,
    isInstalled,
    isIOS: isIOSDevice,
    isAndroid: isAndroidDevice,
    promptNativeInstall,
  } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // DOM refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stripCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const photoUploadRef = useRef<HTMLInputElement | null>(null);
  const stripSlotUploadRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraRef = useRef<HTMLInputElement | null>(null);
  const customFrameInputRef = useRef<HTMLInputElement | null>(null);

  // Mutable engine refs
  const streamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const photoSourceRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(null);
  const stripSlotsRef = useRef<StripSlotSource[]>([null, null, null, null]);
  const pendingSlotUploadIndexRef = useRef<number | null>(null);
  const filteredCacheRef = useRef<{key: string; canvas: HTMLCanvasElement} | null>(null);
  const stripPixelCacheRef = useRef<Map<object, {key: string; canvas: HTMLCanvasElement}>>(
    new Map(),
  );
  const defaultOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const customFrameRawRef = useRef<HTMLImageElement | null>(null);
  const customOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const customHoleRef = useRef<CustomHole>({
    cx: CIRCLE_CX,
    cy: CIRCLE_CY,
    r: PHOTO_CLIP_RADIUS,
  });
  const isCountingDownRef = useRef<boolean>(false);
  const countdownTimerRef = useRef<number | null>(null);
  const sequenceCancelledRef = useRef<boolean>(false);
  const gestureHintTimerRef = useRef<number | null>(null);
  const galleryRef = useRef<GalleryItem[]>([]);
  const lastExportRef = useRef<{
    blob: Blob | null;
    url: string | null;
    filename: string;
    title: string;
  }>({
    blob: null,
    url: null,
    filename: 'kate-coffee-tet-2027.png',
    title: 'Ảnh Kate Coffee 1200×1200',
  });
  const dragCounterRef = useRef<number>(0);

  const isStripMode = layoutMode !== 'single';
  const stripSlotCount: 3 | 4 = layoutMode === 'strip-4' ? 4 : 3;

  // Snapshot of render-critical state in a ref for RAF & gestures
  const renderStateRef = useRef({
    layoutMode,
    stripView,
    stripCircleCutout,
    activeSequenceSlot,
    mode,
    mirrorCamera,
    transform,
    color,
    frameMode,
    frameThemeId,
    texts,
    focusCircleView,
    ghostFrame,
    showFaceGuide,
    soundEnabled,
    timerSeconds,
    facingMode,
    liveCameraBlocked,
  });

  renderStateRef.current = {
    layoutMode,
    stripView,
    stripCircleCutout,
    activeSequenceSlot,
    mode,
    mirrorCamera,
    transform,
    color,
    frameMode,
    frameThemeId,
    texts,
    focusCircleView,
    ghostFrame,
    showFaceGuide,
    soundEnabled,
    timerSeconds,
    facingMode,
    liveCameraBlocked,
  };

  // Toast helper
  const showToast = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), {id, message, kind}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3100);
  }, []);

  // Persist user preferences to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          soundEnabled,
          timerSeconds,
          filterId: color.filterId,
          frameThemeId,
          focusCircleView,
          showFaceGuide,
          texts,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }, [soundEnabled, timerSeconds, color.filterId, frameThemeId, focusCircleView, showFaceGuide, texts]);

  // Ensure iOS WebKit gets webkit-playsinline attribute
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.setAttribute('webkit-playsinline', 'true');
    }
  }, []);

  const getCurrentHole = useCallback((): CustomHole => {
    const st = renderStateRef.current;
    if (st.frameMode === 'custom' && customOverlayRef.current) {
      return customHoleRef.current;
    }
    return {cx: CIRCLE_CX, cy: CIRCLE_CY, r: PHOTO_CLIP_RADIUS};
  }, []);

  const getPreviewViewport = useCallback(
    (isExport = false) => {
      const hole = getCurrentHole();
      if (!isExport && renderStateRef.current.focusCircleView) {
        const isDefault =
          renderStateRef.current.frameMode === 'default' || !customOverlayRef.current;
        const size = isDefault ? (RING_OUTER_RADIUS + 8) * 2 : (hole.r + 12) * 2;
        return {x: hole.cx - size / 2, y: hole.cy - size / 2, size};
      }
      return {x: 0, y: 0, size: DESIGN_SIZE};
    },
    [getCurrentHole],
  );

  const getEffectivePhotoSource = useCallback((): HTMLImageElement | HTMLCanvasElement | null => {
    const src = photoSourceRef.current;
    if (!src) return null;
    if (detectCanvasFilterSupport()) return src;
    const key = getFilterKey(renderStateRef.current.color);
    if (filteredCacheRef.current && filteredCacheRef.current.key === key) {
      return filteredCacheRef.current.canvas;
    }
    const processed = applyPixelFiltersToCanvas(src, renderStateRef.current.color);
    filteredCacheRef.current = {key, canvas: processed};
    return processed;
  }, []);

  // Render live camera into 680x450 strip viewfinder when framing strip shots
  const renderStripCameraViewfinder = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const st = renderStateRef.current;
      const videoEl = videoRef.current;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0D261D';
      ctx.fillRect(0, 0, width, height);

      if (videoEl && videoEl.readyState >= 2) {
        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        if (vw && vh) {
          const scale = Math.max(width / vw, height / vh);
          const dw = vw * scale;
          const dh = vh * scale;
          const useNativeFilter = detectCanvasFilterSupport();

          ctx.save();
          ctx.translate(width / 2, height / 2);
          if (st.mirrorCamera) ctx.scale(-1, 1);
          if (useNativeFilter) {
            ctx.filter = buildCssFilterString(st.color);
          }
          ctx.drawImage(videoEl, -dw / 2, -dh / 2, dw, dh);
          ctx.filter = 'none';

          const preset = FILTERS.find((f) => f.id === st.color.filterId);
          if (preset && preset.tint) {
            ctx.fillStyle = preset.tint;
            ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
          }
          if (!useNativeFilter && st.color.brightness > 100) {
            const alpha = Math.min(0.32, ((st.color.brightness - 100) / 60) * 0.25);
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
          }
          ctx.restore();
        }
      }

      // Guide grid & circular/rectangular viewfinder frame marks
      if (st.stripCircleCutout) {
        const cx = width / 2;
        const cy = height / 2;
        const r = Math.min(width, height) / 2;

        if (st.showFaceGuide) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
          ctx.clip();
          ctx.strokeStyle = 'rgba(243, 229, 190, 0.32)';
          ctx.lineWidth = Math.max(1.5, width * 0.002);
          ctx.setLineDash([8, 8]);
          for (const frac of [-1 / 3, 1 / 3]) {
            ctx.beginPath();
            ctx.moveTo(cx + r * frac, 0);
            ctx.lineTo(cx + r * frac, height);
            ctx.moveTo(0, cy + r * frac);
            ctx.lineTo(width, cy + r * frac);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(216, 184, 114, 0.65)';
          ctx.lineWidth = Math.max(2, width * 0.003);
          ctx.beginPath();
          ctx.ellipse(cx, cy - r * 0.04, r * 0.34, r * 0.46, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Signature double gold circular camera lens rings
        ctx.strokeStyle = 'rgba(216, 184, 114, 0.92)';
        ctx.lineWidth = Math.max(3, width * 0.006);
        ctx.beginPath();
        ctx.arc(cx, cy, r - width * 0.018, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(243, 229, 190, 0.5)';
        ctx.lineWidth = Math.max(1.4, width * 0.0024);
        ctx.beginPath();
        ctx.arc(cx, cy, r - width * 0.036, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        if (st.showFaceGuide) {
          ctx.strokeStyle = 'rgba(243, 229, 190, 0.32)';
          ctx.lineWidth = Math.max(1.5, width * 0.002);
          ctx.setLineDash([8, 8]);
          for (const frac of [1 / 3, 2 / 3]) {
            ctx.beginPath();
            ctx.moveTo(width * frac, 0);
            ctx.lineTo(width * frac, height);
            ctx.moveTo(0, height * frac);
            ctx.lineTo(width, height * frac);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }

        const inset = Math.round(width * 0.04);
        const leg = Math.round(width * 0.06);
        ctx.strokeStyle = 'rgba(216, 184, 114, 0.85)';
        ctx.lineWidth = Math.max(2.5, width * 0.0045);
        ctx.lineCap = 'round';
        const corners: [number, number, number, number][] = [
          [inset, inset, 1, 1],
          [width - inset, inset, -1, 1],
          [inset, height - inset, 1, -1],
          [width - inset, height - inset, -1, -1],
        ];
        corners.forEach(([cx, cy, dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy + dy * leg);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx + dx * leg, cy);
          ctx.stroke();
        });
      }

      ctx.restore();
    },
    [],
  );

  const renderComposite = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, isExport = false) => {
      const st = renderStateRef.current;
      const vp = getPreviewViewport(isExport);
      const scaleToCanvas = width / vp.size;
      const hole = getCurrentHole();
      const videoEl = videoRef.current;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Keep canvas transparent so the hollowed-out center has genuine alpha = 0
      ctx.clearRect(0, 0, width, height);

      ctx.scale(scaleToCanvas, scaleToCanvas);
      ctx.translate(-vp.x, -vp.y);

      const hasLiveVideo = st.mode === 'live' && videoEl && videoEl.readyState >= 2;
      const hasPhoto = st.mode === 'photo' && photoSourceRef.current;
      const clipToCircle = isExport || !st.ghostFrame;

      // Only draw an inner backing inside the hole when a photo or live camera is present
      if (hasLiveVideo || hasPhoto) {
        const innerBg = ctx.createRadialGradient(hole.cx, hole.cy, 40, hole.cx, hole.cy, hole.r + 8);
        innerBg.addColorStop(0, '#1B3E31');
        innerBg.addColorStop(1, '#0E261C');
        ctx.fillStyle = innerBg;
        ctx.beginPath();
        ctx.arc(hole.cx, hole.cy, hole.r + 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (hasLiveVideo || hasPhoto) {
        const isVideo = Boolean(hasLiveVideo);
        const actualSource = isVideo ? videoEl : getEffectivePhotoSource();
        if (actualSource) {
          const sw = isVideo
            ? (actualSource as HTMLVideoElement).videoWidth
            : actualSource instanceof HTMLImageElement
              ? actualSource.naturalWidth || actualSource.width
              : actualSource.width;
          const sh = isVideo
            ? (actualSource as HTMLVideoElement).videoHeight
            : actualSource instanceof HTMLImageElement
              ? actualSource.naturalHeight || actualSource.height
              : actualSource.height;

          if (sw && sh) {
            const coverDiameter = hole.r * 2 + 12;
            const baseScale = Math.max(coverDiameter / sw, coverDiameter / sh);
            const drawW = sw * baseScale * st.transform.zoom;
            const drawH = sh * baseScale * st.transform.zoom;
            const useNativeFilter = detectCanvasFilterSupport();

            ctx.save();
            if (clipToCircle) {
              ctx.beginPath();
              ctx.arc(hole.cx, hole.cy, hole.r + 3, 0, Math.PI * 2);
              ctx.clip();
            }

            ctx.translate(hole.cx + st.transform.panX, hole.cy + st.transform.panY);
            ctx.rotate((st.transform.rotate * Math.PI) / 180);
            if (st.mirrorCamera) ctx.scale(-1, 1);

            if (useNativeFilter) {
              ctx.filter = buildCssFilterString(st.color);
            }
            ctx.drawImage(actualSource, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = 'none';

            const preset = FILTERS.find((f) => f.id === st.color.filterId);
            if (preset && preset.tint) {
              ctx.fillStyle = preset.tint;
              ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
            }

            if (isVideo && !useNativeFilter && st.color.brightness > 100) {
              const alpha = Math.min(0.32, ((st.color.brightness - 100) / 60) * 0.25);
              ctx.fillStyle = `rgba(255,255,255,${alpha})`;
              ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
            }
            ctx.restore();
          }
        }
      }

      const overlay =
        st.frameMode === 'custom' && customOverlayRef.current
          ? customOverlayRef.current
          : defaultOverlayRef.current || buildDefaultOverlayCanvas(st.frameThemeId, st.texts);

      if (!defaultOverlayRef.current && st.frameMode === 'default') {
        defaultOverlayRef.current = overlay;
      }

      ctx.save();
      if (!isExport && st.ghostFrame) ctx.globalAlpha = 0.36;
      ctx.drawImage(overlay, 0, 0, DESIGN_SIZE, DESIGN_SIZE);
      ctx.restore();

      if (!isExport && st.showFaceGuide) {
        drawFaceGuideOverlay(ctx, hole);
      }
      ctx.restore();
    },
    [getCurrentHole, getEffectivePhotoSource, getPreviewViewport],
  );

  const drawStripCanvas = useCallback(() => {
    const st = renderStateRef.current;
    if (st.layoutMode === 'single') return;
    const canvas = stripCanvasRef.current;
    if (!canvas) return;
    const count: 3 | 4 = st.layoutMode === 'strip-4' ? 4 : 3;
    const targetH = getStripHeight(count);
    if (canvas.width !== STRIP_WIDTH || canvas.height !== targetH) {
      canvas.width = STRIP_WIDTH;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const slots = stripSlotsRef.current.slice(0, count);
    const liveSlot =
      st.mode === 'live'
        ? st.activeSequenceSlot !== null
          ? st.activeSequenceSlot
          : slots.findIndex((s) => s === null)
        : null;

    renderPhotoStrip(ctx, {
      slotCount: count,
      slots,
      frameThemeId: st.frameThemeId,
      texts: st.texts,
      color: st.color,
      slotShape: st.stripCircleCutout ? 'circle' : 'rect',
      transparentEmptySlots: true,
      liveVideo: st.mode === 'live' ? videoRef.current : null,
      activeLiveSlotIndex: liveSlot !== null && liveSlot >= 0 ? liveSlot : null,
      mirrorLive: st.mirrorCamera,
      pixelCache: stripPixelCacheRef.current,
      isExport: false,
    });
  }, []);

  const drawPreviewOnce = useCallback(() => {
    const st = renderStateRef.current;

    if (st.layoutMode !== 'single') {
      if (st.stripView === 'camera' && st.mode === 'live') {
        const canvas = previewCanvasRef.current;
        const wrapper = stageWrapperRef.current;
        if (!canvas || !wrapper) return;
        const rect = wrapper.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) renderStripCameraViewfinder(ctx, canvas.width, canvas.height);
      } else {
        drawStripCanvas();
      }
      return;
    }

    const canvas = previewCanvasRef.current;
    const wrapper = stageWrapperRef.current;
    if (!canvas || !wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderComposite(ctx, canvas.width, canvas.height, false);
  }, [drawStripCanvas, renderComposite, renderStripCameraViewfinder]);

  const stopLiveLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const startLiveLoop = useCallback(() => {
    stopLiveLoop();
    const tick = () => {
      if (renderStateRef.current.mode !== 'live') return;
      drawPreviewOnce();
      rafIdRef.current = requestAnimationFrame(tick);
    };
    rafIdRef.current = requestAnimationFrame(tick);
  }, [drawPreviewOnce, stopLiveLoop]);

  const cancelActiveCountdownOrSequence = useCallback(() => {
    sequenceCancelledRef.current = true;
    if (countdownTimerRef.current !== null) {
      window.clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    isCountingDownRef.current = false;
    setCountdownValue(null);
    setIsSequencing(false);
    setActiveSequenceSlot(null);
    setSequenceStatusText(null);
  }, []);

  const stopCameraStream = useCallback(() => {
    stopLiveLoop();
    cancelActiveCountdownOrSequence();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [cancelActiveCountdownOrSequence, stopLiveLoop]);

  const flashGestureHint = useCallback(() => {
    setGestureHintVisible(true);
    if (gestureHintTimerRef.current !== null) {
      window.clearTimeout(gestureHintTimerRef.current);
    }
    gestureHintTimerRef.current = window.setTimeout(() => {
      setGestureHintVisible(false);
    }, 3000);
  }, []);

  const resetTransform = useCallback(() => {
    const next: TransformState = {panX: 0, panY: 0, zoom: 1, rotate: 0};
    renderStateRef.current.transform = next;
    setTransform(next);
  }, []);

  // Rebuild default overlay when theme or text changes
  useEffect(() => {
    defaultOverlayRef.current = buildDefaultOverlayCanvas(frameThemeId, texts);
    drawPreviewOnce();
  }, [frameThemeId, texts, drawPreviewOnce]);

  // Live-update custom frame cutout whenever geometric circle sliders or cutout mode change
  useEffect(() => {
    if (!customFrameRawRef.current || frameMode !== 'custom') return;
    const result = processCustomFrame(customFrameRawRef.current, {
      mode: customCutoutMode,
      threshold: blackThreshold,
      feather: edgeFeather,
      circleRadius: customCircleRadius,
      circleOffsetY: customCircleOffsetY,
    });
    customOverlayRef.current = result.canvas;
    customHoleRef.current = result.hole;
    drawPreviewOnce();
  }, [
    frameMode,
    customCutoutMode,
    blackThreshold,
    edgeFeather,
    customCircleRadius,
    customCircleOffsetY,
    drawPreviewOnce,
  ]);

  // Redraw preview whenever reactive visual settings change
  useEffect(() => {
    if (mode !== 'live' || (isStripMode && stripView === 'strip')) {
      drawPreviewOnce();
    }
  }, [
    layoutMode,
    stripView,
    stripCircleCutout,
    stripPreviews,
    mode,
    mirrorCamera,
    transform,
    color,
    frameMode,
    focusCircleView,
    ghostFrame,
    showFaceGuide,
    isStripMode,
    drawPreviewOnce,
  ]);

  // Initial mount: fonts, ResizeObserver, camera policy precheck, cleanup
  useEffect(() => {
    detectCanvasFilterSupport();
    defaultOverlayRef.current = buildDefaultOverlayCanvas(
      renderStateRef.current.frameThemeId,
      renderStateRef.current.texts,
    );
    drawPreviewOnce();

    void ensureFontsLoaded().then(() => {
      defaultOverlayRef.current = buildDefaultOverlayCanvas(
        renderStateRef.current.frameThemeId,
        renderStateRef.current.texts,
      );
      drawPreviewOnce();
    });

    const precheckCamera = async () => {
      if (isCameraPolicyAllowed() === false) {
        setLiveCameraBlocked(true);
        setCameraBlockReason('iframe');
      } else if (isBlobOrigin() || isInIframe()) {
        const perm = await getCameraPermissionState();
        if (perm === 'denied') {
          setLiveCameraBlocked(true);
          setCameraBlockReason('iframe');
        }
      }
    };
    void precheckCamera();

    const wrapper = stageWrapperRef.current;
    let observer: ResizeObserver | null = null;
    const onResize = () => {
      if (renderStateRef.current.mode !== 'live') drawPreviewOnce();
    };
    if (wrapper && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(onResize);
      observer.observe(wrapper);
    } else {
      window.addEventListener('resize', onResize);
    }

    const onPageHide = () => stopCameraStream();
    window.addEventListener('pagehide', onPageHide);

    return () => {
      stopCameraStream();
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', onResize);
      window.removeEventListener('pagehide', onPageHide);
      if (gestureHintTimerRef.current !== null) {
        window.clearTimeout(gestureHintTimerRef.current);
      }
      galleryRef.current.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
    };
  }, [drawPreviewOnce, stopCameraStream]);

  // Export helpers
  const createExportBlob = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const st = renderStateRef.current;
      if (st.layoutMode !== 'single') {
        const count: 3 | 4 = st.layoutMode === 'strip-4' ? 4 : 3;
        const out = document.createElement('canvas');
        out.width = STRIP_WIDTH;
        out.height = getStripHeight(count);
        const ctx = out.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        renderPhotoStrip(ctx, {
          slotCount: count,
          slots: stripSlotsRef.current.slice(0, count),
          frameThemeId: st.frameThemeId,
          texts: st.texts,
          color: st.color,
          slotShape: st.stripCircleCutout ? 'circle' : 'rect',
          pixelCache: stripPixelCacheRef.current,
          isExport: true,
        });
        out.toBlob((blob) => resolve(blob), 'image/png', 1.0);
        return;
      }

      const out = document.createElement('canvas');
      out.width = DESIGN_SIZE;
      out.height = DESIGN_SIZE;
      const ctx = out.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      renderComposite(ctx, DESIGN_SIZE, DESIGN_SIZE, true);
      out.toBlob((blob) => resolve(blob), 'image/png', 1.0);
    });
  }, [renderComposite]);

  const prepareExport = useCallback(async (): Promise<{
    item: GalleryItem;
    title: string;
  } | null> => {
    const st = renderStateRef.current;
    const videoEl = videoRef.current;

    if (st.layoutMode !== 'single') {
      const count: 3 | 4 = st.layoutMode === 'strip-4' ? 4 : 3;
      const filled = stripSlotsRef.current.slice(0, count).filter((s) => s !== null).length;
      if (filled === 0) {
        showToast(`Hãy chụp hoặc chọn ít nhất 1 ảnh cho dải ${count} tấm trước nhé!`, 'warn');
        return null;
      }
      const blob = await createExportBlob();
      if (!blob) {
        showToast('Không thể tạo dải ảnh. Vui lòng thử lại.', 'error');
        return null;
      }
      const stamp = new Date().toISOString().replace(/[:.T-]/g, '').slice(0, 14);
      const filename = `kate-coffee-strip-${count}-tet-2027-${stamp}.png`;
      const url = URL.createObjectURL(blob);
      const title = `Dải Ảnh Kate Coffee (${count} Tấm)`;
      lastExportRef.current = {blob, url, filename, title};
      return {
        item: {id: `${Date.now()}-${Math.random()}`, blob, url, filename},
        title,
      };
    }

    const hasContent =
      (st.mode === 'live' && videoEl && videoEl.readyState >= 2) ||
      (st.mode === 'photo' && photoSourceRef.current);

    if (!hasContent) {
      showToast('Hãy mở Camera hoặc chọn ảnh trước khi lưu nhé!', 'warn');
      return null;
    }

    const blob = await createExportBlob();
    if (!blob) {
      showToast('Không thể tạo ảnh. Vui lòng thử lại.', 'error');
      return null;
    }

    const stamp = new Date().toISOString().replace(/[:.T-]/g, '').slice(0, 14);
    const filename = `kate-coffee-tet-2027-${stamp}.png`;
    const url = URL.createObjectURL(blob);
    const title = 'Ảnh Kate Coffee 1200×1200';
    lastExportRef.current = {blob, url, filename, title};
    return {
      item: {id: `${Date.now()}-${Math.random()}`, blob, url, filename},
      title,
    };
  }, [createExportBlob, showToast]);

  const pushToGallery = useCallback((item: GalleryItem) => {
    setGallery((prev) => {
      const next = [item, ...prev];
      if (next.length > 12) {
        const removed = next.pop();
        if (removed && removed.url) URL.revokeObjectURL(removed.url);
      }
      galleryRef.current = next;
      return next;
    });
  }, []);

  // Export hollow transparent PNG frame (alpha = 0 in the center cutout)
  const createTransparentFrameBlob = useCallback((): Promise<{
    blob: Blob | null;
    filename: string;
    title: string;
  }> => {
    return new Promise((resolve) => {
      const st = renderStateRef.current;
      const stamp = new Date().toISOString().replace(/[:.T-]/g, '').slice(0, 14);

      if (st.layoutMode !== 'single') {
        const count: 3 | 4 = st.layoutMode === 'strip-4' ? 4 : 3;
        const out = document.createElement('canvas');
        out.width = STRIP_WIDTH;
        out.height = getStripHeight(count);
        const ctx = out.getContext('2d');
        if (!ctx) {
          resolve({blob: null, filename: '', title: ''});
          return;
        }
        renderPhotoStrip(ctx, {
          slotCount: count,
          slots: [null, null, null, null],
          frameThemeId: st.frameThemeId,
          texts: st.texts,
          color: st.color,
          slotShape: st.stripCircleCutout ? 'circle' : 'rect',
          transparentEmptySlots: true,
          isExport: true,
        });
        out.toBlob(
          (blob) =>
            resolve({
              blob,
              filename: `kate-coffee-khung-rong-strip-${count}-${stamp}.png`,
              title: `Khung Rỗng Trong Suốt (${count} Ô Ảnh)`,
            }),
          'image/png',
          1.0,
        );
        return;
      }

      const overlay =
        st.frameMode === 'custom' && customOverlayRef.current
          ? customOverlayRef.current
          : defaultOverlayRef.current || buildDefaultOverlayCanvas(st.frameThemeId, st.texts);

      overlay.toBlob(
        (blob) =>
          resolve({
            blob,
            filename: `kate-coffee-khung-rong-1200x1200-${stamp}.png`,
            title: 'Khung Khoét Rỗng PNG 1200×1200',
          }),
        'image/png',
        1.0,
      );
    });
  }, []);

  const openSaveModalWith = useCallback(
    (
      blob: Blob | null,
      url: string | null,
      filename: string,
      title?: string,
      isTransparentTemplate = false,
    ) => {
      const resolvedTitle =
        title ??
        (filename.includes('khung-rong')
          ? 'Khung Khoét Rỗng Trong Suốt PNG'
          : filename.includes('strip-4')
            ? 'Dải Ảnh Kate Coffee (4 Tấm)'
            : filename.includes('strip-3')
              ? 'Dải Ảnh Kate Coffee (3 Tấm)'
              : 'Ảnh Kate Coffee 1200×1200');
      lastExportRef.current = {blob, url, filename, title: resolvedTitle};
      setSaveModalData({
        isOpen: true,
        blob,
        url,
        filename,
        title: resolvedTitle,
        isTransparentTemplate: isTransparentTemplate || filename.includes('khung-rong'),
      });
    },
    [],
  );

  const shareExportBlob = useCallback(
    (
      blob: Blob | null,
      url: string | null,
      filename: string,
      title?: string,
      isTransparentTemplate = false,
    ) => {
      if (!blob) return;
      const file = new File([blob], filename || 'kate-coffee-tet-2027.png', {type: 'image/png'});
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({files: [file]}) &&
        typeof navigator.share === 'function'
      ) {
        navigator
          .share({
            files: [file],
            title: 'Kate Coffee — Tết Đinh Mùi 2027',
            text: 'Đậm Đà Vị Gốc · Trọn Vẹn Phút Sum Vầy',
          })
          .then(() => {
            showToast('Đã mở bảng Chia sẻ / Lưu ảnh!', 'success');
          })
          .catch((err: unknown) => {
            if (err instanceof Error && err.name === 'AbortError') return;
            openSaveModalWith(blob, url, filename, title, isTransparentTemplate);
            showToast('Hãy nhấn giữ vào ảnh hoặc bấm Tải file PNG để lưu.', 'info');
          });
        return;
      }
      openSaveModalWith(blob, url, filename, title, isTransparentTemplate);
      showToast('Hãy nhấn giữ vào ảnh hoặc bấm Tải file PNG để lưu.', 'info');
    },
    [openSaveModalWith, showToast],
  );

  const handleExportTransparentFrame = useCallback(
    async (shareImmediately = false) => {
      triggerHaptic(14);
      const {blob, filename, title} = await createTransparentFrameBlob();
      if (!blob) {
        showToast('Không thể tạo file khung khoét rỗng. Vui lòng thử lại.', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const item: GalleryItem = {
        id: `${Date.now()}-${Math.random()}`,
        blob,
        url,
        filename,
      };
      pushToGallery(item);

      if (shareImmediately) {
        shareExportBlob(blob, url, filename, title, true);
        return;
      }

      if (isIOS() || (isMobileLike() && (isInIframe() || isBlobOrigin() || isInAppWebView()))) {
        openSaveModalWith(blob, url, filename, title, true);
        showToast('Đã tạo khung khoét rỗng trong suốt! Hãy tải hoặc lưu về máy.', 'success');
        return;
      }

      try {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Đã tải khung PNG khoét rỗng phần giữa (trong suốt)!', 'success');
        openSaveModalWith(blob, url, filename, title, true);
      } catch {
        openSaveModalWith(blob, url, filename, title, true);
      }
    },
    [createTransparentFrameBlob, openSaveModalWith, pushToGallery, shareExportBlob, showToast],
  );

  const handleDownload = useCallback(async () => {
    triggerHaptic(15);
    const prepared = await prepareExport();
    if (!prepared) return;

    const {item, title} = prepared;
    pushToGallery(item);

    if (isIOS() || (isMobileLike() && (isInIframe() || isBlobOrigin() || isInAppWebView()))) {
      openSaveModalWith(item.blob, item.url, item.filename, title, false);
      showToast(`Đã tạo ${title}! Chọn Lưu vào Ảnh hoặc nhấn giữ hình.`, 'info');
      return;
    }

    try {
      const a = document.createElement('a');
      a.href = item.url;
      a.download = item.filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Đã tải xuống ${title} PNG!`, 'success');
      if (isInIframe() || isBlobOrigin()) {
        openSaveModalWith(item.blob, item.url, item.filename, title, false);
      }
    } catch {
      openSaveModalWith(item.blob, item.url, item.filename, title, false);
    }
  }, [openSaveModalWith, prepareExport, pushToGallery, showToast]);

  const handleShare = useCallback(async () => {
    triggerHaptic(12);
    const prepared = await prepareExport();
    if (!prepared) return;
    pushToGallery(prepared.item);
    shareExportBlob(
      prepared.item.blob,
      prepared.item.url,
      prepared.item.filename,
      prepared.title,
      false,
    );
  }, [prepareExport, pushToGallery, shareExportBlob]);

  // Camera controls
  const openNativeCamera = useCallback(() => {
    const input = nativeCameraRef.current;
    if (!input) return;
    input.setAttribute(
      'capture',
      renderStateRef.current.facingMode === 'environment' ? 'environment' : 'user',
    );
    input.value = '';
    input.click();
  }, []);

  const showFallback = useCallback((reason: CameraBlockReason) => {
    setLiveCameraBlocked(true);
    setCameraBlockReason(reason);
    setShowFallbackBanner(true);
  }, []);

  const openCamera = useCallback(
    async (forceRetry = false, overrideFacing?: 'user' | 'environment') => {
      await unlockAudio(renderStateRef.current.soundEnabled);
      const targetFacing = overrideFacing ?? renderStateRef.current.facingMode;

      if (!window.isSecureContext) {
        showFallback('insecure');
        showToast('Cần HTTPS để mở Live Camera — đã bật nút Camera máy.', 'warn');
        return;
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        showFallback('unsupported');
        openNativeCamera();
        return;
      }

      if (!forceRetry) {
        if (isCameraPolicyAllowed() === false) {
          showFallback('iframe');
          return;
        }
        const permState = await getCameraPermissionState();
        if (permState === 'denied') {
          showFallback('denied');
          return;
        }
      }

      stopCameraStream();
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: targetFacing,
              width: {ideal: 1280},
              height: {ideal: 1280},
            },
            audio: false,
          });
        } catch (firstErr: unknown) {
          const errName = firstErr instanceof Error ? firstErr.name : '';
          if (errName === 'OverconstrainedError' || errName === 'NotFoundError') {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {facingMode: targetFacing},
              audio: false,
            });
          } else {
            throw firstErr;
          }
        }

        const videoEl = videoRef.current;
        if (!videoEl) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        videoEl.srcObject = stream;
        await videoEl.play();

        setShowFallbackBanner(false);
        setLiveCameraBlocked(false);
        setCameraBlockReason(null);
        renderStateRef.current.mode = 'live';
        renderStateRef.current.focusCircleView = true;
        renderStateRef.current.mirrorCamera = targetFacing === 'user';

        if (renderStateRef.current.layoutMode !== 'single') {
          renderStateRef.current.stripView = 'camera';
          setStripView('camera');
        }

        setMode('live');
        setFocusCircleView(true);
        setMirrorCamera(targetFacing === 'user');
        resetTransform();
        startLiveLoop();
        if (renderStateRef.current.layoutMode === 'single') {
          flashGestureHint();
        }
        triggerHaptic(10);
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'SecurityError' ||
          errName === 'PermissionDeniedError'
        ) {
          showFallback(isBlobOrigin() || isInIframe() ? 'iframe' : 'denied');
          showToast('Live Camera chưa được cấp quyền — hãy dùng Camera máy.', 'warn');
        } else {
          showFallback('device');
          showToast('Không mở được Live Camera. Hãy dùng nút Chụp bằng Camera máy.', 'warn');
        }
      }
    },
    [
      flashGestureHint,
      openNativeCamera,
      resetTransform,
      showFallback,
      showToast,
      startLiveLoop,
      stopCameraStream,
    ],
  );

  // Snapshot current live video frame to an offscreen canvas (respecting mirror)
  const snapshotVideoToCanvas = useCallback((): HTMLCanvasElement | null => {
    const videoEl = videoRef.current;
    if (!videoEl) return null;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (!vw || !vh) return null;

    const snap = document.createElement('canvas');
    snap.width = vw;
    snap.height = vh;
    const sctx = snap.getContext('2d');
    if (!sctx) return null;

    if (renderStateRef.current.mirrorCamera) {
      sctx.translate(vw, 0);
      sctx.scale(-1, 1);
    }
    sctx.drawImage(videoEl, 0, 0, vw, vh);
    return snap;
  }, []);

  const captureVideoFrameNow = useCallback(() => {
    const snap = snapshotVideoToCanvas();
    if (!snap) return;

    setFlashKey((k) => k + 1);
    playShutterSound(renderStateRef.current.soundEnabled);
    triggerHaptic(24);

    stopCameraStream();
    photoSourceRef.current = snap;
    filteredCacheRef.current = null;
    renderStateRef.current.mode = 'photo';
    renderStateRef.current.mirrorCamera = false;
    renderStateRef.current.focusCircleView = false;

    setMode('photo');
    setMirrorCamera(false);
    setFocusCircleView(false);

    requestAnimationFrame(() => {
      drawPreviewOnce();
      void prepareExport().then((prepared) => {
        if (prepared) pushToGallery(prepared.item);
      });
    });

    showToast('Đã chụp xong! Kéo chỉnh rồi bấm Lưu ảnh 1200×1200.', 'success');
  }, [drawPreviewOnce, prepareExport, pushToGallery, showToast, snapshotVideoToCanvas, stopCameraStream]);

  // Promise-based countdown helper (never flashes 0, cancellable)
  const runCountdown = useCallback((seconds: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (seconds <= 0) {
        resolve(true);
        return;
      }
      isCountingDownRef.current = true;
      let remain = seconds;

      const tick = () => {
        if (sequenceCancelledRef.current) {
          isCountingDownRef.current = false;
          setCountdownValue(null);
          resolve(false);
          return;
        }
        if (remain <= 0) {
          countdownTimerRef.current = null;
          isCountingDownRef.current = false;
          setCountdownValue(null);
          resolve(true);
          return;
        }
        setCountdownValue(remain);
        playCountdownBeep(renderStateRef.current.soundEnabled, remain === 1);
        remain -= 1;
        countdownTimerRef.current = window.setTimeout(tick, 920);
      };
      tick();
    });
  }, []);

  // Multi-shot automatic sequence for 3 or 4 vertical strip photos
  const runStripSequence = useCallback(
    async (targetIndices: number[]) => {
      const videoEl = videoRef.current;
      if (
        isCountingDownRef.current ||
        renderStateRef.current.mode !== 'live' ||
        !videoEl ||
        videoEl.readyState < 2 ||
        targetIndices.length === 0
      ) {
        return;
      }

      await unlockAudio(renderStateRef.current.soundEnabled);
      sequenceCancelledRef.current = false;
      setIsSequencing(true);
      renderStateRef.current.stripView = 'camera';
      setStripView('camera');

      const count: 3 | 4 = renderStateRef.current.layoutMode === 'strip-4' ? 4 : 3;
      const perShotSeconds =
        renderStateRef.current.timerSeconds > 0 ? renderStateRef.current.timerSeconds : 3;

      for (let step = 0; step < targetIndices.length; step++) {
        if (sequenceCancelledRef.current) break;
        const slotIdx = targetIndices[step];
        renderStateRef.current.activeSequenceSlot = slotIdx;
        setActiveSequenceSlot(slotIdx);
        setSequenceStatusText(
          `Chuẩn bị chụp tấm ${slotIdx + 1} / ${count}`,
        );

        const completed = await runCountdown(perShotSeconds);
        if (!completed || sequenceCancelledRef.current) break;

        const snap = snapshotVideoToCanvas();
        if (!snap) break;

        setFlashKey((k) => k + 1);
        playShutterSound(renderStateRef.current.soundEnabled);
        triggerHaptic(24);

        stripSlotsRef.current[slotIdx] = snap;
        const thumbUrl = createThumbDataUrl(snap);
        setStripPreviews((prev) => {
          const next = [...prev];
          next[slotIdx] = thumbUrl;
          return next;
        });

        // Brief pose transition pause before the next automatic countdown
        if (step < targetIndices.length - 1) {
          setSequenceStatusText(`Xong tấm ${slotIdx + 1}! Đổi dáng cho tấm ${targetIndices[step + 1] + 1}...`);
          await new Promise<void>((resolve) => {
            countdownTimerRef.current = window.setTimeout(() => {
              countdownTimerRef.current = null;
              resolve();
            }, 850);
          });
        }
      }

      const wasCancelled = sequenceCancelledRef.current;
      renderStateRef.current.activeSequenceSlot = null;
      setActiveSequenceSlot(null);
      setIsSequencing(false);
      setSequenceStatusText(null);

      if (!wasCancelled) {
        const filled = stripSlotsRef.current.slice(0, count).filter((s) => s !== null).length;
        if (filled >= count) {
          stopCameraStream();
          renderStateRef.current.mode = 'photo';
          renderStateRef.current.stripView = 'strip';
          setMode('photo');
          setStripView('strip');
          requestAnimationFrame(() => {
            drawStripCanvas();
            void prepareExport().then((prepared) => {
              if (prepared) pushToGallery(prepared.item);
            });
          });
          showToast(
            `Hoàn tất dải ảnh ${count} tấm! Chỉnh bộ lọc hoặc bấm Lưu dải ảnh.`,
            'success',
          );
        } else {
          renderStateRef.current.stripView = 'strip';
          setStripView('strip');
          requestAnimationFrame(() => drawStripCanvas());
          showToast('Đã chụp xong tấm ảnh vừa chọn!', 'success');
        }
      }
    },
    [
      drawStripCanvas,
      prepareExport,
      pushToGallery,
      runCountdown,
      showToast,
      snapshotVideoToCanvas,
      stopCameraStream,
    ],
  );

  const triggerLiveCapture = useCallback(() => {
    const st = renderStateRef.current;
    const videoEl = videoRef.current;
    if (isCountingDownRef.current || st.mode !== 'live' || !videoEl || videoEl.readyState < 2) {
      return;
    }

    if (st.layoutMode !== 'single') {
      const count: 3 | 4 = st.layoutMode === 'strip-4' ? 4 : 3;
      const emptyIndices: number[] = [];
      for (let i = 0; i < count; i++) {
        if (!stripSlotsRef.current[i]) emptyIndices.push(i);
      }

      if (emptyIndices.length > 0) {
        void runStripSequence(emptyIndices);
      } else {
        // Restart full sequence fresh
        for (let i = 0; i < count; i++) stripSlotsRef.current[i] = null;
        setStripPreviews((prev) => prev.map((v, idx) => (idx < count ? null : v)));
        const allIndices = Array.from({length: count}, (_, i) => i);
        void runStripSequence(allIndices);
      }
      return;
    }

    const seconds = st.timerSeconds;
    if (seconds <= 0) {
      captureVideoFrameNow();
      return;
    }

    sequenceCancelledRef.current = false;
    void runCountdown(seconds).then((completed) => {
      if (completed) captureVideoFrameNow();
    });
  }, [captureVideoFrameNow, runCountdown, runStripSequence]);

  const handlePrimaryCapture = useCallback(() => {
    if (isSequencing) {
      cancelActiveCountdownOrSequence();
      showToast('Đã dừng chuỗi chụp tự động.', 'info');
      return;
    }
    if (renderStateRef.current.mode === 'live') {
      triggerLiveCapture();
    } else if (renderStateRef.current.liveCameraBlocked) {
      openNativeCamera();
    } else {
      void openCamera(false);
    }
  }, [
    cancelActiveCountdownOrSequence,
    isSequencing,
    openCamera,
    openNativeCamera,
    showToast,
    triggerLiveCapture,
  ]);

  // Load 1 or multiple image files (supports both Single Mode and Strip Collage Mode)
  const loadPhotoFiles = useCallback(
    (fileList: FileList | File[] | null | undefined, targetSlotIndex?: number) => {
      if (!fileList || fileList.length === 0) return;
      const validFiles = Array.from(fileList).filter(
        (file) =>
          file.type.startsWith('image/') ||
          /\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name),
      );
      if (validFiles.length === 0) {
        showToast('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP, HEIC).', 'error');
        return;
      }

      if (renderStateRef.current.layoutMode !== 'single') {
        const count: 3 | 4 = renderStateRef.current.layoutMode === 'strip-4' ? 4 : 3;
        stopCameraStream();
        setShowFallbackBanner(false);

        const loadOne = (file: File): Promise<HTMLImageElement | HTMLCanvasElement | null> =>
          new Promise((resolve) => {
            const objUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
              URL.revokeObjectURL(objUrl);
              resolve(downscaleImageIfNeeded(img));
            };
            img.onerror = () => {
              URL.revokeObjectURL(objUrl);
              resolve(null);
            };
            img.src = objUrl;
          });

        void Promise.all(validFiles.slice(0, count).map(loadOne)).then((loaded) => {
          const okImages = loaded.filter((x): x is HTMLImageElement | HTMLCanvasElement => x !== null);
          if (okImages.length === 0) {
            showToast('Không đọc được định dạng ảnh này. Hãy thử ảnh JPG hoặc PNG.', 'error');
            return;
          }

          let cursor =
            typeof targetSlotIndex === 'number'
              ? targetSlotIndex
              : stripSlotsRef.current.slice(0, count).findIndex((s) => s === null);
          if (cursor < 0) cursor = 0;

          const nextPreviews = [...stripPreviews];
          okImages.forEach((imgSrc) => {
            if (cursor < count) {
              stripSlotsRef.current[cursor] = imgSrc;
              nextPreviews[cursor] = createThumbDataUrl(imgSrc);
              cursor += 1;
            }
          });

          setStripPreviews(nextPreviews);
          renderStateRef.current.mode = 'photo';
          renderStateRef.current.stripView = 'strip';
          setMode('photo');
          setStripView('strip');
          requestAnimationFrame(() => drawStripCanvas());
          triggerHaptic(12);
          showToast(
            okImages.length > 1
              ? `Đã thêm ${okImages.length} ảnh vào dải ảnh Tết!`
              : 'Đã thêm ảnh vào dải ảnh Tết!',
            'success',
          );
        });
        return;
      }

      // Single 1:1 mode
      const file = validFiles[0];
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        stopCameraStream();
        setShowFallbackBanner(false);
        photoSourceRef.current = downscaleImageIfNeeded(img);
        filteredCacheRef.current = null;
        renderStateRef.current.mode = 'photo';
        renderStateRef.current.mirrorCamera = false;
        renderStateRef.current.focusCircleView = false;

        setMode('photo');
        setMirrorCamera(false);
        setFocusCircleView(false);
        resetTransform();
        requestAnimationFrame(() => drawPreviewOnce());
        flashGestureHint();
        triggerHaptic(12);
        showToast('Đã lồng ảnh vào vùng khoét tròn! Kéo/chụm để căn góc.', 'success');
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        showToast('Không đọc được định dạng ảnh này. Hãy thử ảnh JPG hoặc PNG.', 'error');
      };
      img.src = objUrl;
    },
    [
      drawPreviewOnce,
      drawStripCanvas,
      flashGestureHint,
      resetTransform,
      showToast,
      stopCameraStream,
      stripPreviews,
    ],
  );

  const loadCustomFrameFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        customFrameRawRef.current = img;
        const result = processCustomFrame(img, {
          mode: customCutoutMode,
          threshold: blackThreshold,
          feather: edgeFeather,
          circleRadius: customCircleRadius,
          circleOffsetY: customCircleOffsetY,
        });
        customOverlayRef.current = result.canvas;
        customHoleRef.current = result.hole;
        renderStateRef.current.frameMode = 'custom';
        setFrameMode('custom');
        const methodDesc =
          result.methodUsed === 'alpha'
            ? 'giữ nguyên vùng khoét trong suốt sẵn có'
            : result.methodUsed === 'flood'
              ? 'đã tự động tách rỗng vùng màu giữa'
              : 'đã khoét tròn trong suốt chuẩn tâm';
        setCustomFrameStatus(`Đã áp dụng "${file.name}" (${methodDesc}).`);
        requestAnimationFrame(() => drawPreviewOnce());
        showToast(`Đã khoét rỗng phần giữa khung (${methodDesc})!`, 'success');
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        showToast('Không thể đọc file khung này.', 'error');
      };
      img.src = objUrl;
    },
    [
      blackThreshold,
      customCircleOffsetY,
      customCircleRadius,
      customCutoutMode,
      drawPreviewOnce,
      edgeFeather,
      showToast,
    ],
  );

  // Switch between Single 1:1, 3-Shot Strip, and 4-Shot Strip
  const handleLayoutModeChange = useCallback(
    (nextMode: BoothLayoutMode) => {
      if (nextMode === layoutMode) return;
      cancelActiveCountdownOrSequence();
      renderStateRef.current.layoutMode = nextMode;
      setLayoutMode(nextMode);

      if (nextMode !== 'single') {
        const nextView = renderStateRef.current.mode === 'live' ? 'camera' : 'strip';
        renderStateRef.current.stripView = nextView;
        setStripView(nextView);
      }

      requestAnimationFrame(() => {
        drawPreviewOnce();
      });
    },
    [cancelActiveCountdownOrSequence, drawPreviewOnce, layoutMode],
  );

  // Pointer & pinch gestures on the circular 1:1 canvas stage
  const pointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (renderStateRef.current.layoutMode !== 'single' || renderStateRef.current.mode === 'empty') {
        return;
      }
      if ((e.target as HTMLElement).closest('button')) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
      setIsDraggingStage(true);

      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        lastPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }

      const now = Date.now();
      if (pointersRef.current.size === 1 && now - lastTapTimeRef.current < 280) {
        resetTransform();
        requestAnimationFrame(() => drawPreviewOnce());
        showToast('Đã căn giữa lại ảnh.', 'info');
      }
      lastTapTimeRef.current = now;
    },
    [drawPreviewOnce, resetTransform, showToast],
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        renderStateRef.current.layoutMode !== 'single' ||
        !pointersRef.current.has(e.pointerId) ||
        renderStateRef.current.mode === 'empty'
      ) {
        return;
      }
      const prev = pointersRef.current.get(e.pointerId)!;
      const curr = {x: e.clientX, y: e.clientY};
      pointersRef.current.set(e.pointerId, curr);

      const canvas = previewCanvasRef.current;
      const rect = canvas?.getBoundingClientRect();
      const vp = getPreviewViewport(false);
      const ratio = rect && rect.width ? vp.size / rect.width : 1;

      if (pointersRef.current.size === 1) {
        const nextTransform = {
          ...renderStateRef.current.transform,
          panX: renderStateRef.current.transform.panX + (curr.x - prev.x) * ratio,
          panY: renderStateRef.current.transform.panY + (curr.y - prev.y) * ratio,
        };
        renderStateRef.current.transform = nextTransform;
        setTransform(nextTransform);
        drawPreviewOnce();
      } else if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDistRef.current && dist > 8) {
          const nextZoom = Math.min(
            4,
            Math.max(
              0.5,
              renderStateRef.current.transform.zoom * (dist / lastPinchDistRef.current),
            ),
          );
          const nextTransform = {...renderStateRef.current.transform, zoom: nextZoom};
          renderStateRef.current.transform = nextTransform;
          setTransform(nextTransform);
          drawPreviewOnce();
        }
        lastPinchDistRef.current = dist;
      }
    },
    [drawPreviewOnce, getPreviewViewport],
  );

  const handleStagePointerEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) lastPinchDistRef.current = null;
    if (pointersRef.current.size === 0) setIsDraggingStage(false);
  }, []);

  // Wheel zoom listener for Single 1:1 mode
  useEffect(() => {
    const wrapper = stageWrapperRef.current;
    if (!wrapper) return;
    const onWheel = (e: WheelEvent) => {
      if (renderStateRef.current.layoutMode !== 'single' || renderStateRef.current.mode === 'empty') {
        return;
      }
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.07 : 0.93;
      const nextZoom = Math.min(4, Math.max(0.5, renderStateRef.current.transform.zoom * delta));
      const nextTransform = {...renderStateRef.current.transform, zoom: nextZoom};
      renderStateRef.current.transform = nextTransform;
      setTransform(nextTransform);
      drawPreviewOnce();
    };
    wrapper.addEventListener('wheel', onWheel, {passive: false});
    return () => wrapper.removeEventListener('wheel', onWheel);
  }, [drawPreviewOnce]);

  // Global clipboard paste & keyboard shortcuts
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) loadPhotoFiles(files);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSaveModalData((prev) => ({...prev, isOpen: false}));
        setInstallModalOpen(false);
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleDownload();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handlePrimaryCapture();
      } else if (e.key.toLowerCase() === 'f' && renderStateRef.current.layoutMode === 'single') {
        setFocusCircleView((v) => !v);
      } else if (e.key.toLowerCase() === 'x' && renderStateRef.current.layoutMode === 'single') {
        setGhostFrame((v) => !v);
      } else if (e.key.toLowerCase() === 'g') {
        setShowFaceGuide((v) => !v);
      } else if (e.key === '0' && renderStateRef.current.layoutMode === 'single') {
        resetTransform();
      } else if (e.key.toLowerCase() === 'r' && renderStateRef.current.layoutMode === 'single') {
        setTransform((prev) => {
          let r = prev.rotate + 90;
          if (r > 180) r -= 360;
          return {...prev, rotate: r};
        });
      } else if (
        renderStateRef.current.layoutMode === 'single' &&
        renderStateRef.current.mode !== 'empty' &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 24 : 8;
        setTransform((prev) => ({
          ...prev,
          panX: prev.panX + (e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0),
          panY: prev.panY + (e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0),
        }));
      }
    };

    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleDownload, handlePrimaryCapture, loadPhotoFiles, resetTransform]);

  // PWA install button handler
  const handleInstallClick = async () => {
    if (canNativePrompt) {
      const accepted = await promptNativeInstall();
      if (accepted) {
        showToast('Đang cài ứng dụng Kate Coffee lên màn hình chính!', 'success');
      }
      return;
    }
    setInstallModalOpen(true);
  };

  // Fallback banner messaging
  const fallbackCopy = (() => {
    switch (cameraBlockReason) {
      case 'iframe':
        return {
          title: 'Khung xem trước đang chặn Live Camera',
          desc: 'Môi trường xem trước không cấp quyền quay video trực tiếp. Bấm “Chụp bằng Camera máy” hoặc “Chọn từ thư viện” để chụp và ghép khung ngay.',
        };
      case 'denied':
        return {
          title: 'Quyền truy cập Camera đang bị từ chối',
          desc: 'Hãy bật quyền Camera trong cài đặt Safari/Chrome rồi bấm “Thử lại Live”, hoặc chụp trực tiếp bằng Camera máy.',
        };
      case 'insecure':
        return {
          title: 'Cần kết nối HTTPS để bật Live Camera',
          desc: 'Hãy mở qua đường dẫn HTTPS, hoặc chụp ngay bằng Camera gốc của máy bên dưới.',
        };
      default:
        return {
          title: 'Chưa khởi động được Live Camera',
          desc: 'Bạn vẫn có thể dùng nút “Chụp bằng Camera máy” để chụp bằng camera mặc định của iPhone/Android.',
        };
    }
  })();

  const filledStripCount = stripPreviews
    .slice(0, stripSlotCount)
    .filter((v) => v !== null).length;

  const hasExportableMedia = isStripMode
    ? filledStripCount > 0
    : mode === 'live' || mode === 'photo';

  const hasSingleMedia = mode === 'live' || mode === 'photo';

  const primaryCaptureLabel = isSequencing
    ? `Dừng chụp (${(activeSequenceSlot ?? 0) + 1}/${stripSlotCount})`
    : isStripMode
      ? mode === 'live'
        ? filledStripCount === 0 || filledStripCount >= stripSlotCount
          ? `Chụp chuỗi ${stripSlotCount} tấm`
          : `Chụp tiếp (${stripSlotCount - filledStripCount} tấm)`
        : liveCameraBlocked
          ? 'Chụp Camera máy'
          : filledStripCount >= stripSlotCount
            ? `Chụp lại ${stripSlotCount} tấm`
            : `Mở Cam (${stripSlotCount} tấm)`
      : mode === 'live'
        ? timerSeconds > 0
          ? `Chụp (${timerSeconds}s)`
          : 'Chụp ảnh ngay'
        : liveCameraBlocked
          ? 'Chụp Camera máy'
          : mode === 'photo'
            ? 'Chụp lại'
            : 'Mở Camera';

  const exportButtonLabel = isStripMode
    ? `Lưu dải ảnh ${stripSlotCount} tấm`
    : 'Lưu ảnh 1200×1200';

  const latestThumb = gallery[0] ?? null;

  const stripTraySlots = Array.from({length: stripSlotCount}, (_, index) => ({
    index,
    previewUrl: stripPreviews[index] ?? null,
  }));

  return (
    <div className="min-h-dvh font-sans antialiased selection:bg-kate-gold/30 selection:text-kate-goldLight">
      {/* Hidden iOS-safe live camera video element */}
      <video ref={videoRef} className="ios-hidden-video" playsInline autoPlay muted />

      {/* Hidden file inputs */}
      <input
        ref={photoUploadRef}
        type="file"
        accept="image/*"
        multiple={isStripMode}
        className="hidden"
        onChange={(e) => {
          loadPhotoFiles(e.target.files);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={stripSlotUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const targetIdx = pendingSlotUploadIndexRef.current;
          pendingSlotUploadIndexRef.current = null;
          loadPhotoFiles(e.target.files, targetIdx ?? undefined);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={nativeCameraRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          loadPhotoFiles(e.target.files);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={customFrameInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          loadCustomFrameFile(e.target.files?.[0]);
          e.currentTarget.value = '';
        }}
      />

      {/* COMPACT STICKY HEADER */}
      <header className="header-safe sticky top-0 z-30 border-b border-kate-gold/15 bg-kate-bg/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-kate-card border border-kate-gold/45 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 40 40" className="w-6 h-6" aria-hidden="true">
                <g
                  stroke="#D8B872"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                >
                  <path d="M18 7v12M18 13l-7-6M18 13l-7 6" />
                  <path d="M22 7v12M22 13l7-6M22 13l7 6" />
                  <path d="M18 21v12M18 27l-7-6M18 27l-7 6" />
                  <path d="M22 21v12M22 27l7-6M22 27l7 6" />
                </g>
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="font-serif font-bold text-kate-goldLight text-sm sm:text-lg tracking-wide truncate leading-tight">
                KATE COFFEE
              </h1>
              <p className="text-[11px] sm:text-xs text-kate-gold/80 truncate">
                Photobooth Tết Đinh Mùi 2027
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="touch-target px-2.5 sm:px-3.5 py-1.5 rounded-xl border border-kate-gold/40 bg-kate-gold/15 hover:bg-kate-gold/25 text-kate-goldLight text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
                title="Cài ứng dụng lên màn hình chính điện thoại"
              >
                <Smartphone className="w-3.5 h-3.5 text-kate-gold shrink-0" />
                <span>Cài App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSoundEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? 'Đã bật âm thanh chụp.' : 'Đã tắt âm thanh chụp.', 'info');
                  return next;
                });
              }}
              className="touch-target px-2.5 sm:px-3 py-1.5 rounded-xl border border-kate-gold/25 bg-kate-card/85 hover:bg-kate-cardSoft text-kate-goldLight text-xs font-medium flex items-center gap-1.5 transition whitespace-nowrap"
              title="Bật/tắt âm thanh đếm ngược và chụp ảnh"
              aria-label={soundEnabled ? 'Tắt âm thanh chụp' : 'Bật âm thanh chụp'}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-kate-gold shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-kate-gold/50 shrink-0" />
              )}
              <span className="hidden sm:inline">Âm thanh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Offline PWA Notification */}
      {!isOnline && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2.5">
          <div className="rounded-2xl border border-amber-400/35 bg-amber-950/70 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-100">
            <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Chế độ ngoại tuyến — Ứng dụng vẫn hoạt động chụp ảnh, lọc màu và xuất khung bình
              thường.
            </span>
          </div>
        </div>
      )}

      {/* In-App WebView Tip */}
      {showInAppTip && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2.5">
          <div className="rounded-2xl border border-kate-gold/35 bg-kate-card/90 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-kate-goldLight">
            <span className="leading-snug">
              Mẹo: Bạn đang mở trong trình duyệt của ứng dụng khác. Nếu tải file không chạy, hãy bấm{' '}
              <strong>Mở bằng Safari / Chrome</strong> hoặc nhấn giữ ảnh để lưu.
            </span>
            <button
              type="button"
              onClick={() => setShowInAppTip(false)}
              className="p-1.5 text-kate-gold/75 hover:text-white shrink-0"
              aria-label="Đóng mẹo trình duyệt"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* LEFT COLUMN: MODE SWITCHER + PREVIEW STAGE + ERGONOMIC SHUTTER DOCK */}
          <section className="lg:col-span-7 lg:sticky lg:top-20 flex flex-col items-center gap-2.5 sm:gap-3.5 w-full">
            {/* Layout Mode Switcher: Single 1:1 | 3-Shot Strip | 4-Shot Strip */}
            <div
              className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-kate-card/75 border border-kate-gold/25 backdrop-blur-md"
              role="group"
              aria-label="Chế độ bố cục ảnh"
            >
              {[
                {id: 'single' as BoothLayoutMode, label: 'Khung tròn 1:1', Icon: Circle},
                {id: 'strip-3' as BoothLayoutMode, label: 'Dải 3 tấm', Icon: Rows3},
                {id: 'strip-4' as BoothLayoutMode, label: 'Dải 4 tấm', Icon: Rows4},
              ].map(({id, label, Icon}) => {
                const active = layoutMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleLayoutModeChange(id)}
                    className={`touch-target py-2 px-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'bg-kate-gold text-kate-bg shadow-sm'
                        : 'text-kate-goldLight/80 hover:text-kate-goldLight hover:bg-kate-cardSoft/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quiet Stage Status Row (never clipped by circular camera mask) */}
            <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] flex items-center justify-between gap-2 px-1 text-[11px] sm:text-xs">
              <span className="text-kate-goldLight/85 font-medium truncate tabular-nums">
                {isStripMode
                  ? stripView === 'camera' && mode === 'live'
                    ? activeSequenceSlot !== null
                      ? `Đang chụp tấm ${activeSequenceSlot + 1} / ${stripSlotCount}`
                      : `Khuôn hình Camera ${stripCircleCutout ? 'tròn' : 'ngang'} · Dải ${stripSlotCount} tấm`
                    : `Dải ảnh ${stripSlotCount} ô khoét rỗng · ${STRIP_WIDTH}×${getStripHeight(stripSlotCount)}`
                  : focusCircleView
                    ? 'Khuôn hình Camera tròn · Xuất đủ 1200×1200'
                    : hasSingleMedia
                      ? 'Đã lồng ảnh vào vùng khoét tròn · 1200×1200'
                      : 'Khung đã khoét rỗng phần giữa (trong suốt) · 1200×1200'}
              </span>

              {mode === 'live' && (isStripMode || timerSeconds > 0) && (
                <span className="shrink-0 font-semibold text-kate-gold tabular-nums whitespace-nowrap">
                  {isStripMode
                    ? `Đếm ngược: ${timerSeconds > 0 ? timerSeconds : 3}s/tấm`
                    : `Hẹn giờ: ${timerSeconds}s`}
                </span>
              )}
            </div>

            {/* STUDIO CANVAS STAGE (transparent checkerboard shows through hollowed-out center) */}
            {(() => {
              const isCircularCameraStage =
                (!isStripMode && focusCircleView) ||
                (isStripMode && stripView === 'camera' && mode === 'live' && stripCircleCutout);

              return (
                <div
                  ref={stageWrapperRef}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerEnd}
                  onPointerCancel={handleStagePointerEnd}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    dragCounterRef.current += 1;
                    setIsDropActive(true);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDragLeave={() => {
                    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
                    if (dragCounterRef.current === 0) setIsDropActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    dragCounterRef.current = 0;
                    setIsDropActive(false);
                    loadPhotoFiles(e.dataTransfer.files);
                  }}
                  className={`stage-surface relative w-full overflow-hidden ${
                    !isStripMode && !hasSingleMedia ? 'transparency-grid' : 'bg-kate-deep'
                  } transition-[border-radius] duration-200 ${
                    isCircularCameraStage
                      ? `max-w-[356px] sm:max-w-[460px] lg:max-w-[540px] aspect-square rounded-full border-2 border-kate-gold/60 shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_0_6px_rgba(216,184,114,0.12)] ${
                          !isStripMode && hasSingleMedia
                            ? isDraggingStage
                              ? 'cursor-grabbing'
                              : 'cursor-grab'
                            : ''
                        }`
                      : `max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] rounded-[26px] sm:rounded-3xl border border-kate-gold/35 shadow-[0_22px_56px_rgba(0,0,0,0.58)] ${
                          isStripMode
                            ? stripView === 'camera' && mode === 'live'
                              ? 'aspect-[680/450]'
                              : 'py-4 px-3 sm:py-5 sm:px-6 flex items-center justify-center min-h-[420px] sm:min-h-[520px]'
                            : `aspect-square ${hasSingleMedia ? (isDraggingStage ? 'cursor-grabbing' : 'cursor-grab') : ''}`
                        }`
                  }`}
                >
                  {/* Render Single 1:1 Canvas OR Live Strip Viewfinder Canvas */}
                  {(!isStripMode || (stripView === 'camera' && mode === 'live')) && (
                    <canvas ref={previewCanvasRef} className="block w-full h-full" />
                  )}

                  {/* Render Vertical Classic Photo Strip Canvas (transparency grid shows through hollow slots) */}
                  {isStripMode && !(stripView === 'camera' && mode === 'live') && (
                    <canvas
                      ref={stripCanvasRef}
                      className="block max-h-[500px] sm:max-h-[580px] w-auto max-w-full rounded-xl shadow-[0_14px_40px_rgba(0,0,0,0.65)] border border-kate-gold/25 transparency-grid"
                    />
                  )}

                  {/* Empty Circular Trigger inside the hollowed-out transparent window (Single Mode) */}
                  {!isStripMode && !hasSingleMedia && (
                    <div
                      className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none transition-all duration-200"
                      style={{paddingBottom: focusCircleView ? '0%' : '4.5%'}}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (liveCameraBlocked) openNativeCamera();
                          else void openCamera(false);
                        }}
                        className="pointer-events-auto aspect-square rounded-full flex flex-col items-center justify-center text-center p-4 sm:p-6 gap-1.5 sm:gap-2 bg-kate-bg/20 hover:bg-kate-bg/35 border border-dashed border-kate-gold/75 transition active:scale-[0.97]"
                        style={{width: focusCircleView ? '86%' : '56%'}}
                      >
                        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-kate-bg/65 border border-kate-gold/60 flex items-center justify-center text-kate-goldLight shadow-lg backdrop-blur-xs">
                          <Camera className="w-5 h-5 sm:w-7 sm:h-7" />
                        </div>
                        <p className="font-serif font-bold text-kate-goldLight text-sm sm:text-lg leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                          {liveCameraBlocked ? 'Chạm chụp Camera máy' : 'Vùng rỗng · Chạm lồng ảnh'}
                        </p>
                        <p className="text-[11px] sm:text-xs text-kate-goldLight/90 max-w-[210px] leading-snug drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                          {liveCameraBlocked
                            ? 'Mở Camera máy hoặc chọn ảnh có sẵn lồng vào khung'
                            : isMobileLike()
                              ? 'Mở Camera hoặc bấm Chọn ảnh để lồng vào vùng tròn rỗng'
                              : 'Mở Camera, kéo-thả hoặc Ctrl+V ảnh vào vùng khoét tròn'}
                        </p>
                      </button>
                    </div>
                  )}

                  {/* Sequence Pose Prompt Banner */}
                  {sequenceStatusText && countdownValue === null && (
                    <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-kate-gold/45 text-xs sm:text-sm font-semibold text-kate-goldLight whitespace-nowrap">
                      {sequenceStatusText}
                    </div>
                  )}

                  {/* Gesture Hint (Single Mode) */}
                  {!isStripMode && (
                    <div
                      className={`pointer-events-none transition-opacity duration-300 absolute left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-black/75 backdrop-blur-sm border border-kate-gold/30 text-[11px] text-kate-goldLight whitespace-nowrap ${
                        isCircularCameraStage ? 'bottom-7' : 'bottom-2.5'
                      } ${gestureHintVisible ? 'opacity-100' : 'opacity-0'}`}
                    >
                      {isMobileLike()
                        ? 'Kéo để căn góc · Chụm 2 ngón phóng to · Chạm đúp căn giữa'
                        : 'Kéo để căn góc · Cuộn chuột phóng to · Nhấp đúp căn giữa'}
                    </div>
                  )}

                  {/* Countdown Overlay (3 -> 2 -> 1 without ever flashing 0) */}
                  {countdownValue !== null && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/38 backdrop-blur-[1px]">
                      {isStripMode && activeSequenceSlot !== null && (
                        <span className="px-3 py-1 rounded-lg bg-kate-bg/85 border border-kate-gold/45 text-xs sm:text-sm font-semibold text-kate-goldLight tabular-nums">
                          Tấm {activeSequenceSlot + 1} / {stripSlotCount}
                        </span>
                      )}
                      <span
                        key={`${activeSequenceSlot ?? 'single'}-${countdownValue}`}
                        className="countdown-pop font-serif font-bold text-8xl sm:text-9xl text-kate-goldLight drop-shadow-[0_8px_24px_rgba(0,0,0,0.85)] tabular-nums"
                      >
                        {countdownValue}
                      </span>
                    </div>
                  )}

                  {/* Shutter Flash Overlay */}
                  {flashKey > 0 && (
                    <div
                      key={flashKey}
                      className="flash-active pointer-events-none absolute inset-0 z-30 bg-white"
                    />
                  )}

                  {/* Drag-and-Drop Overlay */}
                  {isDropActive && (
                    <div
                      className={`pointer-events-none absolute inset-0 z-30 bg-kate-bg/85 backdrop-blur-sm border-2 border-dashed border-kate-gold flex flex-col items-center justify-center gap-2 text-kate-goldLight ${
                        isCircularCameraStage ? 'rounded-full' : 'rounded-3xl'
                      }`}
                    >
                      <Upload className="w-10 h-10 text-kate-gold" />
                      <p className="font-semibold text-sm sm:text-base text-center px-6">
                        {isStripMode
                          ? `Thả 1–${stripSlotCount} ảnh vào đây để ghép dải ảnh`
                          : 'Thả ảnh vào đây để lồng khung tròn'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Strip Mode Filmstrip Slot Manager */}
            {isStripMode && (
              <StripSlotTray
                slotCount={stripSlotCount}
                slots={stripTraySlots}
                activeSlotIndex={activeSequenceSlot}
                isLiveCamera={mode === 'live'}
                isSequencing={isSequencing}
                onSelectSlotUpload={(index) => {
                  pendingSlotUploadIndexRef.current = index;
                  stripSlotUploadRef.current?.click();
                }}
                onRetakeSlotLive={(index) => {
                  if (mode === 'live') {
                    void runStripSequence([index]);
                  } else {
                    void openCamera(false).then(() => {
                      if (renderStateRef.current.mode === 'live') {
                        void runStripSequence([index]);
                      }
                    });
                  }
                }}
                onRemoveSlot={(index) => {
                  stripSlotsRef.current[index] = null;
                  setStripPreviews((prev) => {
                    const next = [...prev];
                    next[index] = null;
                    return next;
                  });
                  requestAnimationFrame(() => drawStripCanvas());
                }}
                onClearAllSlots={() => {
                  for (let i = 0; i < 4; i++) stripSlotsRef.current[i] = null;
                  setStripPreviews([null, null, null, null]);
                  requestAnimationFrame(() => drawStripCanvas());
                  showToast('Đã xóa các tấm ảnh trong dải.', 'info');
                }}
              />
            )}

            {/* Quick View Helper Strip (1-row horizontal scroll) */}
            <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto subtle-scroll py-0.5">
              {!isStripMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => setFocusCircleView((v) => !v)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                      focusCircleView
                        ? 'bg-kate-gold text-kate-bg border-kate-gold'
                        : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                    }`}
                  >
                    {focusCircleView ? (
                      <Search className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{focusCircleView ? 'Xem đủ khung' : 'Khuôn tròn Camera'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGhostFrame((v) => !v)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                      ghostFrame
                        ? 'bg-kate-gold text-kate-bg border-kate-gold'
                        : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Xuyên khung</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStripCircleCutout((v) => !v)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                      stripCircleCutout
                        ? 'bg-kate-gold text-kate-bg border-kate-gold'
                        : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                    }`}
                  >
                    <Circle className="w-3.5 h-3.5 shrink-0" />
                    <span>{stripCircleCutout ? 'Khuôn tròn' : 'Khung chữ nhật'}</span>
                  </button>

                  {mode === 'live' && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = stripView === 'camera' ? 'strip' : 'camera';
                        renderStateRef.current.stripView = next;
                        setStripView(next);
                        requestAnimationFrame(() => drawPreviewOnce());
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                        stripView === 'strip'
                          ? 'bg-kate-gold text-kate-bg border-kate-gold'
                          : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                      }`}
                    >
                      <LayoutList className="w-3.5 h-3.5 shrink-0" />
                      <span>{stripView === 'camera' ? 'Xem dải ảnh' : 'Xem khung Camera'}</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setShowFaceGuide((v) => !v)}
                className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showFaceGuide
                    ? 'bg-kate-gold text-kate-bg border-kate-gold'
                    : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
                <span>Lưới mặt</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const steps = [100, 115, 130];
                  setColor((prev) => ({
                    ...prev,
                    brightness: steps[(steps.indexOf(prev.brightness) + 1) % steps.length],
                  }));
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
                  color.brightness !== 100
                    ? 'bg-kate-gold text-kate-bg border-kate-gold'
                    : 'bg-kate-card/85 text-kate-goldLight border-kate-gold/30 hover:bg-kate-cardSoft'
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span>Sáng: {color.brightness}%</span>
              </button>
            </div>

            {/* Camera Fallback Banner */}
            {showFallbackBanner && (
              <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] rounded-2xl border border-kate-gold/40 bg-kate-card/95 p-3.5 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-kate-goldLight font-semibold text-xs sm:text-sm">
                    <AlertCircle className="w-4 h-4 text-kate-gold shrink-0" />
                    <span>{fallbackCopy.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFallbackBanner(false)}
                    className="text-kate-gold/70 hover:text-kate-goldLight p-1 rounded-lg"
                    aria-label="Đóng thông báo camera"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-kate-goldLight/80 leading-relaxed">
                  {fallbackCopy.desc}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openNativeCamera}
                    className="touch-target px-3 py-2 rounded-xl bg-kate-gold text-kate-bg font-semibold text-xs hover:brightness-105 transition whitespace-nowrap"
                  >
                    Chụp bằng Camera máy
                  </button>
                  <button
                    type="button"
                    onClick={() => photoUploadRef.current?.click()}
                    className="touch-target px-3 py-2 rounded-xl border border-kate-gold/40 bg-kate-cardSoft text-kate-goldLight font-medium text-xs hover:brightness-110 transition whitespace-nowrap"
                  >
                    {isStripMode ? `Chọn ${stripSlotCount} ảnh từ máy` : 'Chọn từ thư viện'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void openCamera(true)}
                    className="touch-target px-3 py-2 rounded-xl border border-kate-gold/25 text-kate-gold/90 text-xs hover:bg-kate-bg/40 transition whitespace-nowrap"
                  >
                    Thử lại Live
                  </button>
                </div>
              </div>
            )}

            {/* ERGONOMIC ONE-HAND CAMERA DOCK */}
            <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] rounded-2xl border border-kate-gold/20 bg-kate-card/70 backdrop-blur-md p-2.5 sm:p-3 flex items-center justify-between gap-2">
              {/* Left: Latest capture thumbnail + Choose photo(s) */}
              <div className="flex items-center gap-2 shrink-0">
                {latestThumb && (
                  <button
                    type="button"
                    onClick={() =>
                      openSaveModalWith(latestThumb.blob, latestThumb.url, latestThumb.filename)
                    }
                    title="Xem nhanh ảnh vừa chụp"
                    className="w-11 h-11 rounded-xl overflow-hidden border-2 border-kate-gold/75 shadow-md shrink-0 active:scale-95 transition"
                  >
                    <img
                      src={latestThumb.url}
                      alt="Ảnh vừa chụp"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSequencing}
                  onClick={() => photoUploadRef.current?.click()}
                  className="touch-target px-3 sm:px-3.5 py-2.5 rounded-xl border border-kate-gold/35 bg-kate-bg/65 hover:bg-kate-cardSoft text-kate-goldLight text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
                >
                  <ImageIcon className="w-4 h-4 text-kate-gold shrink-0" />
                  <span>{isStripMode ? 'Chọn ảnh' : 'Chọn ảnh'}</span>
                </button>
              </div>

              {/* Center: Metallic Gold Shutter CTA (or Stop Sequence button) */}
              <button
                type="button"
                onClick={handlePrimaryCapture}
                className={`touch-target flex-1 max-w-[225px] px-4 py-3 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 whitespace-nowrap ${
                  isSequencing
                    ? 'bg-kate-crimson text-white border border-kate-gold/60 shadow-lg'
                    : 'shutter-btn text-kate-bg'
                }`}
              >
                {isSequencing ? (
                  <Square className="w-4 h-4 fill-current shrink-0" />
                ) : (
                  <Camera className="w-5 h-5 shrink-0" />
                )}
                <span className="truncate">{primaryCaptureLabel}</span>
              </button>

              {/* Right: Switch Camera + Mirror */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isSequencing}
                  onClick={() => {
                    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
                    setFacingMode(nextFacing);
                    if (mode === 'live') {
                      void openCamera(true, nextFacing);
                    } else {
                      showToast(
                        nextFacing === 'user' ? 'Đã chọn Camera trước.' : 'Đã chọn Camera sau.',
                        'info',
                      );
                    }
                  }}
                  title="Đổi camera trước / sau"
                  aria-label="Đổi camera trước hoặc sau"
                  className="touch-target w-11 h-11 rounded-xl border border-kate-gold/30 bg-kate-bg/65 hover:bg-kate-cardSoft text-kate-goldLight transition flex items-center justify-center disabled:opacity-45"
                >
                  <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 text-kate-gold" />
                </button>
                <button
                  type="button"
                  onClick={() => setMirrorCamera((v) => !v)}
                  title="Lật gương ngang"
                  aria-label="Lật gương ngang"
                  className={`touch-target w-11 h-11 rounded-xl border border-kate-gold/30 bg-kate-bg/65 hover:bg-kate-cardSoft text-kate-goldLight transition flex items-center justify-center ${
                    mirrorCamera ? 'ring-1 ring-kate-gold' : ''
                  }`}
                >
                  <FlipHorizontal2 className="w-4 h-4 sm:w-5 sm:h-5 text-kate-gold" />
                </button>
              </div>
            </div>

            {/* EXPORT & SHARE ACTION ROW (exports composited photo OR hollow transparent PNG frame when empty) */}
            <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSequencing}
                onClick={() => {
                  if (hasExportableMedia) void handleDownload();
                  else void handleExportTransparentFrame(false);
                }}
                className="touch-target px-3.5 py-3 rounded-2xl bg-kate-crimson/95 hover:bg-kate-crimson text-white font-semibold text-xs sm:text-sm border border-kate-gold/40 shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{hasExportableMedia ? exportButtonLabel : 'Tải khung rỗng PNG'}</span>
              </button>

              <button
                type="button"
                disabled={isSequencing}
                onClick={() => {
                  if (hasExportableMedia) void handleShare();
                  else void handleExportTransparentFrame(true);
                }}
                className="touch-target px-3.5 py-3 rounded-2xl border border-kate-gold/40 bg-kate-cardSoft/95 hover:bg-kate-cardSoft text-kate-goldLight font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0 text-kate-gold" />
                <span>{hasExportableMedia ? 'Chia sẻ / Lưu Ảnh' : 'Chia sẻ khung rỗng'}</span>
              </button>
            </div>

            {/* Desktop Shortcut Tips */}
            <p className="hidden lg:block text-[11px] text-kate-gold/70 text-center leading-relaxed">
              Phím tắt: <kbd className="px-1.5 py-0.5 rounded bg-kate-card border border-kate-gold/25">Space</kbd> chụp ·{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-kate-card border border-kate-gold/25">Ctrl+V</kbd> dán ảnh ·{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-kate-card border border-kate-gold/25">G</kbd> lưới mặt ·{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-kate-card border border-kate-gold/25">Ctrl+S</kbd> lưu PNG
            </p>
          </section>

          {/* RIGHT COLUMN: STUDIO CONTROL DECK & GALLERY */}
          <ControlDeck
            layoutMode={layoutMode}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            timerSeconds={timerSeconds}
            onTimerChange={setTimerSeconds}
            transform={transform}
            onZoomChange={(zoom) => setTransform((prev) => ({...prev, zoom}))}
            onRotateChange={(rotate) => setTransform((prev) => ({...prev, rotate}))}
            onRotateStep={(delta) =>
              setTransform((prev) => {
                let r = prev.rotate + delta;
                if (r > 180) r -= 360;
                if (r < -180) r += 360;
                return {...prev, rotate: r};
              })
            }
            color={color}
            onBrightnessChange={(brightness) => setColor((prev) => ({...prev, brightness}))}
            onContrastChange={(contrast) => setColor((prev) => ({...prev, contrast}))}
            onSaturationChange={(saturation) => setColor((prev) => ({...prev, saturation}))}
            onFilterChange={(filterId) => setColor((prev) => ({...prev, filterId}))}
            onResetTransform={() => {
              setColor((prev) => ({...prev, brightness: 100, contrast: 100, saturation: 100}));
              resetTransform();
            }}
            onClearMedia={() => {
              stopCameraStream();
              if (isStripMode) {
                for (let i = 0; i < 4; i++) stripSlotsRef.current[i] = null;
                setStripPreviews([null, null, null, null]);
                renderStateRef.current.stripView = 'strip';
                setStripView('strip');
              } else {
                photoSourceRef.current = null;
                filteredCacheRef.current = null;
              }
              renderStateRef.current.mode = 'empty';
              setMode('empty');
              setMirrorCamera(facingMode === 'user');
              resetTransform();
              requestAnimationFrame(() => drawPreviewOnce());
            }}
            frameMode={frameMode}
            onFrameModeChange={setFrameMode}
            frameThemeId={frameThemeId}
            onFrameThemeChange={setFrameThemeId}
            texts={texts}
            onTextChange={(field, value) => setTexts((prev) => ({...prev, [field]: value}))}
            onResetTexts={() => {
              setTexts({...DEFAULT_TEXTS});
              setFrameThemeId('emerald');
            }}
            customFrameStatus={customFrameStatus}
            customCutoutMode={customCutoutMode}
            onCustomCutoutModeChange={setCustomCutoutMode}
            blackThreshold={blackThreshold}
            onBlackThresholdChange={setBlackThreshold}
            edgeFeather={edgeFeather}
            onEdgeFeatherChange={setEdgeFeather}
            customCircleRadius={customCircleRadius}
            onCustomCircleRadiusChange={setCustomCircleRadius}
            customCircleOffsetY={customCircleOffsetY}
            onCustomCircleOffsetYChange={setCustomCircleOffsetY}
            onTriggerCustomFrameUpload={() => customFrameInputRef.current?.click()}
            onReprocessCustomFrame={() => {
              if (!customFrameRawRef.current) {
                showToast('Hãy chọn file khung ảnh trước nhé.', 'warn');
                return;
              }
              const result = processCustomFrame(customFrameRawRef.current, {
                mode: customCutoutMode,
                threshold: blackThreshold,
                feather: edgeFeather,
                circleRadius: customCircleRadius,
                circleOffsetY: customCircleOffsetY,
              });
              customOverlayRef.current = result.canvas;
              customHoleRef.current = result.hole;
              drawPreviewOnce();
              showToast('Đã khoét rỗng lại phần giữa khung!', 'success');
            }}
            onRemoveCustomFrame={() => {
              customFrameRawRef.current = null;
              customOverlayRef.current = null;
              setFrameMode('default');
              setCustomFrameStatus('Chưa tải khung tùy chỉnh nào.');
            }}
            onExportTransparentFrame={() => void handleExportTransparentFrame(false)}
            gallery={gallery}
            onSelectGalleryItem={(item) =>
              openSaveModalWith(item.blob, item.url, item.filename)
            }
            onClearGallery={() => {
              galleryRef.current.forEach((item) => {
                if (item.url) URL.revokeObjectURL(item.url);
              });
              galleryRef.current = [];
              setGallery([]);
            }}
          />
        </div>
      </main>

      {/* Modals */}
      <SaveModal
        isOpen={saveModalData.isOpen}
        imageUrl={saveModalData.url}
        filename={saveModalData.filename}
        title={saveModalData.title}
        isTransparentTemplate={saveModalData.isTransparentTemplate}
        onClose={() => setSaveModalData((prev) => ({...prev, isOpen: false}))}
        onShare={() =>
          shareExportBlob(
            saveModalData.blob ?? lastExportRef.current.blob,
            saveModalData.url ?? lastExportRef.current.url,
            saveModalData.filename || lastExportRef.current.filename,
            saveModalData.title || lastExportRef.current.title,
            saveModalData.isTransparentTemplate,
          )
        }
      />

      <InstallModal
        isOpen={installModalOpen}
        isIOS={isIOSDevice}
        isAndroid={isAndroidDevice}
        onClose={() => setInstallModalOpen(false)}
      />

      {/* Toast Stack */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none w-[92%] max-w-md"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const palette: Record<ToastKind, string> = {
            info: 'bg-kate-card/95 border-kate-gold/45 text-kate-goldLight',
            success: 'bg-emerald-950/95 border-emerald-400/50 text-emerald-100',
            warn: 'bg-amber-950/95 border-amber-400/50 text-amber-100',
            error: 'bg-red-950/95 border-red-400/50 text-red-100',
          };
          return (
            <div
              key={toast.id}
              className={`toast-enter pointer-events-auto px-4 py-2.5 rounded-2xl border shadow-xl text-xs sm:text-sm font-medium text-center backdrop-blur-md ${palette[toast.kind]}`}
            >
              {toast.message}
            </div>
          );
        })}
      </div>
    </div>
  );
}
