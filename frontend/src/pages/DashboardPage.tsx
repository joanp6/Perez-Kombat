import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChallengeCard } from '../components/ChallengeCard';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getCharacterFullBody } from '../features/shared/characterArt';
import { getActivityStatusLabel, getRoleLabel } from '../features/shared/uiCopy';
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
  { to: '/activities/new', label: 'Registrar hazana', tone: 'primary' as const },
  { to: '/character', label: 'Personaje', tone: 'secondary' as const },
  { to: '/validations', label: 'Validaciones', tone: 'ghost' as const },
  { to: '/history', label: 'Historial', tone: 'ghost' as const },
  { to: '/ranking', label: 'Ranking', tone: 'ghost' as const },
];

const STAT_MAX = 20;

type StatBarProps = {
  label: string;
  value: number;
  variant: 'physical' | 'endurance' | 'intelligence' | 'discipline';
};

function StatBar({ label, value, variant }: StatBarProps) {
  const pct = Math.min(100, Math.round((value / STAT_MAX) * 100));

  return (
    <div className="metric-card-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="eyebrow">{label}</span>
        <strong style={{ fontFamily: "'Cinzel', Georgia, serif", color: '#f0a820', fontSize: '1.4rem' }}>{value}</strong>
      </div>
      <div className="stat-bar-track">
        <div className={`stat-bar-fill ${variant}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const characterFullBody = getCharacterFullBody(user?.roleKey);
  const roleSummary =
    user?.roleKey === 'small'
      ? 'Como Josep, tu mejor ritmo es registrar, revisar retos y mantener viva la cola de Joan.'
      : user?.roleKey === 'middle'
        ? 'Como Joan, tu mejor ritmo es registrar, revisar retos y mantener viva la cola de Josep.'
        : 'La arena resume el estado actual del personaje y su progreso reciente.';

  useEffect(() => {
    Promise.all([
      api.character(),
      api.activeChallenges(),
      api.challengeProgress(),
      api.pendingValidation(),
      api.myActivities(),
    ])
      .then(([character, challenges, progress, pendingItems, recentActivities]) => {
        setData({ character, challenges, progress, pendingItems, recentActivities: recentActivities.slice(0, 4) });
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar la arena.'))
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

    return { nextLevelXp, xpIntoLevel, xpForLevel, xpToNextLevel, progressPercent };
  }, [data]);

  const challengeSummary = useMemo(() => {
    if (!data) {
      return { active: 0, closeToComplete: 0 };
    }

    return data.challenges.reduce(
      (summary, challenge) => {
        const current = data.progress.find((item) => item.challengeId === challenge.id);
        const progressValue = current?.progressValue ?? 0;
        const pct = challenge.targetValue ? progressValue / challenge.targetValue : 0;

        summary.active += 1;
        if (current?.status !== 'completed' && pct >= 0.6) {
          summary.closeToComplete += 1;
        }

        return summary;
      },
      { active: 0, closeToComplete: 0 }
    );
  }, [data]);

  const hottestChallenge = useMemo(() => {
    if (!data) {
      return null;
    }

    return data.challenges
      .map((challenge) => {
        const progress = data.progress.find((item) => item.challengeId === challenge.id);
        const progressValue = progress?.progressValue ?? 0;
        const ratio = challenge.targetValue ? progressValue / challenge.targetValue : 0;

        return {
          challenge,
          progress,
          ratio,
        };
      })
      .filter((item) => item.progress?.status !== 'completed')
      .sort((left, right) => right.ratio - left.ratio)[0] ?? null;
  }, [data]);

  const nextAction = useMemo(() => {
    if (!data) {
      return null;
    }

    if (data.pendingItems.length > 0) {
      return {
        title: 'Tu siguiente mejor accion',
        description: `Tienes ${data.pendingItems.length} validaciones esperando. Es el sitio donde mas desbloqueas avance ahora mismo.`,
        ctaLabel: 'Abrir validaciones',
        to: '/validations',
      };
    }

    if (challengeSummary.closeToComplete > 0 && hottestChallenge) {
      return {
        title: 'Empuja el reto mas caliente',
        description: `${hottestChallenge.challenge.title} esta cerca de cerrarse y te puede dar una subida rapida.`,
        ctaLabel: 'Ver personaje',
        to: '/character',
      };
    }

    if (data.recentActivities.length === 0) {
      return {
        title: 'Abre el circuito con una hazana',
        description: 'Todavia no hay actividad reciente. Registra una estructurada y activa el bucle con tu hermano.',
        ctaLabel: 'Registrar actividad',
        to: '/activities/new',
      };
    }

    return {
      title: 'Manten el ritmo',
      description: 'La cola esta tranquila. Una actividad nueva te ayuda a seguir empujando nivel y retos.',
      ctaLabel: 'Registrar otra actividad',
      to: '/activities/new',
    };
  }, [challengeSummary.closeToComplete, data, hottestChallenge]);

  return (
    <>
      <SectionHeader
        title="Arena"
        description="Tu estado actual en la batalla. Registra hazanas, valida a tus rivales y sube en el ranking."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!loading && !error ? <FeedbackBanner tone="info">{roleSummary}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando arena..." /> : null}

      {!loading && !error && data ? (
        <>
          <section className="panel dashboard-hero">
            <div className={`dashboard-hero-intro${characterFullBody ? ' has-character-art' : ''}`}>
              {characterFullBody ? (
                <div className="dashboard-hero-art">
                  <img className="dashboard-character-image" src={characterFullBody} alt={data.character.name} />
                </div>
              ) : null}

              <div className="dashboard-hero-main">
                <span className="eyebrow">Titan activo</span>
                <h2>{data.character.name}</h2>
                <p className="muted" style={{ marginBottom: '12px' }}>
                  {user?.displayName ?? 'Jugador'} | {getRoleLabel(user?.roleKey)} | Etapa {data.character.avatarStage}
                </p>
                <div className="inline-actions">
                  <StatusBadge tone="approved">Nivel {data.character.level}</StatusBadge>
                  <StatusBadge tone={data.pendingItems.length ? 'pending' : 'completed'}>
                    {data.pendingItems.length ? `${data.pendingItems.length} pendientes` : 'cola al dia'}
                  </StatusBadge>
                </div>
              </div>
            </div>

            <div className="dashboard-hero-side">
              <MetricCard
                variant="card"
                label="Nivel"
                value={data.character.level}
                description={`${data.character.totalXp} XP acumulados`}
              />
              <MetricCard
                variant="card"
                label="Validaciones pendientes"
                value={data.pendingItems.length}
                description={
                  data.pendingItems.length ? 'Hay actividades esperando tu juicio.' : 'Sin pendientes ahora mismo.'
                }
              />
            </div>

            {levelSummary ? (
              <div className="dashboard-progress-block">
                <div className="dashboard-progress-copy">
                  <strong>{levelSummary.xpIntoLevel} / {levelSummary.xpForLevel} XP | Nivel {data.character.level}</strong>
                  <span className="muted">Faltan {levelSummary.xpToNextLevel} XP para el nivel {data.character.level + 1}</span>
                </div>
                <div
                  className="dashboard-progress-track"
                  aria-label={`Progreso XP: ${Math.round(levelSummary.progressPercent)}%`}
                >
                  <div className="dashboard-progress-fill" style={{ width: `${levelSummary.progressPercent}%` }} />
                </div>
              </div>
            ) : null}
          </section>

          <section className="dashboard-quick-links">
            {quickLinks.map((link) => (
              <Link
                key={link.to}
                className={`dashboard-quick-link ${
                  link.tone === 'primary' ? 'primary-button' : link.tone === 'secondary' ? 'secondary-button' : 'ghost-button'
                }`}
                to={link.to}
              >
                {link.label}
              </Link>
            ))}
          </section>

          {nextAction ? (
            <section className="dashboard-decision-grid">
              <article className="panel dashboard-decision-card">
                <span className="eyebrow">Siguiente paso</span>
                <h2>{nextAction.title}</h2>
                <p className="muted">{nextAction.description}</p>
                <div className="dashboard-decision-footer">
                  <Link className="primary-button" to={nextAction.to}>
                    {nextAction.ctaLabel}
                  </Link>
                </div>
              </article>

              <article className="panel dashboard-decision-card">
                <span className="eyebrow">Reto prioritario</span>
                <h2>{hottestChallenge?.challenge.title ?? 'Sin urgencias ahora mismo'}</h2>
                <p className="muted">
                  {hottestChallenge
                    ? `${Math.round(hottestChallenge.ratio * 100)}% completado. Una actividad mas puede acercarte al cierre.`
                    : 'No hay ningun reto especialmente caliente en este momento.'}
                </p>
                <div className="dashboard-decision-footer">
                  <StatusBadge tone={hottestChallenge ? 'pending' : 'completed'}>
                    {hottestChallenge ? 'merece foco' : 'ritmo estable'}
                  </StatusBadge>
                </div>
              </article>

              <article className="panel dashboard-decision-card">
                <span className="eyebrow">Ultimo registro</span>
                <h2>{data.recentActivities[0]?.title ?? 'Sin actividad reciente'}</h2>
                <p className="muted">
                  {data.recentActivities[0]
                    ? `${getActivityStatusLabel(data.recentActivities[0].status)} | ${data.recentActivities[0].activityDate}`
                    : 'Cuando registres una actividad, aparecera aqui como referencia rapida.'}
                </p>
                <div className="dashboard-decision-footer">
                  <Link className="ghost-button" to="/history">
                    Abrir historial
                  </Link>
                </div>
              </article>
            </section>
          ) : null}

          <section className="page-summary-grid">
            <MetricCard
              variant="card"
              label="Retos activos"
              value={challengeSummary.active}
              description={`${challengeSummary.closeToComplete} cerca de cerrar`}
            />
            <MetricCard
              variant="card"
              label="Actividad reciente"
              value={data.recentActivities.length}
              description="Ultimos registros cargados en esta arena"
            />
            <MetricCard
              variant="card"
              label="Pendientes visibles"
              value={data.pendingItems.length}
              description="Acciones de validacion abiertas para este usuario"
            />
          </section>

          <section>
            <div style={{ marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Atributos del Titan</h2>
            </div>
            <div className="grid stats">
              <StatBar label="Fisico" value={data.character.physicalStat} variant="physical" />
              <StatBar label="Resistencia" value={data.character.enduranceStat} variant="endurance" />
              <StatBar label="Inteligencia" value={data.character.intelligenceStat} variant="intelligence" />
              <StatBar label="Disciplina" value={data.character.disciplineStat} variant="discipline" />
              <MetricCard
                variant="card"
                label="XP total"
                value={data.character.totalXp}
                description={`Siguiente hito: ${levelSummary?.nextLevelXp ?? 100} XP`}
              />
              <MetricCard
                variant="card"
                label="Cosmeticos"
                value={data.character.cosmetics.length}
                description={
                  data.character.cosmetics.length
                    ? data.character.cosmetics.map((cosmetic) => cosmetic.cosmeticKey).join(', ')
                    : 'Aun sin desbloqueos.'
                }
              />
            </div>
          </section>

          <div className="grid two-columns">
            <section className="panel dashboard-section">
              <div className="dashboard-section-header">
                <div>
                  <h2>Retos activos</h2>
                  <p className="muted">Objetivos semanales que empujan nivel y stats.</p>
                </div>
                <StatusBadge tone={challengeSummary.closeToComplete ? 'pending' : 'completed'}>
                  {challengeSummary.closeToComplete ? `${challengeSummary.closeToComplete} a punto` : 'ritmo estable'}
                </StatusBadge>
              </div>
              {data.challenges.length ? (
                <div className="dashboard-list challenge-list">
                  {data.challenges.map((challenge) => (
                    <ChallengeCard
                      key={challenge.id}
                      challenge={challenge}
                      progress={data.progress.find((item) => item.challengeId === challenge.id)}
                      compact
                    />
                  ))}
                </div>
              ) : (
                <EmptyState title="No hay retos activos." description="El seed de demo incluye retos semanales en esta zona." />
              )}
            </section>

            <section className="panel dashboard-section">
              <div className="dashboard-section-header">
                <div>
                  <h2>Actividad reciente</h2>
                  <p className="muted">Tus ultimas hazanas registradas.</p>
                </div>
              </div>
              {data.recentActivities.length ? (
                <div className="dashboard-list">
                  {data.recentActivities.map((activity) => (
                    <article className="dashboard-list-item" key={activity.id}>
                      <div>
                        <strong>{activity.title}</strong>
                        <p className="muted">{activity.activityDate} | {activity.category}/{activity.type}</p>
                      </div>
                      <div className="dashboard-item-meta">
                        <StatusBadge tone={activity.status}>{getActivityStatusLabel(activity.status)}</StatusBadge>
                        <StatusBadge tone={activity.isFreeActivity ? 'adjusted' : 'approved'}>
                          {activity.isFreeActivity ? 'libre' : 'estr.'}
                        </StatusBadge>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="Sin actividad reciente." description="Registra una hazana para poblar este panel." />
              )}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
