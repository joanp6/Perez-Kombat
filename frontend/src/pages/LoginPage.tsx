import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { saveSession } from '../utils/auth';
import { SectionHeader } from '../components/SectionHeader';

const presets = [
  { username: 'small', password: 'small123', label: 'Hermano pequeno' },
  { username: 'middle', password: 'middle123', label: 'Hermano mediano' },
  { username: 'big', password: 'big123', label: 'Hermano mayor' }
];

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('small');
  const [password, setPassword] = useState('small123');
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

  return (
    <div className="auth-shell">
      <form className="panel auth-card" onSubmit={handleSubmit}>
        <SectionHeader title="Perez Kombat" description="Login JWT simple para el MVP." />
        <label>
          Usuario
          <select
            value={username}
            onChange={(event) => {
              const nextUsername = event.target.value;
              const preset = presets.find((item) => item.username === nextUsername);
              setUsername(nextUsername);
              if (preset) {
                setPassword(preset.password);
              }
            }}
          >
            {presets.map((preset) => (
              <option key={preset.username} value={preset.username}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Password
          <input value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <div className="panel">
          <strong>Credenciales seed</strong>
          <ul>
            {presets.map((preset) => (
              <li key={preset.username}>
                {preset.username} / {preset.password}
              </li>
            ))}
          </ul>
        </div>
        {error ? <p className="muted">{error}</p> : null}
        <div className="form-actions">
          <button className="primary-button" disabled={loading} type="submit">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
