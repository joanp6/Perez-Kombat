import type { ReactNode } from 'react';

type StatusBadgeTone = 'approved' | 'adjusted' | 'pending' | 'rejected' | 'completed' | 'inprogress' | 'neutral';

export function StatusBadge({
  tone = 'neutral',
  children,
  className
}: {
  tone?: StatusBadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return <span className={['status-badge', tone, className].filter(Boolean).join(' ')}>{children}</span>;
}
