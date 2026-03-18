import { FormEvent, useMemo, useState } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { api } from '../services/api';
import type { Intensity } from '../types/api';

const presets = [
  { category: 'cardio', type: 'bici', amountUnit: 'minutes' },
  { category: 'cardio', type: 'correr', amountUnit: 'minutes' },
  { category: 'strength', type: 'gym', amountUnit: 'minutes' },
  { category: 'study', type: 'estudio', amountUnit: 'minutes' },
  { category: 'study', type: 'lectura', amountUnit: 'minutes' },
  { category: 'habit', type: 'rutina', amountUnit: 'minutes' },
  { category: 'free', type: 'libre', amountUnit: 'minutes' }
] as const;

export function NewActivityPage() {
  const [category, setCategory] = useState('cardio');
  const [type, setType] = useState('bici');
  const [amountValue, setAmountValue] = useState(60);
  const [amountUnit, setAmountUnit] = useState('minutes');
  const [intensity, setIntensity] = useState<Intensity>('medium');
  const [description, setDescription] = useState('');
  const [activityDate, setActivityDate] = useState(new Date().toISOString().slice(0, 10));
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generatedTitle = useMemo(() => `${type} ${amountValue} ${amountUnit}`.trim(), [type, amountValue, amountUnit]);

  function syncPreset(nextCategory: string, nextType: string) {
    const found = presets.find((preset) => preset.category === nextCategory && preset.type === nextType);
    if (found) {
      setAmountUnit(found.amountUnit);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setCreatedMessage(null);

    try {
      const created = await api.createActivity({
        category,
        type,
        amountValue,
        amountUnit,
        intensity,
        title: generatedTitle,
        description,
        activityDate
      });

      setCreatedMessage(
        created.isFreeActivity
          ? `Actividad #${created.id} creada como libre. Queda pendiente de ajuste manual por validacion.`
          : `Actividad #${created.id} creada con propuesta automatica de ${created.proposedGeneralXp} XP.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la actividad.');
    }
  }

  return (
    <>
      <SectionHeader
        title="Registrar actividad"
        description="La UI simplifica la captura, pero siempre envia el payload canonico del MVP."
      />
      <form className="panel" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Categoria
            <select
              value={`${category}:${type}`}
              onChange={(event) => {
                const [nextCategory, nextType] = event.target.value.split(':');
                setCategory(nextCategory);
                setType(nextType);
                syncPreset(nextCategory, nextType);
              }}
            >
              {presets.map((preset) => (
                <option key={`${preset.category}:${preset.type}`} value={`${preset.category}:${preset.type}`}>
                  {preset.category} / {preset.type}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input type="number" min="1" value={amountValue} onChange={(event) => setAmountValue(Number(event.target.value))} />
          </label>
          <label>
            Unidad
            <input value={amountUnit} onChange={(event) => setAmountUnit(event.target.value)} />
          </label>
          <label>
            Intensidad
            <select value={intensity} onChange={(event) => setIntensity(event.target.value as Intensity)}>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>
          <label>
            Fecha
            <input type="date" value={activityDate} onChange={(event) => setActivityDate(event.target.value)} />
          </label>
          <label>
            Titulo autogenerado
            <input value={generatedTitle} readOnly />
          </label>
        </div>
        <label>
          Comentario opcional
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <div className="form-actions">
          <button className="primary-button" type="submit">
            Guardar actividad
          </button>
        </div>
        {createdMessage ? <p>{createdMessage}</p> : null}
        {error ? <p className="muted">{error}</p> : null}
      </form>
    </>
  );
}
