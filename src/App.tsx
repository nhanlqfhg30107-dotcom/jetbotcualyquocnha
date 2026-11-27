import React, { useEffect, useRef, useState, useCallback, Suspense, lazy } from 'react';
import type {
  ViewportEngine,
  GameStatus,
  AppViewMode,
  GamePlayMode,
  CameraMode,
  ChaseDifficulty,
} from './three/viewportEngine';
import type { JetBotPartInfo } from './three/jetbotModel';
import type { AutonomousStep } from './game/jetbotCodeParser';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { CollapsibleBottomDock } from './components/CollapsibleBottomDock';
import { soundManager } from './game/soundManager';

const AIBrainModal = lazy(() =>
  import('./components/AIBrainModal').then((m) => ({ default: m.AIBrainModal }))
);
const PartInspectorModal = lazy(() =>
  import('./components/PartInspectorModal').then((m) => ({ default: m.PartInspectorModal }))
);
const GameOverModal = lazy(() =>
  import('./components/GameOverModal').then((m) => ({ default: m.GameOverModal }))
);
const JumpscareOverlay = lazy(() =>
  import('./components/JumpscareOverlay').then((m) => ({ default: m.JumpscareOverlay }))
);
const CodeControlModal = lazy(() =>
  import('./components/CodeControlModal').then((m) => ({ default: m.CodeControlModal }))
);
const DifficultySelectModal = lazy(() =>
  import('./components/DifficultySelectModal').then((m) => ({ default: m.DifficultySelectModal }))
);

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ViewportEngine | null>(null);
  const pendingActionRef = useRef<((engine: ViewportEngine) => void) | null>(null);

  // High-level App State
  const [isEngineReady, setIsEngineReady] = useState(false);
  const [isInTitleScreen, setIsInTitleScreen] = useState(true);
  const [language, setLanguage] = useState<'vi' | 'en'>('vi');
  const [isMuted, setIsMuted] = useState(false);
  const [selectedPart, setSelectedPart] = useState<JetBotPartInfo | null>(null);
  const [isAiBrainOpen, setIsAiBrainOpen] = useState(false);
  const [isCodeEditorOpen, setIsCodeEditorOpen] = useState(false);
  const [isDifficultyModalOpen, setIsDifficultyModalOpen] = useState(false);
  const [explodedValue, setExplodedValue] = useState(0);
  const [partsList, setPartsList] = useState<JetBotPartInfo[]>([]);
  const [isJumpscaring, setIsJumpscaring] = useState(false);
  const [jumpscareDone, setJumpscareDone] = useState(false);

  // Real-time status update from Three.js engine loop
  const [status, setStatus] = useState<GameStatus>({
    mode: 'ARENA_GAME',
    gameMode: 'CHASE_SURVIVAL',
    chaseDifficulty: 'EASY',
    cameraMode: 'CHASE',
    batteriesCollected: 0,
    totalBatteries: 0,
    score: 0,
    timeRemaining: 60,
    isGameOver: false,
    isVictory: false,
    isPaused: false,
    speedMps: 0,
    batteryPct: 98,
    fps: 60,
    isTurbo: false,
    isAiNavigating: false,
    aiStepDescription: '',
    isFlipped: false,
    flipRecoverCountdown: 0,
    chaserDistance: 22,
    threatLevel: 'SAFE',
    isCaught: false,
    robotHp: 1,
    robotMaxHp: 1,
    laserState: 'IDLE',
    laserCooldown: 7,
    laserHitFlash: false,
  });

  // Initialize Three.js ViewportEngine asynchronously after first paint so TitleScreen appears immediately
  useEffect(() => {
    let disposed = false;
    let engineInstance: ViewportEngine | null = null;
    let timerId = 0;

    const boot3D = async () => {
      if (!canvasMountRef.current || disposed) return;
      const { ViewportEngine: EngineClass } = await import('./three/viewportEngine');
      if (!canvasMountRef.current || disposed) return;

      const engine = new EngineClass(canvasMountRef.current);
      engineInstance = engine;
      engineRef.current = engine;
      setPartsList(engine.jetbot.parts);
      setIsEngineReady(true);

      engine.onStatusUpdate = (s) => {
        setStatus(s);
      };

      engine.onPartSelected = (part) => {
        setSelectedPart(part);
      };

      if (pendingActionRef.current) {
        const queued = pendingActionRef.current;
        pendingActionRef.current = null;
        queued(engine);
      }
    };

    const rafId = requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        void boot3D();
      }, 20);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      if (engineInstance) {
        engineInstance.dispose();
      }
      engineRef.current = null;
    };
  }, []);

  // Trigger fullscreen jumpscare when caught by the 2D chaser
  useEffect(() => {
    if (status.isCaught && !jumpscareDone && !isJumpscaring) {
      setIsJumpscaring(true);
    } else if (!status.isCaught && (jumpscareDone || isJumpscaring)) {
      setIsJumpscaring(false);
      setJumpscareDone(false);
    }
  }, [status.isCaught, jumpscareDone, isJumpscaring]);

  const handleJumpscareComplete = useCallback(() => {
    setIsJumpscaring(false);
    setJumpscareDone(true);
  }, []);

  // Keyboard shortcut listener for Enter / Space / Esc on Title Screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isInTitleScreen) {
        if (isTyping || isCodeEditorOpen) return;
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          soundManager.enableAudio();
          soundManager.playClick();
          setIsInTitleScreen(false);
          engineRef.current?.setGamePlayMode('FREE_DRIVE');
        }
      } else {
        if (e.key === 'Escape') {
          if (isDifficultyModalOpen) {
            setIsDifficultyModalOpen(false);
          } else if (isCodeEditorOpen) {
            setIsCodeEditorOpen(false);
          } else if (isAiBrainOpen) {
            setIsAiBrainOpen(false);
          } else if (selectedPart) {
            setSelectedPart(null);
          } else {
            handleTogglePause();
          }
        } else if (!isTyping && (e.key === 'r' || e.key === 'R')) {
          engineRef.current?.recoverRobot();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInTitleScreen, isAiBrainOpen, isCodeEditorOpen, isDifficultyModalOpen, selectedPart]);

  const runWithEngine = useCallback((fn: (engine: ViewportEngine) => void) => {
    if (engineRef.current) {
      fn(engineRef.current);
    } else {
      pendingActionRef.current = fn;
    }
  }, []);

  const handleStartGame = useCallback((gameMode: GamePlayMode = 'CHASE_SURVIVAL') => {
    soundManager.enableAudio();
    if (gameMode === 'CHASE_SURVIVAL') {
      // Open 3-level difficulty picker before entering Mode 1
      setIsDifficultyModalOpen(true);
      return;
    }
    setIsInTitleScreen(false);
    setSelectedPart(null);
    setIsJumpscaring(false);
    setJumpscareDone(false);
    runWithEngine((e) => e.setGamePlayMode(gameMode));
  }, [runWithEngine]);

  const handleSwitchGameMode = useCallback((gameMode: GamePlayMode) => {
    soundManager.enableAudio();
    if (gameMode === 'CHASE_SURVIVAL') {
      setIsDifficultyModalOpen(true);
      return;
    }
    setSelectedPart(null);
    setIsJumpscaring(false);
    setJumpscareDone(false);
    runWithEngine((e) => e.setGamePlayMode(gameMode));
  }, [runWithEngine]);

  const handleSelectDifficulty = useCallback((difficulty: ChaseDifficulty) => {
    soundManager.enableAudio();
    setIsDifficultyModalOpen(false);
    setIsInTitleScreen(false);
    setSelectedPart(null);
    setIsJumpscaring(false);
    setJumpscareDone(false);
    runWithEngine((e) => e.setGamePlayMode('CHASE_SURVIVAL', difficulty));
  }, [runWithEngine]);

  const handleBackToLobby = useCallback(() => {
    setSelectedPart(null);
    setIsAiBrainOpen(false);
    setIsDifficultyModalOpen(false);
    setIsJumpscaring(false);
    setJumpscareDone(false);
    runWithEngine((e) => e.setViewMode('INSPECTION'));
    setIsInTitleScreen(true);
  }, [runWithEngine]);

  const handleOpenInspection = useCallback(() => {
    soundManager.enableAudio();
    setIsInTitleScreen(false);
    runWithEngine((e) => e.setViewMode('INSPECTION'));
  }, [runWithEngine]);

  const handleToggleMute = useCallback(() => {
    const next = soundManager.toggleMute();
    setIsMuted(next);
  }, []);

  const handleToggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'vi' ? 'en' : 'vi'));
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleSetCameraMode = useCallback((mode: CameraMode) => {
    runWithEngine((e) => {
      if (e.viewMode !== 'ARENA_GAME') {
        e.setViewMode('ARENA_GAME');
      }
      e.setCameraMode(mode);
    });
  }, [runWithEngine]);

  const handleSwitchMode = useCallback((mode: AppViewMode) => {
    runWithEngine((e) => e.setViewMode(mode));
  }, [runWithEngine]);

  const handleExplodedChange = useCallback((val: number) => {
    setExplodedValue(val);
    engineRef.current?.setExplodedFactor(val);
  }, []);

  const handleResetArena = useCallback(() => {
    setIsJumpscaring(false);
    setJumpscareDone(false);
    engineRef.current?.restartGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.isPaused = !engineRef.current.isPaused;
  }, []);

  const handleExecuteAiPlan = useCallback((plan: any[]) => {
    setIsInTitleScreen(false);
    runWithEngine((e) => {
      if (e.viewMode !== 'ARENA_GAME') {
        e.setGamePlayMode('FREE_DRIVE');
      }
      e.executeAiMissionPlan(plan);
    });
  }, [runWithEngine]);

  const handleExecuteCodePlan = useCallback((steps: AutonomousStep[]) => {
    soundManager.enableAudio();
    setIsInTitleScreen(false);
    setSelectedPart(null);
    runWithEngine((e) => {
      if (e.viewMode !== 'ARENA_GAME') {
        e.setGamePlayMode('FREE_DRIVE');
      } else if (e.isGameOver || e.isVictory) {
        e.restartGame();
      }
      e.executeAiMissionPlan(steps);
    });
  }, [runWithEngine]);

  const handleStopAi = useCallback(() => {
    engineRef.current?.stopAiNavigation();
  }, []);

  const handleVirtualControl = useCallback((throttle: number, steer: number, turbo: boolean) => {
    engineRef.current?.setVirtualInput(throttle, steer, turbo);
  }, []);

  const [isAutoRotate, setIsAutoRotate] = useState(true);

  const handleToggleAutoRotate = useCallback(() => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleAutoRotate();
    setIsAutoRotate(next);
  }, []);

  const handleRecoverRobot = useCallback(() => {
    engineRef.current?.recoverRobot();
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-zinc-950 font-sans">
      {/* 3D WebGL Canvas isolated container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing" />

      {/* Subtle non-blocking 3D engine warmup badge */}
      {!isEngineReady && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950/90 border border-cyan-500/40 text-[11px] font-mono text-cyan-300 pointer-events-none shadow-lg">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>{language === 'vi' ? 'Đang nạp mô hình 3D...' : 'Loading 3D scene...'}</span>
        </div>
      )}

      {/* Screen 1: Game Shell Title Screen */}
      {isInTitleScreen ? (
        <TitleScreen
          onStartGame={handleStartGame}
          onOpenInspection={handleOpenInspection}
          onOpenCodeEditor={() => setIsCodeEditorOpen(true)}
          language={language}
          onToggleLanguage={handleToggleLanguage}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <>
          {/* Screen 2: World-Matched Low-Occlusion HUD */}
          {status.mode === 'ARENA_GAME' && (
            <GameHud
              status={status}
              language={language}
              onCycleCamera={handleCycleCamera}
              onSetCameraMode={handleSetCameraMode}
              onOpenDifficultySelect={() => setIsDifficultyModalOpen(true)}
              onOpenAiBrain={() => setIsAiBrainOpen(true)}
              onOpenCodeEditor={() => setIsCodeEditorOpen(true)}
              onStopAi={handleStopAi}
              onSwitchToInspection={() => {
                engineRef.current?.setViewMode('INSPECTION');
              }}
              onSwitchGameMode={handleSwitchGameMode}
              onBackToLobby={handleBackToLobby}
              onTogglePause={handleTogglePause}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onVirtualControl={handleVirtualControl}
              onRecoverRobot={handleRecoverRobot}
            />
          )}

          {/* Collapsible Unified Bottom Dock */}
          <CollapsibleBottomDock
            viewMode={status.mode}
            gameMode={status.gameMode}
            cameraMode={status.cameraMode}
            language={language}
            parts={partsList}
            explodedValue={explodedValue}
            onExplodedChange={handleExplodedChange}
            onSelectPart={(part) => setSelectedPart(part)}
            onSwitchMode={handleSwitchMode}
            onSwitchGameMode={handleSwitchGameMode}
            onBackToLobby={handleBackToLobby}
            onCycleCamera={handleCycleCamera}
            onSetCameraMode={handleSetCameraMode}
            onResetArena={handleResetArena}
            onOpenAiBrain={() => setIsAiBrainOpen(true)}
            onOpenCodeEditor={() => setIsCodeEditorOpen(true)}
            isFlipped={status.isFlipped}
            onRecoverRobot={handleRecoverRobot}
            isAutoRotate={isAutoRotate}
            onToggleAutoRotate={handleToggleAutoRotate}
          />

          <Suspense fallback={null}>
            {/* Component Raycast Inspector Modal */}
            <PartInspectorModal
              part={selectedPart}
              onClose={() => setSelectedPart(null)}
              language={language}
            />

            {/* AI Autonomous Mission Planner Modal (Gemini 4 Argon Thinking High) */}
            <AIBrainModal
              isOpen={isAiBrainOpen}
              onClose={() => setIsAiBrainOpen(false)}
              telemetryState={engineRef.current?.getTelemetryState()}
              language={language}
              onExecutePlan={handleExecuteAiPlan}
            />

            {/* Jumpscare Overlay when caught in Mode 1 */}
            <JumpscareOverlay
              active={isJumpscaring}
              language={language}
              onComplete={handleJumpscareComplete}
            />

            {/* Game Over / Victory Modal */}
            {(status.isGameOver || status.isVictory) && !isJumpscaring && (
              <GameOverModal
                isVictory={status.isVictory}
                isCaught={status.isCaught}
                score={status.score}
                timeRemaining={status.timeRemaining}
                chaserDistance={status.chaserDistance}
                language={language}
                onRestart={handleResetArena}
                onChangeDifficulty={() => setIsDifficultyModalOpen(true)}
                onInspect={() => {
                  handleResetArena();
                  engineRef.current?.setViewMode('INSPECTION');
                }}
              />
            )}
          </Suspense>
        </>
      )}

      <Suspense fallback={null}>
        {/* Mode 1 Difficulty Selection Modal (Accessible from Lobby & In-Game) */}
        <DifficultySelectModal
          isOpen={isDifficultyModalOpen}
          currentDifficulty={status.chaseDifficulty}
          language={language}
          onSelectDifficulty={handleSelectDifficulty}
          onClose={() => setIsDifficultyModalOpen(false)}
        />

        {/* Autonomous Code Editor & Sample Presets Modal (Accessible from Lobby, Inspection, & Game Modes) */}
        <CodeControlModal
          isOpen={isCodeEditorOpen}
          onClose={() => setIsCodeEditorOpen(false)}
          language={language}
          onExecuteCodePlan={handleExecuteCodePlan}
        />
      </Suspense>
    </div>
  );
}
