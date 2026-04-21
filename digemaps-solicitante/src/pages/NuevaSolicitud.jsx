import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { tramitesService, farmaciasService, propietariosService, directoresService, catalogosService } from '../services/api'
import toast from 'react-hot-toast'
import { ChevronRight, ChevronLeft, Check, Building2, User, FileText, Tag } from 'lucide-react'
import Topbar from '../components/Topbar'

const TIPOS = [
  { valor: 'apertura',            etiqueta: 'Apertura',                   desc: 'Nueva farmacia' },
  { valor: 'traslado',            etiqueta: 'Traslado',                   desc: 'Cambio de local' },
  { valor: 'renovacion',          etiqueta: 'Renovación',                 desc: 'Renovar habilitación' },
  { valor: 'medida_distancia',    etiqueta: 'Medida de Distancia',        desc: 'Evaluación previa' },
  { valor: 'cambio_propietario',  etiqueta: 'Cambio de Propietario',      desc: 'Nuevo dueño' },
  { valor: 'cambio_director',     etiqueta: 'Cambio de Director Técnico', desc: 'Nuevo director' },
  { valor: 'cambio_nombre',       etiqueta: 'Cambio de Nombre',           desc: 'Nombre comercial' },
  { valor: 'cambio_actividad',    etiqueta: 'Cambio de Actividad',        desc: 'Tipo de actividad' },
  { valor: 'cambio_razon_social', etiqueta: 'Cambio de Razón Social',     desc: 'Empresa/persona jurídica' },
  { valor: 'nueva_categoria',     etiqueta: 'Nueva Categoría',            desc: 'Nuevos productos' },
]

const PASOS = ['Tipo', 'Establecimiento', 'Propietario', 'Director', 'Actividades', 'Confirmación']

export default function NuevaSolicitud() {
  const navigate    = useNavigate()
  const [paso, setPaso]       = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [regiones, setRegiones]       = useState([])
  const [municipios, setMunicipios]   = useState([])
  const [directores, setDirectores]   = useState([])
  const [actividades, setActividades] = useState([])
  const [categorias, setCategorias]   = useState([])
  const [tipo, setTipo]         = useState('')
  const [farmacia, setFarmacia] = useState({ nombre_comercial: '', rnc: '', calle: '', numero: '', sector: '', municipio_id: '', ciudad: '', region_id: '', telefono: '', email: '' })
  
  // Aquí aseguramos que por defecto sea 'cedula'
  const [propietario, setPropietario] = useState({ nombre_completo: '', cedula_pasaporte: '', tipo_documento: 'cedula', es_persona_juridica: false, nombre_razon_social: '', telefono: '', email: '' })
  
  const [directorId, setDirectorId] = useState('')
  const [selAct, setSelAct] = useState([])
  const [selCat, setSelCat] = useState([])
  const [notas, setNotas]   = useState('')

  useEffect(() => {
    Promise.allSettled([
      catalogosService.regiones(),
      directoresService.listar(),
      catalogosService.actividades(),
      catalogosService.categorias(),
    ]).then(([rRes, dRes, aRes, cRes]) => {
      if (rRes.status === 'fulfilled') setRegiones(rRes.value.data.datos || [])
      if (dRes.status === 'fulfilled') setDirectores(dRes.value.data.datos || [])
      if (aRes.status === 'fulfilled') setActividades(aRes.value.data.datos || [])
      if (cRes.status === 'fulfilled') setCategorias(cRes.value.data.datos || [])
    })
  }, [])

  useEffect(() => {
    if (farmacia.region_id) {
      catalogosService.municipios(farmacia.region_id).then(r => setMunicipios(r.data.datos || []))
    }
  }, [farmacia.region_id])

  const setF = (c, v) => setFarmacia(f => ({ ...f, [c]: v }))
  const setP = (c, v) => setPropietario(p => ({ ...p, [c]: v }))
  const toggleAct = (id) => setSelAct(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const toggleCat = (id) => setSelCat(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])

  const siguiente = () => {
    if (paso === 0 && !tipo) { toast.error('Selecciona el tipo de solicitud'); return }
    if (paso === 1 && (!farmacia.nombre_comercial || !farmacia.rnc || !farmacia.calle)) { toast.error('Completa los campos requeridos'); return }
    if (paso === 2 && (!propietario.nombre_completo || !propietario.cedula_pasaporte)) { toast.error('Completa los datos del propietario'); return }
    if (paso === 3 && !directorId) { toast.error('Selecciona el Director Técnico'); return }
    setPaso(p => p + 1)
  }

  const enviar = async () => {
    setGuardando(true)
    try {
      const { data: pData } = await propietariosService.crear(propietario)
      const { data: fData } = await farmaciasService.crear({ ...farmacia, propietario_id: pData.datos.id })
      const { data: tData } = await tramitesService.crear({
        farmacia_id: fData.datos.id,
        propietario_id: pData.datos.id,
        director_tecnico_id: directorId,
        tipo_tramite: tipo,
        actividades: selAct,
        categorias: selCat,
        notas_observaciones: notas,
      })
      toast.success('¡Solicitud creada exitosamente!')
      navigate(`/tramites/${tData.datos.id}`)
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al enviar la solicitud')
    } finally { setGuardando(false) }
  }

  const ChipSelect = ({ items, selected, onToggle, color = 'var(--accent)' }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {items.map(item => {
        const activo = selected.includes(item.id)
        return (
          <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 99, border: `1.5px solid ${activo ? color : 'var(--border-strong)'}`, background: activo ? `${color}12` : 'white', cursor: 'pointer', fontSize: 13, fontWeight: activo ? 600 : 400, color: activo ? color : 'var(--text-secondary)', transition: 'all 0.15s', userSelect: 'none' }}>
            <input type="checkbox" style={{ display: 'none' }} checked={activo} onChange={() => onToggle(item.id)} />
            {activo && <Check size={12} />}
            {item.nombre}
          </label>
        )
      })}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <Topbar />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 20px' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Nueva Solicitud</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Complete todos los pasos para generar el expediente</p>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
          {PASOS.map((p, i) => (
            <div key={p} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', border: `2px solid ${i < paso ? 'var(--success)' : i === paso ? 'var(--accent)' : 'var(--border-strong)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: i <= paso ? 'white' : 'var(--text-muted)', background: i < paso ? 'var(--success)' : i === paso ? 'var(--accent)' : 'white', flexShrink: 0 }}>
                  {i < paso ? <Check size={12} /> : i + 1}
                </div>
                <span style={{ fontSize: 12, fontWeight: i === paso ? 600 : 400, color: i === paso ? 'var(--accent)' : i < paso ? 'var(--success)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>{p}</span>
              </div>
              {i < PASOS.length - 1 && <div style={{ flex: 1, height: 1, background: 'var(--border)', margin: '0 8px' }} />}
            </div>
          ))}
        </div>

        <div className="card">
          {paso === 0 && (
            <div>
              <h2 className="card-title" style={{ marginBottom: 20 }}>¿Qué tipo de solicitud deseas realizar?</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {TIPOS.map(t => (
                  <label key={t.valor} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', border: `2px solid ${tipo === t.valor ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 8, cursor: 'pointer', background: tipo === t.valor ? 'var(--accent-light)' : 'white', transition: 'all 0.15s' }}>
                    <input type="radio" style={{ display: 'none' }} checked={tipo === t.valor} onChange={() => setTipo(t.valor)} />
                    <div style={{ width: 10, height: 10, borderRadius: '50%', border: `2px solid ${tipo === t.valor ? 'var(--accent)' : 'var(--border-strong)'}`, background: tipo === t.valor ? 'var(--accent)' : 'white', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: tipo === t.valor ? 'var(--accent)' : 'var(--text-primary)' }}>{t.etiqueta}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {paso === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="card-title"><Building2 size={16} style={{ display: 'inline', marginRight: 6, color: 'var(--accent)' }} />Datos del establecimiento</h2>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Nombre comercial *</label><input className="input" value={farmacia.nombre_comercial} onChange={e => setF('nombre_comercial', e.target.value)} placeholder="Farmacia La Salud" /></div>
                <div className="form-group"><label className="form-label">RNC *</label><input className="input" value={farmacia.rnc} onChange={e => setF('rnc', e.target.value)} placeholder="1-30-12345-6" /></div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Calle *</label><input className="input" value={farmacia.calle} onChange={e => setF('calle', e.target.value)} placeholder="Av. Winston Churchill" /></div>
                <div className="form-group"><label className="form-label">Número</label><input className="input" value={farmacia.numero} onChange={e => setF('numero', e.target.value)} placeholder="123" /></div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Sector</label><input className="input" value={farmacia.sector} onChange={e => setF('sector', e.target.value)} placeholder="Piantini" /></div>
                <div className="form-group"><label className="form-label">Ciudad</label><input className="input" value={farmacia.ciudad} onChange={e => setF('ciudad', e.target.value)} placeholder="Santo Domingo" /></div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Región</label><select className="select" value={farmacia.region_id} onChange={e => setF('region_id', e.target.value)}><option value="">Seleccionar...</option>{regiones.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Municipio</label><select className="select" value={farmacia.municipio_id} onChange={e => setF('municipio_id', e.target.value)} disabled={!farmacia.region_id}><option value="">Seleccionar...</option>{municipios.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Teléfono</label><input className="input" value={farmacia.telefono} onChange={e => setF('telefono', e.target.value)} placeholder="809-555-0000" /></div>
                <div className="form-group"><label className="form-label">Correo electrónico</label><input className="input" type="email" value={farmacia.email} onChange={e => setF('email', e.target.value)} placeholder="farmacia@email.com" /></div>
              </div>
            </div>
          )}

          {paso === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="card-title"><User size={16} style={{ display: 'inline', marginRight: 6, color: 'var(--accent)' }} />Datos del propietario</h2>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">Nombre completo *</label><input className="input" value={propietario.nombre_completo} onChange={e => setP('nombre_completo', e.target.value)} placeholder="Juan Carlos Méndez" /></div>
                <div className="form-group">
                  <label className="form-label">Tipo de documento *</label>
                  {/* AQUÍ ESTÁ EL DESPLEGABLE CORREGIDO */}
                  <select className="select" value={propietario.tipo_documento} onChange={e => setP('tipo_documento', e.target.value)}>
                    <option value="cedula">Cédula</option>
                    <option value="pasaporte">Pasaporte</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label">N° cédula / pasaporte *</label><input className="input" value={propietario.cedula_pasaporte} onChange={e => setP('cedula_pasaporte', e.target.value)} placeholder="001-1234567-8" /></div>
                <div className="form-group"><label className="form-label">Teléfono</label><input className="input" value={propietario.telefono} onChange={e => setP('telefono', e.target.value)} placeholder="809-555-0001" /></div>
              </div>
              <div className="form-group"><label className="form-label">Correo electrónico</label><input className="input" type="email" value={propietario.email} onChange={e => setP('email', e.target.value)} placeholder="propietario@email.com" /></div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '12px 16px', border: '1px solid var(--border)', borderRadius: 8 }}>
                <input type="checkbox" checked={propietario.es_persona_juridica} onChange={e => setP('es_persona_juridica', e.target.checked)} />
                <span style={{ fontSize: 13 }}>El propietario es una persona jurídica (empresa)</span>
              </label>
              {propietario.es_persona_juridica && (
                <div className="form-group"><label className="form-label">Nombre de la razón social</label><input className="input" value={propietario.nombre_razon_social} onChange={e => setP('nombre_razon_social', e.target.value)} placeholder="Farmacia La Salud, SRL" /></div>
              )}
            </div>
          )}

          {paso === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="card-title"><FileText size={16} style={{ display: 'inline', marginRight: 6, color: 'var(--accent)' }} />Director Técnico</h2>
              <div className="alert alert-info"><span>El Director Técnico debe estar registrado en el sistema con su exequátur vigente.</span></div>
              <div className="form-group">
                <label className="form-label">Seleccionar Director Técnico *</label>
                <select className="select" value={directorId} onChange={e => setDirectorId(e.target.value)}>
                  <option value="">Seleccionar...</option>
                  {directores.map(d => <option key={d.id} value={d.id}>{d.nombre_completo} — Exequátur: {d.num_exequatur}</option>)}
                </select>
              </div>
              {directorId && (() => {
                const d = directores.find(x => x.id === directorId)
                return d ? (
                  <div style={{ padding: '14px 16px', background: 'var(--accent-light)', border: '1px solid var(--accent-border)', borderRadius: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{d.nombre_completo}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Profesión: {d.profesion} · Exequátur: {d.num_exequatur}</div>
                  </div>
                ) : null
              })()}
            </div>
          )}

          {paso === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <h2 className="card-title"><Tag size={16} style={{ display: 'inline', marginRight: 6, color: 'var(--accent)' }} />Actividades y categorías</h2>
              <div>
                <label className="form-label" style={{ marginBottom: 10, display: 'block' }}>Tipo de actividad</label>
                <ChipSelect items={actividades} selected={selAct} onToggle={toggleAct} color="var(--accent)" />
              </div>
              <div>
                <label className="form-label" style={{ marginBottom: 10, display: 'block' }}>Categoría de productos</label>
                <ChipSelect items={categorias} selected={selCat} onToggle={toggleCat} color="#0969da" />
              </div>
              <div className="form-group">
                <label className="form-label">Notas u observaciones</label>
                <textarea className="textarea" value={notas} onChange={e => setNotas(e.target.value)} placeholder="Información adicional..." />
              </div>
            </div>
          )}

          {paso === 5 && (
            <div>
              <h2 className="card-title" style={{ marginBottom: 20 }}>Confirmar solicitud</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  ['Tipo de solicitud', TIPOS.find(t => t.valor === tipo)?.etiqueta],
                  ['Farmacia', `${farmacia.nombre_comercial} · RNC: ${farmacia.rnc}`],
                  ['Dirección', [farmacia.calle, farmacia.numero, farmacia.sector, farmacia.ciudad].filter(Boolean).join(', ')],
                  ['Propietario', `${propietario.nombre_completo} · ${propietario.cedula_pasaporte}`],
                  ['Director Técnico', directores.find(d => d.id === directorId)?.nombre_completo],
                  selAct.length > 0 && ['Actividades', actividades.filter(a => selAct.includes(a.id)).map(a => a.nombre).join(', ')],
                  selCat.length > 0 && ['Categorías', categorias.filter(c => selCat.includes(c.id)).map(c => c.nombre).join(', ')],
                ].filter(Boolean).map(([label, value]) => (
                  <div key={label} style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 3 }}>{label}</div>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{value || '—'}</div>
                  </div>
                ))}
              </div>
              <div className="alert alert-warning" style={{ marginTop: 16 }}>
                <span>Al enviar confirmas que toda la información es correcta. Podrás adjuntar documentos después.</span>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={() => paso === 0 ? navigate('/') : setPaso(p => p - 1)}>
            <ChevronLeft size={16} /> {paso === 0 ? 'Cancelar' : 'Anterior'}
          </button>
          {paso < PASOS.length - 1
            ? <button className="btn btn-primary" onClick={siguiente}>Siguiente <ChevronRight size={16} /></button>
            : <button className="btn btn-primary" onClick={enviar} disabled={guardando}>
                {guardando ? <><div className="spinner" style={{ borderTopColor: 'white' }} />Generando Expediente...</> : <><Check size={16} />Crear Expediente</>}
              </button>
          }
        </div>
      </div>
    </div>
  )
}