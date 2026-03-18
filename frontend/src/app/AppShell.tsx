import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearSession, getStoredUser } from '../utils/auth';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/activities/new', label: 'Registrar actividad' },
  { to: '/validations', label: 'Validaciones' },
  { to: '/history', label: 'Historial' },
  { to: '/ranking', label: 'Ranking' }
];

export function AppShell() {
  const navigate = useNavigate();
  const user = getStoredUser();

  return (
    <div className="layout">
      <aside className="sidebar">
        <Link className="brand" to="/">
          Perez Kombat
        </Link>
        <div className="user-card">
          <strong>{user?.displayName ?? 'Invitado'}</strong>
          <span>{user?.roleKey ?? 'guest'}</span>
        </div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button
          className="ghost-button"
          onClick={() => {
            clearSession();
            navigate('/login');
          }}
        >
          Cerrar sesion
        </button>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
