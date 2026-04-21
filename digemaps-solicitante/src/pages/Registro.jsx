import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/api'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Shield, UserPlus, Eye, EyeOff } from 'lucide-react'

export default function Registro() {
  const [form, setForm]         = useState({ nombre_completo: '', email: '', password: '', confirmar: '' })
  const [verPass, setVerPass]   = useState(false)
  const [cargando, setCargando] = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nombre_completo || !form.email || !form.password) {
      toast.error('Completa todos los campos'); return
    }
    if (form.password.length < 8) {
      toast.error('La contraseña debe tener al menos 8 caracteres'); return
    }
    if (form.password !== form.confirmar) {
      toast.error('Las contraseñas no coinciden'); return
    }
    setCargando(true)
    try {
      await api.post('/usuarios/registro', {
        nombre_completo: form.nombre_completo,
        email:           form.email,
        password:        form.password,
        rol:             'solicitante',
      })
      const { data } = await authService.login({ email: form.email, password: form.password })
      login(data.token, data.usuario)
      toast.success('¡Cuenta creada exitosamente!')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al crear la cuenta')
    } finally { setCargando(false) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: 'var(--accent)', color: 'white', padding: '12px 32px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <Shield size={20} />
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 14, letterSpacing: 1 }}>DIGEMAPS</div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>Ministerio de Salud Pública · República Dominicana</div>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'linear-gradient(135deg, #f4f6f9 0%, #e8f4fd 100%)' }}>
        <div style={{ width: '100%', maxWidth: 460 }}>
          <div className="card" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ width: 52, height: 52, background: 'var(--accent)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: 'white' }}>
                <UserPlus size={24} />
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, color: 'var(--accent)', marginBottom: 4 }}>
                Crear cuenta
              </h1>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Regístrate para solicitar habilitación de farmacia
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Nombre completo *</label>
                <input className="input" value={form.nombre_completo}
                  onChange={e => set('nombre_completo', e.target.value)}
                  placeholder="Ej: Juan Carlos Méndez" />
              </div>
              <div className="form-group">
                <label className="form-label">Correo electrónico *</label>
                <input className="input" type="email" value={form.email}
                  onChange={e => set('email', e.target.value)}
                  placeholder="tu@correo.com" />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Contraseña *</label>
                  <div style={{ position: 'relative' }}>
                    <input className="input" type={verPass ? 'text' : 'password'}
                      value={form.password} onChange={e => set('password', e.target.value)}
                      placeholder="Mín. 8 caracteres" style={{ paddingRight: 40 }} />
                    <button type="button" onClick={() => setVerPass(v => !v)}
                      style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                      {verPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Confirmar contraseña *</label>
                  <input className="input" type="password" value={form.confirmar}
                    onChange={e => set('confirmar', e.target.value)}
                    placeholder="Repite la contraseña"
                    style={{ borderColor: form.confirmar && form.password !== form.confirmar ? 'var(--danger)' : '' }} />
                </div>
              </div>

              <div className="alert alert-info">
                <Shield size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Tu información está protegida conforme a la normativa de la República Dominicana.</span>
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={cargando}>
                {cargando ? <><div className="spinner" style={{ borderTopColor: 'white' }} />Creando...</> : <><UserPlus size={16} />Crear cuenta</>}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--text-secondary)' }}>
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
                Iniciar sesión
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}