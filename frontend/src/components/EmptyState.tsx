import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  children
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="panel empty-state">
      <strong>{title}</strong>
      {description ? <p className="muted">{description}</p> : null}
      {children ? <div className="empty-state-actions">{children}</div> : null}
    </section>
  );
}
