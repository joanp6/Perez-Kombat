import { ReactNode } from 'react';

export function StatCard({ title, value, subtitle }: { title: string; value: ReactNode; subtitle?: string }) {
  return (
    <article className="panel stat-card">
      <span className="eyebrow">{title}</span>
      <strong>{value}</strong>
      {subtitle ? <p>{subtitle}</p> : null}
    </article>
  );
}
