import React from 'react';
import {Camera, Plus, RotateCcw, X} from 'lucide-react';

export interface StripSlotPreview {
  index: number;
  previewUrl: string | null;
}

interface StripSlotTrayProps {
  slotCount: 3 | 4;
  slots: StripSlotPreview[];
  activeSlotIndex: number | null;
  isLiveCamera: boolean;
  isSequencing: boolean;
  onSelectSlotUpload: (index: number) => void;
  onRetakeSlotLive: (index: number) => void;
  onRemoveSlot: (index: number) => void;
  onClearAllSlots: () => void;
}

export const StripSlotTray: React.FC<StripSlotTrayProps> = ({
  slotCount,
  slots,
  activeSlotIndex,
  isLiveCamera,
  isSequencing,
  onSelectSlotUpload,
  onRetakeSlotLive,
  onRemoveSlot,
  onClearAllSlots,
}) => {
  const filledCount = slots.filter((s) => s.previewUrl !== null).length;

  return (
    <div className="w-full max-w-[390px] sm:max-w-[500px] lg:max-w-[600px] rounded-2xl border border-kate-gold/25 bg-kate-card/70 backdrop-blur-md p-3">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-kate-goldLight">
            Chuỗi ảnh dải {slotCount} tấm
          </span>
          <span aria-hidden="true" className="text-kate-gold/45">
            ·
          </span>
          <span className="text-kate-gold font-medium tabular-nums">
            {filledCount}/{slotCount} tấm
          </span>
        </div>

        {filledCount > 0 && !isSequencing && (
          <button
            type="button"
            onClick={onClearAllSlots}
            className="text-[11px] text-kate-gold/80 hover:text-red-300 transition flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Chụp mới</span>
          </button>
        )}
      </div>

      <div
        className={`grid gap-2 ${slotCount === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}
      >
        {slots.map((slot) => {
          const isCurrent = activeSlotIndex === slot.index;
          const hasImg = slot.previewUrl !== null;

          return (
            <div
              key={slot.index}
              className={`relative aspect-[4/3] rounded-xl overflow-hidden border transition ${
                isCurrent
                  ? 'border-kate-gold ring-2 ring-kate-gold/60 bg-kate-cardSoft'
                  : hasImg
                    ? 'border-kate-gold/40 bg-kate-bg/70'
                    : 'border-dashed border-kate-gold/30 bg-kate-bg/50'
              }`}
            >
              {hasImg && slot.previewUrl ? (
                <>
                  <img
                    src={slot.previewUrl}
                    alt={`Ảnh số ${slot.index + 1} trong dải`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {!isSequencing && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35 flex flex-col justify-between p-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-kate-goldLight tabular-nums drop-shadow">
                          0{slot.index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveSlot(slot.index)}
                          aria-label={`Xóa ảnh số ${slot.index + 1}`}
                          className="w-5 h-5 rounded-md bg-black/65 hover:bg-red-700 text-white flex items-center justify-center transition"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          isLiveCamera
                            ? onRetakeSlotLive(slot.index)
                            : onSelectSlotUpload(slot.index)
                        }
                        className="w-full py-1 rounded-md bg-black/65 hover:bg-kate-gold hover:text-kate-bg text-[10px] font-semibold text-kate-goldLight transition flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Camera className="w-2.5 h-2.5 shrink-0" />
                        <span>{isLiveCamera ? 'Chụp lại' : 'Đổi ảnh'}</span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={isSequencing}
                  onClick={() =>
                    isLiveCamera
                      ? onRetakeSlotLive(slot.index)
                      : onSelectSlotUpload(slot.index)
                  }
                  className="w-full h-full flex flex-col items-center justify-center gap-1 text-kate-gold/80 hover:text-kate-goldLight hover:bg-kate-cardSoft/40 transition disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[10px] font-semibold tabular-nums">
                    Tấm {slot.index + 1}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
