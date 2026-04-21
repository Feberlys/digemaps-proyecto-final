import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/api'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, FileText, Building2, Users, ClipboardCheck,
  FolderOpen, Award, Settings, LogOut, ChevronRight, Shield
} from 'lucide-react'
import './Sidebar.css'

const NAV = [
  { to: '/',               icon: LayoutDashboard, label: 'Dashboard',         roles: ['administrador','tecnico_admin','inspector','director_tecnico'] },
  { to: '/tramites',       icon: FileText,         label: 'Trámites',          roles: ['administrador','tecnico_admin','inspector','director_tecnico'] },
  { to: '/farmacias',      icon: Building2,        label: 'Farmacias',         roles: ['administrador','tecnico_admin'] },
  { to: '/inspecciones',   icon: ClipboardCheck,   label: 'Inspecciones',      roles: ['administrador','tecnico_admin','inspector'] },
  { to: '/documentos',     icon: FolderOpen,       label: 'Expedientes',       roles: ['administrador','tecnico_admin'] },
  { to: '/certificados',   icon: Award,            label: 'Certificados',      roles: ['administrador','tecnico_admin'] },
  { to: '/usuarios',       icon: Users,            label: 'Usuarios',          roles: ['administrador'] },
  { to: '/catalogos',      icon: Settings,         label: 'Catálogos',         roles: ['administrador'] },
]

const ROL_LABEL = {
  administrador:    'Administrador',
  tecnico_admin:    'Técnico Administrativo',
  inspector:        'Inspector',
  director_tecnico: 'Director Técnico',
  solicitante:      'Solicitante',
}

export default function Sidebar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await authService.logout() } catch (_) {}
    logout()
    navigate('/login')
    toast.success('Sesión cerrada')
  }

  const navFiltrado = NAV.filter(n => n.roles.includes(usuario?.rol))

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Shield size={20} />
        </div>
        <div>
          <div className="sidebar-logo-title">DIGEMAPS</div>
          <div className="sidebar-logo-sub">Panel Administrativo</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {navFiltrado.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={16} />
            <span>{label}</span>
            <ChevronRight size={12} className="sidebar-link-arrow" />
          </NavLink>
        ))}
      </nav>

      {/* Usuario */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {usuario?.nombre?.charAt(0).toUpperCase()}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{usuario?.nombre}</div>
            <div className="sidebar-user-rol">{ROL_LABEL[usuario?.rol]}</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Cerrar sesión">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  )
}
