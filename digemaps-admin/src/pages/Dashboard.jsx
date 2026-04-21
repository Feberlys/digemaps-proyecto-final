import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { tramitesService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { FileText, Building2, ClipboardCheck, Award, ArrowRight, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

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

export default function Dashboard() {
  const { usuario } = useAuth()
  const [tramites, setTramites]   = useState([])
  const [cargando, setCargando]   = useState(true)
  const [stats, setStats]         = useState({ total: 0, registrada: 0, en_revision: 0, aprobada: 0 })

  useEffect(() => {
    const cargar = async () => {
      try {
        const { data } = await tramitesService.listar({ limit: 8 })
        setTramites(data.datos || [])
        setStats({
          total:       data.total || 0,
          registrada:  (data.datos || []).filter(t => t.estado === 'registrada').length,
          en_revision: (data.datos || []).filter(t => t.estado === 'en_revision').length,
          aprobada:    (data.datos || []).filter(t => t.estado === 'aprobada').length,
        })
      } catch (_) {}
      finally { setCargando(false) }
    }
    cargar()
  }, [])

  const hora = new Date().getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <div>
      {/* Bienvenida */}
      <div className="page-header">
        <h1>{saludo}, {usuario?.nombre?.split(' ')[0]} 👋</h1>
        <p>Resumen del sistema de gestión de farmacias — DIGEMAPS</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-label">Total trámites</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{stats.total}</div>
          <div className="stat-sub">En el sistema</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pendientes</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.registrada}</div>
          <div className="stat-sub">Sin revisar</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">En revisión</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.en_revision}</div>
          <div className="stat-sub">En proceso</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Aprobados</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.aprobada}</div>
          <div className="stat-sub">Este período</div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
        {[
          { to: '/tramites',     icon: FileText,       label: 'Ver trámites',     color: 'var(--info)' },
          { to: '/farmacias',    icon: Building2,      label: 'Ver farmacias',    color: 'var(--accent)' },
          { to: '/inspecciones', icon: ClipboardCheck, label: 'Inspecciones',     color: 'var(--warning)' },
          { to: '/certificados', icon: Award,          label: 'Certificados',     color: 'var(--success)' },
        ].map(({ to, icon: Icon, label, color }) => (
          <Link key={to} to={to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s', display: 'flex', alignItems: 'center', gap: 12 }}
              onMouseEnter={e => e.currentTarget.style.borderColor = color}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</span>
              <ArrowRight size={14} style={{ marginLeft: 'auto', color: 'var(--text-muted)' }} />
            </div>
          </Link>
        ))}
      </div>

      {/* Trámites recientes */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Trámites recientes</h2>
          <Link to="/tramites" className="btn btn-ghost btn-sm">
            Ver todos <ArrowRight size={13} />
          </Link>
        </div>
        {cargando ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : tramites.length === 0 ? (
          <div className="empty-state">
            <FileText size={32} />
            <p>No hay trámites registrados aún</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Expediente</th>
                  <th>Farmacia</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tramites.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.numero_expediente}</td>
                    <td style={{ fontWeight: 500 }}>{t.farmacia_nombre}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{TIPO_LABEL[t.tipo_tramite] || t.tipo_tramite}</td>
                    <td><span className={`badge badge-${t.estado}`}>{t.estado.replace('_', ' ')}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} />
                        {t.fecha_solicitud ? format(new Date(t.fecha_solicitud), 'dd MMM yyyy', { locale: es }) : '—'}
                      </span>
                    </td>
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
      </div>
    </div>
  )
}
