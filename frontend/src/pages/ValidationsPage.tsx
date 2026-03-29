import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getActivityStatusLabel, getCounterpartName, getIntensityLabel } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { Activity, AdjustActivityPayload, Intensity, RoleKey } from '../types/api';
import { getStoredUser } from '../utils/auth';

function initialAdjust(activity: Activity): AdjustActivityPayload {
  return {
    finalGeneralXp: activity.proposedGeneralXp || 10,
    finalPhysicalXp: activity.proposedPhysicalXp,
    finalEnduranceXp: activity.proposedEnduranceXp,
    finalIntelligenceXp: activity.proposedIntelligenceXp,
    finalDisciplineXp: activity.proposedDisciplineXp,
    comment: activity.isFreeActivity ? 'Actividad libre valorada manualmente.' : 'Ajuste manual del validador.'
  };
}

function formatAdjustment(adjustment: AdjustActivityPayload) {
  return `XP ${adjustment.finalGeneralXp} | F ${adjustment.finalPhysicalXp} | E ${adjustment.finalEnduranceXp} | I ${adjustment.finalIntelligenceXp} | D ${adjustment.finalDisciplineXp}`;
}

function getAdjustmentTotal(adjustment: AdjustActivityPayload) {
  return (
    adjustment.finalGeneralXp +
    adjustment.finalPhysicalXp +
    adjustment.finalEnduranceXp +
    adjustment.finalIntelligenceXp +
    adjustment.finalDisciplineXp
  );
}

function getApiErrorMessage(err: unknown, fallback: string) {
  if (!(err instanceof Error)) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(err.message) as { message?: string };
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Non-JSON errors keep their original message.
  }

  return err.message || fallback;
}

function getViewerLoop(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return 'Como Josep, aqui veras sobre todo lo que registre Joan. Si aparece Kevin, tambien entrara en esta cola.';
    case 'middle':
      return 'Como Joan, aqui veras sobre todo lo que registre Josep. Si aparece Kevin, tambien entrara en esta cola.';
    default:
      return 'La cola muestra solo actividades que este usuario puede cerrar segun las reglas del MVP.';
  }
}

export function ValidationsPage() {
  const [items, setItems] = useState<Activity[]>([]);
  const [adjustments, setAdjustments] = useState<Record<number, AdjustActivityPayload>>({});
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyActivityId, setBusyActivityId] = useState<number | null>(null);
  const [routeFilter, setRouteFilter] = useState<'all' | 'approve' | 'adjust'>('all');
  const [intensityFilter, setIntensityFilter] = useState<'all' | Intensity>('all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const viewer = getStoredUser();
  const viewerLoop = getViewerLoop(viewer?.roleKey);
  const counterpartName = getCounterpartName(viewer?.roleKey);

  const baseSummary = useMemo(() => {
    const freeItems = items.filter((activity) => activity.isFreeActivity).length;
    return {
      total: items.length,
      freeItems,
      structuredItems: items.length - freeItems,
      highIntensity: items.filter((activity) => activity.intensity === 'high').length,
      mediumIntensity: items.filter((activity) => activity.intensity === 'medium').length,
      lowIntensity: items.filter((activity) => activity.intensity === 'low').length,
    };
  }, [items]);

  const authorOptions = useMemo(
    () => [...new Set(items.map((activity) => activity.authorDisplayName))].sort((left, right) => left.localeCompare(right)),
    [items]
  );

  const filteredItems = useMemo(() => {
    return items.filter((activity) => {
      if (routeFilter === 'approve' && activity.isFreeActivity) {
        return false;
      }

      if (routeFilter === 'adjust' && !activity.isFreeActivity) {
        return false;
      }

      if (intensityFilter !== 'all' && activity.intensity !== intensityFilter) {
        return false;
      }

      if (authorFilter !== 'all' && activity.authorDisplayName !== authorFilter) {
        return false;
      }

      return true;
    });
  }, [authorFilter, intensityFilter, items, routeFilter]);

  const summary = useMemo(() => {
    const freeItems = filteredItems.filter((activity) => activity.isFreeActivity).length;
    return {
      total: filteredItems.length,
      freeItems,
      structuredItems: filteredItems.length - freeItems,
      authors: new Set(filteredItems.map((activity) => activity.authorDisplayName)).size,
      highIntensity: filteredItems.filter((activity) => activity.intensity === 'high').length,
      manualImpact: filteredItems.reduce(
        (total, activity) => total + getAdjustmentTotal(adjustments[activity.id] ?? initialAdjust(activity)),
        0
      ),
    };
  }, [adjustments, filteredItems]);
  const dominantRoute = summary.freeItems > summary.structuredItems ? 'adjust' : 'approve';
  const nextFocus = filteredItems[0] ?? null;
  const queueSignal = useMemo(() => {
    if (!filteredItems.length) {
      return null;
    }

    const first = filteredItems[0];
    const freeItems = filteredItems.filter((activity) => activity.isFreeActivity).length;

    if (freeItems > 0) {
      return {
        title: 'Trabajo manual abierto',
        description: `${freeItems} actividades libres requieren repartir XP final y comentario antes de cerrar la cola.`,
        badge: 'prioriza ajuste',
        tone: 'adjusted' as const,
      };
    }

    if (summary.highIntensity > 0) {
      return {
        title: 'Hay intensidad alta en cola',
        description: `${summary.highIntensity} actividades vienen marcadas como alta intensidad. Conviene revisarlas con criterio antes de aprobar.`,
        badge: 'mirar de cerca',
        tone: 'pending' as const,
      };
    }

    return {
      title: 'Cola clara para aprobar',
      description: `La siguiente actividad visible es "${first.title}" y no pide ajuste manual.`,
      badge: 'flujo rapido',
      tone: 'completed' as const,
    };
  }, [filteredItems, summary.highIntensity]);

  const groups = useMemo(() => {
    const grouped = new Map<string, Activity[]>();

    filteredItems.forEach((activity) => {
      const current = grouped.get(activity.authorDisplayName) ?? [];
      current.push(activity);
      grouped.set(activity.authorDisplayName, current);
    });

    return [...grouped.entries()].map(([authorDisplayName, authorItems]) => {
      const freeItems = authorItems.filter((activity) => activity.isFreeActivity).length;
      const totalImpact = authorItems.reduce(
        (total, activity) => total + getAdjustmentTotal(adjustments[activity.id] ?? initialAdjust(activity)),
        0
      );

      return {
        authorDisplayName,
        items: authorItems,
        freeItems,
        structuredItems: authorItems.length - freeItems,
        totalImpact
      };
    });
  }, [adjustments, filteredItems]);

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const data = await api.pendingValidation();
      setItems(data);
      setAdjustments((current) =>
        Object.fromEntries(
          data
            .filter((activity) => activity.isFreeActivity)
            .map((activity) => [activity.id, current[activity.id] ?? initialAdjust(activity)])
        )
      );
    } catch (err) {
      setItems([]);
      setError(getApiErrorMessage(err, 'No se pudo cargar la cola de validaciones.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function getAdjustment(activity: Activity) {
    return adjustments[activity.id] ?? initialAdjust(activity);
  }

  function updateAdjustment(activity: Activity, patch: Partial<AdjustActivityPayload>) {
    setAdjustments((current) => ({
      ...current,
      [activity.id]: {
        ...(current[activity.id] ?? initialAdjust(activity)),
        ...patch
      }
    }));
  }

  async function runValidationAction(activityId: number, action: () => Promise<unknown>, successMessage: string, errorMessage: string) {
    setError(null);
    setFeedback(null);
    setBusyActivityId(activityId);

    try {
      await action();
      setFeedback(successMessage);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, errorMessage));
    } finally {
      setBusyActivityId(null);
    }
  }

  return (
    <>
      <SectionHeader
        title="Validaciones"
        description="Mesa de trabajo del MVP: una cola clara, filtros compactos y decisiones rapidas."
        actions={
          <>
            <Link className="primary-button" to="/history">
              Ver historial
            </Link>
            <Link className="ghost-button" to="/character">
              Ver personaje
            </Link>
          </>
        }
      />
      {feedback ? <FeedbackBanner tone="success">{feedback}</FeedbackBanner> : null}
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!loading ? (
        <section className="panel page-focus-hero validation-page-hero">
          <div className="page-focus-main">
            <span className="eyebrow">Cola actual</span>
            <h2>{summary.total ? `${summary.total} pendientes visibles` : 'Cola despejada'}</h2>
            <p className="muted">
              {summary.total
                ? `La cola ya esta lista para trabajar. ${summary.freeItems ? `${summary.freeItems} actividades piden ajuste manual.` : 'Todo lo visible entra por approve directo.'}`
                : 'Cuando aparezcan actividades que puedas cerrar, esta zona te dira por donde empezar.'}
            </p>
            <div className="inline-actions">
              <StatusBadge tone="pending">{summary.total} pendientes</StatusBadge>
              <StatusBadge tone={summary.freeItems ? 'adjusted' : 'completed'}>
                {summary.freeItems ? `${summary.freeItems} libres` : 'sin ajustes manuales'}
              </StatusBadge>
              <StatusBadge tone="approved">{summary.structuredItems} estructuradas</StatusBadge>
            </div>
            <div className="page-focus-note validation-hero-note">
              <span className="eyebrow">{nextFocus ? 'Siguiente cierre recomendado' : 'Como leer la cola'}</span>
              <strong>
                {nextFocus
                  ? `${nextFocus.title} entra por ${nextFocus.isFreeActivity ? 'adjust' : 'approve'} y marca la siguiente accion util.`
                  : 'La cola se ordena para que empieces por el cierre mas inmediato.'}
              </strong>
              <p className="muted">
                {nextFocus
                  ? queueSignal?.description ?? viewerLoop
                  : viewerLoop}
              </p>
            </div>
          </div>
          <div className="page-focus-side validation-hero-side">
            <MetricCard
              variant="card"
              label="Ruta dominante"
              value={dominantRoute}
              description={`${summary.freeItems} libres | ${summary.structuredItems} estructuradas`}
            />
            <MetricCard
              variant="card"
              label="Carga visible"
              value={`${summary.manualImpact} XP`}
              description={`${summary.authors || 0} autores con ${summary.total} cierres`}
            />
          </div>
          {items.length > 0 ? (
            <div className="page-focus-footer page-focus-footer-stack compact-filter-grid">
              <label className="compact-filter-field">
                Ruta
                <select value={routeFilter} onChange={(event) => setRouteFilter(event.target.value as typeof routeFilter)}>
                  <option value="all">Todo ({baseSummary.total})</option>
                  <option value="approve">Approve ({baseSummary.structuredItems})</option>
                  <option value="adjust">Adjust ({baseSummary.freeItems})</option>
                </select>
              </label>
              <label className="compact-filter-field">
                Intensidad
                <select value={intensityFilter} onChange={(event) => setIntensityFilter(event.target.value as typeof intensityFilter)}>
                  <option value="all">Todas</option>
                  <option value="high">Alta ({baseSummary.highIntensity})</option>
                  <option value="medium">Media ({baseSummary.mediumIntensity})</option>
                  <option value="low">Baja ({baseSummary.lowIntensity})</option>
                </select>
              </label>
              <label className="compact-filter-field">
                Autor
                <select value={authorFilter} onChange={(event) => setAuthorFilter(event.target.value)}>
                  <option value="all">Todos ({authorOptions.length || 0})</option>
                  {authorOptions.map((author) => (
                    <option key={author} value={author}>
                      {author}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
        </section>
      ) : null}

      {loading ? <LoadingState label="Cargando cola de validaciones..." /> : null}

      {!loading && filteredItems.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? 'No hay actividades pendientes.' : 'No hay resultados con estos filtros.'}
          description={
            items.length === 0
              ? `Cuando ${counterpartName} registre una actividad que puedas validar, aparecera aqui.`
              : 'Prueba a limpiar los filtros para volver a ver toda la cola.'
          }
        >
          {items.length === 0 ? (
            <>
              <Link className="primary-button" to="/activities/new">
                Registrar hazana
              </Link>
              <Link className="ghost-button" to="/history">
                Revisar cierres
              </Link>
            </>
          ) : null}
        </EmptyState>
      ) : null}

      {!loading && filteredItems.length > 0 ? (
        <div className="validation-groups">
          {groups.map((group) => (
            <section className="panel validation-group" key={group.authorDisplayName}>
              <div className="validation-group-header">
                <div>
                  <span className="eyebrow">Turno de revisar</span>
                  <h2>{group.authorDisplayName}</h2>
                  <p className="muted">
                    {group.items.length} actividades en bloque. {group.freeItems ? `${group.freeItems} piden adjust manual.` : 'Todas se pueden resolver por approve.'}
                  </p>
                </div>
                <div className="record-card-badges">
                  <StatusBadge tone="pending">{group.items.length} pendientes</StatusBadge>
                  <StatusBadge tone={group.freeItems ? 'adjusted' : 'completed'}>
                    {group.freeItems ? `${group.freeItems} con ajuste` : 'todo con aprobacion'}
                  </StatusBadge>
                  <StatusBadge tone="approved">{group.totalImpact} XP visibles</StatusBadge>
                </div>
              </div>

              <div className="validation-group-list">
                {group.items.map((activity) => {
                  const adjustment = getAdjustment(activity);
                  const isBusy = busyActivityId === activity.id;
                  const totalImpact = getAdjustmentTotal(adjustment);

                  return (
                    <article className="panel record-card validation-record-card" key={activity.id}>
                      <div className="record-card-header">
                        <div>
                          <span className="eyebrow">Actividad pendiente</span>
                          <h2>{activity.title}</h2>
                          <p className="muted">
                            {activity.activityDate} | {activity.amountValue} {activity.amountUnit}
                          </p>
                        </div>
                        <div className="record-card-badges">
                          <StatusBadge tone="pending">pendiente</StatusBadge>
                          <StatusBadge tone={activity.isFreeActivity ? 'adjusted' : 'approved'}>
                            {activity.isFreeActivity ? 'libre' : 'estructurada'}
                          </StatusBadge>
                        </div>
                      </div>

                      <div className="record-card-meta">
                        <span>{activity.category}/{activity.type}</span>
                        <span>Intensidad {getIntensityLabel(activity.intensity)}</span>
                        <span>{activity.isFreeActivity ? 'Ajuste manual' : 'Aprobacion directa'}</span>
                      </div>

                      <div className="validation-guidance">
                        <strong className="validation-guidance-title">
                          {activity.isFreeActivity
                            ? 'Actividad libre: reparte XP, deja comentario y luego cierra.'
                            : 'Actividad estructurada: contrasta el contexto y aprueba si encaja.'}
                        </strong>
                        <span className="muted">
                          {activity.description || 'Sin comentario adicional del autor.'}
                        </span>
                      </div>

                      <div className="validation-snapshot-row validation-snapshot-row-lean">
                        <div className="validation-snapshot-card">
                          <span className="eyebrow">Ruta de cierre</span>
                          <strong>{activity.isFreeActivity ? 'Adjust manual' : 'Approve directo'}</strong>
                          <p className="muted">
                            {activity.isFreeActivity
                              ? 'La propuesta visible se usa solo como punto de partida editable.'
                              : 'La actividad ya viene con una propuesta automatica lista para contraste.'}
                          </p>
                        </div>
                        <div className="validation-snapshot-card">
                          <span className="eyebrow">Impacto actual</span>
                          <strong>{totalImpact} XP</strong>
                          <p className="muted">{formatAdjustment(adjustment)}</p>
                        </div>
                      </div>

                      {activity.isFreeActivity ? (
                        <section className="validation-adjust-panel">
                          <div className="validation-adjust-header">
                            <div className="form-section-heading">
                              <span className="eyebrow">Herramienta de ajuste</span>
                              <strong>Reparte el XP final y deja trazabilidad clara</strong>
                            </div>
                            <StatusBadge tone="adjusted">{totalImpact} XP</StatusBadge>
                          </div>
                          <div className="validation-adjust-grid">
                            <label>
                              XP general
                              <input
                                type="number"
                                min="0"
                                value={adjustment.finalGeneralXp}
                                onChange={(event) =>
                                  updateAdjustment(activity, {
                                    finalGeneralXp: Number(event.target.value)
                                  })
                                }
                              />
                            </label>
                            <label>
                              Fisico
                              <input
                                type="number"
                                min="0"
                                value={adjustment.finalPhysicalXp}
                                onChange={(event) =>
                                  updateAdjustment(activity, {
                                    finalPhysicalXp: Number(event.target.value)
                                  })
                                }
                              />
                            </label>
                            <label>
                              Resistencia
                              <input
                                type="number"
                                min="0"
                                value={adjustment.finalEnduranceXp}
                                onChange={(event) =>
                                  updateAdjustment(activity, {
                                    finalEnduranceXp: Number(event.target.value)
                                  })
                                }
                              />
                            </label>
                            <label>
                              Inteligencia
                              <input
                                type="number"
                                min="0"
                                value={adjustment.finalIntelligenceXp}
                                onChange={(event) =>
                                  updateAdjustment(activity, {
                                    finalIntelligenceXp: Number(event.target.value)
                                  })
                                }
                              />
                            </label>
                            <label>
                              Disciplina
                              <input
                                type="number"
                                min="0"
                                value={adjustment.finalDisciplineXp}
                                onChange={(event) =>
                                  updateAdjustment(activity, {
                                    finalDisciplineXp: Number(event.target.value)
                                  })
                                }
                              />
                            </label>
                          </div>
                          <label>
                            Comentario del ajuste
                            <textarea
                              className="validation-adjust-comment"
                              value={adjustment.comment ?? ''}
                              onChange={(event) =>
                                updateAdjustment(activity, {
                                  comment: event.target.value
                                })
                              }
                            />
                            <span className="field-hint">
                              Explica el criterio del reparto en una frase corta y util para el historial.
                            </span>
                          </label>
                        </section>
                      ) : null}

                      <div className="record-card-footer">
                        {!activity.isFreeActivity ? (
                          <button
                            className="primary-button"
                            disabled={isBusy}
                            onClick={() =>
                              void runValidationAction(
                                activity.id,
                                () => api.approveActivity(activity.id),
                                `Actividad #${activity.id} aprobada.`,
                                'No se pudo aprobar la actividad.'
                              )
                            }
                          >
                            {isBusy ? 'Procesando...' : 'Aprobar propuesta'}
                          </button>
                        ) : null}
                        {activity.isFreeActivity ? (
                          <button
                            className="secondary-button"
                            disabled={isBusy}
                            onClick={() =>
                              void runValidationAction(
                                activity.id,
                                () => api.adjustActivity(activity.id, adjustment),
                                `Actividad #${activity.id} aprobada con ajuste.`,
                                'No se pudo ajustar la actividad.'
                              )
                            }
                          >
                            {isBusy ? 'Procesando...' : 'Aprobar con ajuste'}
                          </button>
                        ) : null}
                        <button
                          className="ghost-button"
                          disabled={isBusy}
                          onClick={() =>
                            void runValidationAction(
                              activity.id,
                              () => api.rejectActivity(activity.id, 'No hay suficiente evidencia para aprobarla.'),
                              `Actividad #${activity.id} rechazada.`,
                              'No se pudo rechazar la actividad.'
                            )
                          }
                        >
                          {isBusy ? 'Procesando...' : 'Rechazar'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </>
  );
}
