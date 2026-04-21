import { useState, useEffect } from 'react'
import { usuariosService } from '../../services/api'
import toast from 'react-hot-toast'
import { Users, Plus, X, Shield } from 'lucide-react'

const ROL_LABEL = {
  administrador:    'Administrador',
  tecnico_admin:    'Técnico Administrativo',
  inspector:        'Inspector',
  director_tecnico: 'Director Técnico',
  solicitante:      'Solicitante',
}

const ROL_COLOR = {
  administrador:    'var(--danger)',
  tecnico_admin:    'var(--info)',
  inspector:        'var(--warning)',
  director_tecnico: 'var(--accent)',
  solicitante:      'var(--text-secondary)',
}

export default function UsuariosList() {
  const [usuarios, setUsuarios]   = useState([])
  const [cargando, setCargando]   = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm]           = useState({ nombre_completo: '', email: '', password: '', rol: '' })
  const [guardando, setGuardando] = useState(false)

  const cargar = async () => {
    setCargando(true)
    try {
      const { data } = await usuariosService.listar()
      setUsuarios(data.datos || [])
    } catch (_) {}
    finally { setCargando(false) }
  }

  useEffect(() => { cargar() }, [])

  const handleCrear = async (e) => {
    e.preventDefault()
    if (!form.nombre_completo || !form.email || !form.password || !form.rol) {
      toast.error('Completa todos los campos')
      return
    }
    setGuardando(true)
    try {
      await usuariosService.crear(form)
      toast.success('Usuario creado exitosamente')
      setShowModal(false)
      setForm({ nombre_completo: '', email: '', password: '', rol: '' })
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al crear usuario')
    } finally { setGuardando(false) }
  }

  const toggleActivo = async (usuario) => {
    try {
      await usuariosService.actualizar(usuario.id, { activo: !usuario.activo })
      toast.success(usuario.activo ? 'Usuario desactivado' : 'Usuario activado')
      cargar()
    } catch (_) { toast.error('Error al actualizar usuario') }
  }

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>Usuarios</h1><p>{usuarios.length} usuarios en el sistema</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Nuevo usuario
        </button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {cargando ? <div className="page-loader"><div className="spinner" /></div>
        : usuarios.length === 0 ? (
          <div className="empty-state"><Users size={36} /><p>No hay usuarios registrados</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 30, height: 30, borderRadius: '50%', background: `${ROL_COLOR[u.rol]}20`, border: `1px solid ${ROL_COLOR[u.rol]}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: ROL_COLOR[u.rol], flexShrink: 0 }}>
                          {u.nombre_completo?.charAt(0)}
                        </div>
                        <span style={{ fontWeight: 500 }}>{u.nombre_completo}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{u.email}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 99, fontSize: 11, fontWeight: 600, background: `${ROL_COLOR[u.rol]}15`, color: ROL_COLOR[u.rol], border: `1px solid ${ROL_COLOR[u.rol]}30` }}>
                        <Shield size={9} />
                        {ROL_LABEL[u.rol] || u.rol}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.activo ? 'badge-aprobada' : 'badge-rechazada'}`}>
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleDateString('es-DO') : 'Nunca'}
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.activo ? 'btn-danger' : 'btn-secondary'}`}
                        onClick={() => toggleActivo(u)}
                      >
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal crear usuario */}
      {showModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Nuevo usuario</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCrear}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Nombre completo *</label>
                  <input className="input" value={form.nombre_completo} onChange={e => set('nombre_completo', e.target.value)} placeholder="Ej: María Rodríguez" />
                </div>
                <div className="form-group">
                  <label className="form-label">Correo electrónico *</label>
                  <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="usuario@digemaps.gob.do" />
                </div>
                <div className="form-group">
                  <label className="form-label">Contraseña inicial *</label>
                  <input className="input" type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="Mínimo 8 caracteres" />
                </div>
                <div className="form-group">
                  <label className="form-label">Rol *</label>
                  <select className="select" value={form.rol} onChange={e => set('rol', e.target.value)}>
                    <option value="">Seleccionar rol...</option>
                    {Object.entries(ROL_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? <><div className="spinner" />Creando...</> : 'Crear usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
