import React from 'react';

interface Props {
  evalCp: number;
  mateIn: number | null;
}

export const EvalBar: React.FC<Props> = ({ evalCp, mateIn }) => {
  let whitePercent = 50;
  if (mateIn !== null) {
    whitePercent = mateIn > 0 ? 97 : 3;
  } else {
    const clamped = Math.max(-1000, Math.min(1000, evalCp));
    whitePercent = 50 + (clamped / 1000) * 45;
  }

  const label =
    mateIn !== null
      ? `M${Math.abs(mateIn)}`
      : `${Math.abs(evalCp / 100).toFixed(1)}`;

  const whiteWinning = mateIn !== null ? mateIn > 0 : evalCp >= 0;

  return (
    <div className="relative h-full w-6 select-none overflow-hidden rounded bg-[#403d39] border border-[#262522] shadow-inner">
      <div
        className="absolute bottom-0 left-0 right-0 bg-[#f3f3f2] transition-all duration-500 ease-out"
        style={{ height: `${whitePercent}%` }}
      />
      <span
        className={`absolute left-0 right-0 text-center font-mono text-[9px] font-extrabold ${
          whiteWinning ? 'bottom-1 text-[#262522]' : 'top-1 text-[#f3f3f2]'
        }`}
      >
        {label}
      </span>
    </div>
  );
};
