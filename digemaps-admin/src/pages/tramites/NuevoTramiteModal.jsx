import { useState, useEffect } from 'react'
import { tramitesService, farmaciasService, propietariosService, directoresService, catalogosService } from '../../services/api'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'

const TIPOS = [
  { valor: 'medida_distancia',    etiqueta: 'Medida de Distancia' },
  { valor: 'apertura',            etiqueta: 'Apertura' },
  { valor: 'traslado',            etiqueta: 'Traslado' },
  { valor: 'renovacion',          etiqueta: 'Renovación' },
  { valor: 'cambio_propietario',  etiqueta: 'Cambio de Propietario' },
  { valor: 'cambio_razon_social', etiqueta: 'Cambio de Razón Social' },
  { valor: 'cambio_actividad',    etiqueta: 'Cambio de Actividad' },
  { valor: 'cambio_nombre',       etiqueta: 'Cambio de Nombre Comercial' },
  { valor: 'cambio_director',     etiqueta: 'Cambio de Director Técnico' },
  { valor: 'nueva_categoria',     etiqueta: 'Nueva Categoría de Producto' },
]

export default function NuevoTramiteModal({ onClose, onCreado }) {
  const [form, setForm]           = useState({ tipo_tramite: '', farmacia_id: '', propietario_id: '', director_tecnico_id: '', notas_observaciones: '' })
  const [actividades, setActividades]   = useState([])
  const [categorias, setCategorias]     = useState([])
  const [selActividades, setSelAct]     = useState([])
  const [selCategorias, setSelCat]      = useState([])
  const [farmacias, setFarmacias]       = useState([])
  const [propietarios, setPropietarios] = useState([])
  const [directores, setDirectores]     = useState([])
  const [guardando, setGuardando]       = useState(false)

  useEffect(() => {
    const cargar = async () => {
      const [fRes, pRes, dRes, aRes, cRes] = await Promise.allSettled([
        farmaciasService.listar({ limit: 100 }),
        propietariosService.listar(),
        directoresService.listar(),
        catalogosService.actividades(),
        catalogosService.categorias(),
      ])
      if (fRes.status === 'fulfilled') setFarmacias(fRes.value.data.datos || [])
      if (pRes.status === 'fulfilled') setPropietarios(pRes.value.data.datos || [])
      if (dRes.status === 'fulfilled') setDirectores(dRes.value.data.datos || [])
      if (aRes.status === 'fulfilled') setActividades(aRes.value.data.datos || [])
      if (cRes.status === 'fulfilled') setCategorias(cRes.value.data.datos || [])
    }
    cargar()
  }, [])

  const toggleAct = (id) => setSelAct(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const toggleCat = (id) => setSelCat(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.tipo_tramite || !form.farmacia_id || !form.propietario_id || !form.director_tecnico_id) {
      toast.error('Completa todos los campos requeridos')
      return
    }
    setGuardando(true)
    try {
      await tramitesService.crear({ ...form, actividades: selActividades, categorias: selCategorias })
      toast.success('Trámite registrado exitosamente')
      onCreado()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al crear el trámite')
    } finally { setGuardando(false) }
  }

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <h2 className="modal-title">Nuevo Trámite — FO-FA-01</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            <div className="form-group">
              <label className="form-label">Tipo de solicitud *</label>
              <select className="select" value={form.tipo_tramite} onChange={e => set('tipo_tramite', e.target.value)} required>
                <option value="">Seleccionar...</option>
                {TIPOS.map(t => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
              </select>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Farmacia *</label>
                <select className="select" value={form.farmacia_id} onChange={e => set('farmacia_id', e.target.value)} required>
                  <option value="">Seleccionar...</option>
                  {farmacias.map(f => <option key={f.id} value={f.id}>{f.nombre_comercial}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Propietario *</label>
                <select className="select" value={form.propietario_id} onChange={e => set('propietario_id', e.target.value)} required>
                  <option value="">Seleccionar...</option>
                  {propietarios.map(p => <option key={p.id} value={p.id}>{p.nombre_completo}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Director Técnico *</label>
              <select className="select" value={form.director_tecnico_id} onChange={e => set('director_tecnico_id', e.target.value)} required>
                <option value="">Seleccionar...</option>
                {directores.map(d => <option key={d.id} value={d.id}>{d.nombre_completo} — Exequátur: {d.num_exequatur}</option>)}
              </select>
            </div>

            {/* Actividades */}
            {actividades.length > 0 && (
              <div className="form-group">
                <label className="form-label">Tipo de actividad</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {actividades.map(a => (
                    <label key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 99, border: `1px solid ${selActividades.includes(a.id) ? 'var(--accent)' : 'var(--border-strong)'}`, background: selActividades.includes(a.id) ? 'var(--accent-glow)' : 'transparent', cursor: 'pointer', fontSize: 12, color: selActividades.includes(a.id) ? 'var(--accent)' : 'var(--text-secondary)', transition: 'all 0.15s' }}>
                      <input type="checkbox" style={{ display: 'none' }} checked={selActividades.includes(a.id)} onChange={() => toggleAct(a.id)} />
                      {a.nombre}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Categorías */}
            {categorias.length > 0 && (
              <div className="form-group">
                <label className="form-label">Categoría de productos</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {categorias.map(c => (
                    <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 99, border: `1px solid ${selCategorias.includes(c.id) ? 'var(--info)' : 'var(--border-strong)'}`, background: selCategorias.includes(c.id) ? 'rgba(88,166,255,0.1)' : 'transparent', cursor: 'pointer', fontSize: 12, color: selCategorias.includes(c.id) ? 'var(--info)' : 'var(--text-secondary)', transition: 'all 0.15s' }}>
                      <input type="checkbox" style={{ display: 'none' }} checked={selCategorias.includes(c.id)} onChange={() => toggleCat(c.id)} />
                      {c.nombre}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Notas u observaciones</label>
              <textarea className="textarea" placeholder="Observaciones adicionales..." value={form.notas_observaciones} onChange={e => set('notas_observaciones', e.target.value)} />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? <><div className="spinner" /> Guardando...</> : 'Registrar trámite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
