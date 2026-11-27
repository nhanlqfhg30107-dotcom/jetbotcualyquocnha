import React from 'react';
import { X, Shield, Crosshair, Flame, Zap, Play } from 'lucide-react';
import { ChaseDifficulty } from '../three/viewportEngine';
import { soundManager } from '../game/soundManager';

interface DifficultySelectModalProps {
  isOpen: boolean;
  currentDifficulty: ChaseDifficulty;
  language: 'vi' | 'en';
  onSelectDifficulty: (difficulty: ChaseDifficulty) => void;
  onClose: () => void;
}

interface DifficultyOption {
  id: ChaseDifficulty;
  image: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  bulletsVi: string[];
  bulletsEn: string[];
  accentBorder: string;
  accentBg: string;
  badgeClass: string;
  buttonClass: string;
}

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'EASY',
    image: '/assets/aistudio/image_70bc7224.png',
    titleVi: 'DỄ',
    titleEn: 'EASY',
    subtitleVi: 'Đuổi bắt nguyên bản',
    subtitleEn: 'Classic Chaser Mode',
    bulletsVi: [
      'Con rượt 2D đuổi theo tốc độ tiêu chuẩn',
      'Không có tia la-ze mắt (chỉ cần né chạm trực tiếp)',
      'Phù hợp làm quen & chạy trốn 60s',
    ],
    bulletsEn: [
      'Original 2D chaser pursuit speed',
      'No eye laser attack (just avoid direct contact)',
      'Great for warming up & surviving 60s',
    ],
    accentBorder: 'border-emerald-500/60 hover:border-emerald-400',
    accentBg: 'bg-emerald-950/35',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
    buttonClass: 'from-emerald-500 to-teal-400 text-zinc-950',
  },
  {
    id: 'NORMAL',
    image: '/assets/aistudio/image_8b2ac5d6.png',
    titleVi: 'BÌNH THƯỜNG',
    titleEn: 'NORMAL',
    subtitleVi: 'Mắt bắn La-ze (Hồi 7s)',
    subtitleEn: 'Eye Laser (7s Cooldown)',
    bulletsVi: [
      'Con rượt giữ nguyên hình gốc + ngắm bắn la-ze từ mắt',
      'Tia la-ze phóng ra 1 đoạn (26m) trong 2s, rồi nghỉ hồi 7s',
      'Robot có 3 giáp HP chống đỡ tia la-ze (chạm thẳng vẫn thua)',
    ],
    bulletsEn: [
      'Original chaser fires dual eye lasers (26m segment)',
      '2.0s laser burst followed by a 7.0s cooldown pause',
      'JetBot has 3 HP shields against laser hits',
    ],
    accentBorder: 'border-amber-500/70 hover:border-amber-400',
    accentBg: 'bg-amber-950/35',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    buttonClass: 'from-amber-400 to-orange-400 text-zinc-950',
  },
  {
    id: 'HARD',
    image: '/assets/aistudio/image_b4fe94b9.png',
    titleVi: 'KHÓ',
    titleEn: 'HARD',
    subtitleVi: 'Truy sát gắt + La-ze hồi 5s',
    subtitleEn: 'Fast Chase + 5s Laser',
    bulletsVi: [
      'Con rượt tăng tốc bám sát cực nhanh',
      'Mắt bắn la-ze tầm xa (34m) trong 2.2s, hồi nhanh 5s/lần',
      'Robot có 3 giáp HP — tận dụng Turbo (Space) để né!',
    ],
    bulletsEn: [
      'Aggressive high-speed chaser pursuit',
      'Long-range 34m eye laser (2.2s burst, 5s cooldown)',
      '3 HP shields — master Space Turbo to survive!',
    ],
    accentBorder: 'border-rose-500/70 hover:border-rose-400',
    accentBg: 'bg-rose-950/40',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
    buttonClass: 'from-rose-500 to-orange-500 text-white',
  },
];

export const DifficultySelectModal: React.FC<DifficultySelectModalProps> = ({
  isOpen,
  currentDifficulty,
  language,
  onSelectDifficulty,
  onClose,
}) => {
  if (!isOpen) return null;
  const isVi = language === 'vi';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/90 pointer-events-auto select-none overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-3xl p-5 md:p-7 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/image_6f5d8abe.png"
              alt="Original 2D Chaser"
              className="w-12 h-12 rounded-xl object-cover border-2 border-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.45)] shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-400" />
                <h2 className="text-lg md:text-xl font-black text-zinc-100 uppercase tracking-tight">
                  {isVi ? 'CHẾ ĐỘ 1: CHỌN CẤP ĐỘ ĐUỔI BẮT' : 'MODE 1: SELECT DIFFICULTY'}
                </h2>
              </div>
              <p className="text-xs font-mono text-zinc-400 mt-0.5">
                {isVi
                  ? 'Con rượt 2D gốc được giữ nguyên trong sân đấu — chọn 1 trong 3 cấp độ bên dưới:'
                  : 'The original 2D chaser remains unchanged in the arena — choose your challenge tier:'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            title={isVi ? 'Đóng' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Difficulty Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const isSelected = currentDifficulty === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => {
                  soundManager.playClick();
                  onSelectDifficulty(opt.id);
                }}
                className={`group flex flex-col text-left rounded-2xl border-2 p-4 transition-all cursor-pointer hover:-translate-y-1 shadow-xl ${opt.accentBorder} ${opt.accentBg} ${
                  isSelected ? 'ring-2 ring-cyan-400/70' : ''
                }`}
              >
                {/* Level Emblem Image + Tier Label */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-zinc-700/80 bg-zinc-900 shrink-0 shadow-lg">
                    <img
                      src={opt.image}
                      alt={isVi ? opt.titleVi : opt.titleEn}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold uppercase w-fit mb-1 ${opt.badgeClass}`}>
                      {opt.id === 'EASY' && <Shield className="w-3 h-3" />}
                      {opt.id === 'NORMAL' && <Crosshair className="w-3 h-3" />}
                      {opt.id === 'HARD' && <Zap className="w-3 h-3" />}
                      <span>{isVi ? opt.titleVi : opt.titleEn}</span>
                    </span>
                    <span className="text-sm font-black text-zinc-100 leading-snug">
                      {isVi ? opt.subtitleVi : opt.subtitleEn}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <ul className="space-y-1.5 text-xs text-zinc-300 font-mono mb-4 flex-1">
                  {(isVi ? opt.bulletsVi : opt.bulletsEn).map((line, i) => (
                    <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                      <span className="text-cyan-400 mt-0.5">▸</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {/* Play Button */}
                <div
                  className={`w-full py-2.5 px-3 rounded-xl bg-gradient-to-r ${opt.buttonClass} font-mono font-black text-xs flex items-center justify-center gap-1.5 shadow-md`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isVi ? `VÀO CẤP ĐỘ ${opt.titleVi}` : `PLAY ${opt.titleEn}`}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
