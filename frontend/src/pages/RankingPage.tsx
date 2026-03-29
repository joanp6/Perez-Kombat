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

    return {
      leader,
    };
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
        description="Comparativa general del MVP con foco en el duelo Josep-Joan y en quien marca el ritmo."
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
          <section className="panel page-focus-hero ranking-page-hero">
            <div className="page-focus-main">
              <span className="eyebrow">Duelo principal</span>
              <h2>{rivalry ? `${rivalry.leader.displayName} lleva la iniciativa` : 'Josep y Joan siguen en carrera'}</h2>
              <p className="muted">
                {rivalry
                  ? `${rivalry.chaser.displayName} persigue a ${rivalry.leader.displayName} con una diferencia visible de ${rivalry.xpGap} XP y ${rivalry.statsGap} puntos de stats.`
                  : 'Cuando Josep y Joan tengan progreso aplicado, aqui veras la rivalidad principal del MVP.'}
              </p>
              <div className="inline-actions">
                <StatusBadge tone="pending">{summary.leader?.displayName ?? 'sin lider'}</StatusBadge>
                <StatusBadge tone="approved">
                  {currentUserSnapshot ? `puesto #${currentUserSnapshot.position}` : 'fuera de tabla'}
                </StatusBadge>
              </div>
              {currentUserSnapshot ? (
                <div className="compact-signal-list ranking-focus-strip">
                  <div className="compact-signal-item">
                    <StatusBadge tone="approved">puesto #{currentUserSnapshot.position}</StatusBadge>
                    <span className="muted">
                      Por delante esta {currentUserSnapshot.ahead?.displayName ?? 'el lider'}.
                    </span>
                  </div>
                  <div className="compact-signal-item">
                    <StatusBadge tone="pending">presion</StatusBadge>
                    <span className="muted">
                      Por detras viene {currentUserSnapshot.behind?.displayName ?? 'nadie de momento'}.
                    </span>
                  </div>
                </div>
                ) : null}
            </div>
            <div className="page-focus-side">
              <MetricCard
                variant="card"
                label="Lider actual"
                value={summary.leader?.displayName ?? 'Sin datos'}
                description={summary.leader ? `Nivel ${summary.leader.level} | ${summary.leader.totalXp} XP` : 'Primer puesto del ranking'}
              />
              <MetricCard
                variant="card"
                label="Tu lectura"
                value={currentUserSnapshot ? `#${currentUserSnapshot.position}` : 'Sin puesto'}
                description={
                  rivalry
                    ? `${rivalry.xpGap} XP de brecha | ${rivalry.levelGap} niveles`
                    : 'Sin comparativa activa'
                }
              />
            </div>
            <div className="page-focus-footer">
              <Link className="primary-button" to="/validations">
                Ir a validaciones
              </Link>
              <Link className="ghost-button" to="/activities/new">
                Registrar actividad
              </Link>
              <Link className="ghost-button" to="/history">
                Abrir historial
              </Link>
            </div>
          </section>

          <section className="panel table-shell">
            <div className="table-shell-header">
              <div>
                <span className="eyebrow">Comparativa actual</span>
                <h2>Tabla principal</h2>
                <p className="muted">Ordenada por nivel, XP total y suma de stats. Esta es la lectura final cuando quieres comparar de un vistazo.</p>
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
