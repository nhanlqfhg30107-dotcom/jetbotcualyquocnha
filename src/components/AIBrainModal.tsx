import React, { useState } from 'react';
import { X, Brain, Cpu, Sparkles, Play, ShieldAlert, CheckCircle2, ChevronRight, Gauge } from 'lucide-react';
import { soundManager } from '../game/soundManager';

interface AIBrainModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetryState: any;
  language: 'vi' | 'en';
  onExecutePlan: (plan: any[]) => void;
}

export const AIBrainModal: React.FC<AIBrainModalProps> = ({
  isOpen,
  onClose,
  telemetryState,
  language,
  onExecutePlan,
}) => {
  const isVi = language === 'vi';
  const [userPrompt, setUserPrompt] = useState(
    isVi
      ? 'Tính toán lộ trình tối ưu trên địa hình Sao Mộc để thu thập các lõi năng lượng Jovian Isotope và về bãi đáp an toàn, tránh va quẹt cọc cảm biến.'
      : 'Calculate optimal path on Jupiter surface to collect all Jovian Isotope cores and safely dock at the landing station.'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRequestPlan = async (customPrompt?: string) => {
    soundManager.playClick();
    setIsLoading(true);
    setErrorMsg(null);
    const query = customPrompt || userPrompt;

    try {
      const res = await fetch('/api/ai/plan-mission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arenaState: telemetryState,
          userQuery: query,
          mode: 'Autonomous Planning',
          language,
        }),
      });
      const data = await res.json();
      if (!data.success && data.error) {
        throw new Error(data.error);
      }
      setAiResult(data);
      soundManager.playPickup();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Lỗi khi gọi AI Gemini Thinking');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRun = () => {
    if (!aiResult?.plan) return;
    soundManager.playTurbo();
    onExecutePlan(aiResult.plan);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-none">
      <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <span>{isVi ? 'Bộ Não Tự Hành AI JetBot' : 'JetBot AI Autonomous Brain'}</span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-[10px] font-mono text-cyan-300">
                  GEMINI 4 ARGON · THINKING HIGH
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                {isVi ? 'Suy luận hình học không gian & xung nhịp động cơ vi sai' : 'Spatial reasoning & differential drive kinematics'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 scrollbar-thin">
          {/* Live Telemetry Snapshot */}
          <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs font-mono grid grid-cols-2 sm:grid-cols-4 gap-3 text-zinc-300">
            <div>
              <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Tọa Độ Robot' : 'Position'}</span>
              <span className="font-bold text-cyan-300">
                X: {telemetryState?.robotPosition?.x}, Z: {telemetryState?.robotPosition?.z}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Góc Hướng (Yaw)' : 'Heading'}</span>
              <span className="font-bold text-cyan-300">{telemetryState?.headingDegrees}°</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Pin Còn Lại' : 'Remaining Cells'}</span>
              <span className="font-bold text-amber-300">{telemetryState?.batteriesRemaining?.length} {isVi ? 'khối' : 'cells'}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px] uppercase">{isVi ? 'Vật Cản Gần' : 'Obstacles'}</span>
              <span className="font-bold text-emerald-300">{telemetryState?.nearbyObstacles?.length} {isVi ? 'chướng ngại' : 'points'}</span>
            </div>
          </div>

          {/* Quick Mission Preset Pills */}
          <div className="space-y-1.5">
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
              {isVi ? 'Chọn Nhanh Chỉ Thị Cho AI' : 'Quick AI Directives'}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const p = isVi
                    ? 'Lộ trình tối ưu: Thu thập toàn bộ 5 cell pin nhanh nhất và cập bến trạm sạc.'
                    : 'Optimal path: Collect all 5 battery cells rapidly and dock at station.';
                  setUserPrompt(p);
                  handleRequestPlan(p);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                ⚡ {isVi ? 'Thu Thập Nhanh Toàn Bộ Pin' : 'Fast Battery Harvest'}
              </button>
              <button
                onClick={() => {
                  const p = isVi
                    ? 'Chạy an toàn: Giữ khoảng cách tối đa với chướng ngại vật, vận tốc ổn định.'
                    : 'Safe cruise: Maintain maximum clearance from obstacles, steady speed.';
                  setUserPrompt(p);
                  handleRequestPlan(p);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                🛡️ {isVi ? 'Chế Độ Né Tránh Tối Đa' : 'Max Evasion Path'}
              </button>
              <button
                onClick={() => {
                  const p = isVi
                    ? 'Chẩn đoán vi sai và phân tích góc cua tối ưu của JetBot.'
                    : 'Analyze differential drive slip and optimal turn radii for JetBot.';
                  setUserPrompt(p);
                  handleRequestPlan(p);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 transition-colors cursor-pointer"
              >
                🔬 {isVi ? 'Chẩn Đoán Động Lực Học' : 'Kinematic Diagnostics'}
              </button>
            </div>
          </div>

          {/* User Custom Instruction Input */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
              {isVi ? 'Chỉ Thị Nhiệm Vụ Tùy Chỉnh' : 'Custom Mission Directive'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                placeholder={isVi ? 'Nhập yêu cầu cho AI...' : 'Enter command for AI...'}
                className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:border-cyan-400"
              />
              <button
                disabled={isLoading}
                onClick={() => handleRequestPlan()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-zinc-950 font-bold text-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : (
                  <Brain className="w-4 h-4" />
                )}
                <span>{isVi ? 'Phân Tích AI' : 'Analyze'}</span>
              </button>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="p-6 rounded-xl bg-zinc-900/60 border border-zinc-800 text-center space-y-3">
              <div className="inline-flex p-3 rounded-2xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 animate-pulse">
                <Brain className="w-8 h-8" />
              </div>
              <p className="text-sm font-mono text-cyan-300 font-semibold">
                {isVi ? 'Gemini 4 Argon đang suy luận sâu (Thinking High)...' : 'Gemini 4 Argon Thinking High in progress...'}
              </p>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                {isVi
                  ? 'Đang tính toán ma trận ma sát lốp, bán kính góc quay vi sai và lập lịch các bước xung động cơ theo thời gian thực.'
                  : 'Computing tire friction dynamics, differential turn vectors, and real-time step schedules.'}
              </p>
            </div>
          )}

          {/* AI Result Presentation */}
          {aiResult && !isLoading && (
            <div className="space-y-4">
              {/* Telemetry Diagnostics Badges */}
              {aiResult.telemetryDiagnosis && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 text-[10px] block">{isVi ? 'Đồng Bộ Động Cơ' : 'Motor Sync'}</span>
                    <span className="text-cyan-400 font-bold">{aiResult.telemetryDiagnosis.motorSync}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 text-[10px] block">{isVi ? 'Khoảng Cách An Toàn' : 'Clearance'}</span>
                    <span className="text-emerald-400 font-bold">{aiResult.telemetryDiagnosis.obstacleClearance}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 text-[10px] block">{isVi ? 'Hiệu Suất Dự Tính' : 'Efficiency'}</span>
                    <span className="text-amber-400 font-bold">{aiResult.telemetryDiagnosis.estimatedEfficiency}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 text-[10px] block">{isVi ? 'Vận Tốc Khuyên Dùng' : 'Rec. Speed'}</span>
                    <span className="text-sky-400 font-bold">{aiResult.telemetryDiagnosis.recommendedSpeed}</span>
                  </div>
                </div>
              )}

              {/* Deep Reasoning Box */}
              {aiResult.reasoning && (
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-mono font-bold text-xs uppercase">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Suy Luận Chi Tiết Của AI (Gemini Thinking)' : 'AI Deep Reasoning Process'}</span>
                  </div>
                  <p className="text-zinc-300 leading-relaxed whitespace-pre-line font-sans text-xs">
                    {aiResult.reasoning}
                  </p>
                </div>
              )}

              {/* Step-by-Step Autonomous Action Schedule */}
              {aiResult.plan && aiResult.plan.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-zinc-400 uppercase font-semibold">
                      {isVi ? 'Lộ Trình Các Bước Tự Hành' : 'Autonomous Action Sequence'}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      {aiResult.plan.length} {isVi ? 'bước' : 'steps'}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                    {aiResult.plan.map((step: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800/80 text-xs font-mono"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-zinc-800 flex items-center justify-center font-bold text-zinc-400 text-[10px]">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-cyan-300">{step.action}</span>
                          <span className="text-zinc-400 text-[11px] truncate max-w-[200px] sm:max-w-[280px]">
                            {step.rationale}
                          </span>
                        </div>
                        <div className="text-right text-zinc-400 text-[11px] whitespace-nowrap pl-2">
                          <span className="text-emerald-400 font-semibold">{(step.speed * 100).toFixed(0)}%</span> SPD · {step.duration}s
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800 bg-zinc-900/50">
          <span className="text-xs font-mono text-zinc-500">
            {aiResult?.isSimulated ? (isVi ? 'Mô phỏng thuật toán cục bộ' : 'Simulated telemetry mode') : 'Gemini 4 Argon Online'}
          </span>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
            >
              {isVi ? 'Đóng' : 'Close'}
            </button>

            {aiResult?.plan && (
              <button
                onClick={handleStartRun}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 font-bold text-xs font-mono shadow-lg transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isVi ? 'THỰC THI LỘ TRÌNH TỰ HÀNH' : 'EXECUTE AUTONOMOUS RUN'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
