import React, { useEffect, useState } from 'react';
import { soundManager } from '../game/soundManager';

interface JumpscareOverlayProps {
  active: boolean;
  language: 'vi' | 'en';
  onComplete: () => void;
}

export const JumpscareOverlay: React.FC<JumpscareOverlayProps> = ({
  active,
  language,
  onComplete,
}) => {
  const [frameTick, setFrameTick] = useState(0);

  useEffect(() => {
    if (!active) return;

    soundManager.playJumpscare();

    const interval = window.setInterval(() => {
      setFrameTick((t) => t + 1);
    }, 35);

    const timer = window.setTimeout(() => {
      window.clearInterval(interval);
      onComplete();
    }, 1150);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [active, onComplete]);

  if (!active) return null;

  const isVi = language === 'vi';
  const shakeX = (Math.random() - 0.5) * 34;
  const shakeY = (Math.random() - 0.5) * 34;
  const tilt = (Math.random() - 0.5) * 10;
  const scale = Math.min(1.55, 0.45 + frameTick * 0.14);
  const isRedFlash = frameTick % 3 === 0;
  const isWhiteFlash = frameTick % 7 === 0;

  return (
    <div
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden select-none pointer-events-auto transition-colors duration-75 ${
        isWhiteFlash ? 'bg-white' : isRedFlash ? 'bg-rose-950' : 'bg-black'
      }`}
    >
      {/* Strobe Crimson Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,rgba(220,38,38,0.85)_100%)] pointer-events-none" />

      {/* Lunging Square Chaser Portrait */}
      <div
        className="relative flex flex-col items-center justify-center"
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) rotate(${tilt}deg) scale(${scale})`,
        }}
      >
        <div className="p-2 bg-rose-600 shadow-[0_0_90px_rgba(239,68,68,1)] border-4 border-white">
          <img
            src="/assets/aistudio/image_6f5d8abe.png"
            alt="Jumpscare"
            className="w-[52vw] max-w-[440px] aspect-square object-cover contrast-150 brightness-110"
          />
        </div>
      </div>

      {/* Intense Alert Caption */}
      <div
        className="relative z-10 mt-6 px-6 py-2 bg-black/90 border-2 border-rose-500 text-rose-500 font-mono font-black text-2xl md:text-4xl tracking-widest uppercase shadow-2xl"
        style={{
          transform: `translate(${-shakeX * 0.5}px, ${-shakeY * 0.5}px)`,
        }}
      >
        {isVi ? 'BỊ BẮT RỒI!!' : 'CAUGHT YOU!!'}
      </div>
    </div>
  );
};
