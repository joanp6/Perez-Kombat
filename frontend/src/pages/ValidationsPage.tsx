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

export function ValidationsPage() {
  const [items, setItems] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    try {
      const data = await api.pendingValidation();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la cola.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <>
      <SectionHeader
        title="Validaciones"
        description="El autor big puede ser validado por small o middle; se guarda quien valida al final."
      />
      {feedback ? <p>{feedback}</p> : null}
      {error ? <p className="muted">{error}</p> : null}
      <div className="grid">
        {items.length === 0 ? <p className="panel muted">No hay actividades pendientes para este usuario.</p> : null}
        {items.map((activity) => {
          const adjustment = initialAdjust(activity);
          return (
            <article className="panel" key={activity.id}>
              <div className="inline-actions">
                <span className="badge pending">pending</span>
                {activity.isFreeActivity ? <span className="badge">libre</span> : null}
              </div>
              <h2>{activity.title}</h2>
              <p>
                {activity.authorDisplayName} · {activity.category}/{activity.type} · {activity.amountValue} {activity.amountUnit}
              </p>
              <p>{activity.description || 'Sin comentario adicional.'}</p>
              <pre className="inline-code">{JSON.stringify(adjustment, null, 2)}</pre>
              <div className="inline-actions">
                {!activity.isFreeActivity ? (
                  <button
                    className="primary-button"
                    onClick={async () => {
                      try {
                        await api.approveActivity(activity.id);
                        setFeedback(`Actividad #${activity.id} aprobada.`);
                        await load();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'No se pudo aprobar.');
                      }
                    }}
                  >
                    Aprobar propuesta
                  </button>
                ) : null}
                {activity.isFreeActivity ? (
                  <button
                    className="secondary-button"
                    onClick={async () => {
                      try {
                        await api.adjustActivity(activity.id, adjustment);
                        setFeedback(`Actividad #${activity.id} aprobada con ajuste.`);
                        await load();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'No se pudo ajustar.');
                      }
                    }}
                  >
                    Aprobar con ajuste
                  </button>
                ) : null}
                <button
                  className="ghost-button"
                  onClick={async () => {
                    try {
                      await api.rejectActivity(activity.id, 'No hay suficiente evidencia para aprobarla.');
                      setFeedback(`Actividad #${activity.id} rechazada.`);
                      await load();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'No se pudo rechazar.');
                    }
                  }}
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
