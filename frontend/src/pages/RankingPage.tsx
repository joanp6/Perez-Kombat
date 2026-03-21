import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { api } from '../services/api';
import type { RankingItem } from '../types/api';

export function RankingPage() {
  const [items, setItems] = useState<RankingItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.ranking()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el ranking del MVP.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SectionHeader
        title="Ranking"
        description="Ordenado por Level DESC, TotalXp DESC y SumaStats DESC."
      />
      {error ? <p className="status-banner status-banner-error">{error}</p> : null}
      {loading ? <p className="panel muted">Cargando ranking...</p> : null}
      {!loading && !error && items.length === 0 ? (
        <section className="panel empty-state">
          <strong>El ranking aun no tiene datos.</strong>
          <p className="muted">Aparecera cuando las primeras actividades queden validadas y apliquen progreso.</p>
        </section>
      ) : null}
      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Jugador</th>
              <th>Personaje</th>
              <th>Level</th>
              <th>Total XP</th>
              <th>Suma stats</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.userId}>
                <td>
                  <span className="ranking-position">#{index + 1}</span>
                </td>
                <td>
                  <div className="metric-stack">
                    <strong>{item.displayName}</strong>
                    <span className="muted">
                      F {item.physicalStat} | E {item.enduranceStat} | I {item.intelligenceStat} | D {item.disciplineStat}
                    </span>
                  </div>
                </td>
                <td>{item.characterName}</td>
                <td>
                  <strong>{item.level}</strong>
                </td>
                <td>
                  <div className="metric-stack">
                    <strong>{item.totalXp}</strong>
                    <span className="muted">XP total</span>
                  </div>
                </td>
                <td>
                  <div className="metric-stack">
                    <strong>{item.sumStats}</strong>
                    <span className="muted">desempate final</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
