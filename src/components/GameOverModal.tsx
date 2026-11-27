import React from 'react';
import { Trophy, RefreshCw, Eye, Flame } from 'lucide-react';
import { soundManager } from '../game/soundManager';

interface GameOverModalProps {
  isVictory: boolean;
  isCaught: boolean;
  score: number;
  timeRemaining: number;
  chaserDistance: number;
  language: 'vi' | 'en';
  onRestart: () => void;
  onInspect: () => void;
  onChangeDifficulty?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isVictory,
  isCaught,
  score,
  timeRemaining,
  chaserDistance,
  language,
  onRestart,
  onInspect,
  onChangeDifficulty,
}) => {
  const isVi = language === 'vi';
  const survivedSeconds = Math.max(0, 60 - timeRemaining);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/85 pointer-events-auto select-none">
      <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-2xl text-center">
        {/* Badge / Chaser Portrait */}
        {isVictory ? (
          <div className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center mb-4 bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.35)]">
            <Trophy className="w-10 h-10" />
          </div>
        ) : (
          <div className="relative w-24 h-24 mx-auto mb-4">
            <img
              src="/assets/aistudio/image_6f5d8abe.png"
              alt="2D Chaser"
              className="w-24 h-24 rounded-lg object-cover border-4 border-rose-500 shadow-[0_0_32px_rgba(244,63,94,0.55)]"
            />
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-mono font-black tracking-wider uppercase whitespace-nowrap shadow-md">
              CAUGHT YOU!
            </span>
          </div>
        )}

        {/* Title */}
        <h3 className={`text-2xl font-black mb-2 ${isVictory ? 'text-emerald-400' : 'text-rose-400'}`}>
          {isVictory
            ? isVi
              ? 'SINH TỒN THÀNH CÔNG!'
              : 'SURVIVED THE JUPITER CHASE!'
            : isCaught
            ? isVi
              ? 'BẠN ĐÃ BỊ HẠ GỤC!'
              : 'YOU WERE ELIMINATED!'
            : isVi
            ? 'THẤT BẠI NHIỆM VỤ!'
            : 'MISSION FAILED!'}
        </h3>

        <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
          {isVictory
            ? isVi
              ? 'Tuyệt vời! Bạn đã điều khiển JetBot chạy thoát ngoạn mục khỏi nhân vật 2D trong suốt 60 giây trên bề mặt Sao Mộc!'
              : 'Victory! Your JetBot successfully evaded the 2D chaser for the full 60-second countdown on Jupiter!'
            : isVi
            ? `Nhân vật 2D đã hạ gục hoặc bắt kịp xe của bạn sau ${survivedSeconds} giây trên bề mặt Sao Mộc. Hãy thử lại và tận dụng Turbo (Space) để né đòn!`
            : `The 2D chaser caught or eliminated your JetBot after ${survivedSeconds}s on Jupiter. Try again and use Space for Turbo boost!`}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 mb-6 text-xs font-mono">
          <div>
            <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Điểm Né' : 'Score'}</span>
            <span className="text-base font-bold text-amber-400">{score}</span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Sống Sót' : 'Survived'}</span>
            <span className={`text-base font-bold ${isVictory ? 'text-emerald-400' : 'text-rose-400'}`}>
              {survivedSeconds}s / 60s
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Khoảng Cách' : 'Distance'}</span>
            <span className="text-base font-bold text-cyan-400">{chaserDistance.toFixed(1)}m</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => {
              soundManager.playClick();
              onRestart();
            }}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 text-zinc-950 font-bold text-sm shadow-lg transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{isVi ? 'CHƠI LẠI NGAY' : 'PLAY AGAIN'}</span>
          </button>

          {onChangeDifficulty && (
            <button
              onClick={() => {
                soundManager.playClick();
                onChangeDifficulty();
              }}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-semibold text-xs font-mono transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4 text-rose-400" />
              <span>{isVi ? 'Đổi Cấp Độ (Dễ / Bình Thường / Khó)' : 'Change Difficulty'}</span>
            </button>
          )}

          <button
            onClick={() => {
              soundManager.playClick();
              onInspect();
            }}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold text-xs font-mono transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4 text-cyan-400" />
            <span>{isVi ? 'Soi 3D & Xem Ảnh Thật Linh Kiện' : 'Inspect 3D Parts & Real Photos'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
