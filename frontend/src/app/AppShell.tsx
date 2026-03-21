import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { clearSession, getStoredUser } from '../utils/auth';

const navItems = [
  { to: '/', label: 'Dashboard', description: 'Resumen principal y estado actual' },
  { to: '/activities/new', label: 'Registrar actividad', description: 'Nueva actividad estructurada o libre' },
  { to: '/validations', label: 'Validaciones', description: 'Cola pendiente para aprobar, ajustar o rechazar' },
  { to: '/history', label: 'Historial', description: 'Actividad cerrada con resultado final' },
  { to: '/ranking', label: 'Ranking', description: 'Comparativa actual por nivel, XP y stats' }
];

export function AppShell() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const roleTone = user?.roleKey === 'small' ? 'approved' : user?.roleKey === 'middle' ? 'adjusted' : user?.roleKey === 'big' ? 'pending' : 'neutral';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link className="brand brand-block" to="/">
            <span className="eyebrow">Perez-Kombat v2</span>
            <strong>Perez Kombat</strong>
            <span className="muted">MVP estable para demo local y evolucion visual.</span>
          </Link>
          <div className="user-card shell-user-card">
            <div className="shell-user-copy">
              <span className="eyebrow">Sesion activa</span>
              <strong>{user?.displayName ?? 'Invitado'}</strong>
              <span>{user?.username ? `@${user.username}` : 'guest'}</span>
            </div>
            <StatusBadge tone={roleTone}>{user?.roleKey ?? 'guest'}</StatusBadge>
          </div>
        </div>
        <div className="sidebar-nav">
          <span className="eyebrow">Navegacion</span>
          <nav>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="panel sidebar-note">
            <span className="eyebrow">Estado actual</span>
            <strong>Demo local lista</strong>
            <p className="muted">Usa reset-demo.bat si necesitas volver al seed inicial antes de otra prueba.</p>
          </div>
          <button
            className="ghost-button sidebar-logout"
            onClick={() => {
              clearSession();
              navigate('/login');
            }}
          >
            Cerrar sesion
          </button>
        </div>
      </aside>
      <main className="content">
        <div className="content-shell">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
