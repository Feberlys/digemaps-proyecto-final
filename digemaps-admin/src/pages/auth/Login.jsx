import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/api'
import toast from 'react-hot-toast'
import { Shield, Eye, EyeOff, LogIn } from 'lucide-react'
import './Login.css'

export default function Login() {
  const [form, setForm]         = useState({ email: '', password: '' })
  const [verPass, setVerPass]   = useState(false)
  const [cargando, setCargando] = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      toast.error('Completa todos los campos')
      return
    }
    setCargando(true)
    try {
      const { data } = await authService.login(form)
      login(data.token, data.usuario)
      toast.success(`Bienvenido, ${data.usuario.nombre.split(' ')[0]}`)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Credenciales incorrectas')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login-page">
      {/* Fondo decorativo */}
      <div className="login-bg">
        <div className="login-bg-grid" />
        <div className="login-bg-glow" />
      </div>

      <div className="login-card">
        {/* Header */}
        <div className="login-header">
          <div className="login-icon">
            <Shield size={28} />
          </div>
          <h1 className="login-title">DIGEMAPS</h1>
          <p className="login-subtitle">Panel Administrativo — Sistema de Farmacias</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label className="form-label">Correo electrónico</label>
            <input
              type="email"
              className="input"
              placeholder="usuario@digemaps.gob.do"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className="login-pass-wrap">
              <input
                type={verPass ? 'text' : 'password'}
                className="input"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-pass-toggle"
                onClick={() => setVerPass(v => !v)}
              >
                {verPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg login-submit"
            disabled={cargando}
          >
            {cargando
              ? <><div className="spinner" /> Iniciando sesión...</>
              : <><LogIn size={16} /> Iniciar sesión</>
            }
          </button>
        </form>

        <p className="login-footer">
          Ministerio de Salud Pública · República Dominicana
        </p>
      </div>
    </div>
  )
}
