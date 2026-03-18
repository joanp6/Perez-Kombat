import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { api } from '../services/api';
import type { RankingItem } from '../types/api';

export function RankingPage() {
  const [items, setItems] = useState<RankingItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.ranking()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el ranking.'));
  }, []);

  return (
    <>
      <SectionHeader
        title="Ranking"
        description="Ordenado por Level DESC, TotalXp DESC y SumaStats DESC."
      />
      {error ? <p className="muted">{error}</p> : null}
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
                <td>{index + 1}</td>
                <td>{item.displayName}</td>
                <td>{item.characterName}</td>
                <td>{item.level}</td>
                <td>{item.totalXp}</td>
                <td>{item.sumStats}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
