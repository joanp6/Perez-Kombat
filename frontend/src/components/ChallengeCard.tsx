import { StatusBadge } from './StatusBadge';
import type { Challenge, ChallengeProgress } from '../types/api';

type ChallengeCardProps = {
  challenge: Challenge;
  progress?: ChallengeProgress;
  compact?: boolean;
};

function getFocusMeta(statType: string) {
  switch (statType.toLowerCase()) {
    case 'physical':
      return { label: 'Fisico', tone: 'approved' as const, fill: 'physical' as const };
    case 'endurance':
      return { label: 'Resistencia', tone: 'completed' as const, fill: 'endurance' as const };
    case 'intelligence':
      return { label: 'Inteligencia', tone: 'neutral' as const, fill: 'intelligence' as const };
    case 'discipline':
      return { label: 'Disciplina', tone: 'pending' as const, fill: 'discipline' as const };
    default:
      return { label: 'Mixto', tone: 'neutral' as const, fill: 'discipline' as const };
  }
}

function getDeadlineLabel(endDate: string) {
  const end = new Date(endDate);
  const today = new Date();
  const diffInMs = end.getTime() - today.getTime();
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24));

  if (Number.isNaN(diffInDays)) {
    return 'Sin fecha';
  }

  if (diffInDays <= 0) {
    return 'Cierra hoy';
  }

  if (diffInDays === 1) {
    return 'Cierra en 1 dia';
  }

  return `Cierra en ${diffInDays} dias`;
}

export function ChallengeCard({ challenge, progress, compact = false }: ChallengeCardProps) {
  const focus = getFocusMeta(challenge.bonusStatType);
  const progressValue = progress?.progressValue ?? 0;
  const status = progress?.status ?? 'inprogress';
  const pct = Math.min(100, Math.round((progressValue / challenge.targetValue) * 100));

  return (
    <article className={`challenge-card${compact ? ' compact' : ''}`}>
      <div className="challenge-card-header">
        <div className="challenge-card-copy">
          <strong>{challenge.title}</strong>
          <p className="muted">{challenge.description}</p>
        </div>
        <div className="challenge-card-badges">
          <StatusBadge tone={status}>{status === 'completed' ? 'completado' : 'en curso'}</StatusBadge>
          <StatusBadge tone={focus.tone}>{focus.label}</StatusBadge>
        </div>
      </div>

      <div className="challenge-card-progress">
        <div className="challenge-card-progress-copy">
          <strong>
            {progressValue} / {challenge.targetValue}
          </strong>
          <span className="muted">
            {pct}% completado
          </span>
        </div>
        <div className="stat-bar-track">
          <div className={`stat-bar-fill ${focus.fill}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="challenge-card-meta">
        <span>Categoria: {challenge.category}</span>
        <span>Recompensa: +{challenge.bonusGeneralXp} XP</span>
        <span>+{challenge.bonusStatXp} {focus.label}</span>
        <span>{getDeadlineLabel(challenge.endDate)}</span>
      </div>
    </article>
  );
}
