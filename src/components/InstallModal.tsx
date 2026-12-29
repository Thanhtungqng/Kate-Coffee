import React from 'react';
import {Share, Smartphone, X} from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onClose: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  isIOS,
  isAndroid,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-kate-gold/40 bg-kate-deep p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-kate-gold shrink-0" />
            <h3
              id="install-modal-title"
              className="font-serif font-bold text-kate-goldLight text-base sm:text-lg"
            >
              Cài Kate Coffee lên điện thoại
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target w-10 h-10 flex items-center justify-center rounded-xl bg-kate-card text-kate-goldLight/85 hover:text-white transition"
            aria-label="Đóng hướng dẫn cài đặt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-kate-goldLight/90 leading-relaxed">
          {isIOS ? (
            <>
              <div className="rounded-2xl bg-kate-card/75 border border-kate-gold/25 p-3.5 space-y-2.5">
                <p className="font-semibold text-kate-goldLight">
                  Hướng dẫn cài trên iPhone / iPad (Safari):
                </p>
                <p className="flex items-start gap-2">
                  <Share className="w-4 h-4 text-kate-gold shrink-0 mt-0.5" />
                  <span>
                    <strong>Bước 1:</strong> Chạm biểu tượng <strong>Chia sẻ</strong> (ô vuông có mũi
                    tên hướng lên) ở thanh dưới cùng của Safari.
                  </span>
                </p>
                <p>
                  <strong>Bước 2:</strong> Cuộn xuống chọn{' '}
                  <strong>“Thêm vào MH chính” (Add to Home Screen)</strong> rồi bấm{' '}
                  <strong>Thêm</strong>.
                </p>
              </div>
              <p className="text-[11px] text-kate-gold/80">
                Sau khi thêm, biểu tượng Kate Coffee sẽ xuất hiện ngoài màn hình chính và mở toàn màn
                hình như ứng dụng thật.
              </p>
            </>
          ) : isAndroid ? (
            <>
              <div className="rounded-2xl bg-kate-card/75 border border-kate-gold/25 p-3.5 space-y-2">
                <p className="font-semibold text-kate-goldLight">
                  Hướng dẫn cài trên điện thoại Android (Chrome):
                </p>
                <p>
                  <strong>Bước 1:</strong> Chạm dấu <strong>⋮ (3 chấm)</strong> ở góc trên bên phải
                  trình duyệt Chrome.
                </p>
                <p>
                  <strong>Bước 2:</strong> Chọn <strong>“Cài đặt ứng dụng”</strong> hoặc{' '}
                  <strong>“Thêm vào màn hình chính”</strong>.
                </p>
              </div>
              <p className="text-[11px] text-kate-gold/80">
                Biểu tượng Kate Coffee sẽ được thêm ra màn hình chính để mở nhanh và chạy mượt cả khi
                mạng yếu.
              </p>
            </>
          ) : (
            <div className="rounded-2xl bg-kate-card/75 border border-kate-gold/25 p-3.5 space-y-2">
              <p className="font-semibold text-kate-goldLight">
                Cài đặt lên điện thoại iOS &amp; Android:
              </p>
              <p>
                Mở liên kết ứng dụng này bằng <strong>Safari (iPhone)</strong> hoặc{' '}
                <strong>Chrome (Android)</strong> rồi chọn <strong>Thêm vào màn hình chính</strong>{' '}
                để sử dụng toàn màn hình như một ứng dụng di động.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="touch-target mt-4 w-full py-2.5 rounded-xl bg-kate-gold text-kate-bg font-bold text-xs sm:text-sm hover:brightness-105 transition"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
};
