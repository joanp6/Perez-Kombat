import { useEffect, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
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
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando ranking..." /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="El ranking aun no tiene datos."
          description="Aparecera cuando las primeras actividades queden validadas y apliquen progreso."
        />
      ) : null}
      {!loading && !error && items.length > 0 ? (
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
                    <MetricCard
                      variant="stack"
                      value={item.displayName}
                      description={`F ${item.physicalStat} | E ${item.enduranceStat} | I ${item.intelligenceStat} | D ${item.disciplineStat}`}
                    />
                  </td>
                  <td>{item.characterName}</td>
                  <td>
                    <strong>{item.level}</strong>
                  </td>
                  <td>
                    <MetricCard variant="stack" value={item.totalXp} description="XP total" />
                  </td>
                  <td>
                    <MetricCard variant="stack" value={item.sumStats} description="desempate final" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </>
  );
}
