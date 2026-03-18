import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { api } from '../services/api';
import type { HistoryItem } from '../types/api';

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.history()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el historial.'));
  }, []);

  return (
    <>
      <SectionHeader
        title="Historial"
        description="El endpoint devuelve actividad, fecha, estado, XP final, stats finales y comentario del validador."
      />
      {error ? <p className="muted">{error}</p> : null}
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
                <td>{item.finalGeneralXp}</td>
                <td>
                  F {item.finalPhysicalXp} · E {item.finalEnduranceXp} · I {item.finalIntelligenceXp} · D {item.finalDisciplineXp}
                </td>
                <td>{item.validatorComment ?? 'Sin comentario'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
