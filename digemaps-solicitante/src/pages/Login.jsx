import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/api'
import toast from 'react-hot-toast'
import { Shield, Eye, EyeOff, LogIn } from 'lucide-react'

export default function Login() {
  const [form, setForm]         = useState({ email: '', password: '' })
  const [verPass, setVerPass]   = useState(false)
  const [cargando, setCargando] = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) { toast.error('Completa todos los campos'); return }
    setCargando(true)
    try {
      const { data } = await authService.login(form)
      if (!['solicitante'].includes(data.usuario.rol)) {
        toast.error('Este portal es exclusivo para solicitantes')
        return
      }
      login(data.token, data.usuario)
      toast.success(`Bienvenido, ${data.usuario.nombre.split(' ')[0]}`)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Credenciales incorrectas')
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
        <div style={{ width: '100%', maxWidth: 420 }}>
          <div className="card" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div style={{ width: 56, height: 56, background: 'var(--accent)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'white' }}>
                <Shield size={26} />
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--accent)', marginBottom: 6 }}>
                Portal de Solicitudes
              </h1>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Ingresa con tu cuenta para gestionar tus trámites
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Correo electrónico</label>
                <input className="input" type="email" placeholder="tu@correo.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña</label>
                <div style={{ position: 'relative' }}>
                  <input className="input" type={verPass ? 'text' : 'password'}
                    placeholder="••••••••" style={{ paddingRight: 40 }}
                    value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                  <button type="button" onClick={() => setVerPass(v => !v)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                    {verPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={cargando}>
                {cargando ? <><div className="spinner" style={{ borderTopColor: 'white' }} />Iniciando...</> : <><LogIn size={16} />Iniciar sesión</>}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--text-secondary)' }}>
              ¿No tienes cuenta?{' '}
              <Link to="/registro" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
                Regístrate aquí
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}