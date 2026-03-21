import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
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
      {feedback ? <p className="status-banner status-banner-success">{feedback}</p> : null}
      {error ? <p className="status-banner status-banner-error">{error}</p> : null}
      <div className="grid">
        {loading ? <p className="panel muted">Cargando cola de validaciones...</p> : null}
        {!loading && items.length === 0 ? (
          <section className="panel empty-state">
            <strong>No hay actividades pendientes.</strong>
            <p className="muted">Cuando otro usuario registre una actividad que puedas validar, aparecera aqui.</p>
          </section>
        ) : null}
        {items.map((activity) => {
          const adjustment = initialAdjust(activity);

          return (
            <article className="panel" key={activity.id}>
              <div className="inline-actions">
                <span className="badge pending">pending</span>
                <span className={`badge ${activity.isFreeActivity ? 'adjusted' : 'approved'}`}>
                  {activity.isFreeActivity ? 'libre' : 'estructurada'}
                </span>
              </div>
              <h2>{activity.title}</h2>
              <p className="muted">
                {activity.authorDisplayName} | {activity.category}/{activity.type} | {activity.amountValue} {activity.amountUnit}
              </p>
              <p>{activity.description || 'Sin comentario adicional.'}</p>
              <div className="detail-list">
                <div className="detail-card">
                  <span className="eyebrow">Resolucion sugerida</span>
                  <strong>{activity.isFreeActivity ? 'Aprobar con ajuste' : 'Aprobar propuesta'}</strong>
                  <p className="muted">{formatAdjustment(activity)}</p>
                </div>
                <div className="detail-card">
                  <span className="eyebrow">Comentario del validador</span>
                  <strong>{adjustment.comment}</strong>
                  <p className="muted">
                    {activity.isFreeActivity ? 'Actividad libre con XP final manual.' : 'Actividad estructurada con propuesta automatica.'}
                  </p>
                </div>
              </div>
              <div className="inline-actions">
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
