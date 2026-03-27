import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { MetricCard } from '../components/MetricCard';
import { api } from '../services/api';
import { getRoleLabel } from '../features/shared/uiCopy';
import { saveSession } from '../utils/auth';
import { getCharacterBust } from '../features/shared/characterArt';
import type { RoleKey } from '../types/api';

interface Preset {
  username: string;
  password: string;
  label: string;
  roleKey: RoleKey;
  passwordHint: string;
}

const presets: Preset[] = [
  { username: 'Josep', password: 'Silver', label: 'Titan Josep', roleKey: 'small', passwordHint: 'Silver' },
  { username: 'Joan', password: 'Sklen', label: 'Titan Joan', roleKey: 'middle', passwordHint: 'Sklen' },
  { username: 'big', password: 'big123', label: 'Titan Kevin', roleKey: 'big', passwordHint: 'big123' },
];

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

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('Josep');
  const [password, setPassword] = useState('Silver');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const selectedPreset = presets.find((preset) => preset.username === username) ?? presets[0];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const session = await api.login(username, password);
      saveSession(session);
      navigate('/');
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo iniciar sesion.'));
    } finally {
      setLoading(false);
    }
  }

  function selectPreset(preset: Preset) {
    setUsername(preset.username);
    setPassword(preset.password);
  }

  function getPresetInitial(label: string) {
    return label.replace('Titan ', '').trim().charAt(0).toUpperCase();
  }

  return (
    <div className="auth-shell">
      <form className="auth-card auth-login-card" onSubmit={handleSubmit}>
        <div className="auth-login-header">
          <h1 className="auth-login-title">PEREZ KOMBAT</h1>
          <p className="muted auth-login-subtitle">Elige a Josep o Joan y entra en el bucle principal del MVP</p>
        </div>

        <div className="auth-preset-grid">
          {presets.map((preset) => {
            const isSelected = username === preset.username;
            const bustSrc = getCharacterBust(preset.roleKey);

            return (
              <button
                key={preset.username}
                className={`panel auth-preset-card${isSelected ? ' selected' : ''}`}
                onClick={() => selectPreset(preset)}
                type="button"
              >
                {bustSrc ? (
                  <img
                    className={`auth-preset-image${isSelected ? ' selected' : ''}`}
                    src={bustSrc}
                    alt={preset.label}
                  />
                ) : (
                  <div className="auth-preset-placeholder">
                    {getPresetInitial(preset.label)}
                  </div>
                )}

                <span className="auth-preset-name">{preset.label}</span>
                <span className="eyebrow auth-preset-role">{getRoleLabel(preset.roleKey)}</span>
                <span className="muted auth-preset-password">pw: {preset.passwordHint}</span>
              </button>
            );
          })}
        </div>

        <div className="auth-login-summary">
          <MetricCard
            variant="card"
            label="Titan seleccionado"
            value={selectedPreset.label}
            description={getRoleLabel(selectedPreset.roleKey)}
          />
          <MetricCard
            variant="card"
            label="Usuario demo"
            value={selectedPreset.username}
            description={`Password demo: ${selectedPreset.passwordHint}`}
          />
          <MetricCard
            variant="card"
            label="Circuito principal"
            value={selectedPreset.roleKey === 'small' ? 'Josep valida a Joan' : selectedPreset.roleKey === 'middle' ? 'Joan valida a Josep' : 'Kevin queda fuera de foco'}
            description="La app v2 ahora prioriza la experiencia entre Josep y Joan"
          />
        </div>

        {!error ? (
          <FeedbackBanner tone="info">
            {selectedPreset.roleKey === 'small'
              ? 'Entraras como Josep. Lo normal sera registrar y despues revisar lo que haga Joan.'
              : selectedPreset.roleKey === 'middle'
                ? 'Entraras como Joan. Lo normal sera registrar y despues revisar lo que haga Josep.'
                : 'Kevin queda disponible, pero el foco actual de la app esta en Josep y Joan.'}
          </FeedbackBanner>
        ) : null}

        <div className="auth-login-form">
          <label>
            <span className="auth-login-label">Usuario</span>
            <input className="readonly-input" type="text" value={selectedPreset.username} readOnly />
          </label>
          <label>
            <span className="auth-login-label">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>

        {error ? (
          <p className="auth-login-error">{error}</p>
        ) : null}

        <button
          className="primary-button auth-login-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Entrando...' : 'Entrar a la arena'}
        </button>
      </form>
    </div>
  );
}
