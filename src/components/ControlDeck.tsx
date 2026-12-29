import React from 'react';
import {Download} from 'lucide-react';
import {CustomCutoutMode} from '../lib/frameRenderer';
import {
  BoothLayoutMode,
  ColorAdjustState,
  ControlTab,
  FILTERS,
  FRAME_THEMES,
  FrameMode,
  FrameTexts,
  GalleryItem,
  TransformState,
} from '../types/photobooth';

interface ControlDeckProps {
  layoutMode: BoothLayoutMode;
  activeTab: ControlTab;
  onTabChange: (tab: ControlTab) => void;
  timerSeconds: number;
  onTimerChange: (seconds: number) => void;
  transform: TransformState;
  onZoomChange: (zoom: number) => void;
  onRotateChange: (deg: number) => void;
  onRotateStep: (delta: number) => void;
  color: ColorAdjustState;
  onBrightnessChange: (val: number) => void;
  onContrastChange: (val: number) => void;
  onSaturationChange: (val: number) => void;
  onFilterChange: (filterId: string) => void;
  onResetTransform: () => void;
  onClearMedia: () => void;
  frameMode: FrameMode;
  onFrameModeChange: (mode: FrameMode) => void;
  frameThemeId: string;
  onFrameThemeChange: (themeId: string) => void;
  texts: FrameTexts;
  onTextChange: (field: keyof FrameTexts, value: string) => void;
  onResetTexts: () => void;
  customFrameStatus: string;
  customCutoutMode: CustomCutoutMode;
  onCustomCutoutModeChange: (mode: CustomCutoutMode) => void;
  blackThreshold: number;
  onBlackThresholdChange: (val: number) => void;
  edgeFeather: number;
  onEdgeFeatherChange: (val: number) => void;
  customCircleRadius: number;
  onCustomCircleRadiusChange: (val: number) => void;
  customCircleOffsetY: number;
  onCustomCircleOffsetYChange: (val: number) => void;
  onTriggerCustomFrameUpload: () => void;
  onReprocessCustomFrame: () => void;
  onRemoveCustomFrame: () => void;
  onExportTransparentFrame: () => void;
  gallery: GalleryItem[];
  onSelectGalleryItem: (item: GalleryItem) => void;
  onClearGallery: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  layoutMode,
  activeTab,
  onTabChange,
  timerSeconds,
  onTimerChange,
  transform,
  onZoomChange,
  onRotateChange,
  onRotateStep,
  color,
  onBrightnessChange,
  onContrastChange,
  onSaturationChange,
  onFilterChange,
  onResetTransform,
  onClearMedia,
  frameMode,
  onFrameModeChange,
  frameThemeId,
  onFrameThemeChange,
  texts,
  onTextChange,
  onResetTexts,
  customFrameStatus,
  customCutoutMode,
  onCustomCutoutModeChange,
  blackThreshold,
  onBlackThresholdChange,
  edgeFeather,
  onEdgeFeatherChange,
  customCircleRadius,
  onCustomCircleRadiusChange,
  customCircleOffsetY,
  onCustomCircleOffsetYChange,
  onTriggerCustomFrameUpload,
  onReprocessCustomFrame,
  onRemoveCustomFrame,
  onExportTransparentFrame,
  gallery,
  onSelectGalleryItem,
  onClearGallery,
}) => {
  const isStripMode = layoutMode !== 'single';
  const tabs: {key: ControlTab; label: string}[] = [
    {key: 'adjust', label: 'Căn chỉnh'},
    {key: 'filter', label: 'Bộ lọc màu'},
    {key: 'frame', label: 'Khung & Chữ'},
  ];

  const timerOptions = [
    {value: 0, label: isStripMode ? 'Mặc định 3s' : 'Chụp ngay'},
    {value: 3, label: '3 giây'},
    {value: 5, label: '5 giây'},
  ];

  return (
    <aside className="lg:col-span-5 flex flex-col gap-4 w-full max-w-[390px] sm:max-w-[500px] lg:max-w-none mx-auto">
      <div className="rounded-3xl border border-kate-gold/25 bg-kate-card/75 backdrop-blur-md p-4 sm:p-5 shadow-2xl">
        {/* 3-Tab Switcher */}
        <div
          className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-kate-bg/70 border border-kate-gold/15 mb-4"
          role="tablist"
          aria-label="Bảng tùy chỉnh ảnh"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.key)}
                className={`touch-target py-2 px-2 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-kate-gold text-kate-bg shadow-sm'
                    : 'text-kate-goldLight/75 hover:text-kate-goldLight'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: CĂN CHỈNH */}
        {activeTab === 'adjust' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-kate-goldLight/90">
                  {isStripMode ? 'Đếm ngược mỗi tấm' : 'Hẹn giờ chụp'}
                </span>
                <span className="text-[11px] text-kate-gold/75">
                  {isStripMode ? 'Tự động chụp liên tiếp' : 'Dùng với Live Camera'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {timerOptions.map((opt) => {
                  const active = timerSeconds === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onTimerChange(opt.value)}
                      className={`touch-target py-2 px-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? 'bg-kate-gold text-kate-bg border-kate-gold'
                          : 'bg-kate-bg/55 text-kate-goldLight border-kate-gold/25 hover:bg-kate-cardSoft/70'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="zoomSlider" className="font-medium text-kate-goldLight/90">
                  Thu phóng ảnh
                </label>
                <span className="font-semibold text-kate-gold tabular-nums">
                  {Math.round(transform.zoom * 100)}%
                </span>
              </div>
              <input
                id="zoomSlider"
                type="range"
                min={50}
                max={400}
                step={1}
                value={Math.round(transform.zoom * 100)}
                onChange={(e) => onZoomChange(Number(e.target.value) / 100)}
                className="gold-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="rotateSlider" className="font-medium text-kate-goldLight/90">
                  Xoay góc
                </label>
                <span className="font-semibold text-kate-gold tabular-nums">
                  {Math.round(transform.rotate)}°
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRotateStep(-90)}
                  className="touch-target px-3 py-1.5 rounded-xl border border-kate-gold/25 bg-kate-bg/60 hover:bg-kate-cardSoft text-kate-goldLight text-xs font-medium transition shrink-0 whitespace-nowrap"
                >
                  -90°
                </button>
                <input
                  id="rotateSlider"
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={Math.round(transform.rotate)}
                  onChange={(e) => onRotateChange(Number(e.target.value))}
                  className="gold-slider"
                />
                <button
                  type="button"
                  onClick={() => onRotateStep(90)}
                  className="touch-target px-3 py-1.5 rounded-xl border border-kate-gold/25 bg-kate-bg/60 hover:bg-kate-cardSoft text-kate-goldLight text-xs font-medium transition shrink-0 whitespace-nowrap"
                >
                  +90°
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="brightnessSlider" className="font-medium text-kate-goldLight/90">
                  Độ sáng khuôn mặt
                </label>
                <span className="font-semibold text-kate-gold tabular-nums">
                  {color.brightness}%
                </span>
              </div>
              <input
                id="brightnessSlider"
                type="range"
                min={60}
                max={160}
                step={1}
                value={color.brightness}
                onChange={(e) => onBrightnessChange(Number(e.target.value))}
                className="gold-slider"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onResetTransform}
                className="touch-target px-3 py-2.5 rounded-xl border border-kate-gold/30 bg-kate-bg/55 hover:bg-kate-cardSoft text-kate-goldLight text-xs font-medium transition whitespace-nowrap"
              >
                Căn giữa mặc định
              </button>
              <button
                type="button"
                onClick={onClearMedia}
                className="touch-target px-3 py-2.5 rounded-xl border border-red-400/30 bg-red-950/35 hover:bg-red-900/45 text-red-200 text-xs font-medium transition whitespace-nowrap"
              >
                Xóa ảnh / Tắt cam
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: BỘ LỌC MÀU */}
        {activeTab === 'filter' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-kate-goldLight/90 mb-2">Chọn tông màu Tết</p>
              <div className="grid grid-cols-3 gap-2">
                {FILTERS.map((preset) => {
                  const active = color.filterId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onFilterChange(preset.id)}
                      className={`touch-target p-2 rounded-2xl border text-left transition flex flex-col gap-1.5 ${
                        active
                          ? 'border-kate-gold bg-kate-gold/20 ring-1 ring-kate-gold'
                          : 'border-kate-gold/20 bg-kate-bg/55 hover:bg-kate-cardSoft/60'
                      }`}
                    >
                      <span
                        className="w-full h-6 rounded-lg block border border-white/15"
                        style={{background: preset.swatch}}
                      />
                      <span className="text-[11px] font-medium text-kate-goldLight truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="contrastSlider" className="font-medium text-kate-goldLight/90">
                  Tương phản
                </label>
                <span className="font-semibold text-kate-gold tabular-nums">{color.contrast}%</span>
              </div>
              <input
                id="contrastSlider"
                type="range"
                min={70}
                max={140}
                step={1}
                value={color.contrast}
                onChange={(e) => onContrastChange(Number(e.target.value))}
                className="gold-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="saturationSlider" className="font-medium text-kate-goldLight/90">
                  Độ tươi màu
                </label>
                <span className="font-semibold text-kate-gold tabular-nums">
                  {color.saturation}%
                </span>
              </div>
              <input
                id="saturationSlider"
                type="range"
                min={0}
                max={160}
                step={1}
                value={color.saturation}
                onChange={(e) => onSaturationChange(Number(e.target.value))}
                className="gold-slider"
              />
            </div>
          </div>
        )}

        {/* TAB 3: KHUNG & CHỮ */}
        {activeTab === 'frame' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onFrameModeChange('default')}
                className={`touch-target py-2.5 px-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                  frameMode === 'default'
                    ? 'bg-kate-gold text-kate-bg border-kate-gold'
                    : 'bg-kate-bg/60 text-kate-goldLight border-kate-gold/25 hover:bg-kate-cardSoft/70'
                }`}
              >
                Khung Kate Coffee
              </button>
              <button
                type="button"
                onClick={() => onFrameModeChange('custom')}
                className={`touch-target py-2.5 px-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                  frameMode === 'custom'
                    ? 'bg-kate-gold text-kate-bg border-kate-gold'
                    : 'bg-kate-bg/60 text-kate-goldLight border-kate-gold/25 hover:bg-kate-cardSoft/70'
                }`}
              >
                Tải file khung gốc
              </button>
            </div>

            {frameMode === 'default' ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-kate-goldLight/85 mb-2">Sắc màu khung Tết</p>
                  <div className="grid grid-cols-3 gap-2">
                    {FRAME_THEMES.map((theme) => {
                      const active = frameThemeId === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => onFrameThemeChange(theme.id)}
                          className={`touch-target p-2 rounded-2xl border text-left transition flex flex-col gap-1.5 ${
                            active
                              ? 'border-kate-gold bg-kate-gold/20 ring-1 ring-kate-gold'
                              : 'border-kate-gold/20 bg-kate-bg/55 hover:bg-kate-cardSoft/60'
                          }`}
                        >
                          <span
                            className="w-full h-6 rounded-lg block border border-white/20"
                            style={{background: theme.swatch}}
                          />
                          <span className="text-[11px] font-medium text-kate-goldLight leading-tight truncate">
                            {theme.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="frameBrandInput"
                    className="block text-xs text-kate-goldLight/85 mb-1"
                  >
                    Tên thương hiệu (dưới logo KK)
                  </label>
                  <input
                    id="frameBrandInput"
                    type="text"
                    maxLength={28}
                    value={texts.brand}
                    onChange={(e) => onTextChange('brand', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-kate-bg/80 border border-kate-gold/30 text-kate-goldLight placeholder-kate-gold/40 focus:outline-none focus:border-kate-gold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="frameSubInput"
                    className="block text-xs text-kate-goldLight/85 mb-1"
                  >
                    Dòng chủ đề nhỏ
                  </label>
                  <input
                    id="frameSubInput"
                    type="text"
                    maxLength={36}
                    value={texts.sub}
                    onChange={(e) => onTextChange('sub', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-kate-bg/80 border border-kate-gold/30 text-kate-goldLight placeholder-kate-gold/40 focus:outline-none focus:border-kate-gold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="frameLine1Input"
                    className="block text-xs text-kate-goldLight/85 mb-1"
                  >
                    Khẩu hiệu dòng 1
                  </label>
                  <input
                    id="frameLine1Input"
                    type="text"
                    maxLength={32}
                    value={texts.line1}
                    onChange={(e) => onTextChange('line1', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-kate-bg/80 border border-kate-gold/30 text-kate-goldLight placeholder-kate-gold/40 focus:outline-none focus:border-kate-gold"
                  />
                </div>

                <div>
                  <label
                    htmlFor="frameLine2Input"
                    className="block text-xs text-kate-goldLight/85 mb-1"
                  >
                    Khẩu hiệu dòng 2
                  </label>
                  <input
                    id="frameLine2Input"
                    type="text"
                    maxLength={36}
                    value={texts.line2}
                    onChange={(e) => onTextChange('line2', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-kate-bg/80 border border-kate-gold/30 text-kate-goldLight placeholder-kate-gold/40 focus:outline-none focus:border-kate-gold"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onExportTransparentFrame}
                    className="touch-target w-full py-2.5 px-3 rounded-xl bg-kate-gold/20 hover:bg-kate-gold/30 border border-kate-gold/45 text-xs font-semibold text-kate-goldLight transition flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-kate-gold shrink-0" />
                    <span>Tải khung khoét rỗng (PNG trong suốt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetTexts}
                    className="touch-target w-full py-2 rounded-xl border border-kate-gold/25 text-xs text-kate-gold hover:bg-kate-cardSoft/60 transition"
                  >
                    Khôi phục chữ &amp; màu gốc
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl bg-kate-bg/60 border border-kate-gold/20 p-3 text-xs text-kate-goldLight/80 leading-relaxed">
                  Tải ảnh khung (PNG/JPG). Ứng dụng sẽ tự động khoét rỗng phần giữa thành trong suốt
                  (hoặc khoét tròn chuẩn tâm) để lồng ảnh vào.
                </div>
                <button
                  type="button"
                  onClick={onTriggerCustomFrameUpload}
                  className="touch-target w-full py-2.5 rounded-xl bg-kate-gold text-kate-bg font-semibold text-xs hover:brightness-105 transition"
                >
                  Chọn file khung ảnh từ thiết bị
                </button>
                <p className="text-[11px] text-kate-gold/80">{customFrameStatus}</p>

                {/* Cutout Method Switcher */}
                <div>
                  <p className="text-xs text-kate-goldLight/85 mb-1.5">Kiểu khoét rỗng phần giữa</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCustomCutoutModeChange('auto')}
                      className={`touch-target py-2 px-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                        customCutoutMode === 'auto'
                          ? 'bg-kate-gold text-kate-bg border-kate-gold'
                          : 'bg-kate-bg/60 text-kate-goldLight border-kate-gold/25 hover:bg-kate-cardSoft/70'
                      }`}
                    >
                      Tự động tách màu
                    </button>
                    <button
                      type="button"
                      onClick={() => onCustomCutoutModeChange('circle')}
                      className={`touch-target py-2 px-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                        customCutoutMode === 'circle'
                          ? 'bg-kate-gold text-kate-bg border-kate-gold'
                          : 'bg-kate-bg/60 text-kate-goldLight border-kate-gold/25 hover:bg-kate-cardSoft/70'
                      }`}
                    >
                      Khoét tròn chuẩn tâm
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  {customCutoutMode === 'auto' ? (
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label htmlFor="thresholdSlider" className="text-kate-goldLight/90">
                          Ngưỡng tách màu giữa
                        </label>
                        <span className="text-kate-gold font-semibold tabular-nums">
                          {blackThreshold}
                        </span>
                      </div>
                      <input
                        id="thresholdSlider"
                        type="range"
                        min={8}
                        max={90}
                        step={1}
                        value={blackThreshold}
                        onChange={(e) => onBlackThresholdChange(Number(e.target.value))}
                        className="gold-slider"
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <label htmlFor="circleRadiusSlider" className="text-kate-goldLight/90">
                            Bán kính lỗ khoét tròn
                          </label>
                          <span className="text-kate-gold font-semibold tabular-nums">
                            {customCircleRadius}px
                          </span>
                        </div>
                        <input
                          id="circleRadiusSlider"
                          type="range"
                          min={200}
                          max={520}
                          step={2}
                          value={customCircleRadius}
                          onChange={(e) => onCustomCircleRadiusChange(Number(e.target.value))}
                          className="gold-slider"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <label htmlFor="circleOffsetYSlider" className="text-kate-goldLight/90">
                            Dịch tâm lỗ theo chiều dọc
                          </label>
                          <span className="text-kate-gold font-semibold tabular-nums">
                            {customCircleOffsetY > 0 ? `+${customCircleOffsetY}` : customCircleOffsetY}px
                          </span>
                        </div>
                        <input
                          id="circleOffsetYSlider"
                          type="range"
                          min={-180}
                          max={180}
                          step={2}
                          value={customCircleOffsetY}
                          onChange={(e) => onCustomCircleOffsetYChange(Number(e.target.value))}
                          className="gold-slider"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <label htmlFor="featherSlider" className="text-kate-goldLight/90">
                        Làm mềm viền khoét
                      </label>
                      <span className="text-kate-gold font-semibold tabular-nums">
                        {edgeFeather}px
                      </span>
                    </div>
                    <input
                      id="featherSlider"
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={edgeFeather}
                      onChange={(e) => onEdgeFeatherChange(Number(e.target.value))}
                      className="gold-slider"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onReprocessCustomFrame}
                      className="touch-target py-2 rounded-xl border border-kate-gold/30 bg-kate-cardSoft text-xs text-kate-goldLight hover:brightness-110 transition whitespace-nowrap"
                    >
                      Khoét rỗng lại
                    </button>
                    <button
                      type="button"
                      onClick={onRemoveCustomFrame}
                      className="touch-target py-2 rounded-xl border border-red-400/30 bg-red-950/35 text-xs text-red-200 hover:bg-red-900/45 transition whitespace-nowrap"
                    >
                      Xóa khung tải lên
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onExportTransparentFrame}
                    className="touch-target w-full py-2.5 px-3 rounded-xl bg-kate-gold/20 hover:bg-kate-gold/30 border border-kate-gold/45 text-xs font-semibold text-kate-goldLight transition flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-kate-gold shrink-0" />
                    <span>Tải khung đã khoét rỗng (PNG)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Session Gallery */}
      <div className="rounded-3xl border border-kate-gold/20 bg-kate-card/65 p-4">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <h2 className="font-semibold text-kate-goldLight">Ảnh vừa lưu</h2>
            <span aria-hidden="true" className="text-kate-gold/45">
              ·
            </span>
            <span className="text-xs font-medium text-kate-gold tabular-nums">
              {gallery.length} ảnh
            </span>
          </div>
          {gallery.length > 0 && (
            <button
              type="button"
              onClick={onClearGallery}
              className="text-[11px] text-kate-gold/80 hover:text-red-300 transition whitespace-nowrap"
            >
              Xóa tất cả
            </button>
          )}
        </div>

        <div className="flex gap-2.5 overflow-x-auto subtle-scroll pb-1">
          {gallery.length === 0 ? (
            <p className="text-[11px] text-kate-gold/65 py-2 leading-relaxed">
              Các ảnh bạn chụp hoặc xuất sẽ hiện ở đây để mở lại và lưu nhanh vào máy.
            </p>
          ) : (
            gallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectGalleryItem(item)}
                title="Chạm để xem & lưu ảnh này"
                className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-kate-gold/35 hover:border-kate-gold transition active:scale-95"
              >
                <img
                  src={item.url}
                  alt="Ảnh đã chụp Kate Coffee"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
