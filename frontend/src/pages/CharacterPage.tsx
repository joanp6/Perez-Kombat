import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getCharacterFullBody, getCharacterPortrait } from '../features/shared/characterArt';
import { api } from '../services/api';
import type { Challenge, ChallengeProgress, Character } from '../types/api';
import { getStoredUser } from '../utils/auth';

type CharacterPageData = {
  character: Character;
  challenges: Challenge[];
  progress: ChallengeProgress[];
};

const quickLinks = [
  { to: '/activities/new', label: 'Registrar hazana', tone: 'primary' as const },
  { to: '/validations', label: 'Validaciones', tone: 'secondary' as const },
  { to: '/ranking', label: 'Ranking', tone: 'ghost' as const },
];

const STAT_MAX = 20;

type StatBarProps = {
  label: string;
  value: number;
  variant: 'physical' | 'endurance' | 'intelligence' | 'discipline';
  description: string;
};

function StatBar({ label, value, variant, description }: StatBarProps) {
  const pct = Math.min(100, Math.round((value / STAT_MAX) * 100));

  return (
    <div className="metric-card-card character-stat-card">
      <div className="character-stat-header">
        <span className="eyebrow">{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="stat-bar-track">
        <div className={`stat-bar-fill ${variant}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="muted character-stat-copy">{description}</span>
    </div>
  );
}

export function CharacterPage() {
  const [data, setData] = useState<CharacterPageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const characterFullBody = getCharacterFullBody(user?.roleKey);
  const characterPortrait = getCharacterPortrait(user?.roleKey);

  useEffect(() => {
    Promise.all([api.character(), api.activeChallenges(), api.challengeProgress()])
      .then(([character, challenges, progress]) => setData({ character, challenges, progress }))
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el personaje.'))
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
      progressPercent,
    };
  }, [data]);

  return (
    <>
      <SectionHeader
        title="Personaje"
        description="Perfil del Titan, atributos, progreso visual y retos activos del personaje actual."
      />
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {loading ? <LoadingState label="Cargando personaje..." /> : null}

      {!loading && !error && data ? (
        <>
          <section className="panel character-hero">
            <div className="character-hero-main">
              <div className="character-identity">
                {characterPortrait ? (
                  <img className="character-portrait" src={characterPortrait} alt={data.character.name} />
                ) : (
                  <div className="character-portrait-placeholder">{data.character.name.charAt(0).toUpperCase()}</div>
                )}

                <div className="character-identity-copy">
                  <span className="eyebrow">Titan actual</span>
                  <h2>{data.character.name}</h2>
                  <p className="muted">
                    {user?.displayName ?? 'Jugador'} | rol {user?.roleKey ?? 'sin sesion'} | etapa {data.character.avatarStage}
                  </p>
                  <div className="inline-actions">
                    <StatusBadge tone="approved">Nivel {data.character.level}</StatusBadge>
                    <StatusBadge tone={data.character.cosmetics.length ? 'completed' : 'pending'}>
                      {data.character.cosmetics.length ? `${data.character.cosmetics.length} cosmeticos` : 'sin cosmeticos'}
                    </StatusBadge>
                  </div>
                </div>
              </div>

              {levelSummary ? (
                <div className="dashboard-progress-block">
                  <div className="dashboard-progress-copy">
                    <strong>{levelSummary.xpIntoLevel} / {levelSummary.xpForLevel} XP en este nivel</strong>
                    <span className="muted">
                      Faltan {levelSummary.xpToNextLevel} XP para llegar al nivel {data.character.level + 1}
                    </span>
                  </div>
                  <div className="dashboard-progress-track" aria-hidden="true">
                    <div className="dashboard-progress-fill" style={{ width: `${levelSummary.progressPercent}%` }} />
                  </div>
                </div>
              ) : null}
            </div>

            {characterFullBody ? (
              <div className="character-fullbody-card">
                <img className="character-fullbody-image" src={characterFullBody} alt={data.character.name} />
              </div>
            ) : null}
          </section>

          <section className="page-summary-grid">
            <MetricCard variant="card" label="XP total" value={data.character.totalXp} description={`Siguiente hito: ${levelSummary?.nextLevelXp ?? 100} XP`} />
            <MetricCard variant="card" label="Etapa visual" value={data.character.avatarStage} description="Estado actual del avatar" />
            <MetricCard variant="card" label="Cosmeticos" value={data.character.cosmetics.length} description={data.character.cosmetics.length ? 'Desbloqueos activos del personaje' : 'Aun no hay desbloqueos'} />
          </section>

          <section className="character-quick-links">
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

          <div className="grid two-columns">
            <section className="panel character-panel">
              <div className="dashboard-section-header">
                <div>
                  <h2>Atributos</h2>
                  <p className="muted">Lectura rapida del estado actual del personaje.</p>
                </div>
              </div>
              <div className="grid stats">
                <StatBar label="Fisico" value={data.character.physicalStat} variant="physical" description="Fuerza y potencia aplicada" />
                <StatBar label="Resistencia" value={data.character.enduranceStat} variant="endurance" description="Capacidad de sostener el esfuerzo" />
                <StatBar label="Inteligencia" value={data.character.intelligenceStat} variant="intelligence" description="Aprendizaje y estudio" />
                <StatBar label="Disciplina" value={data.character.disciplineStat} variant="discipline" description="Constancia y habitos" />
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="Cosmeticos desbloqueados"
                  value={data.character.cosmetics.length}
                  description={data.character.cosmetics.length ? data.character.cosmetics.map((cosmetic) => cosmetic.cosmeticKey).join(', ') : 'Todavia no hay cosmeticos desbloqueados.'}
                />
              </div>
            </section>

            <section className="panel character-panel">
              <div className="dashboard-section-header">
                <div>
                  <h2>Retos activos</h2>
                  <p className="muted">Progreso actual y recompensa visible por reto.</p>
                </div>
              </div>
              {data.challenges.length ? (
                <div className="character-challenge-list">
                  {data.challenges.map((challenge) => {
                    const current = data.progress.find((item) => item.challengeId === challenge.id);
                    const progressValue = current?.progressValue ?? 0;
                    const pct = Math.min(100, Math.round((progressValue / challenge.targetValue) * 100));

                    return (
                      <article className="character-challenge-card" key={challenge.id}>
                        <div className="character-challenge-header">
                          <div>
                            <strong>{challenge.title}</strong>
                            <p className="muted">{challenge.description}</p>
                          </div>
                          <StatusBadge tone={current?.status ?? 'pending'}>
                            {progressValue} / {challenge.targetValue}
                          </StatusBadge>
                        </div>
                        <div className="stat-bar-track">
                          <div className="stat-bar-fill discipline" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="character-challenge-reward muted">
                          Recompensa: +{challenge.bonusGeneralXp} XP y +{challenge.bonusStatXp} {challenge.bonusStatType}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No hay retos activos." description="El seed de demo deberia mostrar retos semanales en esta zona." />
              )}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
