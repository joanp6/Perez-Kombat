import { FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { MetricCard } from '../components/MetricCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBadge } from '../components/StatusBadge';
import { getCounterpartName, getIntensityLabel } from '../features/shared/uiCopy';
import { api } from '../services/api';
import type { Intensity, RoleKey } from '../types/api';
import { getStoredUser } from '../utils/auth';

const presets = [
  { category: 'cardio', type: 'bici', amountUnit: 'minutes' },
  { category: 'cardio', type: 'correr', amountUnit: 'minutes' },
  { category: 'strength', type: 'gym', amountUnit: 'minutes' },
  { category: 'study', type: 'estudio', amountUnit: 'minutes' },
  { category: 'study', type: 'lectura', amountUnit: 'minutes' },
  { category: 'habit', type: 'rutina', amountUnit: 'minutes' },
  { category: 'free', type: 'libre', amountUnit: 'minutes' }
] as const;

function getApiErrorMessage(err: unknown, fallback: string) {
  if (!(err instanceof Error)) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(err.message) as { message?: string };
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Non-JSON errors keep their original message.
  }

  return err.message || fallback;
}

function getValidationHint(roleKey?: RoleKey | null) {
  switch (roleKey) {
    case 'small':
      return 'Como Josep, lo normal es que Joan vea esta actividad en su cola de validaciones.';
    case 'middle':
      return 'Como Joan, lo normal es que Josep vea esta actividad en su cola de validaciones.';
    default:
      return 'La actividad seguira el flujo normal del MVP segun el rol que la haya creado.';
  }
}

function getSuggestedPresets(roleKey?: RoleKey | null) {
  const preferredKeys =
    roleKey === 'small'
      ? ['cardio:bici', 'habit:rutina', 'free:libre']
      : roleKey === 'middle'
        ? ['study:estudio', 'cardio:correr', 'free:libre']
        : ['cardio:bici', 'study:estudio', 'free:libre'];

  return preferredKeys
    .map((key) => {
      const [category, type] = key.split(':');
      return presets.find((preset) => preset.category === category && preset.type === type) ?? null;
    })
    .filter((preset): preset is (typeof presets)[number] => Boolean(preset));
}

function getReviewerLabel(roleKey?: RoleKey | null) {
  return getCounterpartName(roleKey);
}

function getPresetFitMessage(roleKey: RoleKey | undefined, category: string, isFreeSelection: boolean) {
  if (isFreeSelection) {
    return 'Usa libre solo cuando el preset estructurado no represente bien lo que has hecho. Entrara por adjust.';
  }

  if (roleKey === 'small' && (category === 'cardio' || category === 'habit')) {
    return 'Encaja muy bien con el circuito rapido de Josep: registro claro, validacion rapida y progreso visible.';
  }

  if (roleKey === 'middle' && (category === 'study' || category === 'cardio')) {
    return 'Encaja muy bien con el circuito de Joan: actividad facil de leer y de validar por Josep.';
  }

  return 'El preset es valido para el MVP. Si el contexto no cabe bien aqui, mejor usa libre con una descripcion clara.';
}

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
  const [submitting, setSubmitting] = useState(false);
  const user = getStoredUser();

  const generatedTitle = useMemo(() => `${type} ${amountValue} ${amountUnit}`.trim(), [type, amountValue, amountUnit]);
  const isFreeSelection = category === 'free';
  const validationHint = getValidationHint(user?.roleKey);
  const suggestedPresets = useMemo(() => getSuggestedPresets(user?.roleKey), [user?.roleKey]);
  const reviewerLabel = getReviewerLabel(user?.roleKey);
  const presetFitMessage = getPresetFitMessage(user?.roleKey, category, isFreeSelection);

  function syncPreset(nextCategory: string, nextType: string) {
    const found = presets.find((preset) => preset.category === nextCategory && preset.type === nextType);
    if (found) {
      setAmountUnit(found.amountUnit);
    }
  }

  function applyPreset(nextCategory: string, nextType: string) {
    setCategory(nextCategory);
    setType(nextType);
    syncPreset(nextCategory, nextType);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setCreatedMessage(null);
    setSubmitting(true);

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
      setError(getApiErrorMessage(err, 'No se pudo registrar la actividad.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SectionHeader
        title="Registrar actividad"
        description="Formulario principal para crear actividades del MVP sin tocar el contrato real del backend."
        actions={
          <>
            <Link className="primary-button" to="/validations">
              Ver validaciones
            </Link>
            <Link className="ghost-button" to="/history">
              Ver historial
            </Link>
          </>
        }
      />
      {createdMessage ? <FeedbackBanner tone="success">{createdMessage}</FeedbackBanner> : null}
      {error ? <FeedbackBanner tone="error">{error}</FeedbackBanner> : null}
      {!error ? <FeedbackBanner tone="info">{validationHint}</FeedbackBanner> : null}
      <section className="page-summary-grid">
        <MetricCard
          variant="card"
          label="Tipo actual"
          value={isFreeSelection ? 'Actividad libre' : 'Actividad estructurada'}
          description={isFreeSelection ? 'Se resolvera con ajuste manual' : 'Se resolvera con aprobacion y propuesta automatica'}
        />
        <MetricCard
          variant="card"
          label="Validador probable"
          value={user?.roleKey === 'small' ? 'Joan' : user?.roleKey === 'middle' ? 'Josep' : 'Cola general'}
          description={isFreeSelection ? 'La actividad libre pedira ajuste manual' : 'La estructurada entrara con propuesta'}
        />
        <MetricCard variant="card" label="Titulo generado" value={generatedTitle} description={`${amountValue} ${amountUnit} | intensidad ${getIntensityLabel(intensity)}`} />
        <MetricCard variant="card" label="Fecha seleccionada" value={activityDate} description={`Preset activo ${category}/${type}`} />
      </section>

      <section className="form-flow-preview">
        <article className="panel form-flow-card">
          <span className="eyebrow">Paso 1</span>
          <strong>Tu registras</strong>
          <p className="muted">{generatedTitle} entrara en el backend con fecha {activityDate} e intensidad {getIntensityLabel(intensity).toLowerCase()}.</p>
        </article>
        <article className="panel form-flow-card">
          <span className="eyebrow">Paso 2</span>
          <strong>{reviewerLabel} suele validar</strong>
          <p className="muted">
            {isFreeSelection
              ? `${reviewerLabel} la vera como libre y necesitara ajustar XP manualmente.`
              : `${reviewerLabel} la vera con propuesta automatica lista para approve.`}
          </p>
        </article>
        <article className="panel form-flow-card">
          <span className="eyebrow">Paso 3</span>
          <strong>Confirma el impacto</strong>
          <p className="muted">Despues del cierre, revisa Personaje, Historial y Ranking para ver el progreso aplicado.</p>
        </article>
      </section>

      <div className="grid two-columns form-shell">
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <div className="form-panel-header">
            <div>
              <span className="eyebrow">Alta de actividad</span>
              <h2>{generatedTitle}</h2>
              <p className="muted">Selecciona el preset, ajusta los datos base y deja un comentario si aporta contexto.</p>
            </div>
            <div className="inline-actions">
              <StatusBadge tone={isFreeSelection ? 'adjusted' : 'approved'}>
                {isFreeSelection ? 'libre' : 'estructurada'}
              </StatusBadge>
              <StatusBadge tone={isFreeSelection ? 'pending' : 'completed'}>
                {isFreeSelection ? 'requiere ajuste' : 'propone XP automatico'}
              </StatusBadge>
            </div>
          </div>

          <section className="form-section">
            <div className="form-section-heading">
              <span className="eyebrow">0. Accesos rapidos</span>
              <strong>Presets utiles para este usuario</strong>
            </div>
            <div className="form-preset-strip">
              {suggestedPresets.map((preset) => {
                const isActive = category === preset.category && type === preset.type;

                return (
                  <button
                    key={`${preset.category}:${preset.type}`}
                    className={`preset-chip${isActive ? ' active' : ''}`}
                    type="button"
                    onClick={() => applyPreset(preset.category, preset.type)}
                  >
                    {preset.category} / {preset.type}
                  </button>
                );
              })}
            </div>
            <p className="muted">
              Puedes usar estos atajos y luego ajustar intensidad, cantidad y comentario sin salir del flujo.
            </p>
          </section>

          <section className="form-section">
            <div className="form-section-heading">
              <span className="eyebrow">1. Tipo de actividad</span>
              <strong>Preset y naturaleza del alta</strong>
            </div>
            <div className="form-grid">
              <label>
                Categoria y tipo
                <select
                  value={`${category}:${type}`}
                  onChange={(event) => {
                    const [nextCategory, nextType] = event.target.value.split(':');
                    applyPreset(nextCategory, nextType);
                  }}
                >
                  {presets.map((preset) => (
                    <option key={`${preset.category}:${preset.type}`} value={`${preset.category}:${preset.type}`}>
                      {preset.category} / {preset.type}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  Usa `free / libre` cuando no encaje en una actividad estructurada del MVP.
                </span>
              </label>
              <label>
                Intensidad
                <select value={intensity} onChange={(event) => setIntensity(event.target.value as Intensity)}>
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                </select>
                <span className="field-hint">La intensidad forma parte del payload canonico aunque el MVP no cambie reglas por ella.</span>
              </label>
            </div>
            <div className="panel form-inline-note">
              <span className="eyebrow">Lectura rapida del preset</span>
              <strong>{presetFitMessage}</strong>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-heading">
              <span className="eyebrow">2. Datos base</span>
              <strong>Cantidad, unidad y fecha</strong>
            </div>
            <div className="form-grid">
              <label>
                Cantidad
                <input type="number" min="1" value={amountValue} onChange={(event) => setAmountValue(Number(event.target.value))} />
                <span className="field-hint">Usa un valor simple y realista para la demo.</span>
              </label>
              <label>
                Unidad fija
                <input className="readonly-input" value={amountUnit} readOnly />
                <span className="field-hint">Se envia en el payload, pero en esta demo queda fijada por el preset para evitar ruido en el alta.</span>
              </label>
              <label>
                Fecha de actividad
                <input type="date" value={activityDate} onChange={(event) => setActivityDate(event.target.value)} />
                <span className="field-hint">Se usa para historial y calculo de retos activos.</span>
              </label>
              <label>
                Titulo autogenerado
                <input className="readonly-input" value={generatedTitle} readOnly />
                <span className="field-hint">Se deriva de tipo, cantidad y unidad para mantener el alta rapida.</span>
              </label>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-heading">
              <span className="eyebrow">3. Contexto opcional</span>
              <strong>Comentario visible para validacion</strong>
            </div>
            <label>
              Comentario opcional
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
              <span className="field-hint">Anade contexto si puede ayudar al validador a entender mejor la actividad.</span>
            </label>
          </section>

          <div className="form-actions">
            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting ? 'Guardando actividad...' : 'Guardar actividad'}
            </button>
          </div>
        </form>

        <aside className="panel form-sidebar">
          <div className="form-section-heading">
            <span className="eyebrow">Resumen previo</span>
            <strong>Como se registrara esta actividad</strong>
          </div>
          <div className="detail-list">
            <MetricCard
              variant="card"
              label="Titulo final"
              value={generatedTitle}
              description={`${category}/${type}`}
            />
            <MetricCard
              variant="card"
              label="Resolucion esperada"
              value={isFreeSelection ? 'Ajuste manual' : 'Approve con propuesta'}
              description={
                isFreeSelection
                  ? 'La actividad libre quedara pendiente de ajuste manual en Validaciones.'
                  : 'La actividad estructurada se creara con propuesta automatica de XP.'
              }
            />
            <MetricCard
              variant="card"
              label="Payload base"
              value={`${amountValue} ${amountUnit}`}
              description={`Intensidad ${getIntensityLabel(intensity)} | Fecha ${activityDate}`}
            />
          </div>
          <div className="panel form-note">
            <span className="eyebrow">Guia rapida</span>
            <strong>{isFreeSelection ? 'Actividad libre' : 'Actividad estructurada'}</strong>
            <p className="muted">
              {isFreeSelection
                ? 'Utiliza esta opcion cuando no exista un preset estructurado que represente bien la actividad.'
                : 'Mantiene el flujo normal del MVP y deja la propuesta automatica preparada para validacion.'}
            </p>
            <p className="muted">{validationHint}</p>
            <p className="muted">
              Lo normal despues es entrar en Historial o Personaje para seguir el cierre cuando {reviewerLabel} la valide.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
