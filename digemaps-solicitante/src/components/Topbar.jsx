import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/api'
import toast from 'react-hot-toast'
import { Shield, LogOut, FileText, Home } from 'lucide-react'

export default function Topbar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await authService.logout() } catch (_) {}
    logout()
    navigate('/login')
    toast.success('Sesión cerrada')
  }

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="topbar-brand-icon">
          <Shield size={18} />
        </div>
        <div>
          <div className="topbar-brand-name">DIGEMAPS</div>
          <div className="topbar-brand-sub">Portal de Solicitudes</div>
        </div>
      </div>

      <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Link to="/" className="btn btn-ghost btn-sm">
          <Home size={14} /> Inicio
        </Link>
        <Link to="/mis-tramites" className="btn btn-ghost btn-sm">
          <FileText size={14} /> Mis trámites
        </Link>
      </nav>

      <div className="topbar-user">
        <div style={{ textAlign: 'right' }}>
          <div className="topbar-user-name">{usuario?.nombre}</div>
          <div className="topbar-user-rol">Solicitante</div>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Cerrar sesión">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  )
}