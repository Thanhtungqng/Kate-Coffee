import React from 'react';
import {Download, Share2, X} from 'lucide-react';
import {isAndroid, isIOS} from '../lib/device';

interface SaveModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  filename: string;
  title?: string;
  isTransparentTemplate?: boolean;
  onClose: () => void;
  onShare: () => void;
}

export const SaveModal: React.FC<SaveModalProps> = ({
  isOpen,
  imageUrl,
  filename,
  title = 'Ảnh Kate Coffee 1200×1200',
  isTransparentTemplate = false,
  onClose,
  onShare,
}) => {
  if (!isOpen || !imageUrl) return null;

  const hintText = isTransparentTemplate
    ? 'Khung PNG đã khoét rỗng hoàn toàn phần giữa (nền trong suốt alpha = 0). Tải về để lồng ảnh trên Canva, CapCut, Photoshop hoặc gửi cho khách hàng.'
    : isIOS()
      ? 'Trên iPhone / iPad: Bấm “Lưu vào Ảnh / Chia sẻ” → chọn “Lưu hình ảnh”, hoặc nhấn giữ trực tiếp vào bức ảnh phía trên → chọn “Lưu vào Ảnh”.'
      : isAndroid()
        ? 'Trên Android: Bấm “Tải file PNG” để lưu vào thư viện Tải xuống / Ảnh, hoặc bấm “Lưu vào Ảnh / Chia sẻ” để gửi ngay qua Zalo / Facebook.'
        : 'Bấm “Tải file PNG” để lưu ảnh chất lượng cao, hoặc “Lưu vào Ảnh / Chia sẻ” để chia sẻ nhanh.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/82 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto subtle-scroll rounded-3xl border border-kate-gold/35 bg-kate-deep p-4 sm:p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h3
            id="save-modal-title"
            className="font-serif font-bold text-kate-goldLight text-base sm:text-lg truncate pr-2"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="touch-target w-10 h-10 flex items-center justify-center rounded-xl bg-kate-card text-kate-goldLight/85 hover:text-white transition shrink-0"
            aria-label="Đóng hộp lưu ảnh"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border border-kate-gold/25 transparency-grid flex items-center justify-center p-2">
          <img
            src={imageUrl}
            alt="Ảnh Kate Coffee Tết Đinh Mùi 2027"
            referrerPolicy="no-referrer"
            className="max-h-[54dvh] w-auto max-w-full h-auto block select-auto rounded-lg"
          />
        </div>

        <p className="mt-3 text-xs text-kate-goldLight/85 leading-relaxed bg-kate-card/70 border border-kate-gold/20 rounded-xl p-3">
          {hintText}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onShare}
            className="touch-target px-3 py-2.5 rounded-xl bg-kate-gold text-kate-bg font-bold text-xs sm:text-sm hover:brightness-105 transition flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Lưu vào Ảnh / Chia sẻ</span>
          </button>
          <a
            href={imageUrl}
            download={filename}
            className="touch-target px-3 py-2.5 rounded-xl border border-kate-gold/40 bg-kate-cardSoft text-kate-goldLight font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 hover:brightness-110 transition whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Tải file PNG</span>
          </a>
        </div>
      </div>
    </div>
  );
};
