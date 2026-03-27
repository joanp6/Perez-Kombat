import type { ReactNode } from 'react';

export function MetricCard({
  variant = 'stack',
  label,
  value,
  description
}: {
  variant?: 'card' | 'stack';
  label?: ReactNode;
  value: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className={`metric-card metric-card-${variant}`}>
      {label ? <span className="eyebrow">{label}</span> : null}
      <strong>{value}</strong>
      {description ? <span className="metric-card-copy muted">{description}</span> : null}
    </div>
  );
}
