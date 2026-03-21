import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { api } from '../services/api';
import type { HistoryItem } from '../types/api';

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
      {error ? <p className="status-banner status-banner-error">{error}</p> : null}
      {loading ? <p className="panel muted">Cargando historial...</p> : null}
      {!loading && !error && items.length === 0 ? (
        <section className="panel empty-state">
          <strong>Todavia no hay actividad validada.</strong>
          <p className="muted">Cuando registres y cierres actividades, apareceran aqui con su estado final.</p>
        </section>
      ) : null}
      <section className="panel">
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
                  <span className={`badge ${item.status}`}>{item.status}</span>
                </td>
                <td>
                  <div className="metric-stack">
                    <strong>{item.finalGeneralXp} XP</strong>
                    <span className="muted">resultado final</span>
                  </div>
                </td>
                <td>
                  <div className="metric-stack">
                    <strong>F {item.finalPhysicalXp} | E {item.finalEnduranceXp}</strong>
                    <span className="muted">I {item.finalIntelligenceXp} | D {item.finalDisciplineXp}</span>
                  </div>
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
  );
}
