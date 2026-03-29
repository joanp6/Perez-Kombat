import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { ChallengeCard } from '../components/ChallengeCard';
import { EmptyState } from '../components/EmptyState';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { LoadingState } from '../components/LoadingState';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getCharacterFullBody, getCharacterPortrait } from '../features/shared/characterArt';
import { getCounterpartName, getRoleLabel } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { Challenge, ChallengeProgress, Character, RoleKey } from '../types/api';
import { getStoredUser } from '../utils/auth';

type CharacterPageData = {
  character: Character;
  challenges: Challenge[];
  progress: ChallengeProgress[];
};

const quickLinks = [
  { to: '/activities/new', label: 'Registrar hazana', tone: 'primary' as const },
  { to: '/validations', label: 'Validaciones', tone: 'secondary' as const },
  { to: '/history', label: 'Historial', tone: 'ghost' as const },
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

function getRoleSummary(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return {
        title: 'Titan Josep',
        loop: 'Tu circuito principal es registrar y despues recibir validacion de Joan.',
        duel: 'Ritmo recomendado: actividades estructuradas frecuentes y libres con contexto claro.',
      };
    case 'middle':
      return {
        title: 'Titan Joan',
        loop: 'Tu circuito principal es registrar y despues recibir validacion de Josep.',
        duel: 'Ritmo recomendado: equilibrar actividad estructurada con lectura de la cola de Josep.',
      };
    default:
      return {
        title: 'Titan',
        loop: 'Perfil general del personaje actual.',
        duel: 'Sigue el flujo normal del MVP.',
      };
  }
}

function getStatInsights(character: Character) {
  const stats = [
    { key: 'physical', label: 'Fisico', value: character.physicalStat },
    { key: 'endurance', label: 'Resistencia', value: character.enduranceStat },
    { key: 'intelligence', label: 'Inteligencia', value: character.intelligenceStat },
    { key: 'discipline', label: 'Disciplina', value: character.disciplineStat },
  ];

  const sorted = [...stats].sort((a, b) => b.value - a.value);

  return {
    strongest: sorted[0],
    weakest: sorted[sorted.length - 1],
  };
}

export function CharacterPage() {
  const [data, setData] = useState<CharacterPageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();
  const characterFullBody = getCharacterFullBody(user?.roleKey);
  const characterPortrait = getCharacterPortrait(user?.roleKey);
  const roleSummary = getRoleSummary(user?.roleKey);
  const counterpartName = getCounterpartName(user?.roleKey);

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

  const challengeSummary = useMemo(() => {
    if (!data) {
      return { active: 0, closeToComplete: 0, completed: 0 };
    }

    return data.challenges.reduce(
      (summary, challenge) => {
        const current = data.progress.find((item) => item.challengeId === challenge.id);
        const progressValue = current?.progressValue ?? 0;
        const pct = challenge.targetValue ? progressValue / challenge.targetValue : 0;

        summary.active += 1;
        if (current?.status === 'completed') {
          summary.completed += 1;
        } else if (pct >= 0.6) {
          summary.closeToComplete += 1;
        }

        return summary;
      },
      { active: 0, closeToComplete: 0, completed: 0 }
    );
  }, [data]);

  const statInsights = useMemo(() => (data?.character ? getStatInsights(data.character) : null), [data]);
  const closestChallenge = useMemo(() => {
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
  const cosmeticLoadout = useMemo(() => {
    if (!data) {
      return [];
    }

    const bySlot = new Map<string, { slot: string; equipped: string[]; stored: string[] }>();

    data.character.cosmetics.forEach((cosmetic) => {
      const current = bySlot.get(cosmetic.slot) ?? { slot: cosmetic.slot, equipped: [], stored: [] };
      if (cosmetic.isEquipped) {
        current.equipped.push(cosmetic.cosmeticKey);
      } else {
        current.stored.push(cosmetic.cosmeticKey);
      }
      bySlot.set(cosmetic.slot, current);
    });

    return [...bySlot.values()].sort((left, right) => left.slot.localeCompare(right.slot));
  }, [data]);

  return (
    <>
      <SectionHeader
        title="Personaje"
        description="Hoja del Titan actual: progreso, atributos, ritmo de mejora y retos que empujan la siguiente subida."
        actions={
          <>
            <Link className="primary-button" to="/activities/new">
              Registrar hazana
            </Link>
            <Link className="ghost-button" to="/history">
              Abrir historial
            </Link>
          </>
        }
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
                  <span className="eyebrow">{roleSummary.title}</span>
                  <h2>{data.character.name}</h2>
                  <p className="muted">
                    {user?.displayName ?? 'Jugador'} | {getRoleLabel(user?.roleKey)} | etapa {data.character.avatarStage}
                  </p>
                <div className="inline-actions">
                  <StatusBadge tone="approved">Nivel {data.character.level}</StatusBadge>
                  <StatusBadge tone={challengeSummary.closeToComplete ? 'pending' : 'completed'}>
                    {challengeSummary.closeToComplete
                      ? `${challengeSummary.closeToComplete} retos calientes`
                      : 'ritmo estable'}
                  </StatusBadge>
                  <StatusBadge tone="adjusted">loop con {counterpartName}</StatusBadge>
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

              <div className="character-hero-notes">
                <div className="panel character-note-card">
                  <span className="eyebrow">Circuito principal</span>
                  <strong>{roleSummary.loop}</strong>
                  <p className="muted">{roleSummary.duel}</p>
                </div>
                <div className="panel character-note-card">
                  <span className="eyebrow">Atributo dominante</span>
                  <strong>{statInsights?.strongest.label ?? 'Sin datos'}</strong>
                  <p className="muted">
                    {statInsights
                      ? `Tu punto mas alto ahora mismo es ${statInsights.strongest.label.toLowerCase()} (${statInsights.strongest.value}).`
                      : 'Sin lectura disponible.'}
                  </p>
                </div>
              </div>
            </div>

            {characterFullBody ? (
              <div className="character-fullbody-card">
                <img className="character-fullbody-image" src={characterFullBody} alt={data.character.name} />
              </div>
            ) : null}
          </section>

          <section className="page-summary-grid">
            <MetricCard
              variant="card"
              label="XP total"
              value={data.character.totalXp}
              description={`Siguiente hito: ${levelSummary?.nextLevelXp ?? 100} XP`}
            />
            <MetricCard
              variant="card"
              label="Retos activos"
              value={challengeSummary.active}
              description={`${challengeSummary.closeToComplete} cerca de cerrar`}
            />
            <MetricCard
              variant="card"
              label="Reto prioritario"
              value={closestChallenge?.challenge.title ?? 'Sin urgencia'}
              description={
                closestChallenge
                  ? `${Math.round(closestChallenge.ratio * 100)}% completado | bonus ${closestChallenge.challenge.bonusStatType}`
                  : 'No hay un reto especialmente caliente ahora mismo'
              }
            />
            <MetricCard
              variant="card"
              label="Atributo dominante"
              value={statInsights?.strongest.label ?? 'Sin datos'}
              description={statInsights ? `${statInsights.strongest.value} puntos actuales` : 'Sin lectura disponible'}
            />
            <MetricCard
              variant="card"
              label="A vigilar"
              value={statInsights?.weakest.label ?? 'Sin datos'}
              description={statInsights ? `${statInsights.weakest.value} puntos actuales` : 'Sin lectura disponible'}
            />
            <MetricCard
              variant="card"
              label="Cosmeticos"
              value={data.character.cosmetics.length}
              description={data.character.cosmetics.length ? 'Desbloqueos activos del personaje' : 'Aun no hay desbloqueos'}
            />
          </section>

          <section className="panel character-panel">
            <div className="dashboard-section-header">
              <div>
                <h2>Progreso visual</h2>
                <p className="muted">Etapa actual del avatar, siguiente hito visible y lectura de carga visual del personaje.</p>
              </div>
              <StatusBadge tone="completed">Etapa {data.character.avatarStage}</StatusBadge>
            </div>
            <div className="character-progression-grid">
              <MetricCard
                variant="card"
                label="Etapa visual"
                value={data.character.avatarStage}
                description="Estado actual del avatar dentro del MVP"
              />
              <MetricCard
                variant="card"
                label="Siguiente hito"
                value={levelSummary ? `${levelSummary.xpToNextLevel} XP` : 'Sin datos'}
                description={levelSummary ? `Objetivo inmediato: nivel ${data.character.level + 1}` : 'Sin lectura disponible'}
              />
              <MetricCard
                variant="card"
                label="Cosmeticos activos"
                value={data.character.cosmetics.length}
                description={data.character.cosmetics.length ? 'Desbloqueos visibles del personaje' : 'Todavia no hay cosmeticos activos'}
              />
              <MetricCard
                variant="card"
                label="Palanca recomendada"
                value={closestChallenge?.challenge.bonusStatType ?? statInsights?.weakest.label ?? 'Sin foco'}
                description={
                  closestChallenge
                    ? `El reto "${closestChallenge.challenge.title}" esta mas cerca de cerrarse.`
                    : statInsights
                      ? `Tu margen mayor ahora mismo esta en ${statInsights.weakest.label.toLowerCase()}.`
                      : 'Sin lectura disponible'
                }
              />
            </div>
            <div className="character-loadout-grid">
              {cosmeticLoadout.length ? (
                cosmeticLoadout.map((slot) => (
                  <article className="panel character-loadout-card" key={slot.slot}>
                    <span className="eyebrow">Slot {slot.slot}</span>
                    <strong>{slot.equipped[0] ?? 'Sin equipar'}</strong>
                    <p className="muted">
                      {slot.stored.length
                        ? `${slot.stored.length} variantes adicionales en inventario`
                        : 'No hay variantes adicionales guardadas'}
                    </p>
                    <div className="character-cosmetic-list">
                      {slot.equipped.map((cosmeticKey) => (
                        <StatusBadge key={`${slot.slot}-${cosmeticKey}`} tone="approved">
                          equipado: {cosmeticKey}
                        </StatusBadge>
                      ))}
                      {slot.stored.map((cosmeticKey) => (
                        <StatusBadge key={`${slot.slot}-${cosmeticKey}`} tone="neutral">
                          guardado: {cosmeticKey}
                        </StatusBadge>
                      ))}
                    </div>
                  </article>
                ))
              ) : (
                <span className="muted">Todavia no hay cosmeticos desbloqueados para mostrar.</span>
              )}
            </div>
          </section>

          <section className="character-quick-links">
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

          <div className="grid two-columns">
            <section className="panel character-panel">
              <div className="dashboard-section-header">
                <div>
                  <h2>Atributos</h2>
                  <p className="muted">Lectura rapida del estado actual y del margen de mejora del personaje.</p>
                </div>
              </div>
              <div className="grid stats">
                <StatBar label="Fisico" value={data.character.physicalStat} variant="physical" description="Fuerza y potencia aplicada" />
                <StatBar label="Resistencia" value={data.character.enduranceStat} variant="endurance" description="Capacidad de sostener el esfuerzo" />
                <StatBar label="Inteligencia" value={data.character.intelligenceStat} variant="intelligence" description="Aprendizaje y estudio" />
                <StatBar label="Disciplina" value={data.character.disciplineStat} variant="discipline" description="Constancia y habitos" />
              </div>
            </section>

            <section className="panel character-panel">
              <div className="dashboard-section-header">
                <div>
                  <h2>Lectura tactica</h2>
                  <p className="muted">Resumen corto del momento actual del Titan dentro del bucle del MVP.</p>
                </div>
              </div>
              <div className="detail-list">
                <MetricCard
                  variant="card"
                  label="Subida siguiente"
                  value={levelSummary ? `${levelSummary.xpToNextLevel} XP` : 'Sin datos'}
                  description={levelSummary ? `Objetivo inmediato: nivel ${data.character.level + 1}` : 'Sin lectura disponible'}
                />
                <MetricCard
                  variant="card"
                  label="Retos completados"
                  value={challengeSummary.completed}
                  description="Objetivos ya cerrados en este ciclo"
                />
                <MetricCard
                  variant="card"
                  label="Reto mas caliente"
                  value={closestChallenge?.challenge.title ?? 'Sin foco inmediato'}
                  description={
                    closestChallenge
                      ? `${Math.round(closestChallenge.ratio * 100)}% completado | bonus ${closestChallenge.challenge.bonusStatXp} XP`
                      : 'No hay ningun reto a punto de cerrarse'
                  }
                />
                <MetricCard
                  variant="card"
                  label="Cosmeticos desbloqueados"
                  value={data.character.cosmetics.length}
                  description={
                    data.character.cosmetics.length
                      ? data.character.cosmetics.map((cosmetic) => cosmetic.cosmeticKey).join(', ')
                      : 'Todavia no hay cosmeticos desbloqueados.'
                  }
                />
              </div>
            </section>
          </div>

          <section className="panel character-panel">
            <div className="dashboard-section-header">
              <div>
                <h2>Retos activos</h2>
                <p className="muted">Objetivos que empujan nivel, stats y ritmo del personaje.</p>
              </div>
              <StatusBadge tone={challengeSummary.closeToComplete ? 'pending' : 'completed'}>
                {challengeSummary.closeToComplete
                  ? `${challengeSummary.closeToComplete} a punto`
                  : `${challengeSummary.active} en marcha`}
              </StatusBadge>
            </div>
            {data.challenges.length ? (
              <div className="character-challenge-list">
                {data.challenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    progress={data.progress.find((item) => item.challengeId === challenge.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="No hay retos activos." description="El seed de demo deberia mostrar retos semanales en esta zona." />
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
