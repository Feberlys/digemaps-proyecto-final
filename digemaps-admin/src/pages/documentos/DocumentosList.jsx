import { useState } from 'react'
import { documentosService } from '../../services/api'
import toast from 'react-hot-toast'
import { FolderOpen, Search, CheckCircle, XCircle, Clock, FileUp } from 'lucide-react'
import { format } from 'date-fns'

export default function DocumentosList() {
  const [tramiteId, setTramiteId]   = useState('')
  const [documentos, setDocumentos] = useState([])
  const [cargando, setCargando]     = useState(false)
  const [archivo, setArchivo]       = useState(null)
  const [subiendo, setSubiendo]     = useState(false)

  const buscar = async () => {
    if (!tramiteId) { toast.error('Ingresa el ID del trámite'); return }
    setCargando(true)
    try {
      const { data } = await documentosService.listar(tramiteId)
      setDocumentos(data.datos || [])
    } catch (_) { toast.error('Error al cargar documentos') }
    finally { setCargando(false) }
  }

  const subir = async () => {
    if (!archivo || !tramiteId) return
    setSubiendo(true)
    const form = new FormData()
    form.append('archivo', archivo)
    try {
      await documentosService.subir(tramiteId, form)
      toast.success('Documento subido exitosamente')
      setArchivo(null)
      buscar()
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al subir archivo')
    } finally { setSubiendo(false) }
  }

  const revisar = async (id, conforme) => {
    try {
      await documentosService.revisar(id, { conforme })
      toast.success(conforme ? '✓ Marcado como conforme' : '✗ Marcado como no conforme')
      buscar()
    } catch (_) { toast.error('Error al revisar') }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Expedientes de Documentos</h1>
        <p>Revisión y gestión de documentos adjuntos por trámite</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2 className="card-title" style={{ marginBottom: 14 }}>Buscar expediente</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <input className="input" style={{ flex: 1 }} value={tramiteId}
            onChange={e => setTramiteId(e.target.value)}
            placeholder="ID del trámite (UUID)..."
            onKeyDown={e => e.key === 'Enter' && buscar()} />
          <button className="btn btn-primary" onClick={buscar} disabled={cargando}>
            <Search size={15} /> Buscar
          </button>
        </div>

        {tramiteId && (
          <div style={{ marginTop: 14, display: 'flex', gap: 12, alignItems: 'center', paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => setArchivo(e.target.files[0])}
              style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }} />
            <button className="btn btn-secondary" onClick={subir} disabled={!archivo || subiendo}>
              {subiendo ? <><div className="spinner" />Subiendo...</> : <><FileUp size={14} />Subir documento</>}
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        {cargando ? <div className="page-loader"><div className="spinner" /></div>
        : documentos.length === 0 ? (
          <div className="empty-state">
            <FolderOpen size={36} />
            <p>{tramiteId ? 'No hay documentos en este expediente' : 'Busca un trámite para ver sus documentos'}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Archivo</th>
                  <th>Tipo de requisito</th>
                  <th>Obligatorio</th>
                  <th>Estado</th>
                  <th>Fecha carga</th>
                  <th>Revisado por</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {documentos.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 500 }}>{d.nombre_archivo}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{d.tipo_requisito_desc || '—'}</td>
                    <td>{d.obligatorio ? <span style={{ color: 'var(--danger)', fontSize: 11 }}>Obligatorio</span> : <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Opcional</span>}</td>
                    <td>
                      {d.conforme === true  && <span className="badge badge-aprobada"><CheckCircle size={10} />Conforme</span>}
                      {d.conforme === false && <span className="badge badge-rechazada"><XCircle size={10} />No conforme</span>}
                      {d.conforme === null  && <span className="badge badge-registrada"><Clock size={10} />Pendiente</span>}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {d.fecha_carga ? format(new Date(d.fecha_carga), 'dd/MM/yyyy HH:mm') : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.revisado_por_nombre || '—'}</td>
                    <td>
                      {d.conforme === null && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--success)' }} onClick={() => revisar(d.id, true)}>✓</button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => revisar(d.id, false)}>✗</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
