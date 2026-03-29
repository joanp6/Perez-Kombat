import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getActivityStatusLabel, getCounterpartName } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { ActivityStatus, HistoryItem } from '../types/api';
import { getStoredUser } from '../utils/auth';

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | ActivityStatus>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const user = getStoredUser();
  const counterpartName = getCounterpartName(user?.roleKey);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }

      if (typeFilter !== 'all' && `${item.category}/${item.type}` !== typeFilter) {
        return false;
      }

      return true;
    });
  }, [items, statusFilter, typeFilter]);

  const typeOptions = useMemo(
    () => [...new Set(items.map((item) => `${item.category}/${item.type}`))].sort((left, right) => left.localeCompare(right)),
    [items]
  );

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

  const filteredSummary = useMemo(() => {
    return {
      total: filteredItems.length,
      approved: filteredItems.filter((item) => item.status === 'approved').length,
      adjusted: filteredItems.filter((item) => item.status === 'adjusted').length,
      rejected: filteredItems.filter((item) => item.status === 'rejected').length,
      totalGeneralXp: filteredItems.reduce((total, item) => total + item.finalGeneralXp, 0),
      totalStatXp: filteredItems.reduce(
        (total, item) =>
          total +
          item.finalPhysicalXp +
          item.finalEnduranceXp +
          item.finalIntelligenceXp +
          item.finalDisciplineXp,
        0
      ),
      latest: filteredItems[0] ?? null,
    };
  }, [filteredItems]);

  const recentItems = useMemo(() => filteredItems.slice(0, 3), [filteredItems]);
  const timelineItems = useMemo(() => filteredItems.slice(0, 5), [filteredItems]);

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
        actions={
          <>
            <Link className="primary-button" to="/activities/new">
              Registrar hazana
            </Link>
            <Link className="ghost-button" to="/ranking">
              Ver ranking
            </Link>
          </>
        }
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando historial..." /> : null}

      {!loading && !error ? (
        <section className="page-summary-grid">
          <MetricCard variant="card" label="Registros" value={filteredSummary.total} description="Actividades visibles en esta vista" />
          <MetricCard
            variant="card"
            label="XP aplicado"
            value={filteredSummary.totalGeneralXp}
            description="XP general visible con los filtros actuales"
          />
          <MetricCard
            variant="card"
            label="XP de stats"
            value={filteredSummary.totalStatXp}
            description="Suma visible de F, E, I y D en esta vista"
          />
          <MetricCard
            variant="card"
            label="Aprobadas / Ajustadas"
            value={`${filteredSummary.approved} / ${filteredSummary.adjusted}`}
            description={`${filteredSummary.rejected} rechazadas`}
          />
        </section>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <section className="panel history-toolbar">
          <div>
            <span className="eyebrow">Filtros de lectura</span>
            <strong>Ajusta la vista sin cambiar datos reales</strong>
            <p className="muted">Filtra por estado o por tipo para localizar mas rapido cada cierre.</p>
          </div>
          <div className="validation-filter-row">
            <button className={`filter-chip${statusFilter === 'all' ? ' active' : ''}`} type="button" onClick={() => setStatusFilter('all')}>
              Todo
            </button>
            <button className={`filter-chip${statusFilter === 'approved' ? ' active' : ''}`} type="button" onClick={() => setStatusFilter('approved')}>
              Aprobadas
            </button>
            <button className={`filter-chip${statusFilter === 'adjusted' ? ' active' : ''}`} type="button" onClick={() => setStatusFilter('adjusted')}>
              Ajustadas
            </button>
            <button className={`filter-chip${statusFilter === 'rejected' ? ' active' : ''}`} type="button" onClick={() => setStatusFilter('rejected')}>
              Rechazadas
            </button>
          </div>
          <label className="history-filter-select">
            Tipo
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="all">Todos los tipos</option>
              {typeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </section>
      ) : null}

      {!loading && !error && filteredItems.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? 'Todavia no hay actividad validada.' : 'No hay resultados con estos filtros.'}
          description={
            items.length === 0
              ? `Cuando registres y ${counterpartName} cierre tus actividades, apareceran aqui con su estado final.`
              : 'Prueba a limpiar filtros o cambia el tipo para volver a ver mas registros.'
          }
        >
          {items.length === 0 ? (
            <>
              <Link className="primary-button" to="/activities/new">
                Registrar hazana
              </Link>
              <Link className="ghost-button" to="/validations">
                Revisar validaciones
              </Link>
            </>
          ) : null}
        </EmptyState>
      ) : null}

      {!loading && !error && filteredItems.length > 0 ? (
        <>
          <section className="history-hero-grid">
            <article className="panel history-hero-card">
              <div className="history-hero-copy">
                <span className="eyebrow">Ultimo cierre</span>
                <h2>{filteredSummary.latest?.title}</h2>
                <p className="muted">
                  {filteredSummary.latest?.activityDate} | {filteredSummary.latest?.category}/{filteredSummary.latest?.type}
                </p>
              </div>
              <div className="record-card-badges">
                {filteredSummary.latest ? (
                  <StatusBadge tone={filteredSummary.latest.status}>
                    {getActivityStatusLabel(filteredSummary.latest.status)}
                  </StatusBadge>
                ) : null}
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="XP final"
                  value={`${filteredSummary.latest?.finalGeneralXp ?? 0} XP`}
                  description="Resultado general aplicado"
                />
                <MetricCard
                  variant="card"
                  label="Comentario"
                  value={filteredSummary.latest?.validatorComment ?? 'Sin comentario'}
                  description="Ultimo mensaje del validador"
                />
              </div>
              <div className="history-context-actions">
                <Link className="primary-button" to="/activities/new">
                  Registrar otra actividad
                </Link>
                <Link className="ghost-button" to="/ranking">
                  Ver ranking
                </Link>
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
              <div className="history-context-actions">
                <Link className="ghost-button" to="/character">
                  Ver personaje
                </Link>
                <Link className="ghost-button" to="/validations">
                  Abrir validaciones
                </Link>
              </div>
            </section>
          </section>

          <section className="panel table-shell">
            <div className="table-shell-header">
              <div>
                <span className="eyebrow">Timeline</span>
                <h2>Secuencia de cierres</h2>
                <p className="muted">Lectura rapida de los ultimos hitos aplicados al personaje.</p>
              </div>
              <StatusBadge tone="adjusted">{timelineItems.length} hitos</StatusBadge>
            </div>
            <div className="history-timeline">
              {timelineItems.map((item) => (
                <article className="history-timeline-item" key={`timeline-${item.activityId}`}>
                  <div className="history-timeline-dot" aria-hidden="true" />
                  <div className="history-timeline-body">
                    <div className="history-timeline-header">
                      <strong>{item.title}</strong>
                      <StatusBadge tone={item.status}>{getActivityStatusLabel(item.status)}</StatusBadge>
                    </div>
                    <p className="muted">
                      {item.activityDate} | {item.category}/{item.type}
                    </p>
                    <div className="history-timeline-metrics">
                      <span>{item.finalGeneralXp} XP</span>
                      <span>
                        F {item.finalPhysicalXp} | E {item.finalEnduranceXp} | I {item.finalIntelligenceXp} | D {item.finalDisciplineXp}
                      </span>
                    </div>
                    <p className="muted">{item.validatorComment ?? 'Sin comentario del validador.'}</p>
                  </div>
                </article>
              ))}
            </div>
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
                {filteredItems.map((item) => (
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
