// src/pages/farmacias/FarmaciasList.jsx
import { useState, useEffect } from 'react'
import { farmaciasService } from '../../services/api'
import { Building2, Plus, Search } from 'lucide-react'

export default function FarmaciasList() {
  const [farmacias, setFarmacias] = useState([])
  const [cargando, setCargando]   = useState(true)
  const [busqueda, setBusqueda]   = useState('')

  useEffect(() => {
    farmaciasService.listar({ limit: 50 })
      .then(r => setFarmacias(r.data.datos || []))
      .finally(() => setCargando(false))
  }, [])

  const filtradas = farmacias.filter(f =>
    f.nombre_comercial?.toLowerCase().includes(busqueda.toLowerCase()) ||
    f.rnc?.includes(busqueda)
  )

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>Farmacias</h1><p>{farmacias.length} farmacias registradas</p></div>
      </div>

      <div className="filters-bar">
        <div style={{ position: 'relative', flex: 1, maxWidth: 300 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input" style={{ paddingLeft: 32 }} placeholder="Buscar por nombre o RNC..."
            value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {cargando ? <div className="page-loader"><div className="spinner" /></div>
        : filtradas.length === 0 ? (
          <div className="empty-state"><Building2 size={36} /><p>No se encontraron farmacias</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nombre Comercial</th><th>RNC</th><th>Municipio</th><th>Teléfono</th><th>Estado</th><th>Propietario</th></tr></thead>
              <tbody>
                {filtradas.map(f => (
                  <tr key={f.id}>
                    <td style={{ fontWeight: 600 }}>{f.nombre_comercial}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{f.rnc}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{f.municipio || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{f.telefono || '—'}</td>
                    <td><span className={`badge badge-${f.estado}`}>{f.estado}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{f.propietario || '—'}</td>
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
