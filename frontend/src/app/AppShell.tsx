import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { getRoleBadgeLabel, getRoleLabel, getRoleLoopSummary } from '../features/shared/uiCopy';
import { clearSession, getStoredUser } from '../utils/auth';

const navItems = [
  { to: '/', label: 'Arena', description: 'Tu estado y progreso actual', icon: 'AR' },
  { to: '/character', label: 'Personaje', description: 'Perfil, stats y cosmeticos', icon: 'PJ' },
  { to: '/activities/new', label: 'Registrar hazana', description: 'Nueva actividad estructurada o libre', icon: 'RG' },
  { to: '/validations', label: 'Validaciones', description: 'Aprobar, ajustar o rechazar', icon: 'VL' },
  { to: '/history', label: 'Historial', description: 'Registro de batallas cerradas', icon: 'HS' },
  { to: '/ranking', label: 'Ranking', description: 'Tabla de gloria de los Titanes', icon: 'RK' },
];

export function AppShell() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const roleTone =
    user?.roleKey === 'small'
      ? 'approved'
      : user?.roleKey === 'middle'
        ? 'adjusted'
        : user?.roleKey === 'big'
          ? 'pending'
          : 'neutral';

  return (
    <div className="layout">
      <a className="skip-link" href="#app-main">
        Saltar al contenido
      </a>
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link className="brand brand-block" to="/">
            <span className="eyebrow">Perez Kombat</span>
            <strong>PEREZ KOMBAT</strong>
            <span className="muted shell-brand-copy">Que gane el mejor.</span>
          </Link>
          <div className="user-card shell-user-card">
            <div className="shell-user-copy">
              <span className="eyebrow">Luchador activo</span>
              <strong className="shell-user-name">{user?.displayName ?? 'Invitado'}</strong>
              <span className="shell-user-role">{getRoleLabel(user?.roleKey)}</span>
              <span className="muted shell-user-loop">{getRoleLoopSummary(user?.roleKey)}</span>
            </div>
            <StatusBadge tone={roleTone}>{getRoleBadgeLabel(user?.roleKey)}</StatusBadge>
          </div>
        </div>
        <div className="sidebar-nav">
          <span className="eyebrow">Menu</span>
          <nav aria-label="Navegacion principal" className="shell-nav-list">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <strong className="shell-nav-label">
                  <span className="shell-nav-icon">{item.icon}</span>
                  {item.label}
                </strong>
                <span>{item.description}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="panel sidebar-note">
            <span className="eyebrow">Demo local</span>
            <strong className="sidebar-note-title">Lista para batalla</strong>
            <p className="muted">reset-demo.bat para volver al estado inicial.</p>
          </div>
          <button
            aria-label="Cerrar sesion y volver al login"
            className="ghost-button sidebar-logout"
            onClick={() => {
              clearSession();
              navigate('/login');
            }}
          >
            Abandonar arena
          </button>
        </div>
      </aside>
      <main className="content" id="app-main" tabIndex={-1}>
        <div className="content-shell">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
