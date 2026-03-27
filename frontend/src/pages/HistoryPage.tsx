import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getActivityStatusLabel } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { HistoryItem } from '../types/api';

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const summary = useMemo(() => {
    const approved = items.filter((item) => item.status === 'approved').length;
    const adjusted = items.filter((item) => item.status === 'adjusted').length;
    const rejected = items.filter((item) => item.status === 'rejected').length;
    const totalGeneralXp = items.reduce((total, item) => total + item.finalGeneralXp, 0);
    const totalStatXp = items.reduce(
      (total, item) =>
        total +
        item.finalPhysicalXp +
        item.finalEnduranceXp +
        item.finalIntelligenceXp +
        item.finalDisciplineXp,
      0
    );

    return {
      approved,
      adjusted,
      rejected,
      totalGeneralXp,
      totalStatXp,
      latest: items[0] ?? null,
    };
  }, [items]);

  const recentItems = useMemo(() => items.slice(0, 3), [items]);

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
        description="Cierres del MVP ya resueltos: estado final, XP aplicado, stats resultantes y comentario del validador."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando historial..." /> : null}

      {!loading && !error ? (
        <section className="page-summary-grid">
          <MetricCard variant="card" label="Registros" value={items.length} description="Actividades ya cerradas" />
          <MetricCard variant="card" label="XP aplicado" value={summary.totalGeneralXp} description="XP general consolidado en historial" />
          <MetricCard variant="card" label="XP de stats" value={summary.totalStatXp} description="Suma visible de F, E, I y D" />
          <MetricCard
            variant="card"
            label="Aprobadas / Ajustadas"
            value={`${summary.approved} / ${summary.adjusted}`}
            description={`${summary.rejected} rechazadas`}
          />
        </section>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="Todavia no hay actividad validada."
          description="Cuando registres y cierres actividades, apareceran aqui con su estado final."
        />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <section className="history-hero-grid">
            <article className="panel history-hero-card">
              <div className="history-hero-copy">
                <span className="eyebrow">Ultimo cierre</span>
                <h2>{summary.latest?.title}</h2>
                <p className="muted">
                  {summary.latest?.activityDate} | {summary.latest?.category}/{summary.latest?.type}
                </p>
              </div>
              <div className="record-card-badges">
                {summary.latest ? <StatusBadge tone={summary.latest.status}>{getActivityStatusLabel(summary.latest.status)}</StatusBadge> : null}
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="XP final"
                  value={`${summary.latest?.finalGeneralXp ?? 0} XP`}
                  description="Resultado general aplicado"
                />
                <MetricCard
                  variant="card"
                  label="Comentario"
                  value={summary.latest?.validatorComment ?? 'Sin comentario'}
                  description="Ultimo mensaje del validador"
                />
              </div>
            </article>

            <section className="panel history-recent-shell">
              <div className="dashboard-section-header">
                <div>
                  <span className="eyebrow">Cierres recientes</span>
                  <h2>Lectura rapida</h2>
                  <p className="muted">Tres entradas para revisar de un vistazo antes de bajar al detalle.</p>
                </div>
              </div>
              <div className="history-recent-list">
                {recentItems.map((item) => (
                  <article className="history-recent-card" key={item.activityId}>
                    <div>
                      <strong>{item.title}</strong>
                      <p className="muted">{item.activityDate}</p>
                    </div>
                    <div className="history-recent-meta">
                      <StatusBadge tone={item.status}>{getActivityStatusLabel(item.status)}</StatusBadge>
                      <span className="muted">{item.finalGeneralXp} XP</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </section>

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
                      <StatusBadge tone={item.status}>{getActivityStatusLabel(item.status)}</StatusBadge>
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
        </>
      ) : null}
    </>
  );
}
