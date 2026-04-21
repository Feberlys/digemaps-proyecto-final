import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { inspeccionesService, tramitesService } from '../../services/api'
import toast from 'react-hot-toast'
import { ClipboardCheck, X, Plus, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export default function InspeccionesList() {
  const [searchParams] = useSearchParams()
  const tramiteIdParam  = searchParams.get('tramite')

  const [tramiteId, setTramiteId]       = useState(tramiteIdParam || '')
  const [inspecciones, setInspecciones] = useState([])
  const [cargando, setCargando]         = useState(false)
  const [showModal, setShowModal]       = useState(false)
  const [showResultModal, setShowResultModal] = useState(false)
  const [inspeccionActiva, setInspActiva]     = useState(null)
  const [form, setForm]                 = useState({ numero_inspeccion: 1, fecha_programada: '' })
  const [resultForm, setResultForm]     = useState({ resultado: '', observaciones: '', no_conformidades: [] })
  const [nuevaNC, setNuevaNC]           = useState('')
  const [guardando, setGuardando]       = useState(false)

  const cargar = async (tid) => {
    if (!tid) return
    setCargando(true)
    try {
      const { data } = await inspeccionesService.listarPorTramite(tid)
      setInspecciones(data.datos || [])
    } catch (_) {}
    finally { setCargando(false) }
  }

  useEffect(() => { if (tramiteId) cargar(tramiteId) }, [tramiteId])

  const handleProgramar = async (e) => {
    e.preventDefault()
    if (!tramiteId) { toast.error('Ingresa un ID de trámite'); return }
    setGuardando(true)
    try {
      await inspeccionesService.programar({ tramite_id: tramiteId, ...form })
      toast.success('Inspección programada')
      setShowModal(false)
      cargar(tramiteId)
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al programar inspección')
    } finally { setGuardando(false) }
  }

  const handleResultado = async (e) => {
    e.preventDefault()
    setGuardando(true)
    try {
      await inspeccionesService.registrarResultado(inspeccionActiva.id, resultForm)
      toast.success('Resultado registrado')
      setShowResultModal(false)
      setInspActiva(null)
      cargar(tramiteId)
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al registrar resultado')
    } finally { setGuardando(false) }
  }

  const agregarNC = () => {
    if (!nuevaNC.trim()) return
    setResultForm(f => ({ ...f, no_conformidades: [...f.no_conformidades, { descripcion: nuevaNC }] }))
    setNuevaNC('')
  }

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))
  const setRes = (campo, valor) => setResultForm(f => ({ ...f, [campo]: valor }))

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>Inspecciones</h1><p>Gestión de visitas e inspecciones a farmacias</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Programar inspección
        </button>
      </div>

      {/* Buscar por trámite */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">ID o número de expediente del trámite</label>
            <input className="input" value={tramiteId} onChange={e => setTramiteId(e.target.value)} placeholder="Ej: EXP-20260418-XXXX o UUID..." />
          </div>
          <button className="btn btn-secondary" style={{ marginTop: 22 }} onClick={() => cargar(tramiteId)}>
            Buscar inspecciones
          </button>
        </div>
      </div>

      {/* Lista */}
      <div className="card" style={{ padding: 0 }}>
        {cargando ? <div className="page-loader"><div className="spinner" /></div>
        : inspecciones.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={36} />
            <p>{tramiteId ? 'No hay inspecciones para este trámite' : 'Ingresa un ID de trámite para ver sus inspecciones'}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Inspector</th>
                  <th>Programada</th>
                  <th>Realizada</th>
                  <th>Resultado</th>
                  <th>No conformidades</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {inspecciones.map(i => (
                  <tr key={i.id}>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                        {i.es_segunda && <AlertTriangle size={12} style={{ color: 'var(--warning)' }} />}
                        Inspección {i.numero_inspeccion}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{i.inspector_nombre}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {i.fecha_programada ? format(new Date(i.fecha_programada), 'dd MMM yyyy', { locale: es }) : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {i.fecha_realizada ? format(new Date(i.fecha_realizada), 'dd MMM yyyy', { locale: es }) : 'Pendiente'}
                    </td>
                    <td>
                      {i.resultado
                        ? <span className={`badge badge-${i.resultado === 'aprobada' ? 'aprobada' : i.resultado === 'no_conformidades' ? 'en_revision' : 'rechazada'}`}>{i.resultado.replace('_', ' ')}</span>
                        : <span className="badge badge-registrada">Sin resultado</span>
                      }
                    </td>
                    <td>
                      {i.no_conformidades?.length > 0
                        ? <span style={{ color: 'var(--warning)', fontSize: 12 }}>{i.no_conformidades.length} hallazgo(s)</span>
                        : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Ninguna</span>
                      }
                    </td>
                    <td>
                      {!i.resultado && (
                        <button className="btn btn-secondary btn-sm" onClick={() => { setInspActiva(i); setShowResultModal(true) }}>
                          Registrar resultado
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal programar */}
      {showModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Programar inspección</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleProgramar}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">ID del trámite *</label>
                  <input className="input" value={tramiteId} onChange={e => setTramiteId(e.target.value)} placeholder="UUID del trámite" />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Número de inspección *</label>
                    <select className="select" value={form.numero_inspeccion} onChange={e => set('numero_inspeccion', parseInt(e.target.value))}>
                      <option value={1}>Primera inspección</option>
                      <option value={2}>Segunda inspección</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fecha programada</label>
                    <input className="input" type="date" value={form.fecha_programada} onChange={e => set('fecha_programada', e.target.value)} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? <><div className="spinner" />Guardando...</> : 'Programar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal resultado */}
      {showResultModal && inspeccionActiva && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowResultModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2 className="modal-title">Resultado — Inspección {inspeccionActiva.numero_inspeccion}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowResultModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleResultado}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Resultado *</label>
                    <select className="select" value={resultForm.resultado} onChange={e => setRes('resultado', e.target.value)} required>
                      <option value="">Seleccionar...</option>
                      <option value="aprobada">Aprobada</option>
                      <option value="no_conformidades">Con no conformidades</option>
                      <option value="rechazada">Rechazada</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fecha realizada</label>
                    <input className="input" type="date" value={resultForm.fecha_realizada || ''} onChange={e => setRes('fecha_realizada', e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Observaciones</label>
                  <textarea className="textarea" value={resultForm.observaciones} onChange={e => setRes('observaciones', e.target.value)} placeholder="Observaciones generales de la inspección..." />
                </div>

                {/* No conformidades */}
                <div className="form-group">
                  <label className="form-label">No conformidades encontradas</label>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input className="input" value={nuevaNC} onChange={e => setNuevaNC(e.target.value)} placeholder="Describir hallazgo..." onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), agregarNC())} />
                    <button type="button" className="btn btn-secondary" onClick={agregarNC}>Agregar</button>
                  </div>
                  {resultForm.no_conformidades.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {resultForm.no_conformidades.map((nc, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'rgba(248,81,73,0.05)', border: '1px solid rgba(248,81,73,0.2)', borderRadius: 6 }}>
                          <AlertTriangle size={12} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                          <span style={{ flex: 1, fontSize: 13 }}>{nc.descripcion}</span>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setResultForm(f => ({ ...f, no_conformidades: f.no_conformidades.filter((_, j) => j !== i) }))}>
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowResultModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={guardando || !resultForm.resultado}>
                  {guardando ? <><div className="spinner" />Guardando...</> : 'Registrar resultado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
