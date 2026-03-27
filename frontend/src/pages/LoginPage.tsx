import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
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

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('Josep');
  const [password, setPassword] = useState('Silver');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const session = await api.login(username, password);
      saveSession(session);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesion.');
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
          <p className="muted auth-login-subtitle">Elige tu Titan y entra a la arena</p>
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
                <span className="eyebrow auth-preset-role">{preset.roleKey}</span>
                <span className="muted auth-preset-password">pw: {preset.passwordHint}</span>
              </button>
            );
          })}
        </div>

        <div className="auth-login-form">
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
          className="primary-button"
          type="submit"
          disabled={loading}
          style={{ width: '100%', maxWidth: '340px', fontSize: '1rem', letterSpacing: '0.06em' }}
        >
          {loading ? 'Entrando...' : 'Entrar a la arena'}
        </button>
      </form>
    </div>
  );
}
