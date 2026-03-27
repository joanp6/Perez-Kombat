import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { Activity } from '../types/api';

function initialAdjust(activity: Activity) {
  return {
    finalGeneralXp: activity.proposedGeneralXp || 10,
    finalPhysicalXp: activity.proposedPhysicalXp,
    finalEnduranceXp: activity.proposedEnduranceXp,
    finalIntelligenceXp: activity.proposedIntelligenceXp,
    finalDisciplineXp: activity.proposedDisciplineXp,
    comment: activity.isFreeActivity ? 'Actividad libre valorada manualmente.' : 'Ajuste manual del validador.'
  };
}

function formatAdjustment(activity: Activity) {
  const adjustment = initialAdjust(activity);
  return `XP ${adjustment.finalGeneralXp} | F ${adjustment.finalPhysicalXp} | E ${adjustment.finalEnduranceXp} | I ${adjustment.finalIntelligenceXp} | D ${adjustment.finalDisciplineXp}`;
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

export function ValidationsPage() {
  const [items, setItems] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const summary = useMemo(() => {
    const freeItems = items.filter((activity) => activity.isFreeActivity).length;
    return {
      total: items.length,
      freeItems,
      structuredItems: items.length - freeItems
    };
  }, [items]);

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const data = await api.pendingValidation();
      setItems(data);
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

  async function runValidationAction(action: () => Promise<unknown>, successMessage: string, errorMessage: string) {
    setError(null);
    setFeedback(null);

    try {
      await action();
      setFeedback(successMessage);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, errorMessage));
    }
  }

  return (
    <>
      <SectionHeader
        title="Validaciones"
        description="El autor big puede ser validado por small o middle; se guarda quien valida al final."
      />
      {feedback ? <FeedbackBanner tone="success">{feedback}</FeedbackBanner> : null}
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!loading ? (
        <section className="page-summary-grid">
          <MetricCard variant="card" label="Pendientes totales" value={summary.total} description="Cola visible para este usuario" />
          <MetricCard variant="card" label="Libres" value={summary.freeItems} description="Requieren ajuste manual" />
          <MetricCard variant="card" label="Estructuradas" value={summary.structuredItems} description="Pueden aprobarse con propuesta" />
        </section>
      ) : null}
      <div className="grid">
        {loading ? <LoadingState label="Cargando cola de validaciones..." /> : null}
        {!loading && items.length === 0 ? (
          <EmptyState
            title="No hay actividades pendientes."
            description="Cuando otro usuario registre una actividad que puedas validar, aparecera aqui."
          />
        ) : null}
        {items.map((activity) => {
          const adjustment = initialAdjust(activity);

          return (
            <article className="panel record-card" key={activity.id}>
              <div className="record-card-header">
                <div>
                  <span className="eyebrow">Actividad pendiente</span>
                  <h2>{activity.title}</h2>
                  <p className="muted">
                    {activity.authorDisplayName} | {activity.activityDate} | {activity.amountValue} {activity.amountUnit}
                  </p>
                </div>
                <div className="record-card-badges">
                  <StatusBadge tone="pending">pending</StatusBadge>
                  <StatusBadge tone={activity.isFreeActivity ? 'adjusted' : 'approved'}>
                    {activity.isFreeActivity ? 'libre' : 'estructurada'}
                  </StatusBadge>
                </div>
              </div>
              <div className="record-card-meta">
                <span>{activity.category}/{activity.type}</span>
                <span>Intensidad {activity.intensity}</span>
                <span>{activity.isFreeActivity ? 'Validacion con adjust' : 'Validacion con approve'}</span>
              </div>
              <div className="record-card-body">
                <p>{activity.description || 'Sin comentario adicional.'}</p>
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="Resolucion sugerida"
                  value={activity.isFreeActivity ? 'Aprobar con ajuste' : 'Aprobar propuesta'}
                  description={formatAdjustment(activity)}
                />
                <MetricCard
                  variant="card"
                  label="Comentario del validador"
                  value={adjustment.comment}
                  description={
                    activity.isFreeActivity ? 'Actividad libre con XP final manual.' : 'Actividad estructurada con propuesta automatica.'
                  }
                />
              </div>
              <div className="record-card-footer">
                {!activity.isFreeActivity ? (
                  <button
                    className="primary-button"
                    onClick={() =>
                      void runValidationAction(
                        () => api.approveActivity(activity.id),
                        `Actividad #${activity.id} aprobada.`,
                        'No se pudo aprobar la actividad.'
                      )
                    }
                  >
                    Aprobar propuesta
                  </button>
                ) : null}
                {activity.isFreeActivity ? (
                  <button
                    className="secondary-button"
                    onClick={() =>
                      void runValidationAction(
                        () => api.adjustActivity(activity.id, adjustment),
                        `Actividad #${activity.id} aprobada con ajuste.`,
                        'No se pudo ajustar la actividad.'
                      )
                    }
                  >
                    Aprobar con ajuste
                  </button>
                ) : null}
                <button
                  className="ghost-button"
                  onClick={() =>
                    void runValidationAction(
                      () => api.rejectActivity(activity.id, 'No hay suficiente evidencia para aprobarla.'),
                      `Actividad #${activity.id} rechazada.`,
                      'No se pudo rechazar la actividad.'
                    )
                  }
                >
                  Rechazar
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
