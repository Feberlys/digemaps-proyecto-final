import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { tramitesService, documentosService, inspeccionesService } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { ArrowLeft, ChevronRight, FileUp, CheckCircle, XCircle, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const TIPO_LABEL = { medida_distancia:'Medida de Distancia', apertura:'Apertura', traslado:'Traslado', renovacion:'Renovación', cambio_propietario:'Cambio de Propietario', cambio_razon_social:'Cambio de Razón Social', cambio_actividad:'Cambio de Actividad', cambio_nombre:'Cambio de Nombre', cambio_director:'Cambio de Director', nueva_categoria:'Nueva Categoría' }

const TRANSICIONES = {
  registrada:    [{ valor: 'en_revision',   label: 'Pasar a revisión',   color: 'var(--info)' }],
  en_revision:   [{ valor: 'en_inspeccion', label: 'Programar inspección', color: 'var(--warning)' }, { valor: 'rechazada', label: 'Rechazar', color: 'var(--danger)' }],
  en_inspeccion: [{ valor: 'aprobada',      label: 'Aprobar trámite',    color: 'var(--success)' }, { valor: 'rechazada', label: 'Rechazar', color: 'var(--danger)' }],
  aprobada:      [],
  rechazada:     [],
}

export default function TramiteDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [tramite, setTramite]       = useState(null)
  const [documentos, setDocumentos] = useState([])
  const [cargando, setCargando]     = useState(true)
  const [tab, setTab]               = useState('info')
  const [cambiando, setCambiando]   = useState(false)
  const [archivo, setArchivo]       = useState(null)
  const [subiendoDoc, setSubiendoDoc] = useState(false)

  const cargar = async () => {
    try {
      const [tRes, dRes] = await Promise.all([
        tramitesService.obtener(id),
        documentosService.listar(id),
      ])
      setTramite(tRes.data.datos)
      setDocumentos(dRes.data.datos || [])
    } catch (_) { toast.error('Error cargando el trámite') }
    finally { setCargando(false) }
  }

  useEffect(() => { cargar() }, [id])

  const cambiarEstado = async (estado_nuevo) => {
    const motivo = window.prompt(`Motivo para cambiar a "${estado_nuevo.replace('_', ' ')}" (opcional):`)
    if (motivo === null) return // canceló
    setCambiando(true)
    try {
      await tramitesService.cambiarEstado(id, { estado_nuevo, motivo })
      toast.success(`Estado actualizado a "${estado_nuevo.replace('_', ' ')}"`)
      cargar()
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al cambiar estado')
    } finally { setCambiando(false) }
  }

  const subirDocumento = async () => {
    if (!archivo) return
    setSubiendoDoc(true)
    const form = new FormData()
    form.append('archivo', archivo)
    try {
      await documentosService.subir(id, form)
      toast.success('Documento subido')
      setArchivo(null)
      const { data } = await documentosService.listar(id)
      setDocumentos(data.datos || [])
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al subir documento')
    } finally { setSubiendoDoc(false) }
  }

  const revisarDoc = async (docId, conforme) => {
    try {
      await documentosService.revisar(docId, { conforme })
      toast.success(conforme ? 'Marcado como conforme' : 'Marcado como no conforme')
      const { data } = await documentosService.listar(id)
      setDocumentos(data.datos || [])
    } catch (_) { toast.error('Error al revisar documento') }
  }

  if (cargando) return <div className="page-loader"><div className="spinner" /></div>
  if (!tramite)  return <div className="empty-state">Trámite no encontrado</div>

  const transiciones = TRANSICIONES[tramite.estado] || []
  const puedeAcciones = ['administrador', 'tecnico_admin', 'inspector'].includes(usuario?.rol)

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate('/tramites')}>
          <ArrowLeft size={18} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>
              {TIPO_LABEL[tramite.tipo_tramite]}
            </h1>
            <span className={`badge badge-${tramite.estado}`}>{tramite.estado.replace(/_/g, ' ')}</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
            Expediente: <code style={{ fontFamily: 'monospace' }}>{tramite.numero_expediente}</code>
          </p>
        </div>

        {/* Botones de cambio de estado */}
        {puedeAcciones && transiciones.map(tr => (
          <button key={tr.valor} className="btn btn-secondary" disabled={cambiando}
            style={{ borderColor: tr.color, color: tr.color }}
            onClick={() => cambiarEstado(tr.valor)}>
            {tr.label}
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
        {[['info','Información'],['documentos','Documentos'],['historial','Historial']].map(([k,l]) => (
          <button key={k} className="btn btn-ghost"
            style={{ borderBottom: tab === k ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 0, color: tab === k ? 'var(--accent)' : 'var(--text-secondary)', padding: '8px 16px' }}
            onClick={() => setTab(k)}>{l}
          </button>
        ))}
      </div>

      {/* Tab: Información */}
      {tab === 'info' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="card">
            <div className="card-header"><h2 className="card-title">Farmacia</h2></div>
            <Field label="Nombre comercial" value={tramite.nombre_comercial} />
            <Field label="RNC" value={tramite.rnc} />
            <Field label="Dirección" value={[tramite.calle, tramite.sector].filter(Boolean).join(', ')} />
          </div>
          <div className="card">
            <div className="card-header"><h2 className="card-title">Propietario</h2></div>
            <Field label="Nombre" value={tramite.propietario_nombre} />
            <Field label="Cédula / Pasaporte" value={tramite.propietario_cedula} />
          </div>
          <div className="card">
            <div className="card-header"><h2 className="card-title">Director Técnico</h2></div>
            <Field label="Nombre" value={tramite.director_nombre} />
            <Field label="Exequátur" value={tramite.num_exequatur} mono />
            <Field label="Profesión" value={tramite.profesion} />
          </div>
          <div className="card">
            <div className="card-header"><h2 className="card-title">Datos del trámite</h2></div>
            <Field label="Fecha solicitud" value={tramite.fecha_solicitud ? format(new Date(tramite.fecha_solicitud), 'dd MMMM yyyy', { locale: es }) : '—'} />
            <Field label="N° Habilitación" value={tramite.num_habilitacion || 'Pendiente'} mono />
            <Field label="Costo RD$" value={tramite.costo_rd ? `RD$${Number(tramite.costo_rd).toLocaleString()}` : '—'} />
            <Field label="Observaciones" value={tramite.notas_observaciones} />
          </div>
          {(tramite.actividades?.length > 0 || tramite.categorias?.length > 0) && (
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header"><h2 className="card-title">Declaraciones</h2></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 8 }}>Actividades</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {tramite.actividades?.map(a => <span key={a.id} className="badge badge-aprobada">{a.nombre}</span>)}
                  </div>
                </div>
                <div>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 8 }}>Categorías de producto</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {tramite.categorias?.map(c => <span key={c.id} className="badge badge-en_revision">{c.nombre}</span>)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Documentos */}
      {tab === 'documentos' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Subir documento */}
          <div className="card">
            <div className="card-header"><h2 className="card-title">Subir documento</h2></div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setArchivo(e.target.files[0])}
                style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }} />
              <button className="btn btn-primary" onClick={subirDocumento} disabled={!archivo || subiendoDoc}>
                {subiendoDoc ? <><div className="spinner" />Subiendo...</> : <><FileUp size={14} />Subir</>}
              </button>
            </div>
          </div>

          {/* Lista de documentos */}
          <div className="card" style={{ padding: 0 }}>
            {documentos.length === 0 ? (
              <div className="empty-state"><p>No hay documentos adjuntos aún</p></div>
            ) : (
              <table>
                <thead><tr><th>Archivo</th><th>Requisito</th><th>Estado</th><th>Cargado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {documentos.map(d => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 500 }}>{d.nombre_archivo}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{d.tipo_requisito_desc || '—'}</td>
                      <td>
                        {d.conforme === true  && <span className="badge badge-aprobada"><CheckCircle size={10} />Conforme</span>}
                        {d.conforme === false && <span className="badge badge-rechazada"><XCircle size={10} />No conforme</span>}
                        {d.conforme === null  && <span className="badge badge-registrada"><Clock size={10} />Pendiente</span>}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {d.fecha_carga ? format(new Date(d.fecha_carga), 'dd/MM/yyyy') : '—'}
                      </td>
                      <td>
                        {puedeAcciones && d.conforme === null && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--success)' }} onClick={() => revisarDoc(d.id, true)}>✓ Conforme</button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => revisarDoc(d.id, false)}>✗ No conforme</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Historial */}
      {tab === 'historial' && (
        <div className="card">
          {tramite.historial?.length === 0 ? (
            <div className="empty-state"><p>Sin historial de cambios</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {tramite.historial?.map((h, i) => (
                <div key={h.id} style={{ display: 'flex', gap: 16, paddingBottom: 20, position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, marginTop: 4 }} />
                    {i < tramite.historial.length - 1 && <div style={{ width: 1, flex: 1, background: 'var(--border)', marginTop: 4 }} />}
                  </div>
                  <div style={{ flex: 1, paddingBottom: i < tramite.historial.length - 1 ? 0 : 0 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      {h.estado_anterior && <span className={`badge badge-${h.estado_anterior}`}>{h.estado_anterior?.replace(/_/g,' ')}</span>}
                      {h.estado_anterior && <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />}
                      <span className={`badge badge-${h.estado_nuevo}`}>{h.estado_nuevo?.replace(/_/g,' ')}</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>
                      Por <strong>{h.usuario_nombre}</strong>
                      {' · '}{h.cambio_at ? format(new Date(h.cambio_at), "dd MMM yyyy 'a las' HH:mm", { locale: es }) : ''}
                    </p>
                    {h.motivo && <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>{h.motivo}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const Field = ({ label, value, mono }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 12 }}>
    <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>{label}</span>
    <span style={{ fontSize: 13, color: value ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: mono ? 'monospace' : 'inherit' }}>
      {value || '—'}
    </span>
  </div>
)
