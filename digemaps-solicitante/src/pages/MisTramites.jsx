import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { tramitesService } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { FileText, Plus, ArrowRight, Clock, CheckCircle, XCircle, AlertCircle, Search } from 'lucide-react'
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

const ESTADO_ICON = {
  registrada:    <Clock size={14} style={{ color: '#1d4ed8' }} />,
  en_revision:   <AlertCircle size={14} style={{ color: '#92400e' }} />,
  en_inspeccion: <AlertCircle size={14} style={{ color: '#78350f' }} />,
  aprobada:      <CheckCircle size={14} style={{ color: '#166534' }} />,
  rechazada:     <XCircle size={14} style={{ color: '#991b1b' }} />,
}

export default function MisTramites() {
  const { usuario } = useAuth()
  const navigate    = useNavigate()
  const [tramites, setTramites]   = useState([])
  const [cargando, setCargando]   = useState(true)
  const [busqueda, setBusqueda]   = useState('')

  useEffect(() => {
    tramitesService.listar({ limit: 50 })
      .then(r => setTramites(r.data.datos || []))
      .catch(() => {})
      .finally(() => setCargando(false))
  }, [])

  const filtrados = tramites.filter(t =>
    t.farmacia_nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    t.numero_expediente?.toLowerCase().includes(busqueda.toLowerCase())
  )

  const aprobados  = tramites.filter(t => t.estado === 'aprobada').length
  const pendientes = tramites.filter(t => ['registrada','en_revision','en_inspeccion'].includes(t.estado)).length
  const rechazados = tramites.filter(t => t.estado === 'rechazada').length

  return (
    <div>
      <div style={{ background: 'linear-gradient(135deg, var(--accent) 0%, #004d7a 100%)', color: 'white', padding: '32px', marginBottom: 28, borderRadius: 12 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 6 }}>
          Bienvenido, {usuario?.nombre?.split(' ')[0]} 👋
        </h1>
        <p style={{ opacity: 0.85, fontSize: 14, marginBottom: 20 }}>
          Gestiona tus solicitudes de habilitación de farmacia ante DIGEMAPS
        </p>
        <button className="btn" style={{ background: 'white', color: 'var(--accent)', fontWeight: 600 }}
          onClick={() => navigate('/nueva-solicitud')}>
          <Plus size={16} /> Nueva solicitud
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={22} style={{ color: '#166534' }} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 700, color: '#166534' }}>{aprobados}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Aprobados</div>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} style={{ color: '#92400e' }} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 700, color: '#92400e' }}>{pendientes}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>En proceso</div>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <XCircle size={22} style={{ color: '#991b1b' }} />
          </div>
          <div>
            <div style={{ fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 700, color: '#991b1b' }}>{rechazados}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Rechazados</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700 }}>Mis trámites</h2>
          <div style={{ position: 'relative', width: 260 }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" style={{ paddingLeft: 30, padding: '7px 12px 7px 30px' }}
              placeholder="Buscar..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
        </div>

        {cargando ? <div className="page-loader"><div className="spinner" /></div>
        : filtrados.length === 0 ? (
          <div className="empty-state">
            <FileText size={40} />
            <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
              {tramites.length === 0 ? 'No tienes trámites aún' : 'No se encontraron trámites'}
            </p>
            {tramites.length === 0 && (
              <Link to="/nueva-solicitud" className="btn btn-primary" style={{ marginTop: 8 }}>
                <Plus size={15} /> Crear primera solicitud
              </Link>
            )}
          </div>
        ) : (
          <div>
            {filtrados.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)', gap: 16, transition: 'background 0.1s', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FileText size={18} style={{ color: 'var(--accent)' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>{t.farmacia_nombre}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 12 }}>
                    <span>{TIPO_LABEL[t.tipo_tramite]}</span>
                    <span>·</span>
                    <span style={{ fontFamily: 'monospace' }}>{t.numero_expediente}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {ESTADO_ICON[t.estado]}
                  <span className={`badge badge-${t.estado}`}>{t.estado.replace(/_/g, ' ')}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', minWidth: 80, textAlign: 'right' }}>
                  {t.fecha_solicitud ? format(new Date(t.fecha_solicitud), 'dd MMM yyyy', { locale: es }) : '—'}
                </div>
                <Link to={`/tramites/${t.id}`} className="btn btn-secondary btn-sm">
                  Ver <ArrowRight size={12} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}