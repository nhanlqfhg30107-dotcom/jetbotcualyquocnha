import React from 'react';
import { Eye, Cpu, Volume2, VolumeX, Flame, Navigation, Code2 } from 'lucide-react';
import { soundManager } from '../game/soundManager';
import { GamePlayMode } from '../three/viewportEngine';

interface TitleScreenProps {
  onStartGame: (mode: GamePlayMode) => void;
  onOpenInspection: () => void;
  onOpenCodeEditor: () => void;
  language: 'vi' | 'en';
  onToggleLanguage: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  onOpenInspection,
  onOpenCodeEditor,
  language,
  onToggleLanguage,
  isMuted,
  onToggleMute,
}) => {
  const isVi = language === 'vi';

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 md:p-12 pointer-events-none select-none">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between w-full pointer-events-auto">
        <div className="flex items-center gap-3 bg-zinc-950/85 border border-zinc-800/80 rounded-xl px-4 py-2.5 shadow-lg">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
          <span className="text-xs font-mono tracking-widest text-amber-300 font-semibold uppercase">
            {isVi ? 'NVIDIA JETBOT v4.2 // NHIỆM VỤ SAO MỘC (JUPITER 5.2 AU)' : 'NVIDIA JETBOT v4.2 // JOVIAN SURFACE EXPEDITION (5.2 AU)'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="p-2.5 rounded-xl bg-zinc-900/85 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
            title={isVi ? 'Bật/Tắt Âm thanh' : 'Toggle Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Language Switch */}
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleLanguage();
            }}
            className="px-3 py-2 rounded-xl bg-zinc-900/85 hover:bg-zinc-800 text-xs font-mono font-bold text-cyan-400 border border-zinc-800 transition-colors cursor-pointer"
          >
            {isVi ? 'VI 🇻🇳' : 'EN 🌐'}
          </button>
        </div>
      </div>

      {/* Center Bespoke SVG Hero Title */}
      <div className="max-w-3xl my-auto pointer-events-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs font-mono mb-4">
          <Cpu className="w-3.5 h-3.5 text-amber-400" />
          <span>{isVi ? 'HỆ THỐNG ROBOT TỰ HÀNH TRÊN SAO MỘC // GEMINI AI' : 'JOVIAN EXPLORATION ROVER // POWERED BY GEMINI AI'}</span>
        </div>

        {/* Bespoke inline SVG Title Lockup */}
        <div className="relative mb-4">
          <svg viewBox="0 0 560 100" className="w-full max-w-[540px] h-auto drop-shadow-2xl">
            <defs>
              <linearGradient id="jovianGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="45%" stopColor="#ef4444" />
                <stop offset="85%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
            <text
              x="0"
              y="52"
              fill="url(#jovianGrad)"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="46"
              letterSpacing="2"
            >
              JETBOT // JUPITER
            </text>
            <text
              x="2"
              y="85"
              fill="#cbd5e1"
              fontFamily="ui-monospace, monospace"
              fontWeight="700"
              fontSize="15"
              letterSpacing="5"
            >
              {isVi ? 'THÁM HIỂM SAO MỘC & ĐIỀU KHIỂN AI' : 'JOVIAN SURFACE ROVER EXPEDITION'}
            </text>
          </svg>
        </div>

        <p className="text-sm md:text-base text-zinc-300 mb-6 max-w-2xl leading-relaxed">
          {isVi
            ? 'Chọn chế độ trải nghiệm trên Sao Mộc (Jupiter): Chế độ 2 rộng rãi (không kẻ rượt, không vật cản) để điều khiển phím & chạy code tự hành; hoặc Chế độ 1 chạy trốn nhân vật 2D trong 60 giây. Click vào từng chi tiết trên robot 3D để xem ảnh thật & thông số!'
            : 'Choose your Jovian experience: Mode 2 Free Drive (no chaser, no obstacles) for manual driving & autonomous code; or Mode 1 to outrun the 2D chaser for 60s. Click any 3D robot part to view authentic hardware photos & specs!'}
        </p>

        {/* PRIMARY LARGE HERO BUTTON: CHẾ ĐỘ 2 + SECONDARY BUTTONS (CHẾ ĐỘ 1 NHỎ LẠI) */}
        <div className="flex flex-col gap-3.5 max-w-2xl">
          {/* NÚT CHẾ ĐỘ 2 LỚN: LÁI THỬ ROBOT TỰ DO (KHÔNG CÓ KẺ RƯỢT) */}
          <button
            onClick={() => {
              soundManager.playClick();
              onStartGame('FREE_DRIVE');
            }}
            className="w-full sm:w-fit flex items-center gap-4 px-8 py-5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-zinc-950 font-black text-base md:text-xl shadow-[0_0_32px_rgba(16,185,129,0.5)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer border border-emerald-200/60"
          >
            <div className="p-2.5 rounded-xl bg-zinc-950/15">
              <Navigation className="w-7 h-7 fill-current" />
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span>{isVi ? 'CHẾ ĐỘ 2: LÁI THỬ ROBOT TỰ DO' : 'MODE 2: FREE TEST DRIVE'}</span>
              <span className="text-xs font-mono font-bold opacity-85 mt-0.5">
                {isVi
                  ? 'Sân trống Sao Mộc • Xóa kẻ rượt • Lái phím WASD & Chạy Code tự động'
                  : 'Open Jupiter pad • Zero chaser • Keyboard & Autonomous Code'}
              </span>
            </div>
          </button>

          {/* HÀNG NÚT PHỤ NHỎ GỌN: CHẾ ĐỘ 1 NHỎ + SOI 3D + CODE TỰ HÀNH */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* NÚT CHẾ ĐỘ 1 NHỎ LẠI */}
            <button
              onClick={() => {
                soundManager.playClick();
                onStartGame('CHASE_SURVIVAL');
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-950/85 hover:bg-rose-900 text-rose-200 border border-rose-500/50 font-bold text-xs shadow-md transition-all cursor-pointer"
              title={isVi ? 'Chế độ 1: Chạy trốn kẻ đuổi theo 2D trong 60s' : 'Mode 1: Outrun 2D chaser for 60s'}
            >
              <Flame className="w-3.5 h-3.5 text-rose-400 fill-current" />
              <span>{isVi ? 'Chế Độ 1: Đuổi Bắt 2D (60s)' : 'Mode 1: Chaser (60s)'}</span>
            </button>

            {/* NÚT SOI 3D */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenInspection();
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 font-semibold text-xs md:text-sm transition-all hover:border-cyan-500 cursor-pointer shadow-lg"
            >
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>{isVi ? 'Soi 3D & Ảnh Thật' : '3D Inspect & Photos'}</span>
            </button>

            {/* NÚT CODE TỰ HÀNH & CODE MẪU */}
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenCodeEditor();
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-emerald-300 border border-emerald-500/50 font-semibold text-xs md:text-sm transition-all hover:border-emerald-400 cursor-pointer shadow-lg"
            >
              <Code2 className="w-4 h-4 text-emerald-400" />
              <span>{isVi ? 'Code Tự Hành (Code Mẫu)' : 'Autonomous Code & Presets'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Flat Control Hints Bar */}
      <div className="flex items-center justify-between w-full pt-4 border-t border-zinc-800/60 pointer-events-auto">
        <div className="text-xs font-mono text-zinc-400 flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5 text-zinc-300 font-semibold">
            <span className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 text-zinc-200">WASD / Phím Mũi Tên</span> Di Chuyển
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 text-zinc-300 font-semibold">
            <span className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 text-zinc-200">Space</span> Tăng Tốc Turbo
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 text-zinc-300 font-semibold">
            <span className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 text-zinc-200">C</span> {isVi ? 'Đổi Góc Camera' : 'Camera'}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 text-rose-300 font-semibold">
            <span className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 text-rose-300">R</span> {isVi ? 'Lật Lại Xe (Khi Bị Ngã)' : 'Right Robot (If Overturned)'}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-zinc-500">
          <span>60 FPS PBR Simulation</span>
        </div>
      </div>
    </div>
  );
};
