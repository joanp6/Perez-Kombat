import type { ReactNode } from 'react';

type FeedbackTone = 'success' | 'error' | 'info';

export function FeedbackBanner({
  tone,
  children
}: {
  tone: FeedbackTone;
  children: ReactNode;
}) {
  return (
    <p className={`feedback-banner feedback-banner-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}
