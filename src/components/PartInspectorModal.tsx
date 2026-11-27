import React, { useState, useEffect } from 'react';
import { X, Cpu, Shield, Eye, Wrench, Battery, Radio, ZoomIn, ZoomOut, Maximize2, Sparkles, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { JetBotPartInfo } from '../three/jetbotModel';
import { soundManager } from '../game/soundManager';

interface PartInspectorModalProps {
  part: JetBotPartInfo | null;
  onClose: () => void;
  language: 'vi' | 'en';
}

export const PartInspectorModal: React.FC<PartInspectorModalProps> = ({
  part,
  onClose,
  language,
}) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [imgZoomed, setImgZoomed] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    setActivePhotoIndex(0);
    setImgZoomed(false);
  }, [part?.id]);

  if (!part) return null;
  const isVi = language === 'vi';

  const photos =
    part.galleryPhotos && part.galleryPhotos.length > 0
      ? part.galleryPhotos
      : part.realPhotoUrl
      ? [
          {
            url: part.realPhotoUrl,
            captionVi: part.realPhotoLabelVi || part.nameVi,
            captionEn: part.realPhotoLabelEn || part.nameEn,
          },
        ]
      : [];

  const safeIdx = activePhotoIndex < photos.length ? activePhotoIndex : 0;
  const currentPhoto = photos[safeIdx];

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case 'compute':
        return {
          icon: <Cpu className="w-4 h-4 text-cyan-400" />,
          colorText: 'text-cyan-400',
          bgBadge: 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300',
          label: isVi ? 'XỬ LÝ TRÍ TUỆ NHÂN TẠO' : 'AI COMPUTE UNIT',
        };
      case 'vision':
        return {
          icon: <Eye className="w-4 h-4 text-emerald-400" />,
          colorText: 'text-emerald-400',
          bgBadge: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300',
          label: isVi ? 'THỊ GIÁC MÁY TÍNH' : 'COMPUTER VISION',
        };
      case 'drive':
        return {
          icon: <Wrench className="w-4 h-4 text-amber-400" />,
          colorText: 'text-amber-400',
          bgBadge: 'bg-amber-950/80 border-amber-500/40 text-amber-300',
          label: isVi ? 'TRUYỀN ĐỘNG & BÁNH XE' : 'DRIVE & WHEELS',
        };
      case 'sensor':
        return {
          icon: <Radio className="w-4 h-4 text-sky-400" />,
          colorText: 'text-sky-400',
          bgBadge: 'bg-sky-950/80 border-sky-500/40 text-sky-300',
          label: isVi ? 'CẢM BIẾN & ĐỊNH VỊ' : 'SENSORS & TELEMETRY',
        };
      case 'power':
        return {
          icon: <Battery className="w-4 h-4 text-blue-400" />,
          colorText: 'text-blue-400',
          bgBadge: 'bg-blue-950/80 border-blue-500/40 text-blue-300',
          label: isVi ? 'NGUỒN & NĂNG LƯỢNG' : 'POWER & BATTERY',
        };
      default:
        return {
          icon: <Shield className="w-4 h-4 text-zinc-400" />,
          colorText: 'text-zinc-300',
          bgBadge: 'bg-zinc-900 border-zinc-700 text-zinc-300',
          label: isVi ? 'KẾT CẤU CƠ KHÍ' : 'MECHANICAL FRAME',
        };
    }
  };

  const theme = getCategoryTheme(part.category);
  const photoCaption = currentPhoto
    ? isVi
      ? currentPhoto.captionVi
      : currentPhoto.captionEn
    : isVi
    ? part.realPhotoLabelVi || part.nameVi
    : part.realPhotoLabelEn || part.nameEn;

  const activePhotoUrl = currentPhoto ? currentPhoto.url : part.realPhotoUrl;

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length <= 1) return;
    soundManager.playClick();
    setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length <= 1) return;
    soundManager.playClick();
    setActivePhotoIndex((prev) => (prev + 1) % photos.length);
  };

  return (
    <>
      {/* SIDEBAR INSPECTOR DRAWER / CARD */}
      <div className="fixed top-20 right-4 sm:right-6 z-40 max-w-md w-full bg-zinc-950/95 border border-zinc-700/80 rounded-2xl p-4 sm:p-5 shadow-[0_16px_50px_rgba(0,0,0,0.85)] pointer-events-auto select-none backdrop-blur-md max-h-[calc(100vh-130px)] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 shadow-inner">
              {theme.icon}
            </div>
            <div>
              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border font-bold ${theme.bgBadge}`}>
                {theme.label}
              </span>
              <h4 className="text-sm sm:text-base font-bold text-zinc-100 leading-tight mt-1">
                {isVi ? part.nameVi : part.nameEn}
              </h4>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer border border-transparent hover:border-zinc-700"
            title={isVi ? 'Đóng' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* REAL HARDWARE PHOTOGRAPH CARD */}
        {activePhotoUrl && (
          <div className="relative group mb-4 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-900 shadow-md">
            {/* Real photo badge */}
            <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-950/85 border border-zinc-600/80 text-[10px] font-mono text-cyan-300 font-bold shadow-md">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>
                {isVi ? 'ẢNH CHỤP THỰC TẾ' : 'HARDWARE PHOTO'}
                {photos.length > 1 ? ` (${safeIdx + 1}/${photos.length})` : ''}
              </span>
            </div>

            {/* Expand / Lightbox CTA button */}
            <button
              onClick={() => {
                soundManager.playClick();
                setIsLightboxOpen(true);
              }}
              className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-lg bg-zinc-950/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-cyan-300 transition-colors shadow-md cursor-pointer"
              title={isVi ? 'Phóng to ảnh thật' : 'Enlarge real photo'}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            {/* Image container */}
            <div
              className="relative w-full h-44 sm:h-48 overflow-hidden cursor-pointer bg-zinc-950 flex items-center justify-center"
              onClick={() => {
                soundManager.playClick();
                setIsLightboxOpen(true);
              }}
            >
              <img
                src={activePhotoUrl}
                alt={isVi ? part.nameVi : part.nameEn}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60" />

              {photos.length > 1 && (
                <>
                  <button
                    onClick={handlePrevPhoto}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-full bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors cursor-pointer"
                    title={isVi ? 'Ảnh trước' : 'Previous photo'}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextPhoto}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-full bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors cursor-pointer"
                    title={isVi ? 'Ảnh tiếp' : 'Next photo'}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail switcher strip when multiple photos exist */}
            {photos.length > 1 && (
              <div className="flex items-center gap-1.5 px-2.5 pt-2 pb-1 bg-zinc-950/90 border-t border-zinc-800 overflow-x-auto">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.url + idx}
                    onClick={() => {
                      soundManager.playClick();
                      setActivePhotoIndex(idx);
                    }}
                    className={`relative shrink-0 w-14 h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      idx === safeIdx
                        ? 'border-cyan-400 ring-1 ring-cyan-400/70 opacity-100'
                        : 'border-zinc-700 opacity-60 hover:opacity-95'
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={`thumb-${idx}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Photo caption footer */}
            <div className="p-2.5 bg-zinc-900/90 border-t border-zinc-800">
              <p className="text-[11px] font-mono text-zinc-300 line-clamp-2">
                📸 {photoCaption}
              </p>
            </div>
          </div>
        )}

        {/* Detailed Explanation */}
        <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/80 mb-3.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
            {isVi ? 'CHI TIẾT KỸ THUẬT & CÔNG NĂNG' : 'TECHNICAL SPECIFICATION'}
          </span>
          <p className="text-xs text-zinc-300 leading-relaxed font-sans">
            {isVi ? part.specVi : part.specEn}
          </p>
        </div>

        {/* Key-Value Specifications Table */}
        {part.specsTable && part.specsTable.length > 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 mb-3.5 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-2 font-semibold">
              {isVi ? 'BẢNG THÔNG SỐ VẬT LÝ' : 'PHYSICAL PARAMETERS'}
            </span>
            <div className="space-y-1.5">
              {part.specsTable.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 text-xs border-b border-zinc-800/50 pb-1.5 last:border-0 last:pb-0"
                >
                  <span className="text-zinc-400 font-mono text-[11px] shrink-0">
                    {isVi ? row.labelVi : row.labelEn}:
                  </span>
                  <span className="font-semibold text-zinc-200 text-right text-[11px] break-words">
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Telemetry Status Bar */}
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 pt-2 border-t border-zinc-800/70">
          <span>PART-ID: <span className="text-zinc-300 font-semibold">{part.id}</span></span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isVi ? 'HOẠT ĐỘNG TỐT' : 'NOMINAL'}</span>
          </span>
        </div>
      </div>

      {/* FULL-SIZE LIGHTBOX OVERLAY FOR REAL PHOTOGRAPH */}
      {isLightboxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/90 backdrop-blur-md pointer-events-auto select-none">
          <div className="relative max-w-4xl w-full max-h-[90vh] bg-zinc-900 border border-zinc-700 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            {/* Lightbox Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-zinc-100">
                  {isVi ? 'Ảnh Chụp Thực Tế Bộ Phận Robot' : 'Real Hardware Photograph'} - {isVi ? part.nameVi : part.nameEn}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setImgZoomed(!imgZoomed)}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                  title={imgZoomed ? 'Thu nhỏ' : 'Phóng to'}
                >
                  {imgZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsLightboxOpen(false);
                    setImgZoomed(false);
                  }}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/50 hover:text-rose-300 text-zinc-300 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lightbox Body */}
            <div className="relative flex-1 overflow-auto bg-black p-2 flex items-center justify-center min-h-[360px]">
              <img
                src={activePhotoUrl}
                alt={isVi ? part.nameVi : part.nameEn}
                className={`transition-all duration-300 rounded-xl object-contain ${
                  imgZoomed ? 'max-w-none w-[150%] cursor-zoom-out' : 'max-h-[70vh] w-auto cursor-zoom-in'
                }`}
                onClick={() => setImgZoomed(!imgZoomed)}
              />

              {photos.length > 1 && (
                <>
                  <button
                    onClick={handlePrevPhoto}
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-zinc-950/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 transition-colors cursor-pointer"
                    title={isVi ? 'Ảnh trước' : 'Previous photo'}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleNextPhoto}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-zinc-950/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 transition-colors cursor-pointer"
                    title={isVi ? 'Ảnh tiếp' : 'Next photo'}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Lightbox Footer */}
            <div className="px-5 py-3 bg-zinc-950 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-400">
              <span>{photoCaption}</span>
              <span className="text-cyan-400">
                {photos.length > 1 ? `[${safeIdx + 1}/${photos.length}] ` : ''}
                {activePhotoUrl}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
