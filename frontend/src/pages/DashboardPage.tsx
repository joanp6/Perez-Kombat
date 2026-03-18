import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { StatCard } from '../components/StatCard';
import { api } from '../services/api';
import type { Challenge, ChallengeProgress, Character } from '../types/api';

export function DashboardPage() {
  const [character, setCharacter] = useState<Character | null>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [progress, setProgress] = useState<ChallengeProgress[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.character(), api.activeChallenges(), api.challengeProgress()])
      .then(([characterData, challengeData, progressData]) => {
        setCharacter(characterData);
        setChallenges(challengeData);
        setProgress(progressData);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard.'));
  }, []);

  return (
    <>
      <SectionHeader
        title="Progreso"
        description="Vista principal del personaje, retos activos y desbloqueos automaticos del MVP."
      />
      {error ? <p className="muted">{error}</p> : null}
      {character ? (
        <div className="grid stats">
          <StatCard title="Nivel" value={character.level} subtitle={character.name} />
          <StatCard title="XP total" value={character.totalXp} subtitle={`Avatar: ${character.avatarStage}`} />
          <StatCard title="Fisico" value={character.physicalStat} />
          <StatCard title="Resistencia" value={character.enduranceStat} />
          <StatCard title="Inteligencia" value={character.intelligenceStat} />
          <StatCard title="Disciplina" value={character.disciplineStat} />
        </div>
      ) : null}
      <div className="grid two-columns">
        <section className="panel">
          <h2>Retos semanales activos</h2>
          <ul>
            {challenges.map((challenge) => {
              const current = progress.find((item) => item.challengeId === challenge.id);
              return (
                <li key={challenge.id}>
                  <strong>{challenge.title}</strong>
                  <p>{challenge.description}</p>
                  <span className={`badge ${current?.status?.toLowerCase() ?? 'pending'}`}>
                    {current?.progressValue ?? 0} / {challenge.targetValue}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="panel">
          <h2>Cosmeticos desbloqueados</h2>
          {character?.cosmetics.length ? (
            <ul>
              {character.cosmetics.map((cosmetic) => (
                <li key={cosmetic.cosmeticKey}>
                  {cosmetic.cosmeticKey} · {cosmetic.slot}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Todavia no hay cosmeticos desbloqueados.</p>
          )}
        </section>
      </div>
    </>
  );
}
