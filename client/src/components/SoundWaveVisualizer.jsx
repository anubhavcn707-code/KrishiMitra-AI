import React from 'react';

export default function SoundWaveVisualizer({ isRecording, isSpeaking, levels = [] }) {
  const bars =
    levels && levels.length === 16
      ? levels
      : [20, 35, 50, 75, 45, 85, 60, 40, 70, 90, 55, 35, 65, 45, 30, 20];

  return (
    <div
      className="flex items-center justify-center gap-1.5 h-14 px-4"
      aria-hidden="true"
    >
      {bars.map((heightPct, idx) => {
        const activeHeight = isRecording
          ? `${Math.max(15, heightPct)}%`
          : isSpeaking
          ? `${25 + ((idx * 19) % 60)}%`
          : '18%';

        return (
          <span
            key={idx}
            style={{
              height: activeHeight,
              transitionProperty: 'height',
              transitionDuration: isRecording ? '75ms' : '300ms',
            }}
            className={`w-1.5 rounded-full ${
              isRecording
                ? 'bg-red-500'
                : isSpeaking
                ? 'bg-[#22C55E] animate-pulse'
                : 'bg-[#14532D]/25 dark:bg-[#22C55E]/25'
            }`}
          />
        );
      })}
    </div>
  );
}
