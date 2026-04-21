import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { tramitesService, catalogosService } from '../../services/api'
import { Plus, Search, ArrowRight, FileText, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import NuevoTramiteModal from './NuevoTramiteModal'

const TIPO_LABEL = {
  medida_distancia:    'Medida de Distancia',
  apertura:            'Apertura',
  traslado:            'Traslado',
  renovacion:          'Renovación',
  cambio_propietario:  'Cambio de Propietario',
  cambio_razon_social: 'Cambio de Razón Social',
  cambio_actividad:    'Cambio de Actividad',
  cambio_nombre:       'Cambio de Nombre',
  cambio_director:     'Cambio de Director',
  nueva_categoria:     'Nueva Categoría',
}

export default function TramitesList() {
  const [tramites, setTramites]     = useState([])
  const [total, setTotal]           = useState(0)
  const [pagina, setPagina]         = useState(1)
  const [cargando, setCargando]     = useState(true)
  const [showModal, setShowModal]   = useState(false)
  const [filtros, setFiltros]       = useState({
    numero_expediente: '', nombre_farmacia: '', estado: '', tipo_tramite: ''
  })

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const params = { ...filtros, page: pagina, limit: 15 }
      // Limpiar filtros vacíos
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const { data } = await tramitesService.listar(params)
      setTramites(data.datos || [])
      setTotal(data.total || 0)
    } catch (_) {}
    finally { setCargando(false) }
  }, [filtros, pagina])

  useEffect(() => { cargar() }, [cargar])

  const handleFiltro = (campo, valor) => {
    setFiltros(f => ({ ...f, [campo]: valor }))
    setPagina(1)
  }

  const totalPaginas = Math.ceil(total / 15)

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1>Trámites</h1>
          <p>{total} trámites registrados en el sistema</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Nuevo trámite
        </button>
      </div>

      {/* Filtros */}
      <div className="filters-bar">
        <div style={{ position: 'relative', flex: 1, maxWidth: 280 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Buscar por expediente o farmacia..."
            value={filtros.numero_expediente}
            onChange={e => handleFiltro('numero_expediente', e.target.value)}
          />
        </div>
        <select className="select" value={filtros.estado} onChange={e => handleFiltro('estado', e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="registrada">Registrada</option>
          <option value="en_revision">En revisión</option>
          <option value="en_inspeccion">En inspección</option>
          <option value="aprobada">Aprobada</option>
          <option value="rechazada">Rechazada</option>
        </select>
        <select className="select" value={filtros.tipo_tramite} onChange={e => handleFiltro('tipo_tramite', e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(TIPO_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <button className="btn btn-secondary btn-icon" onClick={cargar} title="Refrescar">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Tabla */}
      <div className="card" style={{ padding: 0 }}>
        {cargando ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : tramites.length === 0 ? (
          <div className="empty-state">
            <FileText size={36} />
            <p>No se encontraron trámites con esos filtros</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Expediente</th>
                  <th>Farmacia</th>
                  <th>Propietario</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Fecha solicitud</th>
                  <th>N° Hab.</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tramites.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {t.numero_expediente}
                    </td>
                    <td style={{ fontWeight: 600 }}>{t.farmacia_nombre}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.propietario_nombre}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{TIPO_LABEL[t.tipo_tramite]}</td>
                    <td><span className={`badge badge-${t.estado}`}>{t.estado.replace(/_/g, ' ')}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      {t.fecha_solicitud ? format(new Date(t.fecha_solicitud), 'dd/MM/yyyy', { locale: es }) : '—'}
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.num_habilitacion || '—'}</td>
                    <td>
                      <Link to={`/tramites/${t.id}`} className="btn btn-ghost btn-sm">
                        Ver <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginación */}
        {totalPaginas > 1 && (
          <div className="pagination" style={{ padding: '12px 16px' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setPagina(p => p - 1)} disabled={pagina === 1}>
              Anterior
            </button>
            <span>Página {pagina} de {totalPaginas}</span>
            <button className="btn btn-secondary btn-sm" onClick={() => setPagina(p => p + 1)} disabled={pagina === totalPaginas}>
              Siguiente
            </button>
          </div>
        )}
      </div>

      {showModal && <NuevoTramiteModal onClose={() => setShowModal(false)} onCreado={cargar} />}
    </div>
  )
}
