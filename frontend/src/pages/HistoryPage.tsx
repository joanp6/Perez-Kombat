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
        description="Cierres ya resueltos del MVP: que se aplico, con que estado y con que comentario final."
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
          <section className="panel page-focus-hero">
            <div className="page-focus-main">
              <span className="eyebrow">Ultimo cierre</span>
              <h2>{filteredSummary.latest?.title}</h2>
              <p className="muted">
                {filteredSummary.latest?.activityDate} | {filteredSummary.latest?.category}/{filteredSummary.latest?.type}
              </p>
              <div className="inline-actions">
                {filteredSummary.latest ? (
                  <StatusBadge tone={filteredSummary.latest.status}>
                    {getActivityStatusLabel(filteredSummary.latest.status)}
                  </StatusBadge>
                ) : null}
                <StatusBadge tone="completed">{filteredSummary.totalStatXp} XP de stats</StatusBadge>
              </div>
              <div className="page-focus-note">
                <span className="eyebrow">Comentario final</span>
                <strong>{filteredSummary.latest?.validatorComment ?? 'Sin comentario del validador.'}</strong>
                <p className="muted">Este es el ultimo mensaje que ha quedado consolidado en el historial visible.</p>
              </div>
            </div>
            <div className="page-focus-side">
              <MetricCard variant="card" label="Registros" value={filteredSummary.total} description="Entradas visibles con los filtros actuales" />
              <MetricCard variant="card" label="XP aplicado" value={filteredSummary.totalGeneralXp} description="XP general acumulado en esta vista" />
              <MetricCard variant="card" label="Estado visible" value={`${filteredSummary.approved} / ${filteredSummary.adjusted}`} description={`${filteredSummary.rejected} rechazadas`} />
            </div>
            <div className="page-focus-footer">
              <Link className="primary-button" to="/activities/new">
                Registrar otra actividad
              </Link>
              <Link className="ghost-button" to="/ranking">
                Ver ranking
              </Link>
              <Link className="ghost-button" to="/character">
                Ver personaje
              </Link>
            </div>
          </section>

          <section className="panel table-shell">
            <div className="table-shell-header">
              <div>
                <span className="eyebrow">Timeline</span>
                <h2>Secuencia reciente</h2>
                <p className="muted">Los ultimos hitos aplicados al personaje, leidos como una secuencia clara.</p>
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
                <h2>Archivo completo</h2>
                <p className="muted">Consulta estado final, XP aplicado y comentario del validador sin salir de la vista.</p>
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
