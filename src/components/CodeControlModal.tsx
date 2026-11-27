import React, { useMemo, useState } from 'react';
import {
  X,
  Code2,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Plus,
  Terminal,
} from 'lucide-react';
import {
  SAMPLE_JETBOT_CODES,
  parseJetBotCode,
  AutonomousStep,
} from '../game/jetbotCodeParser';
import { soundManager } from '../game/soundManager';

interface CodeControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'vi' | 'en';
  onExecuteCodePlan: (steps: AutonomousStep[]) => void;
}

const QUICK_SNIPPETS = [
  { label: 'robot.forward(0.7)', snippet: 'robot.forward(0.7)\ntime.sleep(1.5)' },
  { label: 'robot.left(0.6)', snippet: 'robot.left(0.6)\ntime.sleep(0.55)' },
  { label: 'robot.right(0.6)', snippet: 'robot.right(0.6)\ntime.sleep(0.55)' },
  { label: 'robot.backward(0.5)', snippet: 'robot.backward(0.5)\ntime.sleep(1.2)' },
  { label: 'robot.set_motors(0.8, 0.3)', snippet: 'robot.set_motors(0.8, 0.3)\ntime.sleep(1.5)' },
  { label: 'robot.stop()', snippet: 'robot.stop()' },
];

export const CodeControlModal: React.FC<CodeControlModalProps> = ({
  isOpen,
  onClose,
  language,
  onExecuteCodePlan,
}) => {
  const isVi = language === 'vi';
  const [selectedPresetId, setSelectedPresetId] = useState<string>(SAMPLE_JETBOT_CODES[0].id);
  const [code, setCode] = useState<string>(SAMPLE_JETBOT_CODES[0].code);

  const parsed = useMemo(() => parseJetBotCode(code, language), [code, language]);

  if (!isOpen) return null;

  const handleLoadPreset = (presetId: string) => {
    const found = SAMPLE_JETBOT_CODES.find((p) => p.id === presetId);
    if (!found) return;
    soundManager.playClick();
    setSelectedPresetId(found.id);
    setCode(found.code);
  };

  const handleInsertSnippet = (snippet: string) => {
    soundManager.playClick();
    setCode((prev) => {
      const trimmed = prev.replace(/\s+$/, '');
      return trimmed ? `${trimmed}\n${snippet}` : snippet;
    });
  };

  const handleRunCode = () => {
    if (parsed.errors.length > 0 || parsed.steps.length === 0) return;
    soundManager.playTurbo();
    onExecuteCodePlan(parsed.steps);
    onClose();
  };

  const lineCount = code.split(/\r?\n/).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-zinc-950/85 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/40 text-emerald-400">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 flex-wrap">
                <span>
                  {isVi ? 'Lập Trình & Chạy Code Tự Hành Robot' : 'JetBot Autonomous Code Editor'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                  PYTHON JETBOT API
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                {isVi
                  ? 'Chọn code mẫu hoặc tự nhập lệnh điều khiển tự động cho xe JetBot 3D chạy thực tế'
                  : 'Select a sample script or write your own commands to drive the 3D JetBot autonomously'}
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

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 scrollbar-thin">
          {/* 1. Sample Code Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isVi ? 'Code Mẫu Có Sẵn (Bấm Để Nạp)' : 'Sample Code Presets (Click to Load)'}</span>
              </span>
              <button
                onClick={() => handleLoadPreset(selectedPresetId)}
                className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isVi ? 'Khôi phục mẫu đang chọn' : 'Reset current preset'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {SAMPLE_JETBOT_CODES.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleLoadPreset(preset.id)}
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-zinc-900/70 hover:bg-zinc-800/80 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug mb-1">
                      {isVi ? preset.titleVi : preset.titleEn}
                    </div>
                    <div className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                      {isVi ? preset.descVi : preset.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Quick Command Insert Chips */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block">
              {isVi ? 'Chèn Nhanh Câu Lệnh Mẫu:' : 'Quick Insert Snippets:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SNIPPETS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => handleInsertSnippet(item.snippet)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-[11px] font-mono text-cyan-300 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-emerald-400" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Main Code Editor + Live Execution Plan Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Code Input Box */}
            <div className="lg:col-span-3 flex flex-col rounded-xl border border-zinc-700/80 bg-[#0b101b] overflow-hidden shadow-inner">
              <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-900/90 border-b border-zinc-800 text-[11px] font-mono text-zinc-400">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-zinc-200 font-semibold">jetbot_autonomous.py</span>
                </div>
                <span>{lineCount} {isVi ? 'dòng' : 'lines'}</span>
              </div>

              <div className="relative flex flex-1 min-h-[240px] max-h-[320px]">
                {/* Line numbers */}
                <div className="hidden sm:flex flex-col py-3 px-2.5 bg-zinc-950/60 border-r border-zinc-800/80 text-[11px] font-mono text-zinc-600 select-none text-right leading-6">
                  {Array.from({ length: Math.max(10, lineCount) }).map((_, idx) => (
                    <span key={idx}>{idx + 1}</span>
                  ))}
                </div>

                {/* Editable textarea */}
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  placeholder={
                    isVi
                      ? '# Nhập lệnh điều khiển robot tại đây...\nrobot.forward(0.7)\ntime.sleep(2.0)'
                      : '# Enter robot control commands here...\nrobot.forward(0.7)\ntime.sleep(2.0)'
                  }
                  className="w-full h-full min-h-[240px] p-3 bg-transparent text-emerald-300 font-mono text-xs sm:text-[13px] leading-6 focus:outline-none resize-none"
                />
              </div>
            </div>

            {/* Live Parsed Schedule & Syntax Check */}
            <div className="lg:col-span-2 flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3 max-h-[356px]">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="text-xs font-mono font-bold text-zinc-200 uppercase">
                  {isVi ? 'Phân Tích Lệnh Chạy' : 'Parsed Motion Plan'}
                </span>
                {parsed.errors.length === 0 && parsed.steps.length > 0 ? (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{parsed.steps.length} {isVi ? 'bước' : 'steps'} · {parsed.totalDuration}s</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-rose-400 font-bold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Kiểm tra code' : 'Check syntax'}</span>
                  </span>
                )}
              </div>

              {parsed.errors.length > 0 ? (
                <div className="space-y-1.5 overflow-y-auto flex-1">
                  {parsed.errors.map((err, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-xs font-mono text-rose-300"
                    >
                      {err}
                    </div>
                  ))}
                </div>
              ) : parsed.steps.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs font-mono text-zinc-500 text-center px-3">
                  {isVi
                    ? 'Chưa có lệnh di chuyển nào. Hãy nhập lệnh như robot.forward(0.7) hoặc chọn Code Mẫu.'
                    : 'No movement commands found. Add commands like robot.forward(0.7) or pick a preset.'}
                </div>
              ) : (
                <div className="space-y-1.5 overflow-y-auto flex-1 pr-1 scrollbar-thin">
                  {parsed.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-950/80 border border-zinc-800/80 text-[11px] font-mono"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 shrink-0 rounded bg-zinc-800 text-zinc-300 flex items-center justify-center font-bold text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="text-cyan-300 truncate">{step.rationale}</span>
                      </div>
                      <span className="text-emerald-400 font-bold shrink-0">{step.duration}s</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Cheat sheet note */}
              <div className="p-2.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 text-[10px] font-mono text-zinc-400 leading-relaxed">
                <span className="text-zinc-300 font-bold block mb-0.5">
                  {isVi ? 'Hỗ trợ cú pháp:' : 'Supported syntax:'}
                </span>
                robot.forward(v), robot.backward(v), robot.left(v), robot.right(v), robot.set_motors(L, R), robot.stop(), time.sleep(s), for i in range(n):
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-zinc-800 bg-zinc-900/60 flex-wrap gap-3">
          <span className="text-xs font-mono text-zinc-400">
            {isVi
              ? 'Mẹo: Khi bấm Chạy Code, robot sẽ tự động di chuyển đúng theo kịch bản bạn lập trình.'
              : 'Tip: Clicking Run will drive the 3D robot through your programmed sequence.'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-colors cursor-pointer"
            >
              {isVi ? 'Đóng' : 'Cancel'}
            </button>

            <button
              disabled={parsed.errors.length > 0 || parsed.steps.length === 0}
              onClick={handleRunCode}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-extrabold text-xs font-mono shadow-lg transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isVi ? 'CHẠY CODE TỰ HÀNH NGAY' : 'RUN AUTONOMOUS CODE'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
