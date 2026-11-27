import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Sliders,
  Layers,
  RefreshCw,
  Cpu,
  Camera,
  Video,
  Crosshair,
  Navigation,
  RotateCw,
  Flame,
  Home,
  Code2,
} from 'lucide-react';
import { AppViewMode, CameraMode, GamePlayMode } from '../three/viewportEngine';
import { JetBotPartInfo } from '../three/jetbotModel';
import { soundManager } from '../game/soundManager';

interface CollapsibleBottomDockProps {
  viewMode: AppViewMode;
  gameMode: GamePlayMode;
  cameraMode: CameraMode;
  language: 'vi' | 'en';
  parts: JetBotPartInfo[];
  explodedValue: number;
  onExplodedChange: (val: number) => void;
  onSelectPart: (part: JetBotPartInfo) => void;
  onSwitchMode: (mode: AppViewMode) => void;
  onSwitchGameMode: (mode: GamePlayMode) => void;
  onBackToLobby: () => void;
  onCycleCamera: () => void;
  onSetCameraMode: (mode: CameraMode) => void;
  onResetArena: () => void;
  onOpenAiBrain: () => void;
  onOpenCodeEditor: () => void;
  isFlipped?: boolean;
  onRecoverRobot?: () => void;
  isAutoRotate?: boolean;
  onToggleAutoRotate?: () => void;
}

export const CollapsibleBottomDock: React.FC<CollapsibleBottomDockProps> = ({
  viewMode,
  gameMode,
  cameraMode,
  language,
  parts,
  explodedValue,
  onExplodedChange,
  onSelectPart,
  onSwitchMode,
  onSwitchGameMode,
  onBackToLobby,
  onCycleCamera,
  onSetCameraMode,
  onResetArena,
  onOpenAiBrain,
  onOpenCodeEditor,
  isFlipped,
  onRecoverRobot,
  isAutoRotate = true,
  onToggleAutoRotate,
}) => {
  const isVi = language === 'vi';
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'arena' | 'explode' | 'parts'>('arena');

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-[920px] transition-transform duration-300 pointer-events-auto select-none ${
        isCollapsed ? 'translate-y-[calc(100%-32px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse/Expand Toggle Tab */}
      <div className="flex justify-center -mb-px">
        <button
          onClick={() => {
            soundManager.playClick();
            setIsCollapsed(!isCollapsed);
          }}
          className="flex items-center gap-1.5 px-4 py-1 rounded-t-xl bg-zinc-950/95 border-t border-x border-zinc-800 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 transition-colors shadow-lg cursor-pointer"
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isVi ? 'Hiện Bảng Điều Khiển' : 'Show Controls'}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isVi ? 'Ẩn Thanh Điều Khiển' : 'Collapse HUD'}</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Container */}
      <div className="bg-zinc-950/95 border border-zinc-800/90 rounded-2xl p-3 md:p-4 shadow-2xl">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5 mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Nút Game 2 LỚN: Lái Thử Robot Tự Do (Không kẻ rượt) */}
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('arena');
                onSwitchGameMode('FREE_DRIVE');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-mono font-extrabold transition-all cursor-pointer ${
                viewMode === 'ARENA_GAME' && gameMode === 'FREE_DRIVE'
                  ? 'bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 text-emerald-300 border border-emerald-400/70 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                  : 'bg-zinc-900/70 text-emerald-300/80 hover:text-emerald-200 border border-emerald-500/30'
              }`}
            >
              <Navigation className="w-4 h-4 text-emerald-400" />
              <span>{isVi ? 'Chế Độ 2: Lái Thử Tự Do' : 'Mode 2: Free Drive'}</span>
            </button>

            {/* Nút Game 1 NHỎ: Né Kẻ Đuổi Theo */}
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('arena');
                onSwitchGameMode('CHASE_SURVIVAL');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                viewMode === 'ARENA_GAME' && gameMode === 'CHASE_SURVIVAL'
                  ? 'bg-rose-950/85 text-rose-300 border border-rose-500/50'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>{isVi ? 'Chế Độ 1' : 'Mode 1'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('explode');
                if (viewMode !== 'INSPECTION') onSwitchMode('INSPECTION');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                activeTab === 'explode' && viewMode === 'INSPECTION'
                  ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-500/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isVi ? 'Tách Rời 3D' : 'Exploded View'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('parts');
                if (viewMode !== 'INSPECTION') onSwitchMode('INSPECTION');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                activeTab === 'parts' && viewMode === 'INSPECTION'
                  ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-500/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{isVi ? 'Linh Kiện & Ảnh Thật' : 'Parts & Photos'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'INSPECTION' && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  onToggleAutoRotate?.();
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                  isAutoRotate
                    ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-500/40'
                    : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                }`}
                title={isVi ? 'Bật/Tắt tự động xoay 360°' : 'Toggle 360° turntable spin'}
              >
                <RotateCw className={`w-3.5 h-3.5 ${isAutoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                <span>{isVi ? (isAutoRotate ? 'Đang Xoay 360°' : 'Tạm Dừng Xoay') : (isAutoRotate ? 'Auto-Rotate ON' : 'Auto-Rotate OFF')}</span>
              </button>
            )}

            <button
              onClick={() => {
                soundManager.playClick();
                onBackToLobby();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-amber-300 text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isVi ? 'Sảnh Chính' : 'Lobby'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onOpenCodeEditor();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 text-xs font-mono font-bold transition-all cursor-pointer"
              title={isVi ? 'Mở ô nhập code & code mẫu tự động' : 'Open code editor & presets'}
            >
              <Code2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isVi ? 'Code Tự Hành' : 'Code'}</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onOpenAiBrain();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-950/80 to-cyan-950/80 hover:from-emerald-900 hover:to-cyan-900 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-semibold transition-all cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isVi ? 'AI Gemini' : 'Gemini AI'}</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Arena Controls */}
        {activeTab === 'arena' && (
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  soundManager.playClick();
                  onResetArena();
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-xs font-mono font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                <span>{isVi ? 'Đặt Lại Vị Trí' : 'Reset Position'}</span>
              </button>

              {/* 2 Selectable Camera Viewpoints + Cycle */}
              <div className="flex items-center bg-zinc-900 border border-zinc-700/80 rounded-xl p-1 gap-1">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onSetCameraMode('CHASE');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    cameraMode === 'CHASE'
                      ? 'bg-cyan-500 text-zinc-950 shadow'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Góc Nhìn 3' : '3rd Person'}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onSetCameraMode('FIRST_PERSON');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    cameraMode === 'FIRST_PERSON'
                      ? 'bg-emerald-400 text-zinc-950 shadow'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Góc Nhìn 1' : '1st Person'}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onCycleCamera();
                  }}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-mono text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  title={isVi ? 'Đổi tiếp góc nhìn (C): Trên cao / Tự do' : 'Cycle view (C)'}
                >
                  {cameraMode === 'TOP_DOWN' || cameraMode === 'ORBIT' ? cameraMode : 'C'}
                </button>
              </div>

              {isFlipped && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onRecoverRobot?.();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 text-xs font-mono font-bold transition-all cursor-pointer shadow-lg active:scale-95 animate-pulse"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Lật Xe Lại (R)' : 'Right Robot (R)'}</span>
                </button>
              )}
            </div>

            <div className="text-xs font-mono text-zinc-400 hidden sm:flex items-center gap-2">
              {gameMode === 'FREE_DRIVE' ? (
                <>
                  <span className="text-emerald-400">●</span>
                  <span>
                    {isVi
                      ? 'Lái thử tự do (WASD + Space Turbo) • Click bộ phận 3D để xem ảnh thật'
                      : 'Free test drive (WASD + Space Turbo) • Click 3D parts for real photos'}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-rose-400">●</span>
                  <span>
                    {isVi
                      ? 'Chạy thoát nhân vật 2D trong 60s để thắng (Click bộ phận 3D để xem ảnh thật)'
                      : 'Outrun the 2D chaser for 60s to win (Click 3D parts for real photos)'}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Exploded View Slider */}
        {activeTab === 'explode' && (
          <div className="flex items-center justify-between gap-6 flex-wrap">
            <div className="flex-1 flex items-center gap-4 min-w-[240px]">
              <span className="text-xs font-mono text-zinc-300 whitespace-nowrap">
                {isVi ? 'Độ Tách Rời (Exploded)' : 'Exploded View'}
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={explodedValue}
                onChange={(e) => onExplodedChange(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <span className="text-xs font-mono font-bold text-cyan-400 tabular-nums w-12 text-right">
                {Math.round(explodedValue * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onExplodedChange(0)}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 transition-colors cursor-pointer"
              >
                {isVi ? 'Lắp Ráp (0%)' : 'Assemble'}
              </button>
              <button
                onClick={() => onExplodedChange(1)}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 transition-colors cursor-pointer"
              >
                {isVi ? 'Tách Tối Đa (100%)' : 'Full Explode'}
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Fast Part Selector */}
        {activeTab === 'parts' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {parts.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  soundManager.playClick();
                  onSelectPart(p);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-cyan-300 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Crosshair className="w-3 h-3 text-cyan-400" />
                <span>{isVi ? p.nameVi : p.nameEn}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
