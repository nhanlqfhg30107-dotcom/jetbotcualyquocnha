import React from 'react';
import {
  Camera,
  Brain,
  Eye,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Zap,
  Gauge,
  Timer,
  Trophy,
  AlertTriangle,
  RefreshCw,
  Radar,
  Skull,
  Home,
  Navigation,
  Flame,
  Code2,
  Square,
  Shield,
  Crosshair,
  Video,
} from 'lucide-react';
import { CameraMode, ChaseDifficulty, GamePlayMode, GameStatus } from '../three/viewportEngine';
import { soundManager } from '../game/soundManager';

interface GameHudProps {
  status: GameStatus;
  language: 'vi' | 'en';
  onCycleCamera: () => void;
  onSetCameraMode: (mode: CameraMode) => void;
  onOpenDifficultySelect: () => void;
  onOpenAiBrain: () => void;
  onOpenCodeEditor: () => void;
  onStopAi?: () => void;
  onSwitchToInspection: () => void;
  onSwitchGameMode: (mode: GamePlayMode) => void;
  onBackToLobby: () => void;
  onTogglePause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onVirtualControl?: (throttle: number, steer: number, turbo: boolean) => void;
  onRecoverRobot?: () => void;
}

const DIFFICULTY_META: Record<
  ChaseDifficulty,
  { img: string; labelVi: string; labelEn: string; badgeCls: string }
> = {
  EASY: {
    img: '/assets/aistudio/image_70bc7224.png',
    labelVi: 'Dễ',
    labelEn: 'Easy',
    badgeCls: 'border-emerald-500/60 bg-emerald-950/90 text-emerald-300',
  },
  NORMAL: {
    img: '/assets/aistudio/image_8b2ac5d6.png',
    labelVi: 'Bình Thường',
    labelEn: 'Normal',
    badgeCls: 'border-amber-500/60 bg-amber-950/90 text-amber-300',
  },
  HARD: {
    img: '/assets/aistudio/image_b4fe94b9.png',
    labelVi: 'Khó',
    labelEn: 'Hard',
    badgeCls: 'border-rose-500/60 bg-rose-950/90 text-rose-300',
  },
};

export const GameHud: React.FC<GameHudProps> = ({
  status,
  language,
  onCycleCamera,
  onSetCameraMode,
  onOpenDifficultySelect,
  onOpenAiBrain,
  onOpenCodeEditor,
  onStopAi,
  onSwitchToInspection,
  onSwitchGameMode,
  onBackToLobby,
  onTogglePause,
  isMuted,
  onToggleMute,
  onVirtualControl,
  onRecoverRobot,
}) => {
  const isVi = language === 'vi';
  const isFreeDrive = status.gameMode === 'FREE_DRIVE';
  const isDanger = !isFreeDrive && status.threatLevel === 'DANGER';
  const isCaution = !isFreeDrive && status.threatLevel === 'CAUTION';
  const isFirstPerson = status.cameraMode === 'FIRST_PERSON';
  const hasLaser = !isFreeDrive && (status.chaseDifficulty === 'NORMAL' || status.chaseDifficulty === 'HARD');
  const diffMeta = DIFFICULTY_META[status.chaseDifficulty];

  const threatBarPct = Math.max(5, Math.min(100, (1 - status.chaserDistance / 55) * 100));

  return (
    <div className="absolute inset-0 z-20 pointer-events-none p-4 md:p-6 flex flex-col justify-between select-none">
      {/* DANGER PROXIMITY SCREEN BORDER PULSE */}
      {isDanger && !status.isGameOver && !status.isVictory && (
        <div className="fixed inset-0 pointer-events-none border-4 border-rose-500/60 shadow-[inset_0_0_80px_rgba(244,63,94,0.35)] animate-pulse z-10" />
      )}

      {/* LASER HIT FLASH VIGNETTE */}
      {status.laserHitFlash && (
        <div className="fixed inset-0 pointer-events-none border-8 border-red-500 bg-red-600/20 shadow-[inset_0_0_120px_rgba(239,68,68,0.65)] z-10" />
      )}

      {/* PAUSED OVERLAY WITH ONE-CLICK RESUME */}
      {status.isPaused && !status.isGameOver && !status.isVictory && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-zinc-950/60 pointer-events-auto">
          <div className="bg-zinc-950 border border-zinc-700 rounded-2xl p-6 text-center shadow-2xl max-w-xs w-full">
            <p className="text-sm font-mono font-bold text-amber-300 uppercase mb-3">
              {isVi ? 'ĐANG TẠM DỪNG XE' : 'SIMULATION PAUSED'}
            </p>
            <button
              onClick={() => {
                soundManager.playClick();
                onTogglePause();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-mono font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isVi ? 'TIẾP TỤC CHẠY (ESC)' : 'RESUME DRIVING (ESC)'}</span>
            </button>
          </div>
        </div>
      )}

      {/* FIRST-PERSON IMX219 CAMERA OVERLAY (No center obstruction) */}
      {isFirstPerson && !status.isGameOver && !status.isVictory && (
        <div className="fixed inset-6 md:inset-10 pointer-events-none z-10 flex flex-col justify-between">
          <div className="flex justify-between">
            <div className="w-7 h-7 border-t-2 border-l-2 border-cyan-400/60 rounded-tl-md" />
            <div className="px-2.5 py-0.5 rounded bg-zinc-950/80 border border-cyan-500/40 text-[10px] font-mono text-cyan-300 tracking-widest uppercase">
              {isVi ? 'FPV // CAMERA GÓC NHÌN THỨ 1 (IMX219)' : 'FPV // 1ST PERSON CAM (IMX219)'}
            </div>
            <div className="w-7 h-7 border-t-2 border-r-2 border-cyan-400/60 rounded-tr-md" />
          </div>
          <div className="flex justify-between items-end">
            <div className="w-7 h-7 border-b-2 border-l-2 border-cyan-400/60 rounded-bl-md" />
            <div className="w-7 h-7 border-b-2 border-r-2 border-cyan-400/60 rounded-br-md" />
          </div>
        </div>
      )}

      {/* TOP BAR CLUSTER (< 15% footprint, low-occlusion) */}
      <div className="relative z-20 flex items-start justify-between w-full gap-2 flex-wrap">
        {/* Left: Telemetry & Mode Readouts */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          {/* Main Telemetry Box */}
          <div className="flex items-center gap-3 md:gap-4 bg-zinc-950/90 border border-zinc-800 rounded-xl px-4 py-2.5 shadow-lg text-zinc-100 flex-wrap">
            {/* Speedometer */}
            <div className="flex items-center gap-2 border-r border-zinc-800 pr-3 md:pr-4">
              <Gauge className="w-4 h-4 text-cyan-400" />
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase text-zinc-400">
                  {isVi ? 'Tốc Độ' : 'Speed'}
                </span>
                <span className="text-base font-mono font-bold tabular-nums text-cyan-300">
                  {status.speedMps.toFixed(1)} <span className="text-xs text-zinc-400">m/s</span>
                </span>
              </div>
            </div>

            {isFreeDrive ? (
              /* FREE DRIVE MODE BADGE (No chaser, no timer, clean casual driving) */
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/40">
                  <Navigation className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                    {isVi ? 'CHẾ ĐỘ 2: LÁI THỬ TỰ DO' : 'MODE 2: FREE TEST DRIVE'}
                  </span>
                  <span className="text-xs font-mono text-zinc-300">
                    {isVi ? 'Sân trống • Điều khiển chạy bình thường' : 'Open Jupiter pad • Casual driving'}
                  </span>
                </div>
              </div>
            ) : (
              /* CHASE SURVIVAL TELEMETRY */
              <>
                {/* Difficulty Meme Emblem (Click to change difficulty) */}
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onOpenDifficultySelect();
                  }}
                  className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold cursor-pointer hover:brightness-110 transition-all ${diffMeta.badgeCls}`}
                  title={isVi ? 'Bấm để đổi cấp độ (Dễ / Bình Thường / Khó)' : 'Click to switch difficulty'}
                >
                  <img
                    src={diffMeta.img}
                    alt={isVi ? diffMeta.labelVi : diffMeta.labelEn}
                    className="w-7 h-7 rounded object-cover border border-white/25"
                  />
                  <div className="flex flex-col text-left leading-tight">
                    <span className="text-[9px] uppercase opacity-80">{isVi ? 'Cấp Độ' : 'Level'}</span>
                    <span>{isVi ? diffMeta.labelVi : diffMeta.labelEn}</span>
                  </div>
                </button>

                {/* 2D Chaser Proximity Radar */}
                <div className="flex items-center gap-2.5 border-r border-zinc-800 pr-3 md:pr-4">
                  <div className="relative">
                    <img
                      src="/assets/aistudio/image_6f5d8abe.png"
                      alt="Chaser"
                      className={`w-8 h-8 rounded-md object-cover border-2 ${
                        isDanger
                          ? 'border-rose-500 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.85)]'
                          : isCaution
                          ? 'border-amber-400'
                          : 'border-emerald-400'
                      }`}
                    />
                    <Radar
                      className={`w-3.5 h-3.5 absolute -bottom-1 -right-1 bg-zinc-950 rounded-sm ${
                        isDanger ? 'text-rose-400' : isCaution ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    />
                  </div>
                  <div className="flex flex-col min-w-[84px]">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">
                      {isVi ? 'Kẻ Đuổi Theo' : 'Chaser Dist'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-base font-mono font-bold tabular-nums ${
                          isDanger ? 'text-rose-400' : isCaution ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {status.chaserDistance.toFixed(1)}m
                      </span>
                    </div>
                    <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mt-0.5">
                      <div
                        className={`h-full transition-all duration-150 ${
                          isDanger ? 'bg-rose-500' : isCaution ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${threatBarPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 3 HP Shields + Eye Laser Cooldown (Normal & Hard) */}
                {hasLaser && (
                  <div className="flex items-center gap-3 border-r border-zinc-800 pr-3 md:pr-4">
                    {/* 3 HP Shields */}
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono uppercase text-zinc-400">
                        {isVi ? 'Giáp Robot' : 'Shield HP'}
                      </span>
                      <div className="flex items-center gap-1 mt-0.5">
                        {Array.from({ length: status.robotMaxHp }).map((_, idx) => {
                          const alive = idx < status.robotHp;
                          return (
                            <Shield
                              key={idx}
                              className={`w-4 h-4 transition-all ${
                                alive
                                  ? 'text-cyan-400 fill-cyan-400/30 drop-shadow-[0_0_6px_rgba(34,211,238,0.65)]'
                                  : 'text-zinc-700'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Eye Laser State */}
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono uppercase text-zinc-400">
                        {isVi ? 'Mắt La-ze' : 'Eye Laser'}
                      </span>
                      {status.laserState === 'FIRING' ? (
                        <span className="text-xs font-mono font-black text-rose-400 animate-pulse flex items-center gap-1">
                          <Crosshair className="w-3.5 h-3.5" />
                          {isVi ? `BẮN ${status.laserCooldown}s!` : `FIRING ${status.laserCooldown}s!`}
                        </span>
                      ) : status.laserState === 'CHARGING' ? (
                        <span className="text-xs font-mono font-black text-amber-300 animate-pulse">
                          {isVi ? 'ĐANG NGẮM!' : 'AIMING!'}
                        </span>
                      ) : (
                        <span className="text-xs font-mono font-bold text-zinc-300 tabular-nums">
                          {isVi ? `Hồi ${status.laserCooldown}s` : `CD ${status.laserCooldown}s`}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Survival Countdown Timer */}
                <div className="flex items-center gap-2 border-r border-zinc-800 pr-3 md:pr-4">
                  <Timer
                    className={`w-4 h-4 ${status.timeRemaining <= 15 ? 'text-emerald-400 animate-bounce' : 'text-amber-300'}`}
                  />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">
                      {isVi ? 'Sống Sót Còn' : 'Survive'}
                    </span>
                    <span
                      className={`text-base font-mono font-bold tabular-nums ${
                        status.timeRemaining <= 15 ? 'text-emerald-400' : 'text-zinc-100'
                      }`}
                    >
                      {status.timeRemaining}s
                    </span>
                  </div>
                </div>

                {/* Evasion Score */}
                <div className="hidden sm:flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">
                      {isVi ? 'Điểm Né' : 'Score'}
                    </span>
                    <span className="text-base font-mono font-bold tabular-nums text-amber-300">
                      {status.score}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* EYE LASER WARNING BANNER */}
          {hasLaser && status.laserState !== 'IDLE' && !status.isGameOver && !status.isVictory && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-mono font-black w-fit border shadow-lg animate-pulse ${
                status.laserState === 'FIRING'
                  ? 'bg-red-950/95 border-red-500 text-red-200 shadow-[0_0_24px_rgba(239,68,68,0.55)]'
                  : 'bg-amber-950/95 border-amber-500 text-amber-200'
              }`}
            >
              <Crosshair className="w-4 h-4" />
              <span>
                {status.laserState === 'FIRING'
                  ? isVi
                    ? 'CẨN THẬN! KẺ RƯỢT ĐANG BẮN TIA LA-ZE MẮT (2s) — NÉ RA!'
                    : 'WARNING! CHASER FIRING EYE LASER BEAM — DODGE!'
                  : isVi
                  ? 'KẺ RƯỢT ĐANG TỤ NĂNG LƯỢNG MẮT LA-ZE...'
                  : 'CHASER CHARGING EYE LASER...'}
              </span>
            </div>
          )}

          {/* CHASER DANGER PROXIMITY BANNER */}
          {isDanger && !status.isFlipped && !status.isGameOver && !status.isVictory && (
            <div className="flex items-center gap-2.5 bg-rose-950/95 border border-rose-500/80 rounded-xl px-3.5 py-2 text-rose-100 text-xs font-mono font-bold shadow-[0_0_20px_rgba(244,63,94,0.45)] w-fit animate-pulse">
              <Skull className="w-4 h-4 text-rose-400" />
              <span>
                {isVi
                  ? `NGUY HIỂM! KẺ TRUY ĐUỔI ĐANG ÁP SÁT (${status.chaserDistance.toFixed(1)}m) — CHẠY NGAY!`
                  : `DANGER! CHASER RIGHT BEHIND YOU (${status.chaserDistance.toFixed(1)}m)!`}
              </span>
            </div>
          )}

          {/* ROBOT TIPPED OVER / XE BỊ NGÃ ALERT BANNER */}
          {status.isFlipped && (
            <div className="flex items-center justify-between gap-3 bg-rose-950/95 border-2 border-rose-500 rounded-2xl px-4 py-2.5 shadow-[0_0_24px_rgba(244,63,94,0.4)] text-rose-100 max-w-lg">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-900/80 text-rose-300 border border-rose-600/50">
                  <AlertTriangle className="w-5 h-5 text-rose-400 animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wide text-rose-200">
                    {isVi ? 'XE BỊ NGÃ DO VA CHẠM!' : 'ROBOT TIPPED OVER!'}
                  </span>
                  <span className="text-[11px] text-zinc-300 font-mono">
                    {isVi
                      ? `Tự hồi phục sau ${status.flipRecoverCountdown}s hoặc bấm phím R`
                      : `Auto righting in ${status.flipRecoverCountdown}s or press R`}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onRecoverRobot?.();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 font-mono font-bold text-xs shadow-lg transition-all cursor-pointer whitespace-nowrap active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isVi ? 'LẬT XE (R)' : 'RIGHT (R)'}</span>
              </button>
            </div>
          )}

          {/* AI / Code Autonomous Navigation Active Banner */}
          {status.isAiNavigating && !status.isFlipped && (
            <div className="flex items-center justify-between gap-3 bg-cyan-950/95 border border-cyan-500/60 rounded-xl px-3.5 py-2 text-cyan-200 text-xs font-mono shadow-lg max-w-lg">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-2 h-2 shrink-0 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                <span className="truncate font-semibold">{status.aiStepDescription}</span>
              </div>
              {onStopAi && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onStopAi();
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>{isVi ? 'Dừng' : 'Stop'}</span>
                </button>
              )}
            </div>
          )}

          {/* Turbo Active Indicator */}
          {status.isTurbo && !status.isAiNavigating && !status.isFlipped && (
            <div className="flex items-center gap-1.5 bg-amber-950/80 border border-amber-500/40 rounded-lg px-2.5 py-1 text-amber-300 text-xs font-mono font-bold w-fit">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>TURBO ENGAGED</span>
            </div>
          )}
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-2 pointer-events-auto flex-wrap">
          {/* Quick Mode Switch Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onSwitchGameMode(isFreeDrive ? 'CHASE_SURVIVAL' : 'FREE_DRIVE');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
              isFreeDrive
                ? 'bg-rose-950/90 hover:bg-rose-900 text-rose-300 border-rose-500/40'
                : 'bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border-emerald-500/40'
            }`}
            title={isFreeDrive ? 'Chuyển sang Chế độ 1 (Chọn 3 cấp độ)' : 'Chuyển sang Chế độ 2 (Lái thử tự do)'}
          >
            {isFreeDrive ? <Flame className="w-4 h-4 text-rose-400" /> : <Navigation className="w-4 h-4 text-emerald-400" />}
            <span className="hidden lg:inline">
              {isFreeDrive
                ? isVi ? 'Đổi: Chế Độ 1' : 'Switch: Mode 1'
                : isVi ? 'Đổi: Lái Thử Tự Do' : 'Switch: Free Drive'}
            </span>
          </button>

          {/* 2 SELECTABLE CAMERA VIEWPOINT BUTTONS: GÓC 3 (CHASE) & GÓC 1 (FIRST_PERSON) + CYCLE */}
          <div className="flex items-center bg-zinc-900/95 border border-zinc-800 rounded-xl p-1 gap-1 shadow-md">
            <button
              onClick={() => {
                soundManager.playClick();
                onSetCameraMode('CHASE');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
                status.cameraMode === 'CHASE'
                  ? 'bg-cyan-500 text-zinc-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
              title={isVi ? 'Góc nhìn thứ 3 (Theo sau xe)' : '3rd Person Chase Cam'}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isVi ? 'Góc 3' : '3rd'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onSetCameraMode('FIRST_PERSON');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
                status.cameraMode === 'FIRST_PERSON'
                  ? 'bg-emerald-400 text-zinc-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800'
              }`}
              title={isVi ? 'Góc nhìn thứ 1 (Từ mũi camera robot)' : '1st Person FPV Cam'}
            >
              <Video className="w-3.5 h-3.5" />
              <span>{isVi ? 'Góc 1' : '1st'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onCycleCamera();
              }}
              className="px-2 py-1 rounded-lg text-[10px] font-mono text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
              title={isVi ? 'Đổi tiếp góc nhìn (C): Trên cao / Tự do' : 'Cycle Camera (C): Top / Orbit'}
            >
              C
            </button>
          </div>

          {/* Code Input & Sample Code Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenCodeEditor();
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/50 font-mono text-xs font-bold transition-all shadow-md cursor-pointer hover:border-emerald-400"
            title={isVi ? 'Nhập Code & Chạy Code Mẫu Tự Động' : 'Write Code & Run Sample Presets'}
          >
            <Code2 className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">{isVi ? 'CODE TỰ HÀNH' : 'CODE RUN'}</span>
          </button>

          {/* AI Copilot Planner Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenAiBrain();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-950/90 to-emerald-950/90 hover:from-cyan-900 hover:to-emerald-900 text-cyan-300 border border-cyan-500/40 font-mono text-xs font-bold transition-all shadow-md cursor-pointer hover:border-cyan-400"
            title={isVi ? 'Mở Bộ Não AI Gemini Thinking High' : 'Open Gemini Thinking High AI Copilot'}
          >
            <Brain className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">AI COPILOT</span>
          </button>

          {/* Switch to 3D Inspection */}
          <button
            onClick={() => {
              soundManager.playClick();
              onSwitchToInspection();
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 font-mono text-xs font-semibold transition-colors cursor-pointer"
            title={isVi ? 'Chuyển sang Chế Độ Soi 3D' : 'Switch to 3D Model Inspection'}
          >
            <Eye className="w-4 h-4 text-sky-400" />
            <span className="hidden md:inline">{isVi ? 'Soi 3D' : 'Inspect'}</span>
          </button>

          {/* Back to Lobby */}
          <button
            onClick={() => {
              soundManager.playClick();
              onBackToLobby();
            }}
            className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
            title={isVi ? 'Về Sảnh Chính' : 'Back to Lobby'}
          >
            <Home className="w-4 h-4 text-amber-400" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Pause */}
          <button
            onClick={() => {
              soundManager.playClick();
              onTogglePause();
            }}
            className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
          >
            {status.isPaused ? <Play className="w-4 h-4 text-emerald-400 fill-current" /> : <Pause className="w-4 h-4 text-zinc-400" />}
          </button>
        </div>
      </div>

      {/* MOBILE / ON-SCREEN TOUCH JOYSTICK */}
      <div className="relative z-20 flex md:hidden items-end justify-between w-full pointer-events-auto pb-14">
        {status.isFlipped ? (
          <button
            onClick={() => {
              soundManager.playClick();
              onRecoverRobot?.();
            }}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 active:from-emerald-400 active:to-cyan-400 text-zinc-950 font-black text-sm shadow-xl flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            <span>{isVi ? 'BẤM ĐỂ LẬT XE LẠI NGAY' : 'TAP TO RIGHT ROBOT'}</span>
          </button>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5 p-2 bg-zinc-950/80 border border-zinc-800 rounded-2xl">
              <div />
              <button
                onTouchStart={() => onVirtualControl?.(-1, 0, false)}
                onTouchEnd={() => onVirtualControl?.(0, 0, false)}
                className="w-12 h-12 rounded-xl bg-zinc-800/90 active:bg-cyan-600 text-white font-bold flex items-center justify-center text-sm"
              >
                ▲
              </button>
              <div />
              <button
                onTouchStart={() => onVirtualControl?.(0, 1, false)}
                onTouchEnd={() => onVirtualControl?.(0, 0, false)}
                className="w-12 h-12 rounded-xl bg-zinc-800/90 active:bg-cyan-600 text-white font-bold flex items-center justify-center text-sm"
              >
                ◀
              </button>
              <button
                onTouchStart={() => onVirtualControl?.(1, 0, false)}
                onTouchEnd={() => onVirtualControl?.(0, 0, false)}
                className="w-12 h-12 rounded-xl bg-zinc-800/90 active:bg-cyan-600 text-white font-bold flex items-center justify-center text-sm"
              >
                ▼
              </button>
              <button
                onTouchStart={() => onVirtualControl?.(0, -1, false)}
                onTouchEnd={() => onVirtualControl?.(0, 0, false)}
                className="w-12 h-12 rounded-xl bg-zinc-800/90 active:bg-cyan-600 text-white font-bold flex items-center justify-center text-sm"
              >
                ▶
              </button>
            </div>

            <button
              onTouchStart={() => onVirtualControl?.(0, 0, true)}
              onTouchEnd={() => onVirtualControl?.(0, 0, false)}
              className="w-16 h-16 rounded-2xl bg-amber-500/90 active:bg-amber-400 text-zinc-950 font-black flex flex-col items-center justify-center text-xs shadow-lg"
            >
              <Zap className="w-5 h-5 fill-current" />
              <span>BOOST</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
