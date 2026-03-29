import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChallengeCard } from '../components/ChallengeCard';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { WorkflowGuide } from '../components/WorkflowGuide';
import { getCharacterFullBody } from '../features/shared/characterArt';
import { getActivityStatusLabel, getCounterpartName, getRoleLabel, getRoleLoopSummary } from '../features/shared/uiCopy';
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
    <div className="metric-card-card dashboard-stat-card">
      <div className="dashboard-stat-card-header">
        <span className="eyebrow">{label}</span>
        <strong className="dashboard-stat-card-value">{value}</strong>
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
  const [showGuide, setShowGuide] = useState(false);
  const user = getStoredUser();
  const characterFullBody = getCharacterFullBody(user?.roleKey);
  const counterpartName = getCounterpartName(user?.roleKey);
  const roleSummary = getRoleLoopSummary(user?.roleKey);

  useEffect(() => {
    setShowGuide(window.localStorage.getItem('pk-hide-workflow-guide') !== 'true');
  }, []);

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
  const ownPendingActivity = useMemo(
    () => data?.recentActivities.find((activity) => activity.status === 'pending') ?? null,
    [data]
  );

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
  const riskSignal = useMemo(() => {
    if (!data) {
      return null;
    }

    if (data.pendingItems.length >= 3) {
      return {
        title: 'Riesgo actual: cola cargada',
        description: `Hay ${data.pendingItems.length} cierres esperando. Si se acumulan, el loop entre Josep y Joan pierde ritmo.`,
        badge: 'atender hoy',
        tone: 'pending' as const,
        ctaLabel: 'Vaciar cola',
        to: '/validations',
      };
    }

    if (ownPendingActivity) {
      return {
        title: 'Riesgo actual: progreso bloqueado',
        description: `"${ownPendingActivity.title}" sigue pendiente. Hasta que se cierre, no veras ese avance consolidado en historial ni ranking.`,
        badge: 'esperando cierre',
        tone: 'adjusted' as const,
        ctaLabel: 'Seguir historial',
        to: '/history',
      };
    }

    if (!data.recentActivities.length) {
      return {
        title: 'Riesgo actual: ritmo frio',
        description: 'No hay actividad reciente visible. Una hazana nueva volvera a poner en marcha el circuito de progreso.',
        badge: 'reactivar loop',
        tone: 'pending' as const,
        ctaLabel: 'Registrar actividad',
        to: '/activities/new',
      };
    }

    return {
      title: 'Riesgo actual: controlado',
      description: 'No hay bloqueos inmediatos. Puedes mantener el impulso con una actividad nueva o un reto casi resuelto.',
      badge: 'sin atascos',
      tone: 'completed' as const,
      ctaLabel: 'Ver personaje',
      to: '/character',
    };
  }, [data, ownPendingActivity]);
  const likelyResolution = useMemo(() => {
    if (!data) {
      return null;
    }

    if (data.pendingItems[0]) {
      return {
        title: data.pendingItems[0].title,
        description: `Lo mas probable ahora es que cierres la actividad de ${data.pendingItems[0].authorDisplayName} desde Validaciones.`,
        badge: 'tu juicio decide',
        tone: data.pendingItems[0].isFreeActivity ? ('adjusted' as const) : ('approved' as const),
        ctaLabel: 'Resolver ahora',
        to: '/validations',
      };
    }

    if (ownPendingActivity) {
      const counterpart = user?.roleKey === 'small' ? 'Joan' : user?.roleKey === 'middle' ? 'Josep' : 'otro validador';
      return {
        title: ownPendingActivity.title,
        description: `Tu siguiente cierre probable es que ${counterpart} revise esta actividad y la consolide en el flujo.`,
        badge: 'pendiente externo',
        tone: 'pending' as const,
        ctaLabel: 'Ver historial',
        to: '/history',
      };
    }

    return {
      title: 'Sin cierre inmediato',
      description: 'Si registras una actividad o aparece una nueva validacion, este bloque se actualizara con el siguiente paso esperable.',
      badge: 'esperando movimiento',
      tone: 'completed' as const,
      ctaLabel: 'Abrir registro',
      to: '/activities/new',
    };
  }, [data, ownPendingActivity, user?.roleKey]);

  return (
    <>
      <SectionHeader
        title="Arena"
        description="Tu estado actual en la batalla. Registra hazanas, valida a tus rivales y sube en el ranking."
        actions={
          <>
            <Link className="primary-button" to="/activities/new">
              Registrar hazana
            </Link>
            <Link className="ghost-button" to="/validations">
              Ir a validaciones
            </Link>
          </>
        }
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!loading && !error ? <FeedbackBanner tone="info">{roleSummary}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando arena..." /> : null}
      {!loading && !error && showGuide ? (
        <WorkflowGuide
          roleKey={user?.roleKey}
          onDismiss={() => {
            window.localStorage.setItem('pk-hide-workflow-guide', 'true');
            setShowGuide(false);
          }}
        />
      ) : null}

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
                  {user?.roleKey === 'small' || user?.roleKey === 'middle' ? (
                    <StatusBadge tone="adjusted">circuito con {counterpartName}</StatusBadge>
                  ) : null}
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
                <span className="eyebrow">Haz esto ahora</span>
                <h2>{nextAction.title}</h2>
                <p className="muted">{nextAction.description}</p>
                <div className="dashboard-decision-footer">
                  <Link className="primary-button" to={nextAction.to}>
                    {nextAction.ctaLabel}
                  </Link>
                </div>
              </article>

              {riskSignal ? (
                <article className="panel dashboard-decision-card">
                  <span className="eyebrow">Riesgo actual</span>
                  <h2>{riskSignal.title}</h2>
                  <p className="muted">{riskSignal.description}</p>
                  <div className="dashboard-decision-footer">
                    <StatusBadge tone={riskSignal.tone}>{riskSignal.badge}</StatusBadge>
                    <Link className="ghost-button" to={riskSignal.to}>
                      {riskSignal.ctaLabel}
                    </Link>
                  </div>
                </article>
              ) : null}

              {likelyResolution ? (
                <article className="panel dashboard-decision-card">
                  <span className="eyebrow">Siguiente cierre probable</span>
                  <h2>{likelyResolution.title}</h2>
                  <p className="muted">{likelyResolution.description}</p>
                  <div className="dashboard-decision-footer">
                    <StatusBadge tone={likelyResolution.tone}>{likelyResolution.badge}</StatusBadge>
                    <Link className="ghost-button" to={likelyResolution.to}>
                      {likelyResolution.ctaLabel}
                    </Link>
                  </div>
                </article>
              ) : null}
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
            <div className="dashboard-subsection-header">
              <h2>Atributos del Titan</h2>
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
