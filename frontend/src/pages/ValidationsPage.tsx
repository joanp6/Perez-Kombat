import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getActivityStatusLabel, getIntensityLabel } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { Activity, AdjustActivityPayload, RoleKey } from '../types/api';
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
  const viewer = getStoredUser();
  const viewerLoop = getViewerLoop(viewer?.roleKey);

  const summary = useMemo(() => {
    const freeItems = items.filter((activity) => activity.isFreeActivity).length;
    return {
      total: items.length,
      freeItems,
      structuredItems: items.length - freeItems,
      authors: new Set(items.map((activity) => activity.authorDisplayName)).size
    };
  }, [items]);

  const groups = useMemo(() => {
    const grouped = new Map<string, Activity[]>();

    items.forEach((activity) => {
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
  }, [adjustments, items]);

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
        description="Cola de cierre del MVP: aprobar estructuradas, ajustar libres y rechazar cuando no haya evidencia suficiente."
      />
      {feedback ? <FeedbackBanner tone="success">{feedback}</FeedbackBanner> : null}
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!loading && !error ? <FeedbackBanner tone="info">{viewerLoop}</FeedbackBanner> : null}
      {!loading ? (
        <section className="page-summary-grid">
          <MetricCard variant="card" label="Pendientes totales" value={summary.total} description="Cola visible para este usuario" />
          <MetricCard variant="card" label="Autores visibles" value={summary.authors} description="Titanes que requieren tu juicio" />
          <MetricCard variant="card" label="Libres" value={summary.freeItems} description="Requieren ajuste manual" />
          <MetricCard variant="card" label="Estructuradas" value={summary.structuredItems} description="Pueden aprobarse con propuesta" />
        </section>
      ) : null}

      {loading ? <LoadingState label="Cargando cola de validaciones..." /> : null}

      {!loading && items.length === 0 ? (
        <EmptyState
          title="No hay actividades pendientes."
          description="Cuando otro usuario registre una actividad que puedas validar, aparecera aqui."
        />
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="validation-groups">
          {groups.map((group) => (
            <section className="panel validation-group" key={group.authorDisplayName}>
              <div className="validation-group-header">
                <div>
                  <span className="eyebrow">Turno de revisar</span>
                  <h2>{group.authorDisplayName}</h2>
                  <p className="muted">
                    {group.structuredItems} estructuradas, {group.freeItems} libres, impacto visible de {group.totalImpact} XP si cierras todo.
                  </p>
                </div>
                <div className="record-card-badges">
                  <StatusBadge tone="pending">{group.items.length} pendientes</StatusBadge>
                  <StatusBadge tone={group.freeItems ? 'adjusted' : 'completed'}>
                    {group.freeItems ? `${group.freeItems} con ajuste` : 'todo con aprobacion'}
                  </StatusBadge>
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
                            {activity.activityDate} | {activity.amountValue} {activity.amountUnit} | {activity.authorDisplayName}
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
                        <span>{activity.isFreeActivity ? 'Ruta: ajuste manual' : 'Ruta: aprobacion directa'}</span>
                      </div>

                      <div className="validation-guidance">
                        <strong>
                          {activity.isFreeActivity
                            ? 'Actividad libre: revisa el reparto final antes de cerrarla.'
                            : 'Actividad estructurada: contrasta el contexto y aprueba o rechaza la propuesta.'}
                        </strong>
                        <span className="muted">
                          {activity.description || 'Sin comentario adicional del autor.'}
                        </span>
                      </div>

                      <div className="detail-list">
                        <MetricCard
                          variant="card"
                          label="Ruta de cierre"
                          value={activity.isFreeActivity ? 'Ajuste manual' : 'Aprobacion directa'}
                          description={
                            activity.isFreeActivity
                              ? 'La libre exige repartir XP final y comentario.'
                              : 'La estructurada conserva la propuesta automatica.'
                          }
                        />
                        <MetricCard
                          variant="card"
                          label="Impacto estimado"
                          value={`${totalImpact} XP`}
                          description={formatAdjustment(adjustment)}
                        />
                        <MetricCard
                          variant="card"
                          label="Comentario final"
                          value={adjustment.comment || 'Sin comentario'}
                          description="Este texto se guardara como comentario del validador."
                        />
                      </div>

                      {activity.isFreeActivity ? (
                        <section className="validation-adjust-panel">
                          <div className="form-section-heading">
                            <span className="eyebrow">Ajuste manual</span>
                            <strong>XP final editable para esta actividad libre</strong>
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
                              Explica por que has repartido el XP de esta forma para dejar trazabilidad clara.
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
