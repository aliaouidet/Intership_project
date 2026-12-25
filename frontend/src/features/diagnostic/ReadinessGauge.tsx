/** Score global de maturité, sur 100. */
export function ReadinessGauge({ score, max = 100 }: { score: number; max?: number }) {
  const size = 212;
  const stroke = 15;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, score / max));

  return (
    <div className="gauge-wrap">
      <svg width={size} height={size} role="img" aria-label={`Readiness ${Math.round(score)} sur ${max}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#24493B"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#1E9C72"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference * ratio} ${circumference}`}
          />
        </g>
        <text x="50%" y="48%" textAnchor="middle" className="gauge-value">
          {Math.round(score)}
        </text>
        <text x="50%" y="62%" textAnchor="middle" className="gauge-unit">
          / {max}
        </text>
      </svg>
    </div>
  );
}
