import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import type { RankingItem } from '../types/api';
import { getStoredUser } from '../utils/auth';

export function RankingPage() {
  const [items, setItems] = useState<RankingItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();

  const summary = useMemo(() => {
    const leader = items[0] ?? null;
    const runnerUp = items[1] ?? null;
    const currentUserIndex = items.findIndex((item) => item.displayName === user?.displayName);

    return {
      leader,
      runnerUp,
      highestLevel: leader?.level ?? 0,
      totalPlayers: items.length,
      currentUserRank: currentUserIndex >= 0 ? currentUserIndex + 1 : null,
    };
  }, [items, user?.displayName]);

  const podium = useMemo(() => items.slice(0, 3), [items]);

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
        description="Comparativa del MVP ordenada por level, XP total y suma de stats, con foco en el duelo Josep-Joan."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando ranking..." /> : null}

      {!loading && !error ? (
        <section className="page-summary-grid">
          <MetricCard
            variant="card"
            label="Lider actual"
            value={summary.leader?.displayName ?? 'Sin datos'}
            description="Primer puesto del ranking"
          />
          <MetricCard
            variant="card"
            label="Nivel lider"
            value={summary.highestLevel}
            description="Referencia actual del tablero"
          />
          <MetricCard
            variant="card"
            label="Tu posicion"
            value={summary.currentUserRank ?? '-'}
            description={summary.currentUserRank ? 'Puesto visible del usuario logado' : 'Usuario no visible en la tabla'}
          />
          <MetricCard
            variant="card"
            label="Jugadores"
            value={summary.totalPlayers}
            description="Participantes visibles en el ranking"
          />
        </section>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="El ranking aun no tiene datos."
          description="Aparecera cuando las primeras actividades queden validadas y apliquen progreso."
        />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <section className="ranking-podium-grid">
            {podium.map((item, index) => (
              <article
                className={`panel ranking-podium-card${index === 0 ? ' leader' : ''}${item.displayName === user?.displayName ? ' current-user' : ''}`}
                key={item.userId}
              >
                <div className="ranking-podium-header">
                  <span className="ranking-position">#{index + 1}</span>
                  <StatusBadge tone={index === 0 ? 'approved' : index === 1 ? 'adjusted' : 'pending'}>
                    {index === 0 ? 'lider' : index === 1 ? 'persigue' : 'acecha'}
                  </StatusBadge>
                </div>
                <div>
                  <strong className="ranking-podium-name">{item.displayName}</strong>
                  <p className="muted">{item.characterName}</p>
                </div>
                <div className="detail-list">
                  <MetricCard variant="stack" value={item.level} description="nivel" />
                  <MetricCard variant="stack" value={item.totalXp} description="XP total" />
                  <MetricCard variant="stack" value={item.sumStats} description="suma stats" />
                </div>
                <p className="muted">
                  F {item.physicalStat} | E {item.enduranceStat} | I {item.intelligenceStat} | D {item.disciplineStat}
                </p>
              </article>
            ))}
          </section>

          <section className="panel table-shell">
            <div className="table-shell-header">
              <div>
                <span className="eyebrow">Comparativa actual</span>
                <h2>Ranking general</h2>
                <p className="muted">Ordenado por nivel, XP total y suma de stats, sin cambiar la regla del MVP.</p>
              </div>
              <StatusBadge tone="approved">#{1} {items[0].displayName}</StatusBadge>
            </div>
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
                  <tr
                    className={`${index === 0 ? 'table-row-featured' : ''}${item.displayName === user?.displayName ? ' table-row-current' : ''}`}
                    key={item.userId}
                  >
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
        </>
      ) : null}
    </>
  );
}
