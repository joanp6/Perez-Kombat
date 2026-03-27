import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getCharacterFullBody } from '../features/shared/characterArt';
import { api } from '../services/api';
import type { Activity, Challenge, ChallengeProgress, Character } from '../types/api';
import { getStoredUser } from '../utils/auth';

type DashboardData = {
  character: Character;
  challenges: Challenge[];
  progress: ChallengeProgress[];
  pendingItems: Activity[];
  recentActivities: Activity[];
};

const quickLinks = [
  { to: '/activities/new', label: 'Registrar actividad', tone: 'primary' as const },
  { to: '/validations', label: 'Validaciones', tone: 'secondary' as const },
  { to: '/history', label: 'Historial', tone: 'ghost' as const },
  { to: '/ranking', label: 'Ranking', tone: 'ghost' as const }
];

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const characterFullBody = getCharacterFullBody(user?.roleKey);

  useEffect(() => {
    Promise.all([
      api.character(),
      api.activeChallenges(),
      api.challengeProgress(),
      api.pendingValidation(),
      api.myActivities()
    ])
      .then(([character, challenges, progress, pendingItems, recentActivities]) => {
        setData({
          character,
          challenges,
          progress,
          pendingItems,
          recentActivities: recentActivities.slice(0, 4)
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard principal.'))
      .finally(() => setLoading(false));
  }, []);

  const levelSummary = useMemo(() => {
    if (!data?.character) {
      return null;
    }

    const { level, totalXp } = data.character;
    const currentLevelStartXp = Math.max(0, (level - 1) * 100);
    const nextLevelXp = level * 100;
    const xpIntoLevel = totalXp - currentLevelStartXp;
    const xpForLevel = Math.max(1, nextLevelXp - currentLevelStartXp);
    const progressPercent = Math.max(0, Math.min(100, (xpIntoLevel / xpForLevel) * 100));
    const xpToNextLevel = Math.max(0, nextLevelXp - totalXp);

    return {
      nextLevelXp,
      xpIntoLevel,
      xpForLevel,
      xpToNextLevel,
      progressPercent
    };
  }, [data]);

  return (
    <>
      <SectionHeader
        title="Dashboard"
        description="Vista principal del jugador, progreso del personaje, accesos rapidos y estado general del MVP."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando dashboard..." /> : null}

      {!loading && !error && data ? (
        <>
          <section className="panel dashboard-hero">
            <div className={`dashboard-hero-intro${characterFullBody ? ' has-character-art' : ''}`}>
              {characterFullBody ? (
                <div className="dashboard-hero-art">
                  <img
                    className="dashboard-character-image"
                    src={characterFullBody}
                    alt={`Personaje principal de ${user?.displayName ?? data.character.name}`}
                  />
                </div>
              ) : null}
              <div className="dashboard-hero-main">
                <span className="eyebrow">Jugador activo</span>
                <h2>{data.character.name}</h2>
                <p className="muted">
                  {user?.displayName ?? 'Jugador'} | rol {user?.roleKey ?? 'sin sesion'} | avatar {data.character.avatarStage}
                </p>
              </div>
            </div>
            <div className="dashboard-hero-side">
              <MetricCard variant="card" label="Nivel actual" value={data.character.level} description={`XP total ${data.character.totalXp}`} />
              <MetricCard
                variant="card"
                label="Pendientes por validar"
                value={data.pendingItems.length}
                description={data.pendingItems.length ? 'Tienes validaciones por revisar.' : 'No hay pendientes ahora mismo.'}
              />
            </div>
            {levelSummary ? (
              <div className="dashboard-progress-block">
                <div className="inline-actions">
                  <StatusBadge tone="approved">Nivel {data.character.level}</StatusBadge>
                  <StatusBadge tone={data.pendingItems.length ? 'pending' : 'completed'}>
                    {data.pendingItems.length ? `${data.pendingItems.length} pendientes` : 'cola al dia'}
                  </StatusBadge>
                </div>
                <div className="dashboard-progress-copy">
                  <strong>{levelSummary.xpIntoLevel} / {levelSummary.xpForLevel} XP en este nivel</strong>
                  <span className="muted">
                    {levelSummary.xpToNextLevel} XP para llegar al nivel {data.character.level + 1}
                  </span>
                </div>
                <div className="dashboard-progress-track" aria-hidden="true">
                  <div className="dashboard-progress-fill" style={{ width: `${levelSummary.progressPercent}%` }} />
                </div>
              </div>
            ) : null}
          </section>

          <section className="dashboard-quick-links">
            {quickLinks.map((link) => (
              <Link
                key={link.to}
                className={`dashboard-quick-link ${link.tone === 'primary' ? 'primary-button' : link.tone === 'secondary' ? 'secondary-button' : 'ghost-button'}`}
                to={link.to}
              >
                {link.label}
              </Link>
            ))}
          </section>

          <section className="grid stats">
            <MetricCard variant="card" label="XP total" value={data.character.totalXp} description={`Siguiente hito: ${levelSummary?.nextLevelXp ?? 100} XP`} />
            <MetricCard variant="card" label="Fisico" value={data.character.physicalStat} description="Potencia y fuerza aplicada" />
            <MetricCard variant="card" label="Resistencia" value={data.character.enduranceStat} description="Capacidad de mantener el esfuerzo" />
            <MetricCard variant="card" label="Inteligencia" value={data.character.intelligenceStat} description="Aprendizaje y estudio" />
            <MetricCard variant="card" label="Disciplina" value={data.character.disciplineStat} description="Constancia y habitos" />
            <MetricCard
              variant="card"
              label="Cosmeticos desbloqueados"
              value={data.character.cosmetics.length}
              description={data.character.cosmetics.length ? data.character.cosmetics.map((cosmetic) => cosmetic.cosmeticKey).join(', ') : 'Todavia no hay desbloqueos.'}
            />
          </section>

          <div className="grid two-columns">
            <section className="panel dashboard-section">
              <div className="dashboard-section-header">
                <div>
                  <h2>Retos activos</h2>
                  <p className="muted">Progreso semanal visible desde la home principal.</p>
                </div>
              </div>
              {data.challenges.length ? (
                <div className="dashboard-list">
                  {data.challenges.map((challenge) => {
                    const current = data.progress.find((item) => item.challengeId === challenge.id);
                    return (
                      <article className="dashboard-list-item" key={challenge.id}>
                        <div>
                          <strong>{challenge.title}</strong>
                          <p className="muted">{challenge.description}</p>
                        </div>
                        <div className="dashboard-item-meta">
                          <StatusBadge tone={current?.status ?? 'pending'}>
                            {current?.progressValue ?? 0} / {challenge.targetValue}
                          </StatusBadge>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No hay retos activos." description="El seed de demo deberia mostrar retos semanales en esta zona." />
              )}
            </section>

            <section className="panel dashboard-section">
              <div className="dashboard-section-header">
                <div>
                  <h2>Actividad reciente</h2>
                  <p className="muted">Tus ultimas actividades registradas y su estado actual.</p>
                </div>
              </div>
              {data.recentActivities.length ? (
                <div className="dashboard-list">
                  {data.recentActivities.map((activity) => (
                    <article className="dashboard-list-item" key={activity.id}>
                      <div>
                        <strong>{activity.title}</strong>
                        <p className="muted">
                          {activity.activityDate} | {activity.category}/{activity.type}
                        </p>
                      </div>
                      <div className="dashboard-item-meta">
                        <StatusBadge tone={activity.status}>{activity.status}</StatusBadge>
                        <StatusBadge tone={activity.isFreeActivity ? 'adjusted' : 'approved'}>
                          {activity.isFreeActivity ? 'libre' : 'estructurada'}
                        </StatusBadge>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="Aun no hay actividad reciente." description="Registra una actividad para empezar a poblar tu panel principal." />
              )}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
