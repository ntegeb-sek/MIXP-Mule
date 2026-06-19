import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const navItems = [
  { to: '/',        label: 'Dashboard',        icon: '📊', roles: ['admin','expert','freelancer'] },
  { to: '/clinics', label: 'Leads & Clinics',   icon: '🏥', roles: ['admin','expert','freelancer'] },
  { to: '/social',  label: 'Social Checklist',  icon: '📱', roles: ['admin','expert','freelancer'] },
  { to: '/team',    label: 'Team & Freelancers', icon: '👥', roles: ['admin','expert'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() { logout(); navigate('/login'); }

  const filtered = navItems.filter(n => n.roles.includes(user?.role));

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="logo">🦷 MULE CRM</div>
          <div className="sub">MIXP powered by MediCloudOne</div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">Navigation</div>
          {filtered.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <span className="icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <div className="name">{user?.name?.split(' ')[0]}</div>
              <div className="role">{user?.role}</div>
            </div>
            <button className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
          </div>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <span className="topbar-title">Uganda Lead Engine</span>
          <div className="topbar-right">
            <span className="partner-tag">MIXP + MediCloudOne</span>
          </div>
        </div>
        <div className="page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
