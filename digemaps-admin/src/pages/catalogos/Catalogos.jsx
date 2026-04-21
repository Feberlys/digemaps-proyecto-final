import { useState, useEffect } from 'react'
import { catalogosService } from '../../services/api'
import { Settings, Tag, Activity } from 'lucide-react'

export default function Catalogos() {
  const [actividades, setActividades] = useState([])
  const [categorias, setCategorias]   = useState([])
  const [requisitos, setRequisitos]   = useState([])
  const [tab, setTab]                 = useState('actividades')
  const [cargando, setCargando]       = useState(true)

  useEffect(() => {
    const cargar = async () => {
      const [aRes, cRes, rRes] = await Promise.allSettled([
        catalogosService.actividades(),
        catalogosService.categorias(),
        catalogosService.requisitos(),
      ])
      if (aRes.status === 'fulfilled') setActividades(aRes.value.data.datos || [])
      if (cRes.status === 'fulfilled') setCategorias(cRes.value.data.datos || [])
      if (rRes.status === 'fulfilled') setRequisitos(rRes.value.data.datos || [])
      setCargando(false)
    }
    cargar()
  }, [])

  const TABS = [
    ['actividades', `Actividades (${actividades.length})`],
    ['categorias',  `Categorías (${categorias.length})`],
    ['requisitos',  `Requisitos (${requisitos.length})`],
  ]

  return (
    <div>
      <div className="page-header">
        <h1>Catálogos del sistema</h1>
        <p>Valores de referencia configurables para los formularios</p>
      </div>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
        {TABS.map(([k, l]) => (
          <button key={k} className="btn btn-ghost"
            style={{ borderBottom: tab === k ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 0, color: tab === k ? 'var(--accent)' : 'var(--text-secondary)', padding: '8px 16px' }}
            onClick={() => setTab(k)}>{l}
          </button>
        ))}
      </div>

      {cargando ? <div className="page-loader"><div className="spinner" /></div> : (
        <div className="card" style={{ padding: 0 }}>
          {tab === 'actividades' && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Actividad</th><th>Descripción</th><th>Estado</th></tr></thead>
                <tbody>
                  {actividades.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>{a.id}</td>
                      <td style={{ fontWeight: 600 }}><span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Activity size={13} style={{ color: 'var(--accent)' }} />{a.nombre}</span></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{a.descripcion}</td>
                      <td><span className="badge badge-aprobada">Activo</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'categorias' && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Categoría</th><th>Descripción</th><th>Estado</th></tr></thead>
                <tbody>
                  {categorias.map(c => (
                    <tr key={c.id}>
                      <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>{c.id}</td>
                      <td style={{ fontWeight: 600 }}><span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Tag size={13} style={{ color: 'var(--info)' }} />{c.nombre}</span></td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{c.descripcion}</td>
                      <td><span className="badge badge-aprobada">Activo</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'requisitos' && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Código</th><th>Descripción</th><th>Aplica a</th><th>Obligatorio</th></tr></thead>
                <tbody>
                  {requisitos.map(r => (
                    <tr key={r.codigo}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)' }}>{r.codigo}</td>
                      <td style={{ fontWeight: 500 }}>{r.descripcion}</td>
                      <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{r.tipo_tramite_aplica}</td>
                      <td>{r.obligatorio ? <span className="badge badge-rechazada">Obligatorio</span> : <span className="badge badge-registrada">Opcional</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
