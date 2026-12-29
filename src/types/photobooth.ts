export const DESIGN_SIZE = 1200;
export const CIRCLE_CX = 600;
export const CIRCLE_CY = 580;
export const PHOTO_CLIP_RADIUS = 362;
export const RING_INNER_RADIUS = 367;
export const RING_OUTER_RADIUS = 385;
export const STRIP_WIDTH = 800;
export const STRIP_SLOT_WIDTH = 680;
export const STRIP_SLOT_HEIGHT = 450;
export const STRIP_HEADER_HEIGHT = 210;
export const STRIP_SLOT_GAP = 28;
export const STRIP_FOOTER_HEIGHT = 304;
export const STORAGE_KEY = 'kate_coffee_photobooth_prefs_v3';

export type BoothLayoutMode = 'single' | 'strip-3' | 'strip-4';
export type PhotoboothMode = 'empty' | 'live' | 'photo';
export type ControlTab = 'adjust' | 'filter' | 'frame';
export type FrameMode = 'default' | 'custom';
export type CameraBlockReason = 'iframe' | 'denied' | 'insecure' | 'unsupported' | 'device' | null;
export type ToastKind = 'info' | 'success' | 'warn' | 'error';

export interface FrameTexts {
  brand: string;
  sub: string;
  line1: string;
  line2: string;
}

export interface FrameTheme {
  id: string;
  name: string;
  bg1: string;
  bg2: string;
  bg3: string;
  glow: string;
  wave: string;
  leafFill: string;
  leafStroke: string;
  holeBg: string;
  textSub: string;
  textMain: string;
  swatch: string;
}

export interface FilterPreset {
  id: string;
  name: string;
  css: string;
  tint: string | null;
  swatch: string;
  params: {
    sepia: number;
    gray: number;
    sat: number;
    con: number;
    bri: number;
  };
}

export interface CustomHole {
  cx: number;
  cy: number;
  r: number;
}

export interface GalleryItem {
  id: string;
  blob: Blob;
  url: string;
  filename: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  kind: ToastKind;
}

export interface TransformState {
  panX: number;
  panY: number;
  zoom: number;
  rotate: number;
}

export interface ColorAdjustState {
  brightness: number;
  contrast: number;
  saturation: number;
  filterId: string;
}

export const DEFAULT_TEXTS: FrameTexts = {
  brand: 'KATE COFFEE',
  sub: 'TẾT ĐINH MÙI 2027',
  line1: 'ĐẬM ĐÀ VỊ GỐC',
  line2: 'TRỌN VẸN PHÚT SUM VẦY',
};

export const FRAME_THEMES: FrameTheme[] = [
  {
    id: 'emerald',
    name: 'Xanh Ngọc Kate',
    bg1: '#0E2D21',
    bg2: '#133729',
    bg3: '#0B231A',
    glow: 'rgba(34, 88, 66, 0.38)',
    wave: 'rgba(26, 70, 52, 0.32)',
    leafFill: 'rgba(34, 78, 59, 0.34)',
    leafStroke: 'rgba(46, 98, 74, 0.42)',
    holeBg: '#113224',
    textSub: '#DFC47F',
    textMain: '#F4E8C7',
    swatch: 'linear-gradient(135deg,#0E2D21,#D8B872)',
  },
  {
    id: 'crimson',
    name: 'Đỏ Son Cát Tường',
    bg1: '#5C1114',
    bg2: '#7A191D',
    bg3: '#450B0D',
    glow: 'rgba(175, 42, 46, 0.36)',
    wave: 'rgba(120, 22, 26, 0.35)',
    leafFill: 'rgba(145, 36, 40, 0.32)',
    leafStroke: 'rgba(216, 184, 114, 0.25)',
    holeBg: '#4E1114',
    textSub: '#F0D58C',
    textMain: '#FFF2D6',
    swatch: 'linear-gradient(135deg,#7A191D,#F0D58C)',
  },
  {
    id: 'ivory',
    name: 'Ngọc Trai Đón Xuân',
    bg1: '#F4EAD2',
    bg2: '#E9D9B6',
    bg3: '#DFC99B',
    glow: 'rgba(255, 250, 238, 0.55)',
    wave: 'rgba(195, 166, 108, 0.22)',
    leafFill: 'rgba(19, 64, 47, 0.14)',
    leafStroke: 'rgba(19, 64, 47, 0.22)',
    holeBg: '#123829',
    textSub: '#7B5B22',
    textMain: '#123829',
    swatch: 'linear-gradient(135deg,#F4EAD2,#123829)',
  },
];

export const FILTERS: FilterPreset[] = [
  {
    id: 'normal',
    name: 'Nguyên bản',
    css: '',
    tint: null,
    swatch: 'linear-gradient(135deg,#2a5e4a,#d8b872)',
    params: {sepia: 0, gray: 0, sat: 1, con: 1, bri: 1},
  },
  {
    id: 'warm',
    name: 'Xuân ấm áp',
    css: 'sepia(0.18) saturate(1.18) brightness(1.03)',
    tint: 'rgba(245, 198, 110, 0.08)',
    swatch: 'linear-gradient(135deg,#d97706,#fcd34d)',
    params: {sepia: 0.18, gray: 0, sat: 1.18, con: 1, bri: 1.03},
  },
  {
    id: 'vintage',
    name: 'Phim cổ điển',
    css: 'sepia(0.32) contrast(0.95) brightness(1.02)',
    tint: 'rgba(196, 155, 102, 0.12)',
    swatch: 'linear-gradient(135deg,#78350f,#d6c3a5)',
    params: {sepia: 0.32, gray: 0, sat: 1, con: 0.95, bri: 1.02},
  },
  {
    id: 'bright',
    name: 'Trong trẻo',
    css: 'brightness(1.08) contrast(1.06) saturate(1.08)',
    tint: 'rgba(255, 248, 232, 0.06)',
    swatch: 'linear-gradient(135deg,#93c5fd,#fef3c7)',
    params: {sepia: 0, gray: 0, sat: 1.08, con: 1.06, bri: 1.08},
  },
  {
    id: 'cinema',
    name: 'Rạng rỡ Tết',
    css: 'contrast(1.12) saturate(1.22)',
    tint: 'rgba(158, 42, 43, 0.07)',
    swatch: 'linear-gradient(135deg,#991b1b,#eab308)',
    params: {sepia: 0, gray: 0, sat: 1.22, con: 1.12, bri: 1},
  },
  {
    id: 'bw',
    name: 'Đen trắng',
    css: 'grayscale(1) contrast(1.12)',
    tint: null,
    swatch: 'linear-gradient(135deg,#1f2937,#e5e7eb)',
    params: {sepia: 0, gray: 1, sat: 1, con: 1.12, bri: 1},
  },
];
