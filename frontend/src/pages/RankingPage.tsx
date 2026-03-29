import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const leaderboardGaps = useMemo(() => {
    if (!items.length) {
      return [];
    }

    const leaderXp = items[0].totalXp;
    return items.slice(0, 4).map((item, index) => ({
      ...item,
      index,
      xpGapToLeader: Math.max(0, leaderXp - item.totalXp),
    }));
  }, [items]);
  const rivalry = useMemo(() => {
    const josep = items.find((item) => item.displayName.toLowerCase() === 'josep');
    const joan = items.find((item) => item.displayName.toLowerCase() === 'joan');

    if (!josep || !joan) {
      return null;
    }

    const josepIndex = items.findIndex((item) => item.userId === josep.userId);
    const joanIndex = items.findIndex((item) => item.userId === joan.userId);
    const leader = josepIndex <= joanIndex ? josep : joan;
    const chaser = leader.userId === josep.userId ? joan : josep;

    return {
      leader,
      chaser,
      levelGap: Math.abs(josep.level - joan.level),
      xpGap: Math.abs(josep.totalXp - joan.totalXp),
      statsGap: Math.abs(josep.sumStats - joan.sumStats),
    };
  }, [items]);
  const currentUserSnapshot = useMemo(() => {
    const currentUserIndex = items.findIndex((item) => item.displayName === user?.displayName);
    if (currentUserIndex < 0) {
      return null;
    }

    return {
      current: items[currentUserIndex],
      ahead: currentUserIndex > 0 ? items[currentUserIndex - 1] : null,
      behind: currentUserIndex < items.length - 1 ? items[currentUserIndex + 1] : null,
      position: currentUserIndex + 1,
    };
  }, [items, user?.displayName]);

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
        actions={
          <>
            <Link className="primary-button" to="/character">
              Ver personaje
            </Link>
            <Link className="ghost-button" to="/validations">
              Ir a validaciones
            </Link>
          </>
        }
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
        >
          <Link className="primary-button" to="/activities/new">
            Registrar hazana
          </Link>
          <Link className="ghost-button" to="/history">
            Abrir historial
          </Link>
        </EmptyState>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <section className="ranking-context-grid">
            <article className="panel ranking-rivalry-card">
              <div className="ranking-rivalry-copy">
                <span className="eyebrow">Duelo principal</span>
                <h2>{rivalry ? `${rivalry.leader.displayName} lleva la iniciativa` : 'Josep y Joan siguen en carrera'}</h2>
                <p className="muted">
                  {rivalry
                    ? `${rivalry.chaser.displayName} persigue a ${rivalry.leader.displayName} con una diferencia visible de ${rivalry.xpGap} XP y ${rivalry.statsGap} puntos de stats.`
                    : 'Cuando Josep y Joan tengan progreso aplicado, este bloque resumira la rivalidad principal del MVP.'}
                </p>
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="Lider del duelo"
                  value={rivalry?.leader.displayName ?? 'Sin duelo'}
                  description={rivalry ? `Nivel ${rivalry.leader.level} | ${rivalry.leader.totalXp} XP` : 'Faltan datos para comparar'}
                />
                <MetricCard
                  variant="card"
                  label="Brecha de XP"
                  value={rivalry?.xpGap ?? 0}
                  description={rivalry ? `${rivalry.levelGap} niveles de diferencia` : 'Se activara cuando ambos compitan'}
                />
                <MetricCard
                  variant="card"
                  label="Brecha de stats"
                  value={rivalry?.statsGap ?? 0}
                  description={rivalry ? `${rivalry.chaser.displayName} sigue presionando` : 'Sin comparativa disponible'}
                />
              </div>
              <div className="ranking-context-actions">
                <Link className="primary-button" to="/validations">
                  Ir a validaciones
                </Link>
                <Link className="ghost-button" to="/activities/new">
                  Registrar actividad
                </Link>
              </div>
            </article>

            <article className="panel ranking-rivalry-card">
              <div className="ranking-rivalry-copy">
                <span className="eyebrow">Tu posicion</span>
                <h2>
                  {currentUserSnapshot
                    ? `${currentUserSnapshot.current.displayName} esta en el puesto #${currentUserSnapshot.position}`
                    : 'Aun no apareces en la tabla'}
                </h2>
                <p className="muted">
                  {currentUserSnapshot?.ahead
                    ? `Por delante esta ${currentUserSnapshot.ahead.displayName}. Por detras presiona ${currentUserSnapshot.behind?.displayName ?? 'nadie de momento'}.`
                    : 'Esta tarjeta te dira a quien persigues y quien te pisa los talones.'}
                </p>
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="Nivel actual"
                  value={currentUserSnapshot?.current.level ?? '-'}
                  description={currentUserSnapshot ? `${currentUserSnapshot.current.totalXp} XP totales` : 'Sin datos visibles'}
                />
                <MetricCard
                  variant="card"
                  label="Rival por delante"
                  value={currentUserSnapshot?.ahead?.displayName ?? 'Lider o fuera de tabla'}
                  description={currentUserSnapshot?.ahead ? `${currentUserSnapshot.ahead.totalXp} XP` : 'No hay nadie por delante'}
                />
              </div>
              <div className="ranking-context-actions">
                <Link className="ghost-button" to="/character">
                  Ver personaje
                </Link>
                <Link className="ghost-button" to="/history">
                  Abrir historial
                </Link>
              </div>
            </article>
          </section>

          <section className="panel ranking-race-shell">
            <div className="table-shell-header">
              <div>
                <span className="eyebrow">Presion del tablero</span>
                <h2>Distancia al lider</h2>
                <p className="muted">Lectura simple de cuanto le falta a cada jugador visible para alcanzar el primer puesto.</p>
              </div>
              <StatusBadge tone="pending">top {leaderboardGaps.length}</StatusBadge>
            </div>
            <div className="ranking-gap-list">
              {leaderboardGaps.map((item) => (
                <article
                  className={`ranking-gap-item${item.displayName === user?.displayName ? ' current-user' : ''}`}
                  key={`gap-${item.userId}`}
                >
                  <div>
                    <strong>#{item.index + 1} {item.displayName}</strong>
                    <p className="muted">
                      Nivel {item.level} | {item.totalXp} XP | {item.sumStats} stats
                    </p>
                  </div>
                  <StatusBadge tone={item.xpGapToLeader === 0 ? 'approved' : 'pending'}>
                    {item.xpGapToLeader === 0 ? 'marca el ritmo' : `${item.xpGapToLeader} XP hasta la cima`}
                  </StatusBadge>
                </article>
              ))}
            </div>
          </section>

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
                <th>Nivel</th>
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
