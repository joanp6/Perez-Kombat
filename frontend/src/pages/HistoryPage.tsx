import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { HistoryItem } from '../types/api';

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const summary = useMemo(() => ({
    approved: items.filter((item) => item.status === 'approved').length,
    adjusted: items.filter((item) => item.status === 'adjusted').length,
    rejected: items.filter((item) => item.status === 'rejected').length
  }), [items]);

  useEffect(() => {
    api.history()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el historial del usuario.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SectionHeader
        title="Historial"
        description="El endpoint devuelve actividad, fecha, estado, XP final, stats finales y comentario del validador."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando historial..." /> : null}
      {!loading && !error ? (
        <section className="page-summary-grid">
          <MetricCard variant="card" label="Registros" value={items.length} description="Actividades ya cerradas" />
          <MetricCard variant="card" label="Approved" value={summary.approved} description="Propuesta aceptada" />
          <MetricCard variant="card" label="Adjusted / Rejected" value={`${summary.adjusted} / ${summary.rejected}`} description="Ajustadas y rechazadas" />
        </section>
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="Todavia no hay actividad validada."
          description="Cuando registres y cierres actividades, apareceran aqui con su estado final."
        />
      ) : null}
      {!loading && !error && items.length > 0 ? (
        <section className="panel table-shell">
          <div className="table-shell-header">
            <div>
              <span className="eyebrow">Registro historico</span>
              <h2>Historial completo</h2>
              <p className="muted">Consulta el estado final, el XP aplicado y el comentario del validador.</p>
            </div>
            <StatusBadge tone="completed">{items.length} entradas</StatusBadge>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Actividad</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>XP final</th>
                <th>Stats finales</th>
                <th>Comentario</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.activityId}>
                  <td>
                    <strong>{item.title}</strong>
                    <div className="muted">
                      {item.category}/{item.type}
                    </div>
                  </td>
                  <td>{item.activityDate}</td>
                  <td>
                    <StatusBadge tone={item.status}>{item.status}</StatusBadge>
                  </td>
                  <td>
                    <MetricCard variant="stack" value={`${item.finalGeneralXp} XP`} description="resultado final" />
                  </td>
                  <td>
                    <MetricCard
                      variant="stack"
                      value={`F ${item.finalPhysicalXp} | E ${item.finalEnduranceXp}`}
                      description={`I ${item.finalIntelligenceXp} | D ${item.finalDisciplineXp}`}
                    />
                  </td>
                  <td>
                    <span className={item.validatorComment ? undefined : 'muted'}>
                      {item.validatorComment ?? 'Sin comentario del validador.'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </>
  );
}
