import { useEffect, useRef } from 'react';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function Timer({ duration, secondsRemaining }) {
  const progress = duration > 0 ? secondsRemaining / duration : 0;
  const offset = CIRCUMFERENCE * (1 - progress);

  const color =
    progress > 0.5 ? '#22c55e' :
    progress > 0.25 ? '#eab308' :
    '#ef4444';

  return (
    <div className="flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 100 100">
        {/* Background ring */}
        <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#374151" strokeWidth="8" />
        {/* Progress ring */}
        <circle
          className="timer-ring"
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
        {/* Number */}
        <text
          x="50" y="50"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="24"
          fontWeight="bold"
          fill={color}
        >
          {Math.max(0, secondsRemaining)}
        </text>
      </svg>
    </div>
  );
}
